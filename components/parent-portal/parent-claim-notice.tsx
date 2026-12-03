"use client"

import { useEffect, useState } from "react"
import { LinkRequestNotice, type LinkRequestStatus } from "@/components/parent-portal/link-request-notice"

/**
 * The claim notice for pages that carry no parent data of their own.
 *
 * `/parent/children` and `/parent/finance` are still static detail pages, but a
 * parent whose claim has not been approved has nothing to put on them and no way
 * to know why. The claim rows live on `/api/parent`, so this reads that one
 * endpoint and renders the same card the dashboard and progress pages show;
 * visitors who are not parents get a 401 and see nothing.
 */
export function ParentClaimNotice({ className }: { className?: string }) {
  const [requests, setRequests] = useState<LinkRequestStatus[]>([])

  useEffect(() => {
    let active = true
    const load = async () => {
      try {
        const res = await fetch("/api/parent")
        if (!res.ok) return
        const data = await res.json()
        if (active) setRequests(Array.isArray(data?.linkRequests) ? data.linkRequests : [])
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

  return <LinkRequestNotice requests={requests} className={className} />
}

export default ParentClaimNotice
