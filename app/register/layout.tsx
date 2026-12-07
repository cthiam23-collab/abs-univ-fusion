import type { Metadata } from "next"

/** Page utilitaire (formulaire d'inscription) : jamais indexée. */
export const metadata: Metadata = {
  title: "Inscription | ABS — African Business School",
  robots: { index: false, follow: true },
}

export default function RegisterLayout({ children }: { children: React.ReactNode }) {
  return children
}
