# Local-only recipe for `verify-parent-dashboard-status.py`

How to run the parent-dashboard fixture checks against a throwaway PostgreSQL on
this machine, with the app on loopback, and clean up after yourself.

Everything here assumes a database you created for this purpose. The script
refuses a non-loopback `--base-url` or `--db-url`, but a loopback tunnel to a
real database would still pass that check, so the rule is: only point it at a
database you made in this session.

The script enforces (exit 2 before any database query or HTTP request):

- `--base-url` and `--db-url` are required and must use `localhost` or a
  loopback IP (`127.0.0.1`, `::1`);
- `--db-url` must use the `postgres` or `postgresql` scheme;
- exactly one of `--psql` or `--db-container` must be named — there is no
  implicit production URL, environment fallback or default container.

Exit codes: `0` checks passed / cleanup verified, `1` a check failed, `2` usage
or safety refusal.

Prerequisites: Node and pnpm (the repo pins `pnpm@12.3.4`) and Python 3 with no
third-party packages. Pick **A** if the Docker daemon is healthy, **B** if it is
not.

---

## A. Disposable database with Docker

Not exercised in the session that produced this recipe — the daemon was down — but
it is the shorter path when Docker works.

```bash
docker run -d --name abs-fixture-pg \
  -e POSTGRES_PASSWORD=fixture_local_only \
  -e POSTGRES_DB=absuniv_local \
  -p 127.0.0.1:55432:5432 \
  postgres:17-alpine

until docker exec abs-fixture-pg pg_isready -U postgres -d absuniv_local >/dev/null; do
  sleep 1
done
```

Apply the schema in this order, all ten scripts.
`03-assets-seed-data.sql` is demo asset data — it does not affect the
parent-dashboard fixture logic, but the fixtures CI job applies it anyway
so a fresh database still proves that seed loads. One psql per file keeps
07's `ALTER TYPE … ADD VALUE` in autocommit, as its header requires.

```bash
for f in 01-init-database 02-assets-schema 03-assets-seed-data \
         04-applications-schema 05-contact-messages-schema 06-sessions-and-admin \
         07-external-partner-role 08-password-resets 09-partner-portal 10-parent-link-requests; do
  docker exec -i abs-fixture-pg psql -U postgres -d absuniv_local \
    -X -q -v ON_ERROR_STOP=1 < "scripts/$f.sql" || break
done
```

Each file is a separate `psql`, so `07`'s `ALTER TYPE … ADD VALUE` runs in
autocommit as its header requires.

In this mode give the script the container name and the URL **as seen inside the
container** — the script runs `docker exec … psql <url>`:

```bash
--db-container abs-fixture-pg \
--db-url postgresql://postgres:fixture_local_only@localhost:5432/absuniv_local
```

---

## B. Disposable database without Docker

This is the path that was used successfully. It needs no admin rights and leaves
nothing installed: PostgreSQL 17 binaries come from an npm package into the
system temp folder, and `psql` from EnterpriseDB's zip archive (the npm package
ships `initdb`/`pg_ctl`/`postgres` only).

```bash
TMP="${TMPDIR:-/tmp}/abs-fixture"
mkdir -p "$TMP"

# server binaries (pin a 17.x build; these are pre-release-tagged packages)
npm install --prefix "$TMP" --no-audit --no-fund \
  @embedded-postgres/windows-x64@17.12.0-beta.19
BIN="$TMP/node_modules/@embedded-postgres/windows-x64/native/bin"

# disposable cluster: trust auth, loopback listener, port 55432
"$BIN/initdb.exe"  -D "$TMP/data" -U postgres -A trust -E UTF8 --locale=C
"$BIN/pg_ctl.exe"  -D "$TMP/data" -l "$TMP/server.log" \
                   -o "-p 55432 -h 127.0.0.1" -w start

# psql client (~330 MB download)
curl -sSL -o "$TMP/pg.zip" \
  https://get.enterprisedb.com/postgresql/postgresql-17.6-1-windows-x64-binaries.zip
unzip -q "$TMP/pg.zip" -d "$TMP/pgzip"
PSQL="$TMP/pgzip/pgsql/bin/psql.exe"

"$PSQL" -h 127.0.0.1 -p 55432 -U postgres -c 'CREATE DATABASE absuniv_local;'
for f in 01-init-database 02-assets-schema 03-assets-seed-data \
         04-applications-schema 05-contact-messages-schema 06-sessions-and-admin \
         07-external-partner-role 08-password-resets 09-partner-portal 10-parent-link-requests; do
  "$PSQL" -h 127.0.0.1 -p 55432 -U postgres -d absuniv_local \
    -X -q -v ON_ERROR_STOP=1 -f "scripts/$f.sql" || break
done
```

