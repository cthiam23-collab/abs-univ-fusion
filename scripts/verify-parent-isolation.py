#!/usr/bin/env python3
"""Prove a parent reads only their own family's data through the portal APIs.

Seeds two families (one parent, one student each), one grade per child, three
messages and a session per parent - sessions are inserted directly so the run
needs no password and no login round trip. Then it asks the live API:

  grades
  * parent A lists /api/grades                 -> exactly A's grade
  * parent B lists /api/grades                 -> exactly B's grade
  * parent A asks for B's child by studentId   -> nothing (the scoping clause is
                                                  ANDed, so the query parameter
                                                  cannot widen it)
  * parent A asks for A's child by studentId   -> A's grade (the filter works)

  messages
  * parent A's inbox                           -> only the message addressed to A,
                                                  and not the one A sent, nor the
                                                  one addressed to A's child
  * parent B's inbox                           -> only the message addressed to B
  * parent A's sent folder                     -> only what A sent
  * parent A inbox with ?studentId=B's child   -> unchanged (no parameter widens it)
  * pagination.total                           -> matches the rows returned

  both
  * no cookie                                  -> 401

A check that only ever passes proves nothing, so the same assertions are then
run against deliberately broken scope - and the script fails if they do *not*
fail:

  * B's child handed to A            -> A must no longer see "exactly one grade",
                                        and *must* see B's grade when asking for it
  * A's link to their child cleared  -> A must no longer see their one grade, nor
                                        get it back by naming the child's id
  * the message addressed to A moved to B
                                     -> A's inbox must no longer match

The bypasses only ever touch this run's own rows and are undone before cleanup;
`--no-negative-control` skips the whole block.

Every row carries the run's stamp in its email / admission number / code /
message subject, and cleanup deletes by that stamp, so a failed run cannot touch
real records. The fixture sets `students.parent_id` directly: this checks the
reading side, not the registration-approval flow (see
scripts/verify-parent-link-flow.py).

stdlib only: it runs on the host where nothing can be installed.

Usage
  python3 scripts/verify-parent-isolation.py
  python3 scripts/verify-parent-isolation.py --base-url http://127.0.0.1:3000
  python3 scripts/verify-parent-isolation.py --keep          # leave rows in place
  python3 scripts/verify-parent-isolation.py --no-negative-control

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

# Labels reused by the negative control, so a renamed check cannot drift away
# from the control that expects it to fail.
A_ONE_GRADE = "parent A sees exactly one grade"
A_OTHER_CHILD = "parent A asking for B's child gets nothing"
A_OWN_CHILD = "parent A filtering by their own child still returns it"
A_INBOX = "parent A inbox holds exactly the message addressed to A"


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


def api(base_url, path, token=None):
    request = urllib.request.Request(base_url.rstrip("/") + path, method="GET")
    request.add_header("Accept", "application/json")
    if token:
        request.add_header("Cookie", "session_token=" + token)
    try:
        with urllib.request.urlopen(request, timeout=45) as response:
            return response.status, json.loads(response.read().decode("utf-8", "replace"))
    except urllib.error.HTTPError as error:
        body = error.read().decode("utf-8", "replace")
        try:
            return error.code, json.loads(body)
        except ValueError:
            return error.code, {"raw": body[:200]}


class Fixture:
    def __init__(self, db):
        self.db = db
        self.parents = {}      # "a"/"b" -> user id
        self.children = {}     # "a"/"b" -> {"student_id", "user_id", "admission_number"}
        self.grades = {}       # "a"/"b" -> grade id
        self.messages = {}     # "a_to_b", "b_to_a", "a_to_child" -> message id
        self.tokens = {}       # "a"/"b" -> session token
        self.subject_id = None
        self.class_id = None
        self.admission = {side: "FIX-%s-%s" % (STAMP, side.upper()) for side in ("a", "b")}
        self.email = {side: "fixture.grades.%s.%s@example.invalid" % (STAMP, side)
                      for side in ("a", "b")}
        self.child_email = {side: "fixture.grades.%s.%s.student@example.invalid" % (STAMP, side)
                            for side in ("a", "b")}
        self.subject_code = "FIX-%s" % STAMP
        self.class_name = "Fixture class %s" % STAMP
        self.message_subject = {key: "Fixture %s %s" % (STAMP, key)
                                for key in ("a_to_b", "b_to_a", "a_to_child")}

    def seed(self):
        self.subject_id = self.db.run(
            "INSERT INTO subjects (name, code, credits) VALUES (%s, %s, 3) RETURNING id;"
            % (quote("Fixture subject " + STAMP), quote(self.subject_code))
        )[0]
        self.class_id = self.db.run(
            "INSERT INTO classes (name, level) VALUES (%s, %s) RETURNING id;"
            % (quote(self.class_name), quote("fixture"))
        )[0]

        for side in ("a", "b"):
            self.parents[side] = self.db.run(
                "INSERT INTO users (email, password_hash, full_name, role) "
                "VALUES (%s, 'fixture-not-a-login', %s, 'parent') RETURNING id;"
                % (quote(self.email[side]), quote("Fixture parent " + side.upper()))
            )[0]
            child_user = self.db.run(
                "INSERT INTO users (email, password_hash, full_name, role) "
                "VALUES (%s, 'fixture-not-a-login', %s, 'student') RETURNING id;"
                % (quote(self.child_email[side]), quote("Fixture student " + side.upper()))
            )[0]
            student_id = self.db.run(
                "INSERT INTO students (user_id, admission_number, date_of_birth, "
                "enrollment_date, status, parent_id) VALUES (%s, %s, DATE '2010-01-01', "
                "DATE '2024-09-01', 'active', %s) RETURNING id;"
                % (quote(child_user), quote(self.admission[side]), quote(self.parents[side]))
            )[0]
            self.children[side] = {"student_id": student_id, "user_id": child_user,
                                   "admission_number": self.admission[side]}
            self.grades[side] = self.db.run(
                "INSERT INTO grades (student_id, subject_id, class_id, score, grade, term, "
                "academic_year) VALUES (%s, %s, %s, %s, 'A', %s, %s) RETURNING id;"
                % (quote(student_id), quote(self.subject_id), quote(self.class_id),
                   quote("90" if side == "a" else "80"), quote("Term 1"), quote("2026-2027"))
            )[0]
            # A session is enough: getSession reads the cookie, not a password.
            self.tokens[side] = secrets.token_hex(24)
            self.db.run(
                "INSERT INTO sessions (user_id, token, expires_at) "
                "VALUES (%s, %s, now() + interval '30 minutes');"
                % (quote(self.parents[side]), quote(self.tokens[side]))
            )

        # B -> A, A -> B, and A -> A's own child: the last one must stay out of A's
        # inbox, because a parent inbox is addressed to the parent, not the family.
        for key, sender, recipient in (
            ("b_to_a", self.parents["b"], self.parents["a"]),
            ("a_to_b", self.parents["a"], self.parents["b"]),
            ("a_to_child", self.parents["a"], self.children["a"]["user_id"]),
        ):
            self.messages[key] = self.db.run(
                "INSERT INTO messages (sender_id, recipient_id, subject, body, is_read) "
                "VALUES (%s, %s, %s, %s, false) RETURNING id;"
                % (quote(sender), quote(recipient), quote(self.message_subject[key]),
                   quote("Fixture body " + STAMP))
            )[0]

    # -- the deliberate bypasses used by the negative control --------------
    def leak_child(self):
        """B's child now belongs to A: what a successful scoping bypass leaves behind."""
        self.db.run("UPDATE students SET parent_id = %s WHERE id = %s;"
                    % (quote(self.parents["a"]), quote(self.children["b"]["student_id"])))

    def unlink_child(self):
        """A's child has no parent: the link the scoping clause reads is gone."""
        self.db.run("UPDATE students SET parent_id = NULL WHERE id = %s;"
                    % quote(self.children["a"]["student_id"]))

    def move_inbox(self):
        """The message addressed to A is addressed to B instead."""
        self.db.run("UPDATE messages SET recipient_id = %s WHERE id = %s;"
                    % (quote(self.parents["b"]), quote(self.messages["b_to_a"])))

    def restore(self):
        self.db.run("UPDATE students SET parent_id = %s WHERE id = %s;"
                    % (quote(self.parents["a"]), quote(self.children["a"]["student_id"])))
        self.db.run("UPDATE students SET parent_id = %s WHERE id = %s;"
                    % (quote(self.parents["b"]), quote(self.children["b"]["student_id"])))
        self.db.run("UPDATE messages SET recipient_id = %s WHERE id = %s;"
                    % (quote(self.parents["a"]), quote(self.messages["b_to_a"])))

    def cleanup(self):
        """Delete by stamp only: a wrong run can never reach a real record."""
        statements = [
            "DELETE FROM messages WHERE sender_id IN (SELECT id FROM users WHERE email LIKE %s) "
            "OR recipient_id IN (SELECT id FROM users WHERE email LIKE %s) "
            "OR subject LIKE %s;"
            % (quote("%" + STAMP + "%"), quote("%" + STAMP + "%"), quote("%" + STAMP + "%")),
            "DELETE FROM grades WHERE student_id IN (SELECT id FROM students "
            "WHERE admission_number IN (%s, %s));" % (quote(self.admission["a"]), quote(self.admission["b"])),
            "DELETE FROM sessions WHERE token IN (%s, %s);" % (quote(self.tokens.get("a", "-")),
                                                              quote(self.tokens.get("b", "-"))),
            "DELETE FROM students WHERE admission_number IN (%s, %s);" % (quote(self.admission["a"]), quote(self.admission["b"])),
            "DELETE FROM users WHERE email IN (%s, %s, %s, %s);" % (
                quote(self.email["a"]), quote(self.email["b"]),
                quote(self.child_email["a"]), quote(self.child_email["b"])),
            "DELETE FROM subjects WHERE code = %s;" % quote(self.subject_code),
            "DELETE FROM classes WHERE name = %s;" % quote(self.class_name),
        ]
        for statement in statements:
            self.db.run(statement)

    def leftovers(self):
        """users / students / grades / subjects / messages stamped by this run."""
        return self.db.run(
            "SELECT (SELECT count(*) FROM users WHERE email LIKE %s) || '/' || "
            "(SELECT count(*) FROM students WHERE admission_number LIKE %s) || '/' || "
            "(SELECT count(*) FROM grades g JOIN subjects s ON s.id = g.subject_id "
            "WHERE s.code = %s) || '/' || (SELECT count(*) FROM subjects WHERE code = %s) || '/' || "
            "(SELECT count(*) FROM messages WHERE subject LIKE %s);"
            % (quote("%" + STAMP + "%"), quote("FIX-" + STAMP + "%"),
               quote(self.subject_code), quote(self.subject_code), quote("%" + STAMP + "%"))
        )[0]


