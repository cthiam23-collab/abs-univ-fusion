#!/usr/bin/env python3
"""Prove the parent -> child link approval flow end to end, against a live site.

Seeds three students (with one grade each) and an admin session, then drives the
real endpoints:

  1. a parent registers naming a child's admission number
       -> 201 with parentLink "pending", the child stays unlinked in the
          database, one pending request exists, and the parent sees no grades
  2. an admin lists the queue and approves
       -> 200, students.parent_id is written, the parent now sees exactly that
          child's grade
  3. a second parent claims the same, already linked child
       -> approval is refused with 409 and the first parent keeps the link; the
          refused request stays pending for a human to look at
  4. a third parent's claim is rejected
       -> 200 rejected, the child stays unlinked, that parent still sees nothing
  5. an already decided request cannot be approved again (409)
  6. a second pending claim for the same (parent, student) is refused by the
     unique index
  7. an unknown admission number is queued as an unresolved claim (201, the same
     reply as a real number), the parent corrects it from their own account, and
     the corrected claim is then approved
  8. an admin corrects an unresolved claim from the queue: a missing number, a
     number that matches no student, a child linked to another parent and a
     duplicate claim are refused (400/404/409), the claim is rewritten without
     linking the child, a resolved claim is not corrected again (409), and the
     corrected claim is then approved
  9. the admin queue is refused without an admin session, and a parent cannot
     approve or correct a claim (401)
 10. the claim form's host pages (/parent/children, /parent/finance) answer both
     an unlinked and a linked parent and carry no server-rendered form; the form
     itself is chosen on the client from /api/parent, whose childrenCount is
     asserted here

The parent accounts are created through POST /api/auth/register and signed in
through POST /api/auth/login, so the password path and the session cookie are
part of the check. Only the students, their user rows and the admin session are
inserted directly - the admin's password is not something this script should know.

Every row carries the run's stamp in its email / admission number / code, and
cleanup deletes by that stamp, so a failed run cannot touch real records.

stdlib only: it runs on the host where nothing can be installed.

Usage
  python3 scripts/verify-parent-link-flow.py
  python3 scripts/verify-parent-link-flow.py --base-url http://127.0.0.1:3000
  python3 scripts/verify-parent-link-flow.py --keep      # leave rows in place

Database access: `abs_DATABASE_URL` (or /etc/hermes/abs-db-url) through
`docker exec <container> psql`, unless --psql points at a psql binary.

Exit codes: 0 all checks passed, 1 a check failed, 2 usage or setup refusal.
"""
import argparse
import json
import os
import secrets
import subprocess
import sys
import time
import urllib.error
import urllib.request

DEFAULT_BASE_URL = "https://www.abs-univ.com"
DEFAULT_DB_CONTAINER = "supabase-db-k2f4oqha2yn4jxkmiz4i5efl"
DB_URL_FILE = "/etc/hermes/abs-db-url"
STAMP = time.strftime("%Y%m%d%H%M%S")
PASSWORD = "Fixture-" + STAMP


class Setup(Exception):
    """Something needed before any check can run (exit 2)."""


def quote(value):
    return "'" + str(value).replace("'", "''") + "'"


class Database:
    def __init__(self, url, container=None, psql=None):
        if not url:
            raise Setup("no database URL: set abs_DATABASE_URL or use --db-url")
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

    def fails(self, statement, needle):
        """True when the statement is refused and the error mentions `needle`."""
        try:
            self.run(statement)
        except RuntimeError as error:
            return needle.lower() in str(error).lower()
        return False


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
    component that renders the notice and the admission-number form from
    `/api/parent` after it loads. The server sends neither to anyone, so this
    text cannot say which parent a browser would show the form to - it answers
    what the HTML actually carries. Returns (status, text).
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


