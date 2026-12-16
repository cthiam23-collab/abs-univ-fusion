import type { Metadata } from "next"
import { buildMetadata } from "@/lib/seo"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import {
  ClipboardList,
  Clock3,
  ExternalLink,
  Info,
  Mail,
  MessageCircle,
  Phone,
} from "lucide-react"
import { WHATSAPP_URL } from "@/lib/constants"

export const metadata: Metadata = buildMetadata({
  title: "Certifications — Master en Gestion de Projets | ABS",
  description:
    "Certifications professionnelles du Master en Gestion de Projets d'ABS : ce que le référentiel documente aujourd'hui, les organismes cités, et l'offre en cours de confirmation par la Direction.",
  path: "/programs/masters/project-management/certifications",
})

/**
 * Aucune certification n'est annoncée ici : le référentiel du Master n'en
 * documente aucune. La page dit ce qui est publié, ce qui ne l'est pas, et
 * renvoie aux deux organismes cités dans la bibliographie du Master — jamais
 * comme partenaires. Tant que la Direction n'a pas validé un dispositif, aucun
 * tarif, aucune date et aucun examen ne doit apparaître (V3 §1 et §7.3).
 */
const etat = [
  ["Préparation à une certification", "Non documentée dans le référentiel du Master"],
  ["Examen, tarif, calendrier", "Non publiés — aucune valeur ne peut être annoncée"],
  ["Partenariat avec un organisme", "Aucun partenariat annoncé par ABS"],
  ["Validation par la Direction", "En cours de confirmation (voir ci-dessous)"],
]

const organismes = [
  {
    nom: "Project Management Institute (PMI)",
    href: "https://www.pmi.org/certifications",
    reference:
      "Cité dans la bibliographie du Master pour le Guide du corpus des connaissances en management de projet.",
  },
  {
    nom: "AXELOS — PRINCE2",
    href: "https://www.axelos.com/certifications/propath/prince2-project-management",
    reference:
      "Cité dans la bibliographie du Master pour Managing Successful Projects with PRINCE2.",
  },
]

export default function ProjectManagementCertificationsPage() {
  return (
    <div className="container mx-auto px-4 py-12 max-w-4xl">
      <Badge variant="outline" className="mb-4">
        <ClipboardList className="size-4 mr-1" /> Master en Gestion de Projets
      </Badge>
      <h1 className="text-4xl font-bold text-primary mb-4">Certifications</h1>
      <p className="text-xl text-muted-foreground mb-6">
        Cette page décrit ce que le référentiel du Master en Gestion de Projets documente aujourd&apos;hui au sujet des
        certifications professionnelles, ce qui reste à confirmer par la Direction, et où lire les références citées.
      </p>

      <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900 mb-8">
        <Info className="mt-0.5 size-4 shrink-0" />
        <p>
          Le référentiel actuel du Master en Gestion de Projets ne documente aucune préparation spécifique à une
          certification professionnelle. Tout dispositif de certification devrait être formalisé et approuvé avant tout
          affichage. Aucune offre de certification n&apos;est donc annoncée sur cette page.
        </p>
      </div>

      {/* Ce qui est publié, ce qui ne l'est pas */}
      <Card className="mb-8">
        <CardHeader>
          <CardTitle className="text-xl text-primary flex items-center gap-2">
            <ClipboardList className="size-5" /> Ce que la page publie aujourd&apos;hui
          </CardTitle>
        </CardHeader>
        <CardContent>
          <table className="w-full text-sm">
            <tbody>
              {etat.map(([label, valeur]) => (
                <tr key={label} className="border-b last:border-0">
                  <td className="py-2 pr-4 font-medium text-foreground align-top w-64">{label}</td>
                  <td className="py-2 text-muted-foreground">{valeur}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="text-xs text-muted-foreground italic mt-4">
            Ni tarif, ni date d&apos;examen, ni nombre de places ne sont annoncés&nbsp;: ces éléments dépendent
            d&apos;un dispositif qui n&apos;est pas approuvé.
          </p>
        </CardContent>
      </Card>

      {/* Références citées par le Master */}
      <Card className="mb-8">
        <CardHeader>
          <CardTitle className="text-xl text-primary flex items-center gap-2">
            <ExternalLink className="size-5" /> Les références citées par le Master
          </CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground space-y-4">
          <p>
            La bibliographie du Master cite deux organismes de certification en gestion de projet. Les liens ci-dessous
            mènent à leurs propres sites&nbsp;: ABS n&apos;annonce ni partenariat, ni préparation, ni examen avec eux.
          </p>
          <ul className="space-y-3">
            {organismes.map((organisme) => (
              <li key={organisme.nom} className="flex items-start gap-2">
                <ExternalLink className="mt-0.5 size-4 shrink-0 text-cyan-600" />
                <span>
                  <a
                    href={organisme.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-medium text-blue-700 underline underline-offset-4"
                  >
                    {organisme.nom}
                  </a>
                  <span className="block text-muted-foreground">{organisme.reference}</span>
                </span>
              </li>
            ))}
          </ul>
          <p className="text-xs italic">
            Ces liens sont documentaires. Ils ne valent pas reconnaissance d&apos;une certification par ABS.
          </p>
        </CardContent>
      </Card>

      {/* Offre en cours de confirmation */}
      <Card className="mb-8">
        <CardHeader>
          <CardTitle className="text-xl text-primary flex items-center gap-2">
            <Clock3 className="size-5" /> Offre en cours de confirmation
          </CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground space-y-2">
          <p>
            Un dispositif de certification pourra être étudié par la Direction des Études. S&apos;il est approuvé, il
            sera annoncé ici avec son périmètre, ses conditions d&apos;accès, son calendrier et ses frais, sur la base
            d&apos;un document officiel.
          </p>
          <p>
            En attendant cette validation, la page reste une page d&apos;information&nbsp;: elle n&apos;ouvre aucune
            inscription et ne promet aucune certification.
          </p>
          <p>
            Pour connaître la situation du parcours pour une rentrée donnée, contactez l&apos;administration&nbsp;: elle
            confirme ce qui est ouvert et ce qui ne l&apos;est pas.
          </p>
        </CardContent>
      </Card>

      {/* Appel à l'action */}
      <Card className="bg-secondary">
        <CardContent className="flex flex-col gap-6 py-8">
          <div>
            <h2 className="text-2xl font-bold text-primary mb-2">Une question sur les certifications&nbsp;?</h2>
            <p className="text-muted-foreground max-w-xl">
              Contactez l&apos;équipe ABS pour vérifier l&apos;état du parcours, les documents à fournir et les
              éventuelles évolutions du dispositif.
            </p>
            <div className="flex flex-col sm:flex-row gap-3 text-sm text-muted-foreground mt-3">
              <span className="flex items-center gap-2">
                <Phone className="size-4" /> +223 78 14 14 88
              </span>
              <span className="flex items-center gap-2">
                <Mail className="size-4" /> abs.mail1290@gmail.com
              </span>
            </div>
          </div>
          <div className="flex flex-col sm:flex-row gap-3 shrink-0">
            <Button asChild variant="secondary">
              <Link href="/programs/masters/project-management">Retour à la fiche du Master</Link>
            </Button>
            <Button asChild>
              <Link href="/contact">Demander des informations</Link>
            </Button>
            <a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer">
              <Button variant="outline">
                <MessageCircle className="size-4 mr-2" /> WhatsApp
              </Button>
            </a>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
