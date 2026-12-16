# Live proof — Master page grid alignment

Date: 2026-12-16. Site: https://www.abs-univ.com. Commit deployed: `a52089c`.

## Change

Master pages in all five locale trees (`app/programs/masters/**` and the `en`, `es`,
`de`, `ar` copies) used bare `container` classes. Tailwind's `container` has no
horizontal padding and no `mx-auto`, so the hero and content sat flush at the left
edge on wide screens. All 51 containers in 26 files now use `container mx-auto px-4`,
the same pattern as the other programme pages (`/programs/sap`,
`/programs/business-administration`, etc.). The narrow
`/programs/masters/project-management/certifications` page keeps its `max-w-4xl`
column and is now centred with the same 16px padding. No SAP, business-administration
or other page file was changed (diff touches only `app/*/programs/masters/**`).

## Deploy

- Asked through the Coolify API on the VPS (`proofs/2026-12-14/live/api-deploy.py`):
  `POST /api/v1/deploy?uuid=lzdzodsisdofgzurvzzl4xod` → HTTP 200, deployment
  `eqs6ngk214fulfytylkzl56c`.
- Status followed with `api-deployment-status.py`: `in_progress` started 06:13:24Z,
  `finished` 06:15:30Z. Token read on the host, never printed.

## Checks

- Local before push: `pnpm typecheck` exit 0, `pnpm build` exit 0 (i18n coverage OK,
  sitemap `OK 127 URLs`).
- Local browser check (headless Chromium at 1024/1280/1440): `/programs/masters/mba`,
  `/programs/masters/finance-entreprise-ingenierie-financiere`, `/en/programs/masters/mba`,
  `/programs/masters`, `/programs/masters/project-management/certifications` all had
  16px padding and centred containers; `/programs/sap` and
  `/programs/business-administration` still matched the reference geometry.
- Live HTTP: all seven URLs checked answer `200`; master pages contain
  `container mx-auto px-4`.
- Live browser measurement (headless Chromium via CDP) at 1024, 1280 and 1440
  (clientWidth 1009, 1265, 1425 with the scrollbar):
  - `/programs/masters/mba`, `/programs/masters/finance-entreprise-ingenierie-financiere`,
    `/en/programs/masters/mba`: every container has computed padding-left 16px and is
    centred. At 1440 the container is 73..1353 (width 1280), content starts at 89px.
  - `/programs/sap` and `/programs/business-administration` report the same geometry
    at every width (unchanged reference).
  - 18/18 rows OK; no horizontal overflow (`scrollWidth == clientWidth`).
  Raw rows: `live-checks.txt`.
- Screenshots from the live site were opened and read:
  - `masters-mba-1024.png`, `masters-mba-1280.png`, `masters-mba-1440.png`
  - `masters-finance-1024.png`, `masters-finance-1280.png`, `masters-finance-1440.png`
  - `masters-en-mba-1024.png`, `masters-en-mba-1280.png`, `masters-en-mba-1440.png`
  - `reference-sap-1440.png`, `reference-business-administration-1440.png`

## What this does not prove / still not right

- Headless Chromium over CDP only; no Firefox/Safari and no normal-window browser pass.
- ES, DE and AR master pages received the same class change (checked by diff and
  build), but only FR and EN pages were rendered in the browser.
- Not changed (pre-existing): the site header still uses `container` without `mx-auto`,
  so at 1440 its actions span 0..1280 from the left while page content is centred
  (73..1353). This is the same on SAP and business-administration pages.
