import Link from "next/link"
import { redirect } from "next/navigation"
import { getAdminSession, getSession } from "@/lib/session-server"
import { AdminShell } from "@/components/admin-portal/admin-shell"

/**
 * Porte du back-office.
 *
 * La coquille de navigation est un composant client (`AdminShell`) et ne peut
 * rien vérifier elle-même : ce layout rend le contrôle côté serveur, une fois
 * pour tout `/admin/**`. Avant lui, `/admin` répondait 200 avec les dernières
 * candidatures (références et noms) à un visiteur déconnecté, alors que
 * `/admin/admissions`, qui vérifiait, refusait l'accès.
 *
 * `getAdminSession()` lit la session maison en base et n'en renvoie une que si
 * son porteur a le rôle admin (les comptes désactivés sont déjà écartés par
 * `getSession()`) : c'est le même contrôle que `/admin/admissions` utilise, une
 * seule définition pour les deux.
 *
 * Un refus n'est pas toujours anonyme : un visiteur connecté non-admin voit la
 * même carte « Accès réservé » que sur admissions, tandis qu'un visiteur sans
 * session part vers `/login`. La seconde lecture ne se fait que dans ce cas, si
 * bien qu'un admin paie une seule requête.
 *
 * Pas de `loading.tsx` sous `/admin` : une frontière de route fait diffuser le
 * corps dans un conteneur caché qu'un `requestAnimationFrame` doit révéler, donc
 * un chargement dur dans un onglet qui ne peint pas reste vide. Garde :
 * `pnpm check:admin-loading`.
 */
export const dynamic = "force-dynamic"

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const admin = await getAdminSession()

  if (!admin) {
    // Distinguer « pas connecté » de « connecté sans le rôle » coûte une
    // seconde lecture, uniquement sur le chemin de refus.
    if (!(await getSession())) redirect("/login")

    return (
      <div className="mx-auto max-w-md mt-16">
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-blue-900 text-white font-bold">
            A
          </div>
          <h1 className="text-lg font-semibold text-blue-900">Accès réservé</h1>
          <p className="mt-2 text-sm text-slate-600">Accès réservé — connectez-vous avec un compte administrateur.</p>
          <Link
            href="/login"
            className="mt-5 inline-flex items-center justify-center rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-900 transition-colors"
          >
            Se connecter
          </Link>
        </div>
      </div>
    )
  }

  return <AdminShell>{children}</AdminShell>
}
