import { NextResponse } from "next/server"
import { sqlClient } from "@/lib/db"
import { getAdminSession } from "@/lib/session-server"
import { isAssignableRole } from "@/lib/roles"

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getAdminSession()
  if (!session) {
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
    // Garde et UPDATE tiennent dans une transaction verrouillée sur les lignes
    // admin actives (`SELECT … FOR UPDATE`), pour qu'une rétrogradation
    // concurrente ne puisse pas passer le test « dernier admin ».
    const result = await sqlClient.begin(async (tx: any) => {
      if (role !== undefined && role !== "admin") {
        // Verrouille toutes les lignes admin actives pour sérialiser les
        // rétrogradations concurrentes.
        await tx`SELECT id FROM users WHERE role = 'admin' AND is_active = true FOR UPDATE`

        if (id === session.id) {
          return { kind: "error" as const, status: 400, error: "You cannot remove your own admin role." }
        }
        const [{ count }] = await tx`
          SELECT count(*)::int AS count
          FROM users
          WHERE role = 'admin' AND is_active = true AND id <> ${id}
        `
        if (count === 0) {
          return { kind: "error" as const, status: 400, error: "Cannot demote the last admin." }
        }
      }

      const rows = await tx`
        UPDATE users
        SET role = COALESCE(${role ?? null}::user_role, role),
            full_name = COALESCE(${name ?? null}, full_name),
            updated_at = now()
        WHERE id = ${id}
        RETURNING id, email, full_name, role, is_active, created_at
      `

      if (rows.length === 0) {
        return { kind: "error" as const, status: 404, error: "User not found." }
      }

      return { kind: "ok" as const, row: rows[0] }
    })

    if (result.kind === "error") {
      return NextResponse.json({ error: result.error }, { status: result.status })
    }

    const row = result.row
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
  const session = await getAdminSession()
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  try {
    const { id } = await params

    if (id === session.id) {
      return NextResponse.json({ error: "You cannot delete your own account." }, { status: 400 })
    }

    // Même motif que le changement de rôle : le compte visé et le nombre
    // d'admins actifs sont lus sous le verrou des lignes admin, et la
    // suppression se fait dans la même transaction. Sans cela, deux suppressions
    // simultanées des deux derniers admins pourraient toutes deux voir « il en
    // reste un autre » et laisser l'administration sans personne.
    const result = await sqlClient.begin(async (tx: any) => {
      await tx`SELECT id FROM users WHERE role = 'admin' AND is_active = true FOR UPDATE`

      const [target] = await tx`SELECT id, role FROM users WHERE id = ${id}`
      if (!target) {
        return { kind: "error" as const, status: 404, error: "User not found" }
      }
      if (target.role === "admin") {
        const [{ count }] = await tx`
          SELECT count(*)::int AS count
          FROM users
          WHERE role = 'admin' AND is_active = true AND id <> ${id}
        `
        if (count === 0) {
          return { kind: "error" as const, status: 400, error: "Cannot delete the last admin." }
        }
      }

      // Les sessions et les jetons de réinitialisation partent avec le compte
      // (ON DELETE CASCADE) : aucune connexion ne survit à la suppression.
      await tx`DELETE FROM users WHERE id = ${id}`
      return { kind: "ok" as const }
    })

    if (result.kind === "error") {
      return NextResponse.json({ error: result.error }, { status: result.status })
    }

    return NextResponse.json({ message: "User deleted successfully" })
  } catch (error) {
    console.error("[admin/users DELETE]", error)
    return NextResponse.json({ error: "Failed to delete user" }, { status: 500 })
  }
}
