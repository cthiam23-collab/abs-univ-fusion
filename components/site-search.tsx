"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Building2,
  ClipboardList,
  FileText,
  FlaskConical,
  GraduationCap,
  MessageCircleQuestion,
  Microscope,
  Search,
  type LucideIcon,
} from "lucide-react"
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command"
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog"
import { useLanguage } from "@/contexts/language-context"
import { localizedPath } from "@/lib/i18n"
import { type ResearchKind } from "@/lib/research-catalog"
import { QUICK_LINKS, RESEARCH_KIND_LABELS, searchSite } from "@/lib/search"
import type { ContentEntry } from "@/lib/site-search-content"

/* -------------------------------------------------------------------------- */
/*  Index                                                                      */
/* -------------------------------------------------------------------------- */

/** Index de contenu chargé une fois par session, puis conservé en mémoire. */
let cachedContent: ContentEntry[] | null = null

function loadSearchContent(): Promise<ContentEntry[]> {
  if (cachedContent) return Promise.resolve(cachedContent)

  return fetch("/api/search-index")
    .then((response) => {
      if (!response.ok) throw new Error(`HTTP ${response.status}`)
      return response.json() as Promise<{ entries: ContentEntry[] }>
    })
    .then((data) => {
      cachedContent = data.entries
      return cachedContent
    })
}

const RESEARCH_KIND_ICONS: Record<ResearchKind, LucideIcon> = {
  publication: BookOpen,
  project: FlaskConical,
  axis: Microscope,
  center: Building2,
}

/* -------------------------------------------------------------------------- */
/*  Recherche                                                                  */
/* -------------------------------------------------------------------------- */

// La recherche n'existe qu'une fois dans l'en-tête : le menu mobile demande
// l'ouverture du même panneau au lieu de monter un second dialogue.
let requestOpen: (() => void) | null = null

/** Ouvre la recherche depuis un autre point d'entrée (menu mobile). */
export function openSiteSearch() {
  requestOpen?.()
}

