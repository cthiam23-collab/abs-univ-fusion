import { NextResponse } from "next/server"
import { getAdminSession } from "@/lib/session-server"

export async function GET() {
  const session = await getAdminSession()
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  // Simulate fetching admin data from a database
  const adminData = {
    totalUsers: 1000,
    totalCourses: 50,
    totalRevenue: 500000,
    newNotifications: 5,
    activeUsers: 750,
    totalFaculty: 100,
    upcomingEvents: 3,
  }

  return NextResponse.json(adminData)
}
