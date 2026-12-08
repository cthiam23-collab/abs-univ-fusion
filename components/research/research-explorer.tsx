"use client"

import * as React from "react"
import Link from "next/link"
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Building2,
  ChevronDown,
  FlaskConical,
  Microscope,
  RotateCcw,
  Search,
  SearchX,
  Sparkles,
  X,
  type LucideIcon,
} from "lucide-react"
import { AXIS_ICONS } from "@/components/research/axis-icons"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import {
  RESEARCH_AXES,
  RESEARCH_ENTRIES,
  RESEARCH_KINDS,
  type ResearchAxisKey,
  type ResearchEntry,
  type ResearchKind,
} from "@/lib/research-catalog"

/* -------------------------------------------------------------------------- */
/*  Index                                                                      */
/* -------------------------------------------------------------------------- */

const KIND_LABELS = Object.fromEntries(RESEARCH_KINDS.map((kind) => [kind.value, kind.label])) as Record<
  ResearchKind,
  string
>

const KIND_ICONS: Record<ResearchKind, LucideIcon> = {
  publication: BookOpen,
  project: FlaskConical,
  axis: Microscope,
  center: Building2,
}

const KIND_BADGES: Record<ResearchKind, string> = {
  publication: "bg-blue-950 text-cyan-300",
  project: "bg-cyan-100 text-cyan-900",
  axis: "bg-blue-100 text-blue-900",
  center: "bg-slate-100 text-slate-700",
}

const KIND_ACTIONS: Record<ResearchKind, string> = {
  publication: "Lire la publication",
  project: "Voir le projet",
  axis: "Explorer l'axe",
  center: "Découvrir le centre",
}

const AXIS_SHORT_LABELS = Object.fromEntries(RESEARCH_AXES.map((axis) => [axis.value, axis.short])) as Record<
  ResearchAxisKey,
  string
>

const SUGGESTIONS = [
  "Finance islamique",
  "Mines",
  "Intelligence artificielle",
  "Entrepreneuriat",
  "ZLECAf",
  "Mobile money",
]

const PAGE_SIZE = 6
const COMBINING_MARKS = /[\u0300-\u036f]/g
const WORD_PATTERN = /[\p{L}\p{N}]+/gu

/** Minuscules et sans accents : « Minière » et « miniere » se comparent. */
function fold(text: string): string {
  return text.normalize("NFD").replace(COMBINING_MARKS, "").toLowerCase()
}

const STOPWORDS = new Set([
  "au", "aux", "avec", "ce", "ces", "dans", "de", "des", "du", "elle", "en", "et", "eux", "il",
  "je", "la", "le", "les", "leur", "lui", "mais", "me", "mes", "moi", "mon", "ne", "nos", "notre",
  "nous", "on", "ou", "par", "pas", "pour", "qu", "que", "qui", "sa", "se", "ses", "son", "sont",
  "sur", "ta", "te", "tes", "toi", "ton", "tu", "un", "une", "vos", "votre", "vous", "est", "ete",
  "etre", "plus", "comme", "entre", "vers", "chez",
])

/** Flexions françaises courantes : « mines » doit retrouver « minière ». */
const FRENCH_SUFFIXES = [
  "ieres", "iere", "iers", "ier", "eennes", "eenne", "iques", "ique", "istes", "iste", "tions", "tion",
  "ments", "ment", "euses", "euse", "elles", "elle", "eaux", "aux", "ales", "ale", "ites", "ite", "ives",
  "ive", "eux", "ifs", "if", "ances", "ance", "ences", "ence", "ees", "ee", "es", "e", "s", "x",
]

function stem(word: string): string {
  if (word.length <= 3) return word
  const suffix = FRENCH_SUFFIXES.find(
    (candidate) => word.length - candidate.length >= 3 && word.endsWith(candidate),
  )
  return suffix ? word.slice(0, -suffix.length) : word
}

/**
 * Un seul raccourci tient sa place : « ia » doit retrouver « intelligence
 * artificielle », que le catalogue n'écrit pas toujours en sigle. Il remplace
 * le terme saisi (et non l'ajoute) : « ia » cherché littéralement rencontre
 * « entrepreneuriat » ou « social ». Les variantes (« mines »/« minière »,
 * « numérique »/« numériques ») sont déjà couvertes par le stemming.
 */
const SYNONYMS: Record<string, string[]> = {
  ia: ["intelligence", "artificielle"],
}

