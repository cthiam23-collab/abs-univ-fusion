import type React from "react"
import type { Metadata } from "next"
import { headers } from "next/headers"
import { Inter } from "next/font/google"
import "./globals.css"
import { SiteHeader } from "@/components/site-header"
import { SiteFooter } from "@/components/site-footer"
import { SeoJsonLd } from "@/components/seo-jsonld"
import { Providers } from "@/components/providers/providers"
import { DEFAULT_LOCALE, LOCALES, type Locale } from "@/lib/i18n"
import { OG_IMAGE, SITE_NAME, SITE_URL } from "@/lib/seo"

const inter = Inter({ subsets: ["latin"] })

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  // Titre par défaut uniquement : les pages définissent des titres absolus conformes au §15 SEO.
  title: "ABS | African Business School à Bamako",
  description:
    "Découvrez ABS — African Business School à Bamako : formations, pédagogie, admissions et informations pratiques.",
  applicationName: SITE_NAME,
  authors: [{ name: SITE_NAME, url: SITE_URL }],
  // /icon.png n'existait pas : le favicon répondait 404 sur toutes les pages.
  icons: {
    icon: [
      { url: "/icon.svg", type: "image/svg+xml" },
      { url: "/icon-light-32x32.png", sizes: "32x32", type: "image/png" },
      { url: "/icon-dark-32x32.png", sizes: "32x32", type: "image/png" },
    ],
    shortcut: "/icon.svg",
    apple: "/apple-icon.png",
  },
  manifest: "/manifest.webmanifest",
  openGraph: {
    type: "website",
    siteName: SITE_NAME,
    locale: "fr_FR",
    images: [OG_IMAGE],
  },
  twitter: { card: "summary_large_image" },
  robots: { index: true, follow: true },
}

/**
 * La langue déclarée par <html> est celle de l'URL, transmise par le middleware
 * dans x-abs-locale : /ar rend lang="ar" dir="rtl", /de rend lang="de". Le
 * cookie abs-language ne décide plus de lang/dir — une préférence enregistrée
 * ne peut donc plus faire déclarer arabe une page anglaise, ni faire partir
 * /ar de gauche à droite avant l'hydratation.
 */
function readLocale(value: string | undefined): Locale {
  return LOCALES.find((locale) => locale === value) ?? DEFAULT_LOCALE
}

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const locale = readLocale((await headers()).get("x-abs-locale") ?? undefined)

  return (
    <html lang={locale} dir={locale === "ar" ? "rtl" : "ltr"} suppressHydrationWarning>
      <body className={inter.className}>
        <SeoJsonLd />
        <Providers>
          <div className="flex min-h-screen flex-col">
            <SiteHeader />
            <main className="flex-1">{children}</main>
            <SiteFooter />
          </div>
        </Providers>
      </body>
    </html>
  )
}
