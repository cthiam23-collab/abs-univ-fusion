import type { Metadata } from "next"

/** Page utilitaire (réinitialisation du mot de passe) : jamais indexée. */
export const metadata: Metadata = {
  title: "Mot de passe oublié | ABS — African Business School",
  robots: { index: false, follow: true },
}

export default function ForgotPasswordLayout({ children }: { children: React.ReactNode }) {
  return children
}
