"use client"

import Link, { useLinkStatus } from "next/link"
import { usePathname } from "next/navigation"
import { useEffect, useMemo, useState } from "react"
import type React from "react"
import { cn } from "@/lib/utils"
import {
  LayoutDashboard,
  Users,
  GraduationCap,
  BookOpen,
  ClipboardList,
  ClipboardCheck,
  FileText,
  Calendar,
  CalendarDays,
  CheckSquare,
  DollarSign,
  Receipt,
  CreditCard,
  Library,
  Mail,
  Megaphone,
  Newspaper,
  Image as ImageIcon,
  Package,
  Wrench,
  BarChart3,
  Settings,
  SlidersHorizontal,
  Building,
  UserCheck,
  Bus,
  UserCog,
  Home,
  Bell,
  Shield,
  FlaskConical,
  ListChecks,
  ChevronRight,
  ArrowLeft,
  Loader2,
  ExternalLink,
} from "lucide-react"

type Icon = React.ComponentType<{ className?: string }>

// The back-office is organised around the school's own workflow, not around the
// route tree: pilotage -> admissions -> scolarité -> pédagogie -> finances ->
// campus -> communication -> système. Each section keeps its subsections one
// level down, so every page that exists is reachable in at most two clicks;
// several routes (assets sub-pages, roles, curriculum, media, announcements...)
// had no entry at all before and could only be found by guessing a URL.
type NavLeaf = {
  href: string
  label: string
  icon: Icon
  external?: boolean
}

type NavGroup = {
  label: string
  icon: Icon
  items: NavLeaf[]
}

type NavEntry = NavLeaf | NavGroup

type NavSection = {
  label: string
  hint?: string
  entries: NavEntry[]
}

const isGroup = (entry: NavEntry): entry is NavGroup => "items" in entry

