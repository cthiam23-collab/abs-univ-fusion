import { redirect } from "next/navigation"
import { getSession } from "@/lib/session-server"
import { ParentAcademicProgress } from "@/components/parent-portal/parent-academic-progress"

export const dynamic = "force-dynamic"

export default async function ParentAcademicProgressPage() {
  const user = await getSession()
  if (!user) redirect("/login")

  return <ParentAcademicProgress user={user} />
}