function tokenize(query: string): string[] {
  const tokens = fold(query)
    .split(/[^a-z0-9]+/)
    .filter((token) => token.length >= 2 && !STOPWORDS.has(token))
  return Array.from(new Set(tokens))
}

function splitWords(text: string): string[] {
  return fold(text).split(/[^a-z0-9]+/).filter(Boolean)
}

type IndexedEntry = {
  entry: ResearchEntry
  stems: Set<string>
  fields: {
    title: string
    titleWords: string[]
    summary: string
    keywords: string
    unit: string
    kind: string
    year: string
  }
}

const INDEX: IndexedEntry[] = RESEARCH_ENTRIES.map((entry) => {
  const title = fold(entry.title)
  const axis = RESEARCH_AXES.find((item) => item.value === entry.axis)
  const words = [
    ...splitWords(entry.title),
    ...splitWords(entry.summary),
    ...splitWords(entry.keywords.join(" ")),
    ...splitWords(entry.unit),
    ...splitWords(axis?.label ?? ""),
    ...splitWords(axis?.short ?? ""),
    ...(entry.year ? [String(entry.year)] : []),
  ]

  return {
    entry,
    stems: new Set(words.map(stem)),
    fields: {
      title,
      titleWords: title.split(/\s+/).filter(Boolean),
      summary: fold(entry.summary),
      keywords: fold(entry.keywords.join(" ")),
      unit: fold(entry.unit),
      kind: fold(KIND_LABELS[entry.kind]),
      year: entry.year ? String(entry.year) : "",
    },
  }
})

function termScore(indexed: IndexedEntry, variant: string): number {
  const { fields } = indexed
  const term = fold(variant).trim()
  if (!term) return 0

  let best = 0

  if (fields.title === term) best = 90
  else if (fields.title.startsWith(term)) best = 60
  else if (fields.titleWords.some((word) => word.startsWith(term))) best = 48
  else if (fields.title.includes(term)) best = 34

  if (fields.keywords.includes(term)) best = Math.max(best, 30)
  if (fields.year.includes(term)) best = Math.max(best, 26)
  if (fields.unit.includes(term)) best = Math.max(best, 22)
  if (fields.kind.includes(term)) best = Math.max(best, 20)
  if (fields.summary.includes(term)) best = Math.max(best, 14)
  if (indexed.stems.has(stem(term))) best = Math.max(best, 28)

  return best
}

/**
 * Score pondéré : chaque terme doit apparaître quelque part (ET logique), puis
 * on privilégie le titre, les mots-clés et l'unité avant le résumé. Un terme
 * synonyme est remplacé par ses variantes, évaluées en OR.
 */
function scoreEntry(indexed: IndexedEntry, terms: string[], phrase: string): number | null {
  if (terms.length === 0) return 0

  let total = 0

  for (const term of terms) {
    const variants = SYNONYMS[term] ?? [term]
    const best = Math.max(...variants.map((variant) => termScore(indexed, variant)))

    if (best === 0) return null
    total += best
  }

  if (phrase.length >= 3 && indexed.fields.title.includes(phrase)) total += 40

  return total
}

const YEARS = Array.from(
  new Set(
    RESEARCH_ENTRIES.flatMap((entry) => (entry.year ? [entry.year] : [])),
  ),
).sort((a, b) => b - a)

const CORPUS_COUNTS = {
  publications: RESEARCH_ENTRIES.filter((entry) => entry.kind === "publication").length,
  projects: RESEARCH_ENTRIES.filter((entry) => entry.kind === "project").length,
  axes: RESEARCH_ENTRIES.filter((entry) => entry.kind === "axis").length,
  centers: RESEARCH_ENTRIES.filter((entry) => entry.kind === "center").length,
}

/* -------------------------------------------------------------------------- */
/*  Surlignage                                                                 */
/* -------------------------------------------------------------------------- */

type Segment = { text: string; match: boolean }

function highlightSegments(text: string, terms: string[]): Segment[] {
  if (terms.length === 0) return [{ text, match: false }]

  const termStems = new Set(terms.map(stem))
  const segments: Segment[] = []
  let cursor = 0

  for (const match of text.matchAll(WORD_PATTERN)) {
    const word = match[0]
    const folded = fold(word)
    const hit = terms.some((term) => folded.startsWith(term)) || termStems.has(stem(folded))
    if (!hit) continue

    const start = match.index ?? 0
    if (start > cursor) segments.push({ text: text.slice(cursor, start), match: false })
    segments.push({ text: word, match: true })
    cursor = start + word.length
  }

  if (segments.length === 0) return [{ text, match: false }]
  if (cursor < text.length) segments.push({ text: text.slice(cursor), match: false })

  return segments
}