const navSections: NavSection[] = [
  {
    label: "Pilotage",
    hint: "Vue d'ensemble de l'école",
    entries: [
      {
        href: "/admin",
        label: "Tableau de bord",
        icon: LayoutDashboard,
      },
      {
        label: "Analyses",
        icon: BarChart3,
        items: [
          {
            href: "/admin/dashboard/comprehensive",
            label: "Tableau de bord consolidé",
            icon: BarChart3,
          },
          {
            href: "/admin/analytics",
            label: "Analyses",
            icon: BarChart3,
          },
          {
            href: "/admin/reports",
            label: "Rapports",
            icon: FileText,
          },
          {
            href: "/admin/dashboard",
            label: "Aperçu (maquette)",
            icon: LayoutDashboard,
          },
        ],
      },
    ],
  },
  {
    label: "Admissions",
    hint: "Du dossier déposé à l'inscription",
    entries: [
      {
        href: "/admin/admissions",
        label: "Candidatures & messages",
        icon: UserCheck,
      },
    ],
  },
  {
    label: "Scolarité & personnes",
    hint: "Étudiants, familles, personnel, comptes",
    entries: [
      {
        label: "Étudiants",
        icon: Users,
        items: [
          {
            href: "/admin/students/manage",
            label: "Inscriptions & dossiers",
            icon: Users,
          },
          {
            href: "/admin/students",
            label: "Répertoire",
            icon: ListChecks,
          },
        ],
      },
      {
        href: "/admin/parents",
        label: "Parents & tuteurs",
        icon: UserCog,
      },
      {
        label: "Personnel",
        icon: GraduationCap,
        items: [
          {
            href: "/admin/teachers/manage",
            label: "Enseignants",
            icon: GraduationCap,
          },
          {
            href: "/admin/faculty",
            label: "Corps professoral",
            icon: BookOpen,
          },
          {
            href: "/admin/staff",
            label: "Personnel administratif",
            icon: UserCog,
          },
        ],
      },
      {
        label: "Comptes & droits",
        icon: Shield,
        items: [
          {
            href: "/admin/users",
            label: "Comptes utilisateurs",
            icon: Users,
          },
          {
            href: "/admin/users/roles-permissions",
            label: "Rôles & permissions",
            icon: Shield,
          },
        ],
      },
    ],
  },
  {
    label: "Pédagogie",
    hint: "Programmes, cours, calendrier, évaluation",
    entries: [
      {
        href: "/admin/programs",
        label: "Programmes",
        icon: BookOpen,
      },
      {
        href: "/admin/curriculum",
        label: "Maquette pédagogique",
        icon: ClipboardList,
      },
      {
        href: "/admin/courses",
        label: "Cours",
        icon: BookOpen,
      },
      {
        href: "/admin/classes/manage",
        label: "Classes & promotions",
        icon: Building,
      },
      {
        href: "/admin/schedule",
        label: "Emploi du temps",
        icon: Calendar,
      },
      {
        href: "/admin/attendance",
        label: "Présences",
        icon: CheckSquare,
      },
      {
        href: "/admin/grades/manage",
        label: "Notes",
        icon: ClipboardCheck,
      },
      {
        href: "/admin/exams/manage",
        label: "Examens",
        icon: FileText,
      },
    ],
  },
  {
    label: "Finances",
    hint: "Recettes, frais et patrimoine",
    entries: [
      {
        href: "/admin/finance",
        label: "Synthèse financière",
        icon: DollarSign,
      },
      {
        href: "/admin/finance/fees",
        label: "Frais de scolarité",
        icon: Receipt,
      },
      {
        href: "/admin/finance/payments",
        label: "Paiements",
        icon: CreditCard,
      },
      {
        label: "Patrimoine & immobilisations",
        icon: Package,
        items: [
          {
            href: "/admin/assets",
            label: "Inventaire",
            icon: Package,
          },
          {
            href: "/admin/assets/new",
            label: "Ajouter un bien",
            icon: Package,
          },
          {
            href: "/admin/assets/maintenance",
            label: "Maintenance",
            icon: Wrench,
          },
          {
            href: "/admin/assets/depreciation",
            label: "Amortissements",
            icon: BarChart3,
          },
          {
            href: "/admin/assets/bulk-operations",
            label: "Opérations groupées",
            icon: ListChecks,
          },
          {
            href: "/admin/assets/reports",
            label: "Rapports patrimoine",
            icon: FileText,
          },
        ],
      },
    ],
  },
  {
    label: "Campus & vie étudiante",
    hint: "Services aux étudiants",
    entries: [
      {
        label: "Bibliothèque",
        icon: Library,
        items: [
          {
            href: "/admin/library",
            label: "Catalogue",
            icon: Library,
          },
          {
            href: "/admin/library/manage",
            label: "Gestion des ouvrages",
            icon: ClipboardList,
          },
        ],
      },
      {
        href: "/admin/facilities",
        label: "Infrastructures",
        icon: Building,
      },
      {
        href: "/admin/hostel",
        label: "Hébergement",
        icon: Home,
      },
      {
        href: "/admin/transport",
        label: "Transport",
        icon: Bus,
      },
      {
        href: "/admin/research",
        label: "Recherche",
        icon: FlaskConical,
      },
    ],
  },
  {
    label: "Communication",
    hint: "Site, messages et campagnes",
    entries: [
      {
        href: "/admin/notifications",
        label: "Notifications",
        icon: Bell,
      },
      {
        href: "/admin/messages",
        label: "Messagerie interne",
        icon: Mail,
      },
      {
        href: "/admin/announcements",
        label: "Annonces",
        icon: Megaphone,
      },
      {
        href: "/admin/news",
        label: "Actualités",
        icon: Newspaper,
      },
      {
        href: "/admin/events",
        label: "Événements",
        icon: CalendarDays,
      },
      {
        href: "/admin/media",
        label: "Médiathèque",
        icon: ImageIcon,
      },
    ],
  },
  {
    label: "Système",
    hint: "Paramètres de la plateforme",
    entries: [
      {
        href: "/admin/system-settings",
        label: "Paramètres généraux",
        icon: Settings,
      },
      {
        href: "/admin/settings",
        label: "Configuration rapide",
        icon: SlidersHorizontal,
      },
    ],
  },
]

const allLeaves: NavLeaf[] = navSections.flatMap((section) =>
  section.entries.flatMap((entry) => (isGroup(entry) ? entry.items : [entry]))
)

