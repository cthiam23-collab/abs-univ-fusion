import { Card, CardContent } from "@/components/ui/card"
import type { Metadata } from "next"
import { buildMetadata } from "@/lib/seo"


export const metadata: Metadata = buildMetadata({
  title: "Conditions d'utilisation | ABS",
  description: "Conditions d'utilisation du site officiel de ABS — African Business School.",
  path: "/terms-of-service",
})

export default function TermsOfServicePage() {
  return (
    <div className="container mx-auto px-4 py-12">
      <h1 className="text-4xl font-bold text-primary mb-8">Conditions d'utilisation</h1>

      <Card>
        <CardContent className="p-6">
          <p className="text-muted-foreground mb-4">
            Bienvenue sur le site officiel de ABS — African Business School. En accédant à ce site, vous
            acceptez les présentes conditions d'utilisation.
          </p>

          <h2 className="text-2xl font-bold text-primary mt-6 mb-4">1. Éditeur du site</h2>
          <p className="text-muted-foreground mb-4">
            Le site est édité par ABS — African Business School, établissement privé d'enseignement supérieur
            situé Hamdallaye ACI 2000, Rue 338, Porte 06, Bamako, Mali. Contact : +223 78 14 14 88 /
            abs.mail1290@gmail.com.
          </p>

          <h2 className="text-2xl font-bold text-primary mt-6 mb-4">2. Utilisation du site</h2>
          <p className="text-muted-foreground mb-4">
            Vous acceptez d'utiliser ce site à des fins licites uniquement et de manière à ne pas porter atteinte aux
            droits d'autrui ni à entraver l'utilisation du site par d'autres visiteurs. Les informations publiées sur
            ce site sont fournies à titre indicatif ; pour toute question d'admission, de programmes ou de modalités,
            il convient de contacter l'administration.
          </p>

          <h2 className="text-2xl font-bold text-primary mt-6 mb-4">3. Propriété intellectuelle</h2>
          <p className="text-muted-foreground mb-4">
            L'ensemble des contenus du site (textes, images, logos, éléments graphiques) est la propriété de ABS — African Business Schoolou est utilisé avec l'autorisation de ses détenteurs. Toute reproduction,
            diffusion ou utilisation de ces contenus sans autorisation écrite préalable est interdite, sous réserve
            des exceptions prévues par le droit applicable.
          </p>

          <h2 className="text-2xl font-bold text-primary mt-6 mb-4">4. Limitation de responsabilité</h2>
          <p className="text-muted-foreground mb-4">
            ABS — African Business School s'efforce d'assurer l'exactitude des informations publiées mais ne
            saurait être tenu responsable des erreurs, omissions ou de l'indisponibilité temporaire du site. L'école
            ne pourra être tenue responsable des dommages directs ou indirects résultant de l'utilisation du site.
          </p>

          <h2 className="text-2xl font-bold text-primary mt-6 mb-4">5. Données personnelles et cookies</h2>
          <p className="text-muted-foreground mb-4">
            Les données transmises via le formulaire de contact sont utilisées uniquement pour répondre aux demandes.
            Le site utilise un seul cookie fonctionnel (abs-language) destiné à mémoriser votre choix de langue. Pour
            plus de détails, consultez notre politique de confidentialité et notre politique de cookies.
          </p>

          <h2 className="text-2xl font-bold text-primary mt-6 mb-4">6. Droit applicable et modification des conditions</h2>
          <p className="text-muted-foreground mb-4">
            Les présentes conditions sont soumises au droit malien. Nous nous réservons le droit de les modifier à
            tout moment ; la poursuite de l'utilisation du site après publication des modifications vaut acceptation
            des nouvelles conditions.
          </p>

          <p className="text-muted-foreground mt-6">
            Pour toute question relative à ces conditions, contactez-nous au +223 78 14 14 88 ou à
            abs.mail1290@gmail.com.
          </p>
        </CardContent>
      </Card>
    </div>
  )
}
