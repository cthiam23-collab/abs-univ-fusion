import { NextResponse } from "next/server"
import { sql } from "@/lib/db"
import { getSession } from "@/lib/session-server"

// Les chiffres dépendent du compte connecté : rien à mettre en cache, ni au
// moment du build ni par un intermédiaire.
export const dynamic = "force-dynamic"

/**
 * Chiffres du tableau de bord partenaire, lus en base.
 *
 * Ils étaient auparavant un objet constant (`activeProjects: 3`, …) : le même
 * pour tous les partenaires, sans rapport avec ce qui existe, et un partenaire
 * sans aucun projet lisait quand même « 3 ». Les quatre valeurs viennent
 * maintenant de `partner_projects`, `partner_agreements`, `partner_interns` et
 * `messages` (scripts/09-partner-portal.sql).
 *
 * Chaque compteur est filtré sur le compte connecté — `partner_id` pour les
 * trois tables du portail, `recipient_id` pour les messages — donc les lignes
 * d'un autre partenaire ne peuvent pas entrer dans la réponse, même si elles
 * partagent les mêmes statuts.
 *
 * La forme de la réponse ne change pas : `ExternalPartnerDashboard` attend ces
 * quatre clés.
 */
export async function GET() {
  const user = await getSession()

  if (!user || user.role !== "external_partner") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  try {
    const [counts] = await sql`
      SELECT
        (SELECT count(*)
           FROM partner_projects
          WHERE partner_id = ${user.id})::int AS "activeProjects",
        (SELECT count(*)
           FROM partner_agreements
          WHERE partner_id = ${user.id}
            AND status = 'active'
            AND (expires_on IS NULL OR expires_on >= current_date))::int AS "activeAgreements",
        (SELECT count(*)
           FROM partner_interns
          WHERE partner_id = ${user.id}
            AND status = 'active'
            AND (starts_on IS NULL OR starts_on <= current_date)
            AND (ends_on IS NULL OR ends_on >= current_date))::int AS "currentInterns",
        (SELECT count(*)
           FROM messages
          WHERE recipient_id = ${user.id}
            AND is_read = false)::int AS "unreadMessages"
    `

    return NextResponse.json(
      counts ?? { activeProjects: 0, currentInterns: 0, activeAgreements: 0, unreadMessages: 0 },
    )
  } catch (error) {
    console.error("[external-partner]", error)
    return NextResponse.json({ error: "Unable to load partner data" }, { status: 500 })
  }
}
