import { Card, CardContent } from "@/components/ui/card"
import type { Metadata } from "next"
import { buildMetadata } from "@/lib/seo"


export const metadata: Metadata = buildMetadata({
  title: "Cookie-Richtlinie | ABS",
  description: "Cookie-Richtlinie der Website der ABS — African Business School: eingesetzte Cookies und Ihre Kontrollmöglichkeiten.",
  path: "/cookie-policy",
  locale: "de",
})

export default function CookiePolicyPage() {
  return (
    <div className="container mx-auto px-4 py-12">
      <h1 className="text-4xl font-bold text-primary mb-8">Cookie-Richtlinie</h1>

      <Card>
        <CardContent className="p-6">
          <p className="text-muted-foreground mb-4">
            Die vorliegende Cookie-Richtlinie erläutert, wie die Website der ABS — African Business School
            bei Ihrem Besuch Cookies einsetzt, sowie die Möglichkeiten, die Ihnen zu deren Kontrolle zur Verfügung
            stehen.
          </p>

          <h2 className="text-2xl font-bold text-primary mt-6 mb-4">Herausgeber der Website</h2>
          <p className="text-muted-foreground mb-4">
            ABS — African Business School, Hamdallaye ACI 2000, Rue 338, Porte 06, Bamako, Mali. Telefon:
            +223 78 14 14 88. E-Mail: abs.mail1290@gmail.com.
          </p>

          <h2 className="text-2xl font-bold text-primary mt-6 mb-4">Was ist ein Cookie?</h2>
          <p className="text-muted-foreground mb-4">
            Ein Cookie ist eine kleine Datendatei, die beim Besuch einer Website auf Ihrem Computer oder Mobilgerät
            abgelegt wird. Sie ermöglicht der Website unter anderem, Informationen über Ihren Besuch zu speichern.
          </p>

          <h2 className="text-2xl font-bold text-primary mt-6 mb-4">Auf dieser Website eingesetzte Cookies</h2>
          <p className="text-muted-foreground mb-4">
            Diese Website verwendet ein einziges funktionales Cookie: das Cookie <strong>abs-language</strong>. Es
            speichert Ihre Sprachwahl, damit die Website bei Ihren späteren Besuchen in der ausgewählten Sprache
            angezeigt wird. Dieses Cookie wird für die Dauer eines Jahres gespeichert. Es enthält keine
            personenbezogenen identifizierbaren Daten und wird niemals an Dritte übermittelt.
          </p>
          <p className="text-muted-foreground mb-4">
            Diese Website verwendet keine Werbe-Cookies und keine statistischen Tracking-Cookies. Die Daten des
            Kontaktformulars (Name, Telefonnummer oder E-Mail-Adresse, Nachricht) übermitteln Sie selbst beim
            Absenden und sie werden nicht durch Cookies gespeichert.
          </p>

          <h2 className="text-2xl font-bold text-primary mt-6 mb-4">Wie kann man Cookies verwalten?</h2>
          <p className="text-muted-foreground mb-4">
            Sie können das Cookie abs-language jederzeit über die Einstellungen Ihres Browsers löschen oder
            blockieren. In diesem Fall wird Ihre Sprachwahl nicht mehr gespeichert und Sie müssen sie bei jedem
            Besuch neu auswählen. Die Navigation auf der Website bleibt auch ohne dieses Cookie möglich.
          </p>

          <h2 className="text-2xl font-bold text-primary mt-6 mb-4">Änderung dieser Richtlinie</h2>
          <p className="text-muted-foreground mb-4">
            Die vorliegende Richtlinie kann geändert werden, um die Weiterentwicklung der Website widerzuspiegeln.
            Wir laden Sie ein, sie regelmäßig zu konsultieren. Jede wesentliche Änderung wird auf dieser Seite
            ausgewiesen.
          </p>

          <p className="text-muted-foreground mt-6">
            Bei Fragen zu dieser Richtlinie kontaktieren Sie uns unter +223 78 14 14 88 oder unter
            abs.mail1290@gmail.com.
          </p>
        </CardContent>
      </Card>
    </div>
  )
}
