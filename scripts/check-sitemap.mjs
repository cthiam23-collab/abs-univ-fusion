#!/usr/bin/env node
// Runs check-sitemap-src.py at the end of `pnpm build`.
//
// The check reads the rendered sitemap body in .next/standalone, so it can only
// run after `next build`. The implementation stays in Python (stdlib only, per
// AGENTS.md); scripts/python-check.mjs picks an interpreter that actually exists
// and forwards the exit code so a sitemap regression fails the build.
import { runPythonCheck } from "./python-check.mjs"

process.exit(runPythonCheck("check-sitemap-src.py"))
