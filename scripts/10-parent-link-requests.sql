-- Parent → student link requests.
--
-- Registration used to write `students.parent_id` as soon as the form carried a
-- child admission number, so anyone who knew a number could read that pupil's
-- grades and fees. The admission number is a printed identifier, not a secret.
--
-- A request is therefore a *claim*: the parent account names the student, and
-- `students.parent_id` is only written when an admin approves it
-- (`PATCH /api/admin/parent-link-requests/[id]`). Nothing reads this table
-- except the admin queue, and no other table points at it.
--
-- `student_id` is stored next to `admission_number` on purpose: the number is
-- what the parent typed (kept for the record), the id is what the approval
-- acts on, so a later edit of the number cannot retarget the link.
--
-- `student_id` is nullable: a mistyped admission number resolves to no student,
-- but the claim still has to reach an administrator, otherwise the parent waits
-- forever with nothing in the queue. Such a row is `student_id IS NULL`, shows
-- in the queue as unresolved, and cannot be approved until a corrected number
-- resolves it: the admin can save that number from the queue itself, the parent
-- can submit it from their account, and otherwise the claim is rejected. The
-- reply to the parent is identical in both cases,
-- so the public form stays no oracle over the printed numbers.
--
-- ON DELETE CASCADE on both sides: deleting the parent account removes its
-- claims, and deleting the student's account removes claims about that pupil.
-- `decided_by` is nullable so an admin deletion does not erase the decision
-- trail on the request itself.

CREATE TABLE IF NOT EXISTS parent_link_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  parent_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  student_id UUID REFERENCES students(id) ON DELETE CASCADE,
  admission_number VARCHAR(50) NOT NULL,
  status VARCHAR(16) NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'approved', 'rejected')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  decided_at TIMESTAMPTZ,
  decided_by UUID REFERENCES users(id) ON DELETE SET NULL
);

-- Re-running this script on an existing database: CREATE TABLE IF NOT EXISTS
-- leaves the old NOT NULL in place, so the relaxation is applied explicitly and
-- the statement is safe to repeat.
ALTER TABLE parent_link_requests ALTER COLUMN student_id DROP NOT NULL;

-- One open claim per (parent, student): a retried registration cannot queue the
-- same request twice, while history (approved/rejected rows) stays unconstrained.
-- A NULL student_id never conflicts here (NULLs are distinct in a unique index),
-- which is what lets one parent hold several unresolved claims.
CREATE UNIQUE INDEX IF NOT EXISTS idx_parent_link_requests_one_pending
  ON parent_link_requests (parent_id, student_id)
  WHERE status = 'pending';

-- The admin queue reads pending rows oldest first.
CREATE INDEX IF NOT EXISTS idx_parent_link_requests_status
  ON parent_link_requests (status, created_at);
