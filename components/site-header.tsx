"use client"

import * as React from "react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { ChevronDown, Menu, Search, X } from "lucide-react"
import { Logo } from "@/components/common/logo"
import { useLanguage } from "@/contexts/language-context"
import { localizedPath } from "@/lib/i18n"
import { cn } from "@/lib/utils"
import { openSiteSearch, SiteSearch } from "@/components/site-search"
// Plan du site partagé avec la recherche globale (lib/site-links.ts) :
// ajouter une page là-bas la rend navigable et cherchable.
import {
  type NavLink,
  universiteLinks,
  bachelors,
  masters,
  academicsLinks,
  admissionsLinks,
  universiteServicesLinks,
  vieEtudianteLinks,
  rechercheLinks,
  servicesLinks,
  contactLinks,
} from "@/lib/site-links"

// Langues disponibles : fr (par défaut, langue des contenus), en (bilinguisme documenté),
// es/de/ar pour l'accessibilité internationale. Chaque langue s'affiche sous son propre nom.
const languages: { code: "fr" | "en" | "es" | "de" | "ar"; name: string; flag: string }[] = [
  { code: "fr", name: "Français", flag: "🇫🇷" },
  { code: "en", name: "English", flag: "🇬🇧" },
  { code: "es", name: "Español", flag: "🇪🇸" },
  { code: "de", name: "Deutsch", flag: "🇩🇪" },
  { code: "ar", name: "العربية", flag: "🇸🇦" },
]

