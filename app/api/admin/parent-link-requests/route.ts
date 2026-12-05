import { type NextRequest, NextResponse } from "next/server"
import { getAdminSession } from "@/lib/session-server"
import { sql } from "@/lib/db"

/**
 * The approval queue for parent accounts that named a child at registration.
 *
 * Registration writes `parent_link_requests`, never `students.parent_id`; this
 * is the only place an admin sees those claims. `?status=all` returns decided
 * rows too, newest first, so a rejected claim can be checked afterwards.
 *
 * A claim whose admission number matched no student is included with
 * `student_unresolved: true` and no student fields: that row is why a parent
 * who mistyped a number is not simply lost. It cannot be approved until the
 * number is corrected - by the admin from this queue (`action: "correct"` on
 * the PATCH route) or by the parent from their own account - though it can
 * always be rejected.
 */
export async function GET(request: NextRequest) {
  try {
    const session = await getAdminSession()
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const status = searchParams.get("status") || "pending"
    const wanted = status === "all" ? null : status
    if (wanted !== null && !["pending", "approved", "rejected"].includes(wanted)) {
      return NextResponse.json({ error: "Unknown status" }, { status: 400 })
    }

    const rows = await sql(
      `SELECT r.id,
              r.status,
              r.admission_number,
              r.created_at,
              r.decided_at,
              r.parent_id,
              p.full_name AS parent_name,
              p.email AS parent_email,
              r.student_id,
              (r.student_id IS NULL) AS student_unresolved,
              s.admission_number AS student_admission_number,
              su.full_name AS student_name,
              s.parent_id AS student_parent_id,
              COALESCE(s.parent_id IS NOT NULL AND s.parent_id <> r.parent_id, false)
                AS linked_to_someone_else
         FROM parent_link_requests r
         JOIN users p ON p.id = r.parent_id
         LEFT JOIN students s ON s.id = r.student_id
         LEFT JOIN users su ON su.id = s.user_id
        WHERE ($1::text IS NULL OR r.status = $1)
        ORDER BY r.created_at ${wanted === "pending" ? "ASC" : "DESC"}`,
      [wanted],
    )

    return NextResponse.json({ data: rows })
  } catch (error) {
    console.error("Error fetching parent link requests:", error)
    return NextResponse.json({ error: "Failed to fetch parent link requests" }, { status: 500 })
  }
}
