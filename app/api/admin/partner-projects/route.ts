import { NextResponse } from "next/server"
import { sql } from "@/lib/db"
import { getAdminSession } from "@/lib/session-server"

const PROJECT_STATUSES = ["planned", "active", "paused", "completed"] as const

export async function GET(request: Request) {
  const session = await getAdminSession()
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  try {
    const { searchParams } = new URL(request.url)
    const partnerId = searchParams.get("partnerId")
    if (!partnerId) {
      return NextResponse.json({ error: "partnerId is required" }, { status: 400 })
    }

    const rows = await sql`
      SELECT id, partner_id, title, status, starts_on, ends_on, created_at
      FROM partner_projects
      WHERE partner_id = ${partnerId}
      ORDER BY created_at DESC
    `

    return NextResponse.json({
      projects: rows.map((r: any) => ({
        id: r.id,
        partnerId: r.partner_id,
        title: r.title,
        status: r.status,
        startsOn: r.starts_on,
        endsOn: r.ends_on,
        createdAt: r.created_at,
      })),
    })
  } catch (error) {
    console.error("[admin/partner-projects GET]", error)
    return NextResponse.json({ error: "Failed to fetch projects" }, { status: 500 })
  }
}

export async function POST(request: Request) {
  const session = await getAdminSession()
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  try {
    const body = await request.json()
    const partnerId = body?.partnerId
    const title = typeof body?.title === "string" ? body.title.trim() : ""
    const status = PROJECT_STATUSES.includes(body?.status) ? body.status : "planned"
    const startsOn = body?.startsOn || null
    const endsOn = body?.endsOn || null

    if (!partnerId) {
      return NextResponse.json({ error: "partnerId is required" }, { status: 400 })
    }
    if (!title) {
      return NextResponse.json({ error: "Title is required" }, { status: 400 })
    }

    const rows = await sql`
      INSERT INTO partner_projects (partner_id, title, status, starts_on, ends_on)
      VALUES (${partnerId}, ${title}, ${status}, ${startsOn}, ${endsOn})
      RETURNING id, partner_id, title, status, starts_on, ends_on, created_at
    `

    const r = rows[0]
    return NextResponse.json(
      {
        id: r.id,
        partnerId: r.partner_id,
        title: r.title,
        status: r.status,
        startsOn: r.starts_on,
        endsOn: r.ends_on,
        createdAt: r.created_at,
      },
      { status: 201 },
    )
  } catch (error) {
    console.error("[admin/partner-projects POST]", error)
    return NextResponse.json({ error: "Failed to create project" }, { status: 500 })
  }
}
