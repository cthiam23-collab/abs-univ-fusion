"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"

/**
 * The way out of an unlinked account.
 *
 * Registration cannot be repeated for an address, so a parent who mistyped the
 * admission number had no way to correct it. This submits the number from the
 * account that already exists; the reply says nothing about whether it matched a
 * student, which is what keeps the form from answering "does this number exist?"
 * for anyone willing to sign up once.
 */
export function ParentClaimForm({ className }: { className?: string }) {
  const [admissionNumber, setAdmissionNumber] = useState("")
  const [busy, setBusy] = useState(false)
  const [sent, setSent] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const value = admissionNumber.trim()
    if (!value) {
      setError("Enter your child's admission number.")
      return
    }

    setBusy(true)
    setError(null)
    try {
      const response = await fetch("/api/parent/link-requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ admissionNumber: value }),
      })
      const data = await response.json().catch(() => ({}))
      if (!response.ok) {
        throw new Error(data.error || "Failed to send the request")
      }
      setSent(true)
      setAdmissionNumber("")
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to send the request")
    } finally {
      setBusy(false)
    }
  }

  if (sent) {
    return (
      <Card className={cn("border-amber-200", className)}>
        <CardHeader>
          <CardTitle className="text-amber-900">Request sent</CardTitle>
          <CardDescription>
            The school office will check the number against the student records and link your
            child once it is approved. Nothing is linked yet.
          </CardDescription>
        </CardHeader>
      </Card>
    )
  }

  return (
    <Card className={cn("border-amber-200", className)}>
      <CardHeader>
        <CardTitle className="text-amber-900">Link a child to this account</CardTitle>
        <CardDescription>
          Enter your child&apos;s admission number. The school office approves the link before
          any grades, fees or messages become visible.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={submit} className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="flex-1">
            <label htmlFor="claim-admission-number" className="mb-1 block text-sm font-medium">
              Admission number
            </label>
            <Input
              id="claim-admission-number"
              name="admissionNumber"
              value={admissionNumber}
              onChange={(event) => setAdmissionNumber(event.target.value)}
              placeholder="e.g. ABS-2026-0142"
              maxLength={50}
              autoComplete="off"
              disabled={busy}
            />
          </div>
          <Button type="submit" disabled={busy}>
            {busy ? "Sending..." : "Send request"}
          </Button>
        </form>
        {error && <p className="mt-2 text-sm text-destructive">{error}</p>}
      </CardContent>
    </Card>
  )
}

export default ParentClaimForm
