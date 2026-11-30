import { getSession, type SessionUser } from "@/lib/session-server"

export type AdminSession = SessionUser

/**
 * Vérifie le cookie de session et retourne l'utilisateur si celui-ci
 * est un admin actif. Retourne null sinon.
 *
 * La session elle-même est lue à un seul endroit — `getSession()` dans
 * `lib/session-server.ts`, la même requête que les tableaux de bord — et il ne
 * reste ici que la garde propre à `/admin`.
 */
export async function getAdminSession(): Promise<AdminSession | null> {
  const user = await getSession()
  return user?.role === "admin" ? user : null
}
