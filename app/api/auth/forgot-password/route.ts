import { type NextRequest, NextResponse } from "next/server"
import { sql } from "@/lib/db"
import { rateLimit, tooManyRequests } from "@/lib/rate-limit"
import { createPasswordReset, RESET_TTL_MINUTES } from "@/lib/password-reset"
import { passwordResetEmail, sendMail } from "@/lib/mailer"

/**
 * La réponse est identique que l'adresse existe ou non, et quelle que soit
 * l'erreur interne une fois la requête acceptée : sinon la page devient un
 * annuaire (« ce compte existe-t-il ? ») pour un visiteur non authentifié.
 */
function genericResponse() {
  return NextResponse.json({
    success: true,
    message: "Si un compte existe pour cette adresse, un lien de réinitialisation vient d'être envoyé.",
  })
}

function baseUrl(request: NextRequest): string {
  const host = request.headers.get("x-forwarded-host") || request.headers.get("host")
  const proto = request.headers.get("x-forwarded-proto") || "https"
  if (host) return `${proto}://${host}`
  return new URL(request.url).origin
}

export async function POST(request: NextRequest) {
  const limit = rateLimit(request, { key: "forgot-password", limit: 5, windowMs: 15 * 60 * 1000 })
  if (!limit.allowed) return tooManyRequests(limit)

  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    null

  let email: unknown
  try {
    ;({ email } = await request.json())
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 })
  }

  if (typeof email !== "string" || !email.includes("@")) {
    // Même réponse qu'une adresse inconnue : pas de différence observable.
    return genericResponse()
  }

  try {
    const rows = await sql`
      SELECT id, email, full_name
      FROM users
      WHERE lower(email) = lower(${email.trim()}) AND is_active = true
      LIMIT 1
    `

    if (rows.length > 0) {
      const user = rows[0] as { id: string; email: string; full_name: string }
      const { token } = await createPasswordReset(user.id, ip)
      const resetUrl = `${baseUrl(request)}/reset-password?token=${encodeURIComponent(token)}`

      // L'envoi ne bloque pas la réponse : le temps de réponse ne doit pas
      // trahir l'existence du compte (SMTP lent = adresse valide).
      //
      // `transport: "smtp"` parce que ce lien ne doit pas partir par un autre
      // chemin : sans SMTP_HOST, `sendMail` renvoie `sent: false` au lieu de
      // basculer sur Resend. Le résultat est donc lu jusqu'au bout — sans le
      // `then`, un échec resterait muet, puisque `sendMail` ne rejette pas.
      void sendMail(
        passwordResetEmail({
          to: user.email,
          name: user.full_name,
          resetUrl,
          minutes: RESET_TTL_MINUTES,
        }),
        { transport: "smtp" },
      )
        .then((result) => {
          if (!result.sent) {
            console.error(
              `[forgot-password] le lien de réinitialisation n'est pas parti pour ${user.email} (${result.provider})`,
            )
          }
        })
        .catch((error) => console.error("[forgot-password] mail error", error))
    }
  } catch (error) {
    console.error("[forgot-password]", error)
  }

  return genericResponse()
}
