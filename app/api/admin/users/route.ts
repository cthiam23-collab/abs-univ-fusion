import { NextResponse } from "next/server"
import { sql } from "@/lib/db"
import { getAuthSession } from "@/lib/session-server"
import { isAssignableRole } from "@/lib/roles"

const PAGE_SIZE = 10

/**
 * Liste les comptes réels de `users`. Cette route lisait auparavant un tableau en
 * mémoire (`@/data/users`) : l'écran d'administration affichait quatre personnes
 * fictives et n'avait donc aucun moyen de promouvoir un vrai compte, partenaire
 * compris. Toute écriture passe par `PATCH /api/admin/users/role` ou par
 * `/api/admin/users/[id]`.
 */
export async function GET(request: Request) {
  const session = await getAuthSession()
  if (!session || session.user.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  try {
    const { searchParams } = new URL(request.url)
    const page = Math.max(1, Number(searchParams.get("page")) || 1)
    const role = searchParams.get("role")
    const roleFilter = role && isAssignableRole(role) ? role : null
    const term = (searchParams.get("search") || "").trim()
    const like = `%${term}%`

    const rows = await sql`
      SELECT id, email, full_name, role, is_active, created_at
      FROM users
      WHERE (${roleFilter}::text IS NULL OR role::text = ${roleFilter})
        AND (
          ${term} = ''
          OR email ILIKE ${like}
          OR full_name ILIKE ${like}
        )
      ORDER BY created_at DESC, email ASC
      LIMIT ${PAGE_SIZE} OFFSET ${(page - 1) * PAGE_SIZE}
    `

    const [{ count }] = await sql`
      SELECT count(*)::int AS count
      FROM users
      WHERE (${roleFilter}::text IS NULL OR role::text = ${roleFilter})
        AND (
          ${term} = ''
          OR email ILIKE ${like}
          OR full_name ILIKE ${like}
        )
    `

    return NextResponse.json({
      users: rows.map((row: any) => ({
        id: row.id,
        name: row.full_name,
        email: row.email,
        role: row.role,
        isActive: row.is_active,
        createdAt: row.created_at,
      })),
      total: count,
      page,
      usersPerPage: PAGE_SIZE,
    })
  } catch (error) {
    console.error("[admin/users GET]", error)
    return NextResponse.json({ error: "Failed to fetch users" }, { status: 500 })
  }
}

/**
 * La création de compte n'appartient pas à cet écran : l'inscription est publique
 * et fixe elle-même un mot de passe, alors qu'un compte créé ici sans mot de passe
 * serait inutilisable jusqu'à une réinitialisation — donc inaccessible tant que
 * l'envoi de mail n'est pas confirmé. L'écran ne propose plus ce bouton.
 */
export async function POST() {
  const session = await getAuthSession()
  if (!session || session.user.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  return NextResponse.json(
    { error: "Accounts are created through the public registration form." },
    { status: 405 },
  )
}
