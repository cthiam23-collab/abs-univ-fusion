import postgres, { type Sql } from "postgres"

/**
 * Le client est créé à la première requête, pas à l'import du module.
 *
 * `next build` évalue le module de chaque route API pour collecter ses données.
 * Jeter ici quand abs_DATABASE_URL est absent faisait donc échouer le build —
 * y compris `docker build`, qui n'a aucune raison d'avoir une base à portée de
 * main — avant même la génération du sitemap. Le build n'a pas besoin de la
 * base ; la première requête, si, et c'est là que l'erreur doit apparaître.
 */
let client: Sql | null = null

function connect(): Sql {
  if (client) return client

  const connectionString = process.env.abs_DATABASE_URL
  if (!connectionString) {
    throw new Error("abs_DATABASE_URL environment variable is not set")
  }

  // "prefer": encrypt when the server offers TLS, connect in clear when it does not.
  // The old `ssl: true` asked for a verifiable certificate and failed against the
  // self-hosted Supabase (DEPTH_ZERO_SELF_SIGNED_CERT), whose Postgres serves no TLS at
  // all, while hosted providers still get an encrypted connection.
  const sslMode = /localhost|127\.0\.0\.1/.test(connectionString) ? false : "prefer"

  client = postgres(connectionString, {
    ssl: sslMode,
    max: 10,
    idle_timeout: 20,
    connect_timeout: 10,
  })

  return client
}

// Supports both call styles used across the API routes:
// - tagged template: sql`SELECT * FROM users WHERE email = ${email}` (values parameter-bound)
// - function call:   sql("SELECT * FROM users WHERE email = $1", [email]) ($N parameters bound)
export const sql: any = (stringsOrQuery: any, ...values: any[]) => {
  const db = connect()
  if (typeof stringsOrQuery === "string") {
    const params = values.length === 1 && Array.isArray(values[0]) ? values[0] : values
    return db.unsafe(stringsOrQuery, params)
  }
  return db(stringsOrQuery, ...values)
}

/**
 * Le client brut, pour les rares cas où plusieurs instructions doivent former
 * une seule transaction : `sqlClient.begin(async (tx) => { … })`.
 *
 * `sql` reste la voie normale (une instruction, autocommit). Une transaction
 * n'est nécessaire que lorsqu'une décision lue en base doit tenir jusqu'à
 * l'écriture qui en dépend — c'est le cas du cooldown de réinitialisation, où
 * le verrou posé sur la ligne `users` doit couvrir la lecture puis l'insertion.
 *
 * Le Proxy garde la même surface d'appel (`sqlClient.begin`, `sqlClient.unsafe`)
 * tout en reportant la connexion à la première utilisation.
 */
export const sqlClient: Sql = new Proxy({} as Sql, {
  get(_target, property) {
    const db = connect() as any
    const value = db[property]
    return typeof value === "function" ? value.bind(db) : value
  },
})
