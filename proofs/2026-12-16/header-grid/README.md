# Live proof — header centred on the page grid

Date: 2026-12-16. Site: https://www.abs-univ.com. Commit deployed: `f55a13e`.

## Change

`components/site-header.tsx`: the header container class changed from
`container flex h-16 items-center gap-2 px-3 sm:gap-4 sm:px-4 xl:gap-2` to
`container mx-auto flex h-16 items-center gap-2 px-4 sm:gap-4 xl:gap-2`.

- `mx-auto` centres the header container on screens wider than the container max
  width (1280px at 1440, 1536px at 1920), the same way page containers are centred.
- `px-4` gives the same 16px horizontal padding as the programme page containers.
- Header layout (flex row, `h-16` = 64px), gap sizes (`sm:gap-4 xl:gap-2`), the
  navigation and the mobile menu are unchanged.
- Footer was checked: `components/site-footer.tsx` already uses
  `container mx-auto px-6 py-14 lg:px-8 lg:py-20`. It is centred, so it did not
  have the missing-`mx-auto` fault and was left unchanged (its `px-6 lg:px-8`
  padding is different from `px-4`).

## Deploy

- Coolify API on the VPS (`proofs/2026-12-14/live/api-deploy.py`):
  `POST /api/v1/deploy?uuid=lzdzodsisdofgzurvzzl4xod` → HTTP 200, deployment
  `uwgjbsyx1ogxo1xv4xpmfzf3`.
- Followed with `api-deployment-status.py`: `in_progress` started 06:21:40Z,
  `finished` 06:23:45Z. Token read on the host, never printed.

## Checks

- Local before push: `pnpm typecheck` exit 0, `pnpm build` exit 0 (i18n coverage
  OK, sitemap `OK 127 URLs`).
- Live curl: `/`, `/programs/sap`, `/programs/masters/mba`, `/en` answer 200 and
  serve `container mx-auto flex h-16 items-center gap-2 px-4 sm:gap-4 xl:gap-2`.
- Live measurement (headless Chromium via CDP), `/` and `/programs/sap` at 1024,
  1280, 1440, 1920 (clientWidth 1009, 1265, 1425, 1905 with the scrollbar):
  - Header height stays 65px (64px `h-16` + 1px border), no nav item wraps, no
    horizontal overflow (`scrollWidth == clientWidth`).
  - Header container box matches the page container box at every width:
    0..1009 at 1024, 0..1265 at 1280, 73..1353 (1280 wide) at 1440,
    185..1721 (1536 wide) at 1920.
  - Logo left / right actions right: 16 / 993 at 1024, 16 / 1249 at 1280,
    89 / 1337 at 1440, 201 / 1705 at 1920.
  - `/programs/sap`: these equal the page content edges exactly at all four widths.
  - `/` (home): the header container equals the home section container, but home
    sections use `px-6 lg:px-8`, so home text starts 16px inside the header edge
    (32..977, 32..1233, 105..1321, 217..1689). Home padding was not changed.
  - Footer container is centred in the same box; its padding is 32px at all
    widths (`px-6 lg:px-8`), content starts at 32/32/105/217.
  - 8/8 rows fit and pass; raw rows in `live-checks.txt`.
- 390px check (local): scrollWidth 375 = clientWidth, header height 65, no overflow.
- Live screenshots opened and read:
  `header-home-1024.png`, `header-home-1280.png`, `header-home-1440.png`,
  `header-home-1920.png`, `header-sap-1024.png`, `header-sap-1280.png`,
  `header-sap-1440.png`, `header-sap-1920.png`.

## What this does not prove / notes

- Headless Chromium over CDP only; no Firefox/Safari and no normal-window pass.
- Home page and footer sections keep their existing `px-6 lg:px-8` padding, so
  their text is 16px inside the header content edge on 1024+ screens. The header
  container itself now matches the page container at every width.
