"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Users, BookOpen, CreditCard, MessageSquare } from "lucide-react"
import Link from "next/link"
import { formatCurrency } from "@/lib/helpers"
import type { SessionUser } from "@/lib/session-server"
import { LinkRequestNotice, type LinkRequestStatus } from "@/components/parent-portal/link-request-notice"
import { ParentClaimForm } from "@/components/parent-portal/parent-claim-form"
import { shouldOfferClaimForm } from "@/components/parent-portal/claim-form-gate.mjs"

export function ParentDashboard({ user }: { user: SessionUser }) {
  const [parentData, setParentData] = useState<{
    childrenCount: number
    averageScore: number | null
    outstandingBalance: number
    unreadMessages: number
    linkRequests?: LinkRequestStatus[]
  } | null>(null)
  const [loadError, setLoadError] = useState(false)

  const isParent = user.role === "parent"

  useEffect(() => {
    // A wrong-role visitor gets the refusal below; don't spend a request (and a
    // 401 round trip) finding that out.
    if (!isParent) return

    const fetchParentData = async () => {
      try {
        const res = await fetch("/api/parent")
        if (!res.ok) throw new Error(`parent data request failed (${res.status})`)
        const data = await res.json()
        setParentData(data)
      } catch (error) {
        console.error("Error fetching parent data:", error)
        setLoadError(true)
      }
    }
    fetchParentData()
  }, [isParent])

  // Before the data branch: the other way round, a wrong-role visitor sat on
  // "Loading..." until the API answered 401 — and forever if it never did.
  if (!isParent) {
    return <div>Unauthorized access. Please log in as a parent.</div>
  }

  // A failed request must not leave the cards showing blanks or zeros.
  if (loadError) {
    return <div>Unable to load your parent data. Please try again.</div>
  }

  if (!parentData) {
    return <div>Loading...</div>
  }

  // A parent with nothing linked gets the form that submits (or corrects) an
  // admission number: their address is already registered, so signing up again
  // is refused. Hidden while a claim is already waiting for an administrator.
  const hasPendingClaim = (parentData.linkRequests ?? []).some(
    (request) => request.status === "pending",
  )

  // A brand-new parent has no linked child yet, so every card below reads zero or
  // "no grades". The notice says why; it renders nothing when there is no claim
  // waiting on (or refused by) an administrator.
  return (
    <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
      <LinkRequestNotice
        requests={parentData.linkRequests}
        className="md:col-span-2 lg:col-span-4"
      />

      {shouldOfferClaimForm({
        hasAnswer: true, // parentData only exists once /api/parent answered
        childrenCount: parentData.childrenCount,
        hasPendingClaim,
      }) && <ParentClaimForm className="md:col-span-2 lg:col-span-4" />}

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <Users className="mr-2 h-4 w-4" />
            Children
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p>Number of Children: {parentData.childrenCount}</p>
          <Button asChild className="mt-4 w-full">
            <Link href="/parent/children">View Children's Profiles</Link>
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <BookOpen className="mr-2 h-4 w-4" />
            Academic Progress
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p>
            Average score:{" "}
            {parentData.averageScore === null
              ? "not available yet — no grades recorded"
              : `${parentData.averageScore}%`}
          </p>
          <Button asChild className="mt-4 w-full">
            <Link href="/parent/academic-progress">View Progress</Link>
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <CreditCard className="mr-2 h-4 w-4" />
            Financial Information
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p>Outstanding Balance: {formatCurrency(parentData.outstandingBalance)}</p>
          <Button asChild className="mt-4 w-full">
            <Link href="/parent/finance">View Financial Details</Link>
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <MessageSquare className="mr-2 h-4 w-4" />
            Messages
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p>Unread Messages: {parentData.unreadMessages}</p>
          <Button asChild className="mt-4 w-full">
            <Link href="/parent/messages">View Messages</Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}

export default ParentDashboard