failures = []
control_mode = False
control_fails = []


def expect(label, condition, detail=""):
    """Record a check. In control mode a failure is the point, so it is not fatal."""
    global control_mode
    if control_mode:
        if condition:
            print("ok  %s (control: still passed)" % label)
        else:
            print("fail %s%s (control: expected)"
                  % (label, (" - " + detail) if detail else ""))
            control_fails.append(label)
        return
    print("%s %s%s" % ("ok  " if condition else "FAIL", label, (" - " + detail) if detail else ""))
    if not condition:
        failures.append(label)


def isolation_checks(base, fixture):
    """Every assertion about what each parent can read. Run twice: normally, then
    against deliberately broken scope."""
    # --- grades -----------------------------------------------------------
    status_a, body_a = api(base, "/api/grades", fixture.tokens["a"])
    status_b, body_b = api(base, "/api/grades", fixture.tokens["b"])
    rows_a = body_a.get("data") or []
    rows_b = body_b.get("data") or []

    expect("parent A: /api/grades answers 200", status_a == 200, "HTTP %s" % status_a)
    expect(A_ONE_GRADE, len(rows_a) == 1, "%d row(s)" % len(rows_a))
    expect("parent A sees only their child",
           bool(rows_a) and rows_a[0].get("admission_number") == fixture.admission["a"],
           str(rows_a[0].get("admission_number")) if rows_a else "no rows")
    expect("parent B sees exactly one grade", len(rows_b) == 1, "%d row(s)" % len(rows_b))
    expect("parent B sees only their child",
           bool(rows_b) and rows_b[0].get("admission_number") == fixture.admission["b"],
           str(rows_b[0].get("admission_number")) if rows_b else "no rows")

    # The check that matters: A names B's child explicitly.
    status_x, body_x = api(
        base,
        "/api/grades?studentId=" + fixture.children["b"]["student_id"],
        fixture.tokens["a"],
    )
    rows_x = body_x.get("data") or []
    expect(A_OTHER_CHILD, status_x == 200 and len(rows_x) == 0,
           "HTTP %s, %d row(s)" % (status_x, len(rows_x)))

    # ... while the same parameter still works on their own child.
    status_own, body_own = api(
        base,
        "/api/grades?studentId=" + fixture.children["a"]["student_id"],
        fixture.tokens["a"],
    )
    rows_own = body_own.get("data") or []
    expect(A_OWN_CHILD, status_own == 200 and len(rows_own) == 1,
           "HTTP %s, %d row(s)" % (status_own, len(rows_own)))

    status_anon, _ = api(base, "/api/grades")
    expect("grades: no session is refused", status_anon == 401, "HTTP %s" % status_anon)

    expect("B's grade id never appears in A's response",
           fixture.grades["b"] not in json.dumps(body_a),
           "grade %s" % fixture.grades["b"][:8])

    # --- messages ---------------------------------------------------------
    status_ia, body_ia = api(base, "/api/messages", fixture.tokens["a"])
    inbox_a = body_ia.get("data") or []
    total_a = (body_ia.get("pagination") or {}).get("total")
    status_ib, body_ib = api(base, "/api/messages", fixture.tokens["b"])
    inbox_b = body_ib.get("data") or []
    ids_a = [row.get("id") for row in inbox_a]
    ids_b = [row.get("id") for row in inbox_b]

    expect("parent A: /api/messages answers 200", status_ia == 200, "HTTP %s" % status_ia)
    expect(A_INBOX, len(inbox_a) == 1 and ids_a == [fixture.messages["b_to_a"]],
           "%d row(s)" % len(inbox_a))
    expect("parent A inbox count matches its rows", total_a == 1,
           "pagination.total=%s" % total_a)
    expect("parent A inbox excludes the message A sent to B",
           fixture.messages["a_to_b"] not in ids_a)
    expect("parent A inbox excludes the message addressed to A's child",
           fixture.messages["a_to_child"] not in ids_a)
    expect("parent B inbox holds exactly the message addressed to B",
           len(inbox_b) == 1 and ids_b == [fixture.messages["a_to_b"]],
           "%d row(s)" % len(inbox_b))

    # A sent two of the three messages; B's message to A is neither.
    status_sa, body_sa = api(base, "/api/messages?folder=sent", fixture.tokens["a"])
    sent_a = sorted(row.get("id") for row in (body_sa.get("data") or []))
    expect("parent A sent folder holds exactly what A sent",
           status_sa == 200
           and sent_a == sorted([fixture.messages["a_to_b"], fixture.messages["a_to_child"]]),
           "HTTP %s, %d row(s)" % (status_sa, len(sent_a)))

    # No parameter widens the inbox: studentId is not part of that query.
    status_wide, body_wide = api(
        base,
        "/api/messages?studentId=" + fixture.children["b"]["student_id"],
        fixture.tokens["a"],
    )
    wide = sorted(row.get("id") for row in (body_wide.get("data") or []))
    expect("parent A inbox ignores ?studentId and stays at one message",
           status_wide == 200 and wide == [fixture.messages["b_to_a"]],
           "HTTP %s, %d row(s)" % (status_wide, len(wide)))

    status_m_anon, _ = api(base, "/api/messages")
    expect("messages: no session is refused", status_m_anon == 401, "HTTP %s" % status_m_anon)

    expect("A's inbox never mentions B's message subject",
           fixture.message_subject["a_to_b"] not in json.dumps(body_ia))