function HighlightedText({ text, terms }: { text: string; terms: string[] }) {
  const segments = React.useMemo(() => highlightSegments(text, terms), [text, terms])

  return (
    <>
      {segments.map((segment, index) =>
        segment.match ? (
          <mark key={index} className="rounded-[3px] bg-cyan-200/70 px-0.5 text-slate-950">
            {segment.text}
          </mark>
        ) : (
          <React.Fragment key={index}>{segment.text}</React.Fragment>
        ),
      )}
    </>
  )
}

/* -------------------------------------------------------------------------- */
/*  Sous-composants                                                            */
/* -------------------------------------------------------------------------- */

function FacetButton({
  active,
  label,
  count,
  onClick,
}: {
  active: boolean
  label: string
  count: number
  onClick: () => void
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        "inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold transition-colors",
        active
          ? "border-blue-950 bg-blue-950 text-white shadow-sm"
          : "border-slate-200 bg-white text-slate-600 hover:border-blue-300 hover:text-blue-900",
      )}
    >
      {label}
      <span
        className={cn(
          "rounded-full px-2 py-0.5 text-[11px] font-bold tabular-nums",
          active ? "bg-white/15 text-cyan-200" : "bg-slate-100 text-metadata-ink",
        )}
      >
        {count}
      </span>
    </button>
  )
}

function SelectControl({
  label,
  value,
  onChange,
  children,
}: {
  label: string
  value: string
  onChange: (event: React.ChangeEvent<HTMLSelectElement>) => void
  children: React.ReactNode
}) {
  return (
    <label className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white pl-3 pr-1 focus-within:border-blue-400 focus-within:ring-2 focus-within:ring-blue-100">
      <span className="text-[11px] font-bold uppercase tracking-wide text-metadata-ink">{label}</span>
      <span className="relative inline-flex items-center">
        <select
          value={value}
          onChange={onChange}
          className="h-9 cursor-pointer appearance-none rounded-full bg-transparent pl-1 pr-8 text-sm font-semibold text-slate-900 outline-none"
        >
          {children}
        </select>
        <ChevronDown aria-hidden className="pointer-events-none absolute right-2 size-4 text-slate-400" />
      </span>
    </label>
  )
}

function ResultCard({ item, terms }: { item: IndexedEntry & { score: number }; terms: string[] }) {
  const { entry } = item
  const KindIcon = KIND_ICONS[entry.kind]
  const AxisIcon = AXIS_ICONS[entry.axis]

  return (
    <Link
      href={entry.href}
      data-result-link
      className="group relative flex h-full flex-col rounded-2xl border border-slate-200 bg-white p-5 transition duration-200 hover:-translate-y-0.5 hover:border-blue-300 hover:shadow-lg hover:shadow-blue-900/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 focus-visible:ring-offset-2"
    >
      <div className="flex flex-wrap items-center gap-2">
        <span
          className={cn(
            "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider",
            KIND_BADGES[entry.kind],
          )}
        >
          <KindIcon aria-hidden className="size-3.5" />
          {KIND_LABELS[entry.kind]}
        </span>
        <span className="inline-flex items-center gap-1 rounded-full bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-metadata-ink ring-1 ring-inset ring-slate-200">
          <AxisIcon aria-hidden className="size-3" />
          {AXIS_SHORT_LABELS[entry.axis]}
        </span>
        {entry.year ? (
          <span className="ml-auto text-xs font-bold tabular-nums text-metadata-ink">{entry.year}</span>
        ) : null}
      </div>

      <h3 className="mt-3 text-base font-semibold leading-snug text-slate-950 group-hover:text-blue-800 sm:text-lg">
        <HighlightedText text={entry.title} terms={terms} />
      </h3>

      <p className="mt-2 line-clamp-3 text-sm leading-6 text-slate-600">
        <HighlightedText text={entry.summary} terms={terms} />
      </p>

      <div className="mt-4 flex flex-wrap gap-1.5">
        {entry.keywords.slice(0, 4).map((keyword) => (
          <span
            key={keyword}
            className="rounded-md bg-slate-50 px-2 py-1 text-[11px] font-medium text-metadata-ink ring-1 ring-inset ring-slate-200"
          >
            <HighlightedText text={keyword} terms={terms} />
          </span>
        ))}
      </div>

      <div className="mt-auto flex items-end justify-between gap-3 pt-5">
        <span className="line-clamp-2 text-[11px] font-semibold uppercase tracking-wide text-metadata-ink">
          {entry.unit}
        </span>
        <span className="inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-blue-700">
          {KIND_ACTIONS[entry.kind]}
          <ArrowUpRight
            aria-hidden
            className="size-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
          />
        </span>
      </div>
    </Link>
  )
}