export function SiteSearch() {
  const router = useRouter()
  const { language, t } = useLanguage()
  const [open, setOpen] = React.useState(false)
  const [query, setQuery] = React.useState("")
  const [content, setContent] = React.useState<ContentEntry[] | null>(cachedContent)

  React.useEffect(() => {
    requestOpen = () => setOpen(true)
    return () => {
      requestOpen = null
    }
  }, [])

  React.useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() !== "k" || (!event.metaKey && !event.ctrlKey)) return
      event.preventDefault()
      setOpen((current) => !current)
    }

    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [])

  // Chargé à la première ouverture ; un échec laisse la recherche pages/recherche intacte.
  React.useEffect(() => {
    if (!open || content) return

    let cancelled = false
    loadSearchContent()
      .then((entries) => {
        if (!cancelled) setContent(entries)
      })
      .catch(() => {
        if (!cancelled) setContent([])
      })

    return () => {
      cancelled = true
    }
  }, [open, content])

  // Moteur partagé avec la page /recherche : mêmes scores des deux côtés.
  const { terms, pages, research, programs, admissions, faqs } = React.useMemo(
    () => searchSite(query, content ?? [], (key) => t(key as Parameters<typeof t>[0])),
    [query, content, t],
  )

  const go = (href: string) => {
    setOpen(false)
    setQuery("")
    const target = localizedPath(language, href)
    const [pathname, hash] = target.split("#")

    // Depuis /admissions#frais, pousser « /admissions#dossier » donnerait
    // « #frais#dossier » (le routeur Next colle le fragment courant). Sur la
    // page affichée, on pose donc le fragment directement.
    if (hash && pathname === window.location.pathname) {
      window.location.hash = hash
      return
    }

    if (window.location.hash) {
      window.history.replaceState(null, "", window.location.pathname + window.location.search)
    }
    router.push(target)
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        // Le nom doit contenir le texte visible, y compris l'indication de
        // raccourci : « Rechercher » seul échoue label-content-name-mismatch
        // (WCAG 2.5.3), le <kbd> étant visible même s'il est aria-hidden.
        aria-label={`${t("nav.search")} Ctrl K`}
        aria-keyshortcuts="Control+K"
        title={t("nav.search")}
        className="flex h-9 items-center gap-2 rounded-md border border-slate-200 px-2 text-sm font-medium text-slate-600 transition-colors hover:border-blue-300 hover:text-blue-700 sm:px-3 xl:px-2"
      >
        <Search aria-hidden className="size-4" />
        <span className="hidden md:inline xl:hidden">{t("nav.search")}</span>{" "}
        <kbd aria-hidden className="hidden shrink-0 items-center whitespace-nowrap rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[10px] font-semibold text-slate-500 lg:inline-flex xl:hidden">
          Ctrl K
        </kbd>
      </button>

      <Dialog
        open={open}
        onOpenChange={(next) => {
          setOpen(next)
          if (!next) setQuery("")
        }}
      >
        {/* Pas de bouton de fermeture flottant : sans padding il recouvre le champ.
            Échap et un clic hors du panneau ferment la recherche. */}
        <DialogContent className="max-w-2xl gap-0 overflow-hidden p-0 [&>button]:hidden">
          <DialogTitle className="sr-only">{t("nav.search")}</DialogTitle>
          <DialogDescription className="sr-only">{t("nav.searchPlaceholder")}</DialogDescription>
          <Command shouldFilter={false} loop className="bg-white">
            <CommandInput value={query} onValueChange={setQuery} placeholder={t("nav.searchPlaceholder")} />
            <CommandList className="max-h-[60vh] px-2 pb-2">
              {terms.length === 0 ? (
                <CommandGroup heading={t("nav.searchQuick")}>
                  {QUICK_LINKS.map((entry) => (
                    <CommandItem
                      key={entry.href}
                      value={`quick:${entry.href}`}
                      onSelect={() => go(entry.href)}
                      className="cursor-pointer gap-3 px-3 py-2.5"
                    >
                      <FileText aria-hidden className="size-4 shrink-0 text-slate-400" />
                      <span className="flex-1 truncate">{t(entry.labelKey)}</span>
                      <span className="shrink-0 text-[11px] font-medium uppercase tracking-wide text-metadata-ink">
                        {t(entry.groupKey)}
                      </span>
                    </CommandItem>
                  ))}
                </CommandGroup>
              ) : content !== null &&
                pages.length === 0 &&
                research.length === 0 &&
                programs.length === 0 &&
                admissions.length === 0 &&
                faqs.length === 0 ? (
                <CommandEmpty className="py-10 text-sm text-slate-500">{t("nav.searchEmpty")}</CommandEmpty>
              ) : (
                <>
                  {pages.length > 0 ? (
                    <CommandGroup heading={t("nav.searchPages")}>
                      {pages.map(({ entry }) => (
                        <CommandItem
                          key={entry.href}
                          value={`page:${entry.href}`}
                          onSelect={() => go(entry.href)}
                          className="cursor-pointer gap-3 px-3 py-2.5"
                        >
                          <FileText aria-hidden className="size-4 shrink-0 text-slate-400" />
                          <span className="flex-1 truncate">{t(entry.labelKey)}</span>
                          <span className="shrink-0 text-[11px] font-medium uppercase tracking-wide text-metadata-ink">
                            {t(entry.groupKey)}
                          </span>
                        </CommandItem>
                      ))}
                    </CommandGroup>
                  ) : null}

                  {programs.length > 0 ? (
                    <CommandGroup heading={t("nav.formations")}>
                      {programs.map(({ entry }) => (
                        <CommandItem
                          key={entry.id}
                          value={entry.id}
                          onSelect={() => go(entry.href)}
                          className="cursor-pointer items-start gap-3 px-3 py-2.5"
                        >
                          <GraduationCap aria-hidden className="mt-0.5 size-4 shrink-0 text-slate-400" />
                          <span className="min-w-0 flex-1">
                            <span className="block truncate font-medium text-slate-900">{entry.title}</span>
                            <span className="mt-0.5 block truncate text-xs text-slate-500">{entry.summary}</span>
                          </span>
                        </CommandItem>
                      ))}
                    </CommandGroup>
                  ) : null}

                  {admissions.length > 0 ? (
                    <CommandGroup heading={t("nav.admissions")}>
                      {admissions.map(({ entry }) => (
                        <CommandItem
                          key={entry.id}
                          value={entry.id}
                          onSelect={() => go(entry.href)}
                          className="cursor-pointer items-start gap-3 px-3 py-2.5"
                        >
                          <ClipboardList aria-hidden className="mt-0.5 size-4 shrink-0 text-slate-400" />
                          <span className="min-w-0 flex-1">
                            <span className="block truncate font-medium text-slate-900">{entry.title}</span>
                            <span className="mt-0.5 line-clamp-2 text-xs text-slate-500">{entry.summary}</span>
                          </span>
                        </CommandItem>
                      ))}
                    </CommandGroup>
                  ) : null}

                  {faqs.length > 0 ? (
                    <CommandGroup heading="FAQ">
                      {faqs.map(({ entry }) => (
                        <CommandItem
                          key={entry.id}
                          value={entry.id}
                          onSelect={() => go(entry.href)}
                          className="cursor-pointer items-start gap-3 px-3 py-2.5"
                        >
                          <MessageCircleQuestion aria-hidden className="mt-0.5 size-4 shrink-0 text-slate-400" />
                          <span className="min-w-0 flex-1">
                            <span className="block truncate font-medium text-slate-900">{entry.title}</span>
                            <span className="mt-0.5 line-clamp-2 text-xs text-slate-500">{entry.summary}</span>
                          </span>
                        </CommandItem>
                      ))}
                    </CommandGroup>
                  ) : null}

                  {research.length > 0 ? (
                    <CommandGroup heading={t("nav.recherche")}>
                      {research.map(({ entry }) => {
                        const Icon = RESEARCH_KIND_ICONS[entry.kind]
                        return (
                          <CommandItem
                            key={entry.id}
                            value={`research:${entry.id}`}
                            onSelect={() => go(entry.href)}
                            className="cursor-pointer items-start gap-3 px-3 py-2.5"
                          >
                            <Icon aria-hidden className="mt-0.5 size-4 shrink-0 text-slate-400" />
                            <span className="min-w-0 flex-1">
                              <span className="block truncate font-medium text-slate-900">{entry.title}</span>
                              <span className="mt-0.5 block truncate text-xs text-slate-500">
                                {RESEARCH_KIND_LABELS[entry.kind]} · {entry.unit}
                              </span>
                            </span>
                            <ArrowUpRight aria-hidden className="mt-1 size-4 shrink-0 text-slate-300" />
                          </CommandItem>
                        )
                      })}
                    </CommandGroup>
                  ) : null}
                  {content === null && pages.length === 0 && research.length === 0 ? (
                    <div aria-hidden className="space-y-2 px-3 py-3">
                      <div className="h-4 w-2/3 animate-pulse rounded bg-slate-100" />
                      <div className="h-4 w-1/2 animate-pulse rounded bg-slate-100" />
                    </div>
                  ) : null}
                </>
              )}
            </CommandList>
            {terms.length > 0 ? (
              <Link
                href={`/recherche?q=${encodeURIComponent(query.trim())}`}
                onClick={() => setOpen(false)}
                className="flex items-center justify-between gap-3 border-t border-slate-100 px-4 py-3 text-sm font-semibold text-blue-700 transition-colors hover:bg-slate-50"
              >
                {t("nav.searchAllResults").replace("{query}", query.trim())}
                <ArrowRight aria-hidden className="size-4 shrink-0" />
              </Link>
            ) : null}
          </Command>
        </DialogContent>
      </Dialog>
    </>
  )
}
