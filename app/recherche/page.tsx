import { Fragment } from "react"
import type { Metadata } from "next"
import Link from "next/link"
import { ArrowRight, Search } from "lucide-react"
import { frenchLabel, highlightSegments, searchSite, tokenize } from "@/lib/search"
import { buildMetadata } from "@/lib/seo"
import { buildSearchContent } from "@/lib/site-search-content"

/**
 * Résultats de recherche rendus côté serveur.
 *
 * La page doit fonctionner sans JavaScript : le formulaire est un GET natif
 * vers /recherche et chaque résultat est un lien ordinaire. Elle réutilise le
 * moteur de lib/search.ts, celui de la boîte de dialogue, avec des limites plus
 * larges puisqu'elle n'a pas de hauteur d'écran à respecter.
 */

type SearchParams = Promise<{ q?: string | string[] }>

const SUGGESTIONS = ["frais", "bourse", "débouchés", "admissions", "stages"]

function readQuery(value: string | string[] | undefined): string {
  const raw = Array.isArray(value) ? value[0] : value
  return (raw ?? "").trim().slice(0, 80)
}

export async function generateMetadata({ searchParams }: { searchParams: SearchParams }): Promise<Metadata> {
  const query = readQuery((await searchParams).q)

  if (!query) {
    return buildMetadata({
      title: "Recherche | ABS",
      description:
        "Rechercher une formation, une page, une publication ou une question fréquente sur le site de l'ABS — African Business School.",
      path: "/recherche",
    })
  }

  return buildMetadata({
    title: `Recherche : ${query} | ABS`,
    description: `Résultats de recherche pour « ${query} » sur le site de l'ABS — African Business School.`,
    path: `/recherche?q=${encodeURIComponent(query)}`,
  })
}

/** Mot qui porte la recherche, surligné comme dans l'explorateur de recherche. */
function Highlight({ text, terms }: { text: string; terms: string[] }) {
  const segments = highlightSegments(text, terms)
  if (segments.length === 1 && !segments[0].match) return <>{text}</>

  return (
    <>
      {segments.map((segment, index) =>
        segment.match ? (
          <mark key={index} className="rounded-[3px] bg-cyan-200/70 px-0.5 text-slate-950">
            {segment.text}
          </mark>
        ) : (
          <Fragment key={index}>{segment.text}</Fragment>
        ),
      )}
    </>
  )
}

function ResultItem({
  href,
  title,
  meta,
  summary,
  terms,
}: {
  href: string
  title: string
  meta?: string
  summary?: string
  terms: string[]
}) {
  return (
    <li>
      <Link href={href} className="group block">
        <span className="font-semibold text-blue-900 group-hover:underline">
          <Highlight text={title} terms={terms} />
        </span>
        {meta ? (
          <span className="ml-2 align-middle text-[11px] font-medium uppercase tracking-wide text-metadata-ink">{meta}</span>
        ) : null}
        {summary ? (
          <span className="mt-1 block text-sm text-slate-600">
            <Highlight text={summary} terms={terms} />
          </span>
        ) : null}
      </Link>
    </li>
  )
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="border-t border-slate-100 py-6">
      <h2 className="mb-3 text-xs font-bold uppercase tracking-wider text-cyan-700">{title}</h2>
      <ul className="space-y-3">{children}</ul>
    </section>
  )
}

