import { type NextRequest, NextResponse } from "next/server"
import { getSession } from "@/lib/session-server"
import { sqlClient } from "@/lib/db"

/**
 * POST /api/parent/link-requests — submit, or correct, a child's admission
 * number from an existing parent account.
 *
 * Registration cannot be repeated: the address is already taken, so "sign up
 * again with the correct number" answered 409. That left a parent who mistyped
 * the number with a claim nobody could approve and no way to fix it. This
 * rewrites the open claim instead, and opens a fresh one when the previous
 * request was already rejected.
 *
 * The reply is deliberately the same whether or not the number resolved — the
 * same reason `/api/auth/register` does not say "no student found". Only the
 * admin queue distinguishes the two, by `student_unresolved`.
 */
export async function POST(request: NextRequest) {
  try {
    const session = await getSession()
    if (!session || session.role !== "parent") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const body = await request.json().catch(() => null)
    const raw = body?.admissionNumber
    const admissionNumber = typeof raw === "string" ? raw.trim() : ""
    // `admission_number` is VARCHAR(50); anything longer cannot be a real number
    // and must not reach the column as a 500.
    if (!admissionNumber || admissionNumber.length > 50) {
      return NextResponse.json({ error: "Admission number is required" }, { status: 400 })
    }

    await sqlClient.begin(async (tx: any) => {
      const students = await tx`
        SELECT id FROM students WHERE admission_number = ${admissionNumber} LIMIT 1
      `
      const studentId = students[0]?.id ?? null

      // The claim being corrected is the parent's open one. No `FOR UPDATE` on
      // the student: nothing is linked here, so there is no link to race with.
      const open = await tx`
        SELECT id FROM parent_link_requests
         WHERE parent_id = ${session.id} AND status = 'pending'
         ORDER BY created_at DESC
         LIMIT 1
         FOR UPDATE
      `

      if (open.length > 0) {
        await tx`
          UPDATE parent_link_requests
             SET admission_number = ${admissionNumber},
                 student_id = ${studentId}
           WHERE id = ${open[0].id}
        `
      } else {
        await tx`
          INSERT INTO parent_link_requests (parent_id, student_id, admission_number)
          VALUES (${session.id}, ${studentId}, ${admissionNumber})
        `
      }
    })

    return NextResponse.json(
      {
        success: true,
        parentLink: "pending",
        message:
          "Request sent. The school office will check it against the student records.",
      },
      { status: 201 },
    )
  } catch (error: any) {
    // One open claim per (parent, student): correcting a second claim onto a
    // student this parent already has queued hits the partial unique index.
    if (error?.code === "23505") {
      return NextResponse.json(
        { error: "You already have a request pending for that student." },
        { status: 409 },
      )
    }
    console.error("Error recording parent link request:", error)
    return NextResponse.json({ error: "Failed to submit the request" }, { status: 500 })
  }
}
