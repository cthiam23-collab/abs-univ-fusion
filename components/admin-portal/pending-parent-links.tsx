"use client"

import { useCallback, useEffect, useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { useToast } from "@/components/ui/use-toast"
import { Check, Loader, X } from "lucide-react"

interface LinkRequest {
  id: string
  created_at: string
  admission_number: string
  parent_name: string
  parent_email: string
  /** null when the admission number the parent typed matches no student. */
  student_name: string | null
  student_admission_number: string | null
  linked_to_someone_else: boolean
  student_unresolved: boolean
}

/**
 * Claims made by parent accounts that named a child's admission number at
 * registration. Nothing is linked until Approve is pressed here.
 */
export function PendingParentLinks() {
  const [requests, setRequests] = useState<LinkRequest[]>([])
  const [loading, setLoading] = useState(true)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [drafts, setDrafts] = useState<Record<string, string>>({})
  const { toast } = useToast()

  const fetchRequests = useCallback(async () => {
    try {
      const response = await fetch("/api/admin/parent-link-requests")
      if (!response.ok) throw new Error("Failed to fetch pending parent links")
      const data = await response.json()
      setRequests(Array.isArray(data?.data) ? data.data : [])
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to fetch pending parent links"
      toast({ title: "Error", description: message, variant: "destructive" })
    } finally {
      setLoading(false)
    }
  }, [toast])

  useEffect(() => {
    fetchRequests()
  }, [fetchRequests])

  const decide = async (id: string, action: "approve" | "reject") => {
    setBusyId(id)
    try {
      const response = await fetch(`/api/admin/parent-link-requests/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      })
      const data = await response.json().catch(() => ({}))
      if (!response.ok) {
        throw new Error(data.error || "Failed to update the request")
      }
      toast({
        title: action === "approve" ? "Link approved" : "Link rejected",
        description:
          action === "approve"
            ? "The student's grades are now visible to that parent."
            : "The parent account stays unlinked.",
      })
      setRequests((current) => current.filter((request) => request.id !== id))
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to update the request"
      toast({ title: "Error", description: message, variant: "destructive" })
      fetchRequests()
    } finally {
      setBusyId(null)
    }
  }

  // Resolve a mistyped number without the parent re-registering: the admin types
  // what the parent reads out, the claim is rewritten, and Approve stays the
  // separate step that actually links the child.
  const correct = async (id: string, admissionNumber: string) => {
    const value = admissionNumber.trim()
    if (!value) {
      toast({
        title: "Admission number required",
        description: "Type the number the parent reads to you.",
        variant: "destructive",
      })
      return
    }
    setBusyId(id)
    try {
      const response = await fetch(`/api/admin/parent-link-requests/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "correct", admissionNumber: value }),
      })
      const data = await response.json().catch(() => ({}))
      if (!response.ok) {
        throw new Error(data.error || "Failed to save the admission number")
      }
      toast({
        title: "Admission number saved",
        description: "The claim now names that student. Approve it to link the child.",
      })
      setDrafts((current) => ({ ...current, [id]: "" }))
      await fetchRequests()
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to save the admission number"
      toast({ title: "Error", description: message, variant: "destructive" })
    } finally {
      setBusyId(null)
    }
  }

  // Nothing to review is the normal state: keep the page uncluttered.
  if (!loading && requests.length === 0) return null

  return (
    <Card className="border-amber-200">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          Pending parent links
          {requests.length > 0 && <Badge className="bg-amber-100 text-amber-900">{requests.length}</Badge>}
        </CardTitle>
        <CardDescription>
          Parent accounts that named a child at sign-up. Nothing is linked, and no grade is
          visible to them, until you approve the request. A claim marked “No student found”
          names an admission number that does not exist, usually a typo: save the number the
          parent reads to you, or let them submit it from their own account.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="flex justify-center items-center py-6">
            <Loader className="h-5 w-5 animate-spin" />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Parent account</TableHead>
                  <TableHead>Child</TableHead>
                  <TableHead>Admission no.</TableHead>
                  <TableHead>Requested</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {requests.map((request) => (
                  <TableRow key={request.id}>
                    <TableCell>
                      <p className="font-medium">{request.parent_name}</p>
                      <p className="text-xs text-muted-foreground">{request.parent_email}</p>
                    </TableCell>
                    <TableCell>
                      {request.student_unresolved ? (
                        <>
                          <p className="font-medium text-amber-700">No student found</p>
                          <p className="text-xs text-muted-foreground">
                            Save the corrected number here, or ask the parent to submit it from
                            their own account. Until then this claim cannot be approved.
                          </p>
                        </>
                      ) : (
                        <p className="font-medium">{request.student_name}</p>
                      )}
                      {request.linked_to_someone_else && (
                        <p className="text-xs text-amber-700">Already linked to another parent</p>
                      )}
                    </TableCell>
                    <TableCell>{request.student_admission_number || request.admission_number}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {request.created_at ? new Date(request.created_at).toLocaleString() : ""}
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col gap-2">
                        {request.student_unresolved && (
                          <div className="flex gap-2">
                            <Input
                              value={drafts[request.id] ?? ""}
                              onChange={(event) =>
                                setDrafts((current) => ({
                                  ...current,
                                  [request.id]: event.target.value,
                                }))
                              }
                              placeholder="Corrected admission no."
                              aria-label={"Corrected admission number for " + request.parent_name}
                              maxLength={50}
                              disabled={busyId === request.id}
                              className="h-8 w-44"
                            />
                            <Button
                              size="sm"
                              variant="secondary"
                              disabled={busyId === request.id}
                              onClick={() => correct(request.id, drafts[request.id] ?? "")}
                            >
                              Save
                            </Button>
                          </div>
                        )}
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            disabled={busyId === request.id || request.student_unresolved}
                            onClick={() => decide(request.id, "approve")}
                          >
                            <Check className="h-4 w-4 mr-1" />
                            Approve
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={busyId === request.id}
                            onClick={() => decide(request.id, "reject")}
                          >
                            <X className="h-4 w-4 mr-1" />
                            Reject
                          </Button>
                        </div>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

export default PendingParentLinks
