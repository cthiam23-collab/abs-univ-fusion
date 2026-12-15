#!/usr/bin/env python3
"""Follow one Coolify deployment until it ends. Run on the VPS.

    ssh -i ~/.ssh/coolify_vps root@179.67.196.149 'python3 - ybrplxvxqjrihqzxdwu4h7fy' \
        < proofs/2026-12-14/live/api-deployment-status.py

Prints one line per poll (UTC time, status) and the final status. Exit 0 when the
deployment finished, 1 when it failed or the poll gave up, 2 on usage.
The token is read from /root/.coolify-api-token and never printed.
"""

import json
import sys
import time
import urllib.error
import urllib.request

BASE = "http://127.0.0.1:8000/api/v1"
TOKEN_FILE = "/root/.coolify-api-token"
FINAL = ("finished", "failed", "cancelled")
ROUNDS, WAIT = 90, 20

if len(sys.argv) < 2:
    print("usage: python3 - <deployment_uuid>")
    sys.exit(2)
target = sys.argv[1].strip()

try:
    token = open(TOKEN_FILE, encoding="utf-8").read().strip()
except OSError as error:
    print("TOKEN: cannot read %s: %s" % (TOKEN_FILE, error))
    sys.exit(2)


def call(path):
    request = urllib.request.Request(
        BASE + path,
        headers={"Authorization": "Bearer " + token, "Accept": "application/json"},
    )
    try:
        with urllib.request.urlopen(request, timeout=60) as response:
            return response.status, json.loads(response.read().decode() or "{}")
    except urllib.error.HTTPError as error:
        return error.code, error.read().decode(errors="replace")[:400]
    except Exception as error:  # noqa: BLE001
        return None, repr(error)


last = None
for round_number in range(1, ROUNDS + 1):
    status, body = call("/deployments/" + target)
    if status != 200 or not isinstance(body, dict):
        print("%s poll %d: HTTP %s %s" % (time.strftime("%H:%M:%SZ", time.gmtime()), round_number, status, body))
        time.sleep(WAIT)
        continue
    state = body.get("status")
    if state != last:
        print("%s poll %d: status=%s started_at=%s" % (
            time.strftime("%H:%M:%SZ", time.gmtime()), round_number, state, body.get("created_at")))
        last = state
    if state in FINAL:
        print("FINAL: %s" % state)
        sys.exit(0 if state == "finished" else 1)
    time.sleep(WAIT)

print("GAVE UP after %d polls: last status=%s" % (ROUNDS, last))
sys.exit(1)
