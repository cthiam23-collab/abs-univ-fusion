import { permanentRedirect } from "next/navigation"
import { legacyRedirect } from "@/lib/legacy-redirects"

// Page exhaustive supprimée : redirection vers la page documentée (règles éditoriales ABS).
export default function LegacyRedirectPage() {
  permanentRedirect(legacyRedirect("/career-services/employers/post-job"))
}