`trust` auth is safe only because the cluster listens on `127.0.0.1` and is
deleted at the end. The npm package's `postinstall` may be skipped by your npm
configuration; that only hydrates extra symlinks and does not matter here.

Without Docker and without the EDB download you can use the app's own driver for
schema work (what the no-`psql` attempt did), but the verifier itself still needs
a real `--psql` or `--db-container`.

---

## C. Start the app on loopback

```bash
export abs_DATABASE_URL='postgresql://postgres@127.0.0.1:55432/absuniv_local'
export NEXT_PUBLIC_SUPABASE_URL='' NEXT_PUBLIC_SUPABASE_ANON_KEY=''
pnpm exec next dev --hostname 127.0.0.1 --port 3100
```

- The Supabase variables are blanked for the run: the fixture handlers reach the
  database only through `@/lib/db` (`abs_DATABASE_URL`), and this keeps a local
  `.env` from pointing anything at a remote project.
- `3100` avoids whatever else may hold `3000`.
- Next 16 refuses a second dev server for the same directory (`Another next dev
  server is already running`). Stop your other one, or run the app from a copy of
  the source in temp. A copy with a `node_modules` junction needs `--webpack`:
  Turbopack rejects a symlink that points outside its project root.
- Exporting `abs_DATABASE_URL` in the shell wins over `.env`, which Next does not
  override.

Wait for both probes; readiness proves the database and schema are reachable:

```bash
curl -s http://127.0.0.1:3100/health        # {"status":"ok"}
curl -s http://127.0.0.1:3100/health/ready  # {"status":"ready"}
```

---

## D. Run the fixtures

`seed` creates the pending/rejected pair plus the approved case (student, subject,
class, grade, admin queue and `PATCH` approval) and prints the stamp; `seed-split`
puts each unapproved state on its own parent. Cleanup needs the stamp, so keep it.

```bash
DB='postgresql://postgres@127.0.0.1:55432/absuniv_local'   # Docker mode: see A

python scripts/verify-parent-dashboard-status.py seed \
  --base-url http://127.0.0.1:3100 --db-url "$DB" --psql "$PSQL"

python scripts/verify-parent-dashboard-status.py seed-split \
  --base-url http://127.0.0.1:3100 --db-url "$DB" --psql "$PSQL"
```

Expected: every line starts with `ok`, the last line is
`RESULT: all checks passed`, and the exit status is `0`. The approval flow needs
the admin row from `06-sessions-and-admin.sql`; the script inserts its own admin
session, so no password is required.

To look at the card yourself, sign in at `http://127.0.0.1:3100/login` with the
`EMAIL`/`PASSWORD` that `seed` printed and open `/parent/dashboard` and
`/parent/academic-progress`.

---

## E. Cleanup

Run once per printed stamp, including stamps from failed runs:

```bash
python scripts/verify-parent-dashboard-status.py cleanup --stamp <stamp> \
  --base-url http://127.0.0.1:3100 --db-url "$DB" --psql "$PSQL"
```

Expected: `cleanup leaves no rows behind (users/students/claims/sessions/grades/
subjects/classes) - 0/0/0/0/0/0/0`, exit `0`. Afterwards the database should hold
only the seeded admin:

```bash
"$PSQL" -h 127.0.0.1 -p 55432 -U postgres -d absuniv_local \
  -c "select count(*) from users;" \
  -c "select count(*) from students;" \
  -c "select count(*) from parent_link_requests;"
```

Expect `1` user (the seeded admin) and `0` students and claims.

---

## F. Tear down

```bash
# app
Ctrl-C   # where `next dev` is running

# database, option B
"$BIN/pg_ctl.exe" -D "$TMP/data" -m fast -w stop
rm -rf "$TMP"

# database, option A
docker rm -f abs-fixture-pg
```

Check the ports are free again (`127.0.0.1:3100`, `127.0.0.1:55432`) and delete
any source copy you made in temp.

---

## When something fails

| Symptom | Cause |
| --- | --- |
| `ABORT: --base-url must use localhost or a loopback IP` | a real host or domain was passed; expected refusal |
| `ABORT: --db-url must use localhost or a loopback IP` | non-loopback DB host, or a non-Postgres scheme |
| `ABORT: provide exactly one of --db-container or --psql` | none, or both, were given |
| `ABORT: cannot reach the local database` | cluster down, wrong port, or `absuniv_local` missing |
| `/health/ready` is not `200` | the database or schema is missing; re-run the script loop |
| `register … 500 Erreur interne du serveur` | `10-parent-link-requests.sql` not applied to this database |
| `no admin account is available to approve the fixture claim` | `06-sessions-and-admin.sql` not applied |
| `Another next dev server is already running` | stop the other server, or run from a temp copy with `--webpack` |
| `Symlink … is invalid, it points out of the filesystem root` | Turbopack plus a `node_modules` junction; add `--webpack` |
