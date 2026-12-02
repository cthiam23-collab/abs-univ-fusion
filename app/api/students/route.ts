import { type NextRequest, NextResponse } from "next/server"
import { getAdminSession, getSession } from "@/lib/session-server"
import { sql } from "@/lib/db"

export async function GET(request: NextRequest) {
  try {
    const session = await getSession()
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const page = Number.parseInt(searchParams.get("page") || "1")
    const limit = Number.parseInt(searchParams.get("limit") || "10")
    const search = searchParams.get("search") || ""
    const status = searchParams.get("status") || "all"
    const offset = (page - 1) * limit

    let query = `
      SELECT 
        s.id, s.user_id, s.admission_number, s.date_of_birth, s.gender, 
        s.enrollment_date, s.status, s.parent_id,
        u.full_name, u.email, u.phone,
        p.full_name AS parent_name, p.email AS parent_email
      FROM students s
      JOIN users u ON s.user_id = u.id
      LEFT JOIN users p ON p.id = s.parent_id
      WHERE 1=1
    `
    const params: any[] = []

    if (search) {
      query += ` AND (u.full_name ILIKE $${params.length + 1} OR u.email ILIKE $${params.length + 2} OR s.admission_number ILIKE $${params.length + 3})`
      params.push(`%${search}%`, `%${search}%`, `%${search}%`)
    }

    if (status !== "all") {
      query += ` AND s.status = $${params.length + 1}`
      params.push(status)
    }

    // Get total count
    const countResult = await sql(`SELECT COUNT(*) as count FROM (${query}) AS student_results`, params)
    const total = Number(countResult[0]?.count || 0)

    query += ` ORDER BY s.enrollment_date DESC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`
    params.push(limit, offset)

    const students = await sql(query, params)
    return NextResponse.json({
      data: students,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    })
  } catch (error) {
    console.error("Error fetching students:", error)
    return NextResponse.json({ error: "Failed to fetch students" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getAdminSession()
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 })
    }

    const body = await request.json()
    const { email, password, fullName, phone, admissionNumber, dateOfBirth, gender, enrollmentDate, parentId } = body

    if (!email || !fullName || !admissionNumber || !dateOfBirth || !enrollmentDate) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 })
    }

    // Create user first
    const userResult = await sql(
      `INSERT INTO users (email, password_hash, full_name, role, phone, is_active) 
       VALUES ($1, $2, $3, $4, $5, true) RETURNING id`,
      [email, password || "temp_password", fullName, "student", phone ?? null],
    )

    if (!userResult.length) {
      throw new Error("Failed to create user")
    }

    const userId = userResult[0].id

    // Validate the linked parent account, if any: it must be an existing user
    // with role 'parent'. Anything else (unknown id, non-parent role) is rejected.
    const linkedParentId = parentId ? String(parentId) : null
    if (linkedParentId) {
      const parentRows = await sql`
        SELECT id FROM users WHERE id = ${linkedParentId} AND role = 'parent' LIMIT 1
      `
      if (parentRows.length === 0) {
        return NextResponse.json(
          { error: "parentId must reference an existing user with role parent" },
          { status: 400 },
        )
      }
    }

    // Create student record, linking to a real parent account when one is chosen.
    const studentResult = await sql(
      `INSERT INTO students (user_id, admission_number, date_of_birth, gender, enrollment_date, status, parent_id)
       VALUES ($1, $2, $3, $4, $5, 'active', $6) RETURNING *`,
      [userId, admissionNumber, dateOfBirth, gender, enrollmentDate, linkedParentId],
    )

    return NextResponse.json(studentResult[0], { status: 201 })
  } catch (error) {
    console.error("Error creating student:", error)
    return NextResponse.json({ error: "Failed to create student" }, { status: 500 })
  }
}
