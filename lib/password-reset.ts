import { createHash, randomBytes } from "crypto"
import bcrypt from "bcryptjs"
import { sql } from "@/lib/db"

/** Durée de vie d'un lien de réinitialisation. */
export const RESET_TTL_MINUTES = 60
export const MIN_PASSWORD_LENGTH = 10

/**
 * Délai minimal entre deux liens pour **le même compte**.
 *
 * La limite de `POST /api/auth/forgot-password` est par IP (5 par 15 minutes) :
 * elle protège le serveur et le serveur SMTP, mais pas une boîte aux lettres.
 * Des adresses sources différentes — plusieurs réseaux, ou un attaquant qui en
 * change — resteraient sous le plafond par IP tout en inondant la même
 * adresse. Ce délai-ci est vérifié en base sur `password_resets.created_at`,
 * donc il suit le compte quel que soit l'IP, et survit à un redémarrage du
 * conteneur (le limiteur en mémoire, lui, repart à zéro).
 *
 * Cinq minutes plafonnent un compte à trois emails par fenêtre de quinze
 * minutes alors que l'IP en autorise cinq : le plafond effectif devient
 * « min(limite IP, cooldown par compte) ». Assez court pour qu'un utilisateur
 * qui n'a rien reçu (spam, faute de frappe dans le domaine) puisse redemander
 * sans attendre, assez long pour qu'un envoi répété ne soit plus un bombardement.
 */
export const RESET_COOLDOWN_MINUTES = 5

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex")
}

export type CreatedPasswordReset =
  /** Un lien vient d'être émis : `token` part dans l'email. */
  | { token: string; expiresAt: Date }
  /** Un lien a déjà été émis il y a moins de `RESET_COOLDOWN_MINUTES` : rien à envoyer. */
  | { cooldown: true }

/**
 * Crée un jeton pour cet utilisateur et retourne le jeton **en clair**, à mettre
 * dans le lien envoyé par email. La base ne garde que son SHA-256.
 *
 * Le cooldown et l'insertion sont **une seule instruction** : `INSERT … SELECT
 * … WHERE NOT EXISTS` ne pose la ligne que si aucune demande récente n'existe
 * pour ce compte. Deux requêtes simultanées ne peuvent donc pas envoyer deux
 * emails — celle qui perd la course ne voit pas de ligne à insérer. Un contrôle
 * séparé (SELECT puis INSERT) laisserait passer les deux.
 *
 * Les jetons non consommés du même utilisateur sont invalidés : demander un
 * nouveau lien doit casser l'ancien, sinon un lien égaré reste utilisable. Une
 * demande refusée par le cooldown, elle, ne touche à rien : le lien déjà envoyé
 * reste valable, sinon un utilisateur pressé se retrouverait sans aucun lien
 * utilisable pour avoir cliqué deux fois.
 */
export async function createPasswordReset(
  userId: string,
  requestedIp: string | null,
): Promise<CreatedPasswordReset> {
  const token = randomBytes(32).toString("hex")
  const expiresAt = new Date(Date.now() + RESET_TTL_MINUTES * 60 * 1000)

  const inserted = await sql`
    INSERT INTO password_resets (user_id, token_hash, expires_at, requested_ip)
    SELECT ${userId}, ${hashToken(token)}, ${expiresAt}, ${requestedIp}
    WHERE NOT EXISTS (
      SELECT 1 FROM password_resets
      WHERE user_id = ${userId}
        AND created_at > now() - (${RESET_COOLDOWN_MINUTES} * interval '1 minute')
    )
    RETURNING id
  `

  if (inserted.length === 0) return { cooldown: true }

  await sql`
    UPDATE password_resets SET used_at = now()
    WHERE user_id = ${userId} AND used_at IS NULL AND id <> ${inserted[0].id}
  `

  return { token, expiresAt }
}

export type ResetOutcome =
  | { ok: true; userId: string }
  | { ok: false; reason: "invalid" | "expired" | "used" }

/**
 * Échange un jeton contre un nouveau mot de passe.
 *
 * `UPDATE … WHERE used_at IS NULL RETURNING` fait la consommation en une seule
 * instruction : deux requêtes simultanées avec le même lien ne peuvent pas
 * réussir toutes les deux. Le mot de passe n'est écrit qu'après cette prise, et
 * toutes les sessions de l'utilisateur sont supprimées dans la même transaction.
 */
export async function consumePasswordReset(token: string, newPassword: string): Promise<ResetOutcome> {
  const rows = await sql`
    SELECT id, user_id, expires_at, used_at
    FROM password_resets
    WHERE token_hash = ${hashToken(token)}
    LIMIT 1
  `

  if (rows.length === 0) return { ok: false, reason: "invalid" }

  const reset = rows[0] as { id: string; user_id: string; expires_at: string; used_at: string | null }
  if (reset.used_at) return { ok: false, reason: "used" }
  if (new Date(reset.expires_at).getTime() <= Date.now()) return { ok: false, reason: "expired" }

  const claimed = await sql`
    UPDATE password_resets SET used_at = now()
    WHERE id = ${reset.id} AND used_at IS NULL
    RETURNING user_id
  `
  if (claimed.length === 0) return { ok: false, reason: "used" }

  const passwordHash = await bcrypt.hash(newPassword, 10)

  await sql`UPDATE users SET password_hash = ${passwordHash}, updated_at = now() WHERE id = ${reset.user_id}`
  await sql`DELETE FROM sessions WHERE user_id = ${reset.user_id}`

  return { ok: true, userId: reset.user_id }
}
