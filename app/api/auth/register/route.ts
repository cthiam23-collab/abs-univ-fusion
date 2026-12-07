import { type NextRequest, NextResponse } from "next/server"
import { sql, sqlClient } from "@/lib/db"
import { positiveIntFromEnv, rateLimit, rateLimitByKey, tooManyRequests } from "@/lib/rate-limit"
import bcrypt from "bcryptjs"

import { SELF_SERVICE_ROLES } from "@/lib/roles"

// `external_partner` et `admin` en sont absents : l'inscription est publique,
// donc elle ne peut accorder qu'un rôle libre-service (voir lib/roles.ts).
const ALLOWED_ROLES = SELF_SERVICE_ROLES

// A computer room signs up from one address: the per-IP ceiling is generous and
// configurable, and the per-address bucket below is what stops a single person
// from creating accounts in a loop.
const IP_LIMIT = positiveIntFromEnv("REGISTER_RATE_LIMIT", 40)
const WINDOW_MS = positiveIntFromEnv("REGISTER_RATE_WINDOW_MS", 60 * 60 * 1000)
const EMAIL_LIMIT = positiveIntFromEnv("REGISTER_EMAIL_RATE_LIMIT", 5)

export async function POST(request: NextRequest) {
  try {
    const limit = rateLimit(request, { key: "register", limit: IP_LIMIT, windowMs: WINDOW_MS })
    if (!limit.allowed) return tooManyRequests(limit)

    const body = await request.json()
    const { email, password, role = "student" } = body

    // A parent may name their child's admission number at sign-up. That number
    // is not a secret (it is printed on documents), so it only creates a claim:
    // the link itself waits for an admin (see below).
    const childAdmissionNumber: string | null =
      typeof body.childAdmissionNumber === "string" && body.childAdmissionNumber.trim() !== ""
        ? body.childAdmissionNumber.trim()
        : null

    // The form posts firstName/lastName (app/register/page.tsx); older callers
    // post `name`. Accept both rather than rejecting every real sign-up with
    // "name is required".
    const composed = [body.firstName, body.lastName]
      .filter((part: unknown): part is string => typeof part === "string" && part.trim() !== "")
      .join(" ")
      .trim()
    const name: string =
      typeof body.name === "string" && body.name.trim() !== "" ? body.name.trim() : composed

    const phone: string | null =
      typeof body.phone === "string" && body.phone.trim() ? body.phone.trim() : null

    if (!email || !password || !name) {
      return NextResponse.json({ error: "L’adresse email, le mot de passe et le nom sont obligatoires" }, { status: 400 })
    }

    if (typeof email !== "string" || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ error: "Adresse email invalide" }, { status: 400 })
    }

    if (typeof password !== "string" || password.length < 8) {
      return NextResponse.json({ error: "Le mot de passe doit contenir au moins 8 caractères" }, { status: 400 })
    }

    // Only a well-formed submission spends the address's allowance: a bare `{}`
    // must not be able to exhaust someone else's registration attempts.
    const emailLimit = rateLimitByKey(`register:email:${email.trim().toLowerCase()}`, {
      limit: EMAIL_LIMIT,
      windowMs: WINDOW_MS,
    })
    if (!emailLimit.allowed) return tooManyRequests(emailLimit)

    // Éviter l'auto-attribution d'un rôle privilégié via l'API publique.
    const safeRole = ALLOWED_ROLES.includes(role) ? role : "student"

    const existingUsers = await sql`
      SELECT id FROM users WHERE email = ${email}
    `

    if (existingUsers.length > 0) {
      return NextResponse.json({ error: "Cette adresse email est déjà enregistrée" }, { status: 409 })
    }

    const hashedPassword = await bcrypt.hash(password, 10)

    // Create the account and queue the parent's claim in the same transaction.
    // The link itself is set later, by an admin, in
    // PATCH /api/admin/parent-link-requests/[id].
    let user: { id: string; email: string; full_name: string; role: string }
    try {
      user = await sqlClient.begin(async (tx: any) => {
        const existingUsers = await tx`
          SELECT id FROM users WHERE email = ${email}
        `
        if (existingUsers.length > 0) {
          throw new Error("EMAIL_EXISTS")
        }

        const newUsers = await tx`
          INSERT INTO users (email, password_hash, full_name, role, phone)
          VALUES (${email}, ${hashedPassword}, ${name}, ${safeRole}::user_role, ${phone})
          RETURNING id, email, full_name, role
        `
        const created = newUsers[0]

        if (safeRole === "parent" && childAdmissionNumber) {
          const students = await tx`
            SELECT id FROM students WHERE admission_number = ${childAdmissionNumber} LIMIT 1
          `
          // The claim is queued whether or not the number resolved, so a typo
          // is not silently swallowed: an admin sees the request, notices that
          // no student answered to it and can follow it up. Only `student_id`
          // differs, and the reply below is identical either way - answering
          // "no student found" would make this public form an oracle over a
          // printed identifier that anyone could probe, one sign-up at a time.
          // Deliberately NOT `UPDATE students SET parent_id`: knowing an
          // admission number must not be enough to read a child's grades, so
          // the request sits in the admin queue until it is approved.
          await tx`
            INSERT INTO parent_link_requests (parent_id, student_id, admission_number)
            VALUES (${created.id}, ${students[0]?.id ?? null}, ${childAdmissionNumber})
          `
        }

        return created
      })
    } catch (err: any) {
      if (err?.message === "EMAIL_EXISTS") {
        return NextResponse.json({ error: "Cette adresse email est déjà enregistrée" }, { status: 409 })
      }
      throw err
    }

    const linkPending = safeRole === "parent" && childAdmissionNumber !== null

    return NextResponse.json(
      {
        success: true,
        parentLink: linkPending ? "pending" : undefined,
        // Deliberately phrased for both outcomes: it reads the same whether or
        // not the admission number resolved, so the reply carries no signal
        // about which numbers exist.
        message: linkPending
          ? "Compte créé. Si le numéro d’admission correspond à un élève, votre demande de rattachement attend la validation d’un administrateur."
          : "Compte créé. Vous allez être redirigé vers la connexion.",
        user: {
          id: user.id,
          email: user.email,
          name: user.full_name,
          role: user.role,
        },
      },
      { status: 201 },
    )
  } catch (error: any) {
    console.error("Registration error:", error)
    return NextResponse.json({ error: "Erreur interne du serveur" }, { status: 500 })
  }
}
