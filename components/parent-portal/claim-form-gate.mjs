/**
 * Whether the admission-number form belongs on screen for this parent.
 *
 * The dashboard, `/parent/children` and `/parent/finance` all read `/api/parent`
 * and then decide, and all three must decide the same way:
 *
 * - nothing is rendered before the answer arrives, so a parent who already has a
 *   child never watches the form appear and then disappear;
 * - with a child linked (`childrenCount > 0`) the form is never offered, whatever
 *   the claims say;
 * - a pending claim hides it too - that number is already with an administrator;
 * - a declined claim leaves it up, because the parent can send the number again.
 *
 * Plain JS with JSDoc types, so `scripts/check-claim-gate.mjs` can run the truth
 * table under `node --test` without a build step or a browser.
 *
 * @param {{ hasAnswer: boolean, childrenCount: number, hasPendingClaim: boolean }} state
 * @returns {boolean}
 */
export function shouldOfferClaimForm({ hasAnswer, childrenCount, hasPendingClaim }) {
  return Boolean(hasAnswer) && childrenCount === 0 && !hasPendingClaim
}
