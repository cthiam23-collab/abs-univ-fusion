#!/usr/bin/env python3
"""Prove the parent dashboard explains an unapproved child link, against a live site.

Seeds one parent account that has two claims on file and no linked child:

  * one pending, created the way a real sign-up creates it, through
    POST /api/auth/register with the child's admission number, and
  * one rejected, inserted directly, because only an admin decision produces
    that state and this check must not need an admin password.

It then signs in as that parent and asserts GET /api/parent returns both claims
with the child's name and admission number while the parent still has no linked
child: that payload is what the dashboard card renders. A second parent with no
claims is checked too, so "no card" is proven as well as "card", and the same
endpoint without a session must stay 401.

Seeding and cleanup are separate commands because the card has to be looked at
in a browser in between:

  python3 scripts/verify-parent-dashboard-status.py seed
    -> prints STAMP, EMAIL and PASSWORD, leaves the rows in place
  python3 scripts/verify-parent-dashboard-status.py seed-split
    -> the same proof with the two states on two parents: one whose only claim
       is pending and one whose only claim was refused, each checked to see its
       own claim and not the other's
  ... sign in at /login with those, open /parent/dashboard, expect the
      "Child link request" card with both the pending and the declined text
  python3 scripts/verify-parent-dashboard-status.py cleanup --stamp <stamp>

Every row carries the stamp in its email and admission number, and cleanup
deletes by it, so a failed run cannot touch real records.

The password printed by `seed` belongs to a throwaway account that cleanup
deletes; it is not a secret from any real system.

stdlib only: it runs on the host where nothing can be installed.

Database access: `abs_DATABASE_URL` (or /etc/hermes/abs-db-url) through
`docker exec <container> psql`, unless --psql points at a psql binary.

Exit codes: 0 checks passed / cleanup verified, 1 a check failed, 2 usage or
setup refusal.
"""
import argparse
import json
import os
import subprocess
import sys
import time
import urllib.error
import urllib.request

DEFAULT_BASE_URL = "https://www.abs-univ.com"
DEFAULT_DB_CONTAINER = "supabase-db-k2f4oqha2yn4jxkmiz4i5efl"
DB_URL_FILE = "/etc/hermes/abs-db-url"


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


failures = []