class Fixture:
    def __init__(self, db):
        self.db = db
        self.subject_id = None
        self.class_id = None
        self.admin_token = secrets.token_hex(24)
        self.admin_id = None
        self.students = {}     # "s1"/"s2"/"s3" -> {"id", "user_id", "admission"}
        self.grades = {}
        self.parents = {}      # "p1".."p5" -> {"id" (once registered), "email", "name"}
        self.requests = {}     # "p1".."p5" -> request id, filled as the queue shows them
        self.subject_code = "FIX-%s" % STAMP
        self.class_name = "Fixture class %s" % STAMP
        for key in ("s1", "s2", "s3"):
            self.students[key] = {"admission": "FIX-%s-%s" % (STAMP, key.upper()),
                                  "email": "fixture.link.%s.%s.student@example.invalid"
                                           % (STAMP, key)}
        # p4 and p5 register with an unknown admission number, so they must be
        # fresh addresses: a duplicate email is refused before the child is ever
        # looked up.
        for key in ("p1", "p2", "p3", "p4", "p5"):
            self.parents[key] = {"email": "fixture.link.%s.%s@example.invalid" % (STAMP, key),
                                 "name": "Fixture parent " + key.upper()}

    # -- setup -------------------------------------------------------------
    def seed(self):
        self.admin_id = self.db.one(
            "SELECT id FROM users WHERE role = 'admin' ORDER BY created_at LIMIT 1;")
        if not self.admin_id:
            raise Setup("no admin account in the database: the queue cannot be driven")
        self.db.run(
            "INSERT INTO sessions (user_id, token, expires_at) VALUES (%s, %s, "
            "now() + interval '30 minutes');" % (quote(self.admin_id), quote(self.admin_token)))

        self.subject_id = self.db.run(
            "INSERT INTO subjects (name, code, credits) VALUES (%s, %s, 3) RETURNING id;"
            % (quote("Fixture subject " + STAMP), quote(self.subject_code)))[0]
        self.class_id = self.db.run(
            "INSERT INTO classes (name, level) VALUES (%s, %s) RETURNING id;"
            % (quote(self.class_name), quote("fixture")))[0]

        for key, student in self.students.items():
            student["user_id"] = self.db.run(
                "INSERT INTO users (email, password_hash, full_name, role) "
                "VALUES (%s, 'fixture-not-a-login', %s, 'student') RETURNING id;"
                % (quote(student["email"]), quote("Fixture student " + key.upper())))[0]
            student["id"] = self.db.run(
                "INSERT INTO students (user_id, admission_number, date_of_birth, "
                "enrollment_date, status) VALUES (%s, %s, DATE '2010-01-01', "
                "DATE '2024-09-01', 'active') RETURNING id;"
                % (quote(student["user_id"]), quote(student["admission"])))[0]
            self.grades[key] = self.db.run(
                "INSERT INTO grades (student_id, subject_id, class_id, score, grade, term, "
                "academic_year) VALUES (%s, %s, %s, 95, 'A', 'Term 1', '2026-2027') RETURNING id;"
                % (quote(student["id"]), quote(self.subject_id), quote(self.class_id)))[0]

    # -- cleanup -----------------------------------------------------------
    def cleanup(self):
        stamp = "%" + STAMP + "%"
        statements = [
            "DELETE FROM parent_link_requests WHERE parent_id IN "
            "(SELECT id FROM users WHERE email LIKE %s) OR student_id IN "
            "(SELECT id FROM students WHERE admission_number LIKE %s);"
            % (quote(stamp), quote("FIX-" + STAMP + "%")),
            "DELETE FROM grades WHERE student_id IN (SELECT id FROM students "
            "WHERE admission_number LIKE %s);" % quote("FIX-" + STAMP + "%"),
            "DELETE FROM sessions WHERE user_id IN (SELECT id FROM users WHERE email LIKE %s) "
            "OR token = %s;" % (quote(stamp), quote(self.admin_token)),
            "DELETE FROM students WHERE admission_number LIKE %s;" % quote("FIX-" + STAMP + "%"),
            "DELETE FROM users WHERE email LIKE %s;" % quote(stamp),
            "DELETE FROM subjects WHERE code = %s;" % quote(self.subject_code),
            "DELETE FROM classes WHERE name = %s;" % quote(self.class_name),
        ]
        for statement in statements:
            self.db.run(statement)

    def leftovers(self):
        """users / students / grades / requests / subjects / sessions."""
        return self.db.one(
            "SELECT (SELECT count(*) FROM users WHERE email LIKE %s) || '/' || "
            "(SELECT count(*) FROM students WHERE admission_number LIKE %s) || '/' || "
            "(SELECT count(*) FROM grades g JOIN subjects s ON s.id = g.subject_id "
            "WHERE s.code = %s) || '/' || (SELECT count(*) FROM parent_link_requests r "
            "JOIN students st ON st.id = r.student_id WHERE st.admission_number LIKE %s) || '/' || "
            "(SELECT count(*) FROM subjects WHERE code = %s) || '/' || "
            "(SELECT count(*) FROM sessions WHERE token = %s);"
            % (quote("%" + STAMP + "%"), quote("FIX-" + STAMP + "%"), quote(self.subject_code),
               quote("FIX-" + STAMP + "%"), quote(self.subject_code), quote(self.admin_token)))

    # -- helpers used by the checks ---------------------------------------
    def link_of(self, key):
        return self.db.one("SELECT coalesce(parent_id::text, '-') FROM students WHERE id = %s;"
                           % quote(self.students[key]["id"]))

    def request_status(self, request_id):
        return self.db.one("SELECT status FROM parent_link_requests WHERE id = %s;"
                           % quote(request_id))


