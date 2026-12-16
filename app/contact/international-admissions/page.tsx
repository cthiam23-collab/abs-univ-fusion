import Link from "next/link"
import { Mail, Phone, MapPin, Clock, Globe2, Languages, Plane, ArrowRight } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { ContactForm } from "@/components/forms/contact-form"
import { ORGANIZATION } from "@/lib/constants"
import type { Metadata } from "next"
import { buildMetadata } from "@/lib/seo"


export const metadata: Metadata = buildMetadata({
  title: "Contact admissions internationales | ABS",
  description: "Contactez le service des admissions internationales de ABS — African Business School : équivalences et dossier de candidature.",
  path: "/contact/international-admissions",
})

const contact = ORGANIZATION.contact
const hours = ORGANIZATION.officeHours

const resources = [
  {
    icon: Globe2,
    title: "Admissions internationales",
    description: "Procédures, calendriers et conditions spécifiques aux étudiants venant de l'étranger.",
    href: "/admissions/international",
  },
  {
    icon: Plane,
    title: "Vie des étudiants internationaux",
    description: "Visas, logement, installation à Bamako et intégration sur le campus.",
    href: "/international-students",
  },
  {
    icon: Languages,
    title: "Académie d'anglais",
    description: "Renforcez votre niveau d'anglais avant la rentrée grâce à notre Académie d'anglais.",
    href: "/english-academy",
  },
  {
    icon: ArrowRight,
    title: "Candidater depuis l'étranger",
    description: "Déposez votre dossier en ligne, où que vous soyez dans le monde.",
    href: "/apply/international",
  },
]

export default function ContactInternationalAdmissionsPage() {
  return (
    <div className="min-h-screen bg-white">
      {/* Hero */}
      <section className="bg-gradient-to-br from-blue-950 via-blue-900 to-blue-700 py-20 text-white">
        <div className="container mx-auto px-4">
          <Badge className="mb-4 border border-cyan-400/40 bg-cyan-400/10 text-cyan-400">
            <Globe2 className="mr-1.5 h-3.5 w-3.5" />
            Étudiants internationaux
          </Badge>
          <h1 className="max-w-3xl text-4xl font-bold leading-tight sm:text-5xl">
            Rejoignez Bamako depuis l&apos;étranger
          </h1>
          <p className="mt-4 max-w-2xl text-lg text-blue-100">
            Nous accompagnons chaque année des étudiants de toute l&apos;Afrique de l&apos;Ouest et
            d&apos;ailleurs. Notre équipe dédiée répond à vos questions sur les visas, l&apos;équivalence
            des diplômes et l&apos;installation à Bamako.
          </p>
        </div>
      </section>

      {/* Resources */}
      <section className="container mx-auto px-4 py-14">
        <h2 className="mb-8 text-2xl font-bold text-blue-900">Ressources utiles</h2>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {resources.map((res) => (
            <Link key={res.href} href={res.href} className="group">
              <Card className="h-full border-slate-200 transition-shadow group-hover:shadow-md">
                <CardHeader>
                  <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-lg bg-blue-700/10">
                    <res.icon className="h-5 w-5 text-blue-700" />
                  </div>
                  <CardTitle className="text-base text-blue-900">{res.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-slate-600">{res.description}</p>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      </section>

      {/* Contact + form */}
      <section className="bg-slate-50 py-14">
        <div className="container mx-auto px-4 grid items-start gap-8 lg:grid-cols-5">
          <Card className="border-slate-200 lg:col-span-2">
            <CardHeader>
              <CardTitle className="text-blue-900">Bureau des étudiants internationaux</CardTitle>
              <CardDescription>Bureau des admissions — pôle international</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 text-sm text-slate-600">
              <a
                href={`mailto:${contact.email}`}
                className="flex items-start gap-3 font-medium text-blue-700 hover:text-blue-900"
              >
                <Mail className="mt-0.5 h-4 w-4 shrink-0" />
                {contact.email}
              </a>
              <a
                href={`tel:+22378141488`}
                className="flex items-start gap-3"
              >
                <Phone className="mt-0.5 h-4 w-4 shrink-0 text-blue-700" />
                {contact.phone}
              </a>
              <div className="flex items-start gap-3">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-blue-700" />
                <span>{contact.address.formatted}</span>
              </div>
              <div className="flex items-start gap-3">
                <Clock className="mt-0.5 h-4 w-4 shrink-0 text-blue-700" />
                <span>
                  {hours.weekday.days} : {hours.weekday.start} – {hours.weekday.end}
                  <br />
                  {hours.saturday.days} : {hours.saturday.start} – {hours.saturday.end}
                </span>
              </div>
              <div className="border-t border-slate-100 pt-4">
                <p className="mb-2 font-semibold text-blue-900">Fuseau horaire</p>
                <p>GMT (UTC+0) — nous adaptons nos entretiens en visioconférence à votre fuseau.</p>
              </div>
            </CardContent>
          </Card>

          <Card className="border-slate-200 shadow-md lg:col-span-3">
            <CardHeader>
              <CardTitle className="text-blue-900">Votre question internationale</CardTitle>
              <CardDescription>
                Sélectionnez « Étudiants internationaux » comme destinataire pour être mis en relation
                avec le bon service.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ContactForm />
            </CardContent>
          </Card>
        </div>
      </section>
    </div>
  )
}
