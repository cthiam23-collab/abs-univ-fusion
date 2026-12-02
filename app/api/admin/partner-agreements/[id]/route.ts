import { NextResponse } from "next/server"
import { sql } from "@/lib/db"
import { getAdminSession } from "@/lib/session-server"

const AGREEMENT_KINDS = ["internship", "mou", "research", "training"] as const
const AGREEMENT_STATUSES = ["draft", "active", "expired", "terminated"] as const

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getAdminSession()
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  try {
    const { id } = await params
    const body = await request.json()
    const reference = typeof body?.reference === "string" ? body.reference.trim() : undefined
    const kind = body?.kind !== undefined
      ? (AGREEMENT_KINDS.includes(body.kind) ? body.kind : null)
      : undefined
    const status = body?.status !== undefined
      ? (AGREEMENT_STATUSES.includes(body.status) ? body.status : null)
      : undefined
    if (kind === null || status === null) {
      return NextResponse.json({ error: "Unknown kind or status" }, { status: 400 })
    }
    const signedOn = body?.signedOn !== undefined ? (body.signedOn || null) : undefined
    const expiresOn = body?.expiresOn !== undefined ? (body.expiresOn || null) : undefined

    if (reference !== undefined && reference.length === 0) {
      return NextResponse.json({ error: "Reference cannot be empty" }, { status: 400 })
    }

    const rows = await sql`
      UPDATE partner_agreements
      SET reference = COALESCE(${reference ?? null}, reference),
          kind = COALESCE(${kind ?? null}, kind),
          status = COALESCE(${status ?? null}, status),
          signed_on = CASE WHEN ${signedOn === undefined} THEN signed_on ELSE ${signedOn} END,
          expires_on = CASE WHEN ${expiresOn === undefined} THEN expires_on ELSE ${expiresOn} END
      WHERE id = ${id}
      RETURNING id, partner_id, reference, kind, status, signed_on, expires_on, created_at
    `

    if (rows.length === 0) {
      return NextResponse.json({ error: "Agreement not found" }, { status: 404 })
    }
    const r = rows[0]
    return NextResponse.json({
      id: r.id,
      partnerId: r.partner_id,
      reference: r.reference,
      kind: r.kind,
      status: r.status,
      signedOn: r.signed_on,
      expiresOn: r.expires_on,
      createdAt: r.created_at,
    })
  } catch (error: any) {
    if (error?.code === "23505") {
      return NextResponse.json({ error: "That reference already exists for this partner" }, { status: 409 })
    }
    console.error("[admin/partner-agreements PUT]", error)
    return NextResponse.json({ error: "Failed to update agreement" }, { status: 500 })
  }
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getAdminSession()
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  try {
    const { id } = await params
    const rows = await sql`DELETE FROM partner_agreements WHERE id = ${id} RETURNING id`
    if (rows.length === 0) {
      return NextResponse.json({ error: "Agreement not found" }, { status: 404 })
    }
    return NextResponse.json({ message: "Agreement deleted" })
  } catch (error) {
    console.error("[admin/partner-agreements DELETE]", error)
    return NextResponse.json({ error: "Failed to delete agreement" }, { status: 500 })
  }
}
