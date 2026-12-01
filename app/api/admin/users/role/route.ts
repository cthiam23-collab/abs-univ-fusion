import { NextResponse } from "next/server"
import { getAuthSession } from "@/lib/session-server"
import { sql } from "@/lib/db"
import { ASSIGNABLE_ROLES } from "@/lib/roles"

/**
 * `external_partner` figure dans ASSIGNABLE_ROLES (lib/roles.ts) alors qu'il est
 * volontairement absent de SELF_SERVICE_ROLES : personne ne peut se déclarer
 * partenaire à l'inscription, ce point d'entrée l'accorde sous session admin.
 */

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

    // Mêmes garde-fous que `PUT /api/admin/users/[id]` : la liste des comptes
    // change maintenant un rôle en un clic, et cette voie ne doit pas permettre à
    // un admin de se retirer le sien ni de rétrograder le dernier admin actif —
    // plus personne ne pourrait alors attribuer de rôle.
    const target = userId
      ? await sql`SELECT id, role FROM users WHERE id = ${userId}`
      : await sql`SELECT id, role FROM users WHERE lower(email) = lower(${email})`

    if (target.length === 0) {
      return NextResponse.json({ error: "User not found" }, { status: 404 })
    }

    const current = target[0] as { id: string; role: string }
    if (role !== "admin") {
      if (current.id === session.user.id) {
        return NextResponse.json({ error: "You cannot remove your own admin role." }, { status: 400 })
      }
      if (current.role === "admin") {
        const [{ count }] = await sql`
          SELECT count(*)::int AS count
          FROM users
          WHERE role = 'admin' AND is_active = true AND id <> ${current.id}
        `
        if (count === 0) {
          return NextResponse.json({ error: "Cannot demote the last admin." }, { status: 400 })
        }
      }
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
