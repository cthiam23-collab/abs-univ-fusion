import { permanentRedirect } from "next/navigation"
import { legacyRedirect } from "@/lib/legacy-redirects"

// Route historique : 308 permanent vers la page documentée (contenus issus des documents officiels ABS).
export default function LegacyRedirectPage() {
  permanentRedirect(legacyRedirect("/housing"))
}