def expect(label, condition, detail=""):
    print("%s %s%s" % ("ok  " if condition else "FAIL", label, (" - " + detail) if detail else ""))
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
    }

    for key, student in child.items():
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

    # The parent, its pending claim, and its login all go through the real
    # endpoints: the password path and the session cookie are part of the check.
    status, body, _ = http(base, "POST", "/api/auth/register", payload={
        "firstName": "Fixture", "lastName": "Parent",
        "email": parent_email, "password": password, "role": "parent",
        "childAdmissionNumber": child["pending"]["admission"]})
    parent_id = (body.get("user") or {}).get("id")
    expect("register (parent, child admission no.) answers 201", status == 201,
           "HTTP %s %s" % (status, body.get("error", "")))
    if not parent_id:
        raise Setup("no parent account was created: %s" % body)

    # Only an admin decision makes a rejected row, so it is seeded directly
    # rather than by driving the queue with an admin password.
    db.run(
        "INSERT INTO parent_link_requests (parent_id, student_id, admission_number, "
        "status, created_at, decided_at) VALUES (%s, %s, %s, 'rejected', "
        "now() - interval '1 hour', now());"
        % (quote(parent_id), quote(child["rejected"]["id"]),
           quote(child["rejected"]["admission"])))
    expect("the rejected claim is on file and the child is still unlinked",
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
        expect("the pending row names the right child and admission number",
               row.get("student_name") == child["pending"]["name"]
               and row.get("admission_number") == child["pending"]["admission"],
               "%s / %s" % (row.get("student_name"), row.get("admission_number")))
        expect("the pending row has no decision time", row.get("decided_at") is None,
               str(row.get("decided_at")))
    if len(rejected) == 1:
        row = rejected[0]
        expect("the rejected row names the right child and admission number",
               row.get("student_name") == child["rejected"]["name"]
               and row.get("admission_number") == child["rejected"]["admission"],
               "%s / %s" % (row.get("student_name"), row.get("admission_number")))
        expect("the rejected row carries its decision time", row.get("decided_at") is not None,
               str(row.get("decided_at")))

    # Negative control: a parent with nothing on file must get an empty list, or
    # the card would show up for everyone and prove nothing.
    status, body, _ = http(base, "POST", "/api/auth/register", payload={
        "firstName": "Fixture", "lastName": "NoClaim",
        "email": plain_email, "password": password, "role": "parent"})
    expect("a parent with no child can register", status == 201,
           "HTTP %s %s" % (status, body.get("error", "")))
    status, token, _ = login(base, plain_email, password)
    status, payload, _ = http(base, "GET", "/api/parent", token)
    expect("a parent with no claims gets an empty claim list",
           payload.get("linkRequests") == [], str(payload.get("linkRequests")))

    status, _, _ = http(base, "GET", "/api/parent")
    expect("the same endpoint stays 401 without a session", status == 401, "HTTP %s" % status)

    print()
    print("STAMP=%s" % stamp)
    print("EMAIL=%s" % parent_email)
    print("PASSWORD=%s" % password)
    print("Card: sign in, open /parent/dashboard, expect 'Child link request' with")
    print("      the pending text for %s and the declined text for %s"
          % (child["pending"]["admission"], child["rejected"]["admission"]))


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

    # Both accounts come from the real registration endpoint; only the refused
    # claim is written directly, because only an admin decision makes one.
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
    print("Pending card text should name %s; declined text should name %s"
          % (parents["pending"]["admission"], parents["rejected"]["admission"]))


def cleanup(db, stamp):
    like = quote("%" + stamp + "%")
    admission = quote("FIX-" + stamp + "%")
    statements = [
        "DELETE FROM parent_link_requests WHERE student_id IN "
        "(SELECT id FROM students WHERE admission_number LIKE %s) OR parent_id IN "
        "(SELECT id FROM users WHERE email LIKE %s);" % (admission, like),
        "DELETE FROM sessions WHERE user_id IN (SELECT id FROM users WHERE email LIKE %s);" % like,
        "DELETE FROM students WHERE admission_number LIKE %s;" % admission,
        "DELETE FROM users WHERE email LIKE %s;" % like,
    ]
    for statement in statements:
        db.run(statement)
    leftovers = db.one(
        "SELECT (SELECT count(*) FROM users WHERE email LIKE %s) || '/' || "
        "(SELECT count(*) FROM students WHERE admission_number LIKE %s) || '/' || "
        "(SELECT count(*) FROM parent_link_requests WHERE admission_number LIKE %s) || '/' || "
        "(SELECT count(*) FROM sessions s JOIN users u ON u.id = s.user_id WHERE u.email LIKE %s);"
        % (like, admission, admission, like))
    expect("cleanup leaves no rows behind (users/students/claims/sessions)", leftovers == "0/0/0/0",
           leftovers)


def main():
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("mode", choices=["seed", "seed-split", "cleanup"])
    parser.add_argument("--base-url", default=os.environ.get("ABS_BASE_URL", DEFAULT_BASE_URL))
    parser.add_argument("--db-url", default=os.environ.get("abs_DATABASE_URL"))
    parser.add_argument("--db-container", default=os.environ.get("ABS_DB_CONTAINER",
                                                               DEFAULT_DB_CONTAINER))
    parser.add_argument("--psql", default=None, help="use this psql binary instead of docker exec")
    parser.add_argument("--stamp", default=None, help="the stamp `seed` printed; required for cleanup")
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
            if not args.stamp:
                print("ABORT: cleanup needs --stamp (the value `seed` printed)")
                return 2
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
