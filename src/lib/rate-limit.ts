/**
 * Simple in-memory rate limiter for auth endpoints.
 * Tracks attempts per IP using a sliding window.
 * This is intentionally lightweight — no external dependency needed.
 * For high-traffic production, swap for Upstash Ratelimit.
 */

interface RateLimitEntry {
  count: number;
  windowStart: number;
  windowMs: number;
}

const store = new Map<string, RateLimitEntry>();

// Prune stale entries every 5 minutes to prevent memory growth
setInterval(() => {
  const now = Date.now();
  for (const [key, entry] of store.entries()) {
    if (now - entry.windowStart > entry.windowMs) store.delete(key);
  }
}, 5 * 60 * 1000);

/**
 * The caller's IP for rate limiting: the first `x-forwarded-for` hop (the
 * client, as the reverse proxy saw it), else `x-real-ip`, else "unknown".
 */
export function getClientIp(req: Request): string {
  return (
    req.headers.get("x-forwarded-for")?.split(",")[0].trim() ||
    req.headers.get("x-real-ip") ||
    "unknown"
  );
}

/**
 * Returns true if the request is allowed, false if rate-limited.
 */
export function checkRateLimit(
  ip: string,
  prefix = "default",
  maxRequests = 10,
  windowMs = 60 * 1000
): boolean {
  const now = Date.now();
  const key = `${prefix}:${ip}`;
  const entry = store.get(key);

  if (!entry || now - entry.windowStart > entry.windowMs) {
    store.set(key, { count: 1, windowStart: now, windowMs });
    return true;
  }

  if (entry.count >= maxRequests) {
    return false;
  }

  entry.count += 1;
  return true;
}

/** Forgets every bucket. For tests, which share this module-level store. */
export function resetRateLimits(): void {
  store.clear();
}
