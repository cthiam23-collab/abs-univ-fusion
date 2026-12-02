import { NextResponse } from "next/server"
import { sql } from "@/lib/db"
import { getAdminSession } from "@/lib/session-server"

const INTERN_STATUSES = ["planned", "active", "completed", "withdrawn"] as const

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
      SELECT id, partner_id, student_id, full_name, program, status, starts_on, ends_on, created_at
      FROM partner_interns
      WHERE partner_id = ${partnerId}
      ORDER BY created_at DESC
    `

    return NextResponse.json({
      interns: rows.map((r: any) => ({
        id: r.id,
        partnerId: r.partner_id,
        studentId: r.student_id,
        fullName: r.full_name,
        program: r.program,
        status: r.status,
        startsOn: r.starts_on,
        endsOn: r.ends_on,
        createdAt: r.created_at,
      })),
    })
  } catch (error) {
    console.error("[admin/partner-interns GET]", error)
    return NextResponse.json({ error: "Failed to fetch interns" }, { status: 500 })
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
    const fullName = typeof body?.fullName === "string" ? body.fullName.trim() : ""
    const program = typeof body?.program === "string" ? body.program.trim() || null : null
    const status = INTERN_STATUSES.includes(body?.status) ? body.status : "active"
    const studentId = body?.studentId || null
    const startsOn = body?.startsOn || null
    const endsOn = body?.endsOn || null

    if (!partnerId) {
      return NextResponse.json({ error: "partnerId is required" }, { status: 400 })
    }
    if (!fullName) {
      return NextResponse.json({ error: "Full name is required" }, { status: 400 })
    }

    const rows = await sql`
      INSERT INTO partner_interns (partner_id, student_id, full_name, program, status, starts_on, ends_on)
      VALUES (${partnerId}, ${studentId}, ${fullName}, ${program}, ${status}, ${startsOn}, ${endsOn})
      RETURNING id, partner_id, student_id, full_name, program, status, starts_on, ends_on, created_at
    `

    const r = rows[0]
    return NextResponse.json(
      {
        id: r.id,
        partnerId: r.partner_id,
        studentId: r.student_id,
        fullName: r.full_name,
        program: r.program,
        status: r.status,
        startsOn: r.starts_on,
        endsOn: r.ends_on,
        createdAt: r.created_at,
      },
      { status: 201 },
    )
  } catch (error) {
    console.error("[admin/partner-interns POST]", error)
    return NextResponse.json({ error: "Failed to create intern" }, { status: 500 })
  }
}
