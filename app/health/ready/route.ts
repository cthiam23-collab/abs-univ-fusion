/**
 * Readiness probe — GET /health/ready.
 *
 * Answers 200 only when the database the site actually uses (abs_DATABASE_URL)
 * is reachable *and* carries the schema the site reads; 503 otherwise, with no
 * detail beyond a fixed string.
 *
 * `SELECT 1` alone would pass against any database that accepts the role —
 * including the ERP's, where the site's tables do not exist. Selecting from
 * `users` fails loudly when the connection points somewhere else.
 */
import { NextResponse } from "next/server"
import { sql } from "@/lib/db"

export const dynamic = "force-dynamic"

export async function GET() {
  try {
    await sql`SELECT 1 FROM users LIMIT 1`
    return NextResponse.json({ status: "ready" }, { status: 200 })
  } catch {
    return NextResponse.json(
      { status: "not_ready", detail: "Database unreachable or schema missing" },
      { status: 503 },
    )
  }
}
