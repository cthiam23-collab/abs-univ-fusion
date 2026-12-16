import { Card, CardContent } from "@/components/ui/card"
import type { Metadata } from "next"
import { buildMetadata } from "@/lib/seo"


export const metadata: Metadata = buildMetadata({
  title: "Nutzungsbedingungen | ABS",
  description: "Nutzungsbedingungen der offiziellen Website der ABS — African Business School.",
  path: "/terms-of-service",
  locale: "de",
})

export default function TermsOfServicePage() {
  return (
    <div className="container mx-auto px-4 py-12">
      <h1 className="text-4xl font-bold text-primary mb-8">Nutzungsbedingungen</h1>

      <Card>
        <CardContent className="p-6">
          <p className="text-muted-foreground mb-4">
            Willkommen auf der offiziellen Website der ABS — African Business School. Mit dem Zugriff auf
            diese Website akzeptieren Sie die vorliegenden Nutzungsbedingungen.
          </p>

          <h2 className="text-2xl font-bold text-primary mt-6 mb-4">1. Herausgeber der Website</h2>
          <p className="text-muted-foreground mb-4">
            Die Website wird von der ABS — African Business School herausgegeben, einer privaten
            Hochschuleinrichtung in der Hamdallaye ACI 2000, Rue 338, Porte 06, Bamako, Mali. Kontakt: +223 78 14 14
            88 / abs.mail1290@gmail.com.
          </p>

          <h2 className="text-2xl font-bold text-primary mt-6 mb-4">2. Nutzung der Website</h2>
          <p className="text-muted-foreground mb-4">
            Sie verpflichten sich, diese Website ausschließlich zu rechtmäßigen Zwecken und in einer Weise zu
            nutzen, die die Rechte anderer nicht verletzt und die Nutzung der Website durch andere Besucher nicht
            behindert. Die auf dieser Website veröffentlichten Informationen dienen der Orientierung; für Fragen zu
            Zulassung, Studiengängen oder Modalitäten wenden Sie sich bitte an die Verwaltung.
          </p>

          <h2 className="text-2xl font-bold text-primary mt-6 mb-4">3. Geistiges Eigentum</h2>
          <p className="text-muted-foreground mb-4">
            Die Gesamtheit der Inhalte der Website (Texte, Bilder, Logos, grafische Elemente) ist Eigentum der
            ABS — African Business School oder wird mit Genehmigung ihrer Inhaber verwendet. Jede
            Vervielfältigung, Verbreitung oder Verwendung dieser Inhalte ohne vorherige schriftliche Genehmigung ist
            untersagt, vorbehaltlich der im anwendbaren Recht vorgesehenen Ausnahmen.
          </p>

          <h2 className="text-2xl font-bold text-primary mt-6 mb-4">4. Haftungsbeschränkung</h2>
          <p className="text-muted-foreground mb-4">
            Die ABS — African Business School bemüht sich um die Richtigkeit der veröffentlichten
            Informationen, kann jedoch nicht für Fehler, Auslassungen oder die vorübergehende Nichtverfügbarkeit der
            Website haftbar gemacht werden. Die Schule kann nicht für direkte oder indirekte Schäden haftbar gemacht
            werden, die aus der Nutzung der Website entstehen.
          </p>

          <h2 className="text-2xl font-bold text-primary mt-6 mb-4">5. Personendaten und Cookies</h2>
          <p className="text-muted-foreground mb-4">
            Die über das Kontaktformular übermittelten Daten werden ausschließlich zur Beantwortung der Anfragen
            verwendet. Die Website verwendet ein einziges funktionales Cookie (abs-language), das dazu dient, Ihre
            Sprachwahl zu speichern. Weitere Einzelheiten finden Sie in unserer Datenschutzerklärung und unserer
            Cookie-Richtlinie.
          </p>

          <h2 className="text-2xl font-bold text-primary mt-6 mb-4">6. Anwendbares Recht und Änderung der Bedingungen</h2>
          <p className="text-muted-foreground mb-4">
            Die vorliegenden Bedingungen unterliegen dem malischen Recht. Wir behalten uns das Recht vor, sie
            jederzeit zu ändern; die fortgesetzte Nutzung der Website nach Veröffentlichung der Änderungen gilt als
            Annahme der neuen Bedingungen.
          </p>

          <p className="text-muted-foreground mt-6">
            Bei Fragen zu diesen Bedingungen kontaktieren Sie uns unter +223 78 14 14 88 oder unter
            abs.mail1290@gmail.com.
          </p>
        </CardContent>
      </Card>
    </div>
  )
}
