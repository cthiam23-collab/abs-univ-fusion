import { redirect } from "next/navigation"
import { getSession } from "@/lib/session-server"
import { ExternalPartnerDashboard } from "@/components/external-partner-portal/external-partner-dashboard"

export const dynamic = "force-dynamic"

export default async function ExternalPartnerDashboardPage() {
  const user = await getSession()
  if (!user) redirect("/login")

  return <ExternalPartnerDashboard user={user} />
}