export function SiteHeader() {
  const { language, setLanguage, t } = useLanguage()
  const [mobileOpen, setMobileOpen] = React.useState(false)
  const pathname = usePathname()
  const router = useRouter()

  // Préfixe les liens par la locale lorsque la page existe dans l'arbre traduit.
  const L = React.useCallback((href: string) => localizedPath(language, href), [language])

  // Changement de langue : met à jour le chrome ET navigue vers la version
  // traduite de la page courante lorsqu'elle existe.
  const switchLanguage = (lang: "fr" | "en" | "es" | "de" | "ar") => {
    setLanguage(lang)
    const basePath = pathname.replace(/^\/(en|es|de|ar)(\/|$)/, "/")
    const target = localizedPath(lang, basePath)
    if (target !== basePath) router.push(target)
    else if (basePath !== pathname && basePath === "/") router.push("/")
    setMobileOpen(false)
  }

  return (
    <header className="sticky top-0 z-50 w-full border-b bg-white/95 shadow-sm backdrop-blur">
      <div className="container flex h-16 items-center gap-2 px-3 sm:gap-4 sm:px-4">
        <Logo size="sm" className="shrink-0" />

        {/* Navigation desktop — menus déroulants en CSS pur (fonctionnent sans JS) */}
        <nav aria-label="Navigation principale" className="hidden flex-1 items-center xl:flex">
          <ul className="flex items-center gap-0.5">
            <NavItem label={t("nav.accueil")} href={L("/")} />
            <DropdownNavItem label={t("nav.universite")} wide>
              <div className="grid grid-cols-3 gap-x-4">
                <Column title={t("nav.colUniversite")} links={universiteLinks.slice(0, 5)} localize={L} />
                <Column title={t("nav.colCampus")} links={universiteLinks.slice(5)} localize={L} />
                <Column title={t("nav.colServicesEnLigne")} links={universiteServicesLinks} localize={L} />
              </div>
            </DropdownNavItem>
            <DropdownNavItem label={t("nav.formations")} wide>
              <div className="grid grid-cols-3 gap-x-4">
                <Column title={t("nav.colBachelors")} links={bachelors} localize={L} />
                <Column title={t("nav.colMasters")} links={masters} localize={L} />
                <Column title={t("nav.colAcademique")} links={academicsLinks} localize={L} />
              </div>
            </DropdownNavItem>
            <DropdownNavItem label={t("nav.admissions")} wide>
              <div className="grid grid-cols-2 gap-x-4">
                <Column title={t("nav.colCandidatures")} links={admissionsLinks.slice(0, 5)} localize={L} />
                <Column title={t("nav.colDossiers")} links={admissionsLinks.slice(5)} localize={L} />
              </div>
            </DropdownNavItem>
            <DropdownNavItem label={t("nav.vieEtudiante")} wide>
              <div className="grid grid-cols-2 gap-x-4">
                <Column title={t("nav.colSurLeCampus")} links={vieEtudianteLinks.slice(0, 5)} localize={L} />
                <div>
                  <ColumnTitle>{t("nav.colVieEtudiante")}</ColumnTitle>
                  {vieEtudianteLinks.slice(5).map((l) => <DropdownLink key={l.href + l.labelKey} href={L(l.href)}>{t(l.labelKey)}</DropdownLink>)}
                </div>
              </div>
            </DropdownNavItem>
            <DropdownNavItem label={t("nav.recherche")} wide>
              <div className="grid grid-cols-2 gap-x-4">
                <Column title={t("nav.colExplorer")} links={rechercheLinks.slice(0, 3)} localize={L} />
                <Column title={t("nav.colCollaborer")} links={rechercheLinks.slice(3)} localize={L} />
              </div>
            </DropdownNavItem>
            <DropdownNavItem label={t("nav.services")} wide>
              <div className="grid grid-cols-2 gap-x-4">
                <Column title={t("nav.colCarrieres")} links={servicesLinks.slice(0, 5)} localize={L} />
                <Column title={t("nav.colCommunaute")} links={servicesLinks.slice(5)} localize={L} />
              </div>
            </DropdownNavItem>
            <NavItem label={t("nav.contact")} href={L("/contact")} />
          </ul>
        </nav>

        {/* Menu mobile — <details> natif, fonctionne sans JS. Le panneau est
            ancré au header (positionné) pour occupe toute la largeur. */}
        <details className="xl:hidden" open={mobileOpen} onToggle={(e) => setMobileOpen((e.target as HTMLDetailsElement).open)}>
          <summary aria-label="Menu de navigation" className="flex h-10 w-10 cursor-pointer list-none items-center justify-center rounded-md hover:bg-slate-100 [&::-webkit-details-marker]:hidden">
            {mobileOpen ? <X className="size-6" /> : <Menu className="size-6" />}
            <span className="sr-only">{t("nav.menu")}</span>
          </summary>
          <div className="absolute left-0 right-0 top-16 max-h-[70vh] overflow-y-auto border-b bg-white p-4 shadow-lg">
            {/* À cette largeur, la loupe de l'en-tête n'a plus de libellé : on
                donne ici une entrée nommée, avant les groupes de navigation. */}
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false)
                openSiteSearch()
              }}
              className="mb-2 flex w-full items-center gap-3 rounded-md border border-slate-200 px-3 py-2.5 text-left text-sm font-medium text-slate-700 transition-colors hover:border-blue-300 hover:text-blue-700"
            >
              <Search aria-hidden className="size-4 shrink-0" />
              {t("nav.search")}
            </button>
            <MobileSection label={t("nav.accueil")} href={L("/")} onNavigate={() => setMobileOpen(false)} />
            <MobileGroup
              label={t("nav.universite")}
              links={[...universiteLinks, ...universiteServicesLinks]}
              localize={L}
              onNavigate={() => setMobileOpen(false)}
            />
            <MobileGroup
              label={t("nav.formations")}
              links={[...bachelors, ...masters, ...academicsLinks]}
              localize={L}
              onNavigate={() => setMobileOpen(false)}
            />
            <MobileGroup label={t("nav.admissions")} links={admissionsLinks} localize={L} onNavigate={() => setMobileOpen(false)} />
            <MobileGroup
              label={t("nav.vieEtudiante")}
              links={vieEtudianteLinks}
              localize={L}
              onNavigate={() => setMobileOpen(false)}
            />
            <MobileGroup label={t("nav.recherche")} links={rechercheLinks} localize={L} onNavigate={() => setMobileOpen(false)} />
            <MobileGroup label={t("nav.services")} links={servicesLinks} localize={L} onNavigate={() => setMobileOpen(false)} />
            <MobileSection label={t("nav.contact")} href={L("/contact")} onNavigate={() => setMobileOpen(false)} />
            <div className="grid grid-cols-2 gap-2 pt-3">
              {contactLinks.map((l) => (
                <Link
                  key={l.href + l.labelKey}
                  href={L(l.href)}
                  onClick={() => setMobileOpen(false)}
                  className="rounded-md bg-slate-50 px-3 py-2 text-xs text-slate-600 hover:bg-cyan-50 hover:text-blue-700"
                >
                  {t(l.labelKey)}
                </Link>
              ))}
            </div>
          </div>
        </details>

        {/* Actions à droite — sélecteur de langue en <details> natif */}
        <div className="ml-auto flex items-center gap-2">
          <SiteSearch />
          <details className="group relative">
            <summary className="flex h-9 cursor-pointer list-none items-center gap-1 rounded-md px-3 text-sm font-medium hover:bg-slate-100 [&::-webkit-details-marker]:hidden">
              {/* Pas de drapeau ici : Windows ne rend pas les indicateurs régionaux et
                  dessine « DE » à la place, ce qui affichait « DE DE » à côté du code.
                  Le drapeau reste dans les entrées du menu. */}
              {language.toUpperCase()}
              <ChevronDown className="size-4 transition-transform group-open:rotate-180" />
            </summary>
            <div className="absolute right-0 top-11 z-50 w-44 rounded-md border bg-white py-1 shadow-lg">
              {languages.map((lang) => (
                <button
                  key={lang.code}
                  onClick={() => switchLanguage(lang.code)}
                  className={cn(
                    "flex w-full items-center gap-2 px-3 py-2 text-left text-sm hover:bg-slate-100",
                    language === lang.code && "bg-cyan-50 font-semibold",
                  )}
                >
                  <span>{lang.flag}</span>
                  {lang.name}
                </button>
              ))}
            </div>
          </details>
          <Link
            href="/login"
            className="hidden h-9 items-center rounded-md px-3 text-sm font-medium hover:bg-slate-100 sm:flex"
          >
            {t("nav.login")}
          </Link>
          <Link
            href="/apply"
            className="flex h-9 items-center rounded-md bg-blue-700 px-2 text-sm font-semibold text-white transition-colors hover:bg-blue-800 sm:px-3"
          >
            {t("nav.apply")}
          </Link>
        </div>
      </div>
    </header>
  )
}

