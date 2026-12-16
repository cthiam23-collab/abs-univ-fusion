# Live proof — home pages use the 16px page gutter on all screens

Date: 2026-12-16. Site: https://www.abs-univ.com. Commits deployed: `44f0076`, `88912a6`.

## Change

- `app/en/page.tsx`, `app/es/page.tsx`, `app/de/page.tsx`, `app/ar/page.tsx`
  (home pages `/en`, `/es`, `/de`, `/ar`): 8 containers per page, 32 in total.
  - Hero: `container relative mx-auto ... px-6 py-20 lg:px-8` → `px-4 py-20`.
  - Sections: `container mx-auto px-6 lg:px-8` → `container mx-auto px-4`.
  - CTA sections: `container mx-auto px-6 text-center lg:px-8` →
    `container mx-auto px-4 text-center`.
  - Vertical padding and all other classes are unchanged.
- The French home page (`components/home-page-view.tsx`), the ResearchExplorer
  container and the footer (`components/site-footer.tsx`) already used `px-4`
  since `153e434` (deployed in `bnump5qsxqzgy7e2wnatsuuh`). The live check below
  reconfirms them at all widths.
- Also included in this deployment: `44f0076`, the 16px gutter alignment of the
  About and Contact containers (checked locally in the previous round).
- No colour, vertical spacing or layout change.

## Build and deploy

- `pnpm typecheck` exit 0.
- `pnpm build` exit 0: `OK: every locale tree matches TRANSLATED_PATHS plus its
  dynamic route(s).` and `OK 127 URLs, 0 lastmod, sources and build agree`.
- Coolify API on the VPS (`proofs/2026-12-14/live/api-deploy.py`):
  `POST /api/v1/deploy?uuid=lzdzodsisdofgzurvzzl4xod` → HTTP 200, deployment
  `swpebmyxxcuyfflznqcj5kni`.
- Followed with `api-deployment-status.py`: `in_progress` started 07:30:22Z,
  `finished` 07:32:16Z. Token read on the host, never printed.
- Local check before push: all 5 home pages at 390/1024/1280/1440/1920 matched
  the numbers below with no horizontal overflow.

## Live checks

Headless Chromium over CDP, 900px-high viewport for geometry and full-page PNG
screenshots. Details are in `live-checks.txt` and `live-checks.json`.

- 20/20 geometry rows pass: `/`, `/en`, `/es`, `/de`, `/ar` at 1024, 1280, 1440
  and 1920.
  - Every page container on all five home pages has `padding-left` 16px and the
    same content-box left edge as the header container and footer container:
    16px at 1024 and 1280, 88.5px at 1440, 200.5px at 1920 (clientWidth 1009,
    1265, 1425, 1905 with the scrollbar).
  - French home: 9 page containers plus footer; locale homes: 8 page containers
    plus footer.
  - No `px-6` or `lg:px-8` container remains; no horizontal overflow
    (`scrollWidth == clientWidth`).
  - Arabic `/ar` reports `lang=ar dir=rtl`; containers align and the header,
    page and footer are mirrored correctly.
- 5/5 live HTML checks pass (HTTP 200): container class attributes are
  `px-4` only — 11 on `/` (9 page + footer + header) and 10 on each locale home
  (8 page + footer + header); 0 old `px-6`/`lg:px-8` containers.
- Screenshots: 20 full-page PNGs (`fr|en|es|de|ar`-`1024|1280|1440|1920.png`).
  Every PNG was checked at pixel level: the dark hero and footer backgrounds
  span the full image width (no shifted capture).
- I viewed the live previews for FR at 1024/1280/1440/1920, EN/ES/DE at 1440 and
  AR at 1024/1440/1920: the logo, page text and footer text line up on the same
  edge.
