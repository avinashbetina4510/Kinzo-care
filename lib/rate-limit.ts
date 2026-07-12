import { NextRequest, NextResponse } from "next/server";

// Fixed-window in-memory rate limiter.
// Correct for a single-container Docker deployment (one Node process).
// If you ever scale to multiple app containers, swap the Map for Redis.

type Bucket = { count: number; resetAt: number };
const buckets = new Map<string, Bucket>();

// Periodic cleanup so the map does not grow forever
let lastSweep = Date.now();
function sweep() {
  const now = Date.now();
  if (now - lastSweep < 60_000) return;
  lastSweep = now;
  buckets.forEach((b, k) => { if (b.resetAt <= now) buckets.delete(k); });
}

export function clientIp(req: NextRequest): string {
  const fwd = req.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0].trim();
  return req.headers.get("x-real-ip") ?? "unknown";
}

/**
 * Returns a 429 NextResponse if the limit is exceeded, otherwise null.
 *   key       unique bucket key, e.g. `login:${ip}`
 *   limit     max requests per window
 *   windowMs  window length in ms
 */
export function rateLimit(key: string, limit: number, windowMs: number): NextResponse | null {
  sweep();
  const now = Date.now();
  const bucket = buckets.get(key);

  if (!bucket || bucket.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return null;
  }

  bucket.count += 1;
  if (bucket.count > limit) {
    const retryAfterSec = Math.max(1, Math.ceil((bucket.resetAt - now) / 1000));
    return NextResponse.json(
      { error: "Too many requests. Please try again shortly." },
      { status: 429, headers: { "Retry-After": String(retryAfterSec) } }
    );
  }
  return null;
}
