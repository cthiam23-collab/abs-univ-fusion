import { type NextRequest, NextResponse } from "next/server"
import { rateLimit, tooManyRequests } from "@/lib/rate-limit"
import { consumePasswordReset, MIN_PASSWORD_LENGTH } from "@/lib/password-reset"
import { SESSION_COOKIE } from "@/lib/session-server"

const LINK_INVALID = "Ce lien n'est plus valide. Demandez un nouveau lien de réinitialisation."

export async function POST(request: NextRequest) {
  const limit = rateLimit(request, { key: "reset-password", limit: 10, windowMs: 15 * 60 * 1000 })
  if (!limit.allowed) return tooManyRequests(limit)

  let body: { token?: unknown; password?: unknown }
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 })
  }

  const { token, password } = body
  if (typeof token !== "string" || token.length < 16) {
    return NextResponse.json({ error: LINK_INVALID }, { status: 400 })
  }
  if (typeof password !== "string" || password.length < MIN_PASSWORD_LENGTH) {
    return NextResponse.json(
      { error: `Le mot de passe doit contenir au moins ${MIN_PASSWORD_LENGTH} caractères.` },
      { status: 400 },
    )
  }

  try {
    const outcome = await consumePasswordReset(token, password)

    if (!outcome.ok) {
      // `used`, `expired` et `invalid` partagent le même message : distinguer
      // « déjà utilisé » de « inconnu » renseignerait un attaquant sans aider
      // l'utilisateur, qui doit de toute façon redemander un lien.
      return NextResponse.json({ error: LINK_INVALID }, { status: 400 })
    }

    const response = NextResponse.json({ success: true })
    // Les sessions ont été supprimées en base ; on efface aussi le cookie pour
    // que le navigateur courant ne garde pas un jeton mort.
    response.cookies.set(SESSION_COOKIE, "", { path: "/", maxAge: 0 })
    return response
  } catch (error) {
    console.error("[reset-password]", error)
    return NextResponse.json({ error: "Une erreur est survenue. Réessayez." }, { status: 500 })
  }
}
