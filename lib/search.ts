/**
 * Moteur de recherche du site.
 *
 * Partagé par la boîte de dialogue de l'en-tête (client) et par la page
 * /recherche rendue côté serveur : une seule façon de noter et de trier, donc
 * les mêmes résultats des deux côtés. Le contenu (formations, FAQ, admissions)
 * arrive en argument — l'appelant fournit soit l'index de /api/search-index,
 * soit buildSearchContent() directement.
 */

import { RESEARCH_ENTRIES, RESEARCH_KINDS, type ResearchEntry, type ResearchKind } from "@/lib/research-catalog"
import { siteLinkGroups } from "@/lib/site-links"
import type { ContentEntry } from "@/lib/site-search-content"
import { fr } from "@/translations/fr"

export type PageEntry = {
  href: string
  labelKey: string
  groupKey: string
}

/** Plan du site aplati, sans doublon de destination. */
export const PAGE_INDEX: PageEntry[] = (() => {
  const seen = new Set<string>()
  const entries: PageEntry[] = []

  const add = (href: string, labelKey: string, groupKey: string) => {
    if (seen.has(href)) return
    seen.add(href)
    entries.push({ href, labelKey, groupKey })
  }

  add("/", "nav.accueil", "nav.universite")
  for (const group of siteLinkGroups) {
    for (const link of group.links) add(link.href, link.labelKey, group.labelKey)
  }

  return entries
})()

/** Destinations mises en avant quand le champ est vide. */
const QUICK_HREFS = ["/programs/masters", "/admissions", "/apply", "/research", "/library", "/contact"]

export const QUICK_LINKS = QUICK_HREFS.flatMap((href) => PAGE_INDEX.filter((entry) => entry.href === href))

export const RESEARCH_KIND_LABELS = Object.fromEntries(RESEARCH_KINDS.map((kind) => [kind.value, kind.label])) as Record<
  ResearchKind,
  string
>

export const MAX_PAGES = 8
export const MAX_RESEARCH = 5
export const MAX_CONTENT = 5
export const MAX_ADMISSIONS = 3

const COMBINING_MARKS = /[\u0300-\u036f]/g

export function fold(value: string): string {
  return value.normalize("NFD").replace(COMBINING_MARKS, "").toLowerCase()
}

export function words(value: string): string[] {
  return fold(value)
    .split(/[^a-z0-9]+/)
    .filter(Boolean)
}

export function tokenize(query: string): string[] {
  return Array.from(new Set(words(query).filter((word) => word.length >= 2)))
}

/** Libellé français, pour qu'un visiteur en anglais retrouve aussi les pages en français. */
export function frenchLabel(labelKey: string): string {
  const value = labelKey
    .split(".")
    .reduce<unknown>(
      (node, part) => (node && typeof node === "object" ? (node as Record<string, unknown>)[part] : undefined),
      fr,
    )
  return typeof value === "string" ? value : ""
}

/**
 * Glossaire bilingue : un visiteur anglophone tape « tuition », le site écrit
 * « frais ». Chaque terme anglais renvoie aux mots français du site, pour les
 * pages, la recherche et les fiches de contenu.
 */
export const QUERY_GLOSSARY: Record<string, string[]> = {
  tuition: ["frais"],
  fees: ["frais"],
  scholarship: ["bourse"],
  scholarships: ["bourse"],
  deadline: ["calendrier"],
  internship: ["stage"],
  internships: ["stage"],
}

/** Le terme saisi et ses équivalents français. */
export function expandTerm(term: string): string[] {
  return [term, ...(QUERY_GLOSSARY[term] ?? [])]
}

export type Segment = { text: string; match: boolean }

const HIGHLIGHT_WORD = /[\p{L}\p{N}]+/gu

/**
 * Découpe un texte en segments et signale les mots qui portent un terme
 * cherché — y compris l'équivalent français d'un terme anglais. Même règle que
 * les scoreurs : un mot correspond s'il commence par le terme.
 */
export function highlightSegments(text: string, terms: string[]): Segment[] {
  const needles = Array.from(new Set(terms.flatMap((term) => expandTerm(term)).filter(Boolean)))
  if (needles.length === 0) return [{ text, match: false }]

  const segments: Segment[] = []
  let cursor = 0

  for (const found of text.matchAll(HIGHLIGHT_WORD)) {
    const folded = fold(found[0])
    if (!needles.some((needle) => folded.startsWith(needle))) continue

    const start = found.index ?? 0
    if (start > cursor) segments.push({ text: text.slice(cursor, start), match: false })
    segments.push({ text: found[0], match: true })
    cursor = start + found[0].length
  }

  if (segments.length === 0) return [{ text, match: false }]
  if (cursor < text.length) segments.push({ text: text.slice(cursor), match: false })

  return segments
}

