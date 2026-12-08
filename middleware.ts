import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"
import { DEFAULT_LOCALE, LOCALES } from "@/lib/i18n"

/**
 * La langue du document est celle de l'arbre visité, pas celle du cookie
 * abs-language : le HTML servi par /ar doit porter lang="ar" dir="rtl" avant
 * toute hydratation. Le cookie ne sert plus qu'au sélecteur de libellés côté
 * client — il ne doit pas décider de la langue déclarée.
 */
export function middleware(request: NextRequest) {
  const segment = request.nextUrl.pathname.split("/")[1]
  const locale = (LOCALES as readonly string[]).includes(segment) ? segment : DEFAULT_LOCALE

  const headers = new Headers(request.headers)
  headers.set("x-abs-locale", locale)

  return NextResponse.next({ request: { headers } })
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico).*)"],
}
