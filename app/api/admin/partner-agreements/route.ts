import { NextResponse } from "next/server"
import { sql } from "@/lib/db"
import { getAdminSession } from "@/lib/session-server"

const AGREEMENT_KINDS = ["internship", "mou", "research", "training"] as const
const AGREEMENT_STATUSES = ["draft", "active", "expired", "terminated"] as const

export async function GET(request: Request) {
  const session = await getAdminSession()
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  try {
    const { searchParams } = new URL(request.url)
    const partnerId = searchParams.get("partnerId")
    if (!partnerId) {
      return NextResponse.json({ error: "partnerId is required" }, { status: 400 })
    }

    const rows = await sql`
      SELECT id, partner_id, reference, kind, status, signed_on, expires_on, created_at
      FROM partner_agreements
      WHERE partner_id = ${partnerId}
      ORDER BY created_at DESC
    `

    return NextResponse.json({
      agreements: rows.map((r: any) => ({
        id: r.id,
        partnerId: r.partner_id,
        reference: r.reference,
        kind: r.kind,
        status: r.status,
        signedOn: r.signed_on,
        expiresOn: r.expires_on,
        createdAt: r.created_at,
      })),
    })
  } catch (error) {
    console.error("[admin/partner-agreements GET]", error)
    return NextResponse.json({ error: "Failed to fetch agreements" }, { status: 500 })
  }
}

export async function POST(request: Request) {
  const session = await getAdminSession()
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  try {
    const body = await request.json()
    const partnerId = body?.partnerId
    const reference = typeof body?.reference === "string" ? body.reference.trim() : ""
    const kind = AGREEMENT_KINDS.includes(body?.kind) ? body.kind : "internship"
    const status = AGREEMENT_STATUSES.includes(body?.status) ? body.status : "draft"
    const signedOn = body?.signedOn || null
    const expiresOn = body?.expiresOn || null

    if (!partnerId) {
      return NextResponse.json({ error: "partnerId is required" }, { status: 400 })
    }
    if (!reference) {
      return NextResponse.json({ error: "Reference is required" }, { status: 400 })
    }

    const rows = await sql`
      INSERT INTO partner_agreements (partner_id, reference, kind, status, signed_on, expires_on)
      VALUES (${partnerId}, ${reference}, ${kind}, ${status}, ${signedOn}, ${expiresOn})
      RETURNING id, partner_id, reference, kind, status, signed_on, expires_on, created_at
    `

    const r = rows[0]
    return NextResponse.json(
      {
        id: r.id,
        partnerId: r.partner_id,
        reference: r.reference,
        kind: r.kind,
        status: r.status,
        signedOn: r.signed_on,
        expiresOn: r.expires_on,
        createdAt: r.created_at,
      },
      { status: 201 },
    )
  } catch (error: any) {
    if (error?.code === "23505") {
      return NextResponse.json({ error: "That reference already exists for this partner" }, { status: 409 })
    }
    console.error("[admin/partner-agreements POST]", error)
    return NextResponse.json({ error: "Failed to create agreement" }, { status: 500 })
  }
}
