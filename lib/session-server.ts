import { cookies } from "next/headers"
import { sql } from "@/lib/db"

export type SessionUser = {
  id: string
  email: string
  full_name: string
  role: string
}

/**
 * The signed-in user, read from the session the site itself creates.
 *
 * `/api/auth/login` writes a `session_token` cookie and a row in `sessions`
 * (both in the site's own database, abs_DATABASE_URL); this reads them back.
 * It is the same path `/admin` uses, generalised past the admin role, and it is
 * the only session the site has: NextAuth/GoTrue was removed because nothing
 * ever signed in through it.
 *
 * Returns null when there is no cookie, the row expired, or the user is
 * deactivated — the caller decides whether that is a redirect or a gate.
 */
export async function getSession(): Promise<SessionUser | null> {
  try {
    const token = (await cookies()).get("session_token")?.value
    if (!token) return null

    const rows = await sql`
      SELECT u.id, u.email, u.full_name, u.role
      FROM sessions s
      JOIN users u ON u.id = s.user_id
      WHERE s.token = ${token}
        AND s.expires_at > now()
        AND u.is_active = true
      LIMIT 1
    `

    return rows.length > 0 ? (rows[0] as SessionUser) : null
  } catch (error) {
    console.error("[getSession]", error)
    return null
  }
}
