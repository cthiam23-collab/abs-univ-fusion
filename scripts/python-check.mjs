#!/usr/bin/env node
// Shared runner for the repository's stdlib-only Python checks (AGENTS.md: no
// third-party imports, no virtualenv). These checks run inside the Docker
// builder and over ssh, so the interpreter has to be discovered rather than
// assumed: `python3` on Linux and in the builder, `python`/`py -3` on Windows.
// The check's exit code is forwarded so drift fails the build.
import { spawnSync } from "node:child_process"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"

const here = dirname(fileURLToPath(import.meta.url))

/**
 * Run a Python check located at the repository root.
 * @param {string} scriptName file name at the repo root, e.g. "check-sitemap-src.py"
 * @returns {number} the check's exit code (2 when no interpreter can be found)
 */
export function runPythonCheck(scriptName) {
  const script = join(here, "..", scriptName)

  const candidates = [
    process.env.PYTHON,
    "python3",
    "python",
    process.platform === "win32" ? "py" : null,
  ].filter(Boolean)

  const argsFor = (cmd) => (cmd === "py" ? ["-3", script] : [script])

  for (const cmd of candidates) {
    // A Windows Store stub answers --version with a non-zero status, so probing
    // first keeps a missing interpreter from looking like a check failure.
    const probe = spawnSync(cmd, ["--version"], { stdio: "ignore" })
    if (probe.error || probe.status !== 0) continue

    const run = spawnSync(cmd, argsFor(cmd), { stdio: "inherit" })
    if (run.error) continue
    return run.status ?? 1
  }

  console.error(
    `python check: no interpreter found for ${scriptName} (tried ${candidates.join(", ")}). ` +
      "These checks are not optional — set PYTHON=/path/to/python3.",
  )
  return 2
}
