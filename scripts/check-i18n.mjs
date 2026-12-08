#!/usr/bin/env node
// Runs check-i18n-coverage.py as part of `pnpm build`, before `next build`.
//
// It reconciles TRANSLATED_PATHS and TRANSLATED_DYNAMIC_PREFIXES in lib/i18n.ts
// with the page.tsx files each locale tree actually contains, so a translated
// page added without being listed (or listed without existing) fails the build
// instead of silently dropping its hreflang and its language-switcher target.
// It reads sources only, which is why it runs first: a drift error surfaces
// before a multi-minute compile.
import { runPythonCheck } from "./python-check.mjs"

process.exit(runPythonCheck("check-i18n-coverage.py"))
