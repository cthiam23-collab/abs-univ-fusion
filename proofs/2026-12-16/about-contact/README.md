# Live proof — About and Contact pages line up with the header at 1440px

Date: 2026-12-16. Site: https://www.abs-univ.com. Fix commit deployed: `44f0076`.

## Change

- `44f0076` `fix(about,contact): use the 16px page gutter in About and Contact containers`
  (committed and pushed before this round, with the usual footer).
  - About pages (`app/about/page.tsx`, `app/en|es|de|ar/about/page.tsx`):
    5 containers each changed from `px-6` to `px-4`.
  - Contact pages (`app/contact/page.tsx`, `app/en|es|de|ar/contact/page.tsx`):
    the form section changed from `container mx-auto py-16` to
    `container mx-auto px-4 py-16`.
  - Vertical padding is unchanged.
- No other code change in this round.

## Deploy

- Coolify API on the VPS (`proofs/2026-12-14/live/api-deploy.py`):
  `POST /api/v1/deploy?uuid=lzdzodsisdofgzurvzzl4xod` → HTTP 200, deployment
  `hchazozkco3jjyxegvykjzev` (current `origin/main` = `2525ab3`, which contains
  `44f0076`).
- Followed with `api-deployment-status.py`: `in_progress` started 09:40:57Z,
  `finished` 09:45:24Z. Token read on the host, never printed.

## Live checks at 1440px

Headless Chromium over CDP, 1440x900 viewport for geometry and full-height PNG
screenshots. Details are in `live-checks.txt` and `live-checks.json`.

- 10/10 routes pass: `/about`, `/en/about`, `/es/about`, `/de/about`,
  `/ar/about`, `/contact`, `/en/contact`, `/es/contact`, `/de/contact`,
  `/ar/contact`.
  - Header, footer and every page container have `padding-left` 16px and
    `padding-right` 16px, and the same content-box left edge: 88.5px at 1440
    (clientWidth 1425 with the scrollbar).
  - About pages: 5 page containers each. Contact pages: 6 page containers each.
  - No `px-6` or `lg:px-8` container remains; no horizontal overflow
    (`scrollWidth == clientWidth` 1425).
  - Arabic pages report `lang=ar dir=rtl`; header, page and footer mirror
    correctly.
- Live HTML: all 10 routes return HTTP 200 with only `px-4` containers
  (7 per About page = 5 page + header + footer; 8 per Contact page = 6 page +
  header + footer); 0 old `px-6` containers.
- Screenshots: 10 full-page PNGs at 1440px (`live-checks.json` lists them).
  Pixel check: hero and footer dark bands span the full image width on all 10
  PNGs (no shifted capture).
- I viewed previews of the live pages (FR/EN About and Contact, AR About and
  Contact): the logo, page text and footer text line up on the same edge.
