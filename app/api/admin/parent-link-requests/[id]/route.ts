import { type NextRequest, NextResponse } from "next/server"
import { getAdminSession } from "@/lib/session-server"
import { sqlClient } from "@/lib/db"

/**
 * Approve, reject, or correct a parent's claim on a student.
 *
 * Approval is the only write path to `students.parent_id` for self-service parent
 * registration. The decision is taken under `FOR UPDATE` on the request row and
 * on the student row, so two admins (or an approve racing a rejection) cannot
 * both apply, and an approval never overwrites a link to a *different* parent:
 * that case is refused and left for an admin to unlink deliberately through
 * `PUT /api/students/[id]`.
 *
 * A claim whose admission number matched no student carries no `student_id`, so
 * nothing can be approved. The parent can fix it from their own account, or an
 * admin with the parent on the phone can save the number here (`action:
 * "correct"`, `admissionNumber`). That rewrite resolves the claim only: no
 * `students.parent_id` is written, so the link still needs a deliberate Approve.
 */
export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getAdminSession()
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const body = await request.json()
    const action = body?.action
    if (action !== "approve" && action !== "reject" && action !== "correct") {
      return NextResponse.json(
        { error: "action must be approve, reject or correct" },
        { status: 400 },
      )
    }

    const rawAdmission = body?.admissionNumber
    const admissionNumber = typeof rawAdmission === "string" ? rawAdmission.trim() : ""
    // `admission_number` is VARCHAR(50): a longer value cannot be a real number
    // and must not reach the column as a 500.
    if (action === "correct" && (!admissionNumber || admissionNumber.length > 50)) {
      return NextResponse.json({ error: "admissionNumber is required" }, { status: 400 })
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

      if (action === "correct") {
        // Only a claim that resolved to nothing is corrected: one that already
        // names a student would be silently retargeted, which is the same
        // "printed number is not proof" problem in reverse.
        if (linkRequest.student_id) {
          throw new Error("CLAIM_ALREADY_RESOLVED")
        }
        const students = await tx`
          SELECT id, parent_id FROM students WHERE admission_number = ${admissionNumber} LIMIT 1
        `
        const student = students[0]
        if (!student) {
          throw new Error("ADMISSION_NUMBER_NOT_FOUND")
        }
        // Saving a claim that could never be approved only moves the 409 to the
        // next click, so refuse it now while the parent is still on the phone.
        if (student.parent_id && student.parent_id !== linkRequest.parent_id) {
          throw new Error("ALREADY_LINKED")
        }
        // The partial unique index covers (parent, student) while pending. The
        // parent may already hold another open claim for this student (they
        // typed the right number themselves after the typo); refuse with a
        // message instead of letting the index answer with a 500.
        const clashes = await tx`
          SELECT id FROM parent_link_requests
           WHERE parent_id = ${linkRequest.parent_id}
             AND student_id = ${student.id}
             AND status = 'pending'
             AND id <> ${id}
           LIMIT 1
        `
        if (clashes.length > 0) {
          throw new Error("ALREADY_CLAIMED")
        }
        const corrected = await tx`
          UPDATE parent_link_requests
             SET admission_number = ${admissionNumber},
                 student_id = ${student.id}
           WHERE id = ${id}
          RETURNING id, parent_id, student_id, status, admission_number, decided_at
        `
        return corrected[0]
      }

      if (action === "approve") {
        // An unresolved claim (admission number matched no student) has nothing
        // to link; approving it would write a NULL parent_id nowhere. It can be
        // corrected here, or rejected to clear the queue.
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
      ADMISSION_NUMBER_NOT_FOUND: [
        404,
        "No student has that admission number. Check the number with the parent and save it again.",
      ],
      UNRESOLVED_STUDENT: [
        409,
        "No student has that admission number. Save the corrected number here, or ask the parent to sign in and submit it; reject the request only if the number cannot be resolved.",
      ],
      CLAIM_ALREADY_RESOLVED: [
        409,
        "This claim already names a student; approve or reject it instead of correcting it.",
      ],
      ALREADY_CLAIMED: [409, "This parent already has a pending request for that student."],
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
