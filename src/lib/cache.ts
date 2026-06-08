/**
 * In-memory TTL cache with LRU eviction for Next.js API routes.
 * Suitable for single-instance deployments. For multi-instance,
 * replace with Redis-backed implementation.
 */

interface CacheEntry<T> {
  value: T;
  expiry: number;
  lastAccessed: number;
}

export interface CacheConfig {
  /** Maximum entries before LRU eviction (default: 1000) */
  maxEntries?: number;
  /** Default TTL in ms (default: 5 minutes) */
  defaultTtlMs?: number;
}

export interface CacheStats {
  hits: number;
  misses: number;
  evictions: number;
  size: number;
  hitRate: string;
}

export class InMemoryCache<T> {
  private store = new Map<string, CacheEntry<T>>();
  private config: Required<CacheConfig>;
  private stats = { hits: 0, misses: 0, evictions: 0 };

  constructor(config: CacheConfig = {}) {
    this.config = {
      maxEntries: config.maxEntries ?? 1000,
      defaultTtlMs: config.defaultTtlMs ?? 5 * 60_000, // 5 minutes
    };
  }

  get(key: string): T | undefined {
    const entry = this.store.get(key);
    if (!entry) {
      this.stats.misses++;
      return undefined;
    }

    const now = Date.now();
    if (now > entry.expiry) {
      this.store.delete(key);
      this.stats.misses++;
      return undefined;
    }

    // Update LRU timestamp
    entry.lastAccessed = now;
    this.stats.hits++;
    return entry.value;
  }

  set(key: string, value: T, ttlMs?: number): void {
    // Evict LRU entries if at capacity
    while (this.store.size >= this.config.maxEntries) {
      this.evictLRU();
    }

    this.store.set(key, {
      value,
      expiry: Date.now() + (ttlMs ?? this.config.defaultTtlMs),
      lastAccessed: Date.now(),
    });
  }

  has(key: string): boolean {
    const entry = this.store.get(key);
    if (!entry) return false;

    if (Date.now() > entry.expiry) {
      this.store.delete(key);
      return false;
    }
    return true;
  }

  delete(key: string): boolean {
    return this.store.delete(key);
  }

  clear(): void {
    this.store.clear();
    this.stats = { hits: 0, misses: 0, evictions: 0 };
  }

  getStats(): CacheStats {
    const total = this.stats.hits + this.stats.misses;
    return {
      ...this.stats,
      size: this.store.size,
      hitRate: total > 0 ? `${((this.stats.hits / total) * 100).toFixed(1)}%` : '0%',
    };
  }

  private evictLRU(): void {
    let oldestKey: string | null = null;
    let oldestTime = Infinity;

    for (const [key, entry] of this.store.entries()) {
      // Use <= to prefer earlier-inserted entries when times are equal (Map order)
      if (entry.lastAccessed < oldestTime) {
        oldestTime = entry.lastAccessed;
        oldestKey = key;
      }
    }

    if (oldestKey) {
      this.store.delete(oldestKey);
      this.stats.evictions++;
    }
  }

  /** Clean up expired entries. Returns count of removed entries. */
  cleanup(): number {
    const now = Date.now();
    let removed = 0;

    for (const [key, entry] of this.store.entries()) {
      if (now > entry.expiry) {
        this.store.delete(key);
        removed++;
      }
    }

    return removed;
  }
}

// Global cache instances - survives across requests in same instance
const globalCaches = new Map<string, InMemoryCache<unknown>>();

// Memory monitoring
const MB = 1024 * 1024;
function getMemoryMB(): number {
  if (typeof process !== 'undefined' && process.memoryUsage) {
    return Math.round(process.memoryUsage().heapUsed / MB);
  }
  return 0;
}

// Clean up expired entries periodically
// unref() ensures the interval doesn't prevent process exit in serverless
const CLEANUP_INTERVAL_MS = 5 * 60_000;
let cleanupCount = 0;

const cleanupTimer = setInterval(() => {
  let totalCleaned = 0;
  for (const [name, cache] of globalCaches) {
    totalCleaned += cache.cleanup();
  }
  cleanupCount++;
  if (cleanupCount % 12 === 0) {
    // Log every hour
    console.debug(`[Cache] Memory: ${getMemoryMB()}MB, Caches: ${globalCaches.size}, Cleaned: ${totalCleaned}`);
  }
}, CLEANUP_INTERVAL_MS);
cleanupTimer.unref();

/**
 * Get or create a named cache instance.
 * Cache persists across requests in the same server instance.
 */
export function getCache<T>(name: string, config?: CacheConfig): InMemoryCache<T> {
  if (!globalCaches.has(name)) {
    globalCaches.set(name, new InMemoryCache<T>(config));
  }
  return globalCaches.get(name) as InMemoryCache<T>;
}

/**
 * Create a cache key from multiple parameters.
 */
export function createCacheKey(...parts: (string | number | boolean)[]): string {
  return parts.join(':');
}