/* -------------------------------------------------------------------------- */
/*  Explorateur                                                                */
/* -------------------------------------------------------------------------- */

export default function ResearchExplorer() {
  const [query, setQuery] = React.useState("")
  const [kind, setKind] = React.useState<ResearchKind | "all">("all")
  const [axis, setAxis] = React.useState<ResearchAxisKey | "all">("all")
  const [year, setYear] = React.useState<"all" | number>("all")
  const [sort, setSort] = React.useState<"relevance" | "recent" | "alpha">("relevance")
  const [visible, setVisible] = React.useState(PAGE_SIZE)

  const inputRef = React.useRef<HTMLInputElement>(null)

  const terms = React.useMemo(() => tokenize(query), [query])
  const phrase = React.useMemo(() => fold(query.trim()), [query])

  const scoped = React.useMemo(() => {
    return INDEX.flatMap((item) => {
      if (axis !== "all" && item.entry.axis !== axis) return []
      if (year !== "all" && item.entry.year !== year) return []

      const score = scoreEntry(item, terms, phrase)
      return score === null ? [] : [{ ...item, score }]
    })
  }, [axis, year, terms, phrase])

  const counts = React.useMemo(() => {
    const result: Record<ResearchKind, number> = { publication: 0, project: 0, axis: 0, center: 0 }
    for (const item of scoped) result[item.entry.kind] += 1
    return result
  }, [scoped])

  const results = React.useMemo(() => {
    const filtered = kind === "all" ? scoped : scoped.filter((item) => item.entry.kind === kind)
    const sorted = [...filtered]

    if (sort === "alpha") {
      sorted.sort((a, b) => a.entry.title.localeCompare(b.entry.title, "fr"))
    } else if (sort === "recent") {
      sorted.sort((a, b) => (b.entry.year ?? 0) - (a.entry.year ?? 0) || b.score - a.score)
    } else {
      sorted.sort(
        (a, b) =>
          b.score - a.score ||
          (b.entry.year ?? 0) - (a.entry.year ?? 0) ||
          a.entry.title.localeCompare(b.entry.title, "fr"),
      )
    }

    return sorted
  }, [scoped, kind, sort])

  const visibleResults = results.slice(0, visible)
  const hasFilters = query !== "" || kind !== "all" || axis !== "all" || year !== "all"

  React.useEffect(() => {
    setVisible(PAGE_SIZE)
  }, [query, kind, axis, year, sort])

  React.useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "/" || event.metaKey || event.ctrlKey || event.altKey) return

      const target = event.target as HTMLElement | null
      if (target && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName))) return

      event.preventDefault()
      inputRef.current?.focus()
    }

    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [])

  const resetAll = () => {
    setQuery("")
    setKind("all")
    setAxis("all")
    setYear("all")
    setSort("relevance")
    inputRef.current?.focus()
  }

  const applySuggestion = (suggestion: string) => {
    setKind("all")
    setAxis("all")
    setYear("all")
    setQuery(suggestion)
    inputRef.current?.focus()
  }

  const handleResultsKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return

    const links = Array.from(
      event.currentTarget.querySelectorAll<HTMLAnchorElement>("[data-result-link]"),
    )
    const current = links.indexOf(document.activeElement as HTMLAnchorElement)
    if (current === -1) return

    event.preventDefault()
    const next =
      event.key === "ArrowDown"
        ? Math.min(current + 1, links.length - 1)
        : Math.max(current - 1, 0)
    links[next]?.focus()
  }

  return (
    <section
      id="recherche"
      aria-labelledby="research-explorer-title"
      className="relative overflow-hidden border-y border-slate-200 bg-slate-50 py-20"
    >
      <div
        aria-hidden
        className="pointer-events-none absolute -left-40 top-0 size-[28rem] rounded-full bg-cyan-200/40 blur-3xl"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -right-32 bottom-0 size-[26rem] rounded-full bg-blue-200/40 blur-3xl"
      />

      <div className="container relative mx-auto px-6 lg:px-8">
        <div className="grid gap-8 lg:grid-cols-[1.25fr_1fr] lg:items-end">
          <div>
            <p className="font-semibold uppercase tracking-[0.2em] text-blue-700">Recherche & innovation</p>
            <h2
              id="research-explorer-title"
              className="mt-3 text-4xl font-bold tracking-tight text-slate-950"
            >
              Explorez la recherche ABS, résultat par résultat.
            </h2>
            <p className="mt-5 max-w-2xl leading-7 text-slate-600">
              Publications, projets en cours, axes et centres : interrogez l&apos;ensemble des travaux de nos
              enseignants-chercheurs. La recherche s&apos;actualise à chaque frappe, avec un classement par pertinence.
            </p>
          </div>

          <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:pb-1">
            {[
              { label: "Publications", value: CORPUS_COUNTS.publications },
              { label: "Projets", value: CORPUS_COUNTS.projects },
              { label: "Axes", value: CORPUS_COUNTS.axes },
              { label: "Centres", value: CORPUS_COUNTS.centers },
            ].map((stat) => (
              <div
                key={stat.label}
                className="rounded-2xl border border-slate-200 bg-white/70 px-4 py-3 backdrop-blur"
              >
                <dt className="order-2 text-[11px] font-semibold uppercase tracking-wide text-metadata-ink">
                  {stat.label}
                </dt>
                <dd className="text-2xl font-bold tabular-nums text-blue-900">{stat.value}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="mt-10 rounded-3xl border border-slate-200 bg-white/85 p-4 shadow-xl shadow-slate-900/5 backdrop-blur sm:p-6 lg:p-8">
          {/* Recherche */}
          <div role="search" className="relative">
            <Search
              aria-hidden
              className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-slate-400"
            />
            <input
              ref={inputRef}
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Escape") {
                  setQuery("")
                  event.currentTarget.blur()
                }
              }}
              placeholder="Rechercher une publication, un axe, un centre, un mot-clé…"
              aria-label="Rechercher dans la recherche ABS"
              aria-describedby="research-results-count"
              aria-controls="research-results"
              className="h-14 w-full rounded-2xl border border-slate-300 bg-white pl-12 pr-20 text-base text-slate-900 outline-none transition placeholder:text-slate-500 focus:border-blue-500 focus:ring-4 focus:ring-blue-100 [&::-webkit-search-cancel-button]:hidden"
            />
            {query ? (
              <button
                type="button"
                onClick={() => {
                  setQuery("")
                  inputRef.current?.focus()
                }}
                aria-label="Effacer la recherche"
                className="absolute right-3 top-1/2 inline-flex size-8 -translate-y-1/2 items-center justify-center rounded-full text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="size-4" />
              </button>
            ) : (
              <kbd
                aria-hidden
                className="pointer-events-none absolute right-4 top-1/2 hidden -translate-y-1/2 rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-xs font-semibold text-metadata-ink sm:block"
              >
                /
              </kbd>
            )}
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <Sparkles aria-hidden className="size-3.5 text-cyan-600" />
            <span className="font-semibold text-slate-600">Suggestions :</span>
            {SUGGESTIONS.map((suggestion) => (
              <button
                key={suggestion}
                type="button"
                onClick={() => applySuggestion(suggestion)}
                className="rounded-full border border-slate-200 bg-white px-2.5 py-1 font-medium text-slate-600 transition hover:border-blue-300 hover:text-blue-900"
              >
                {suggestion}
              </button>
            ))}
          </div>

          {/* Facettes */}
          <div className="mt-6 flex flex-col gap-4 border-t border-slate-200 pt-6 xl:flex-row xl:items-center xl:justify-between">
            <div role="group" aria-label="Type de contenu" className="flex flex-wrap gap-2">
              <FacetButton
                active={kind === "all"}
                label="Tout"
                count={scoped.length}
                onClick={() => setKind("all")}
              />
              {RESEARCH_KINDS.map((researchKind) => (
                <FacetButton
                  key={researchKind.value}
                  active={kind === researchKind.value}
                  label={researchKind.plural}
                  count={counts[researchKind.value]}
                  onClick={() => setKind(researchKind.value)}
                />
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <SelectControl aria-label="Filtrer par axe de recherche"
                label="Axe"
                value={axis}
                onChange={(event) => setAxis(event.target.value as ResearchAxisKey | "all")}
              >
                <option value="all">Tous les axes</option>
                {RESEARCH_AXES.map((researchAxis) => (
                  <option key={researchAxis.value} value={researchAxis.value}>
                    {researchAxis.short}
                  </option>
                ))}
              </SelectControl>

              <SelectControl aria-label="Filtrer par année de publication"
                label="Année"
                value={String(year)}
                onChange={(event) =>
                  setYear(event.target.value === "all" ? "all" : Number(event.target.value))
                }
              >
                <option value="all">Toutes</option>
                {YEARS.map((availableYear) => (
                  <option key={availableYear} value={availableYear}>
                    {availableYear}
                  </option>
                ))}
              </SelectControl>

              <SelectControl aria-label="Trier les résultats"
                label="Tri"
                value={sort}
                onChange={(event) => setSort(event.target.value as "relevance" | "recent" | "alpha")}
              >
                <option value="relevance">Pertinence</option>
                <option value="recent">Plus récent</option>
                <option value="alpha">A → Z</option>
              </SelectControl>
            </div>
          </div>

          {/* Barre de résultats */}
          <div className="mt-8 flex flex-wrap items-baseline justify-between gap-3">
            <p id="research-results-count" aria-live="polite" className="text-sm font-medium text-slate-600">
              {results.length === 0
                ? "Aucun résultat"
                : `${results.length} résultat${results.length > 1 ? "s" : ""}`}
              <span className="font-normal text-metadata-ink">
                {" "}
                sur {RESEARCH_ENTRIES.length} travaux indexés
              </span>
            </p>
            {hasFilters ? (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={resetAll}
                className="text-slate-500 hover:text-blue-900"
              >
                <RotateCcw aria-hidden className="mr-1.5 size-3.5" />
                Réinitialiser
              </Button>
            ) : null}
          </div>

          {/* Résultats */}
          {results.length === 0 ? (
            <div className="mt-5 rounded-2xl border border-dashed border-slate-300 bg-white/60 px-6 py-14 text-center">
              <SearchX aria-hidden className="mx-auto size-10 text-slate-300" />
              <p className="mt-4 text-lg font-semibold text-slate-900">
                Aucun travail ne correspond à «&nbsp;{query}&nbsp;»
              </p>
              <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
                Essayez un terme plus large, un mot-clé d&apos;un de nos six axes, ou repartez de l&apos;ensemble du
                catalogue.
              </p>
              <div className="mt-6 flex flex-wrap justify-center gap-2">
                {SUGGESTIONS.slice(0, 3).map((suggestion) => (
                  <button
                    key={suggestion}
                    type="button"
                    onClick={() => applySuggestion(suggestion)}
                    className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-600 transition hover:border-blue-300 hover:text-blue-900"
                  >
                    {suggestion}
                  </button>
                ))}
              </div>
              <Button type="button" variant="outline" onClick={resetAll} className="mt-6">
                Réinitialiser la recherche
              </Button>
            </div>
          ) : (
            <>
              <div
                id="research-results"
                onKeyDown={handleResultsKeyDown}
                className="mt-5 grid gap-4 md:grid-cols-2"
              >
                {visibleResults.map((item) => (
                  <ResultCard key={item.entry.id} item={item} terms={terms} />
                ))}
              </div>

              {visibleResults.length < results.length ? (
                <div className="mt-6 flex flex-col items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setVisible((current) => current + PAGE_SIZE)}
                    className="border-slate-300"
                  >
                    Afficher {Math.min(PAGE_SIZE, results.length - visibleResults.length)} résultats de plus
                    <ChevronDown aria-hidden className="ml-2 size-4" />
                  </Button>
                  <p className="text-xs text-slate-600">
                    {visibleResults.length} sur {results.length} affichés
                  </p>
                </div>
              ) : null}
            </>
          )}

          <div className="mt-8 flex flex-col items-start justify-between gap-3 border-t border-slate-200 pt-6 sm:flex-row sm:items-center">
            <p className="text-xs text-metadata-ink">
              Index local, aucune requête réseau : la recherche reste instantanée, même sur mobile.
            </p>
            <Link
              href="/research"
              className="inline-flex items-center text-sm font-semibold text-blue-700 hover:text-blue-900"
            >
              Explorer tout l&apos;écosystème de recherche
              <ArrowRight aria-hidden className="ml-2 size-4" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  )
}
