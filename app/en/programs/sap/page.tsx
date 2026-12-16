import type { Metadata } from "next"
import { buildMetadata } from "@/lib/seo"
import Link from "next/link"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  ArrowRight,
  BookOpen,
  Building2,
  CheckCircle2,
  ExternalLink,
  GraduationCap,
  Layers,
  Sparkles,
  Users,
} from "lucide-react"
import {
  ECAMPUS_PACK_URL,
  SAP_MODULES_EN,
  SAP_OFFER_LABEL_EN,
} from "@/lib/sap-pack"

export const metadata: Metadata = buildMetadata({
  title: "SAP Pack — Training Consultant (MM, SD, FI, CO, IBP) | ABS",
  description:
    "The ABS SAP training pack in GDDDM format: five modules (MM, SD, FI, CO, IBP), each with its own full page, on SAP S/4HANA and SAP IBP. Enrol on e-campus.",
  path: "/programs/sap",
  locale: "en",
})

/** What the pack covers, staying within the text of the five modules. */
const structure = [
  {
    title: "Granular Deep Dive in Modules",
    text: "Each module follows the GDDDM layout: presentation, prerequisites, objectives, then nine numbered sections — scope, structures, master data, processes, integration, key transactions and tables, best practices, roles and skills.",
  },
  {
    title: "Official SAP documentation",
    text: "The pages are written from the official SAP S/4HANA and SAP IBP documentation; each module ends with its bibliography and links to the SAP Help Portal, SAP Learning and SAP Community.",
  },
  {
    title: "SAP S/4HANA and SAP IBP",
    text: "Four modules cover SAP S/4HANA (MM, SD, FI, CO) and one covers SAP Integrated Business Planning for Supply Chain, the cloud solution for integrated planning.",
  },
]

/** Key facts of the pack, in the same format as the site's programme sheets. */
const keyFacts = [
  { icon: GraduationCap, label: "Content", value: "5 modules — MM, SD, FI, CO and IBP" },
  { icon: Layers, label: "Framework", value: "GDDDM — Granular Deep Dive in Modules" },
  { icon: Building2, label: "Access", value: "Online at ecampus.abs-univ.com" },
]

/** Audience of the pack, taken from the "4.9 Roles and skills" sections of the five modules. */
const publics = [
  "Buyers, inventory managers, purchasing planners and logistics analysts (MM).",
  "Sales assistants, order managers, delivery planners and margin analysts (SD).",
  "Accountants, accounts payable or receivable accountants and financial controllers (FI).",
  "Management controllers, cost controllers and performance analysts (CO).",
  "Demand or supply planners, S&OP managers and supply chain analysts (IBP).",
  "SAP S/4HANA consultants (Sourcing and Procurement, Sales, Finance, Management Accounting) and SAP IBP consultants.",
]

/** The nine sections of the GDDDM block, as they appear on each page. */
const gdddmTopics = [
  "Scope and processes covered",
  "Organisational or analytical structures",
  "Master data",
  "Business processes",
  "Pricing, margins, stock or period-end closing",
  "Integration with the other modules",
  "Key transactions and tables",
  "Best practices and control points",
  "Roles and skills",
]

