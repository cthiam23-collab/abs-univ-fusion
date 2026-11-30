-- Réinitialisation de mot de passe : jetons à usage unique, hachés, expirants.
--
-- Seul le hachage SHA-256 du jeton est stocké : une lecture de cette table ne
-- permet pas de reconstruire un lien valide, comme pour `sessions.token` on ne
-- stocke que ce qui suffit à vérifier. Le jeton en clair n'existe que dans
-- l'email envoyé au titulaire du compte.
--
-- Une ligne consommée garde `used_at` (traçabilité) ; la consommation d'un jeton
-- supprime toutes les sessions de l'utilisateur, ce qui déconnecte les autres
-- navigateurs après un changement de mot de passe.
CREATE TABLE IF NOT EXISTS password_resets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash CHAR(64) UNIQUE NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  used_at TIMESTAMPTZ,
  requested_ip TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_password_resets_user ON password_resets(user_id);
CREATE INDEX IF NOT EXISTS idx_password_resets_expires ON password_resets(expires_at);
