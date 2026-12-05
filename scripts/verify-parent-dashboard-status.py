#!/usr/bin/env python3
"""Prove parent pages explain unapproved claims and suppress the card when approved.

The seed paths create pending/rejected parent-link fixtures and exercise the
parent APIs; seed-split puts each unapproved state on a separate parent. Cleanup
requires the printed stamp. The claim form's host pages (/parent/children and
/parent/finance) are fetched as an unlinked and as a linked parent: both must
answer, and neither may carry a server-rendered form, since the form is chosen
on the client from /api/parent - the payload those checks read. This verifier is intentionally local-only: both
URLs must be explicit and loopback, and exactly one local database client must
be selected before any database query or HTTP operation runs.

Examples (replace the local password and psql path):

  python3 scripts/verify-parent-dashboard-status.py seed \
      --base-url http://127.0.0.1:3000 \
      --db-url postgresql://abs_local:<password>@127.0.0.1:5432/absuniv_local \
      --psql /path/to/psql
  python3 scripts/verify-parent-dashboard-status.py cleanup --stamp <stamp> \
      --base-url http://127.0.0.1:3000 \
      --db-url postgresql://abs_local:<password>@127.0.0.1:5432/absuniv_local \
      --psql /path/to/psql

For a containerized PostgreSQL instance, use --db-container <disposable-name>
instead of --psql. Seeding leaves rows for browser inspection; cleanup deletes
rows matching that stamp. Seed output includes a throwaway fixture password.

Stdlib only. Exit codes: 0 checks passed / cleanup verified, 1 a check failed,
2 usage or safety refusal.
"""
import argparse
import ipaddress
import json
import subprocess
import sys
import time
import urllib.error
import urllib.parse
import urllib.request


class Setup(Exception):
    """A prerequisite failed before fixture operations (exit 2)."""


def validate_loopback_url(value, option, schemes=("http", "https")):
    try:
        parsed = urllib.parse.urlsplit(value)
        if parsed.scheme not in schemes or not parsed.hostname:
            raise ValueError("expected one of these schemes with a host: %s"
                             % ", ".join(schemes))
        hostname = parsed.hostname.rstrip(".").lower()
        if hostname == "localhost":
            return
        address = ipaddress.ip_address(hostname)
        if not address.is_loopback:
            raise ValueError("host is not a loopback address")
    except ValueError as error:
        raise Setup("%s must use localhost or a loopback IP: %s" % (option, error))
    except Exception as error:
        raise Setup("%s is not a valid URL: %s" % (option, error))


def quote(value):
    return "'" + str(value).replace("'", "''") + "'"


class Database:
    def __init__(self, url, container=None, psql=None):
        self.url = url
        self.container = container
        self.psql = psql

    def run(self, statement):
        if self.psql:
            argv = [self.psql, self.url, "-X", "-q", "-t", "-A",
                    "-v", "ON_ERROR_STOP=1", "-c", statement]
        else:
            argv = ["docker", "exec", "-i", self.container, "psql", self.url,
                    "-X", "-q", "-t", "-A", "-v", "ON_ERROR_STOP=1", "-c", statement]
        done = subprocess.run(argv, capture_output=True, text=True, timeout=120)
        if done.returncode != 0:
            raise RuntimeError((done.stderr or done.stdout).strip()[:400])
        return [line for line in done.stdout.splitlines() if line.strip()]

    def one(self, statement):
        rows = self.run(statement)
        return rows[0] if rows else ""


def http(base_url, method, path, token=None, payload=None):
    data = json.dumps(payload).encode() if payload is not None else None
    request = urllib.request.Request(base_url.rstrip("/") + path, data=data, method=method)
    request.add_header("Accept", "application/json")
    if data is not None:
        request.add_header("Content-Type", "application/json")
    if token:
        request.add_header("Cookie", "session_token=" + token)
    try:
        with urllib.request.urlopen(request, timeout=45) as response:
            body = response.read().decode("utf-8", "replace")
            return response.status, json.loads(body) if body else {}, response.headers
    except urllib.error.HTTPError as error:
        body = error.read().decode("utf-8", "replace")
        try:
            return error.code, json.loads(body), error.headers
        except ValueError:
            return error.code, {"raw": body[:200]}, error.headers


def page(base_url, path, token=None):
    """The page as served, HTML included.

    /parent/children and /parent/finance mount `ParentClaimNotice`, a client
    component that renders the card and the form from `/api/parent` after it
    loads. The server therefore sends neither the notice nor the
    admission-number form to anyone, and this text cannot say which parent a
    browser would show the form to - it answers what the HTML actually carries.
    Returns (status, text).
    """
    request = urllib.request.Request(base_url.rstrip("/") + path)
    request.add_header("Accept", "text/html")
    if token:
        request.add_header("Cookie", "session_token=" + token)
    try:
        with urllib.request.urlopen(request, timeout=45) as response:
            return response.status, response.read().decode("utf-8", "replace")
    except urllib.error.HTTPError as error:
        return error.code, error.read().decode("utf-8", "replace")


