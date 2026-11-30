import { NextResponse } from "next/server"
import { sql } from "@/lib/db"
import { getAuthSession } from "@/lib/session-server"
import { isAssignableRole } from "@/lib/roles"

/** Nombre d'administrateurs actifs, en excluant éventuellement un compte. */
async function otherActiveAdmins(excludeId: string): Promise<number> {
  const [{ count }] = await sql`
    SELECT count(*)::int AS count
    FROM users
    WHERE role = 'admin' AND is_active = true AND id <> ${excludeId}
  `
  return count
}

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getAuthSession()
  if (!session || session.user.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  try {
    const { id } = await params
    const body = await request.json()
    const role = body?.role
    const name = typeof body?.name === "string" ? body.name.trim() : undefined

    if (role !== undefined && !isAssignableRole(role)) {
      return NextResponse.json({ error: "Unknown role." }, { status: 400 })
    }
    if (name !== undefined && name.length === 0) {
      return NextResponse.json({ error: "Name cannot be empty." }, { status: 400 })
    }
    if (role === undefined && name === undefined) {
      return NextResponse.json({ error: "Nothing to update." }, { status: 400 })
    }

    // Deux garde-fous : un admin ne peut pas se retirer son propre rôle (il se
    // verrouillerait hors de l'écran d'administration), et le dernier admin actif
    // ne peut pas être rétrogradé, sinon plus personne ne peut attribuer de rôle.
    if (role !== undefined && role !== "admin") {
      if (id === session.user.id) {
        return NextResponse.json(
          { error: "You cannot remove your own admin role." },
          { status: 400 },
        )
      }
      if ((await otherActiveAdmins(id)) === 0) {
        return NextResponse.json({ error: "Cannot demote the last admin." }, { status: 400 })
      }
    }

    const rows = await sql`
      UPDATE users
      SET role = COALESCE(${role ?? null}::user_role, role),
          full_name = COALESCE(${name ?? null}, full_name),
          updated_at = now()
      WHERE id = ${id}
      RETURNING id, email, full_name, role, is_active, created_at
    `

    if (rows.length === 0) {
      return NextResponse.json({ error: "User not found" }, { status: 404 })
    }

    const row = rows[0]
    return NextResponse.json({
      id: row.id,
      name: row.full_name,
      email: row.email,
      role: row.role,
      isActive: row.is_active,
      createdAt: row.created_at,
    })
  } catch (error) {
    console.error("[admin/users PUT]", error)
    return NextResponse.json({ error: "Failed to update user" }, { status: 500 })
  }
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getAuthSession()
  if (!session || session.user.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  try {
    const { id } = await params

    if (id === session.user.id) {
      return NextResponse.json({ error: "You cannot delete your own account." }, { status: 400 })
    }

    const [target] = await sql`SELECT role FROM users WHERE id = ${id}`
    if (!target) {
      return NextResponse.json({ error: "User not found" }, { status: 404 })
    }
    if (target.role === "admin" && (await otherActiveAdmins(id)) === 0) {
      return NextResponse.json({ error: "Cannot delete the last admin." }, { status: 400 })
    }

    // Les sessions et les jetons de réinitialisation partent avec le compte
    // (ON DELETE CASCADE) : aucune connexion ne survit à la suppression.
    await sql`DELETE FROM users WHERE id = ${id}`
    return NextResponse.json({ message: "User deleted successfully" })
  } catch (error) {
    console.error("[admin/users DELETE]", error)
    return NextResponse.json({ error: "Failed to delete user" }, { status: 500 })
  }
}