// The admin pages ship their body in the first flush, so there is no route
// skeleton left to show while a navigation is in flight - the previous page
// stays on screen. This is the feedback instead: the clicked item's icon turns
// into a spinner until the next page renders. `useLinkStatus` only reports the
// navigation its own link started, so the spinner appears on the item that was
// clicked and nowhere else. No Suspense boundary is involved, so nothing here
// can hide a page body. `/admin/admissions` uses it too: its queries are
// server-side and it renders like `/admin`, so the pending state has to come
// from the shell, not from the page.
const MIN_SPILL_TIME = 200

function NavItemContent({
  icon: Icon,
  label,
}: {
  icon: Icon
  label: string
}) {
  const { pending } = useLinkStatus()
  const [showSpinner, setShowSpinner] = useState(false)

  useEffect(() => {
    if (pending) {
      setShowSpinner(true)
    }
  }, [pending])

  useEffect(() => {
    if (!pending && showSpinner) {
      const timeout = setTimeout(() => setShowSpinner(false), MIN_SPILL_TIME)
      return () => clearTimeout(timeout)
    }
    if (!pending) setShowSpinner(false)
  }, [pending, showSpinner])

  // Visually-hidden status for screen readers: announced when the clicked
  // sidebar link starts navigating. Mirrors the Loader2 spinner sighted
  // users see on the same item.
  const status = pending ? (
    <span className="sr-only">Navigation en cours…</span>
  ) : null

  return (
    <>
      {showSpinner ? (
        <Loader2 aria-hidden className="h-4 w-4 flex-shrink-0 animate-spin" />
      ) : (
        <Icon className="h-4 w-4 flex-shrink-0" />
      )}
      <span className="min-w-0 flex-1 truncate">{label}</span>
      {status}
      <span
        aria-hidden
        className={cn(
          "ml-auto h-1.5 w-1.5 rounded-full bg-current transition-opacity",
          showSpinner ? "opacity-70" : "opacity-0"
        )}
      />
    </>
  )
}

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({})

  // Longest match wins, so `/admin/students/manage` highlights the dossier page
  // and not the plain roster, and `/admin/dashboard/comprehensive` is not read
  // as the dashboard itself.
  const activeHref = useMemo(() => {
    const current = pathname
    let best = ""
    for (const leaf of allLeaves) {
      if (leaf.external) continue
      const matches = current === leaf.href || current.startsWith(leaf.href + "/")
      if (matches && leaf.href.length > best.length) best = leaf.href
    }
    return best
  }, [pathname])

  const activeGroup = useMemo(() => {
    for (const section of navSections) {
      for (const entry of section.entries) {
        if (!isGroup(entry)) continue
        if (entry.items.some((item) => item.href === activeHref)) return entry.label
      }
    }
    return null
  }, [activeHref])

  // Opening the subsection that holds the current page: a deep link should not
  // land on a collapsed menu that hides where you are.
  useEffect(() => {
    if (!activeGroup) return
    setOpenGroups((prev) => (prev[activeGroup] ? prev : { ...prev, [activeGroup]: true }))
  }, [activeGroup])

  const toggleGroup = (label: string) =>
    setOpenGroups((prev) => ({ ...prev, [label]: !prev[label] }))

  return (
    <div className="flex h-screen bg-muted/30">
      <aside className="flex w-72 flex-shrink-0 flex-col border-r border-border bg-card">
        <div className="border-b border-border p-4">
          <Link href="/admin" className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary">
              <span className="text-sm font-bold text-primary-foreground">A</span>
            </div>
            <div>
              <p className="text-sm font-semibold text-foreground">African Business School (ABS)</p>
              <p className="text-xs text-muted-foreground">Espace administration</p>
            </div>
          </Link>
        </div>

        <nav aria-label="Navigation du back-office" className="flex-1 overflow-y-auto p-2">
          <div className="space-y-4">
            {navSections.map((section) => (
              <div key={section.label}>
                <p
                  className="px-3 py-1 text-xs font-semibold uppercase tracking-wider text-muted-foreground"
                  title={section.hint}
                >
                  {section.label}
                </p>
                <div className="space-y-0.5">
                  {section.entries.map((entry) => {
                    if (!isGroup(entry)) {
                      const active = entry.href === activeHref
                      return (
                        <SidebarLink
                          key={entry.href}
                          leaf={entry}
                          active={active}
                          className="text-sm"
                        />
                      )
                    }

                    const open = Boolean(openGroups[entry.label])
                    const holdsActive = entry.label === activeGroup
                    return (
                      <div key={entry.label}>
                        <button
                          type="button"
                          onClick={() => toggleGroup(entry.label)}
                          aria-expanded={open}
                          className={cn(
                            "flex w-full items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors",
                            holdsActive
                              ? "text-foreground"
                              : "text-muted-foreground hover:bg-accent hover:text-foreground"
                          )}
                        >
                          <entry.icon
                            className={cn(
                              "h-4 w-4 flex-shrink-0",
                              holdsActive ? "text-primary" : undefined
                            )}
                          />
                          <span className="min-w-0 flex-1 truncate text-left">{entry.label}</span>
                          <ChevronRight
                            aria-hidden
                            className={cn(
                              "h-3.5 w-3.5 flex-shrink-0 transition-transform",
                              open && "rotate-90"
                            )}
                          />
                        </button>
                        {open && (
                          <div className="mt-0.5 ml-4 space-y-0.5 border-l border-border pl-2">
                            {entry.items.map((item) => (
                              <SidebarLink
                                key={item.href}
                                leaf={item}
                                active={item.href === activeHref}
                                className="text-[13px]"
                              />
                            ))}
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>
              </div>
            ))}
          </div>
        </nav>

        <div className="space-y-1 border-t border-border p-3">
          <p className="px-3 py-1 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Accès directs
          </p>
          <a
            href="https://mail.abs-univ.com/"
            target="_blank"
            rel="noreferrer"
            title="Webmail Stalwart — consultez et envoyez les courriels de l'école"
            className="flex items-center gap-3 rounded-md px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
          >
            <Mail className="h-4 w-4 flex-shrink-0" />
            <span className="min-w-0 flex-1 truncate">Boîte mail</span>
            <span className="font-mono text-[10px] text-muted-foreground/80">mail.abs-univ.com</span>
          </a>
          <a
            href="https://mail.abs-univ.com/aide"
            target="_blank"
            rel="noreferrer"
            title="Guide utilisateur de la messagerie : webmail, réglages du client mail, contacts"
            className="flex items-center gap-3 rounded-md px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
          >
            <FileText className="h-4 w-4 flex-shrink-0" />
            <span className="min-w-0 flex-1 truncate">Guide de la messagerie</span>
            <ExternalLink aria-hidden className="h-3 w-3 flex-shrink-0" />
          </a>
          <Link
            href="/login"
            title="Page de connexion commune : administrateur, personnel, enseignant, étudiant, parent"
            className="flex items-center gap-3 rounded-md px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
          >
            <UserCog className="h-4 w-4 flex-shrink-0" />
            <span className="min-w-0 flex-1 truncate">Page de connexion</span>
            <span className="font-mono text-[10px] text-muted-foreground/80">/login</span>
          </Link>
          <Link
            href="/"
            className="flex items-center gap-3 rounded-md px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4 flex-shrink-0" />
            Retour au site public
          </Link>
        </div>
      </aside>
      <main className="flex-1 overflow-y-auto p-6">{children}</main>
    </div>
  )
}

function SidebarLink({
  leaf,
  active,
  className,
}: {
  leaf: NavLeaf
  active: boolean
  className?: string
}) {
  const shared = cn(
    "flex items-center gap-3 rounded-md px-3 py-2 font-medium transition-colors",
    className,
    active
      ? "bg-primary text-primary-foreground"
      : "text-muted-foreground hover:bg-accent hover:text-foreground"
  )

  if (leaf.external) {
    return (
      <a
        href={leaf.href}
        target="_blank"
        rel="noreferrer"
        aria-current={active ? "page" : undefined}
        className={shared}
      >
        <leaf.icon className="h-4 w-4 flex-shrink-0" />
        <span className="min-w-0 flex-1 truncate">{leaf.label}</span>
        <ExternalLink aria-hidden className="h-3 w-3 flex-shrink-0" />
      </a>
    )
  }

  return (
    <Link
      href={leaf.href}
      aria-current={active ? "page" : undefined}
      className={shared}
    >
      <NavItemContent icon={leaf.icon} label={leaf.label} />
    </Link>
  )
}
