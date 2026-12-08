"use client"

import { useEffect } from "react"
import { useLanguage } from "@/contexts/language-context"

/**
 * Synchronise le contexte de langue avec la locale de l'arbre visité
 * (ex. /en/... → chrome en anglais) au montage de la page.
 *
 * syncLanguage, pas setLanguage : la page ne doit ni écrire le cookie
 * abs-language (réservé au sélecteur) ni reposer lang/dir, que le serveur a
 * déjà rendus depuis l'URL.
 */
export function LocaleSync({ locale }: { locale: "en" | "es" | "de" | "ar" }) {
  const { language, syncLanguage } = useLanguage()

  useEffect(() => {
    if (language !== locale) syncLanguage(locale)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [locale])

  return null
}
