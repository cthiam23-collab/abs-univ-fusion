import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { cn } from "@/lib/utils"

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
]

/**
 * "3 December 2026", spelled out in UTC.
 *
 * `toLocaleDateString()` reads the reader's locale and timezone: the same
 * decision rendered as "3.12.2026" in one browser and could even move to the
 * previous day for a reader west of UTC. `decided_at` is a timestamp, so the day
 * is read back in UTC and the month never comes from locale data.
 */
function formatDecisionDate(value: string | null): string {
  if (!value) return ""
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ""
  return `${date.getUTCDate()} ${MONTHS[date.getUTCMonth()]} ${date.getUTCFullYear()}`
}

/** One row of `parent_link_requests`, as `/api/parent` returns it. */
export interface LinkRequestStatus {
  status: string
  admission_number: string
  student_name: string
  created_at: string | null
  decided_at: string | null
}

/**
 * Why a parent is looking at zeroes.
 *
 * `students.parent_id` is only written when an admin approves a claim, so a
 * parent whose claim is still queued - or was declined - has no linked child and
 * every page reads empty. The claim rows say which case it is; approved rows are
 * history and say nothing here. Renders nothing when there is nothing to say, so
 * a page can drop it in unconditionally.
 */
export function LinkRequestNotice({
  requests,
  className,
}: {
  requests?: LinkRequestStatus[] | null
  className?: string
}) {
  const rows = Array.isArray(requests) ? requests : []
  const pendingRequests = rows.filter((request) => request.status === "pending")
  const rejectedRequests = rows.filter((request) => request.status === "rejected")

  if (pendingRequests.length === 0 && rejectedRequests.length === 0) return null

  return (
    <Card className={cn("border-amber-200", className)}>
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
        {rejectedRequests.map((request) => {
          const decidedOn = formatDecisionDate(request.decided_at)
          return (
            <p
              key={`rejected-${request.admission_number}-${request.created_at}`}
              className="text-amber-900"
            >
              The request to link <span className="font-medium">{request.student_name}</span>{" "}
              (admission {request.admission_number}) was declined
              {decidedOn ? ` on ${decidedOn}` : ""}
              . Contact the school office if this looks wrong.
            </p>
          )
        })}
      </CardContent>
    </Card>
  )
}

export default LinkRequestNotice
