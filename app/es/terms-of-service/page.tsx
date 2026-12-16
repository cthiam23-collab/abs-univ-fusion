import { Card, CardContent } from "@/components/ui/card"
import type { Metadata } from "next"
import { buildMetadata } from "@/lib/seo"


export const metadata: Metadata = buildMetadata({
  title: "Condiciones de uso | ABS",
  description: "Condiciones de uso del sitio oficial de ABS — African Business School.",
  path: "/terms-of-service",
  locale: "es",
})

export default function TermsOfServicePage() {
  return (
    <div className="container mx-auto px-4 py-12">
      <h1 className="text-4xl font-bold text-primary mb-8">Condiciones de uso</h1>

      <Card>
        <CardContent className="p-6">
          <p className="text-muted-foreground mb-4">
            Bienvenido al sitio oficial de ABS — African Business School. Al acceder a este sitio, usted acepta
            las presentes condiciones de uso.
          </p>

          <h2 className="text-2xl font-bold text-primary mt-6 mb-4">1. Editor del sitio</h2>
          <p className="text-muted-foreground mb-4">
            El sitio es editado por ABS — African Business School, establecimiento privado de enseñanza
            superior situado en Hamdallaye ACI 2000, Rue 338, Porte 06, Bamako, Mali. Contacto: +223 78 14 14 88 /
            abs.mail1290@gmail.com.
          </p>

          <h2 className="text-2xl font-bold text-primary mt-6 mb-4">2. Utilización del sitio</h2>
          <p className="text-muted-foreground mb-4">
            Usted acepta utilizar este sitio con fines lícitos únicamente y de manera que no atente contra los derechos
            de otros ni impida la utilización del sitio por otros visitantes. Las informaciones publicadas en este
            sitio se facilitan a título indicativo; para cualquier cuestión de admisión, de programas o de
            modalidades, procede contactar a la administración.
          </p>

          <h2 className="text-2xl font-bold text-primary mt-6 mb-4">3. Propiedad intelectual</h2>
          <p className="text-muted-foreground mb-4">
            El conjunto de los contenidos del sitio (textos, imágenes, logotipos, elementos gráficos) es propiedad de
            ABS — African Business School o se utiliza con la autorización de sus titulares. Toda reproducción,
            difusión o utilización de estos contenidos sin autorización escrita previa está prohibida, salvo las
            excepciones previstas por el derecho aplicable.
          </p>

          <h2 className="text-2xl font-bold text-primary mt-6 mb-4">4. Limitación de responsabilidad</h2>
          <p className="text-muted-foreground mb-4">
            ABS — African Business School se esfuerza por garantizar la exactitud de las informaciones
            publicadas, pero no podría ser considerado responsable de los errores, omisiones o de la indisponibilidad
            temporal del sitio. La escuela no podrá ser considerada responsable de los daños directos o indirectos
            resultantes de la utilización del sitio.
          </p>

          <h2 className="text-2xl font-bold text-primary mt-6 mb-4">5. Datos personales y cookies</h2>
          <p className="text-muted-foreground mb-4">
            Los datos transmitidos a través del formulario de contacto se utilizan únicamente para responder a las
            solicitudes. El sitio utiliza una única cookie funcional (abs-language) destinada a memorizar su elección
            de idioma. Para más detalles, consulte nuestra política de privacidad y nuestra política de cookies.
          </p>

          <h2 className="text-2xl font-bold text-primary mt-6 mb-4">6. Derecho aplicable y modificación de las condiciones</h2>
          <p className="text-muted-foreground mb-4">
            Las presentes condiciones se someten al derecho maliense. Nos reservamos el derecho de modificarlas en
            cualquier momento; la continuación de la utilización del sitio tras la publicación de las modificaciones
            vale como aceptación de las nuevas condiciones.
          </p>

          <p className="text-muted-foreground mt-6">
            Para cualquier pregunta relativa a estas condiciones, contáctenos al +223 78 14 14 88 o a
            abs.mail1290@gmail.com.
          </p>
        </CardContent>
      </Card>
    </div>
  )
}
