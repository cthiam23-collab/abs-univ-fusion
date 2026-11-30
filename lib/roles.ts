import type { UserRole } from "@/lib/types/user"

/**
 * Les rôles qu'un administrateur peut attribuer à un compte.
 *
 * C'est la liste unique : elle sert au point d'entrée d'attribution
 * (`PATCH /api/admin/users/role`), à la fiche utilisateur de `/admin/users` et
 * aux sélecteurs de l'écran. Elle reprend exactement l'énumération `user_role`
 * de `abs_univ_site` ; ajouter une valeur au type sans l'ajouter ici la rend
 * inattribuable, et l'ajouter ici sans migration fait échouer l'UPDATE en base
 * (`invalid input value for enum user_role`).
 *
 * `external_partner` en fait partie mais reste absent d'`ALLOWED_ROLES` dans
 * `app/api/auth/register/route.ts` : l'inscription est publique, un visiteur ne
 * doit pas pouvoir se déclarer partenaire. Un partenaire est donc un compte
 * ordinaire (inscription, ou création par l'administration) dont le rôle est
 * promu ici, sous session admin.
 */
export const ASSIGNABLE_ROLES: UserRole[] = [
  "admin",
  "staff",
  "teacher",
  "student",
  "parent",
  "external_partner",
]

/** Rôles proposés à l'inscription publique — jamais `external_partner`. */
export const SELF_SERVICE_ROLES: UserRole[] = ["student", "teacher", "parent", "staff"]

export function isAssignableRole(value: unknown): value is UserRole {
  return typeof value === "string" && (ASSIGNABLE_ROLES as string[]).includes(value)
}

export const ROLE_LABELS: Record<UserRole, string> = {
  admin: "Administrateur",
  staff: "Personnel",
  teacher: "Enseignant",
  student: "Étudiant",
  parent: "Parent",
  external_partner: "Partenaire externe",
}
