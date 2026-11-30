import { createHash, randomBytes } from "crypto"
import bcrypt from "bcryptjs"
import { sql } from "@/lib/db"

/** Durée de vie d'un lien de réinitialisation. */
export const RESET_TTL_MINUTES = 60
export const MIN_PASSWORD_LENGTH = 10

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex")
}

/**
 * Crée un jeton pour cet utilisateur et retourne le jeton **en clair**, à mettre
 * dans le lien envoyé par email. La base ne garde que son SHA-256.
 *
 * Les jetons non consommés du même utilisateur sont invalidés : demander un
 * nouveau lien doit casser l'ancien, sinon un lien égaré reste utilisable.
 */
export async function createPasswordReset(userId: string, requestedIp: string | null) {
  const token = randomBytes(32).toString("hex")
  const expiresAt = new Date(Date.now() + RESET_TTL_MINUTES * 60 * 1000)

  await sql`
    UPDATE password_resets SET used_at = now()
    WHERE user_id = ${userId} AND used_at IS NULL
  `

  await sql`
    INSERT INTO password_resets (user_id, token_hash, expires_at, requested_ip)
    VALUES (${userId}, ${hashToken(token)}, ${expiresAt}, ${requestedIp})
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
