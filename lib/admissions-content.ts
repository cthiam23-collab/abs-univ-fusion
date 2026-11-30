/**
 * Contenu de la page /admissions lu par la page elle-même et par la recherche
 * globale. Chaque étape porte un `id` qui sert d'ancre (/admissions#dossier).
 */

export type AdmissionStep = {
  id: string
  title: string
  text: string
}

export const ADMISSION_STEPS: AdmissionStep[] = [
  {
    id: "formations-ouvertes",
    title: "Découvrir les formations ouvertes",
    text: "Consulter l'offre de formation de l'ABS et identifier le programme souhaité (Licence ou Master), en vérifiant que le parcours est effectivement ouvert aux admissions pour la rentrée académique concernée.",
  },
  {
    id: "conditions",
    title: "Se renseigner sur les conditions d'admission",
    text: "Prendre contact avec le Service de la Scolarité et des Admissions afin de vérifier les conditions d'accès, les prérequis académiques, les frais de formation et la liste officielle des pièces à fournir.",
  },
  {
    id: "dossier",
    title: "Constituer et déposer son dossier de candidature",
    text: "Rassembler les documents requis et soumettre le dossier de candidature auprès de l'administration de l'ABS, conformément aux modalités et aux délais communiqués.",
  },
  {
    id: "suivi",
    title: "Étudier et suivre sa candidature",
    text: "L'administration procède à la vérification des pièces et à l'examen du dossier académique. Le candidat reste disponible pour fournir tout document complémentaire ou toute information nécessaire à l'instruction de sa demande.",
  },
  {
    id: "decision",
    title: "Recevoir la décision d'admission et finaliser son inscription",
    text: "Après notification de la décision d'admission, le candidat retenu accomplit les formalités administratives et financières : paiement des frais requis, validation de son inscription et retrait des documents administratifs correspondants.",
  },
  {
    id: "rentree",
    title: "Préparer sa rentrée et intégrer la communauté ABS",
    text: "Après confirmation de son inscription, le nouvel étudiant reçoit les informations relatives à la rentrée académique, au calendrier des cours, à l'organisation pédagogique, au règlement intérieur, à l'uniforme et aux activités d'intégration.",
  },
]

/** Tableau officiel des frais de formation — année académique 2026–2027. */
export const ADMISSION_FEES: { label: string; amount: string }[] = [
  { label: "Licence (L1, L2, L3)", amount: "1 025 000 FCFA" },
  { label: "Master (M1, M2)", amount: "1 500 000 FCFA" },
  { label: "Frais d'ouverture de dossier", amount: "15 000 FCFA" },
]
