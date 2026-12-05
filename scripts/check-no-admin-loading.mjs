// No loading.tsx under app/admin.
//
// A route-level Suspense boundary makes Next flush the shell and stream the page
// body into <div hidden id="S:0">, revealed by a requestAnimationFrame that never
// fires in a document that is not painting (react#37666/#36919, next#95588). The
// sidebar still renders, so the page looks empty on a hard load and only a
// client-side navigation shows it; Vercel's workaround for the production case is
// the same removal (next#94750). That is why all 23 files were deleted; this fails
// if one comes back.
//
// stdlib only: node, no build step, no dependencies.
//
// Run: pnpm check:admin-loading   (or: node scripts/check-no-admin-loading.mjs)
import { readdirSync } from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")
const GUARDED = path.join(ROOT, "app", "admin")
const NAMES = new Set(["loading.tsx", "loading.jsx", "loading.ts", "loading.js"])

function walk(dir) {
  const found = []
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) found.push(...walk(full))
    else if (NAMES.has(entry.name)) found.push(full)
  }
  return found
}

const offenders = walk(GUARDED).map((file) =>
  path.relative(ROOT, file).split(path.sep).join("/"),
)

if (offenders.length) {
  console.error(
    "loading.tsx under app/admin streams the page body into a hidden segment that a\n" +
      "document which is not painting never reveals (react#37666, next#95588):\n",
  )
  for (const file of offenders) console.error("  " + file)
  console.error(
    "\nDelete these, or keep the pending state inside the page as client state.",
  )
  process.exit(1)
}

console.log("app/admin carries no loading boundary")
