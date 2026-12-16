import { Card, CardContent } from "@/components/ui/card"
import type { Metadata } from "next"
import { buildMetadata } from "@/lib/seo"


export const metadata: Metadata = buildMetadata({
  title: "Política de privacidad | ABS",
  description: "Política de privacidad y de protección de datos personales del sitio de ABS — African Business School.",
  path: "/privacy-policy",
  locale: "es",
})

export default function PrivacyPolicyPage() {
  return (
    <div className="container mx-auto px-4 py-12">
      <h1 className="text-4xl font-bold text-primary mb-8">Política de privacidad</h1>

      <Card>
        <CardContent className="p-6">
          <p className="text-muted-foreground mb-4">
            ABS — African Business School concede gran importancia a la protección de sus datos personales. La
            presente política describe los datos recopilados a través de este sitio y la manera en que se utilizan.
          </p>

          <h2 className="text-2xl font-bold text-primary mt-6 mb-4">Responsable del tratamiento</h2>
          <p className="text-muted-foreground mb-4">
            ABS — African Business School, Hamdallaye ACI 2000, Rue 338, Porte 06, Bamako, Mali. Teléfono:
            +223 78 14 14 88. Correo electrónico: abs.mail1290@gmail.com.
          </p>

          <h2 className="text-2xl font-bold text-primary mt-6 mb-4">Datos recopilados</h2>
          <p className="text-muted-foreground mb-4">
            Este sitio no realiza ninguna recopilación automática de datos personales. Los únicos datos recopilados son
            los que usted decide transmitirnos a través del formulario de contacto: su nombre, su número de teléfono o
            su dirección de correo electrónico, y su mensaje.
          </p>
          <p className="text-muted-foreground mb-4">
            El sitio utiliza además una única cookie funcional, <strong>abs-language</strong>, que registra su elección
            de idioma durante un año. No contiene ningún dato personal y no es objeto de ningún tipo de
            compartición.
          </p>

          <h2 className="text-2xl font-bold text-primary mt-6 mb-4">Finalidades de la utilización</h2>
          <p className="text-muted-foreground mb-4">
            Los datos transmitidos a través del formulario de contacto se utilizan exclusivamente para responder a su
            solicitud: informaciones sobre las formaciones, admisión, o cualquier otra pregunta dirigida al
            establecimiento. No se venden, ni se ceden, ni se utilizan con fines publicitarios.
          </p>

          <h2 className="text-2xl font-bold text-primary mt-6 mb-4">Conservación y seguridad</h2>
          <p className="text-muted-foreground mb-4">
            Sus datos se conservan durante el tiempo necesario para el tratamiento de su solicitud. Se implementan
            medidas técnicas y organizativas razonables para protegerlos contra todo acceso, alteración o divulgación
            no autorizados.
          </p>

          <h2 className="text-2xl font-bold text-primary mt-6 mb-4">Sus derechos</h2>
          <p className="text-muted-foreground mb-4">
            De conformidad con la normativa aplicable en Mali, usted dispone de un derecho de acceso, de
            rectificación y de supresión de los datos que le conciernen. Para ejercer estos derechos, dirija su
            solicitud al +223 78 14 14 88 o a abs.mail1290@gmail.com; su petición será tratada en el menor plazo
            posible.
          </p>

          <h2 className="text-2xl font-bold text-primary mt-6 mb-4">Derecho aplicable</h2>
          <p className="text-muted-foreground mb-4">
            La presente política se rige por el derecho maliense. Puede ser actualizada periódicamente; le invitamos a
            consultar regularmente esta página.
          </p>
        </CardContent>
      </Card>
    </div>
  )
}
