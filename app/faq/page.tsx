import type { Metadata } from "next"
import Link from "next/link"
import { buildMetadata } from "@/lib/seo"
import { FaqJsonLd } from "@/components/seo-jsonld"
import { FAQS } from "@/lib/faq"
import { MessageCircleQuestion, ArrowRight } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { FaqAccordion } from "@/components/faq-accordion"

export const metadata: Metadata = buildMetadata({
  title: "Foire aux questions | ABS",
  description:
    "Réponses aux questions fréquentes sur ABS — African Business School : localisation, formations, admissions, frais, bourses, langues, stages et contacts officiels à Bamako.",
  path: "/faq",
})


export default function FaqPage() {
  return (
    <div className="min-h-screen bg-white">
      {/* Données structurées FAQPage — document V3, §12 */}
      <FaqJsonLd items={FAQS} />
      {/* Hero */}
      <section className="bg-gradient-to-br from-blue-950 via-blue-900 to-blue-700 py-20 text-white">
        <div className="container mx-auto px-4">
          <Badge className="mb-4 border border-cyan-400/40 bg-cyan-400/10 text-cyan-400">
            <MessageCircleQuestion className="mr-1 h-3.5 w-3.5" />
            FAQ
          </Badge>
          <h1 className="max-w-3xl text-4xl font-bold leading-tight sm:text-5xl">
            Foire aux questions
          </h1>
          <p className="mt-4 max-w-2xl text-lg text-blue-100">
            Les réponses aux questions les plus fréquemment posées sur ABS — African Business School: localisation, formations, admissions, frais, langues, stages et contacts.
          </p>
        </div>
      </section>

      {/* Questions / réponses — document V3, §12 */}
      <section className="container mx-auto px-4 py-16">
        <div className="mx-auto max-w-3xl">
          <FaqAccordion items={FAQS} />

          <div className="mt-10 rounded-xl border border-slate-200 bg-slate-50 p-6 text-center">
            <h2 className="mb-2 text-lg font-bold text-blue-900">Vous n&apos;avez pas trouvé votre réponse ?</h2>
            <p className="mb-4 text-sm text-slate-600">
              Consultez la page Contact pour les coordonnées officielles ou utilisez le formulaire
              « Être recontacté » : l&apos;équipe administrative vous répondra dans les meilleurs
              délais.
            </p>
            <Button asChild className="bg-blue-700 text-white hover:bg-blue-900">
              <Link href="/contact">
                Contacter ABS
                <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
          </div>
        </div>
      </section>
    </div>
  )
}