export default function SapPackPageEn() {
  return (
    <div className="flex flex-col min-h-screen">
      {/* Hero */}
      <section className="relative bg-gradient-to-r from-blue-950 via-blue-900 to-blue-800 py-16 text-white md:py-20">
        <div className="container mx-auto px-4">
          <div className="mb-4 flex flex-wrap items-center gap-2">
            <Badge className="border border-cyan-400/40 bg-cyan-400/20 text-cyan-300 hover:bg-cyan-400/20">
              <Sparkles className="mr-1 size-3.5" /> New
            </Badge>
            <Badge variant="outline" className="border-cyan-400/40 text-cyan-200">
              {SAP_OFFER_LABEL_EN}
            </Badge>
          </div>
          <h1 className="mb-4 text-4xl font-bold leading-tight md:text-5xl">
            SAP Pack — SAP S/4HANA and SAP IBP
          </h1>
          <p className="mb-8 max-w-3xl text-lg text-slate-200 md:text-xl">
            Five SAP modules, one full page per module: MM, SD, FI, CO and IBP. The pack is offered on
            this site as a {SAP_OFFER_LABEL_EN.toLowerCase()} and published in full on the ABS
            e-campus, where enrolment takes place.
          </p>
          <div className="flex flex-col gap-4 sm:flex-row">
            <Button asChild size="lg" className="bg-cyan-400 font-semibold text-slate-950 hover:bg-cyan-300">
              <a href={ECAMPUS_PACK_URL} target="_blank" rel="noopener noreferrer">
                Enrol on e-campus <ExternalLink className="ml-2 size-4" />
              </a>
            </Button>
            <Button
              asChild
              size="lg"
              variant="outline"
              className="border-white bg-transparent font-semibold text-white hover:bg-white hover:text-blue-900"
            >
              <Link href="#modules">
                View the five modules <ArrowRight className="ml-2 size-4" />
              </Link>
            </Button>
          </div>
        </div>
      </section>

      {/* Key facts of the pack — information bar under the hero */}
      <section className="border-b border-slate-200 bg-slate-50 py-12">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {keyFacts.map((fact) => (
              <div
                key={fact.label}
                className="flex items-center gap-3 rounded-lg border border-slate-200 bg-white p-4 shadow-sm"
              >
                <fact.icon className="size-5 shrink-0 text-blue-700" />
                <div>
                  <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-blue-700">
                    {fact.label}
                  </p>
                  <p className="text-sm text-slate-700">{fact.value}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How the pack is built */}
      <section className="bg-white py-16">
        <div className="container mx-auto px-4">
          <h2 className="mb-3 text-3xl font-bold text-blue-900 md:text-4xl">
            How the pack is built
          </h2>
          <p className="mb-8 max-w-3xl text-slate-600">
            The five pages are the English translation of the content published on the e-campus
            (the French version is the source). They follow the GDDDM layout and rely on the
            official SAP documentation.
          </p>
          <div className="grid gap-6 md:grid-cols-3">
            {structure.map((item) => (
              <Card key={item.title} className="border-t-4 border-t-cyan-400 shadow-md">
                <CardHeader>
                  <BookOpen className="mb-2 size-8 text-blue-700" />
                  <CardTitle className="text-lg text-blue-900">{item.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm leading-7 text-slate-600">{item.text}</p>
                </CardContent>
              </Card>
            ))}
          </div>
          <div className="mt-8 rounded-xl border border-slate-200 bg-slate-50 p-6">
            <p className="mb-3 text-sm font-semibold uppercase tracking-wide text-blue-700">
              The nine sections of block 4. GDDDM
            </p>
            <ul className="grid gap-2 text-sm text-slate-700 sm:grid-cols-2 lg:grid-cols-3">
              {gdddmTopics.map((topic) => (
                <li key={topic} className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-cyan-600" />
                  {topic}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* The five modules */}
      <section id="modules" className="border-y border-slate-200 bg-slate-50 py-16">
        <div className="container mx-auto px-4">
          <h2 className="mb-3 text-3xl font-bold text-blue-900 md:text-4xl">The five modules</h2>
          <p className="mb-8 max-w-3xl text-slate-600">
            Each module has its own page: the module code in the title, then presentation,
            prerequisites, objectives, the detailed GDDDM analysis and the bibliography.
          </p>
          <div className="grid gap-6 md:grid-cols-2">
            {SAP_MODULES_EN.map((module) => (
              <Card key={module.code} className="flex flex-col border-slate-200 shadow-sm hover:shadow-lg transition-shadow">
                <CardHeader>
                  <div className="mb-2 flex items-center gap-3">
                    <span className="inline-flex h-10 min-w-12 items-center justify-center rounded-lg bg-blue-900 px-2 text-sm font-bold uppercase text-white">
                      {module.code}
                    </span>
                    <Badge variant="secondary">Module {module.code.toUpperCase()}</Badge>
                  </div>
                  <CardTitle className="text-lg leading-snug text-blue-900">{module.title}</CardTitle>
                </CardHeader>
                <CardContent className="flex flex-1 flex-col">
                  <p className="mb-5 text-sm leading-7 text-slate-600">{module.presentation}</p>
                  <Button asChild className="mt-auto w-full bg-blue-700 text-white hover:bg-blue-900">
                    <Link
                      href={`/en/programs/sap/${module.code}`}
                      aria-label={`Open the module: ${module.title}`}
                    >
                      Open the SAP {module.code.toUpperCase()} module
                      <ArrowRight className="ml-2 size-4" />
                    </Link>
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Who the pack is for */}
      <section className="bg-white py-16">
        <div className="container mx-auto px-4">
          <h2 className="mb-3 flex items-center gap-2 text-3xl font-bold text-blue-900 md:text-4xl">
            <Users className="size-8 text-blue-700" /> Who the pack is for
          </h2>
          <p className="mb-6 max-w-3xl text-slate-600">
            The pack is aimed at professionals and future consultants who want to understand how a
            SAP module works end to end, from the process to the key tables. No prior SAP knowledge
            is required; basics in accounting, logistics or supply chain help read the integrations.
          </p>
          <ul className="grid gap-3 text-slate-700 md:grid-cols-2">
            {publics.map((item) => (
              <li key={item} className="flex items-start gap-2 rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm">
                <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-cyan-600" />
                {item}
              </li>
            ))}
          </ul>
          <p className="mt-6 text-sm text-slate-500">
            The roles and skills cited for each module are those of its &ldquo;4.9 Roles and
            skills&rdquo; section. The SAP certifications mentioned on the pages are documentary
            references: ABS announces no partnership with SAP.
          </p>
        </div>
      </section>

      {/* Enrolment */}
      <section className="bg-gradient-to-r from-blue-950 via-blue-900 to-blue-800 py-16 text-white">
        <div className="container mx-auto px-4 text-center">
          <h2 className="mb-4 text-3xl font-bold md:text-4xl">Enrol in the SAP pack</h2>
          <p className="mx-auto mb-8 max-w-2xl text-lg text-slate-200">
            The pack is published on the ABS e-campus. Create your account or log in on the
            platform to open the five modules and enrol.
          </p>
          <div className="flex flex-col justify-center gap-4 sm:flex-row">
            <Button asChild size="lg" className="bg-cyan-400 font-semibold text-slate-950 hover:bg-cyan-300">
              <a href={ECAMPUS_PACK_URL} target="_blank" rel="noopener noreferrer">
                Go to e-campus <ExternalLink className="ml-2 size-4" />
              </a>
            </Button>
            <Button
              asChild
              size="lg"
              variant="outline"
              className="border-white bg-transparent font-semibold text-white hover:bg-white hover:text-blue-900"
            >
              <Link href="/en/contact">Ask ABS a question</Link>
            </Button>
          </div>
          <p className="mt-6 text-sm text-blue-200">
            <Link href="/programs/sap" className="underline underline-offset-4 hover:text-white">
              Version française du pack SAP
            </Link>
          </p>
        </div>
      </section>
    </div>
  )
}
