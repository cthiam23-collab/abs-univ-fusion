# Live proof — outline buttons, header fit, language switcher, SAP mobile wrap

Date: 2026-12-16. Site: https://www.abs-univ.com. Commit deployed: `8a2ab64`.

## Deploy

- Asked through the Coolify API on the VPS (`proofs/2026-12-14/live/api-deploy.py`):
  `POST /api/v1/deploy?uuid=lzdzodsisdofgzurvzzl4xod` → HTTP 200, deployment
  `6bdcawnnyqlftvy9c9fipypc`.
- Status followed with `api-deployment-status.py`: `in_progress` 05:58:48Z →
  `finished` 06:01:15Z. No Coolify setting changed. Token read on the host, never printed.

## What was fixed (in `8a2ab64`)

1. **White text on white background on outline buttons.** The `outline` variant of
   `components/ui/button.tsx` sets `bg-background` (white). 131 outline/secondary
   buttons on dark heroes/CTAs added light text and a white border but no
   `bg-transparent`, so they rendered white on white. They now have `bg-transparent`
   (66 files, all 5 locale trees, including "Conditions d'admission" on
   `/academics/programs` and its `/en`, `/es`, `/de`, `/ar` versions). The four
   blue-on-white outline buttons (`text-blue-700 hover:bg-blue-700`) were left untouched.
2. **Header clipping at 1280.** Search now collapses to its icon from `xl` (label and
   `Ctrl K` hidden, `xl:px-2`), nav items use `xl:px-2`, and the container/action gaps
   shrink at `xl`. Logo and all actions now fit from 1024 to 1920 without clipping or
   wrapping on FR/EN/ES/DE/AR home and program pages.
3. **Language switcher on the SAP pages.** Switching `/en/programs/sap` to es/de/ar
   navigates to `/programs/sap` (French fallback), sets `html lang` (and `dir=rtl` for
   ar), keeps the switcher showing ES/DE/AR, and closes the menu. Switching on
   `/programs/sap` stays on `/programs/sap` with the same correct state.
4. **SAP pages at 390px.** `/programs/sap/ibp` and `/en/programs/sap/ibp` overflowed to
   520px at 390px because the long SAP Help Portal URL did not wrap. The bibliography
   line now has `min-w-0 flex-1` and `[overflow-wrap:anywhere]`. All six FR and six EN
   SAP routes were then checked at 390px and 1280px: no horizontal overflow, no
   element past the viewport.

## How the live site was checked

Headless Chromium driven through the Chrome DevTools Protocol (mouse clicks for the
switcher; `Emulation.setDeviceMetricsOverride` for widths). Raw output is in
`live-checks.txt`.

- **Header** — 8 paths (`/`, `/programs/sap`, `/programs/masters/mba`, `/en`,
  `/en/programs/sap`, `/es`, `/de`, `/ar`) at 1024, 1280, 1440, 1536 and 1920:
  40/40 rows OK. `document.scrollWidth` equals the viewport width, the header has no
  internal scroll (`scrollWidth == clientWidth`), nav items stay on one line, and the
  right action group ends at the 16px page padding (`rightBox.right = width − 16`).
  Before the fix FR `/` and `/programs/sap` overflowed by 121px at 1280, `/es` by 83px,
  `/de` by 130px, and FR/DE overflowed at 1536 with the logo text.
  Screenshots: `header-home-1024.png`, `header-home-1280.png`, `header-home-1440.png`,
  `header-home-de-1280.png`, `header-sap-1024.png`, `header-sap-1280.png`,
  `header-sap-1440.png`, `header-en-sap-1280.png`, `header-mba-1280.png`.
- **Outline buttons** — screenshots opened and read: `outline-academics-programs.png`
  ("Conditions d'admission" white text on the dark photo hero, transparent fill),
  `outline-en-academics-programs.png` ("Admission requirements"),
  `outline-programs-sap-block.png` ("S'inscrire sur l'e-campus"),
  `outline-english-academy.png` ("Poser une question"),
  `outline-master-finance.png` ("Demander des informations").
  Also confirmed locally the same button style on `/admissions`, `/financial-aid`,
  `/about/faculty-staff`, `/programs/business-administration` and the FR/EN SAP pages.
  The 131 edits were found by a script over all `Button` tags (variant outline or
  secondary, light text, no `bg-transparent`, dark background) and re-scanned to zero
  missing after the edit.
- **Language switcher** — real mouse clicks on the `<summary>` then the target language
  item, cookie cleared before each case, 1280px:
  - `/programs/sap` → Español / Deutsch / العربية: stays `/programs/sap`, `html lang`
    es/de/ar, `dir` ltr/ltr/rtl, cookie es/de/ar, switcher ES/DE/AR, menu closed,
    French pack text present, no 404.
  - `/en/programs/sap` → Español / Deutsch / العربية: same six results, pathname is
    `/programs/sap` after each click.
  Screenshots: `lang-fr-sap-to-es.png`, `lang-fr-sap-to-de.png`, `lang-fr-sap-to-ar.png`,
  `lang-en-sap-to-es.png`, `lang-en-sap-to-de.png`, `lang-en-sap-to-ar.png`.
- **SAP pages at 390px and 1280px** — 12 routes (`/programs/sap` + mm/sd/fi/co/ibp and
  the same six under `/en`) × 2 widths = 24 checks, 0 problems. Screenshots:
  `sap-overview-390.png`, `sap-en-overview-390.png`, `sap-ibp-390.png`,
  `sap-en-ibp-390.png` (bibliography URLs wrap inside the card).
- **HTTP markers** — `/academics/programs` and `/en/academics/programs` answer 200 and
  carry the `bg-transparent border-white ...` hero button class; both IBP pages answer
  200 and carry `[overflow-wrap:anywhere]`; all 24 SAP/locale URLs, `/english-academy`,
  `/admissions` and `/programs/masters/mba` answer 200.

## What this does not prove / still not right

- Only headless Chromium over CDP was used; no Firefox/Safari and no human visual pass
  in a normal window. Screenshots were opened and read, but hover/focus states were not
  exercised in a browser.
- There are still no Spanish, German or Arabic SAP pages: those language choices show
  the French fallback with the site chrome in the chosen language. With Arabic, the
  document is `dir=rtl`, so the French fallback paragraphs are right-aligned with bidi
  punctuation (legible, but the direction follows Arabic).
- Not touched (outside this request): Master sheet pages (`/programs/masters/*`) use
  bare `container` sections without horizontal padding, so their hero/content touches
  the left edge at 1280/1440 (visible in `header-mba-1280.png`).