/** Lien simple de premier niveau. */
function NavItem({ label, href }: { label: string; href: string }) {
  return (
    <li>
      <Link
        href={href}
        className="rounded-md px-2.5 py-2 text-sm font-medium text-slate-800 transition-colors hover:bg-slate-100 hover:text-blue-700"
      >
        {label}
      </Link>
    </li>
  )
}

/**
 * Menu déroulant avec état : la visibilité et aria-expanded sont pilotés
 * par le même état React, donc un lecteur d'écran annonce « développé »
 * seulement quand le sous-menu est réellement affiché.
 *
 * Ouverture : survol de la ligne ou focus clavier sur le bouton.
 * Fermeture : sortie du survol, ou sortie du focus hors du menu
 * (le focus à l'intérieur du sous-menu remet ouvert à vrai).
 */
function DropdownNavItem({
  label,
  children,
  wide = false,
}: {
  label: string
  children: React.ReactNode
  wide?: boolean
}) {
  const rowRef = React.useRef<HTMLLIElement>(null)
  const [open, setOpen] = React.useState(false)

  React.useEffect(() => {
    const row = rowRef.current
    if (!row) return

    const setOpenIfHovered = (value: boolean) => {
      // Ne pas fermer si la souris est toujours dans la ligne.
      if (row.matches(":hover")) return
      setOpen(value)
    }

    const onMouseEnter = () => setOpen(true)
    const onMouseLeave = () => setOpen(false)
    const onFocusIn = () => setOpen(true)
    const onFocusOut = (e: FocusEvent) => {
      if (row.contains(e.relatedTarget as Node)) return
      setOpen(false)
    }

    row.addEventListener("mouseenter", onMouseEnter)
    row.addEventListener("mouseleave", onMouseLeave)
    row.addEventListener("focusin", onFocusIn)
    row.addEventListener("focusout", onFocusOut)
    return () => {
      row.removeEventListener("mouseenter", onMouseEnter)
      row.removeEventListener("mouseleave", onMouseLeave)
      row.removeEventListener("focusin", onFocusIn)
      row.removeEventListener("focusout", onFocusOut)
    }
  }, [])

  return (
    <li className="relative" ref={rowRef}>
      <button
        type="button"
        className="flex items-center gap-1 whitespace-nowrap rounded-md px-2.5 py-2 text-sm font-medium text-slate-800 transition-colors hover:bg-slate-100 hover:text-blue-700 focus-visible:outline-2 focus-visible:outline-blue-700"
        aria-expanded={open}
        onFocus={() => setOpen(true)}
      >
        {label}
        <ChevronDown
          className="size-4 transition-transform"
          style={{ transform: open ? "rotate(180deg)" : undefined }}
          aria-hidden="true"
        />
      </button>
      {/* Panneau de navigation : de simples liens dans le <nav>, pas un widget
          ARIA menu. Le role="menu" promettait des role="menuitem" et échouait
          aria-required-children ; le bouton porte aria-expanded et le panneau
          reste un conteneur de liens. */}
      <div
        className={cn(
          "fixed left-1/2 top-12 z-50 -translate-x-1/2 pt-4 transition-all",
          open ? "opacity-100 visible" : "opacity-0 invisible pointer-events-none",
          "max-w-[calc(100vw-2rem)]",
        )}
        onMouseEnter={() => setOpen(true)}
        onMouseLeave={() => setOpen(false)}
      >
        <div
          className={cn(
            "max-h-[75vh] overflow-y-auto rounded-lg border border-slate-200 bg-white p-3 shadow-xl",
            wide ? "w-[640px] max-w-full" : "w-72 max-w-full",
            open ? "block" : "hidden",
          )}
        >
          {children}
        </div>
      </div>
    </li>
  )
}

