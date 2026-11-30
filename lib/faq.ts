/**
 * Questions fréquentes de l'ABS — document V3, §12.
 *
 * Source unique : la page /faq les affiche et la recherche globale les indexe.
 * L'`id` sert d'ancre (/faq#bourses) pour ouvrir directement la bonne réponse.
 */

export type FaqItem = {
  id: string
  question: string
  answer: string
}

export const FAQS: FaqItem[] = [
  {
    id: "localisation",
    question: "Où se trouve ABS ?",
    answer:
      "ABS — African Business School est située à Hamdallaye ACI 2000, Rue 338, Porte 06, à Bamako, au Mali.",
  },
  {
    id: "formations-ouvertes",
    question: "Comment connaître les formations ouvertes cette année ?",
    answer:
      "Consultez le catalogue de la rentrée ou contactez l'administration. Les parcours affichés doivent être ceux effectivement ouverts pour l'année académique concernée.",
  },
  {
    id: "candidature",
    question: "Comment candidater ?",
    answer:
      "Contactez l'administration afin de vérifier les conditions d'accès, la liste officielle des pièces et les modalités de dépôt du dossier.",
  },
  {
    id: "frais-scolarite",
    question: "Quels sont les frais de scolarité ?",
    answer:
      "Les frais varient selon le programme et l'année académique. Consultez le barème officiel daté ou demandez confirmation à l'administration avant tout paiement.",
  },
  {
    id: "bourses",
    question: "ABS propose-t-elle des bourses ?",
    answer:
      "Les possibilités de bourses ou de réduction, lorsqu'elles existent, sont annoncées avec leurs critères et leur période de validité. Elles ne sont acquises qu'après décision officielle.",
  },
  {
    id: "pratique",
    question: "Les cours comprennent-ils de la pratique ?",
    answer:
      "L'approche pédagogique vise à associer les connaissances à des applications, projets et mises en situation selon les formations. Les modalités exactes figurent dans la maquette de chaque parcours.",
  },
  {
    id: "anglais",
    question: "L'anglais est-il enseigné ?",
    answer:
      "L'anglais est prévu comme compétence transversale dans l'orientation pédagogique de ABS. Les volumes et modalités par semestre doivent être confirmés dans la maquette officielle.",
  },
  {
    id: "espagnol",
    question: "L'espagnol est-il proposé ?",
    answer:
      "L'espagnol est envisagé comme langue complémentaire pour Relations et Affaires Internationales. Son organisation exacte doit être confirmée par l'administration.",
  },
  {
    id: "stages",
    question: "Les stages sont-ils garantis ?",
    answer:
      "Les stages et immersions dépendent des exigences de la formation, des modalités définies et des possibilités d'accueil. ABS ne doit pas promettre un placement automatique.",
  },
  {
    id: "attestation",
    question: "Comment obtenir une attestation ou un document administratif ?",
    answer:
      "Adressez votre demande à l'administration par les canaux officiels et indiquez clairement le document demandé ainsi que les informations nécessaires à son traitement.",
  },
  {
    id: "contact",
    question: "Comment contacter ABS ?",
    answer:
      "Appelez le +223 78 14 14 88, écrivez à abs.mail1290@gmail.com ou utilisez le formulaire de contact du site.",
  },
]
