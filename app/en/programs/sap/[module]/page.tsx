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
  SAP_MODULES_EN,
  SAP_OFFER_LABEL_EN,
  getSapModule,
} from "@/lib/sap-pack"

export const dynamicParams = false

export function generateStaticParams() {
  return SAP_MODULES_EN.map((module) => ({ module: module.code }))
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ module: string }>
}): Promise<Metadata> {
  const { module: code } = await params
  const module = getSapModule(code, "en")
  if (!module) return {}
  return buildMetadata({
    title: `${module.title} | SAP Pack | ABS`,
    description: module.presentation,
    path: `/programs/sap/${module.code}`,
    locale: "en",
  })
}

export default async function SapModulePageEn({
  params,
}: {
  params: Promise<{ module: string }>
}) {
  const { module: code } = await params
  const module = getSapModule(code, "en")
  if (!module) notFound()

  const others = SAP_MODULES_EN.filter((item) => item.code !== module.code)
  const codeLabel = module.code.toUpperCase()

  return (
    <div className="flex flex-col min-h-screen">
      {/* Hero */}
      <section className="relative bg-gradient-to-r from-blue-950 via-blue-900 to-blue-800 py-16 text-white md:py-20">
        <div className="container mx-auto px-4">
          <div className="mb-3 flex flex-wrap items-center gap-2 text-sm text-cyan-300">
            <Link href="/en/programs/sap" className="hover:underline underline-offset-4">
              SAP Pack
            </Link>
            <ChevronRight className="size-4" />
            <span>Module {codeLabel}</span>
          </div>
          <div className="mb-4 flex flex-wrap items-center gap-2">
            <Badge className="border border-cyan-400/40 bg-cyan-400/20 text-cyan-300 hover:bg-cyan-400/20">
              <Sparkles className="mr-1 size-3.5" /> New
            </Badge>
            <Badge variant="outline" className="border-cyan-400/40 text-cyan-200">
              {SAP_OFFER_LABEL_EN}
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

      {/* Module facts — chips under the hero, as on the Master's programme sheets */}
      <section className="container relative z-10 mx-auto -mt-6 px-4">
        <div className="flex flex-wrap gap-3">
          {[
            { icon: Layers, label: "Pack", value: `SAP Pack — ${SAP_OFFER_LABEL_EN}` },
            {
              icon: ListChecks,
              label: "Structure",
              value: `${module.gdddm.length} GDDDM sections and bibliography`,
            },
            { icon: ExternalLink, label: "Enrolment", value: "On the ABS e-campus" },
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
        {/* 1. Presentation, 2. Prerequisites and "At a glance" card */}
        <div className="mb-10 grid gap-10 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <h2 className="mb-4 flex items-center gap-2 text-2xl font-bold text-primary">
              <BookOpen className="size-5" /> 1. Presentation
            </h2>
            <p className="mb-8 leading-relaxed text-muted-foreground">{module.presentation}</p>
            <h2 className="mb-4 flex items-center gap-2 text-2xl font-bold text-primary">
              <GraduationCap className="size-5" /> 2. Prerequisites
            </h2>
            <p className="leading-relaxed text-muted-foreground">{module.prerequis}</p>
          </div>
          <Card className="border-blue-100 bg-blue-50">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg text-blue-900">
                <BookOpen className="size-5" /> At a glance
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm text-blue-900/80">
              <p>
                <span className="font-semibold">Module code:</span> {codeLabel}
              </p>
              <p>
                <span className="font-semibold">Offer:</span> {SAP_OFFER_LABEL_EN}
              </p>
              <p>
                <span className="font-semibold">Framework:</span> GDDDM — Granular Deep Dive in
                Modules
              </p>
              <p>
                <span className="font-semibold">Content:</span> {module.gdddm.length} numbered
                sections, {module.biblio.length} references
              </p>
              <Link href="/en/programs/sap" className="text-blue-700 underline underline-offset-4">
                SAP pack page
              </Link>
            </CardContent>
          </Card>
        </div>

        {/* 3. Objectives */}
        <Card className="mb-10">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-xl text-primary">
              <Target className="size-5" /> 3. Objectives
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

        {/* 5. Bibliography */}
        <Card className="mb-10">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-xl text-primary">
              <ExternalLink className="size-5" /> 5. Bibliography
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
              These links are documentary and point to the official SAP sources.
            </p>
          </CardContent>
        </Card>

        {/* Enrolment */}
        <Card className="mb-10 bg-secondary">
          <CardContent className="flex flex-col gap-5 py-8">
            <div>
              <h2 className="mb-2 text-2xl font-bold text-primary">
                Enrol in the SAP {codeLabel} module
              </h2>
              <p className="max-w-xl text-muted-foreground">
                This module is part of the SAP pack published on the ABS e-campus. Go to the
                platform to access it and enrol.
              </p>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row">
              <Button asChild>
                <a href={ECAMPUS_PACK_URL} target="_blank" rel="noopener noreferrer">
                  Enrol on e-campus <ExternalLink className="ml-2 size-4" />
                </a>
              </Button>
              <Button asChild variant="outline">
                <Link href="/en/programs/sap">
                  <ArrowLeft className="mr-2 size-4" /> Back to the SAP pack
                </Link>
              </Button>
              <Button asChild variant="secondary">
                <Link href="/en/academics/programs">All programmes</Link>
              </Button>
            </div>
            <p className="text-sm text-muted-foreground">
              <Link href={`/programs/sap/${module.code}`} className="underline underline-offset-4">
                Version française de cette page
              </Link>
            </p>
          </CardContent>
        </Card>

        {/* Other modules */}
        <section>
          <h2 className="mb-4 text-2xl font-bold text-primary">The other modules of the pack</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            {others.map((item) => (
              <Link
                key={item.code}
                href={`/en/programs/sap/${item.code}`}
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
