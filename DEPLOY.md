# Deploy note — abs-univ-fusion

## Trigger a build of `main` in Coolify

1. Open the Coolify app for `abs-univ.com` / `www.abs-univ.com`.
2. Confirm the source is the GitHub repo `cthiam23-collab/abs-univ-fusion`, branch `main`.
3. Click **Deploy** (a push to `main` does *not* auto-deploy — there is no webhook).
4. Wait for the build to finish and the container to become healthy (`/health` → 200).

## Rebuild database prerequisite

Before deploying a rebuilt environment, apply the parent-link-requests schema as the PostgreSQL superuser. This script is not run by an application migration runner, and `abs_web` cannot create objects in schema `public`. It is idempotent, so it is also the migration for an existing database: re-running it relaxes `student_id` to nullable, which is what lets a claim whose admission number matched no student reach the admin queue.

```bash
docker exec -i abs-postgres psql -v ON_ERROR_STOP=1 -U postgres -d absuniv < scripts/10-parent-link-requests.sql
```

The compose PostgreSQL container is `abs-postgres` and the database is `absuniv`. Run this from the repository root on the Docker host after PostgreSQL is available and before deploying the app. The SQL uses `CREATE ... IF NOT EXISTS`, so it can be applied again on an existing database.

## Required environment variables

Set these in the Coolify environment panel (never in the repo):

- `abs_DATABASE_URL` — Postgres connection string for the app's own database (build needs a value too; CI uses a throwaway placeholder).
- `NEXTAUTH_URL=https://www.abs-univ.com` — required for Google sign-in callback URLs.
- `NEXT_GOOGLE_CLIENT_ID` / `NEXT_GOOGLE_CLIENT_SECRET` — Google OAuth credentials.
- `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY` — if used by the frontend.

## Prove the new build is live

1. `curl -s -o /dev/null -w "%{http_code}" https://www.abs-univ.com/recherche` → `200`.
2. The home page contains the research explorer section (look for "Recherche appliqu" / the search trigger `openSiteSearch`).