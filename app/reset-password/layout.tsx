import type { Metadata } from "next"

/** Page utilitaire (choix d'un nouveau mot de passe) : jamais indexée. */
export const metadata: Metadata = {
  title: "Nouveau mot de passe | ABS — African Business School",
  robots: { index: false, follow: true },
}

export default function ResetPasswordLayout({ children }: { children: React.ReactNode }) {
  return children
}