export function scorePage(entry: PageEntry, terms: string[], label: string, labelFr: string, group: string): number | null {
  const primary = fold(label)
  const secondary = fold(labelFr)
  const section = fold(group)
  const slug = words(entry.href.replace(/[/-]+/g, " ")).join(" ")

  let total = 0

  for (const term of terms) {
    let best = -1

    for (const variant of expandTerm(term)) {
      const inLabel = primary.includes(variant) || secondary.includes(variant)
      if (!inLabel && !section.includes(variant) && !slug.includes(variant)) continue

      let score = 6
      if (primary === variant || secondary === variant) score = 70
      else if (primary.startsWith(variant) || secondary.startsWith(variant)) score = 45
      else if (words(primary).some((word) => word.startsWith(variant))) score = 34
      else if (words(secondary).some((word) => word.startsWith(variant))) score = 34
      else if (inLabel) score = 18

      best = Math.max(best, score)
    }

    if (best < 0) return null
    total += best
  }

  return total
}

export function scoreContent(entry: ContentEntry, terms: string[]): number | null {
  const title = fold(entry.title)
  const keywords = fold(entry.keywords.join(" "))
  const summary = fold(entry.summary)
  const titleWords = words(title)

  let total = 0

  for (const term of terms) {
    // Chaque terme peut être cherché via son équivalent français.
    const variants = expandTerm(term)
    let best = 0

    for (const variant of variants) {
      if (title === variant) best = Math.max(best, 80)
      else if (titleWords.some((word) => word.startsWith(variant))) best = Math.max(best, 46)
      else if (title.includes(variant)) best = Math.max(best, 32)
      if (keywords.includes(variant)) best = Math.max(best, 30)
      if (summary.includes(variant)) best = Math.max(best, 12)
    }

    if (best === 0) return null
    total += best
  }

  return total
}

export function scoreResearch(entry: ResearchEntry, terms: string[]): number | null {
  const title = fold(entry.title)
  const keywords = fold(entry.keywords.join(" "))
  const unit = fold(entry.unit)
  const summary = fold(entry.summary)

  let total = 0

  for (const term of terms) {
    let best = -1

    for (const variant of expandTerm(term)) {
      if (
        !title.includes(variant) &&
        !keywords.includes(variant) &&
        !unit.includes(variant) &&
        !summary.includes(variant)
      ) {
        continue
      }

      let score = 8
      if (title === variant) score = 80
      else if (words(title).some((word) => word.startsWith(variant))) score = 46
      else if (title.includes(variant)) score = 32
      else if (keywords.includes(variant)) score = 24
      else if (unit.includes(variant)) score = 16

      best = Math.max(best, score)
    }

    if (best < 0) return null
    total += best
  }

  return total
}

export type SearchHit<T> = { entry: T; score: number }

export type SearchResults = {
  terms: string[]
  pages: SearchHit<PageEntry>[]
  research: SearchHit<ResearchEntry>[]
  programs: SearchHit<ContentEntry>[]
  admissions: SearchHit<ContentEntry>[]
  faqs: SearchHit<ContentEntry>[]
}

export type SearchLimits = {
  pages?: number
  research?: number
  content?: number
  admissions?: number
}

/**
 * Résultats groupés, classés par pertinence. La boîte de dialogue garde des
 * listes courtes ; la page /recherche demande des limites plus larges.
 */
export function searchSite(
  query: string,
  content: ContentEntry[],
  translate: (key: string) => string = frenchLabel,
  limits: SearchLimits = {},
): SearchResults {
  const terms = tokenize(query)
  const maxPages = limits.pages ?? MAX_PAGES
  const maxResearch = limits.research ?? MAX_RESEARCH
  const maxContent = limits.content ?? MAX_CONTENT
  const maxAdmissions = limits.admissions ?? MAX_ADMISSIONS

  if (terms.length === 0) return { terms, pages: [], research: [], programs: [], admissions: [], faqs: [] }

  const pages: SearchHit<PageEntry>[] = PAGE_INDEX.flatMap((entry) => {
    const score = scorePage(entry, terms, translate(entry.labelKey), frenchLabel(entry.labelKey), translate(entry.groupKey))
    return score === null ? [] : [{ entry, score }]
  })
    .sort((a, b) => b.score - a.score)
    .slice(0, maxPages)

  const research: SearchHit<ResearchEntry>[] = RESEARCH_ENTRIES.flatMap((entry) => {
    const score = scoreResearch(entry, terms)
    return score === null ? [] : [{ entry, score }]
  })
    .sort((a, b) => b.score - a.score)
    .slice(0, maxResearch)

  const pageHrefs = new Set(pages.map((item) => item.entry.href))
  const matches: SearchHit<ContentEntry>[] = content.flatMap((entry) => {
    // Une fiche déjà atteinte par son libellé de navigation n'est pas répétée.
    if (pageHrefs.has(entry.href)) return []
    const score = scoreContent(entry, terms)
    return score === null ? [] : [{ entry, score }]
  })
    .sort((a, b) => b.score - a.score)

  return {
    terms,
    pages,
    research,
    programs: matches.filter((item) => item.entry.kind === "program").slice(0, maxContent),
    admissions: matches.filter((item) => item.entry.kind === "admission").slice(0, maxAdmissions),
    faqs: matches.filter((item) => item.entry.kind === "faq").slice(0, maxContent),
  }
}
