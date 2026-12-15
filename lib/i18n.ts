// Localisation : les contenus français sont la source unique (documents officiels ABS).
// Les arbres /en, /es, /de, /ar contiennent les pages intégralement traduites.
// Un lien est préfixé par la locale uniquement si la page existe dans cet arbre ;
// sinon l'utilisateur est envoyé vers la page française d'origine (repli documenté).

export const LOCALES = ["fr", "en", "es", "de", "ar"] as const
export type Locale = (typeof LOCALES)[number]

export const DEFAULT_LOCALE: Locale = "fr"

// Pages intégralement traduites dans chaque arbre de locale.
export const TRANSLATED_PATHS: readonly string[] = [
  "/",
  "/about",
  "/about/mission",
  "/about/values",
  "/about/governance",
  "/about/mot-de-la-directrice",
  "/admissions",
  "/financial-aid",
  "/academics/programs",
  "/academics/pedagogy",
  "/programs/business-administration",
  "/programs/engineering/computer-science",
  "/programs/geological-civil-mining-engineering",
  "/programs/international-relations",
  "/programs/journalism-communication",
  "/programs/masters",
  "/programs/masters/mba",
  "/programs/masters/project-management",
  "/programs/masters/international-business",
  "/library",
  "/career-services",
  "/e-campus",
  "/alumni",
  "/research",
  "/student-life",
  "/student-resources",
  "/gallery",
  "/announcements",
  "/english-academy",
  "/visit",
  "/contact/graduate-admissions",
  "/contact/international-admissions",
  "/contact",
  "/faq",
  "/innovation",
  "/international/partnerships",
  "/campus-life",
  "/campus",
  "/campus/map",
  "/campus-tour",
  "/cultural-integration",
  "/e-campus/lms",
  "/e-campus/virtual-classrooms",
  "/employers/recruit",
  "/events",
  "/events/annual-career-fair",
  "/student-life/dining",
  "/student-life/housing",
  "/student-life/organizations",
  "/student-life/support",
  "/career-services/counseling",
  "/career-services/events",
  "/career-services/resume-workshop",
  "/student-resources/academic-advising",
  "/student-resources/library",
  "/student-resources/support-services",
  "/student-resources/career-services",
  "/student-resources/counseling",
  "/student-life/athletics/contact",
  "/library/contact",
  "/cookie-policy",
  "/privacy-policy",
  "/terms-of-service",
]

const TRANSLATED = new Set<string>(TRANSLATED_PATHS)

// Préfixes de routes dynamiques dont toutes les sous-pages sont traduites.
export const TRANSLATED_DYNAMIC_PREFIXES: readonly string[] = ["/programs/masters/"]

// Pages traduites dans une partie seulement des arbres de locale : le pack SAP
// est publié en français et en anglais ; es, de et ar n'ont pas encore ces
// pages et retombent sur la version française (repli documenté ci-dessus).
// Ne pas ajouter ces chemins à TRANSLATED_PATHS tant que les quatre arbres ne
// les contiennent pas : check-i18n-coverage.py compare les deux.
export const TRANSLATED_PATHS_BY_LOCALE: Readonly<Partial<Record<Locale, readonly string[]>>> = {
  en: ["/programs/sap"],
}

// Même principe pour les routes dynamiques : /programs/sap/<code> n'existe
// qu'en français et en anglais, pas encore dans les trois autres arbres.
export const TRANSLATED_DYNAMIC_PREFIXES_BY_LOCALE: Readonly<
  Partial<Record<Locale, readonly string[]>>
> = {
  en: ["/programs/sap/"],
}

const TRANSLATED_BY_LOCALE: Record<string, Set<string>> = Object.fromEntries(
  LOCALES.filter((locale) => locale !== "fr").map((locale) => [
    locale,
    new Set(TRANSLATED_PATHS_BY_LOCALE[locale] ?? []),
  ]),
)

/**
 * Renvoie l'URL à utiliser pour un chemin donné selon la langue active.
 * - fr : chemin d'origine
 * - autre langue : préfixe /{locale} si la page est traduite dans cet arbre,
 *   sinon chemin d'origine (repli sur le français).
 * Les routes dynamiques traduites (ex. /programs/masters/[slug]) sont préfixées
 * par correspondance de préfixe.
 */
export function localizedPath(language: string, path: string): string {
  if (language === "fr" || language === DEFAULT_LOCALE) return path
  if (TRANSLATED.has(path) || TRANSLATED_BY_LOCALE[language]?.has(path)) {
    return `/${language}${path === "/" ? "" : path}`
  }
  if (isTranslatedDynamicFor(language, path)) return `/${language}${path}`
  return path
}

/**
 * Une route dynamique n'est traduite qu'au niveau du slug : /<préfixe>/<slug>
 * existe dans chaque arbre de locale, mais ses sous-pages (ex.
 * /programs/masters/project-management/certifications) n'existent qu'en
 * français. Sans cette limite d'un seul segment, le sitemap annonçait des
 * alternates hreflang vers /en|es|de|ar/programs/masters/project-management/
 * certifications, qui répondaient 404, et le sélecteur de langue y menait.
 */
function matchesDynamic(path: string, prefixes: readonly string[]): boolean {
  return prefixes.some((dyn) => {
    const prefix = dyn.endsWith("/") ? dyn : `${dyn}/`
    if (!path.startsWith(prefix)) return false
    const rest = path.slice(prefix.length)
    return rest.length > 0 && !rest.includes("/")
  })
}

function isTranslatedDynamicFor(language: string, path: string): boolean {
  const prefixes = [
    ...TRANSLATED_DYNAMIC_PREFIXES,
    ...(TRANSLATED_DYNAMIC_PREFIXES_BY_LOCALE[language as Locale] ?? []),
  ]
  return matchesDynamic(path, prefixes)
}

/**
 * Langues dans lesquelles un chemin français a une version traduite, français
 * compris. Le français est toujours présent ; les autres langues ne le sont
 * que si leur arbre contient la page. Sert aussi au hreflang de buildMetadata,
 * pour ne jamais annoncer /es, /de ou /ar sur une page qui n'y existe pas.
 */
export function translatedLocales(path: string): Locale[] {
  const result: Locale[] = ["fr"]
  for (const language of LOCALES) {
    if (language === "fr") continue
    if (
      TRANSLATED.has(path) ||
      TRANSLATED_BY_LOCALE[language]?.has(path) ||
      isTranslatedDynamicFor(language, path)
    ) {
      result.push(language)
    }
  }
  return result
}

/** Indique si un chemin de page française possède au moins une version traduite. */
export function isTranslated(path: string): boolean {
  return translatedLocales(path).length > 1
}

/** Libellés des jours d'ouverture, traduits par langue. */
export function localizedOfficeHours(lang: string): { weekday: string; saturday: string; sunday: string } {
  switch (lang) {
    case "en":
      return { weekday: "Monday - Friday", saturday: "Saturday", sunday: "Sunday" }
    case "es":
      return { weekday: "Lunes - Viernes", saturday: "Sábado", sunday: "Domingo" }
    case "de":
      return { weekday: "Montag - Freitag", saturday: "Samstag", sunday: "Sonntag" }
    case "ar":
      return { weekday: "الاثنين - الجمعة", saturday: "السبت", sunday: "الأحد" }
    default:
      return { weekday: "Lundi - Vendredi", saturday: "Samedi", sunday: "Dimanche" }
  }
}
