import { Card, CardContent } from "@/components/ui/card"
import type { Metadata } from "next"
import { buildMetadata } from "@/lib/seo"


export const metadata: Metadata = buildMetadata({
  title: "Datenschutzerklärung | ABS",
  description: "Datenschutz- und Personendaten-Schutzrichtlinie der Website der ABS — African Business School.",
  path: "/privacy-policy",
  locale: "de",
})

export default function PrivacyPolicyPage() {
  return (
    <div className="container mx-auto px-4 py-12">
      <h1 className="text-4xl font-bold text-primary mb-8">Datenschutzerklärung</h1>

      <Card>
        <CardContent className="p-6">
          <p className="text-muted-foreground mb-4">
            Die ABS — African Business School misst dem Schutz Ihrer personenbezogenen Daten große
            Bedeutung bei. Die vorliegende Richtlinie beschreibt die über diese Website erhobenen Daten und die
            Art und Weise, wie sie verwendet werden.
          </p>

          <h2 className="text-2xl font-bold text-primary mt-6 mb-4">Verantwortlicher für die Verarbeitung</h2>
          <p className="text-muted-foreground mb-4">
            ABS — African Business School, Hamdallaye ACI 2000, Rue 338, Porte 06, Bamako, Mali. Telefon:
            +223 78 14 14 88. E-Mail: abs.mail1290@gmail.com.
          </p>

          <h2 className="text-2xl font-bold text-primary mt-6 mb-4">Erhobene Daten</h2>
          <p className="text-muted-foreground mb-4">
            Diese Website erhebt keine personenbezogenen Daten automatisch. Die einzigen erhobenen Daten sind die,
            die Sie sich entscheiden, uns über das Kontaktformular zu übermitteln: Ihren Namen, Ihre Telefonnummer
            oder Ihre E-Mail-Adresse sowie Ihre Nachricht.
          </p>
          <p className="text-muted-foreground mb-4">
            Die Website verwendet außerdem ein einziges funktionales Cookie, <strong>abs-language</strong>, das
            Ihre Sprachwahl für ein Jahr speichert. Es enthält keine personenbezogenen Daten und wird in keiner
            Weise weitergegeben.
          </p>

          <h2 className="text-2xl font-bold text-primary mt-6 mb-4">Verwendungszwecke</h2>
          <p className="text-muted-foreground mb-4">
            Die über das Kontaktformular übermittelten Daten werden ausschließlich verwendet, um Ihre Anfrage zu
            beantworten: Auskünfte über die Studiengänge, die Zulassung oder jede andere an die Einrichtung
            gerichtete Frage. Sie werden weder verkauft noch übertragen noch zu Werbezwecken verwendet.
          </p>

          <h2 className="text-2xl font-bold text-primary mt-6 mb-4">Aufbewahrung und Sicherheit</h2>
          <p className="text-muted-foreground mb-4">
            Ihre Daten werden für die Dauer aufbewahrt, die für die Bearbeitung Ihrer Anfrage erforderlich ist.
            Angemessene technische und organisatorische Maßnahmen werden ergriffen, um sie vor unbefugtem Zugriff,
            unbefugter Veränderung oder unbefugter Offenlegung zu schützen.
          </p>

          <h2 className="text-2xl font-bold text-primary mt-6 mb-4">Ihre Rechte</h2>
          <p className="text-muted-foreground mb-4">
            Gemäß den in Mali geltenden Vorschriften verfügen Sie über ein Recht auf Auskunft, Berichtigung und
            Löschung der Sie betreffenden Daten. Um diese Rechte auszuüben, richten Sie Ihre Anfrage an +223 78
            14 14 88 oder an abs.mail1290@gmail.com; Ihr Anliegen wird so schnell wie möglich bearbeitet.
          </p>

          <h2 className="text-2xl font-bold text-primary mt-6 mb-4">Anwendbares Recht</h2>
          <p className="text-muted-foreground mb-4">
            Die vorliegende Richtlinie unterliegt dem malischen Recht. Sie kann periodisch aktualisiert werden; wir
            laden Sie ein, diese Seite regelmäßig zu konsultieren.
          </p>
        </CardContent>
      </Card>
    </div>
  )
}
