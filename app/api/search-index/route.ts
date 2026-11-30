import { NextResponse } from "next/server"
import { buildSearchContent } from "@/lib/site-search-content"

/**
 * Index de recherche du contenu (formations, FAQ, admissions), chargé une fois
 * par session par la boîte de recherche.
 *
 * Pas de cache navigateur : l'index est petit (une vingtaine de Ko) et doit
 * suivre les déploiements, sinon un visiteur garde pendant une heure des liens
 * vers des ancres qui viennent de changer.
 */
export function GET() {
  return NextResponse.json({ entries: buildSearchContent() }, { headers: { "Cache-Control": "no-store" } })
}
