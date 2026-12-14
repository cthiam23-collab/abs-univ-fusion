import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"
import { DEFAULT_LOCALE, LOCALES } from "@/lib/i18n"
import { masterSlugTarget } from "@/lib/master-slug-aliases"

/** /programs/masters/<slug>, avec ou sans préfixe de langue. */
const MASTER_FICHE = /^\/(?:(en|es|de|ar)\/)?programs\/masters\/([^/]+)\/?$/

/**
 * La langue du document est celle de l'arbre visité, pas celle du cookie
 * abs-language : le HTML servi par /ar doit porter lang="ar" dir="rtl" avant
 * toute hydratation. Le cookie ne sert plus qu'au sélecteur de libellés côté
 * client — il ne doit pas décider de la langue déclarée.
 */
export function middleware(request: NextRequest) {
  const { nextUrl } = request

  // Une variante de slug Master (apostrophe, accent, « et » inséré, faute de
  // frappe) renvoyait 404 dans chaque langue alors que la fiche existe :
  // redirection permanente vers le slug servi, même langue, mêmes paramètres.
  const fiche = MASTER_FICHE.exec(nextUrl.pathname)
  if (fiche) {
    const [, locale, rawSlug] = fiche
    let slug = rawSlug
    try {
      slug = decodeURIComponent(rawSlug)
    } catch {
      // Séquence d'échappement incomplète : on compare la forme brute.
    }
    const target = masterSlugTarget(slug)
    if (target && target !== slug) {
      const redirectTo = nextUrl.clone()
      redirectTo.pathname = `${locale ? `/${locale}` : ""}/programs/masters/${target}`
      return NextResponse.redirect(redirectTo, 308)
    }
  }

  const segment = request.nextUrl.pathname.split("/")[1]
  const locale = (LOCALES as readonly string[]).includes(segment) ? segment : DEFAULT_LOCALE

  const headers = new Headers(request.headers)
  headers.set("x-abs-locale", locale)

  return NextResponse.next({ request: { headers } })
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico).*)"],
}
