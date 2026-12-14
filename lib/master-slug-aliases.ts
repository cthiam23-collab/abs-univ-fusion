/**
 * Variantes d'URL des fiches Masters.
 *
 * Chaque fiche Master n'est servie que sous un seul slug : les treize slugs de
 * lib/masters-data.ts, plus les trois pages statiques mba, project-management et
 * international-business. Les liens hérités et les URL relevées par l'audit du
 * site portent pourtant des variantes — apostrophe, accents, « et » inséré,
 * faute de frappe — qui répondaient 404 dans toutes les langues, alors que la
 * fiche existe bien en français comme en anglais.
 *
 * La comparaison est normalisée (minuscules, accents retirés, apostrophes et
 * ponctuation remplacées par un tiret) : elle ne dépend donc ni de la casse, ni
 * de l'encodage du lien reçu. Le middleware redirige en 308 vers le slug
 * canonique, en conservant la langue et les paramètres d'URL.
 */

/**
 * Slugs réellement servis : les treize fiches de lib/masters-data.ts et les
 * trois fiches statiques. La liste est écrite ici plutôt qu'importée pour que
 * le middleware n'embarque pas les données éditoriales et leurs icônes.
 */
const CANONICAL_SLUGS: readonly string[] = [
  "mba",
  "project-management",
  "international-business",
  "finance-entreprise-ingenierie-financiere",
  "finance-islamique",
  "audit-controle-gestion",
  "supply-chain-management",
  "developpement-durable-rse",
  "gouvernance-marches-publics",
  "management-rh",
  "ingenierie-informatique",
  "genie-minier",
  "journalisme",
  "relations-affaires-internationales",
  "entrepreneuriat",
  "strategie-politique-defense",
]

/** Slug servi par le site pour chaque variante connue. */
const ALIASES: Record<string, string> = {
  // Master en Administration des Affaires : la fiche statique est /mba.
  "administration-des-affaires": "mba",
  // Apostrophe élidée : /programs/masters/finance-dentreprise-et-ingenierie-financiere
  "finance-dentreprise-et-ingenierie-financiere": "finance-entreprise-ingenierie-financiere",
  "finance-entreprise-et-ingenierie-financiere": "finance-entreprise-ingenierie-financiere",
  "finance-d-entreprise-et-ingenierie-financiere": "finance-entreprise-ingenierie-financiere",
  // « et » inséré dans Relations et Affaires Internationales.
  "relations-et-affaires-internationales": "relations-affaires-internationales",
  // « et » inséré et faute de frappe (policie) dans Stratégie et Politique de Défense.
  "strategie-et-politique-de-defense": "strategie-politique-defense",
  "strategie-et-policie-de-defense": "strategie-politique-defense",
}

/** Minuscules, sans accent, sans apostrophe : la forme sur laquelle on compare. */
export function normalizeMasterSlug(slug: string): string {
  return slug
    .normalize("NFD")
    .replace(/\p{M}+/gu, "")
    .toLowerCase()
    .replace(/['’`]/g, "-")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .replace(/-{2,}/g, "-")
}

/**
 * Slug canonique d'une variante connue, ou `undefined` si le slug n'est pas une
 * variante (le chemin est alors servi normalement, ou répond 404 s'il n'existe
 * pas — le middleware n'invente aucune page).
 */
export function masterSlugTarget(slug: string): string | undefined {
  const normalized = normalizeMasterSlug(slug)
  const alias = ALIASES[normalized]
  if (alias) return alias
  // Slug canonique reçu avec un accent, une apostrophe ou une majuscule
  // (ex. /programs/masters/ing%C3%A9nierie-informatique) : il ne sera pas servi
  // tel quel, la fiche n'existe que sous sa forme normalisée.
  if (normalized !== slug && CANONICAL_SLUGS.includes(normalized)) return normalized
  return undefined
}

/** Variantes connues, pour les checks et la documentation. */
export const MASTER_SLUG_ALIASES: Readonly<Record<string, string>> = ALIASES
