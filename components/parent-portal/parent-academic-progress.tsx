"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import type { SessionUser } from "@/lib/session-server"
import { LinkRequestNotice, type LinkRequestStatus } from "@/components/parent-portal/link-request-notice"

interface GradeRow {
  student_name?: string
  admission_number?: string
  subject_name?: string
  subject_code?: string
  score?: number | null
  grade?: string | null
  term?: string | null
  academic_year?: string | null
}

export function ParentAcademicProgress({ user }: { user: SessionUser }) {
  const [grades, setGrades] = useState<GradeRow[]>([])
  const [linkRequests, setLinkRequests] = useState<LinkRequestStatus[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)

  useEffect(() => {
    if (user.role !== "parent") return
    const fetchGrades = async () => {
      try {
        const res = await fetch("/api/grades")
        if (!res.ok) throw new Error("failed")
        const data = await res.json()
        setGrades(Array.isArray(data?.data) ? data.data : [])
      } catch {
        setError(true)
      } finally {
        setLoading(false)
      }
    }
    // The claim rows live on the parent endpoint, not on /api/grades, and they are
    // what explains an empty table: no linked child means nothing to show.
    const fetchLinkRequests = async () => {
      try {
        const res = await fetch("/api/parent")
        if (!res.ok) return
        const data = await res.json()
        setLinkRequests(Array.isArray(data?.linkRequests) ? data.linkRequests : [])
      } catch {
        // An explanation that failed to load must not turn a readable table into
        // an error screen.
      }
    }
    fetchGrades()
    fetchLinkRequests()
  }, [user.role])

  if (user.role !== "parent") {
    return <div>Unauthorized access. Please log in as a parent.</div>
  }
  if (error) {
    return <div>Unable to load academic progress. Please try again.</div>
  }
  if (loading) {
    return <div>Loading...</div>
  }

  return (
    <div className="space-y-6">
      <LinkRequestNotice requests={linkRequests} />
      <Card>
        <CardHeader>
          <CardTitle>Academic Progress</CardTitle>
        </CardHeader>
        <CardContent>
          {grades.length === 0 ? (
            <p>No grades recorded yet for your children.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Student</TableHead>
                  <TableHead>Subject</TableHead>
                  <TableHead>Score</TableHead>
                  <TableHead>Grade</TableHead>
                  <TableHead>Term</TableHead>
                  <TableHead>Year</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {grades.map((g, i) => (
                  <TableRow key={i}>
                    <TableCell>{g.student_name ?? "—"}</TableCell>
                    <TableCell>{g.subject_name ?? g.subject_code ?? "—"}</TableCell>
                    <TableCell>{g.score ?? "—"}</TableCell>
                    <TableCell>{g.grade ?? "—"}</TableCell>
                    <TableCell>{g.term ?? "—"}</TableCell>
                    <TableCell>{g.academic_year ?? "—"}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

export default ParentAcademicProgress