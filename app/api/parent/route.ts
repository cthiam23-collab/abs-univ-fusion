import { NextResponse } from "next/server"
import { getAuthSession } from "@/lib/session-server"

export async function GET() {
  const session = await getAuthSession()

  if (!session || session.user.role !== "parent") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  // Simulate fetching parent data from a database
  const parentData = {
    childrenCount: 2,
    averageGPA: 3.5,
    outstandingBalance: 1000,
    unreadMessages: 5,
  }

  return NextResponse.json(parentData)
}
