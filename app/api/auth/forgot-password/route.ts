import { type NextRequest, NextResponse } from "next/server"
import { sql } from "@/lib/db"
import { positiveIntFromEnv, rateLimit, rateLimitByKey, tooManyRequests } from "@/lib/rate-limit"
import { createPasswordReset, RESET_TTL_MINUTES } from "@/lib/password-reset"
import { passwordResetEmail, sendMail } from "@/lib/mailer"

/**
 * La réponse est identique que l'adresse existe ou non, et quelle que soit
 * l'erreur interne une fois la requête acceptée : sinon la page devient un
 * annuaire (« ce compte existe-t-il ? ») pour un visiteur non authentifié.
 *
 * Trois limites se superposent ici, et une réponse identique est ce qui les
 * rend compatibles :
 *
 *  - **par IP**, `rateLimit` ci-dessous : plafond souple (20 par 15 minutes
 *    par défaut, réglable via `FORGOT_PASSWORD_RATE_LIMIT` /
 *    `FORGOT_PASSWORD_RATE_WINDOW_MS`). Il protège le serveur et le SMTP, et
 *    se déclenche avant toute lecture de la base — un 429 avec `Retry-After`
 *    ne dit donc rien sur l'existence du compte, seulement que l'appelant a
 *    trop appelé. Le plafond est volontairement plus haut que l'ancien 5/15min
 *    pour qu'un NAT de campus (plusieurs étudiants derrière une même IP)
 *    n'enferme personne ;
 *  - **par adresse e-mail**, `rateLimitByKey` ci-dessous : plafond par
 *    adresse (5 par 15 minutes par défaut, réglable via
 *    `FORGOT_PASSWORD_EMAIL_RATE_LIMIT`), quelle que soit l'IP d'origine. Il
 *    arrête un bombardement d'une même boîte aux lettres même réparti sur
 *    plusieurs réseaux, et couvre aussi les adresses inexistantes (pour
 *    lesquelles le cooldown en base ne s'applique pas) ;
 *  - **par compte**, le cooldown de `RESET_COOLDOWN_MINUTES` dans
 *    `createPasswordReset` : un lien au plus toutes les 5 minutes pour une
 *    même adresse, vérifié en base (`password_resets.created_at`) et donc
 *    valable quelle que soit l'IP et au-delà d'un redémarrage du conteneur.
 *
 * Le plafond réel d'un compte est le plus contraignant des trois. Une demande
 * écartée par le cooldown n'envoie rien et ne remplace pas le lien précédent,
 * mais répond exactement comme un envoi : la différence ne doit être visible
 * que dans la boîte de réception, jamais dans la réponse HTTP.
 *
 * Note déploiement mono-conteneur : les deux premières limites sont en
 * mémoire (`lib/rate-limit.ts`), donc elles se réinitialisent à chaque
 * redémarrage/redéploiement du conteneur et ne sont pas partagées entre
 * instances. Le cooldown par compte, lui, est en base et survit. C'est
 * acceptable pour un déploiement mono-instance ; pour du multi-instance,
 * remplacer par un store partagé (Redis/Upstash).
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

// Plafonds configurables comme pour login/register : une faute de frappe dans
// l'environnement retombe sur la valeur par défaut documentée au lieu de
// désactiver la limite (0).
const IP_LIMIT = positiveIntFromEnv("FORGOT_PASSWORD_RATE_LIMIT", 20)
const WINDOW_MS = positiveIntFromEnv("FORGOT_PASSWORD_RATE_WINDOW_MS", 15 * 60 * 1000)
const EMAIL_LIMIT = positiveIntFromEnv("FORGOT_PASSWORD_EMAIL_RATE_LIMIT", 5)

export async function POST(request: NextRequest) {
  const limit = rateLimit(request, { key: "forgot-password", limit: IP_LIMIT, windowMs: WINDOW_MS })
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

  // Seules les soumissions bien formées dépensent le quota de l'adresse :
  // un corps vide ne doit pas pouvoir épuiser les tentatives d'un vrai compte.
  const emailLimit = rateLimitByKey(`forgot-password:email:${email.trim().toLowerCase()}`, {
    limit: EMAIL_LIMIT,
    windowMs: WINDOW_MS,
  })
  if (!emailLimit.allowed) return tooManyRequests(emailLimit)

  try {
    const rows = await sql`
      SELECT id, email, full_name
      FROM users
      WHERE lower(email) = lower(${email.trim()}) AND is_active = true
      LIMIT 1
    `

    if (rows.length > 0) {
      const user = rows[0] as { id: string; email: string; full_name: string }
      const created = await createPasswordReset(user.id, ip)

      // Compte déjà servi il y a moins de RESET_COOLDOWN_MINUTES : aucun envoi,
      // et surtout aucun `console` qui confirmerait l'existence du compte dans
      // les journaux. La réponse reste la réponse générique, plus bas.
      if ("cooldown" in created) {
        return genericResponse()
      }

      const resetUrl = `${baseUrl(request)}/reset-password?token=${encodeURIComponent(created.token)}`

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
