import { NextResponse } from "next/server"
import { sql } from "@/lib/db"
import { getAdminSession } from "@/lib/session-server"

const PROJECT_STATUSES = ["planned", "active", "paused", "completed"] as const

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getAdminSession()
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  try {
    const { id } = await params
    const body = await request.json()
    const title = typeof body?.title === "string" ? body.title.trim() : undefined
    const status = body?.status !== undefined
      ? (PROJECT_STATUSES.includes(body.status) ? body.status : null)
      : undefined
    if (status === null) {
      return NextResponse.json({ error: "Unknown status" }, { status: 400 })
    }
    const startsOn = body?.startsOn !== undefined ? (body.startsOn || null) : undefined
    const endsOn = body?.endsOn !== undefined ? (body.endsOn || null) : undefined

    if (title !== undefined && title.length === 0) {
      return NextResponse.json({ error: "Title cannot be empty" }, { status: 400 })
    }

    const rows = await sql`
      UPDATE partner_projects
      SET title = COALESCE(${title ?? null}, title),
          status = COALESCE(${status ?? null}, status),
          starts_on = CASE WHEN ${startsOn === undefined} THEN starts_on ELSE ${startsOn} END,
          ends_on = CASE WHEN ${endsOn === undefined} THEN ends_on ELSE ${endsOn} END
      WHERE id = ${id}
      RETURNING id, partner_id, title, status, starts_on, ends_on, created_at
    `

    if (rows.length === 0) {
      return NextResponse.json({ error: "Project not found" }, { status: 404 })
    }
    const r = rows[0]
    return NextResponse.json({
      id: r.id,
      partnerId: r.partner_id,
      title: r.title,
      status: r.status,
      startsOn: r.starts_on,
      endsOn: r.ends_on,
      createdAt: r.created_at,
    })
  } catch (error) {
    console.error("[admin/partner-projects PUT]", error)
    return NextResponse.json({ error: "Failed to update project" }, { status: 500 })
  }
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getAdminSession()
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  try {
    const { id } = await params
    const rows = await sql`DELETE FROM partner_projects WHERE id = ${id} RETURNING id`
    if (rows.length === 0) {
      return NextResponse.json({ error: "Project not found" }, { status: 404 })
    }
    return NextResponse.json({ message: "Project deleted" })
  } catch (error) {
    console.error("[admin/partner-projects DELETE]", error)
    return NextResponse.json({ error: "Failed to delete project" }, { status: 500 })
  }
}
