/**
 * Simple in-memory rate limiter for Next.js API routes.
 * Suitable for single-instance deployments. For multi-instance,
 * replace with Redis-backed implementation.
 * Includes memory monitoring to detect potential leaks.
 */

interface RateLimitEntry {
  count: number;
  resetAt: number;
}

const store = new Map<string, RateLimitEntry>();

// Memory monitoring
const MB = 1024 * 1024;
function getMemoryMB(): number {
  if (typeof process !== 'undefined' && process.memoryUsage) {
    return Math.round(process.memoryUsage().heapUsed / MB);
  }
  return 0;
}

// Log memory stats periodically (every 100 cleanup cycles ≈ ~8 hours)
let cleanupCount = 0;

function logStoreStats() {
  cleanupCount++;
  if (cleanupCount % 100 === 0) {
    console.log(`[RateLimiter] Memory: ${getMemoryMB()}MB, Entries: ${store.size}`);
  }
}

// Clean up expired entries periodically
// unref() ensures the interval doesn't prevent process exit in serverless
const CLEANUP_INTERVAL_MS = 5 * 60_000;
const cleanupTimer = setInterval(() => {
  const now = Date.now();
  for (const [key, val] of store.entries()) {
    if (now > val.resetAt) store.delete(key);
  }
  logStoreStats();
}, CLEANUP_INTERVAL_MS);
cleanupTimer.unref();

export interface RateLimitConfig {
  windowMs: number;
  maxRequests: number;
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetIn: number;
}

export function checkRateLimit(
  key: string,
  config: RateLimitConfig = { windowMs: 60_000, maxRequests: 100 }
): RateLimitResult {
  const now = Date.now();
  const entry = store.get(key);

  if (!entry || now > entry.resetAt) {
    store.set(key, { count: 1, resetAt: now + config.windowMs });
    return { allowed: true, remaining: config.maxRequests - 1, resetIn: config.windowMs };
  }

  if (entry.count >= config.maxRequests) {
    return { allowed: false, remaining: 0, resetIn: entry.resetAt - now };
  }

  entry.count++;
  return { allowed: true, remaining: config.maxRequests - entry.count, resetIn: entry.resetAt - now };
}

export function getRateLimitKey(req: Request): string {
  const headers = req.headers;
  const forwarded = headers.get("x-forwarded-for");
  if (forwarded) {
    const firstIp = forwarded.split(",")[0].trim();
    if (firstIp) {
      return firstIp;
    }
  }
  const realIp = headers.get("x-real-ip");
  if (realIp) {
    return realIp;
  }
  // No IP headers — use a hash of User-Agent + Accept-Language
  // to avoid a shared "unknown" bucket while remaining hard to spoof
  const ua = headers.get("user-agent") ?? "";
  const al = headers.get("accept-language") ?? "";
  let hash = 0;
  for (let i = 0; i < ua.length; i++) {
    hash = (hash * 31 + ua.charCodeAt(i)) & 0xffffffff;
  }
  for (let i = 0; i < al.length; i++) {
    hash = (hash * 33 + al.charCodeAt(i)) & 0xffffffff;
  }
  return `ua:${hash.toString(16)}`;
}