failures = []


def expect(label, condition, detail=""):
    print("%s %s%s" % ("ok  " if condition else "FAIL", label, (" - " + detail) if detail else ""))
    if not condition:
        failures.append(label)


def main():
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--base-url", default=os.environ.get("ABS_BASE_URL", DEFAULT_BASE_URL))
    parser.add_argument("--db-url", default=os.environ.get("abs_DATABASE_URL"))
    parser.add_argument("--db-container", default=os.environ.get("ABS_DB_CONTAINER", DEFAULT_DB_CONTAINER))
    parser.add_argument("--psql", default=None, help="use this psql binary instead of docker exec")
    parser.add_argument("--keep", action="store_true", help="leave the fixture rows in place")
    parser.add_argument("--timeout", type=int, default=120,
                        help="seconds to wait for the API to answer (deploys rotate containers)")
    args = parser.parse_args()

    url = args.db_url
    if not url and os.path.exists(DB_URL_FILE):
        with open(DB_URL_FILE, encoding="utf-8") as handle:
            url = handle.read().strip()
    try:
        db = Database(url, args.db_container, args.psql)
        db.run("SELECT 1;")
    except Setup as error:
        print("ABORT:", error)
        return 2
    except Exception as error:  # noqa: BLE001 - reported, not raised
        print("ABORT: cannot reach the database: %s" % error)
        return 2

    base = args.base_url
    fixture = Fixture(db)
    print("fixture stamp: %s" % STAMP)
    print("API: %s" % base)
    code = 1
    try:
        fixture.seed()
        print("seeded: admin queue driver, 3 students (%s / %s / %s) with one grade each"
              % (fixture.students["s1"]["admission"], fixture.students["s2"]["admission"],
                 fixture.students["s3"]["admission"]))

        def register(key, admission):
            result = http(base, "POST", "/api/auth/register", payload={
                "firstName": "Fixture",
                "lastName": key.upper(),
                "email": fixture.parents[key]["email"],
                "password": PASSWORD,
                "role": "parent",
                "childAdmissionNumber": admission,
            })
            created = (result[1].get("user") or {}).get("id")
            if created:
                fixture.parents[key]["id"] = created
            return result

        def login(key):
            status, body, headers = http(base, "POST", "/api/auth/login", payload={
                "email": fixture.parents[key]["email"], "password": PASSWORD})
            cookie = headers.get("Set-Cookie") or ""
            token = ""
            for part in cookie.split(";"):
                if part.strip().startswith("session_token="):
                    token = part.strip().split("=", 1)[1]
            return status, body, token

        def grades(token):
            status, body, _ = http(base, "GET", "/api/grades", token)
            return status, (body.get("data") or [])

        def queue(status="pending"):
            code_, body, _ = http(base, "GET",
                                  "/api/admin/parent-link-requests?status=" + status,
                                  fixture.admin_token)
            return code_, (body.get("data") or [])

        def decide(request_id, action, token=None):
            return http(base, "PATCH", "/api/admin/parent-link-requests/" + request_id,
                        token if token is not None else fixture.admin_token,
                        {"action": action})

        # The site is registered behind a proxy that may still be rotating images.
        deadline = time.time() + args.timeout
        while True:
            status, _, _ = http(base, "GET", "/api/grades")
            if status != 401 or time.time() > deadline:
                break
            time.sleep(5)

        # --- 1. registration queues a claim, it does not link -------------
        status, body, _ = register("p1", fixture.students["s1"]["admission"])
        expect("register (parent, child admission no.) answers 201", status == 201,
               "HTTP %s %s" % (status, body.get("error", "")))
        expect("registration reports the link as pending", body.get("parentLink") == "pending",
               str(body.get("parentLink")))

        expect("the child is still unlinked after registration",
               fixture.link_of("s1") == "-", "parent_id=%s" % fixture.link_of("s1"))

        queue_status, pending = queue()
        mine = [row for row in pending
                if row.get("parent_email") == fixture.parents["p1"]["email"]]
        expect("admin queue answers 200", queue_status == 200, "HTTP %s" % queue_status)
        expect("the claim is queued once, pending", len(mine) == 1
               and mine[0].get("status") == "pending", "%d row(s)" % len(mine))
        if len(mine) == 1:
            fixture.requests["p1"] = mine[0]["id"]
            expect("the queued claim names the child's admission number",
                   mine[0].get("student_admission_number") == fixture.students["s1"]["admission"],
                   str(mine[0].get("student_admission_number")))
            expect("the queue does not report the child as linked elsewhere",
                   mine[0].get("linked_to_someone_else") is False,
                   str(mine[0].get("linked_to_someone_else")))

        status, body, token = login("p1")
        expect("the new parent can sign in", status == 200 and bool(token),
               "HTTP %s" % status)
        status, rows = grades(token)
        expect("a pending parent sees no grades", status == 200 and len(rows) == 0,
               "HTTP %s, %d row(s)" % (status, len(rows)))

        # --- 2. approval writes the link ----------------------------------
        status, body, _ = decide(fixture.requests.get("p1", ""), "approve")
        expect("admin can approve the claim", status == 200 and body.get("status") == "approved",
               "HTTP %s %s" % (status, body.get("error", body.get("status"))))
        expect("approval writes students.parent_id",
               fixture.link_of("s1") == fixture.parents["p1"]["id"],
               "parent_id=%s" % fixture.link_of("s1")[:8])
        status, rows = grades(token)
        expect("the approved parent now sees exactly that child's grade",
               status == 200 and len(rows) == 1
               and rows[0].get("admission_number") == fixture.students["s1"]["admission"],
               "HTTP %s, %d row(s)" % (status, len(rows)))
        expect("the grade shown is the fixture's own row",
               bool(rows) and rows[0].get("id") == fixture.grades["s1"])

        # --- 3. a second parent cannot take the linked child --------------
        status, body, _ = register("p2", fixture.students["s1"]["admission"])
        expect("a second parent can register naming the same child",
               status == 201 and body.get("parentLink") == "pending",
               "HTTP %s" % status)
        _, pending = queue()
        theirs = [row for row in pending
                  if row.get("parent_email") == fixture.parents["p2"]["email"]]
        expect("the second claim is queued", len(theirs) == 1, "%d row(s)" % len(theirs))
        if len(theirs) == 1:
            fixture.requests["p2"] = theirs[0]["id"]
            expect("the queue flags the child as linked to another parent",
                   theirs[0].get("linked_to_someone_else") is True,
                   str(theirs[0].get("linked_to_someone_else")))
        status, body, _ = decide(fixture.requests.get("p2", ""), "approve")
        expect("approving the second claim is refused with 409", status == 409,
               "HTTP %s" % status)
        expect("the refusal explains the existing link",
               "another parent" in str(body.get("error", "")).lower(),
               str(body.get("error")))
        expect("the first parent keeps the link",
               fixture.link_of("s1") == fixture.parents["p1"]["id"])
        expect("the refused claim stays pending for a human",
               fixture.requests.get("p2")
               and fixture.request_status(fixture.requests["p2"]) == "pending")

        status, body, token2 = login("p2")
        status, rows = grades(token2)
        expect("the second parent still sees no grades",
               status == 200 and len(rows) == 0, "HTTP %s, %d row(s)" % (status, len(rows)))

        # --- 4. rejection leaves the child unlinked -----------------------
        status, body, _ = register("p3", fixture.students["s2"]["admission"])
        expect("a third parent's claim is queued",
               status == 201 and body.get("parentLink") == "pending", "HTTP %s" % status)
        _, pending = queue()
        third = [row for row in pending
                 if row.get("parent_email") == fixture.parents["p3"]["email"]]
        expect("the third claim is visible in the queue", len(third) == 1)
        if len(third) == 1:
            fixture.requests["p3"] = third[0]["id"]
        status, body, _ = decide(fixture.requests.get("p3", ""), "reject")
        expect("admin can reject the claim", status == 200 and body.get("status") == "rejected",
               "HTTP %s %s" % (status, body.get("status")))
        expect("a rejected claim leaves the child unlinked", fixture.link_of("s2") == "-",
               "parent_id=%s" % fixture.link_of("s2"))
        status, body, token3 = login("p3")
        status, rows = grades(token3)
        expect("a rejected parent sees no grades",
               status == 200 and len(rows) == 0, "HTTP %s, %d row(s)" % (status, len(rows)))

        # --- 5. a decided request cannot be decided again -----------------
        status, body, _ = decide(fixture.requests.get("p3", ""), "approve")
        expect("approving a rejected request is refused with 409", status == 409,
               "HTTP %s" % status)
        expect("the rejected request stays rejected",
               fixture.request_status(fixture.requests["p3"]) == "rejected")

        # --- 6. one open claim per (parent, student) ----------------------
        duplicate = (
            "INSERT INTO parent_link_requests (parent_id, student_id, admission_number) "
            "VALUES (%s, %s, %s);" % (quote(fixture.parents["p2"].get("id", "-")),
                                      quote(fixture.students["s1"]["id"]),
                                      quote(fixture.students["s1"]["admission"])))
        expect("a second pending claim for the same pair is refused by the index",
               db.fails(duplicate, "one_pending"))

        # --- 7. unknown admission number --------------------------------
        # A typo must not be an oracle (the reply matches a real number) and must
        # not be silently lost either: it is queued as a claim with no student.
        status, body, _ = register("p4", "FIX-" + STAMP + "-NOPE")
        expect("registering with an unknown admission number answers like a known one",
               status == 201 and body.get("parentLink") == "pending",
               "HTTP %s %s" % (status, body.get("error", "")))
        expect("the mistyping parent still gets an account",
               db.one("SELECT count(*) FROM users WHERE email = %s;"
                      % quote(fixture.parents["p4"]["email"])) == "1")
        queue_status, pending = queue()
        mistyped = [row for row in pending
                    if row.get("parent_email") == fixture.parents["p4"]["email"]]
        expect("the admin queue shows the mistyped number as unresolved",
               queue_status == 200 and len(mistyped) == 1
               and mistyped[0].get("student_unresolved") is True
               and mistyped[0].get("student_name") is None,
               "%d row(s): %s" % (len(mistyped), mistyped[:1]))
        if len(mistyped) == 1:
            fixture.requests["p4"] = mistyped[0]["id"]
            status, body, _ = decide(fixture.requests["p4"], "approve")
            expect("approving an unresolved claim is refused with 409", status == 409,
                   "HTTP %s %s" % (status, body.get("error", "")))

        # The address is already registered, so "sign up again" cannot work: the
        # parent corrects the number from their own account instead.
        status, _, token4 = login("p4")
        expect("the mistyping parent can sign in", status == 200 and bool(token4),
               "HTTP %s" % status)

        def correct(admission):
            return http(base, "POST", "/api/parent/link-requests", token4,
                        {"admissionNumber": admission})

        status_wrong, body_wrong, _ = correct("FIX-" + STAMP + "-STILL-WRONG")
        status_right, body_right, _ = correct(fixture.students["s3"]["admission"])
        expect("a parent can submit a corrected admission number from their account",
               status_wrong == status_right == 201
               and body_right.get("parentLink") == "pending",
               "wrong: HTTP %s; right: HTTP %s" % (status_wrong, status_right))
        expect("the correction answers the same for a real and an invented number",
               sorted(body_wrong) == sorted(body_right)
               and body_wrong.get("message") == body_right.get("message"),
               "wrong: %s; right: %s" % (sorted(body_wrong), sorted(body_right)))
        queue_status, pending = queue()
        corrected = [row for row in pending
                     if row.get("parent_email") == fixture.parents["p4"]["email"]]
        expect("the corrected claim is queued against the right child",
               queue_status == 200 and len(corrected) == 1
               and corrected[0].get("student_unresolved") is False
               and corrected[0].get("student_admission_number")
               == fixture.students["s3"]["admission"],
               "%d row(s): %s" % (len(corrected), corrected[:1]))
        expect("the correction updated the original claim rather than adding one",
               len(corrected) == 1
               and corrected[0].get("id") == fixture.requests.get("p4"),
               str(corrected[0].get("id")) if corrected else "no row")
        if len(corrected) == 1:
            fixture.requests["p4"] = corrected[0]["id"]
            status, body, _ = decide(fixture.requests["p4"], "approve")
            expect("the corrected claim can be approved",
                   status == 200 and body.get("status") == "approved",
                   "HTTP %s %s" % (status, body.get("error", "")))
            expect("approval links the corrected child to that parent",
                   fixture.link_of("s3") == fixture.parents["p4"]["id"],
                   "parent_id=%s" % fixture.link_of("s3")[:8])

        # --- 8. an admin corrects an unresolved claim ---------------------
        # The parent may be on the phone, so the queue itself has to be able to
        # save the right number. The claim is rewritten and stays pending:
        # Approve is still the step that writes students.parent_id.
        status, body, _ = register("p5", "FIX-%s-ADMIN-NOPE" % STAMP)
        expect("a fifth parent's mistyped claim is queued",
               status == 201 and body.get("parentLink") == "pending",
               "HTTP %s %s" % (status, body.get("error", "")))
        _, pending = queue()
        fifth = [row for row in pending
                 if row.get("parent_email") == fixture.parents["p5"]["email"]]
        expect("the fifth claim is queued as unresolved",
               len(fifth) == 1 and fifth[0].get("student_unresolved") is True,
               "%d row(s)" % len(fifth))
        if len(fifth) == 1:
            fixture.requests["p5"] = fifth[0]["id"]

            def correct_claim(admission, session_token=None):
                return http(base, "PATCH",
                            "/api/admin/parent-link-requests/" + fixture.requests["p5"],
                            session_token if session_token is not None else fixture.admin_token,
                            {"action": "correct", "admissionNumber": admission})

            status, body, _ = correct_claim("")
            expect("correcting without an admission number is refused with 400",
                   status == 400, "HTTP %s %s" % (status, body.get("error", "")))
            status, body, _ = correct_claim("FIX-%s-ADMIN-NOPE-2" % STAMP)
            expect("correcting to a number that matches no student is refused with 404",
                   status == 404, "HTTP %s %s" % (status, body.get("error", "")))
            status, body, _ = correct_claim(fixture.students["s3"]["admission"])
            expect("correcting onto a child linked to another parent is refused with 409",
                   status == 409 and "another parent" in str(body.get("error", "")).lower(),
                   "HTTP %s %s" % (status, body.get("error", "")))
            # A second open claim for the same (parent, student) is the unique
            # index case; the endpoint refuses it with a readable message rather
            # than letting the index answer with a 500.
            db.run(
                "INSERT INTO parent_link_requests (parent_id, student_id, admission_number) "
                "VALUES (%s, %s, %s);"
                % (quote(fixture.parents["p5"]["id"]), quote(fixture.students["s2"]["id"]),
                   quote(fixture.students["s2"]["admission"])))
            status, body, _ = correct_claim(fixture.students["s2"]["admission"])
            expect("correcting onto a child this parent already claims is refused with 409",
                   status == 409, "HTTP %s %s" % (status, body.get("error", "")))
            db.run("DELETE FROM parent_link_requests WHERE parent_id = %s AND student_id = %s;"
                   % (quote(fixture.parents["p5"]["id"]), quote(fixture.students["s2"]["id"])))
            status, body, _ = correct_claim(fixture.students["s2"]["admission"])
            expect("an admin can save the corrected number on an unresolved claim",
                   status == 200 and body.get("status") == "pending"
                   and body.get("student_id") == fixture.students["s2"]["id"],
                   "HTTP %s %s" % (status, body.get("error", body.get("status"))))
            expect("saving the number does not link the child by itself",
                   fixture.link_of("s2") == "-", "parent_id=%s" % fixture.link_of("s2"))
            _, pending = queue()
            fixed = [row for row in pending if row.get("id") == fixture.requests["p5"]]
            expect("the queue now shows the corrected claim as resolved",
                   len(fixed) == 1 and fixed[0].get("student_unresolved") is False
                   and fixed[0].get("student_admission_number")
                   == fixture.students["s2"]["admission"],
                   "%d row(s): %s" % (len(fixed), fixed[:1]))
            status, body, _ = correct_claim(fixture.students["s1"]["admission"])
            expect("a claim that already names a student is not corrected again",
                   status == 409, "HTTP %s %s" % (status, body.get("error", "")))
            status, body, _ = correct_claim(fixture.students["s2"]["admission"], token)
            expect("a parent session cannot correct a claim", status == 401,
                   "HTTP %s" % status)
            status, body, _ = decide(fixture.requests["p5"], "approve")
            expect("the corrected claim can then be approved",
                   status == 200 and body.get("status") == "approved",
                   "HTTP %s %s" % (status, body.get("error", "")))
            expect("approval links the corrected child to that parent",
                   fixture.link_of("s2") == fixture.parents["p5"]["id"],
                   "parent_id=%s" % fixture.link_of("s2")[:8])

        # --- 9. the queue is admin-only ----------------------------------
        status, _, _ = http(base, "GET", "/api/admin/parent-link-requests", token)
        expect("the queue is refused to a parent session", status == 401, "HTTP %s" % status)
        status, _, _ = http(base, "PATCH",
                            "/api/admin/parent-link-requests/" + str(fixture.requests.get("p2", "")),
                            token, {"action": "approve"})
        expect("a parent cannot approve a claim", status == 401, "HTTP %s" % status)

        # --- 10. the claim form's host pages ------------------------------
        # Both pages are static: they mount ParentClaimNotice, which renders the
        # notice and the admission-number form on the client from /api/parent.
        # The HTML therefore carries neither for anyone. What it can prove is
        # that both pages answer a signed-in parent and that no parent, linked or
        # not, is sent a server-rendered form the client would then have to
        # remove. The payload the form gates on is asserted alongside: presence
        # is decided by childrenCount 0 with no pending claim, which a browser,
        # not an HTTP client, can watch happen.
        status, unlinked_payload, _ = http(base, "GET", "/api/parent", token3)
        statuses = [row.get("status") for row in unlinked_payload.get("linkRequests", [])]
        expect("the unlinked parent's payload reports no child and only the declined claim",
               status == 200 and unlinked_payload.get("childrenCount") == 0
               and statuses == ["rejected"],
               "HTTP %s; childrenCount=%s; statuses=%s"
               % (status, unlinked_payload.get("childrenCount"), statuses))
        status, linked_payload, _ = http(base, "GET", "/api/parent", token)
        expect("the linked parent's payload reports the one child and no open claim",
               status == 200 and linked_payload.get("childrenCount") == 1
               and not any(row.get("status") in ("pending", "rejected")
                           for row in linked_payload.get("linkRequests", [])),
               "HTTP %s; childrenCount=%s; statuses=%s"
               % (status, linked_payload.get("childrenCount"),
                  [row.get("status") for row in linked_payload.get("linkRequests", [])]))
        for path, heading in (("/parent/children", "My Children"),
                              ("/parent/finance", "Parent Finance")):
            for who, session in (("unlinked", token3), ("linked", token)):
                status, html = page(base, path, session)
                rendered = [marker for marker in CLAIM_FORM_HTML_MARKERS if marker in html]
                expect("the %s parent gets %s" % (who, path),
                       status == 200 and heading in html,
                       "HTTP %s; heading present=%s" % (status, heading in html))
                expect("%s ships no server-rendered claim form to the %s parent"
                       % (path, who), not rendered,
                       "markers in HTML: %s" % rendered if rendered
                       else "no form markers in the HTML")

        code = 0 if not failures else 1
    finally:
        if args.keep:
            print("--keep: rows left in place (stamp %s)" % STAMP)
        else:
            try:
                fixture.cleanup()
                left = fixture.leftovers()
                print("cleanup: users/students/grades/requests/subjects/admin-session left = %s"
                      % left)
                if left != "0/0/0/0/0/0":
                    print("FAIL cleanup left rows behind")
                    failures.append("cleanup")
                    code = 1
            except Exception as error:  # noqa: BLE001
                print("FAIL cleanup:", error)
                failures.append("cleanup")
                code = 1

    print("RESULT:", "PASS" if code == 0 else "FAIL")
    for failure in failures:
        print("  -", failure)
    return code


if __name__ == "__main__":
    sys.exit(main())
