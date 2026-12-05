"use client"

import { useEffect, useState } from "react"
import { LinkRequestNotice, type LinkRequestStatus } from "@/components/parent-portal/link-request-notice"
import { ParentClaimForm } from "@/components/parent-portal/parent-claim-form"
import { shouldOfferClaimForm } from "@/components/parent-portal/claim-form-gate.mjs"

/**
 * The claim notice for pages that carry no parent data of their own - and, when
 * the account is checked out, the form that fixes the case it describes.
 *
 * `/parent/children` and `/parent/finance` are still static detail pages, but a
 * parent whose claim has not been approved has nothing to put on them and no way
 * to know why. The claim rows live on `/api/parent`, so this reads that one
 * endpoint and renders the same cards the dashboard shows: the notice for a
 * pending or declined claim, and the admission-number form when nothing is
 * linked and nothing is waiting (a declined claim can be resubmitted). Visitors
 * who are not parents get a 401 and see nothing.
 */
export function ParentClaimNotice({ className }: { className?: string }) {
  const [requests, setRequests] = useState<LinkRequestStatus[]>([])
  const [childrenCount, setChildrenCount] = useState(0)
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    let active = true
    const load = async () => {
      try {
        const res = await fetch("/api/parent")
        if (!res.ok) return
        const data = await res.json()
        if (!active) return
        setRequests(Array.isArray(data?.linkRequests) ? data.linkRequests : [])
        setChildrenCount(typeof data?.childrenCount === "number" ? data.childrenCount : 0)
        setLoaded(true)
      } catch {
        // The notice is an explanation, not the page's data: a failed request
        // leaves the page as it was rather than replacing it with an error.
      }
    }
    load()
    return () => {
      active = false
    }
  }, [])

  // Hidden until the fetch answers: before that, "no children" would show the
  // form to every parent, including the ones who already have a linked child.
  const hasPendingClaim = requests.some((request) => request.status === "pending")
  const offerForm = shouldOfferClaimForm({ hasAnswer: loaded, childrenCount, hasPendingClaim })

  return (
    <>
      <LinkRequestNotice requests={requests} className={className} />
      {offerForm && <ParentClaimForm className={className} />}
    </>
  )
}

export default ParentClaimNotice