export default async function SearchPage({ searchParams }: { searchParams: SearchParams }) {
  const query = readQuery((await searchParams).q)
  const terms = tokenize(query)
  const results = query
    ? searchSite(query, buildSearchContent(), frenchLabel, { pages: 20, research: 20, content: 20, admissions: 10 })
    : null
  const total = results
    ? results.pages.length + results.programs.length + results.admissions.length + results.faqs.length + results.research.length
    : 0

  return (
    <div className="bg-slate-50 pb-16">
      <section className="bg-gradient-to-b from-blue-950 via-blue-900 to-blue-950 py-14 text-white">
        <div className="container mx-auto px-4">
          <div className="mx-auto max-w-3xl">
            <h1 className="mb-4 text-3xl font-bold md:text-4xl">Recherche</h1>
            <form action="/recherche" method="get" role="search" className="flex flex-col gap-2 sm:flex-row">
              <label htmlFor="q" className="sr-only">
                Rechercher une formation, une page, une publication…
              </label>
              <input
                id="q"
                name="q"
                type="search"
                defaultValue={query}
                placeholder="Formation, page, publication…"
                className="h-11 flex-1 rounded-md border border-slate-300 bg-white px-4 text-sm text-slate-900 placeholder:text-slate-500"
              />
              <button
                type="submit"
                className="flex h-11 items-center justify-center gap-2 rounded-md bg-cyan-500 px-5 text-sm font-semibold text-blue-950 transition-colors hover:bg-cyan-400"
              >
                <Search aria-hidden className="size-4" />
                Rechercher
              </button>
            </form>
          </div>
        </div>
      </section>

      <div className="container mx-auto px-4">
        <div className="mx-auto max-w-3xl py-8">
          {results === null ? (
            <div className="rounded-lg border border-slate-200 bg-white p-6">
              <p className="text-slate-600">
                Saisissez un mot-clé : une formation, un métier, une démarche (« frais », « bourse », « dossier ») ou le
                nom d&apos;un enseignant.
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                {SUGGESTIONS.map((suggestion) => (
                  <Link
                    key={suggestion}
                    href={`/recherche?q=${encodeURIComponent(suggestion)}`}
                    className="rounded-full border border-slate-200 px-3 py-1 text-sm text-slate-700 hover:border-blue-300 hover:text-blue-700"
                  >
                    {suggestion}
                  </Link>
                ))}
              </div>
            </div>
          ) : total === 0 ? (
            <div className="rounded-lg border border-slate-200 bg-white p-6">
              <p className="font-semibold text-blue-900">Aucun résultat pour « {query} ».</p>
              <p className="mt-2 text-sm text-slate-600">
                Essayez un mot plus court ou l&apos;un de ces termes. Pour une question précise, le service des
                admissions répond directement.
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                {SUGGESTIONS.map((suggestion) => (
                  <Link
                    key={suggestion}
                    href={`/recherche?q=${encodeURIComponent(suggestion)}`}
                    className="rounded-full border border-slate-200 px-3 py-1 text-sm text-slate-700 hover:border-blue-300 hover:text-blue-700"
                  >
                    {suggestion}
                  </Link>
                ))}
              </div>
            </div>
          ) : (
            <>
              <p className="pb-4 text-sm text-slate-600">
                {total} résultat{total > 1 ? "s" : ""} pour « {query} »
              </p>

              {results.pages.length > 0 ? (
                <Group title="Pages">
                  {results.pages.map(({ entry }) => (
                    <ResultItem
                      key={entry.href}
                      href={entry.href}
                      title={frenchLabel(entry.labelKey)}
                      meta={frenchLabel(entry.groupKey)}
                      terms={terms}
                    />
                  ))}
                </Group>
              ) : null}

              {results.programs.length > 0 ? (
                <Group title="Formations">
                  {results.programs.map(({ entry }) => (
                    <ResultItem
                      key={entry.id}
                      href={entry.href}
                      title={entry.title}
                      summary={entry.summary}
                      terms={terms}
                    />
                  ))}
                </Group>
              ) : null}

              {results.admissions.length > 0 ? (
                <Group title="Admissions">
                  {results.admissions.map(({ entry }) => (
                    <ResultItem
                      key={entry.id}
                      href={entry.href}
                      title={entry.title}
                      summary={entry.summary}
                      terms={terms}
                    />
                  ))}
                </Group>
              ) : null}

              {results.faqs.length > 0 ? (
                <Group title="Questions fréquentes">
                  {results.faqs.map(({ entry }) => (
                    <ResultItem
                      key={entry.id}
                      href={entry.href}
                      title={entry.title}
                      summary={entry.summary}
                      terms={terms}
                    />
                  ))}
                </Group>
              ) : null}

              {results.research.length > 0 ? (
                <Group title="Recherche & publications">
                  {results.research.map(({ entry }) => (
                    <ResultItem
                      key={entry.id}
                      href={entry.href}
                      title={entry.title}
                      meta={entry.kind === "center" ? "Centre" : entry.unit}
                      summary={entry.summary}
                      terms={terms}
                    />
                  ))}
                </Group>
              ) : null}

              <p className="mt-6 flex items-center gap-2 text-sm text-slate-500">
                <ArrowRight aria-hidden className="size-4" />
                <Link href="/contact" className="font-medium text-blue-700 hover:underline">
                  Une question sans réponse ? Contacter l&apos;ABS
                </Link>
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
