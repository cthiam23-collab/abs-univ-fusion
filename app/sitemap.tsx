import type { MetadataRoute } from "next"
import fs from "fs"
import path from "path"
import { LOCALEalternates, SITE_URL, absoluteUrl } from "@/lib/seo"
import { isTranslated } from "@/lib/i18n"
import { DYNAMIC_MASTER_SLUGS } from "@/lib/masters-data"
import { LEGACY_REDIRECT_PATHS } from "@/lib/legacy-redirects"

const BASE_URL = SITE_URL

// Segments exclus du sitemap : pages internes, outils, portails connectés,
// démonstrateurs de composants et arbres de locales (traités séparément avec hreflang).
const LEGACY_PATHS = new Set<string>(LEGACY_REDIRECT_PATHS)

const EXCLUDED_SEGMENTS = [
  "admin",
  "api",
  "auth",
  "components",
  "en",
  "es",
  "de",
  "ar",
  "login",
  "register",
  "forgot-password",
  "reset-password",
  "student-portal",
  "student",
  "staff",
  "parent",
  "external-partner",
  "faculty",
  "dashboard",
  "dining",
  "housing",
]

/**
 * Date de dernière modification réelle d'un fichier, ou undefined s'il est
 * absent : dans ce cas l'entrée n'aura pas de `<lastmod>`, ce que la norme
 * autorise. Mieux vaut pas de date qu'une date inventée : Google apprend à
 * ignorer un `lastmod` qui vaut toujours le jour de la publication.
 */
function mtimeOf(file: string): Date | undefined {
  try {
    return fs.statSync(file).mtime
  } catch {
    return undefined
  }
}

/** La plus récente des dates des fichiers fournis, en ignorant les absents. */
function latestMtime(files: string[]): Date | undefined {
  const times = files
    .map(mtimeOf)
    .filter((d): d is Date => d !== undefined)
    .map((d) => d.getTime())
  return times.length > 0 ? new Date(Math.max(...times)) : undefined
}

function walkRoutes(dir: string, base = ""): string[] {
  let routes: string[] = []
  let entries: fs.Dirent[]
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true })
  } catch {
    return routes
  }
  for (const entry of entries) {
    if (!entry.isDirectory()) continue
    const name = entry.name
    const segment = base ? `${base}/${name}` : `/${name}`
    if (name.startsWith("[") || name.startsWith("_") || EXCLUDED_SEGMENTS.includes(name)) continue
    // Les routes historiques redirigent (308) : elles n'ont pas de contenu à
    // indexer, et une URL en redirection dans le sitemap ressort dans Search
    // Console comme « Page avec redirection ». Le sous-arbre reste parcouru,
    // pour ne pas perdre une éventuelle page réelle placée dessous.
    if (fs.existsSync(path.join(dir, name, "page.tsx")) && !LEGACY_PATHS.has(segment)) {
      routes.push(segment === "/" ? "" : segment)
    }
    routes = routes.concat(walkRoutes(path.join(dir, name), segment))
  }
  return routes
}

export default function sitemap(): MetadataRoute.Sitemap {
  const appDir = path.join(process.cwd(), "app")
  const projectRoot = process.cwd()

  const entries: MetadataRoute.Sitemap = []

  for (const route of ["/", ...walkRoutes(appDir)]) {
    const url = route === "/" ? BASE_URL : `${BASE_URL}${route}`
    // `lastmod` = mtime du fichier de la page. L'accueil est un cas particulier :
    // sa page serveur ne porte que les métadonnées, le contenu est rendu par
    // components/home-page-view.tsx, donc on retient la plus récente des deux.
    const lastModified =
      route === "/"
        ? latestMtime([
            path.join(appDir, "page.tsx"),
            path.join(projectRoot, "components", "home-page-view.tsx"),
          ])
        : mtimeOf(path.join(appDir, route, "page.tsx"))
    const entry: MetadataRoute.Sitemap[number] = {
      url,
      changeFrequency: "weekly" as const,
      priority: route === "/" ? 1 : 0.7,
    }
    if (lastModified) entry.lastModified = lastModified
    // Pages traduites : alternates hreflang vers chaque version linguistique.
    if (isTranslated(route)) {
      const languages: Record<string, string> = {}
      for (const l of LOCALEalternates) {
        languages[l] = l === "fr" ? absoluteUrl(route) : `${BASE_URL}/${l}${route === "/" ? "" : route}`
      }
      languages["x-default"] = absoluteUrl(route)
      entry.alternates = { languages }
    }
    entries.push(entry)
  }

  // Fiches Masters dynamiques ([slug]) : ajoutées explicitement avec hreflang,
  // car walkRoutes exclut les routes dynamiques.
  // Le gabarit [slug]/page.tsx et les données de lib/masters-data.ts portent le
  // contenu de ces fiches ; on prend la plus récente des deux dates.
  const masterLastModified = latestMtime([
    path.join(appDir, "programs", "masters", "[slug]", "page.tsx"),
    path.join(projectRoot, "lib", "masters-data.ts"),
  ])
  for (const slug of DYNAMIC_MASTER_SLUGS) {
    const route = `/programs/masters/${slug}`
    const languages: Record<string, string> = {}
    for (const l of LOCALEalternates) {
      languages[l] = l === "fr" ? absoluteUrl(route) : `${BASE_URL}/${l}${route}`
    }
    languages["x-default"] = absoluteUrl(route)
    const masterEntry: MetadataRoute.Sitemap[number] = {
      url: absoluteUrl(route),
      changeFrequency: "monthly" as const,
      priority: 0.7,
      alternates: { languages },
    }
    if (masterLastModified) masterEntry.lastModified = masterLastModified
    entries.push(masterEntry)
  }

  return entries
}
