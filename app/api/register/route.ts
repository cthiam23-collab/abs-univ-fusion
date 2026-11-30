/**
 * POST /api/register — alias of POST /api/auth/register.
 *
 * Both names create the account in the site's own `users` table (Postgres,
 * abs_DATABASE_URL) with a bcrypt hash, which is the only account store
 * /api/auth/login authenticates against. The handler is re-exported rather than
 * copied: two implementations of sign-up is how the site ended up with GoTrue
 * accounts that could never sign in.
 *
 * The form at app/register/page.tsx posts to /api/auth/register; this path stays
 * for clients that use the shorter name.
 */
export { POST } from "@/app/api/auth/register/route"
