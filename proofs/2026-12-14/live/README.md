# Production check — 2026-12-14, after the deploy

## How the deploy was started

A push does not start a build (see `../../DEPLOY.md`), so the deployment was asked
for through the Coolify API on the VPS, not from the panel.

- Host: `root@179.67.196.149`, key `~/.ssh/coolify_vps`.
- Application `abs-univ`: uuid `lzdzodsisdofgzurvzzl4xod`,
  fqdn `https://www.abs-univ.com,https://abs-univ.com`, branch `main`.
- Token: the one already on the host, `/root/.coolify-api-token` (mode 600). It was
  read at run time and never printed.
- Call: `POST /api/v1/deploy?uuid=lzdzodsisdofgzurvzzl4xod`, answered
  `200 {"message": "Application abs-univ deployment queued."…,
  "deployment_uuid": "ybrplxvxqjrihqzxdwu4h7fy"}`.
- Deployment `ybrplxvxqjrihqzxdwu4h7fy`: started 20:26:30Z, `finished` 20:31:29Z.
- No Coolify setting was changed, no webhook was added, no other application was
  touched. `api-deploy.py` and `api-deployment-status.py` in this folder are the two
  scripts used; both run on the host over SSH stdin.

## Result on production

`production-after-deploy.txt` holds the raw output. Summary, measured 20:33:47Z:

- The five old addresses answer `308` to their real Master page:
  `administration-des-affaires` → `mba`, `finance-dentreprise-et-ingenierie-financiere`
  → `finance-entreprise-ingenierie-financiere`, `relations-et-affaires-internationales`
  → `relations-affaires-internationales`, `strategie-et-policie-de-defense` →
  `strategie-politique-defense`, `ing%C3%A9nierie-informatique` →
  `ingenierie-informatique`.
- The five real Master pages answer `200` in French and in English.
- `/programs/masters/project-management/certifications` answers `200` and now carries
  the new text: "Offre en cours de confirmation", "Les références citées par le Master",
  and the two links `pmi.org/certifications` and `axelos.com/certifications`.
- `/`, `/programs/masters/project-management` and `/admissions` still answer `200`.

Screenshots, one per page, taken with headless Chromium at 1280x1500
(`shots.sh`): `master-*-fr.png`, `master-*-en.png` for the five Master pages,
`certifications-fr.png`, `home-fr.png`, `admissions-fr.png`. They were opened and read:
the pages render their normal header, hero and content.

`production-before-deploy.txt` is the same list before the deploy, for comparison.

## What this does not prove

- No mobile or real-browser click-through: only headless Chromium at one width.
- The redirect chain was measured with `curl` (one hop, `308`), not by following it in
  a browser.
- Nothing was checked behind a login (student area, admin).

## Files here

- `api-deploy.py` — asks Coolify to deploy the application; exit 0 when queued.
- `api-deployment-status.py` — follows one deployment to its end; exit 0 when finished.
- `shots.sh` — writes the screenshots listed above.
- `production-before-deploy.txt`, `production-after-deploy.txt` — the status of each URL
  before and after the deploy.