# What the admission-number form renders: the input's id and the card's title.
# Both are client-side markup, so their absence from a page's HTML is expected.
CLAIM_FORM_HTML_MARKERS = ("claim-admission-number", "Link a child to this account")


failures = []


def expect(label, condition, detail=""):
    print("%s %s%s" % ("ok  " if condition else "FAIL", label,
                       (" - " + detail) if detail else ""))
    if not condition:
        failures.append(label)


def login(base, email, password):
    status, body, headers = http(base, "POST", "/api/auth/login",
                                 payload={"email": email, "password": password})
    token = ""
    for part in (headers.get("Set-Cookie") or "").split(";"):
        if part.strip().startswith("session_token="):
            token = part.strip().split("=", 1)[1]
    return status, token, body


def seed(db, base, stamp):
    password = "Fixture-Pass-" + stamp
    parent_email = "fixture.dash.%s.parent@example.invalid" % stamp
    plain_email = "fixture.dash.%s.noclaim@example.invalid" % stamp
    child = {
        "pending": {"admission": "FIX-%s-PENDING" % stamp,
                    "email": "fixture.dash.%s.student-pending@example.invalid" % stamp,
                    "name": "Fixture Pending %s" % stamp},
        "rejected": {"admission": "FIX-%s-REJECTED" % stamp,
                     "email": "fixture.dash.%s.student-rejected@example.invalid" % stamp,
                     "name": "Fixture Rejected %s" % stamp},
        "approved": {"admission": "FIX-%s-APPROVED" % stamp,
                     "email": "fixture.dash.%s.student-approved@example.invalid" % stamp,
                     "name": "Fixture Approved %s" % stamp},
    }

    for student in child.values():
        student["user_id"] = db.run(
            "INSERT INTO users (email, password_hash, full_name, role) "
            "VALUES (%s, 'fixture-not-a-login', %s, 'student') RETURNING id;"
            % (quote(student["email"]), quote(student["name"])))[0]
        student["id"] = db.run(
            "INSERT INTO students (user_id, admission_number, date_of_birth, "
            "enrollment_date, status) VALUES (%s, %s, DATE '2010-01-01', "
            "DATE '2024-09-01', 'active') RETURNING id;"
            % (quote(student["user_id"]), quote(student["admission"])))[0]
    print("seeded: 2 students (%s, %s)" % (child["pending"]["admission"],
                                           child["rejected"]["admission"]))

    status, body, _ = http(base, "POST", "/api/auth/register", payload={
        "firstName": "Fixture", "lastName": "Parent", "email": parent_email,
        "password": password, "role": "parent",
        "childAdmissionNumber": child["pending"]["admission"]})
    parent_id = (body.get("user") or {}).get("id")
    expect("register (parent, child admission no.) answers 201", status == 201,
           "HTTP %s %s" % (status, body.get("error", "")))
    if not parent_id:
        raise Setup("no parent account was created: %s" % body)

    approved = child["approved"]
    approved["subject_code"] = "FIX-%s-APPROVED" % stamp
    approved["class_name"] = "Fixture approved class %s" % stamp
    approved["subject_id"] = db.run(
        "INSERT INTO subjects (name, code, credits) VALUES (%s, %s, 3) RETURNING id;"
        % (quote("Fixture approved subject " + stamp), quote(approved["subject_code"])))[0]
    approved["class_id"] = db.run(
        "INSERT INTO classes (name, level) VALUES (%s, 'fixture') RETURNING id;"
        % quote(approved["class_name"]))[0]
    approved["grade_id"] = db.run(
        "INSERT INTO grades (student_id, subject_id, class_id, score, grade, term, academic_year) "
        "VALUES (%s, %s, %s, 87, 'B', 'Fixture Term', '2026-2027') RETURNING id;"
        % (quote(approved["id"]), quote(approved["subject_id"]),
           quote(approved["class_id"])))[0]
    approved_parent_email = "fixture.dash.%s.approved@example.invalid" % stamp
    status, approved_body, _ = http(base, "POST", "/api/auth/register", payload={
        "firstName": "Fixture", "lastName": "Approved", "email": approved_parent_email,
        "password": password, "role": "parent",
        "childAdmissionNumber": approved["admission"]})
    approved_parent_id = (approved_body.get("user") or {}).get("id")
    expect("approved-case parent registers with pending claim", status == 201
           and approved_body.get("parentLink") == "pending",
           "HTTP %s %s" % (status, approved_body.get("error", "")))
    if not approved_parent_id:
        raise Setup("no approved-case parent account was created")
    admin_id = db.one("SELECT id FROM users WHERE role = 'admin' ORDER BY created_at LIMIT 1;")
    if not admin_id:
        raise Setup("no admin account is available to approve the fixture claim")
    admin_token = "fixture-admin-" + stamp
    db.run(
        "INSERT INTO sessions (user_id, token, expires_at) VALUES (%s, %s, "
        "now() + interval '15 minutes');" % (quote(admin_id), quote(admin_token)))
    status, queue_body, _ = http(base, "GET", "/api/admin/parent-link-requests",
                                 admin_token)
    approved_rows = [row for row in queue_body.get("data", [])
                     if row.get("parent_email") == approved_parent_email]
    expect("approved-case claim appears in admin queue", status == 200 and len(approved_rows) == 1,
           "HTTP %s; %d matching row(s)" % (status, len(approved_rows)))
    if len(approved_rows) != 1:
        raise Setup("could not find exactly one approved-case claim to approve")
    approved["request_id"] = approved_rows[0]["id"]
    status, decision, _ = http(
        base, "PATCH", "/api/admin/parent-link-requests/" + approved["request_id"],
        admin_token, {"action": "approve"})
    expect("admin endpoint approves the fixture claim",
           status == 200 and decision.get("status") == "approved",
           "HTTP %s %s" % (status, decision.get("error", decision.get("status"))))
    expect("approval links the approved-case student to its parent",
           db.one("SELECT parent_id::text FROM students WHERE id = %s;"
                  % quote(approved["id"])) == approved_parent_id)
    status, approved_token, approved_login = login(base, approved_parent_email, password)
    expect("approved-case parent can sign in", status == 200 and bool(approved_token),
           "HTTP %s %s" % (status, approved_login.get("error", "")))
    status, approved_payload, _ = http(base, "GET", "/api/parent", approved_token)
    expect("approved-case parent reports one linked child and no unapproved claims",
           status == 200 and approved_payload.get("childrenCount") == 1
           and not any(row.get("status") in ("pending", "rejected")
                       for row in approved_payload.get("linkRequests", [])),
           "HTTP %s; childrenCount=%s; statuses=%s" % (
               status, approved_payload.get("childrenCount"),
               [row.get("status") for row in approved_payload.get("linkRequests", [])]))
    status, grade_payload, _ = http(base, "GET", "/api/grades", approved_token)
    approved_grades = [row for row in grade_payload.get("data", [])
                       if row.get("id") == approved["grade_id"]]
    # `score` is DECIMAL, which the driver returns as a string ("87.00"); compare
    # the number, not the representation.
    score = approved_grades[0].get("score") if len(approved_grades) == 1 else None
    expect("approved-case parent gets the fixture child's grade", status == 200
           and score is not None and float(score) == 87.0,
           "HTTP %s; matching grade rows=%d" % (status, len(approved_grades)))
    print("Approved case: sign in as %s; dashboard and academic progress should show no "
          "Child link request card, with mark 87 in the grades table." % approved_parent_email)

    db.run(
        "INSERT INTO parent_link_requests (parent_id, student_id, admission_number, "
        "status, created_at, decided_at) VALUES (%s, %s, %s, 'rejected', "
        "now() - interval '1 hour', now());"
        % (quote(parent_id), quote(child["rejected"]["id"]),
           quote(child["rejected"]["admission"])))
    expect("the rejected claim is on file and both children remain unlinked",
           db.one("SELECT coalesce(parent_id::text, '-') FROM students WHERE id = %s;"
                  % quote(child["pending"]["id"])) == "-"
           and db.one("SELECT coalesce(parent_id::text, '-') FROM students WHERE id = %s;"
                      % quote(child["rejected"]["id"])) == "-")

    status, token, body = login(base, parent_email, password)
    expect("the seeded parent can sign in", status == 200 and token != "",
           "HTTP %s %s" % (status, body.get("error", "")))
    if not token:
        raise Setup("no session cookie: the payload cannot be read")

    status, payload, _ = http(base, "GET", "/api/parent", token)
    expect("GET /api/parent answers 200 for the parent", status == 200, "HTTP %s" % status)
    requests = payload.get("linkRequests")
    requests = requests if isinstance(requests, list) else []
    expect("the payload carries exactly the two claims", len(requests) == 2,
           "%d row(s): %s" % (len(requests), [row.get("status") for row in requests]))
    expect("the parent still has no linked child", payload.get("childrenCount") == 0,
           "childrenCount=%s" % payload.get("childrenCount"))
    pending = [row for row in requests if row.get("status") == "pending"]
    rejected = [row for row in requests if row.get("status") == "rejected"]
    expect("one claim is pending", len(pending) == 1, str(len(pending)))
    expect("one claim is rejected", len(rejected) == 1, str(len(rejected)))
    if len(pending) == 1:
        row = pending[0]
        expect("pending row names the right child and admission number",
               row.get("student_name") == child["pending"]["name"]
               and row.get("admission_number") == child["pending"]["admission"],
               "%s / %s" % (row.get("student_name"), row.get("admission_number")))
        expect("pending row has no decision time", row.get("decided_at") is None,
               str(row.get("decided_at")))
    if len(rejected) == 1:
        row = rejected[0]
        expect("rejected row names the right child and admission number",
               row.get("student_name") == child["rejected"]["name"]
               and row.get("admission_number") == child["rejected"]["admission"],
               "%s / %s" % (row.get("student_name"), row.get("admission_number")))
        expect("rejected row carries its decision time", row.get("decided_at") is not None,
               str(row.get("decided_at")))

    status, body, _ = http(base, "POST", "/api/auth/register", payload={
        "firstName": "Fixture", "lastName": "NoClaim", "email": plain_email,
        "password": password, "role": "parent"})
    expect("a parent with no child can register", status == 201,
           "HTTP %s %s" % (status, body.get("error", "")))
    status, token, _ = login(base, plain_email, password)
    status, payload, _ = http(base, "GET", "/api/parent", token)
    expect("a parent with no claims gets an empty claim list",
           payload.get("linkRequests") == [], str(payload.get("linkRequests")))
    expect("a parent with no claims reports no linked child",
           payload.get("childrenCount") == 0,
           "childrenCount=%s" % payload.get("childrenCount"))
    status, _, _ = http(base, "GET", "/api/parent")
    expect("the same endpoint stays 401 without a session", status == 401, "HTTP %s" % status)

    # The claim form's host pages. `/parent/children` and `/parent/finance` are
    # static detail pages that mount `ParentClaimNotice`; the notice and the form
    # are rendered on the client from `/api/parent`, so the HTML carries neither
    # for any parent. These checks cover what the HTML does carry: both pages
    # answer a signed-in parent, and no parent - linked or not - is ever sent a
    # server-rendered form that the client would then have to remove. Whether the
    # form appears is decided by the payload above (childrenCount 0 and no
    # pending claim), which a browser, not an HTTP client, can watch happen.
    for path, heading in (("/parent/children", "My Children"),
                          ("/parent/finance", "Parent Finance")):
        for who, session in (("unlinked", token), ("linked", approved_token)):
            status, html = page(base, path, session)
            served = status == 200 and heading in html
            rendered = [marker for marker in CLAIM_FORM_HTML_MARKERS if marker in html]
            expect("the %s parent gets %s" % (who, path), served,
                   "HTTP %s; heading present=%s" % (status, heading in html))
            expect("%s ships no server-rendered claim form to the %s parent"
                   % (path, who), not rendered,
                   "markers in HTML: %s" % rendered if rendered
                   else "no form markers in the HTML")

    # An admission number is a printed identifier, not a secret. Registration
    # must answer the same way for a number that exists and one that does not,
    # otherwise the public form is an oracle over the student list.
    status_unknown, body_unknown, _ = http(base, "POST", "/api/auth/register", payload={
        "firstName": "Fixture", "lastName": "ProbeUnknown",
        "email": "fixture.dash.%s.probe-unknown@example.invalid" % stamp,
        "password": password, "role": "parent",
        "childAdmissionNumber": "FIX-%s-NO-SUCH-STUDENT" % stamp})
    status_known, body_known, _ = http(base, "POST", "/api/auth/register", payload={
        "firstName": "Fixture", "lastName": "ProbeKnown",
        "email": "fixture.dash.%s.probe-known@example.invalid" % stamp,
        "password": password, "role": "parent",
        "childAdmissionNumber": child["rejected"]["admission"]})
    expect("an unknown admission number answers exactly like a known one",
           status_unknown == status_known == 201
           and sorted(body_unknown) == sorted(body_known)
           and body_unknown.get("parentLink") == body_known.get("parentLink") == "pending"
           and body_unknown.get("message") == body_known.get("message"),
           "unknown: HTTP %s %s; known: HTTP %s %s"
           % (status_unknown, sorted(body_unknown), status_known, sorted(body_known)))
    # The typo still has to reach a human: the claim is queued with no student,
    # the queue marks it unresolved, and it can be rejected but not approved.
    unknown_admission = "FIX-%s-NO-SUCH-STUDENT" % stamp
    unresolved_id = db.one(
        "SELECT id FROM parent_link_requests WHERE admission_number = %s "
        "AND student_id IS NULL ORDER BY created_at DESC LIMIT 1;" % quote(unknown_admission))
    expect("the unknown admission number is queued as an unresolved claim",
           unresolved_id != "", str(unresolved_id))
    status, queue_body, _ = http(base, "GET", "/api/admin/parent-link-requests",
                                 admin_token)
    unresolved_rows = [row for row in queue_body.get("data", [])
                       if row.get("id") == unresolved_id]
    expect("the admin queue shows the claim with no student and no admission number match",
           status == 200 and len(unresolved_rows) == 1
           and unresolved_rows[0].get("student_unresolved") is True
           and unresolved_rows[0].get("student_name") is None
           and unresolved_rows[0].get("linked_to_someone_else") is False,
           "HTTP %s; %s" % (status, unresolved_rows[:1]))
    status, decision, _ = http(base, "PATCH",
                               "/api/admin/parent-link-requests/" + unresolved_id,
                               admin_token, {"action": "approve"})
    expect("approving an unresolved claim is refused", status == 409,
           "HTTP %s %s" % (status, decision.get("error", "")))
    status, token_unknown, _ = login(
        base, "fixture.dash.%s.probe-unknown@example.invalid" % stamp, password)
    status, unknown_payload, _ = http(base, "GET", "/api/parent", token_unknown)
    expect("the mistyping parent is shown no claim, so the reply stays no oracle",
           status == 200 and unknown_payload.get("linkRequests") == [],
           "HTTP %s; %s" % (status, unknown_payload.get("linkRequests")))

    # "Sign up again with the right number" cannot work: the address is taken.
    # The parent corrects the number from the account they already have, and the
    # reply stays as silent about the result as registration was.
    unknown_parent_id = (body_unknown.get("user") or {}).get("id")
    status_wrong, body_wrong, _ = http(
        base, "POST", "/api/parent/link-requests", token_unknown,
        {"admissionNumber": "FIX-%s-STILL-WRONG" % stamp})
    status_right, body_right, _ = http(
        base, "POST", "/api/parent/link-requests", token_unknown,
        {"admissionNumber": child["rejected"]["admission"]})
    expect("a parent can submit a corrected admission number from their account",
           status_wrong == status_right == 201
           and body_right.get("parentLink") == "pending",
           "wrong: HTTP %s %s; right: HTTP %s %s"
           % (status_wrong, body_wrong.get("error", ""),
              status_right, body_right.get("error", "")))
    expect("the correction answers the same for a real and an invented number",
           sorted(body_wrong) == sorted(body_right)
           and body_wrong.get("message") == body_right.get("message"),
           "wrong: %s; right: %s" % (sorted(body_wrong), sorted(body_right)))
    expect("the correction rewrites the pending claim in place, now with its student",
           db.one("SELECT coalesce(student_id::text, '-') FROM parent_link_requests "
                  "WHERE id = %s;" % quote(unresolved_id)) == child["rejected"]["id"],
           db.one("SELECT coalesce(student_id::text, '-') FROM parent_link_requests "
                  "WHERE id = %s;" % quote(unresolved_id)))
    status, queue_body, _ = http(base, "GET", "/api/admin/parent-link-requests",
                                 admin_token)
    corrected_rows = [row for row in queue_body.get("data", [])
                      if row.get("id") == unresolved_id]
    expect("the queue now shows the corrected claim as resolved",
           status == 200 and len(corrected_rows) == 1
           and corrected_rows[0].get("student_unresolved") is False
           and corrected_rows[0].get("student_name") == child["rejected"]["name"],
           "HTTP %s; %s" % (status, corrected_rows[:1]))
    status, decision, _ = http(base, "PATCH",
                               "/api/admin/parent-link-requests/" + unresolved_id,
                               admin_token, {"action": "approve"})
    expect("the corrected claim can be approved",
           status == 200 and decision.get("status") == "approved",
           "HTTP %s %s" % (status, decision.get("error", decision.get("status"))))
    expect("approval links the child to the parent who corrected the number",
           db.one("SELECT coalesce(parent_id::text, '-') FROM students WHERE id = %s;"
                  % quote(child["rejected"]["id"])) == unknown_parent_id)

    # A decided claim is history: a later submission opens a new row rather than
    # rewriting it, and a row that still resolves to nothing can be rejected.
    status, body, _ = http(base, "POST", "/api/parent/link-requests", token_unknown,
                           {"admissionNumber": "FIX-%s-STILL-WRONG-2" % stamp})
    expect("a submission after approval opens a new claim",
           status == 201 and body.get("parentLink") == "pending", "HTTP %s %s" % (status, body))
    status, queue_body, _ = http(base, "GET", "/api/admin/parent-link-requests",
                                 admin_token)
    follow_up = [row for row in queue_body.get("data", [])
                 if row.get("parent_email") ==
                 "fixture.dash.%s.probe-unknown@example.invalid" % stamp]
    expect("the follow-up claim is queued with no student",
           status == 200 and len(follow_up) == 1
           and follow_up[0].get("student_unresolved") is True,
           "%d row(s): %s" % (len(follow_up), follow_up[:1]))
    if len(follow_up) == 1:
        status, decision, _ = http(base, "PATCH",
                                   "/api/admin/parent-link-requests/" + follow_up[0]["id"],
                                   admin_token, {"action": "approve"})
        expect("approving the follow-up claim is refused", status == 409,
               "HTTP %s %s" % (status, decision.get("error", "")))
        status, decision, _ = http(base, "PATCH",
                                   "/api/admin/parent-link-requests/" + follow_up[0]["id"],
                                   admin_token, {"action": "reject"})
        expect("an admin can reject an unresolved claim to clear the queue",
               status == 200 and decision.get("status") == "rejected",
               "HTTP %s %s" % (status, decision.get("error", decision.get("status"))))

    # The parent may be on the phone, so an admin saves the corrected number in
    # the queue. The rewrite resolves the claim only: students.parent_id is still
    # written by Approve, never by a correction.
    adminfix_email = "fixture.dash.%s.probe-adminfix@example.invalid" % stamp
    adminfix_admission = "FIX-%s-ADMIN-NOPE" % stamp
    status, adminfix_body, _ = http(base, "POST", "/api/auth/register", payload={
        "firstName": "Fixture", "lastName": "ProbeAdminFix", "email": adminfix_email,
        "password": password, "role": "parent",
        "childAdmissionNumber": adminfix_admission})
    adminfix_id = db.one(
        "SELECT id FROM parent_link_requests WHERE admission_number = %s "
        "AND student_id IS NULL ORDER BY created_at DESC LIMIT 1;" % quote(adminfix_admission))
    expect("the admin-correction parent's mistyped claim is queued unresolved",
           status == 201 and adminfix_id != "", "HTTP %s; id=%s" % (status, adminfix_id))

    def correct_claim(admission, request_id=None, session_token=None):
        return http(base, "PATCH",
                    "/api/admin/parent-link-requests/" + (request_id or adminfix_id),
                    session_token if session_token is not None else admin_token,
                    {"action": "correct", "admissionNumber": admission})

    status, decision, _ = correct_claim("FIX-%s-ADMIN-STILL-WRONG" % stamp)
    expect("correcting to a number that matches no student is refused",
           status == 404, "HTTP %s %s" % (status, decision.get("error", "")))
    status, decision, _ = correct_claim(child["rejected"]["admission"])
    expect("correcting onto a child linked to another parent is refused",
           status == 409, "HTTP %s %s" % (status, decision.get("error", "")))
    status, decision, _ = correct_claim(child["pending"]["admission"],
                                        session_token=token_unknown)
    expect("a parent cannot correct a claim from the admin queue",
           status == 401, "HTTP %s" % status)
    status, decision, _ = correct_claim(child["pending"]["admission"])
    expect("an admin can save the corrected number on an unresolved claim",
           status == 200 and decision.get("status") == "pending",
           "HTTP %s %s" % (status, decision.get("error", decision.get("status"))))
    expect("the admin correction does not link the child by itself",
           db.one("SELECT coalesce(parent_id::text, '-') FROM students WHERE id = %s;"
                  % quote(child["pending"]["id"])) == "-")
    status, queue_body, _ = http(base, "GET", "/api/admin/parent-link-requests",
                                 admin_token)
    fixed_rows = [row for row in queue_body.get("data", [])
                  if row.get("id") == adminfix_id]
    expect("the queue now shows the corrected claim as resolved",
           status == 200 and len(fixed_rows) == 1
           and fixed_rows[0].get("student_unresolved") is False
           and fixed_rows[0].get("student_name") == child["pending"]["name"],
           "HTTP %s; %s" % (status, fixed_rows[:1]))
    status, decision, _ = http(base, "PATCH",
                               "/api/admin/parent-link-requests/" + adminfix_id,
                               admin_token, {"action": "approve"})
    expect("the corrected claim can then be approved",
           status == 200 and decision.get("status") == "approved",
           "HTTP %s %s" % (status, decision.get("error", decision.get("status"))))
    expect("approval links the corrected child to the admin-correction parent",
           db.one("SELECT coalesce(parent_id::text, '-') FROM students WHERE id = %s;"
                  % quote(child["pending"]["id"])) ==
           (adminfix_body.get("user") or {}).get("id"))

    print()
    print("STAMP=%s" % stamp)
    print("EMAIL=%s" % parent_email)
    print("PASSWORD=%s" % password)
    print("Card should show pending %s and declined %s" %
          (child["pending"]["admission"], child["rejected"]["admission"]))


