# Deploy note — abs-univ-fusion

## Trigger a build of `main` in Coolify

1. Open the Coolify app for `abs-univ.com` / `www.abs-univ.com`.
2. Confirm the source is the GitHub repo `cthiam23-collab/abs-univ-fusion`, branch `main`.
3. Click **Deploy** (a push to `main` does *not* auto-deploy — there is no webhook).
4. Wait for the build to finish and the container to become healthy (`/health` → 200).

## Required environment variables

Set these in the Coolify environment panel (never in the repo):

- `abs_DATABASE_URL` — Postgres connection string for the app's own database (build needs a value too; CI uses a throwaway placeholder).
- `NEXTAUTH_URL=https://www.abs-univ.com` — required for Google sign-in callback URLs.
- `NEXT_GOOGLE_CLIENT_ID` / `NEXT_GOOGLE_CLIENT_SECRET` — Google OAuth credentials.
- `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY` — if used by the frontend.

## Prove the new build is live

1. `curl -s -o /dev/null -w "%{http_code}" https://www.abs-univ.com/recherche` → `200`.
2. The home page contains the research explorer section (look for "Recherche appliqu" / the search trigger `openSiteSearch`).