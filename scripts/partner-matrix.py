#!/usr/bin/env python3
"""Live three-role matrix for the external-partner path.

Creates three throwaway accounts, bootstraps one admin via SQL (the only way to
create the first admin), promotes the partner through PATCH /api/admin/users/role
as that admin, then hits each API as each role and prints a status table.
Also attempts a public self-declaration of external_partner at registration.
Deletes every account it created.
"""
import json
import os
import secrets
import subprocess
import sys
import urllib.error
import urllib.request

BASE = "https://www.abs-univ.com"
STAMP = "matrix-20261201"
# Throwaway accounts only: a fresh password per run, never a committed literal.
PASSWORD = os.environ.get("MATRIX_PASSWORD") or f"Matrix-{secrets.token_urlsafe(12)}"
DB = "supabase-db-k2f4oqha2yn4jxkmiz4i5efl"
ACCOUNTS = {
    "admin": f"{STAMP}-admin@example.com",
    "staff": f"{STAMP}-staff@example.com",
    "partner": f"{STAMP}-partner@example.com",
    "sneak": f"{STAMP}-sneak@example.com",
}


def sql(statement):
    url = open("/etc/hermes/abs-db-url", encoding="utf-8").read().strip()
    out = subprocess.run(["docker", "exec", "-i", DB, "psql", url, "-X", "-q", "-t", "-A", "-c", statement],
                         capture_output=True, text=True)
    if out.returncode != 0:
        print("SQL FAILED:", statement[:60], out.stderr.strip()[:200])
    return out.stdout.strip()


def call(method, path, payload=None, cookie=None):
    headers = {"Accept": "application/json"}
    data = None
    if payload is not None:
        data = json.dumps(payload).encode()
        headers["Content-Type"] = "application/json"
    if cookie:
        headers["Cookie"] = cookie
    request = urllib.request.Request(BASE + path, data=data, method=method, headers=headers)
    try:
        with urllib.request.urlopen(request, timeout=30) as response:
            return response.status, response.read().decode(), response.headers.get_all("Set-Cookie") or []
    except urllib.error.HTTPError as error:
        return error.code, error.read().decode(), error.headers.get_all("Set-Cookie") or []


def register(email, role):
    return call("POST", "/api/auth/register",
                {"email": email, "password": PASSWORD, "name": email.split("@")[0], "role": role})


def login(email):
    status, body, cookies = call("POST", "/api/auth/login", {"email": email, "password": PASSWORD})
    cookie = cookies[0].split(";", 1)[0] if cookies else None
    return status, cookie, body


def main():
    failures = []

    # 1. registration: a visitor asking for external_partner must land on student.
    status, body, _ = register(ACCOUNTS["sneak"], "external_partner")
    stored = sql("select role from users where email='%s'" % ACCOUNTS["sneak"])
    print(f"self-declare at register -> HTTP {status}, requested external_partner, stored '{stored}'")
    if not (status == 201 and stored == "student"):
        failures.append("registration allowed a self-declared external_partner")

    # 2. three accounts: admin (bootstrap via SQL), staff, partner (still student at first).
    for key, email, role in (("admin", ACCOUNTS["admin"], "student"),
                             ("staff", ACCOUNTS["staff"], "staff"),
                             ("partner", ACCOUNTS["partner"], "student")):
        status, body, _ = register(email, role)
        print(f"register {key:<8} -> HTTP {status} {body[:80]}")
        if status != 201:
            failures.append(f"register {key} failed")

    sql("update users set role='admin'::user_role where email='%s'" % ACCOUNTS["admin"])

    # 3. the admin path under test: promote the partner through the API, not SQL.
    status, admin_cookie, _ = login(ACCOUNTS["admin"])
    if not admin_cookie:
        print("FATAL: admin login failed", status)
        sys.exit(1)
    partner_id = sql("select id from users where email='%s'" % ACCOUNTS["partner"])
    status, body, _ = call("PATCH", "/api/admin/users/role",
                           {"userId": partner_id, "role": "external_partner"}, admin_cookie)
    stored = sql("select role from users where email='%s'" % ACCOUNTS["partner"])
    print(f"admin grants partner -> HTTP {status}, stored '{stored}' {body[:90]}")
    if not (status == 200 and stored == "external_partner"):
        failures.append("admin could not grant external_partner")

    # 4. the matrix.
    endpoints = [("/api/external-partner", "partner's own API"),
                 ("/api/admin/users", "admin's API"),
                 ("/api/user-role", "role echo")]
    sessions, roles = {}, {}
    for key in ("admin", "staff", "partner"):
        status, cookie, _ = login(ACCOUNTS[key])
        if not cookie:
            failures.append(f"login {key} failed ({status})")
        sessions[key], roles[key] = cookie, sql("select role from users where email='%s'" % ACCOUNTS[key])
        print(f"login {key:<8} -> HTTP {status}, role '{roles[key]}'")

    print("\n%-9s %-8s %s" % ("role", "", "  ".join(f"{label:<18}" for _, label in endpoints)))
    results = {}
    for key in ("admin", "staff", "partner"):
        cells = []
        for path, _ in endpoints:
            status, body, _ = call("GET", path, cookie=sessions[key])
            results[(key, path)] = status
            cells.append(f"{status:<18}")
        print("%-9s %-8s %s" % (key, roles[key], "  ".join(cells)))

    expected = {
        ("partner", "/api/external-partner"): 200,
        ("partner", "/api/admin/users"): 401,
        ("admin", "/api/external-partner"): 401,
        ("admin", "/api/admin/users"): 200,
        ("staff", "/api/external-partner"): 401,
        ("staff", "/api/admin/users"): 401,
    }
    for (key, path), want in expected.items():
        got = results.get((key, path))
        if got != want:
            failures.append(f"{key} {path}: expected {want}, got {got}")

    # 5. cleanup: sessions then accounts.
    sql("delete from sessions where user_id in (select id from users where email like '%s%%@example.com')" % STAMP)
    sql("delete from users where email like '%s%%@example.com'" % STAMP)
    left = sql("select count(*) from users where email like '%s%%@example.com'" % STAMP)
    total = sql("select count(*) from users")
    print(f"\ncleanup: leftover={left}, users={total}")
    if left != "0":
        failures.append("throwaway accounts left behind")

    print("RESULT:", "PASS" if not failures else "FAIL")
    for failure in failures:
        print("  -", failure)
    return 0 if not failures else 1


if __name__ == "__main__":
    sys.exit(main())
