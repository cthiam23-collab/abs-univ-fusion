import { NextResponse } from "next/server"
import { sql } from "@/lib/db"
import { getSession } from "@/lib/session-server"

/**
 * What a staff or teacher account's own records genuinely hold.
 *
 * Backed only by tables that exist: teachers, classes, class_enrollments,
 * attendance (plus messages for the inbox and class_subjects for the
 * "assigned courses" count, since there is no standalone courses table).
 *
 * - A `teacher` row may exist for the account (`teachers.user_id`); if it
 *   does, every figure below is scoped to that teacher. An account with no
 *   teacher row (pure admin/staff) gets estate-wide aggregates instead.
 * - "Total students" = distinct students enrolled in the teacher's classes
 *   (`class_enrollments` joined to `classes`), or every student otherwise.
 * - "Assigned courses" = `class_subjects` rows for that teacher (a "course"
 *   here is really a class + subject + teacher tuple; there is no courses
 *   table). Reported as null when the account has no teacher row, because an
 *   admin/staff account is not assigned courses.
 * - "Upcoming classes" = `classes` where the teacher is homeroom teacher.
 * - "Attendance entries" = `attendance` rows recorded for the teacher's
 *   classes. Per-student attendance rate / present-vs-absent totals are NOT
 *   derivable from a single scalar without a chosen date range, so they are
 *   not reported here rather than invented.
 * - Unread messages = `messages` where recipient_id = user.id and is_read
 *   IS NOT TRUE (`is_read` may be NULL).
 *
 * Not available from these tables (and therefore not reported): a GPA/score
 * (grades is a separate table, not part of this endpoint), fees/payments,
 * attendance rates, and any per-student detail beyond the counts above.
 */
export async function GET() {
  const session = await getSession()

  if (!session || !["admin", "staff", "teacher"].includes(session.role)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const userId = session.id

  const [teacher] = await sql`
    SELECT id FROM teachers WHERE user_id = ${userId} LIMIT 1
  `
  const teacherId = teacher?.id ?? null

  let totalStudents: number
  let assignedCourses: number | null
  let upcomingClasses: number
  let attendanceEntries: number

  if (teacherId) {
    const [students] = await sql`
      SELECT COUNT(DISTINCT ce.student_id)::int AS count
      FROM class_enrollments ce
      JOIN classes c ON c.id = ce.class_id
      WHERE c.homeroom_teacher_id = ${teacherId}
         OR c.id IN (SELECT class_id FROM class_subjects WHERE teacher_id = ${teacherId})
    `
    totalStudents = students.count

    const [courses] = await sql`
      SELECT COUNT(*)::int AS count
      FROM class_subjects
      WHERE teacher_id = ${teacherId}
    `
    assignedCourses = courses.count

    const [classes] = await sql`
      SELECT COUNT(*)::int AS count
      FROM classes
      WHERE homeroom_teacher_id = ${teacherId}
    `
    upcomingClasses = classes.count

    const [attendance] = await sql`
      SELECT COUNT(*)::int AS count
      FROM attendance
      WHERE class_id IN (
        SELECT id FROM classes WHERE homeroom_teacher_id = ${teacherId}
        UNION
        SELECT class_id FROM class_subjects WHERE teacher_id = ${teacherId}
      )
    `
    attendanceEntries = attendance.count
  } else {
    const [students] = await sql`SELECT COUNT(*)::int AS count FROM students`
    totalStudents = students.count

    assignedCourses = null

    const [classes] = await sql`SELECT COUNT(*)::int AS count FROM classes`
    upcomingClasses = classes.count

    const [attendance] = await sql`SELECT COUNT(*)::int AS count FROM attendance`
    attendanceEntries = attendance.count
  }

  const [inbox] = await sql`
    SELECT COUNT(*)::int AS unread
    FROM messages
    WHERE recipient_id = ${userId} AND is_read IS NOT TRUE
  `

  return NextResponse.json({
    totalStudents,
    assignedCourses,
    upcomingClasses,
    attendanceEntries,
    unreadMessages: inbox.unread,
  })
}
