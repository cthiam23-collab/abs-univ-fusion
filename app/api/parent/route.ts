import { NextResponse } from "next/server"
import { sql } from "@/lib/db"
import { getSession } from "@/lib/session-server"

/**
 * What a parent's own records actually hold.
 *
 * The parent/child link is `students.parent_id`; fees and grades hang off the
 * student, payments off the fee, messages off the user. Nothing here is
 * inferred: a parent with no linked student gets zeroes, and `averageScore`
 * stays null until a child has a scored grade. `grades` stores a mark out of
 * 100 plus a letter (`grade_scale` A–F) — the schema has no GPA scale, so this
 * endpoint reports the average mark instead of inventing a GPA.
 */
export async function GET() {
  const session = await getSession()

  if (!session || session.role !== "parent") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const parentId = session.id

  const [children] = await sql`
    SELECT count(*)::int AS count
    FROM students
    WHERE parent_id = ${parentId}
  `

  // Billed = every fee of every linked student; paid = completed payments on
  // those fees. A pending or failed payment is not money received.
  const [balance] = await sql`
    SELECT
      COALESCE((
        SELECT SUM(f.amount)
        FROM fees f
        JOIN students s ON s.id = f.student_id
        WHERE s.parent_id = ${parentId}
      ), 0) AS billed,
      COALESCE((
        SELECT SUM(p.amount)
        FROM payments p
        JOIN fees f ON f.id = p.fee_id
        JOIN students s ON s.id = f.student_id
        WHERE s.parent_id = ${parentId} AND p.status = 'completed'
      ), 0) AS paid
  `

  const [grades] = await sql`
    SELECT AVG(g.score) AS average
    FROM grades g
    JOIN students s ON s.id = g.student_id
    WHERE s.parent_id = ${parentId} AND g.score IS NOT NULL
  `

  const [inbox] = await sql`
    SELECT count(*)::int AS unread
    FROM messages
    WHERE recipient_id = ${parentId} AND is_read IS NOT TRUE
  `

  // What registration queued, so a parent whose child is not linked yet is told
  // why instead of being shown zeroes. `students.parent_id` is only written on
  // approval, so an `approved` row here is history, not a second source of truth.
  // The inner joins deliberately drop unresolved claims (student_id NULL):
  // telling the parent "that number does not exist" would make sign-up an oracle
  // again, one account at a time. Those rows belong to the admin queue only.
  const linkRequests = await sql`
    SELECT r.status, r.admission_number, r.created_at, r.decided_at,
           su.full_name AS student_name
    FROM parent_link_requests r
    JOIN students s ON s.id = r.student_id
    JOIN users su ON su.id = s.user_id
    WHERE r.parent_id = ${parentId}
    ORDER BY r.created_at DESC
  `

  const outstanding = Math.max(0, Number(balance.billed) - Number(balance.paid))

  return NextResponse.json({
    childrenCount: children.count,
    averageScore: grades.average === null ? null : Math.round(Number(grades.average) * 10) / 10,
    outstandingBalance: outstanding,
    unreadMessages: inbox.unread,
    linkRequests,
  })
}
