import { redirect } from "next/navigation"
import { getSession } from "@/lib/session-server"
import { ParentDashboard } from "@/components/parent-portal/parent-dashboard"

export const dynamic = "force-dynamic"

export default async function ParentDashboardPage() {
  const user = await getSession()
  if (!user) redirect("/login")

  return <ParentDashboard user={user} />
}
