import { NextResponse } from "next/server"
import { getAuthSession } from "@/lib/session-server"
import { sql } from "@/lib/db"

/**
 * Les rôles qu'un admin peut attribuer. `external_partner` en fait partie alors
 * qu'il est volontairement absent d'`ALLOWED_ROLES` dans
 * app/api/auth/register/route.ts : personne ne peut se déclarer partenaire à
 * l'inscription, seul ce point d'entrée l'accorde, sous session admin.
 */
const ASSIGNABLE_ROLES = ["admin", "staff", "teacher", "student", "parent", "external_partner"]

export async function PATCH(request: Request) {
  const session = await getAuthSession()
  if (!session || session.user.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  try {
    const { userId, email, role } = await request.json()

    if (!role || !ASSIGNABLE_ROLES.includes(role)) {
      return NextResponse.json(
        { error: `Unknown role. Expected one of: ${ASSIGNABLE_ROLES.join(", ")}` },
        { status: 400 },
      )
    }
    if (!userId && !email) {
      return NextResponse.json({ error: "userId or email is required" }, { status: 400 })
    }

    // Le rôle change mais les sessions en cours ne sont pas touchées : getSession()
    // relit `users` à chaque requête, donc un jeton existant prend le nouveau rôle
    // immédiatement.
    const rows = userId
      ? await sql`UPDATE users SET role = ${role}::user_role WHERE id = ${userId} RETURNING id, email, role`
      : await sql`UPDATE users SET role = ${role}::user_role WHERE email = ${email} RETURNING id, email, role`

    if (rows.length === 0) {
      return NextResponse.json({ error: "User not found" }, { status: 404 })
    }

    return NextResponse.json({ user: rows[0] })
  } catch (error) {
    console.error("[admin/users/role]", error)
    return NextResponse.json({ error: "Failed to update role" }, { status: 500 })
  }
}
