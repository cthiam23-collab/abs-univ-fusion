// The admission-number form is client-rendered on the dashboard, /parent/children
// and /parent/finance, so an HTTP check of those pages cannot see it: their HTML
// is identical for every parent (ParentClaimNotice fetches /api/parent and
// decides afterwards). This runs the predicate those three placements share, so
// "a linked parent is never offered the form" is executed rather than assumed.
//
// The HTTP half - `/api/parent` returning childrenCount 0 for the unlinked
// parent and 1 for the linked one - is asserted by
// scripts/verify-parent-dashboard-status.py and scripts/verify-parent-link-flow.py.
//
// The predicate alone would still pass if a page stopped using it, so the last
// tests read the three placements' source: both pages must mount
// ParentClaimNotice and must not render ParentClaimForm themselves, and the
// notice must offer the form through `shouldOfferClaimForm` and nothing else.
// That is wiring, not the rendered card - the card is still client-rendered and
// is only observable in a browser - but it fails if a page drops the notice or
// a component brings back its own `childrenCount === 0` condition.
//
// stdlib only: `node --test`, no browser, no build step.
//
// Run: pnpm test:claim-gate   (or: node --test scripts/check-claim-gate.mjs)
import test from "node:test"
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"

import { shouldOfferClaimForm } from "../components/parent-portal/claim-form-gate.mjs"

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")
const GATE = "@/components/parent-portal/claim-form-gate.mjs"

function source(relative) {
  return readFileSync(path.join(ROOT, relative), "utf8")
}

test("no form before /api/parent has answered", () => {
  assert.equal(
    shouldOfferClaimForm({ hasAnswer: false, childrenCount: 0, hasPendingClaim: false }),
    false,
  )
})

test("an unlinked parent with no claim is offered the form", () => {
  assert.equal(
    shouldOfferClaimForm({ hasAnswer: true, childrenCount: 0, hasPendingClaim: false }),
    true,
  )
})

test("a parent with a linked child is never offered the form", () => {
  for (const childrenCount of [1, 2, 7]) {
    assert.equal(
      shouldOfferClaimForm({ hasAnswer: true, childrenCount, hasPendingClaim: false }),
      false,
      `childrenCount=${childrenCount} still shows the form`,
    )
  }
})

test("a pending claim hides the form even with nothing linked", () => {
  assert.equal(
    shouldOfferClaimForm({ hasAnswer: true, childrenCount: 0, hasPendingClaim: true }),
    false,
  )
})

test("a declined claim leaves the form up, so the number can be sent again", () => {
  // A declined claim is not pending: the payload carries it as "rejected", and
  // the caller passes hasPendingClaim=false for it.
  assert.equal(
    shouldOfferClaimForm({ hasAnswer: true, childrenCount: 0, hasPendingClaim: false }),
    true,
  )
})

// The placements. `/parent/children` and `/parent/finance` are the two pages
// that only carried the notice, so they are checked by path here; the dashboard
// is the third caller and is held to the same rule.
const PAGES = [
  ["/parent/children", "app/parent/children/page.tsx"],
  ["/parent/finance", "app/parent/finance/page.tsx"],
]

for (const [route, file] of PAGES) {
  test(`${route} mounts the claim notice and does not render the form itself`, () => {
    const text = source(file)
    assert.ok(
      text.includes('import { ParentClaimNotice } from "@/components/parent-portal/parent-claim-notice"'),
      `${route} no longer imports ParentClaimNotice`,
    )
    assert.ok(text.includes("<ParentClaimNotice"), `${route} imports the notice but never renders it`)
    assert.ok(
      !text.includes("ParentClaimForm"),
      `${route} renders ParentClaimForm directly, which bypasses shouldOfferClaimForm`,
    )
  })
}

test("the notice offers the form only through the shared gate", () => {
  const text = source("components/parent-portal/parent-claim-notice.tsx")
  assert.ok(text.includes(`import { shouldOfferClaimForm } from "${GATE}"`),
    "parent-claim-notice.tsx no longer imports shouldOfferClaimForm")
  assert.ok(text.includes("shouldOfferClaimForm({"),
    "parent-claim-notice.tsx imports the gate but never calls it")
  assert.equal((text.match(/<ParentClaimForm/g) ?? []).length, 1,
    "the form is rendered more than once in parent-claim-notice.tsx")
  assert.match(text, /\{offerForm && \(?\s*<ParentClaimForm/,
    "the form is no longer rendered under `offerForm`")
  assert.ok(!text.includes("childrenCount === 0"),
    "a local `childrenCount === 0` test is back; it decides the card outside the shared gate")
})

test("the dashboard offers the form through the same gate", () => {
  const text = source("components/parent-portal/parent-dashboard.tsx")
  assert.ok(text.includes(`import { shouldOfferClaimForm } from "${GATE}"`),
    "parent-dashboard.tsx no longer imports shouldOfferClaimForm")
  assert.ok(text.includes("shouldOfferClaimForm({"),
    "parent-dashboard.tsx imports the gate but never calls it")
  assert.ok(!text.includes("childrenCount === 0 &&"),
    "a local `childrenCount === 0` test is back; it decides the card outside the shared gate")
})

test("an unanswered payload never shows the form, even when it looks eligible later", () => {
  assert.equal(
    shouldOfferClaimForm({ hasAnswer: false, childrenCount: 0, hasPendingClaim: false }),
    false,
  )
  assert.equal(
    shouldOfferClaimForm({ hasAnswer: false, childrenCount: 0, hasPendingClaim: true }),
    false,
  )
})
