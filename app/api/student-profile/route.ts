import { type NextRequest, NextResponse } from "next/server"
import { getSession } from "@/lib/session-server"
import { sql } from "@/lib/db"

/**
 * The signed-in user's own profile, in the shape
 * `components/student-portal/student-profile.tsx` renders.
 *
 * A registered account is a `users` row only; the academic half (`students`,
 * current `classes`) may not exist yet, so every column is optional and the
 * card shows what is known instead of failing.
 */

type ProfileRow = {
  full_name: string
  email: string
  phone: string | null
  admission_number: string | null
  date_of_birth: string | Date | null
  class_name: string | null
  class_level: string | null
  parent_phone: string | null
}

const PROFILE_QUERY = `
  SELECT u.full_name, u.email, u.phone,
         s.admission_number, s.date_of_birth,
         (SELECT cl.name FROM class_enrollments ce
            JOIN classes cl ON cl.id = ce.class_id
           WHERE ce.student_id = s.id AND ce.status = 'active'
           ORDER BY ce.enrollment_date DESC LIMIT 1) AS class_name,
         (SELECT cl.level FROM class_enrollments ce
            JOIN classes cl ON cl.id = ce.class_id
           WHERE ce.student_id = s.id AND ce.status = 'active'
           ORDER BY ce.enrollment_date DESC LIMIT 1) AS class_level,
         (SELECT pu.phone FROM users pu WHERE pu.id = s.parent_id) AS parent_phone
    FROM users u
    LEFT JOIN students s ON s.user_id = u.id
   WHERE u.id = $1
   LIMIT 1
`

function isoDate(value: string | Date | null): string {
  if (!value) return ""
  if (value instanceof Date) return value.toISOString().slice(0, 10)
  return String(value).slice(0, 10)
}

function toProfile(row: ProfileRow) {
  return {
    name: row.full_name ?? "",
    email: row.email ?? "",
    studentId: row.admission_number ?? "",
    program: row.class_name ?? "",
    year: row.class_level ?? "",
    dateOfBirth: isoDate(row.date_of_birth),
    phoneNumber: row.phone ?? "",
    // `users` has no address column and `students` has no emergency contact:
    // the parent's phone is the only contact detail the schema actually holds.
    address: "",
    emergencyContact: row.parent_phone ?? "",
  }
}

async function readProfile(userId: string) {
  const result = await sql(PROFILE_QUERY, [userId])
  return result.length > 0 ? toProfile(result[0] as ProfileRow) : null
}

export async function GET() {
  try {
    const session = await getSession()
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const profile = await readProfile(session.id)
    if (!profile) {
      return NextResponse.json({ error: "Profile not found" }, { status: 404 })
    }

    return NextResponse.json(profile)
  } catch (error) {
    console.error("Error fetching student profile:", error)
    return NextResponse.json({ error: "Failed to fetch student profile" }, { status: 500 })
  }
}

export async function PUT(request: NextRequest) {
  try {
    const session = await getSession()
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const body = await request.json()
    const { phoneNumber } = body ?? {}

    if (phoneNumber !== undefined && typeof phoneNumber !== "string") {
      return NextResponse.json({ error: "phoneNumber must be a string" }, { status: 400 })
    }

    if (typeof phoneNumber === "string") {
      const trimmed = phoneNumber.trim()
      if (trimmed.length > 20) {
        // users.phone is varchar(20); Postgres would reject it mid-update.
        return NextResponse.json({ error: "Phone number is too long" }, { status: 400 })
      }

      await sql(
        `UPDATE users SET phone = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2`,
        [trimmed === "" ? null : trimmed, session.id],
      )
    }

    const profile = await readProfile(session.id)
    if (!profile) {
      return NextResponse.json({ error: "Profile not found" }, { status: 404 })
    }

    return NextResponse.json(profile)
  } catch (error) {
    console.error("Error updating student profile:", error)
    return NextResponse.json({ error: "Failed to update student profile" }, { status: 500 })
  }
}
