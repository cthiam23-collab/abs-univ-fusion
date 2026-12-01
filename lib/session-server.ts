import { cookies } from "next/headers"
import { sql } from "@/lib/db"
import type { UserRole } from "@/lib/types/user"

/**
 * Nom du cookie qui porte le jeton de session du site.
 *
 * `/api/auth/login` le pose, `getSession()` le relit, `/api/auth/logout` et
 * `/api/auth/reset-password` l'effacent : une seule constante pour que ces
 * quatre endroits ne puissent pas diverger.
 */
export const SESSION_COOKIE = "session_token"

export type SessionUser = {
  id: string
  email: string
  full_name: string
  role: UserRole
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
    const token = (await cookies()).get(SESSION_COOKIE)?.value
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

/**
 * The same session, restricted to an active admin.
 *
 * It lives here rather than next to `/admin/admissions` because the admin API
 * routes need it too: the hand-written copies they used to carry joined
 * `sessions`/`users` themselves and forgot `u.is_active`, so a deactivated
 * admin kept write access. Everything that gates on the admin role goes
 * through this function, so the check exists once.
 */
export async function getAdminSession(): Promise<SessionUser | null> {
  const user = await getSession()
  return user?.role === "admin" ? user : null
}

export type AuthSession = {
  user: { id: string; email: string; name: string; role: UserRole }
}

/**
 * The same session, in the shape the API routes already destructure.
 *
 * Those routes were written against next-auth's `getServerSession`, which now
 * returns null for everyone: the NextAuth route is gone and GoTrue never held a
 * site account. This keeps `session.user.role` / `session.user.id` working while
 * reading the cookie `/api/auth/login` sets.
 *
 * @deprecated Pont de compatibilité pour les routes écrites contre
 * `getServerSession`. Le code neuf appelle `getSession()` — ou
 * `getAdminSession()` pour un contrôle réservé aux administrateurs — et lit le
 * `SessionUser` du site directement, sans passer par la forme next-auth.
 */
export async function getAuthSession(): Promise<AuthSession | null> {
  const user = await getSession()
  if (!user) return null

  return {
    user: {
      id: user.id,
      email: user.email,
      name: user.full_name,
      role: user.role,
    },
  }
}
