/**
 * Contenu indexé par la recherche globale, au-delà des libellés de navigation.
 *
 * Les fiches Masters (lib/masters-data.ts) et les questions fréquentes
 * (lib/faq.ts) portent les mots que les visiteurs cherchent réellement :
 * frais, bourses, stages, débouchés, modules. On n'en garde qu'un résumé et des
 * mots-clés : l'index reste léger, et il est recalculé à la demande plutôt que
 * recopié, donc il ne peut pas diverger des pages.
 */

import { ADMISSION_FEES, ADMISSION_STEPS } from "@/lib/admissions-content"
import { FAQS } from "@/lib/faq"
import { mastersData } from "@/lib/masters-data"
import { mastersI18n } from "@/lib/masters-data-i18n"

export type ContentEntry = {
  id: string
  kind: "program" | "faq" | "admission"
  title: string
  summary: string
  keywords: string[]
  href: string
}

export function buildSearchContent(): ContentEntry[] {
  const programs = Object.entries(mastersData).map(([slug, program]) => {
    const english = mastersI18n.en[slug]

    return {
      id: `program:${slug}`,
      kind: "program" as const,
      title: program.title,
      summary: program.tagline,
      keywords: [
        program.code,
        program.duration,
        // Un visiteur anglophone cherche « corporate finance », pas « finance d'entreprise ».
        ...(english ? [english.title, english.tagline] : []),
        ...program.skills,
        ...program.courses.map((course) => course.title),
        ...program.careers,
        // Les intitulés des sections de la fiche : « débouchés », « modules »…
        "débouchés",
        "métiers",
        "carrières",
        "modules",
      ],
      href: `/programs/masters/${slug}`,
    }
  })

  const faqs = FAQS.map((faq) => ({
    id: `faq:${faq.id}`,
    kind: "faq" as const,
    title: faq.question,
    summary: faq.answer,
    keywords: [],
    href: `/faq#${faq.id}`,
  }))

  const admissions: ContentEntry[] = [
    {
      id: "admission:frais",
      kind: "admission",
      title: "Frais de scolarité et de formation",
      summary: ADMISSION_FEES.map((fee) => `${fee.label} : ${fee.amount}`).join(" · "),
      keywords: ["frais", "scolarite", "paiement", "tarifs", "inscription"],
      href: "/admissions#frais",
    },
    ...ADMISSION_STEPS.map((step) => ({
      id: `admission:${step.id}`,
      kind: "admission" as const,
      title: step.title,
      summary: step.text,
      keywords: ["admission", "candidature", "inscription", "dossier"],
      href: `/admissions#${step.id}`,
    })),
  ]

  return [...programs, ...faqs, ...admissions]
}
