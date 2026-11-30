/**
 * Liveness probe — GET /health.
 *
 * Answers 200 whenever the process can serve a request, without touching the
 * database. That is what the Dockerfile HEALTHCHECK and release.sh call.
 * The readiness probe (database + schema) is its own route, app/health/ready:
 * Next maps routes by directory, so a `/health/ready` branch inside this
 * handler would never run — it answered 404 in production.
 */
import { NextResponse } from "next/server"

export async function GET() {
  return NextResponse.json({ status: "ok" }, { status: 200 })
}
