#!/usr/bin/env python3
"""Start the Coolify deployment of the abs-univ application, from inside the VPS.

Run it on the host (the API answers on 127.0.0.1:8000 only):

    ssh -i ~/.ssh/coolify_vps root@179.67.196.149 'python3 -' < proofs/2026-12-14/live/api-deploy.py

The token is read from /root/.coolify-api-token (mode 600) and never printed.
Stdlib only. Exit 0 when Coolify accepted the deployment request.
"""

import json
import sys
import urllib.error
import urllib.request

BASE = "http://127.0.0.1:8000/api/v1"
APP_UUID = "lzdzodsisdofgzurvzzl4xod"  # application "abs-univ", www.abs-univ.com
TOKEN_FILE = "/root/.coolify-api-token"


def call(method, path, body=None):
    data = json.dumps(body).encode() if body is not None else None
    request = urllib.request.Request(
        BASE + path,
        data=data,
        method=method,
        headers={
            "Authorization": "Bearer " + token,
            "Accept": "application/json",
            "Content-Type": "application/json",
        },
    )
    try:
        with urllib.request.urlopen(request, timeout=90) as response:
            text = response.read().decode(errors="replace")
            try:
                return response.status, json.loads(text) if text else {}
            except ValueError:
                return response.status, text
    except urllib.error.HTTPError as error:
        return error.code, error.read().decode(errors="replace")[:800]
    except Exception as error:  # noqa: BLE001 - report, do not raise
        return None, repr(error)


try:
    token = open(TOKEN_FILE, encoding="utf-8").read().strip()
except OSError as error:
    print("TOKEN: cannot read %s: %s" % (TOKEN_FILE, error))
    sys.exit(2)
if not token:
    print("TOKEN: %s is empty" % TOKEN_FILE)
    sys.exit(2)
print("TOKEN: present in %s (%d characters)" % (TOKEN_FILE, len(token)))

status, app = call("GET", "/applications/" + APP_UUID)
if status != 200 or not isinstance(app, dict):
    print("GET app: HTTP %s" % status)
    print(str(app)[:800])
    sys.exit(1)
print("GET app: 200 · name=%s · fqdn=%s" % (app.get("name"), app.get("fqdn")))

status, body = call("POST", "/deploy?uuid=" + APP_UUID, {"uuid": APP_UUID, "force": False})
print("POST deploy: HTTP %s" % status)
print(json.dumps(body)[:800] if not isinstance(body, str) else body)
sys.exit(0 if status in (200, 201) else 1)
