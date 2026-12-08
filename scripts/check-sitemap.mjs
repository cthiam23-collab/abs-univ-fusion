#!/usr/bin/env node
// Runs check-sitemap-src.py as part of `pnpm build`.
//
// The check reads the rendered sitemap body in .next/standalone, so it can only
// run after `next build`. The implementation stays in Python (stdlib only, per
// AGENTS.md); this wrapper just picks an interpreter that actually exists —
// `python3` on Linux and in the Docker builder, `python`/`py -3` on Windows —
// and forwards its exit code so a sitemap regression fails the build.
import { spawnSync } from "node:child_process"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"

const script = join(dirname(fileURLToPath(import.meta.url)), "..", "check-sitemap-src.py")

const candidates = [
  process.env.PYTHON,
  "python3",
  "python",
  process.platform === "win32" ? "py" : null,
].filter(Boolean)

const argsFor = (cmd) => (cmd === "py" ? ["-3", script] : [script])

for (const cmd of candidates) {
  // A Windows Store stub answers --version with a non-zero status, so probing
  // first keeps a missing interpreter from looking like a sitemap failure.
  const probe = spawnSync(cmd, ["--version"], { stdio: "ignore" })
  if (probe.error || probe.status !== 0) continue

  const run = spawnSync(cmd, argsFor(cmd), { stdio: "inherit" })
  if (run.error) continue
  process.exit(run.status ?? 1)
}

console.error(
  `check-sitemap: no Python interpreter found (tried ${candidates.join(", ")}). ` +
    "The sitemap check is not optional — set PYTHON=/path/to/python3.",
)
process.exit(2)
