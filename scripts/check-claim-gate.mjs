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
// stdlib only: `node --test`, no browser, no build step.
//
// Run: pnpm test:claim-gate   (or: node --test scripts/check-claim-gate.mjs)
import test from "node:test"
import assert from "node:assert/strict"

import { shouldOfferClaimForm } from "../components/parent-portal/claim-form-gate.mjs"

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
