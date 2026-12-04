import { type NextRequest, NextResponse } from "next/server"
import { getAdminSession } from "@/lib/session-server"
import { sqlClient } from "@/lib/db"

/**
 * Approve or reject a parent's claim on a student.
 *
 * This is the only write path to `students.parent_id` for self-service parent
 * registration. The decision is taken under `FOR UPDATE` on the request row and
 * on the student row, so two admins (or an approve racing a rejection) cannot
 * both apply, and an approval never overwrites a link to a *different* parent:
 * that case is refused and left for an admin to unlink deliberately through
 * `PUT /api/students/[id]`.
 */
export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getAdminSession()
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const body = await request.json()
    const action = body?.action
    if (action !== "approve" && action !== "reject") {
      return NextResponse.json({ error: "action must be approve or reject" }, { status: 400 })
    }

    const { id } = await params
    const nextStatus = action === "approve" ? "approved" : "rejected"

    const decided = await sqlClient.begin(async (tx: any) => {
      const requests = await tx`
        SELECT id, parent_id, student_id, status
          FROM parent_link_requests
         WHERE id = ${id}
         FOR UPDATE
      `
      const linkRequest = requests[0]
      if (!linkRequest) {
        throw new Error("REQUEST_NOT_FOUND")
      }
      if (linkRequest.status !== "pending") {
        throw new Error("ALREADY_DECIDED")
      }

      if (action === "approve") {
        // An unresolved claim (admission number matched no student) has nothing
        // to link; approving it would write a NULL parent_id nowhere. It is
        // rejectable so the queue can be cleared.
        if (!linkRequest.student_id) {
          throw new Error("UNRESOLVED_STUDENT")
        }
        const students = await tx`
          SELECT id, parent_id FROM students WHERE id = ${linkRequest.student_id} FOR UPDATE
        `
        const student = students[0]
        if (!student) {
          throw new Error("STUDENT_NOT_FOUND")
        }
        if (student.parent_id && student.parent_id !== linkRequest.parent_id) {
          throw new Error("ALREADY_LINKED")
        }
        await tx`
          UPDATE students
             SET parent_id = ${linkRequest.parent_id}, updated_at = CURRENT_TIMESTAMP
           WHERE id = ${linkRequest.student_id}
        `
      }

      const updated = await tx`
        UPDATE parent_link_requests
           SET status = ${nextStatus},
               decided_at = CURRENT_TIMESTAMP,
               decided_by = ${session.id}
         WHERE id = ${id}
        RETURNING id, parent_id, student_id, status, decided_at
      `
      return updated[0]
    })

    return NextResponse.json(decided)
  } catch (error: any) {
    const known: Record<string, [number, string]> = {
      REQUEST_NOT_FOUND: [404, "Request not found"],
      STUDENT_NOT_FOUND: [404, "Student not found"],
      UNRESOLVED_STUDENT: [
        409,
        "No student has that admission number. Ask the parent to sign in and submit the corrected number from their account; only reject this request if they cannot.",
      ],
      ALREADY_DECIDED: [409, "This request has already been decided."],
      ALREADY_LINKED: [409, "Student is already linked to another parent."],
    }
    const mapped = known[error?.message]
    if (mapped) {
      return NextResponse.json({ error: mapped[1] }, { status: mapped[0] })
    }
    console.error("Error deciding parent link request:", error)
    return NextResponse.json({ error: "Failed to update parent link request" }, { status: 500 })
  }
}
