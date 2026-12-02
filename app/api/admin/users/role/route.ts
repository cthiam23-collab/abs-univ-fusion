import { NextResponse } from "next/server"
import { getAdminSession } from "@/lib/session-server"
import { sqlClient } from "@/lib/db"
import { isAssignableRole } from "@/lib/roles"

/**
 * `external_partner` figure dans ASSIGNABLE_ROLES (lib/roles.ts) alors qu'il est
 * volontairement absent de SELF_SERVICE_ROLES : personne ne peut se déclarer
 * partenaire à l'inscription, ce point d'entrée l'accorde sous session admin.
 */

export async function PATCH(request: Request) {
  const session = await getAdminSession()
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  try {
    const { userId, email, role } = await request.json()

    if (!isAssignableRole(role)) {
      return NextResponse.json(
        { error: "Unknown role." },
        { status: 400 },
      )
    }
    if (!userId && !email) {
      return NextResponse.json({ error: "userId or email is required" }, { status: 400 })
    }

    // Mêmes garde-fous que `PUT /api/admin/users/[id]` : la liste des comptes
    // change maintenant un rôle en un clic, et cette voie ne doit pas permettre à
    // un admin de se retirer le sien ni de rétrograder le dernier admin actif —
    // plus personne ne pourrait alors attribuer de rôle.
    //
    // La garde et l'UPDATE tiennent dans une seule transaction verrouillée sur
    // les lignes admin actives (`SELECT … FOR UPDATE`) : deux admins qui se
    // rétrogradent l'un l'autre en même temps ne peuvent pas tous deux passer
    // le test « dernier admin », puisque le verrou sérialise les deux écritures.
    const result = await sqlClient.begin(async (tx: any) => {
      const target = userId
        ? await tx`SELECT id, role FROM users WHERE id = ${userId}`
        : await tx`SELECT id, role FROM users WHERE lower(email) = lower(${email})`

      if (target.length === 0) {
        return { kind: "error" as const, status: 404, error: "User not found" }
      }

      const current = target[0] as { id: string; role: string }
      if (role !== "admin") {
        // Verrouille toutes les lignes admin actives pour sérialiser les
        // rétrogradations concurrentes (voir createPasswordReset pour le même
        // motif avec la ligne `users`).
        await tx`SELECT id FROM users WHERE role = 'admin' AND is_active = true FOR UPDATE`

        if (current.id === session.id) {
          return { kind: "error" as const, status: 400, error: "You cannot remove your own admin role." }
        }
        if (current.role === "admin") {
          const [{ count }] = await tx`
            SELECT count(*)::int AS count
            FROM users
            WHERE role = 'admin' AND is_active = true AND id <> ${current.id}
          `
          if (count === 0) {
            return { kind: "error" as const, status: 400, error: "Cannot demote the last admin." }
          }
        }
      }

      const rows = userId
        ? await tx`UPDATE users SET role = ${role}::user_role WHERE id = ${userId} RETURNING id, email, role`
        : await tx`UPDATE users SET role = ${role}::user_role WHERE email = ${email} RETURNING id, email, role`

      if (rows.length === 0) {
        return { kind: "error" as const, status: 404, error: "User not found" }
      }

      return { kind: "ok" as const, user: rows[0] }
    })

    if (result.kind === "error") {
      return NextResponse.json({ error: result.error }, { status: result.status })
    }

    // Le rôle change mais les sessions en cours ne sont pas touchées : getSession()
    // relit `users` à chaque requête, donc un jeton existant prend le nouveau rôle
    // immédiatement.
    return NextResponse.json({ user: result.user })
  } catch (error) {
    console.error("[admin/users/role]", error)
    return NextResponse.json({ error: "Failed to update role" }, { status: 500 })
  }
}
