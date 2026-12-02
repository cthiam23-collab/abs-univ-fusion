import { redirect } from "next/navigation"
import { getSession } from "@/lib/session-server"
import { ParentMessages } from "@/components/parent-portal/parent-messages"

export const dynamic = "force-dynamic"

export default async function ParentMessagesPage() {
  const user = await getSession()
  if (!user) redirect("/login")

  return <ParentMessages user={user} />
}