def seed_split(db, base, stamp):
    """One parent with only a pending claim, another with only a refused one."""
    password = "Fixture-Pass-" + stamp
    parents = {
        "pending": {
            "email": "fixture.split.%s.pending@example.invalid" % stamp,
            "admission": "FIX-%s-SPLIT-PENDING" % stamp,
            "student_email": "fixture.split.%s.pending.student@example.invalid" % stamp,
            "student_name": "Fixture Split Pending %s" % stamp,
        },
        "rejected": {
            "email": "fixture.split.%s.rejected@example.invalid" % stamp,
            "admission": "FIX-%s-SPLIT-REJECTED" % stamp,
            "student_email": "fixture.split.%s.rejected.student@example.invalid" % stamp,
            "student_name": "Fixture Split Rejected %s" % stamp,
        },
    }
    for parent in parents.values():
        parent["student_user_id"] = db.run(
            "INSERT INTO users (email, password_hash, full_name, role) "
            "VALUES (%s, 'fixture-not-a-login', %s, 'student') RETURNING id;"
            % (quote(parent["student_email"]), quote(parent["student_name"])))[0]
        parent["student_id"] = db.run(
            "INSERT INTO students (user_id, admission_number, date_of_birth, "
            "enrollment_date, status) VALUES (%s, %s, DATE '2010-01-01', "
            "DATE '2024-09-01', 'active') RETURNING id;"
            % (quote(parent["student_user_id"]), quote(parent["admission"])))[0]
    print("seeded: 2 students (%s, %s)" % (parents["pending"]["admission"],
                                           parents["rejected"]["admission"]))

    status, body, _ = http(base, "POST", "/api/auth/register", payload={
        "firstName": "Fixture", "lastName": "Pending",
        "email": parents["pending"]["email"], "password": password, "role": "parent",
        "childAdmissionNumber": parents["pending"]["admission"]})
    parents["pending"]["id"] = (body.get("user") or {}).get("id")
    expect("the pending parent registers (201)", status == 201,
           "HTTP %s %s" % (status, body.get("error", "")))
    status, body, _ = http(base, "POST", "/api/auth/register", payload={
        "firstName": "Fixture", "lastName": "Rejected",
        "email": parents["rejected"]["email"], "password": password, "role": "parent"})
    parents["rejected"]["id"] = (body.get("user") or {}).get("id")
    expect("the refused parent registers (201)", status == 201,
           "HTTP %s %s" % (status, body.get("error", "")))
    if not parents["rejected"]["id"]:
        raise Setup("no refused parent account: %s" % body)

    db.run(
        "INSERT INTO parent_link_requests (parent_id, student_id, admission_number, "
        "status, created_at, decided_at) VALUES (%s, %s, %s, 'rejected', "
        "now() - interval '1 hour', now());"
        % (quote(parents["rejected"]["id"]), quote(parents["rejected"]["student_id"]),
           quote(parents["rejected"]["admission"])))
    for key, parent in parents.items():
        other = "rejected" if key == "pending" else "pending"
        status, token, body = login(base, parent["email"], password)
        expect("the %s parent can sign in" % key, status == 200 and token != "",
               "HTTP %s %s" % (status, body.get("error", "")))
        if not token:
            raise Setup("no session for the %s parent: %s" % (key, body))
        status, payload, _ = http(base, "GET", "/api/parent", token)
        requests = payload.get("linkRequests")
        requests = requests if isinstance(requests, list) else []
        expect("the %s parent's payload carries exactly one claim" % key, len(requests) == 1,
               "%d row(s): %s" % (len(requests), [row.get("status") for row in requests]))
        row = requests[0] if requests else {}
        expect("that claim is %s" % key, row.get("status") == key, str(row.get("status")))
        expect("it names the %s parent's own child and admission number" % key,
               row.get("student_name") == parent["student_name"]
               and row.get("admission_number") == parent["admission"],
               "%s / %s" % (row.get("student_name"), row.get("admission_number")))
        expect("the %s parent is not shown the %s claim" % (key, other),
               all(item.get("status") != other for item in requests),
               str([item.get("status") for item in requests]))
        expect("the %s parent has no linked child" % key, payload.get("childrenCount") == 0,
               "childrenCount=%s" % payload.get("childrenCount"))

    print()
    print("STAMP=%s" % stamp)
    print("PENDING_EMAIL=%s" % parents["pending"]["email"])
    print("REJECTED_EMAIL=%s" % parents["rejected"]["email"])
    print("PASSWORD=%s" % password)
    print("Pending card text should name %s; declined text should name %s" %
          (parents["pending"]["admission"], parents["rejected"]["admission"]))


