/**
 * Simple in-memory rate limiter for API routes.
 * In production, replace with Redis or Upstash for distributed rate limiting.
 */

interface RateLimitRecord {
  count: number
  resetAt: number
}

const store = new Map<string, RateLimitRecord>()

interface RateLimitOptions {
  /** Max requests per window */
  max: number
  /** Window duration in milliseconds */
  windowMs: number
}

export function rateLimit(key: string, options: RateLimitOptions): { allowed: boolean; remaining: number; resetAt: number } {
  const now = Date.now()
  const record = store.get(key)

  if (!record || now > record.resetAt) {
    // New window
    const resetAt = now + options.windowMs
    store.set(key, { count: 1, resetAt })
    return { allowed: true, remaining: options.max - 1, resetAt }
  }

  if (record.count >= options.max) {
    return { allowed: false, remaining: 0, resetAt: record.resetAt }
  }

  record.count++
  return { allowed: true, remaining: options.max - record.count, resetAt: record.resetAt }
}

// Clean up old entries periodically
if (typeof setInterval !== 'undefined') {
  setInterval(() => {
    const now = Date.now()
    for (const [key, record] of store.entries()) {
      if (now > record.resetAt) {
        store.delete(key)
      }
    }
  }, 60_000)
}
