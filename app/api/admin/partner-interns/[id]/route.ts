import { NextResponse } from "next/server"
import { sql } from "@/lib/db"
import { getAdminSession } from "@/lib/session-server"

const INTERN_STATUSES = ["planned", "active", "completed", "withdrawn"] as const

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getAdminSession()
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  try {
    const { id } = await params
    const body = await request.json()
    const fullName = typeof body?.fullName === "string" ? body.fullName.trim() : undefined
    const program = body?.program !== undefined
      ? (typeof body.program === "string" ? body.program.trim() || null : null)
      : undefined
    const status = body?.status !== undefined
      ? (INTERN_STATUSES.includes(body.status) ? body.status : null)
      : undefined
    if (status === null) {
      return NextResponse.json({ error: "Unknown status" }, { status: 400 })
    }
    const studentId = body?.studentId !== undefined ? (body.studentId || null) : undefined
    const startsOn = body?.startsOn !== undefined ? (body.startsOn || null) : undefined
    const endsOn = body?.endsOn !== undefined ? (body.endsOn || null) : undefined

    if (fullName !== undefined && fullName.length === 0) {
      return NextResponse.json({ error: "Full name cannot be empty" }, { status: 400 })
    }

    const rows = await sql`
      UPDATE partner_interns
      SET full_name = COALESCE(${fullName ?? null}, full_name),
          program = CASE WHEN ${program === undefined} THEN program ELSE ${program} END,
          status = COALESCE(${status ?? null}, status),
          student_id = CASE WHEN ${studentId === undefined} THEN student_id ELSE ${studentId} END,
          starts_on = CASE WHEN ${startsOn === undefined} THEN starts_on ELSE ${startsOn} END,
          ends_on = CASE WHEN ${endsOn === undefined} THEN ends_on ELSE ${endsOn} END
      WHERE id = ${id}
      RETURNING id, partner_id, student_id, full_name, program, status, starts_on, ends_on, created_at
    `

    if (rows.length === 0) {
      return NextResponse.json({ error: "Intern not found" }, { status: 404 })
    }
    const r = rows[0]
    return NextResponse.json({
      id: r.id,
      partnerId: r.partner_id,
      studentId: r.student_id,
      fullName: r.full_name,
      program: r.program,
      status: r.status,
      startsOn: r.starts_on,
      endsOn: r.ends_on,
      createdAt: r.created_at,
    })
  } catch (error) {
    console.error("[admin/partner-interns PUT]", error)
    return NextResponse.json({ error: "Failed to update intern" }, { status: 500 })
  }
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getAdminSession()
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  try {
    const { id } = await params
    const rows = await sql`DELETE FROM partner_interns WHERE id = ${id} RETURNING id`
    if (rows.length === 0) {
      return NextResponse.json({ error: "Intern not found" }, { status: 404 })
    }
    return NextResponse.json({ message: "Intern deleted" })
  } catch (error) {
    console.error("[admin/partner-interns DELETE]", error)
    return NextResponse.json({ error: "Failed to delete intern" }, { status: 500 })
  }
}
