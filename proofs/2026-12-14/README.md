# Proofs — 2026-12-14

Local build (`next dev`, 127.0.0.1:3111), Chrome headless 1280 px wide. Nothing is
deployed: the screenshots show the local tree, not www.abs-univ.com.

## 1. Master pages that answered 404 in English

The audit (`ecampus-catalogue/SITE-INTEGRATION-AUDIT.md`) lists five Master URLs
with "404". On production every one of them answered 404 on 2026-12-14, while the
Master they name opens under the site's own slug:

| URL the audit used | Master | Slug served |
| --- | --- | --- |
| `/programs/masters/administration-des-affaires` | Master en Administration des Affaires | `mba` |
| `/programs/masters/finance-dentreprise-et-ingenierie-financiere` | Finance d'Entreprise et Ingénierie Financière | `finance-entreprise-ingenierie-financiere` |
| `/programs/masters/relations-et-affaires-internationales` | Relations et Affaires Internationales | `relations-affaires-internationales` |
| `/programs/masters/strategie-et-policie-de-defense` | Stratégie et Politique de Défense | `strategie-politique-defense` |
| `/programs/masters/ingénierie-informatique` | Ingénierie Informatique | `ingenierie-informatique` |

Screenshots, each taken at the audit URL (the browser follows the redirect):

- `en-master-administration-des-affaires-mba.png`
- `en-master-finance-entreprise-ingenierie-financiere.png`
- `en-master-relations-affaires-internationales.png`
- `en-master-strategie-politique-defense.png`
- `en-master-ingenierie-informatique.png`
- `redirects.txt` — the 308 and the final 200 for each, plus the 404s measured on
  production before the change.

**Routing, not translation.** All thirteen generated Masters and the three static
ones already carry English text: `lib/masters-data-i18n/en.ts` has an entry for
each of the thirteen, and the three static pages are written in English. The pages
open at their own slug in every language. The 404 came from the URL, not from
missing text, so no English programme text was written.

Change: `lib/master-slug-aliases.ts` (new) holds the variants, normalised
(lowercase, accents and apostrophes reduced); `middleware.ts` answers 308 to the
canonical fiche, keeping the language prefix and the query string. A slug that is
not a known variant is left alone.

## 2. Certifications page

`fr-certifications.png` — `/programs/masters/project-management/certifications`.
The page states that the Master's reference framework documents no certification
preparation, carries the same sentence as ecampus page 184, names the two bodies
the Master's bibliography cites (PMI, AXELOS/PRINCE2) with links to their own
sites, and says the offer is being confirmed. No price, date, exam or place count
is published.

The two links are documentary: the page says ABS announces no partnership,
preparation or examination with either body. Change the links in
`app/programs/masters/project-management/certifications/page.tsx` if the Direction
names other bodies.

**Not verified:** the deployed page (no push), and the French-to-English behaviour
of this page: `/programs/masters/project-management/certifications` exists in
French only, and `lib/i18n.ts` keeps the other languages on the French page by
design.