def cleanup(db, stamp):
    like = quote("%" + stamp + "%")
    admission = quote("FIX-" + stamp + "%")
    statements = [
        "DELETE FROM parent_link_requests WHERE student_id IN "
        "(SELECT id FROM students WHERE admission_number LIKE %s) OR parent_id IN "
        "(SELECT id FROM users WHERE email LIKE %s);" % (admission, like),
        "DELETE FROM grades WHERE student_id IN "
        "(SELECT id FROM students WHERE admission_number LIKE %s);" % admission,
        "DELETE FROM sessions WHERE user_id IN (SELECT id FROM users WHERE email LIKE %s);" % like,
        "DELETE FROM students WHERE admission_number LIKE %s;" % admission,
        "DELETE FROM users WHERE email LIKE %s;" % like,
        "DELETE FROM subjects WHERE code = %s;" % quote("FIX-" + stamp + "-APPROVED"),
        "DELETE FROM classes WHERE name = %s;" % quote("Fixture approved class " + stamp),
    ]
    for statement in statements:
        db.run(statement)
    leftovers = db.one(
        "SELECT (SELECT count(*) FROM users WHERE email LIKE %s) || '/' || "
        "(SELECT count(*) FROM students WHERE admission_number LIKE %s) || '/' || "
        "(SELECT count(*) FROM parent_link_requests WHERE admission_number LIKE %s) || '/' || "
        "(SELECT count(*) FROM sessions s JOIN users u ON u.id = s.user_id WHERE u.email LIKE %s) || '/' || "
        "(SELECT count(*) FROM grades g JOIN students st ON st.id = g.student_id "
        "WHERE st.admission_number LIKE %s) || '/' || "
        "(SELECT count(*) FROM subjects WHERE code = %s) || '/' || "
        "(SELECT count(*) FROM classes WHERE name = %s);"
        % (like, admission, admission, like, admission,
           quote("FIX-" + stamp + "-APPROVED"), quote("Fixture approved class " + stamp)))
    expect("cleanup leaves no rows behind (users/students/claims/sessions/grades/subjects/classes)",
           leftovers == "0/0/0/0/0/0/0", leftovers)


