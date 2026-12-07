/**
 * Routes historiques retirées (pages fusionnées ou renommées). Chaque entrée
 * est servie par un `page.tsx` qui ne fait que rediriger, et ces pages
 * n'apparaissent jamais dans le sitemap.
 *
 * Deux règles tiennent l'indexation :
 * - la redirection est `permanentRedirect()` (308), pas `redirect()` (307).
 *   Un 307 dit « temporaire » : Google conserve l'ancienne URL et continue de
 *   la proposer, alors qu'un 308 reporte le signal vers la page finale.
 * - une URL qui redirige ne figure pas dans /sitemap.xml : Search Console la
 *   classe « Page avec redirection », et le budget de crawl part dans des
 *   allers-retours qui n'ont aucun contenu à indexer.
 */
export const LEGACY_REDIRECTS = {
  "/career-services/employers/post-job": "/career-services",
  "/career-services/global-careers": "/career-services",
  "/career-services/job-board": "/career-services",
  "/dining": "/campus-life",
  "/external-partner/dashboard": "/login",
  "/housing": "/campus-life/housing",
  "/library/catalog": "/library",
  "/library/hours": "/library",
  "/library/online-resources": "/library",
  "/library/services": "/library",
  "/parent/academic-progress": "/login",
  "/parent/dashboard": "/login",
  "/parent/messages": "/login",
  "/programs/business": "/programs/business-administration",
  "/programs/business/business-administration": "/programs/business-administration",
  "/programs/engineering": "/programs/engineering/computer-science",
  "/programs/engineering/electrical-engineering": "/programs",
  "/programs/engineering/mechanical-engineering": "/programs",
  "/programs/graduate": "/programs/masters",
  "/programs/graduate/certificates": "/programs/masters",
  "/programs/graduate/doctoral": "/programs/masters",
  "/programs/graduate/masters": "/programs/masters",
  "/programs/journalism": "/programs/journalism-communication",
  "/research/collaborate": "/research",
  "/research/opportunities": "/research",
  "/staff/dashboard": "/login",
  "/student-life/extracurricular-activities/join": "/student-life/extracurricular-activities",
} as const

export type LegacyPath = keyof typeof LEGACY_REDIRECTS

/** Chemins retirés, pour les exclure du sitemap. */
export const LEGACY_REDIRECT_PATHS = Object.keys(LEGACY_REDIRECTS) as LegacyPath[]

/**
 * Destination d'une route retirée. Le paramètre est typé : ajouter une page de
 * redirection sans entrée ici casse la compilation, plutôt que de publier un
 * 307 silencieux.
 */
export function legacyRedirect(path: LegacyPath): string {
  return LEGACY_REDIRECTS[path]
}
