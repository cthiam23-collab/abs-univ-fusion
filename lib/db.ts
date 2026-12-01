import postgres from "postgres"

if (!process.env.abs_DATABASE_URL) {
  throw new Error("abs_DATABASE_URL environment variable is not set")
}

const connectionString = process.env.abs_DATABASE_URL

// "prefer": encrypt when the server offers TLS, connect in clear when it does not.
// The old `ssl: true` asked for a verifiable certificate and failed against the
// self-hosted Supabase (DEPTH_ZERO_SELF_SIGNED_CERT), whose Postgres serves no TLS at
// all, while hosted providers still get an encrypted connection.
const sslMode = /localhost|127\.0\.0\.1/.test(connectionString) ? false : "prefer"

const client = postgres(connectionString, {
  ssl: sslMode,
  max: 10,
  idle_timeout: 20,
  connect_timeout: 10,
})

// Supports both call styles used across the API routes:
// - tagged template: sql`SELECT * FROM users WHERE email = ${email}` (values parameter-bound)
// - function call:   sql("SELECT * FROM users WHERE email = $1", [email]) ($N parameters bound)
export const sql: any = (stringsOrQuery: any, ...values: any[]) => {
  if (typeof stringsOrQuery === "string") {
    const params = values.length === 1 && Array.isArray(values[0]) ? values[0] : values
    return client.unsafe(stringsOrQuery, params)
  }
  return client(stringsOrQuery, ...values)
}

/**
 * Le client brut, pour les rares cas où plusieurs instructions doivent former
 * une seule transaction : `sqlClient.begin(async (tx) => { … })`.
 *
 * `sql` reste la voie normale (une instruction, autocommit). Une transaction
 * n'est nécessaire que lorsqu'une décision lue en base doit tenir jusqu'à
 * l'écriture qui en dépend — c'est le cas du cooldown de réinitialisation, où
 * le verrou posé sur la ligne `users` doit couvrir la lecture puis l'insertion.
 */
export const sqlClient = client
