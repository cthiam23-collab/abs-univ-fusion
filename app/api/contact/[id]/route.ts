import { type NextRequest, NextResponse } from "next/server"
import { sql } from "@/lib/db"
import { getAdminSession } from "@/lib/session-server"

const ALLOWED_STATUSES = ["new", "read", "answered", "archived"]

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    if (!(await getAdminSession())) {
      return NextResponse.json({ success: false, error: "Non autorisé" }, { status: 401 })
    }

    const { id } = await params
    const body = await request.json().catch(() => null)

    if (!body || typeof body.status !== "string" || !ALLOWED_STATUSES.includes(body.status)) {
      return NextResponse.json({ success: false, error: "Statut invalide" }, { status: 400 })
    }

    const result = await sql(`UPDATE contact_messages SET status = $1 WHERE id = $2 RETURNING id, status`, [
      body.status,
      id,
    ])

    if (result.length === 0) {
      return NextResponse.json({ success: false, error: "Message introuvable" }, { status: 404 })
    }

    return NextResponse.json({ success: true, data: result[0] })
  } catch (error) {
    console.error("[contact PATCH]", error)
    return NextResponse.json({ success: false, error: "Failed to update message" }, { status: 500 })
  }
}
