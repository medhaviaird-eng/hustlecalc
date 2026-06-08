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

// Maximum unique rate limit keys to prevent memory exhaustion.
// When limit is reached, oldest entries are evicted to make room.
const MAX_STORE_ENTRIES = 100_000;
const keyOrder: string[] = [];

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
    console.debug(`[RateLimiter] Memory: ${getMemoryMB()}MB, Entries: ${store.size}`);
  }
}

// Clean up expired entries periodically
// unref() ensures the interval doesn't prevent process exit in serverless
const CLEANUP_INTERVAL_MS = 5 * 60_000;
const cleanupTimer = setInterval(() => {
  const now = Date.now();
  for (const [key, val] of store.entries()) {
    if (now > val.resetAt) {
      store.delete(key);
      const idx = keyOrder.indexOf(key);
      if (idx !== -1) keyOrder.splice(idx, 1);
    }
  }
  logStoreStats();
}, CLEANUP_INTERVAL_MS);
cleanupTimer.unref();

function evictOldestIfNeeded() {
  if (store.size >= MAX_STORE_ENTRIES) {
    // Remove ~10% of oldest entries
    const toRemove = Math.floor(MAX_STORE_ENTRIES * 0.1);
    for (let i = 0; i < toRemove && keyOrder.length > 0; i++) {
      const oldest = keyOrder.shift();
      if (oldest) store.delete(oldest);
    }
    console.warn(`[RateLimiter] Evicted ${toRemove} oldest entries — store size was at limit`);
  }
}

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
  evictOldestIfNeeded();
  const now = Date.now();
  const entry = store.get(key);

  if (!entry || now > entry.resetAt) {
    // Remove stale entry for this key to prevent duplicate keyOrder entries
    const existingIdx = keyOrder.indexOf(key);
    if (existingIdx !== -1) keyOrder.splice(existingIdx, 1);
    store.set(key, { count: 1, resetAt: now + config.windowMs });
    keyOrder.push(key);
    return { allowed: true, remaining: config.maxRequests - 1, resetIn: config.windowMs };
  }

  if (entry.count >= config.maxRequests) {
    return { allowed: false, remaining: 0, resetIn: entry.resetAt - now };
  }

  entry.count++;
  return { allowed: true, remaining: config.maxRequests - entry.count, resetIn: entry.resetAt - now };
}

// Only trust X-Forwarded-For / X-Real-IP when behind a KNOWN PROXY that ALWAYS sets these headers.
// WARNING: Setting TRUSTED_PROXY=true with an untrusted upstream (or no proxy) allows IP spoofing,
// letting attackers bypass rate limits by sending arbitrary X-Forwarded-For values. Only enable
// after verifying your proxy (e.g. Nginx, Cloudflare) is configured to reject external X-Forwarded-For.
const TRUSTED_PROXY = process.env.TRUSTED_PROXY === "true";

export function getRateLimitKey(req: Request): string {
  if (TRUSTED_PROXY) {
    const headers = req.headers;
    const forwarded = headers.get("x-forwarded-for");
    if (forwarded) {
      const firstIp = forwarded.split(",")[0].trim();
      if (firstIp) return firstIp;
    }
    const realIp = headers.get("x-real-ip");
    if (realIp) return realIp;
  }
  // Fall back to a hash of User-Agent + Accept-Language — hard for clients to spoof consistently
  const ua = req.headers.get("user-agent") ?? "";
  const al = req.headers.get("accept-language") ?? "";
  let hash = 0;
  for (let i = 0; i < ua.length; i++) {
    hash = (hash * 31 + ua.charCodeAt(i)) & 0xffffffff;
  }
  for (let i = 0; i < al.length; i++) {
    hash = (hash * 33 + al.charCodeAt(i)) & 0xffffffff;
  }
  return `ua:${hash.toString(16)}`;
}
