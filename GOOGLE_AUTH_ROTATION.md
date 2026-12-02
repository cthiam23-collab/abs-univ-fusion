# Google OAuth credential rotation — abs-univ-fusion

`VPS-COOLIFY-DEPLOYMENT.md` and `.env.production.template` contain real-looking Google
OAuth values in tracked files. Treat them as compromised: rotate first, clean history
second. Never print the current or new values in chat, logs, docs or screenshots.

## Rotation order

1. **Google Cloud Console (first, before touching the repo)**
   - Open the OAuth 2.0 client used for this app.
   - **Revoke / reset the client secret** (or create a new client and delete the old
     one). A reset invalidates the old secret immediately.
   - Confirm the authorized redirect URIs still match the deployed app, at least:
     - `https://www.abs-univ.com/api/auth/callback/google`
     - plus any ecampus callback URI documented in `GOOGLE_AUTH_SETUP_GUIDE.md`.
   - Note the new client ID and secret only in a secure store (Coolify panel / a
     `600` file), never in the repository.

2. **Coolify environment (before the next deploy)**
   - Set `NEXT_GOOGLE_CLIENT_ID` and `NEXT_GOOGLE_CLIENT_SECRET` to the new values.
   - Ensure `NEXTAUTH_URL=https://www.abs-univ.com` is set (Google sign-in callback
     URLs depend on it).
   - Redeploy `main`. The build/run uses `lib/auth.ts`, which reads only those
     `NEXT_GOOGLE_*` variables.

3. **Repository cleanup (after rotation)**
   - Replace the real values in `VPS-COOLIFY-DEPLOYMENT.md` and
     `.env.production.template` with placeholders (`<client-id>`, `<client-secret>`).
   - Commit that cleanup. The old blobs remain in history until purged.

4. **History purge (optional but recommended, only after rotation)**
   - Rotate first so the leaked values are already dead, then purge the files from
     git history (e.g. `git filter-repo`) and force-push, as in `SECRETS.md`.
   - Ask collaborators to re-clone; forks/cached views may still expose old blobs.

5. **Verify**
   - Google sign-in completes end to end on `https://www.abs-univ.com`.
   - `/api/auth/providers` lists `google` alongside `credentials`.
   - No secret value appears in `git grep`, CI logs, or the deployed bundle.