function ColumnTitle({ children }: { children: React.ReactNode }) {
  return (
    <p className="mb-1 mt-2 px-3 text-xs font-bold uppercase tracking-wider text-cyan-700 first:mt-0">{children}</p>
  )
}

function Column({ title, links, localize }: { title: string; links: NavLink[]; localize: (href: string) => string }) {
  const { t } = useLanguage()
  return (
    <div>
      <ColumnTitle>{title}</ColumnTitle>
      {links.map((l) => (
        <DropdownLink key={l.href + l.labelKey} href={localize(l.href)}>{t(l.labelKey)}</DropdownLink>
      ))}
    </div>
  )
}

function DropdownLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className="block rounded-md px-3 py-1.5 text-sm text-slate-700 transition-colors hover:bg-cyan-50 hover:text-blue-700"
    >
      {children}
    </Link>
  )
}

/** Section mobile : lien simple. */
function MobileSection({ label, href, onNavigate }: { label: string; href: string; onNavigate: () => void }) {
  return (
    <Link
      href={href}
      onClick={onNavigate}
      className="block border-b border-slate-100 py-3 font-semibold text-slate-900"
    >
      {label}
    </Link>
  )
}

/** Groupe mobile : <details> imbriqué pour la liste de liens. */
function MobileGroup({
  label,
  links,
  localize,
  onNavigate,
}: {
  label: string
  links: NavLink[]
  localize: (href: string) => string
  onNavigate: () => void
}) {
  const { t } = useLanguage()
  return (
    <details className="border-b border-slate-100">
      <summary className="flex cursor-pointer list-none items-center justify-between py-3 font-semibold text-slate-900 [&::-webkit-details-marker]:hidden">
        {label}
        <ChevronDown className="size-4" />
      </summary>
      <div className="pb-2 pl-3">
        {links.map((l) => (
          <Link
            key={l.href + l.labelKey}
            href={localize(l.href)}
            onClick={onNavigate}
            className="block py-1.5 text-sm text-slate-600 hover:text-blue-700"
          >
            {t(l.labelKey)}
          </Link>
        ))}
      </div>
    </details>
  )
}
