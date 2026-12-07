import type { Metadata } from "next"

/**
 * Écran de connexion : page utilitaire, sans contenu éditorial. Le layout
 * racine déclare `robots: index, follow` pour tout le site ; sans cette
 * surcharge, /login était indexable et une recherche « ABS » pouvait y mener
 * au lieu de l'accueil. `follow` reste vrai : les liens vers l'accueil et le
 * mot de passe oublié continuent de transmettre leur signal.
 */
export const metadata: Metadata = {
  title: "Connexion | ABS — African Business School",
  description:
    "Connexion au portail de l'African Business School (ABS) : étudiants, personnel, parents et administrateurs.",
  robots: { index: false, follow: true },
}

export default function LoginLayout({ children }: { children: React.ReactNode }) {
  return children
}
