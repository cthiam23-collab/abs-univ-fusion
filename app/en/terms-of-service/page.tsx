import { Card, CardContent } from "@/components/ui/card"
import type { Metadata } from "next"
import { buildMetadata } from "@/lib/seo"


export const metadata: Metadata = buildMetadata({
  title: "Terms of Use | ABS",
  description: "Terms of use of the official ABS — African Business School website.",
  path: "/terms-of-service",
  locale: "en",
})

export default function TermsOfServicePage() {
  return (
    <div className="container mx-auto px-4 py-12">
      <h1 className="text-4xl font-bold text-primary mb-8">Terms of use</h1>

      <Card>
        <CardContent className="p-6">
          <p className="text-muted-foreground mb-4">
            Welcome to the official website of ABS — African Business School. By accessing this site, you
            accept these terms of use.
          </p>

          <h2 className="text-2xl font-bold text-primary mt-6 mb-4">1. Site publisher</h2>
          <p className="text-muted-foreground mb-4">
            The site is published by ABS — African Business School, a private higher education institution
            located at Hamdallaye ACI 2000, Rue 338, Porte 06, Bamako, Mali. Contact: +223 78 14 14 88 /
            abs.mail1290@gmail.com.
          </p>

          <h2 className="text-2xl font-bold text-primary mt-6 mb-4">2. Use of the site</h2>
          <p className="text-muted-foreground mb-4">
            You agree to use this site for lawful purposes only and in a way that does not infringe the rights of
            others or hinder the site&apos;s use by other visitors. The information published on this site is provided
            for guidance purposes; for any question about admission, programmes or arrangements, please contact the
            administration.
          </p>

          <h2 className="text-2xl font-bold text-primary mt-6 mb-4">3. Intellectual property</h2>
          <p className="text-muted-foreground mb-4">
            All content on the site (texts, images, logos, graphic elements) is the property of ABS — African Business Schoolor is used with the authorisation of its owners. Any reproduction, distribution or use
            of this content without prior written authorisation is prohibited, subject to the exceptions provided for
            by applicable law.
          </p>

          <h2 className="text-2xl font-bold text-primary mt-6 mb-4">4. Limitation of liability</h2>
          <p className="text-muted-foreground mb-4">
            ABS — African Business School strives to ensure the accuracy of the information published but cannot
            be held responsible for errors, omissions or the temporary unavailability of the site. The school cannot be
            held responsible for direct or indirect damage resulting from the use of the site.
          </p>

          <h2 className="text-2xl font-bold text-primary mt-6 mb-4">5. Personal data and cookies</h2>
          <p className="text-muted-foreground mb-4">
            Data transmitted via the contact form is used only to respond to requests. The site uses a single
            functional cookie (abs-language) intended to remember your language choice. For more details, see our
            privacy policy and our cookie policy.
          </p>

          <h2 className="text-2xl font-bold text-primary mt-6 mb-4">6. Applicable law and changes to these terms</h2>
          <p className="text-muted-foreground mb-4">
            These terms are governed by Malian law. We reserve the right to amend them at any time; continued use of
            the site after the publication of changes constitutes acceptance of the new terms.
          </p>

          <p className="text-muted-foreground mt-6">
            For any question about these terms, contact us at +223 78 14 14 88 or at
            abs.mail1290@gmail.com.
          </p>
        </CardContent>
      </Card>
    </div>
  )
}
