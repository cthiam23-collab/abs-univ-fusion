import { redirect } from "next/navigation"
import { getSession } from "@/lib/session-server"
import { StaffDashboard } from "@/components/staff-portal/staff-dashboard"

export const dynamic = "force-dynamic"

export default async function StaffDashboardPage() {
  const user = await getSession()
  if (!user) redirect("/login")

  return <StaffDashboard user={user} />
}
