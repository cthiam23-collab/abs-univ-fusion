"use client"

import * as React from "react"
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion"
import type { FaqItem } from "@/lib/faq"

/**
 * Accordéon des questions fréquentes.
 *
 * Une recherche renvoie vers /faq#frais-scolarite : l'ancre est respectée mais
 * Radix laisse la réponse repliée. On ouvre donc l'élément visé par le hash,
 * y compris quand la navigation reste sur /faq et ne remonte pas la page.
 */
export function FaqAccordion({ items }: { items: FaqItem[] }) {
  const [openItem, setOpenItem] = React.useState<string | undefined>(undefined)

  React.useEffect(() => {
    const openFromHash = () => {
      const id = decodeURIComponent(window.location.hash.slice(1))
      if (id && items.some((item) => item.id === id)) setOpenItem(id)
    }

    openFromHash()
    window.addEventListener("hashchange", openFromHash)
    return () => window.removeEventListener("hashchange", openFromHash)
  }, [items])

  return (
    <Accordion
      type="single"
      collapsible
      value={openItem}
      onValueChange={(value) => setOpenItem(value || undefined)}
      className="w-full"
    >
      {items.map((item) => (
        <AccordionItem key={item.id} id={item.id} value={item.id} className="scroll-mt-24">
          <AccordionTrigger className="text-left font-semibold text-blue-900 hover:text-blue-700 hover:no-underline">
            {item.question}
          </AccordionTrigger>
          <AccordionContent className="text-slate-600">{item.answer}</AccordionContent>
        </AccordionItem>
      ))}
    </Accordion>
  )
}
