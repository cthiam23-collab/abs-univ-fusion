import { Card, CardContent } from "@/components/ui/card"
import type { Metadata } from "next"
import { buildMetadata } from "@/lib/seo"


export const metadata: Metadata = buildMetadata({
  title: "Cookie Policy | ABS",
  description: "Cookie management policy of the ABS — African Business School website.",
  path: "/cookie-policy",
  locale: "en",
})

export default function CookiePolicyPage() {
  return (
    <div className="container mx-auto px-4 py-12">
      <h1 className="text-4xl font-bold text-primary mb-8">Cookie policy</h1>

      <Card>
        <CardContent className="p-6">
          <p className="text-muted-foreground mb-4">
            This cookie policy explains how the ABS — African Business School website uses cookies during your
            visit, and the means available to you to control them.
          </p>

          <h2 className="text-2xl font-bold text-primary mt-6 mb-4">Site publisher</h2>
          <p className="text-muted-foreground mb-4">
            ABS — African Business School, Hamdallaye ACI 2000, Rue 338, Porte 06, Bamako, Mali. Telephone:
            +223 78 14 14 88. Email: abs.mail1290@gmail.com.
          </p>

          <h2 className="text-2xl font-bold text-primary mt-6 mb-4">What is a cookie?</h2>
          <p className="text-muted-foreground mb-4">
            A cookie is a small data file stored on your computer or mobile device when you visit a website. Among other
            things, it allows the site to remember information about your visit.
          </p>

          <h2 className="text-2xl font-bold text-primary mt-6 mb-4">Cookies used on this site</h2>
          <p className="text-muted-foreground mb-4">
            This site uses a single functional cookie: the <strong>abs-language</strong> cookie. It records your
            language choice so that the site displays in the selected language on your subsequent visits. This cookie is
            kept for a period of one year. It contains no personally identifiable data and is never shared with third
            parties.
          </p>
          <p className="text-muted-foreground mb-4">
            This site uses no advertising cookies and no statistical tracking cookies. Contact form data (name, phone
            number or email, message) is transmitted by you at the time of sending and is not stored by cookies.
          </p>

          <h2 className="text-2xl font-bold text-primary mt-6 mb-4">How to manage cookies?</h2>
          <p className="text-muted-foreground mb-4">
            You can delete or block the abs-language cookie at any time via your browser settings. If you do, your
            language choice will no longer be remembered and you will need to select it at each visit. Browsing the site
            remains possible without this cookie.
          </p>

          <h2 className="text-2xl font-bold text-primary mt-6 mb-4">Changes to this policy</h2>
          <p className="text-muted-foreground mb-4">
            This policy may be amended to reflect changes to the site. We invite you to review it regularly. Any
            significant change will be reflected on this page.
          </p>

          <p className="text-muted-foreground mt-6">
            For any question about this policy, contact us at +223 78 14 14 88 or at
            abs.mail1290@gmail.com.
          </p>
        </CardContent>
      </Card>
    </div>
  )
}
