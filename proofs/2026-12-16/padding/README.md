# Live proof — home and footer use the 16px page gutter

Date: 2026-12-16. Site: https://www.abs-univ.com. Commit deployed: `153e434`.

## Change

Home page sections, the `ResearchExplorer` block embedded on the home page, and the
site footer used `px-6 lg:px-8` (24px, then 32px). Their horizontal padding is now
`px-4` (16px), the same as the header and programme page containers. Vertical padding
and every other class are unchanged.

- `components/home-page-view.tsx`: 7 containers, `px-6 ... lg:px-8` → `px-4`
  (hero `px-4 py-20`; sections `container mx-auto px-4`; CTA sections
  `container mx-auto px-4 text-center`).
- `components/research/research-explorer.tsx`: section container
  `container relative mx-auto px-6 lg:px-8` → `container relative mx-auto px-4`
  (this component is rendered only on the home page, inside `home-page-view.tsx`).
- `components/site-footer.tsx`: `container mx-auto px-6 py-14 lg:px-8 lg:py-20` →
  `container mx-auto px-4 py-14 lg:py-20` (`py-14 lg:py-20` kept).
- No colour, spacing other than those horizontal paddings, or layout change.

## Deploy

- Coolify API on the VPS (`proofs/2026-12-14/live/api-deploy.py`):
  `POST /api/v1/deploy?uuid=lzdzodsisdofgzurvzzl4xod` → HTTP 200, deployment
  `bnump5qsxqzgy7e2wnatsuuh`.
- Followed with `api-deployment-status.py`: `in_progress` started 06:29:48Z,
  `finished` 06:32:33Z. Token read on the host, never printed.

## Checks

- Local before push: `pnpm typecheck` exit 0, `pnpm build` exit 0 (i18n coverage OK,
  sitemap `OK 127 URLs`). Local CDP at 1024/1280/1440/1920 and 390 matched the
  numbers below; 390px had no overflow (scrollWidth 375 = clientWidth).
- Live curl: `/` and `/programs/sap` answer 200. Home HTML contains only `px-4`
  containers: 5× `container mx-auto px-4`, 1× `container mx-auto px-4 py-14 lg:py-20`
  (footer), 2× `container mx-auto px-4 text-center`, 1× hero `... px-4 py-20`,
  1× `container relative mx-auto px-4`; no `px-6`/`lg:px-8` container left.
- Live measurement (headless Chromium via CDP), `/` and `/programs/sap` at 1024,
  1280, 1440, 1920 (clientWidth 1009, 1265, 1425, 1905 with the scrollbar):
  - Every page and footer container has padding-left/right 16px and the same content
    edges as the header (logo left / right actions right):
    16..993 at 1024, 16..1249 at 1280, 89..1337 at 1440, 201..1705 at 1920.
  - Home: 10 containers outside the header (9 page sections + 1 footer), all aligned.
  - `/programs/sap`: unchanged, 6 page containers + footer, all aligned.
  - Header height remains 65px (64px + 1px border), no nav item wraps, no horizontal
    overflow. 8/8 rows OK; raw rows in `live-checks.txt`.
- Live screenshots opened and read:
  `home-1024.png`, `home-1280.png`, `home-1440.png`, `home-1920.png`,
  `home-footer-1024.png`, `home-footer-1440.png` (scrolled to the footer; the sticky
  header is visible at the top for comparison), `sap-1024.png`, `sap-1280.png`,
  `sap-1440.png`, `sap-1920.png`.

## What this does not prove

- Headless Chromium over CDP only; no Firefox/Safari and no normal-window browser pass.
- Only horizontal padding was changed; vertical paddings and all other classes are as
  before (checked in the diff).
