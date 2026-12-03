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
-- ON DELETE CASCADE on both sides: deleting the parent account removes its
-- claims, and deleting the student's account removes claims about that pupil.
-- `decided_by` is nullable so an admin deletion does not erase the decision
-- trail on the request itself.

CREATE TABLE IF NOT EXISTS parent_link_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  parent_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  student_id UUID NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  admission_number VARCHAR(50) NOT NULL,
  status VARCHAR(16) NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'approved', 'rejected')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  decided_at TIMESTAMPTZ,
  decided_by UUID REFERENCES users(id) ON DELETE SET NULL
);

-- One open claim per (parent, student): a retried registration cannot queue the
-- same request twice, while history (approved/rejected rows) stays unconstrained.
CREATE UNIQUE INDEX IF NOT EXISTS idx_parent_link_requests_one_pending
  ON parent_link_requests (parent_id, student_id)
  WHERE status = 'pending';

-- The admin queue reads pending rows oldest first.
CREATE INDEX IF NOT EXISTS idx_parent_link_requests_status
  ON parent_link_requests (status, created_at);
