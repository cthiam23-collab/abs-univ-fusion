"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Briefcase, Users, FileText, MessageSquare } from "lucide-react"
import Link from "next/link"
import type { SessionUser } from "@/lib/session-server"

export function ExternalPartnerDashboard({ user }: { user: SessionUser }) {
  const [partnerData, setPartnerData] = useState<{
    activeProjects: number
    currentInterns: number
    activeAgreements: number
    unreadMessages: number
  } | null>(null)

  // `partnerData === null` means "still waiting", not "failed": this is a
  // client component whose HTML the server renders before the request resolves,
  // so the old `!partnerData` check painted "Unable to load your partner data"
  // into every first paint of a normal load. Loading and failure are separate
  // states now, and only a rejected request reaches the error branch.
  const [loading, setLoading] = useState(true)
  const [loadFailed, setLoadFailed] = useState(false)

  const isPartner = user.role === "external_partner"

  useEffect(() => {
    // A wrong-role visitor gets the refusal below; don't spend a request (and a
    // 401 round trip) finding that out.
    if (!isPartner) return

    const fetchPartnerData = async () => {
      try {
        const res = await fetch("/api/external-partner")
        if (!res.ok) throw new Error(`partner data request failed (${res.status})`)
        const data = await res.json()
        setPartnerData(data)
      } catch (error) {
        console.error("Error fetching external partner data:", error)
        setLoadFailed(true)
      } finally {
        setLoading(false)
      }
    }
    fetchPartnerData()
  }, [isPartner])

  // Before the data branch: the other way round, a wrong-role visitor sat on
  // "Loading..." until the API answered 401 — and forever if it never did.
  if (!isPartner) {
    return <div>Unauthorized access. Please log in as an external partner.</div>
  }

  if (loading) {
    // Same four cards, greyed out, so the grid does not jump when the numbers
    // arrive; `aria-busy` tells a screen reader the wait is expected.
    return (
      <div
        className="grid gap-6 md:grid-cols-2 lg:grid-cols-4"
        aria-busy="true"
        aria-live="polite"
      >
        {[0, 1, 2, 3].map((index) => (
          <Card key={index}>
            <CardHeader>
              <CardTitle>
                <span className="inline-block h-4 w-40 animate-pulse rounded bg-muted" />
              </CardTitle>
            </CardHeader>
            <CardContent>
              <span className="inline-block h-4 w-28 animate-pulse rounded bg-muted" />
              <span className="mt-4 block h-9 w-full animate-pulse rounded bg-muted" />
            </CardContent>
          </Card>
        ))}
        <p className="sr-only">Loading your partner data…</p>
      </div>
    )
  }

  if (loadFailed || !partnerData || "error" in partnerData) {
    return <div>Unable to load your partner data. Please try again.</div>
  }

  return (
    <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <Briefcase className="mr-2 h-4 w-4" />
            Active Projects
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p>Total Projects: {partnerData.activeProjects}</p>
          <Button asChild className="mt-4 w-full">
            <Link href="/external-partner/projects">View Projects</Link>
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <Users className="mr-2 h-4 w-4" />
            Student Interns
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p>Current Interns: {partnerData.currentInterns}</p>
          <Button asChild className="mt-4 w-full">
            <Link href="/external-partner/interns">Manage Interns</Link>
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <FileText className="mr-2 h-4 w-4" />
            Agreements
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p>Active Agreements: {partnerData.activeAgreements}</p>
          <Button asChild className="mt-4 w-full">
            <Link href="/external-partner/agreements">View Agreements</Link>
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
          <p>Unread Messages: {partnerData.unreadMessages}</p>
          <Button asChild className="mt-4 w-full">
            <Link href="/external-partner/messages">View Messages</Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}

export default ExternalPartnerDashboard
