import { Card, CardContent } from "@/components/ui/card"
import type { Metadata } from "next"
import { buildMetadata } from "@/lib/seo"


export const metadata: Metadata = buildMetadata({
  title: "Politique de cookies | ABS",
  description: "Politique de gestion des cookies du site de ABS — African Business School.",
  path: "/cookie-policy",
})

export default function CookiePolicyPage() {
  return (
    <div className="container mx-auto px-4 py-12">
      <h1 className="text-4xl font-bold text-primary mb-8">Politique de cookies</h1>

      <Card>
        <CardContent className="p-6">
          <p className="text-muted-foreground mb-4">
            La présente politique de cookies explique comment le site de ABS — African Business School
            utilise les cookies lors de votre visite, ainsi que les moyens dont vous disposez pour les contrôler.
          </p>

          <h2 className="text-2xl font-bold text-primary mt-6 mb-4">Éditeur du site</h2>
          <p className="text-muted-foreground mb-4">
            ABS — African Business School, Hamdallaye ACI 2000, Rue 338, Porte 06, Bamako, Mali. Téléphone :
            +223 78 14 14 88. Courriel : abs.mail1290@gmail.com.
          </p>

          <h2 className="text-2xl font-bold text-primary mt-6 mb-4">Qu'est-ce qu'un cookie ?</h2>
          <p className="text-muted-foreground mb-4">
            Un cookie est un petit fichier de données déposé sur votre ordinateur ou votre appareil mobile lors de la
            consultation d'un site web. Il permet notamment au site de mémoriser des informations sur votre visite.
          </p>

          <h2 className="text-2xl font-bold text-primary mt-6 mb-4">Cookies utilisés sur ce site</h2>
          <p className="text-muted-foreground mb-4">
            Ce site utilise un seul cookie fonctionnel : le cookie <strong>abs-language</strong>. Il enregistre votre
            choix de langue afin que le site s'affiche dans la langue sélectionnée lors de vos visites suivantes. Ce
            cookie est conservé pendant une durée d'un an. Il ne contient aucune donnée personnelle identifiable et
            n'est jamais transmis à des tiers.
          </p>
          <p className="text-muted-foreground mb-4">
            Ce site n'utilise pas de cookies publicitaires ni de cookies de suivi statistique. Les données du
            formulaire de contact (nom, téléphone ou courriel, message) sont transmises par vous-même au moment de
            l'envoi et ne sont pas stockées par des cookies.
          </p>

          <h2 className="text-2xl font-bold text-primary mt-6 mb-4">Comment gérer les cookies ?</h2>
          <p className="text-muted-foreground mb-4">
            Vous pouvez à tout moment supprimer ou bloquer le cookie abs-language via les réglages de votre
            navigateur. Dans ce cas, votre choix de langue ne sera plus mémorisé et vous devrez le sélectionner à
            chaque visite. La navigation sur le site reste possible sans ce cookie.
          </p>

          <h2 className="text-2xl font-bold text-primary mt-6 mb-4">Modification de cette politique</h2>
          <p className="text-muted-foreground mb-4">
            La présente politique peut être modifiée pour refléter les évolutions du site. Nous vous invitons à la
            consulter régulièrement. Toute modification significative sera reflétée sur cette page.
          </p>

          <p className="text-muted-foreground mt-6">
            Pour toute question relative à cette politique, contactez-nous au +223 78 14 14 88 ou à
            abs.mail1290@gmail.com.
          </p>
        </CardContent>
      </Card>
    </div>
  )
}
