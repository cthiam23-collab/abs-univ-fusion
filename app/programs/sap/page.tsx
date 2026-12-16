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
  SAP_MODULES,
  SAP_OFFER_LABEL,
} from "@/lib/sap-pack"

export const metadata: Metadata = buildMetadata({
  title: "Pack SAP — Formation consultant (MM, SD, FI, CO, IBP) | ABS",
  description:
    "Pack de formation SAP de l'ABS en mode GDDDM : cinq modules (MM, SD, FI, CO, IBP), chacun avec sa page complète, sur SAP S/4HANA et SAP IBP. Inscription sur l'e-campus.",
  path: "/programs/sap",
})

/** Ce que le pack couvre, sans sortir du texte des cinq modules. */
const structure = [
  {
    title: "Granular Deep Dive in Modules",
    text: "Chaque module suit la trame GDDDM : présentation, prérequis, objectifs, puis neuf sections numérotées — périmètre, structures, données de base, processus, intégration, transactions et tables clés, bonnes pratiques, métiers et compétences.",
  },
  {
    title: "Documentation officielle SAP",
    text: "Les pages sont rédigées à partir de la documentation officielle SAP S/4HANA et SAP IBP ; chaque module se termine par sa bibliographie et ses liens vers le SAP Help Portal, SAP Learning et SAP Community.",
  },
  {
    title: "SAP S/4HANA et SAP IBP",
    text: "Quatre modules portent sur SAP S/4HANA (MM, SD, FI, CO) et un sur SAP Integrated Business Planning for Supply Chain, la solution cloud de planification intégrée.",
  },
]

/** Repères du pack, sur le modèle des fiches de formation du site. */
const keyFacts = [
  { icon: GraduationCap, label: "Contenu", value: "5 modules — MM, SD, FI, CO et IBP" },
  { icon: Layers, label: "Trame", value: "GDDDM — Granular Deep Dive in Modules" },
  { icon: Building2, label: "Accès", value: "En ligne sur ecampus.abs-univ.com" },
]

/** Public du pack, repris des sections « 4.9 Métiers et compétences » des cinq modules. */
const publics = [
  "Acheteurs, gestionnaires de stocks, planificateurs des achats et analystes logistique (MM).",
  "Assistants commerciaux, gestionnaires de commandes, planificateurs de livraisons et analystes de la marge (SD).",
  "Comptables, comptables fournisseurs ou clients et contrôleurs financiers (FI).",
  "Contrôleurs de gestion, cost controllers et analystes performance (CO).",
  "Planificateurs de la demande ou de l'approvisionnement, responsables S&OP et analystes supply chain (IBP).",
  "Consultants SAP S/4HANA (Sourcing and Procurement, Sales, Finance, Management Accounting) et consultant SAP IBP.",
]

/** Les neuf sections du bloc GDDDM, telles qu'elles apparaissent dans chaque page. */
const gdddmTopics = [
  "Périmètre et processus couverts",
  "Structures organisationnelles ou analytiques",
  "Données de base",
  "Processus métier",
  "Prix, marges, stock ou clôture",
  "Intégration avec les autres modules",
  "Transactions et tables clés",
  "Bonnes pratiques et points de contrôle",
  "Métiers et compétences",
]

