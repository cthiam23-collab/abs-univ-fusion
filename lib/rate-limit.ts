/*
 * Limiteur de débit en mémoire (par IP + route), complété d'une dimension par
 * clé libre — l'adresse e-mail — pour limiter une adresse quel que soit le
 * réseau d'où elle arrive.
 * Suffisant en mono-instance ; pour un déploiement multi-instances,
 * remplacer par un store partagé (Redis/Upstash).
 */

type Bucket = { count: number; resetAt: number }

const buckets = new Map<string, Bucket>()

const CLEANUP_INTERVAL_MS = 60_000
let lastCleanup = Date.now()

function cleanup() {
  const now = Date.now()
  if (now - lastCleanup < CLEANUP_INTERVAL_MS) return
  lastCleanup = now
  for (const [key, bucket] of buckets) {
    if (bucket.resetAt <= now) buckets.delete(key)
  }
}

export type RateLimitResult = {
  allowed: boolean
  remaining: number
  retryAfterSeconds: number
}

/**
 * Un entier positif de l'environnement, ou `fallback` quand la variable est
 * absente, vide ou illisible. Une faute de frappe retombe donc sur la valeur
 * par défaut documentée au lieu de désactiver la limite (`0`).
 *
 * Les variables lues par les routes d'authentification :
 *   REGISTER_RATE_LIMIT, REGISTER_RATE_WINDOW_MS, REGISTER_EMAIL_RATE_LIMIT,
 *   LOGIN_RATE_LIMIT, LOGIN_RATE_WINDOW_MS, LOGIN_EMAIL_RATE_LIMIT.
 * La fenêtre de la dimension e-mail est celle de l'IP : une seule valeur par
 * route, pour ne pas multiplier les réglages.
 */
export function positiveIntFromEnv(name: string, fallback: number): number {
  const raw = process.env[name]
  if (!raw) return fallback
  const parsed = Number.parseInt(raw, 10)
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback
}

/** L'adresse du client, telle que le proxy l'a posée dans X-Forwarded-For. */
export function clientIp(request: Request): string {
  return (
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "unknown"
  )
}

/**
 * Compte un accès pour `key`, sans y ajouter l'IP.
 *
 * C'est la brique de base : `rateLimit()` s'en sert avec l'adresse du client,
 * et une route qui doit limiter un e-mail (ou les deux) l'appelle directement
 * avec une clé qui ne contient pas l'IP.
 */
export function rateLimitByKey(key: string, options: { limit: number; windowMs: number }): RateLimitResult {
  cleanup()
  const now = Date.now()

  let bucket = buckets.get(key)
  if (!bucket || bucket.resetAt <= now) {
    bucket = { count: 0, resetAt: now + options.windowMs }
    buckets.set(key, bucket)
  }

  bucket.count += 1
  if (bucket.count > options.limit) {
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds: Math.max(1, Math.ceil((bucket.resetAt - now) / 1000)),
    }
  }

  return { allowed: true, remaining: options.limit - bucket.count, retryAfterSeconds: 0 }
}

export function rateLimit(
  request: Request,
  options: { key: string; limit: number; windowMs: number },
): RateLimitResult {
  return rateLimitByKey(`${options.key}:${clientIp(request)}`, options)
}

/** Réponse 429 standard avec en-tête Retry-After. */
export function tooManyRequests(result: RateLimitResult) {
  return new Response(
    JSON.stringify({ success: false, error: "Trop de requêtes. Réessayez plus tard." }),
    {
      status: 429,
      headers: { "Content-Type": "application/json", "Retry-After": String(result.retryAfterSeconds) },
    },
  )
}
