/**
 * The student portal components render `courseCode`, `semester`, `Present`…, but
 * `/api/grades` and `/api/attendance` answer `{ data: [...] }` with database
 * columns (`subject_name`, `attendance_date`, `term`, `academic_year`).
 *
 * Before these normalisers each component called `.map()` on whatever it
 * received. That only bit signed-in students: anonymous visitors got `401` and
 * kept their empty array, while a real session got `200` and an object, so
 * `records.map is not a function` was thrown while rendering and Next replaced
 * the whole app with its generic error page.
 */

export type GradeRow = {
  courseCode: string
  courseName: string
  grade: string
  credits: number
  semester: string
  year: number
}

export type AttendanceRow = {
  courseCode: string
  courseName: string
  date: string
  status: "Present" | "Absent" | "Late"
}

type Raw = Record<string, unknown>

function rows(payload: unknown): Raw[] {
  if (Array.isArray(payload)) return payload as Raw[]
  const data = (payload as { data?: unknown } | null)?.data
  return Array.isArray(data) ? (data as Raw[]) : []
}

function text(value: unknown): string {
  return value === null || value === undefined ? "" : String(value)
}

function count(value: unknown): number {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : 0
}

/** `attendance_status` is present | absent | late | excuse. */
const ATTENDANCE_STATUS: Record<string, AttendanceRow["status"]> = {
  present: "Present",
  late: "Late",
  absent: "Absent",
  // An excused absence is still a class not attended: it must not raise the rate.
  excuse: "Absent",
}

export function toAttendanceRows(payload: unknown): AttendanceRow[] {
  return rows(payload).map((row) => ({
    courseCode: text(row.subject_code) || text(row.course_code) || text(row.subject_name),
    courseName: text(row.subject_name) || text(row.course_name),
    date: text(row.attendance_date) || text(row.date),
    status: ATTENDANCE_STATUS[text(row.status).toLowerCase()] ?? "Absent",
  }))
}

/**
 * `academic_year` holds "2025-2026"; the components filter on a calendar year,
 * so the first year of that range is the closest truthful value.
 */
function academicYear(value: unknown): number {
  const match = /^(?:S)?(\d{4})/.exec(text(value))
  return match ? Number(match[1]) : 0
}

export function toGradeRows(payload: unknown): GradeRow[] {
  return rows(payload).map((row) => ({
    courseCode: text(row.subject_code) || text(row.course_code) || text(row.subject_name),
    courseName: text(row.subject_name) || text(row.course_name),
    // The `grade_scale` enum is nullable; `grades.tsx` calls `.startsWith()`
    // on this value, so it must never be undefined.
    grade: text(row.grade),
    credits: count(row.subject_credits ?? row.credits),
    semester: text(row.term) || text(row.semester),
    year: academicYear(row.academic_year ?? row.year),
  }))
}