export default function SapPackPage() {
  return (
    <div className="flex flex-col min-h-screen">
      {/* Héros */}
      <section className="relative bg-gradient-to-r from-blue-950 via-blue-900 to-blue-800 py-16 text-white md:py-20">
        <div className="container mx-auto px-4">
          <div className="mb-4 flex flex-wrap items-center gap-2">
            <Badge className="border border-cyan-400/40 bg-cyan-400/20 text-cyan-300 hover:bg-cyan-400/20">
              <Sparkles className="mr-1 size-3.5" /> Nouveau
            </Badge>
            <Badge variant="outline" className="border-cyan-400/40 text-cyan-200">
              {SAP_OFFER_LABEL} · Training Consultant Course
            </Badge>
          </div>
          <h1 className="mb-4 text-4xl font-bold leading-tight md:text-5xl">
            Pack SAP — SAP S/4HANA et SAP IBP
          </h1>
          <p className="mb-8 max-w-3xl text-lg text-slate-200 md:text-xl">
            Cinq modules SAP, une page complète par module : MM, SD, FI, CO et IBP. Le pack est
            proposé sur le site comme {SAP_OFFER_LABEL.toLowerCase()} et publié dans son intégralité
            sur l&apos;e-campus de l&apos;ABS, où l&apos;inscription se fait.
          </p>
          <div className="flex flex-col gap-4 sm:flex-row">
            <Button asChild size="lg" className="bg-cyan-400 font-semibold text-slate-950 hover:bg-cyan-300">
              <a href={ECAMPUS_PACK_URL} target="_blank" rel="noopener noreferrer">
                S&apos;inscrire sur l&apos;e-campus <ExternalLink className="ml-2 size-4" />
              </a>
            </Button>
            <Button
              asChild
              size="lg"
              variant="outline"
              className="border-white bg-transparent font-semibold text-white hover:bg-white hover:text-blue-900"
            >
              <Link href="#modules">
                Voir les cinq modules <ArrowRight className="ml-2 size-4" />
              </Link>
            </Button>
          </div>
        </div>
      </section>

      {/* Repères du pack — barre d'informations sous le héros */}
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

      {/* Comment le pack est construit */}
      <section className="bg-white py-16">
        <div className="container mx-auto px-4">
          <h2 className="mb-3 text-3xl font-bold text-blue-900 md:text-4xl">
            Comment le pack est construit
          </h2>
          <p className="mb-8 max-w-3xl text-slate-600">
            Les cinq pages reprennent, mot pour mot, le contenu publié sur l&apos;e-campus. Elles
            suivent la trame GDDDM et s&apos;appuient sur la documentation officielle SAP.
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
              Les neuf sections du bloc 4. GDDDM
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

      {/* Les cinq modules */}
      <section id="modules" className="border-y border-slate-200 bg-slate-50 py-16">
        <div className="container mx-auto px-4">
          <h2 className="mb-3 text-3xl font-bold text-blue-900 md:text-4xl">Les cinq modules</h2>
          <p className="mb-8 max-w-3xl text-slate-600">
            Chaque module a sa propre page : code du module dans le titre, puis présentation,
            prérequis, objectifs, analyse détaillée GDDDM et bibliographie.
          </p>
          <div className="grid gap-6 md:grid-cols-2">
            {SAP_MODULES.map((module) => (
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
                      href={`/programs/sap/${module.code}`}
                      aria-label={`Ouvrir le module : ${module.title}`}
                    >
                      Ouvrir le module SAP {module.code.toUpperCase()}
                      <ArrowRight className="ml-2 size-4" />
                    </Link>
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* À qui s'adresse le pack */}
      <section className="bg-white py-16">
        <div className="container mx-auto px-4">
          <h2 className="mb-3 flex items-center gap-2 text-3xl font-bold text-blue-900 md:text-4xl">
            <Users className="size-8 text-blue-700" /> À qui s&apos;adresse le pack
          </h2>
          <p className="mb-6 max-w-3xl text-slate-600">
            Le pack s&apos;adresse aux professionnels et futurs consultants qui veulent comprendre
            le fonctionnement complet d&apos;un module SAP, du processus aux tables clés. Aucun
            prérequis SAP n&apos;est obligatoire ; des bases de comptabilité, de logistique ou de
            supply chain facilitent la lecture des intégrations.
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
            Les métiers et compétences cités pour chaque module sont ceux de sa section « 4.9
            Métiers et compétences ». Les certifications SAP évoquées dans les pages sont des
            références documentaires : ABS n&apos;annonce aucun partenariat avec SAP.
          </p>
        </div>
      </section>

      {/* Inscription */}
      <section className="bg-gradient-to-r from-blue-950 via-blue-900 to-blue-800 py-16 text-white">
        <div className="container mx-auto px-4 text-center">
          <h2 className="mb-4 text-3xl font-bold md:text-4xl">S&apos;inscrire au pack SAP</h2>
          <p className="mx-auto mb-8 max-w-2xl text-lg text-slate-200">
            Le pack est publié sur l&apos;e-campus de l&apos;ABS. Créez votre compte ou connectez-vous
            sur la plateforme pour ouvrir les cinq modules et vous inscrire.
          </p>
          <div className="flex flex-col justify-center gap-4 sm:flex-row">
            <Button asChild size="lg" className="bg-cyan-400 font-semibold text-slate-950 hover:bg-cyan-300">
              <a href={ECAMPUS_PACK_URL} target="_blank" rel="noopener noreferrer">
                Aller sur l&apos;e-campus <ExternalLink className="ml-2 size-4" />
              </a>
            </Button>
            <Button
              asChild
              size="lg"
              variant="outline"
              className="border-white bg-transparent font-semibold text-white hover:bg-white hover:text-blue-900"
            >
              <Link href="/contact">Poser une question à l&apos;ABS</Link>
            </Button>
          </div>
        </div>
      </section>
    </div>
  )
}
