-- Portail partenaire : projets, conventions et stagiaires rattachés à un compte.
--
-- Un partenaire est un compte `users` de rôle `external_partner` (voir
-- `scripts/07` et `lib/roles.ts`). Chaque ligne des trois tables ci-dessous
-- porte donc `partner_id` vers ce compte : c'est ce qui borne ce qu'un
-- partenaire voit, et ce que compte `GET /api/external-partner`.
--
-- Le lien est `ON DELETE CASCADE` : supprimer le compte partenaire supprime ses
-- projets, ses conventions et ses stagiaires, comme `sessions` et
-- `password_resets` le font déjà pour les mêmes comptes. Aucune de ces tables
-- n'est lue par l'inscription publique ni par les autres rôles.
--
-- Les stagiaires peuvent être liés à un étudiant de l'école (`students.id`)
-- quand il existe, mais ce lien reste facultatif : un partenaire déclare aussi
-- des stagiaires qui n'ont pas encore de dossier chez nous. `full_name` est
-- donc obligatoire et ne dépend pas de la jointure.

CREATE TABLE IF NOT EXISTS partner_projects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  partner_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title VARCHAR(200) NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'planned'
    CHECK (status IN ('planned', 'active', 'paused', 'completed')),
  starts_on DATE,
  ends_on DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (ends_on IS NULL OR starts_on IS NULL OR ends_on >= starts_on)
);

CREATE TABLE IF NOT EXISTS partner_agreements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  partner_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  reference VARCHAR(80) NOT NULL,
  kind VARCHAR(30) NOT NULL DEFAULT 'internship'
    CHECK (kind IN ('internship', 'mou', 'research', 'training')),
  status VARCHAR(20) NOT NULL DEFAULT 'draft'
    CHECK (status IN ('draft', 'active', 'expired', 'terminated')),
  signed_on DATE,
  expires_on DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  -- Une référence de convention identifie un document chez le partenaire :
  -- deux lignes du même partenaire ne peuvent pas la porter.
  UNIQUE (partner_id, reference)
);

CREATE TABLE IF NOT EXISTS partner_interns (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  partner_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  student_id UUID REFERENCES students(id) ON DELETE SET NULL,
  full_name VARCHAR(150) NOT NULL,
  program VARCHAR(150),
  status VARCHAR(20) NOT NULL DEFAULT 'active'
    CHECK (status IN ('planned', 'active', 'completed', 'withdrawn')),
  starts_on DATE,
  ends_on DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Le tableau de bord compte toujours par partenaire et par statut : l'index
-- composite sert les deux colonnes de chaque filtre.
CREATE INDEX IF NOT EXISTS idx_partner_projects_partner ON partner_projects(partner_id, status);
CREATE INDEX IF NOT EXISTS idx_partner_agreements_partner ON partner_agreements(partner_id, status, expires_on);
CREATE INDEX IF NOT EXISTS idx_partner_interns_partner ON partner_interns(partner_id, status, ends_on);

-- Le compteur « messages non lus » filtre sur destinataire + is_read.
CREATE INDEX IF NOT EXISTS idx_messages_recipient_unread ON messages(recipient_id) WHERE is_read = false;
