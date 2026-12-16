import { Card, CardContent } from "@/components/ui/card"
import type { Metadata } from "next"
import { buildMetadata } from "@/lib/seo"


export const metadata: Metadata = buildMetadata({
  title: "Politique de confidentialité | ABS",
  description: "Politique de confidentialité et de protection des données personnelles du site de ABS — African Business School.",
  path: "/privacy-policy",
})

export default function PrivacyPolicyPage() {
  return (
    <div className="container mx-auto px-4 py-12">
      <h1 className="text-4xl font-bold text-primary mb-8">Politique de confidentialité</h1>

      <Card>
        <CardContent className="p-6">
          <p className="text-muted-foreground mb-4">
            ABS — African Business School attache une grande importance à la protection de vos données
            personnelles. La présente politique décrit les données collectées via ce site et la manière dont elles
            sont utilisées.
          </p>

          <h2 className="text-2xl font-bold text-primary mt-6 mb-4">Responsable du traitement</h2>
          <p className="text-muted-foreground mb-4">
            ABS — African Business School, Hamdallaye ACI 2000, Rue 338, Porte 06, Bamako, Mali. Téléphone :
            +223 78 14 14 88. Courriel : abs.mail1290@gmail.com.
          </p>

          <h2 className="text-2xl font-bold text-primary mt-6 mb-4">Données collectées</h2>
          <p className="text-muted-foreground mb-4">
            Ce site ne procède à aucune collecte automatique de données personnelles. Les seules données collectées
            sont celles que vous choisissez de nous transmettre via le formulaire de contact : votre nom, votre
            numéro de téléphone ou votre adresse de courriel, et votre message.
          </p>
          <p className="text-muted-foreground mb-4">
            Le site utilise par ailleurs un cookie fonctionnel unique, <strong>abs-language</strong>, qui enregistre
            votre choix de langue pendant un an. Il ne contient aucune donnée personnelle et ne fait l'objet d'aucun
            partage.
          </p>

          <h2 className="text-2xl font-bold text-primary mt-6 mb-4">Finalités de l'utilisation</h2>
          <p className="text-muted-foreground mb-4">
            Les données transmises via le formulaire de contact sont utilisées exclusivement pour répondre à votre
            demande : renseignements sur les formations, admission, ou toute autre question adressée à
            l'établissement. Elles ne sont ni vendues, ni cédées, ni utilisées à des fins publicitaires.
          </p>

          <h2 className="text-2xl font-bold text-primary mt-6 mb-4">Conservation et sécurité</h2>
          <p className="text-muted-foreground mb-4">
            Vos données sont conservées le temps nécessaire au traitement de votre demande. Des mesures techniques et
            organisationnelles raisonnables sont mises en œuvre pour les protéger contre tout accès, altération ou
            divulgation non autorisés.
          </p>

          <h2 className="text-2xl font-bold text-primary mt-6 mb-4">Vos droits</h2>
          <p className="text-muted-foreground mb-4">
            Conformément à la réglementation applicable au Mali, vous disposez d'un droit d'accès, de rectification
            et de suppression des données vous concernant. Pour exercer ces droits, adressez votre demande au +223 78
            14 14 88 ou à abs.mail1290@gmail.com ; votre requête sera traitée dans les meilleurs délais.
          </p>

          <h2 className="text-2xl font-bold text-primary mt-6 mb-4">Droit applicable</h2>
          <p className="text-muted-foreground mb-4">
            La présente politique est régie par le droit malien. Elle peut être mise à jour périodiquement ; nous
            vous invitons à consulter régulièrement cette page.
          </p>
        </CardContent>
      </Card>
    </div>
  )
}