def negative_control(base, fixture, label, prepare, should_fail):
    """Break the scope, rerun every assertion, and require the named ones to fail.

    Restores the fixture afterwards, whatever the outcome.
    """
    global control_mode, control_fails
    print("negative control: %s" % label)
    prepare()
    control_mode = True
    control_fails = []
    try:
        isolation_checks(base, fixture)
    finally:
        control_mode = False
        fixture.restore()
    missing = [name for name in should_fail if name not in control_fails]
    expect("%s makes the isolation checks fail (%d/%d)" %
           (label, len(should_fail) - len(missing), len(should_fail)),
           not missing,
           ("still passed: " + "; ".join(missing)) if missing else "")


def main():
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--base-url", default=os.environ.get("ABS_BASE_URL", DEFAULT_BASE_URL))
    parser.add_argument("--db-url", default=os.environ.get("abs_DATABASE_URL"))
    parser.add_argument("--db-container", default=os.environ.get("ABS_DB_CONTAINER", DEFAULT_DB_CONTAINER))
    parser.add_argument("--psql", default=None, help="use this psql binary instead of docker exec")
    parser.add_argument("--keep", action="store_true", help="leave the fixture rows in place")
    parser.add_argument("--no-negative-control", action="store_true",
                        help="skip the deliberate-bypass pass")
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

    fixture = Fixture(db)
    print("fixture stamp: %s" % STAMP)
    print("API: %s" % args.base_url)
    code = 1
    try:
        fixture.seed()
        print("seeded: parents %s.a / %s.b, students %s / %s, %d messages"
              % (STAMP, STAMP, fixture.admission["a"], fixture.admission["b"],
                 len(fixture.messages)))

        deadline = time.time() + args.timeout
        while True:
            status, _ = api(args.base_url, "/api/grades", fixture.tokens["a"])
            if status != 401 or time.time() > deadline:
                break
            time.sleep(5)

        isolation_checks(args.base_url, fixture)

        if args.no_negative_control:
            print("--no-negative-control: the deliberate bypasses were skipped")
        else:
            negative_control(
                args.base_url, fixture,
                "B's child handed to parent A",
                fixture.leak_child,
                [A_ONE_GRADE, A_OTHER_CHILD],
            )
            negative_control(
                args.base_url, fixture,
                "parent A's link to the child cleared",
                fixture.unlink_child,
                [A_ONE_GRADE, A_OWN_CHILD],
            )
            negative_control(
                args.base_url, fixture,
                "the message addressed to A moved to B",
                fixture.move_inbox,
                [A_INBOX],
            )

        code = 0 if not failures else 1
    finally:
        if args.keep:
            print("--keep: rows left in place (stamp %s)" % STAMP)
        else:
            try:
                fixture.cleanup()
                left = fixture.leftovers()
                print("cleanup: users/students/grades/subjects/messages left = %s" % left)
                if left != "0/0/0/0/0":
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
