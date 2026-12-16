import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { buildMetadata } from "@/lib/seo"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  ExternalLink,
  GraduationCap,
  Info,
  Layers,
  ListChecks,
  Sparkles,
  Target,
} from "lucide-react"
import {
  ECAMPUS_PACK_URL,
  SAP_MODULES,
  SAP_OFFER_LABEL,
  getSapModule,
} from "@/lib/sap-pack"

export const dynamicParams = false

export function generateStaticParams() {
  return SAP_MODULES.map((module) => ({ module: module.code }))
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ module: string }>
}): Promise<Metadata> {
  const { module: code } = await params
  const module = getSapModule(code)
  if (!module) return {}
  return buildMetadata({
    title: `${module.title} | Pack SAP | ABS`,
    description: module.presentation,
    path: `/programs/sap/${module.code}`,
  })
}

export default async function SapModulePage({
  params,
}: {
  params: Promise<{ module: string }>
}) {
  const { module: code } = await params
  const module = getSapModule(code)
  if (!module) notFound()

  const others = SAP_MODULES.filter((item) => item.code !== module.code)
  const codeLabel = module.code.toUpperCase()

  return (
    <div className="flex flex-col min-h-screen">
      {/* Héros */}
      <section className="relative bg-gradient-to-r from-blue-950 via-blue-900 to-blue-800 py-16 text-white md:py-20">
        <div className="container mx-auto px-4">
          <div className="mb-3 flex flex-wrap items-center gap-2 text-sm text-cyan-300">
            <Link href="/programs/sap" className="hover:underline underline-offset-4">
              Pack SAP
            </Link>
            <ChevronRight className="size-4" />
            <span>Module {codeLabel}</span>
          </div>
          <div className="mb-4 flex flex-wrap items-center gap-2">
            <Badge className="border border-cyan-400/40 bg-cyan-400/20 text-cyan-300 hover:bg-cyan-400/20">
              <Sparkles className="mr-1 size-3.5" /> Nouveau
            </Badge>
            <Badge variant="outline" className="border-cyan-400/40 text-cyan-200">
              {SAP_OFFER_LABEL} · Training Consultant Course
            </Badge>
            <Badge variant="outline" className="border-cyan-400/60 text-cyan-200">
              <Layers className="mr-1 size-3.5" /> Module {codeLabel}
            </Badge>
          </div>
          <h1 className="max-w-4xl text-3xl font-bold leading-tight md:text-5xl">
            {module.title}
          </h1>
        </div>
      </section>

      {/* Repères du module — pastilles sous le héros, comme les fiches Masters */}
      <section className="container relative z-10 mx-auto -mt-6 px-4">
        <div className="flex flex-wrap gap-3">
          {[
            { icon: Layers, label: "Pack", value: `Pack SAP — ${SAP_OFFER_LABEL}` },
            {
              icon: ListChecks,
              label: "Structure",
              value: `${module.gdddm.length} sections GDDDM et bibliographie`,
            },
            { icon: ExternalLink, label: "Inscription", value: "Sur l'e-campus de l'ABS" },
          ].map((chip) => (
            <div
              key={chip.label}
              className="flex items-center gap-3 rounded-lg border bg-white px-4 py-3 shadow-sm"
            >
              <chip.icon className="size-5 shrink-0 text-blue-700" />
              <div>
                <p className="text-xs uppercase tracking-wide text-muted-foreground">{chip.label}</p>
                <p className="text-sm font-semibold text-blue-900">{chip.value}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="container mx-auto px-4 py-12">
        {/* 1. Présentation, 2. Prérequis et carte « En un coup d'œil » */}
        <div className="mb-10 grid gap-10 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <h2 className="mb-4 flex items-center gap-2 text-2xl font-bold text-primary">
              <BookOpen className="size-5" /> 1. Présentation
            </h2>
            <p className="mb-8 leading-relaxed text-muted-foreground">{module.presentation}</p>
            <h2 className="mb-4 flex items-center gap-2 text-2xl font-bold text-primary">
              <GraduationCap className="size-5" /> 2. Prérequis
            </h2>
            <p className="leading-relaxed text-muted-foreground">{module.prerequis}</p>
          </div>
          <Card className="border-blue-100 bg-blue-50">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg text-blue-900">
                <BookOpen className="size-5" /> En un coup d&apos;œil
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm text-blue-900/80">
              <p>
                <span className="font-semibold">Code du module :</span> {codeLabel}
              </p>
              <p>
                <span className="font-semibold">Offre :</span> {SAP_OFFER_LABEL} — Training
                Consultant Course
              </p>
              <p>
                <span className="font-semibold">Trame :</span> GDDDM — Granular Deep Dive in Modules
              </p>
              <p>
                <span className="font-semibold">Contenu :</span> {module.gdddm.length} sections
                numérotées, {module.biblio.length} références
              </p>
              <Link href="/programs/sap" className="text-blue-700 underline underline-offset-4">
                Page du pack SAP
              </Link>
            </CardContent>
          </Card>
        </div>

        {/* 3. Objectifs */}
        <Card className="mb-10">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-xl text-primary">
              <Target className="size-5" /> 3. Objectifs
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="grid gap-3 md:grid-cols-2">
              {module.objectives.map((objective) => (
                <li key={objective} className="flex items-start gap-2 text-sm text-muted-foreground">
                  <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-cyan-600" />
                  <span>{objective.charAt(0).toUpperCase() + objective.slice(1)}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>

        {/* 4. GDDDM */}
        <section className="mb-10">
          <h2 className="mb-4 flex items-center gap-2 text-2xl font-bold text-primary">
            <ListChecks className="size-6 shrink-0" /> 4. GDDDM — Granular Deep Dive in Modules
          </h2>
          <div className="mb-6 flex items-start gap-2 rounded-lg border border-cyan-200 bg-cyan-50 p-4 text-sm text-blue-900">
            <Info className="mt-0.5 size-4 shrink-0" />
            <p>{module.note}</p>
          </div>
          <div className="space-y-6">
            {module.gdddm.map((section) => (
              <Card key={section.title}>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-lg text-primary">
                    <ListChecks className="size-5 shrink-0" /> {section.title}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-2 text-sm leading-7 text-muted-foreground">
                    {section.lines.map((line) => (
                      <li key={line} className="flex items-start gap-2">
                        <span className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-cyan-500" />
                        <span>{line}</span>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>

        {/* 5. Bibliographie */}
        <Card className="mb-10">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-xl text-primary">
              <ExternalLink className="size-5" /> 5. Bibliographie
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-3 text-sm text-muted-foreground">
              {module.biblio.map(([source, title, url]) => (
                <li key={url + title} className="flex items-start gap-2">
                  <ExternalLink className="mt-0.5 size-4 shrink-0 text-cyan-600" />
                  <span className="min-w-0 flex-1">
                    <a
                      href={url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-medium text-blue-700 underline underline-offset-4"
                    >
                      {title}
                    </a>
                    <span className="block text-muted-foreground [overflow-wrap:anywhere]">
                      {source} — {url}
                    </span>
                  </span>
                </li>
              ))}
            </ul>
            <p className="mt-4 text-xs italic text-muted-foreground">
              Ces liens sont documentaires et renvoient vers les sources officielles SAP.
            </p>
          </CardContent>
        </Card>

        {/* Inscription */}
        <Card className="mb-10 bg-secondary">
          <CardContent className="flex flex-col gap-5 py-8">
            <div>
              <h2 className="mb-2 text-2xl font-bold text-primary">
                S&apos;inscrire au module SAP {codeLabel}
              </h2>
              <p className="max-w-xl text-muted-foreground">
                Ce module fait partie du pack SAP publié sur l&apos;e-campus de l&apos;ABS. Rendez-vous
                sur la plateforme pour y accéder et vous inscrire.
              </p>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row">
              <Button asChild>
                <a href={ECAMPUS_PACK_URL} target="_blank" rel="noopener noreferrer">
                  S&apos;inscrire sur l&apos;e-campus <ExternalLink className="ml-2 size-4" />
                </a>
              </Button>
              <Button asChild variant="outline">
                <Link href="/programs/sap">
                  <ArrowLeft className="mr-2 size-4" /> Retour au pack SAP
                </Link>
              </Button>
              <Button asChild variant="secondary">
                <Link href="/academics/programs">Toutes les formations</Link>
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Autres modules */}
        <section>
          <h2 className="mb-4 text-2xl font-bold text-primary">Les autres modules du pack</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            {others.map((item) => (
              <Link
                key={item.code}
                href={`/programs/sap/${item.code}`}
                className="group flex items-center gap-3 rounded-lg border border-slate-200 bg-white p-4 shadow-sm transition-all hover:border-cyan-300 hover:shadow-md"
              >
                <span className="inline-flex h-9 min-w-11 shrink-0 items-center justify-center rounded-lg bg-blue-900 px-2 text-xs font-bold uppercase text-white">
                  {item.code}
                </span>
                <span className="flex-1 text-sm font-medium leading-snug text-blue-900">
                  {item.title}
                </span>
                <ArrowRight className="size-4 shrink-0 text-blue-700 transition-transform group-hover:translate-x-0.5" />
              </Link>
            ))}
          </div>
        </section>
      </section>
    </div>
  )
}
