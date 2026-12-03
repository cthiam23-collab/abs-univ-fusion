"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Users, BookOpen, CreditCard, MessageSquare } from "lucide-react"
import Link from "next/link"
import { formatCurrency } from "@/lib/helpers"
import type { SessionUser } from "@/lib/session-server"

interface LinkRequestStatus {
  status: string
  admission_number: string
  student_name: string
  created_at: string | null
  decided_at: string | null
}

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

  // A brand-new parent has no linked child yet, so every card below reads zero or
  // "no grades". The queue rows say why: pending is waiting on an administrator,
  // rejected was declined. Approved rows are history and say nothing here.
  const linkRequests = Array.isArray(parentData.linkRequests) ? parentData.linkRequests : []
  const pendingRequests = linkRequests.filter((request) => request.status === "pending")
  const rejectedRequests = linkRequests.filter((request) => request.status === "rejected")

  return (
    <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
      {(pendingRequests.length > 0 || rejectedRequests.length > 0) && (
        <Card className="border-amber-200 md:col-span-2 lg:col-span-4">
          <CardHeader>
            <CardTitle className="text-amber-900">Child link request</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            {pendingRequests.map((request) => (
              <p
                key={`pending-${request.admission_number}-${request.created_at}`}
                className="text-amber-900"
              >
                Waiting for an administrator to approve the link to{" "}
                <span className="font-medium">{request.student_name}</span>{" "}
                (admission {request.admission_number}). Grades, fees and messages for that
                child stay hidden until it is approved.
              </p>
            ))}
            {rejectedRequests.map((request) => (
              <p
                key={`rejected-${request.admission_number}-${request.created_at}`}
                className="text-amber-900"
              >
                The request to link <span className="font-medium">{request.student_name}</span>{" "}
                (admission {request.admission_number}) was declined
                {request.decided_at
                  ? ` on ${new Date(request.decided_at).toLocaleDateString()}`
                  : ""}
                . Contact the school office if this looks wrong.
              </p>
            ))}
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <Users className="mr-2 h-4 w-4" />
            Children
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p>Number of Children: {parentData.childrenCount}</p>
          <Link href="/parent/children">
            <Button className="mt-4 w-full">View Children's Profiles</Button>
          </Link>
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
          <Link href="/parent/academic-progress">
            <Button className="mt-4 w-full">View Progress</Button>
          </Link>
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
          <Link href="/parent/finance">
            <Button className="mt-4 w-full">View Financial Details</Button>
          </Link>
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
          <Link href="/parent/messages">
            <Button className="mt-4 w-full">View Messages</Button>
          </Link>
        </CardContent>
      </Card>
    </div>
  )
}

export default ParentDashboard
