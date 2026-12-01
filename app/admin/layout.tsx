import Link from "next/link"
import { redirect } from "next/navigation"
import { getSession } from "@/lib/session-server"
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
 * `getSession()` lit la session maison en base et écarte les comptes
 * désactivés ; le rôle est vérifié ici parce qu'un visiteur connecté non-admin
 * voit le même refus que sur admissions, et un visiteur anonyme part vers
 * `/login` plutôt que de rester sur une page vide.
 */
export const dynamic = "force-dynamic"

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const user = await getSession()

  if (!user) redirect("/login")

  if (user.role !== "admin") {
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
