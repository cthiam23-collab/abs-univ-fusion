/**
 * Pack SAP (GDDDM) — texte repris tel quel du corpus publié sur l'e-campus
 * (content/pages/sap-pack-2026-12.json, catégorie ILIAS 410, pages 411–415).
 *
 * La copie locale est `data/sap-pack-2026-12.json`. Ne pas la réécrire ici :
 * les pages du site doivent dire exactement ce que dit la page e-campus, donc
 * le texte est importé du JSON et non recopié dans le composant.
 */

import raw from "@/data/sap-pack-2026-12.json"
import rawEn from "@/data/sap-pack-2026-12.en.json"

export const SAP_MODULE_CODES = ["mm", "sd", "fi", "co", "ibp"] as const
export type SapModuleCode = (typeof SAP_MODULE_CODES)[number]

/** Une section du bloc 4. GDDDM (titre numéroté + lignes). */
export type SapDeepDiveSection = { title: string; lines: string[] }

/** Référence bibliographique : [éditeur, titre, url]. */
export type SapReference = [string, string, string]

export type SapModule = {
  code: SapModuleCode
  level: string
  title: string
  presentation: string
  prerequis: string
  objectives: string[]
  gdddm: SapDeepDiveSection[]
  note: string
  biblio: SapReference[]
}

type SapCourseRecord = Omit<SapModule, "code">

type SapCorpus = { courses: Record<SapModuleCode, SapCourseRecord> }

const courses = (raw as unknown as SapCorpus).courses
const coursesEn = (rawEn as unknown as SapCorpus).courses

/** Les cinq modules du pack, dans l'ordre MM, SD, FI, CO, IBP (texte français, source e-campus). */
export const SAP_MODULES: SapModule[] = SAP_MODULE_CODES.map((code) => ({
  code,
  ...courses[code],
}))

/** Traduction anglaise des cinq modules (data/sap-pack-2026-12.en.json). */
export const SAP_MODULES_EN: SapModule[] = SAP_MODULE_CODES.map((code) => ({
  code,
  ...coursesEn[code],
}))

export function getSapModule(code: string, lang: "fr" | "en" = "fr"): SapModule | undefined {
  const modules = lang === "en" ? SAP_MODULES_EN : SAP_MODULES
  return modules.find((module) => module.code === code)
}

/**
 * Lien direct vers la catégorie du pack sur l'e-campus de l'ABS (ILIAS ref 410,
 * « SAP — Pack de cours »). Vérifié le 15 décembre 2026 : sans compte, le lien
 * répond 200 après redirections et ouvre la page « SAP — Pack de cours ».
 * Le client ILIAS est `default` ; `goto.php?target=cat_410` l'utilise déjà.
 */
export const ECAMPUS_PACK_URL =
  "https://www.ecampus.abs-univ.com/goto.php?target=cat_410&client_id=default"

/** Nom français de l'offre sur le site : le « Training Consultant Course » demandé par la Direction. */
export const SAP_OFFER_LABEL = "Formation consultant"

/** Libellé anglais de la même offre (pages /en du pack). */
export const SAP_OFFER_LABEL_EN = "Training Consultant Course"
