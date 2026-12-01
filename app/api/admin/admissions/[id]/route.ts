import { NextResponse } from "next/server"
import { getAdminSession } from "@/lib/session-server"
import { applicants } from "@/data/applicants" // Import the applicants data

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getAdminSession()
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const { id } = await params
  const { status } = await request.json()

  // Find the applicant and update their status
  const applicant = applicants.find((a) => a.id === id)
  if (!applicant) {
    return NextResponse.json({ error: "Applicant not found" }, { status: 404 })
  }

  applicant.status = status

  return NextResponse.json(applicant)
}
