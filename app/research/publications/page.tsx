import type { Metadata } from "next"
import { buildMetadata } from "@/lib/seo"
import Image from "next/image"
import Link from "next/link"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ArrowRight, BookOpen, Download, Sprout, Users } from "lucide-react"
import { ORGANIZATION } from "@/lib/constants"
import { AXIS_ICONS } from "@/components/research/axis-icons"
import { RESEARCH_PUBLICATIONS } from "@/lib/research-catalog"

export const metadata: Metadata = buildMetadata({
  title: "Publications | African Business School (ABS)",
  description: "Publications de recherche appliquée du corps professoral de l'Université Privée African Business School de Bamako : finance islamique, mines et développement durable, entrepreneuriat au Mali, IA appliquée à la gestion, gouvernance.",
  path: "/research/publications",
})

const years = Array.from(
  new Set(RESEARCH_PUBLICATIONS.flatMap((publication) => (publication.year ? [publication.year] : []))),
).sort((a, b) => b - a)

const stats = [
  { value: "6", label: "Domaines de recherche couverts", icon: BookOpen },
  { value: String(years.length), label: "Années de publications accessibles", icon: Sprout },
  { value: "6", label: "Centres et laboratoires producteurs", icon: Users },
]

export default function ResearchPublicationsPage() {
  return (
    <div className="flex flex-col min-h-screen">
      {/* Hero */}
      <section className="relative flex min-h-[55vh] items-center justify-center text-white">
        <Image
          src="/images/campus/african-business-school-campus.jpg"
          alt="Campus de l'ABS, Bamako"
          fill
          className="absolute inset-0 object-cover"
          priority
        />
        <div className="absolute inset-0 bg-gradient-to-r from-blue-950/90 via-blue-900/80 to-blue-950/70" />
        <div className="relative z-10 mx-auto max-w-4xl px-4 py-16 text-center">
          <p className="mb-3 text-sm font-semibold uppercase tracking-widest text-cyan-400">
            Recherche — Publications
          </p>
          <h1 className="mb-6 text-4xl font-bold leading-tight md:text-6xl">
            Des connaissances utiles, ancrées dans les réalités africaines
          </h1>
          <p className="mb-8 text-lg md:text-xl text-slate-100">
            Études, baromètres et cahiers de recherche produits par le corps professoral ABS : finance islamique,
            mines et développement durable, entrepreneuriat, IA appliquée à la gestion, gouvernance et médias.
          </p>
          <div className="flex flex-col justify-center gap-4 sm:flex-row">
            <Button asChild size="lg" className="bg-cyan-400 font-semibold text-slate-950 hover:bg-cyan-300">
              <Link href="/research/collaborate">
                Co-publier avec l'ABS <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
            <Button asChild
                size="lg"
                variant="outline"
                className="bg-transparent border-white font-semibold text-white hover:bg-white hover:text-blue-900"
              >
              <Link href="/research/centers">
                Découvrir nos centres
              </Link>
            </Button>
          </div>
        </div>
      </section>

      {/* Chiffres */}
      <section className="border-b border-slate-200 bg-white">
        <div className="container mx-auto grid grid-cols-1 gap-6 px-4 py-10 sm:grid-cols-3">
          {stats.map((stat, i) => (
            <div key={i} className="flex items-center gap-4 rounded-xl border border-slate-200 bg-cyan-50 p-5">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-blue-900 text-cyan-400">
                <stat.icon className="h-6 w-6" />
              </div>
              <div>
                <p className="text-3xl font-bold text-blue-900">{stat.value}</p>
                <p className="text-sm text-slate-600">{stat.label}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Approche */}
      <section className="bg-white py-16">
        <div className="container mx-auto grid items-center gap-10 px-4 lg:grid-cols-2">
          <div className="relative h-72 overflow-hidden rounded-2xl shadow-xl lg:h-96">
            <Image
              src="/images/gallery/IMG-20250216-WA0059.jpg"
              alt="Travail de recherche au sein de l'ABS"
              fill
              className="object-cover"
            />
          </div>
          <div>
            <h2 className="mb-4 text-3xl font-bold text-blue-900 md:text-4xl">
              Une recherche appliquée, au service du terrain
            </h2>
            <p className="mb-4 text-lg text-slate-600">
              À l'ABS, chaque publication part d'un problème réel : une entreprise qui ne trouve pas de financement,
              une collectivité qui interroge les retombées d'un site minier, une PME qui veut digitaliser sa gestion.
              Nos enseignants-chercheurs mènent ces enquêtes avec les étudiants des masters, dans la logique des 80%
              de pédagogie pratique.
            </p>
            <p className="mb-6 text-lg text-slate-600">
              Les résultats nourrissent nos cours, nos études de cas et nos partenariats avec les entreprises et les
              institutions du Mali et de l'Afrique de l'Ouest.
            </p>
            <div className="flex flex-col gap-4 sm:flex-row">
              <Button asChild variant="outline" className="border-blue-900 text-blue-900 hover:bg-cyan-50">
                <Link href="/research/partnerships">
                  Nos partenariats de recherche <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>
              <Button asChild variant="ghost" className="text-blue-700 hover:bg-cyan-50">
                <Link href="/about/faculty-staff">
                  Rencontrer le corps professoral <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Publications par année */}
      <section className="bg-slate-50 py-16">
        <div className="container mx-auto px-4">
          <h2 className="mb-3 text-center text-3xl font-bold text-blue-900 md:text-4xl">Publications par année</h2>
          <p className="mx-auto mb-10 max-w-2xl text-center text-lg text-slate-600">
            L'ensemble des travaux signés par les équipes et le corps professoral ABS. Chaque publication est rattachée
            à son centre ou laboratoire d'origine.
          </p>

          <Tabs defaultValue={String(years[0])} className="w-full">
            <TabsList className="mx-auto mb-12 grid w-full max-w-2xl grid-cols-3">
              {years.map((year) => (
                <TabsTrigger key={year} value={String(year)} className="text-base">
                  Publications {year}
                </TabsTrigger>
              ))}
            </TabsList>

            {years.map((year) => (
              <TabsContent key={year} value={String(year)}>
                <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
                  {RESEARCH_PUBLICATIONS.filter((publication) => publication.year === year).map((publication) => {
                    const Icon = AXIS_ICONS[publication.axis]
                    return (
                      <Card key={publication.id} className="group transition-shadow hover:shadow-xl">
                        <CardHeader>
                          <div className="mb-3 flex items-center gap-3">
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-900 text-cyan-400">
                              <Icon className="h-5 w-5" />
                            </div>
                            <span className="text-xs font-semibold uppercase tracking-wide text-blue-700">
                              {publication.type}
                            </span>
                          </div>
                          <CardTitle className="text-lg leading-snug text-blue-900">{publication.title}</CardTitle>
                        </CardHeader>
                        <CardContent>
                          <p className="mb-3 text-sm text-slate-600">{publication.summary}</p>
                          <div className="mb-4 flex flex-wrap gap-2">
                            {publication.keywords.map((keyword) => (
                              <span
                                key={keyword}
                                className="rounded-full bg-cyan-50 px-3 py-1 text-xs font-medium text-blue-900"
                              >
                                {keyword}
                              </span>
                            ))}
                          </div>
                          <p className="text-sm font-medium text-blue-700">{publication.unit}</p>
                          <p className="mt-1 text-xs text-slate-500">
                            Corps professoral ABS · Cahiers de la Recherche ABS · {publication.year}
                          </p>
                        </CardContent>
                      </Card>
                    )
                  })}
                </div>
              </TabsContent>
            ))}
          </Tabs>

          <p className="mx-auto mt-10 max-w-2xl text-center text-sm text-slate-500">
            Les publications sont consultables sur le campus et auprès de la{" "}
            <Link href="/library" className="font-medium text-blue-700 underline hover:text-cyan-400">
              bibliothèque universitaire ABS
            </Link>
            . Pour toute demande de collaboration scientifique,{" "}
            <Link href="/research/collaborate" className="font-medium text-blue-700 underline hover:text-cyan-400">
              contactez nos équipes
            </Link>
            .
          </p>
        </div>
      </section>

      {/* CTA */}
      <section className="bg-blue-950 py-16 text-white">
        <div className="container mx-auto px-4 text-center">
          <h2 className="mb-4 text-3xl font-bold md:text-4xl">Rejoignez la recherche ABS</h2>
          <p className="mx-auto mb-8 max-w-2xl text-lg text-slate-200">
            Enseignant-chercheur, doctorant, entreprise ou institution : proposez un sujet, commandez une étude ou
            rejoignez nos équipes. La recherche appliquée se construit à plusieurs.
          </p>
          <div className="flex flex-col justify-center gap-4 sm:flex-row">
            <Button asChild size="lg" className="bg-cyan-400 font-semibold text-slate-950 hover:bg-cyan-300">
              <Link href="/research/collaborate">
                <Download className="mr-2 h-4 w-4" /> Proposer une collaboration
              </Link>
            </Button>
            <Button asChild
                size="lg"
                variant="outline"
                className="bg-transparent border-white font-semibold text-white hover:bg-white hover:text-blue-900"
              >
              <Link href="/apply">
                Candidater à un master
              </Link>
            </Button>
          </div>
          <p className="mt-8 text-sm text-slate-400">
            {ORGANIZATION.contact.address.formatted} · {ORGANIZATION.contact.phone} · {ORGANIZATION.contact.email}
          </p>
        </div>
      </section>
    </div>
  )
}
