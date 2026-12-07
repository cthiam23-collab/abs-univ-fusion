import { permanentRedirect } from "next/navigation"
import { legacyRedirect } from "@/lib/legacy-redirects"

// Route historique : 308 permanent vers la page documentée.
export default function LegacyRedirectPage() {
  permanentRedirect(legacyRedirect("/external-partner/dashboard"))
}