def main():
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("mode", choices=["seed", "seed-split", "cleanup"])
    parser.add_argument("--base-url", required=True,
                        help="explicit app URL using localhost or a loopback IP")
    parser.add_argument("--db-url", required=True,
                        help="explicit PostgreSQL URL using localhost or a loopback IP")
    parser.add_argument("--db-container", default=None,
                        help="explicit disposable local PostgreSQL container name")
    parser.add_argument("--psql", default=None,
                        help="local psql binary; alternative to --db-container")
    parser.add_argument("--stamp", default=None,
                        help="the stamp `seed` printed; required for cleanup")
    args = parser.parse_args()

    # Validate every destination before the first database query or HTTP request.
    try:
        validate_loopback_url(args.base_url, "--base-url")
        validate_loopback_url(args.db_url, "--db-url", ("postgres", "postgresql"))
        if bool(args.db_container) == bool(args.psql):
            raise Setup("provide exactly one of --db-container or --psql")
        if args.mode == "cleanup" and not args.stamp:
            raise Setup("cleanup needs --stamp (the value `seed` printed)")
        db = Database(args.db_url, args.db_container, args.psql)
        db.run("SELECT 1;")
    except Setup as error:
        print("ABORT:", error)
        return 2
    except Exception as error:  # noqa: BLE001 - reported, not raised
        print("ABORT: cannot reach the local database: %s" % error)
        return 2

    print("API: %s" % args.base_url)
    try:
        if args.mode in ("seed", "seed-split"):
            stamp = time.strftime("%Y%m%d%H%M%S")
            print("fixture stamp: %s" % stamp)
            if args.mode == "seed":
                seed(db, args.base_url, stamp)
            else:
                seed_split(db, args.base_url, stamp)
        else:
            print("fixture stamp: %s" % args.stamp)
            cleanup(db, args.stamp)
    except Setup as error:
        print("ABORT:", error)
        return 2
    except Exception as error:  # noqa: BLE001 - reported, not raised
        print("ABORT: %s" % error)
        return 2

    print()
    print("RESULT: %s" % ("all checks passed" if not failures else
                          "%d check(s) failed: %s" % (len(failures), ", ".join(failures))))
    return 0 if not failures else 1


if __name__ == "__main__":
    sys.exit(main())
