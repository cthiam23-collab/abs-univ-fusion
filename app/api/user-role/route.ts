import { NextResponse } from "next/server"
import { getAuthSession } from "@/lib/session-server"

export async function GET() {
  const session = await getAuthSession()

  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  return NextResponse.json({ role: session.user.role })
}
