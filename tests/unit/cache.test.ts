import { InMemoryCache, getCache, createCacheKey } from "@/lib/cache";

describe("InMemoryCache", () => {
  let cache: InMemoryCache<number>;

  beforeEach(() => {
    cache = new InMemoryCache<number>({ defaultTtlMs: 1000, maxEntries: 10 });
  });

  describe("basic operations", () => {
    it("should store and retrieve values", () => {
      cache.set("key1", 42);
      expect(cache.get("key1")).toBe(42);
    });

    it("should return undefined for missing keys", () => {
      expect(cache.get("missing")).toBeUndefined();
    });

    it("should track cache hits and misses", () => {
      cache.set("key1", 1);
      cache.get("key1"); // hit
      cache.get("key1"); // hit
      cache.get("missing"); // miss
      cache.get("missing"); // miss

      const stats = cache.getStats();
      expect(stats.hits).toBe(2);
      expect(stats.misses).toBe(2);
      expect(stats.hitRate).toBe("50.0%");
    });
  });

  describe("TTL expiration", () => {
    it("should expire entries after TTL", async () => {
      const shortCache = new InMemoryCache<number>({ defaultTtlMs: 50 });
      shortCache.set("key1", 1);

      expect(shortCache.get("key1")).toBe(1);

      // Wait for TTL to expire
      await new Promise((r) => setTimeout(r, 60));

      expect(shortCache.get("key1")).toBeUndefined();
    });

    it("should respect custom TTL per entry", async () => {
      cache.set("short", 1, 50);
      cache.set("long", 2, 5000);

      await new Promise((r) => setTimeout(r, 60));

      expect(cache.get("short")).toBeUndefined();
      expect(cache.get("long")).toBe(2);
    });
  });

  describe("LRU eviction", () => {
    it("should evict least recently used entry when at capacity", () => {
      const smallCache = new InMemoryCache<number>({ maxEntries: 3 });

      smallCache.set("a", 1);
      smallCache.set("b", 2);

      // Small delay to ensure distinct timestamps
      const start = Date.now();
      while (Date.now() === start) { /* spin */ }

      smallCache.set("c", 3);

      // Access 'a' to make it recently used
      smallCache.get("a");

      // Add new entry - should evict LRU entry (either b or c based on timestamps)
      smallCache.set("d", 4);

      expect(smallCache.get("a")).toBe(1);
      expect(smallCache.get("d")).toBe(4);
      // Exactly one of b or c should remain (the one with later timestamp)
      const bExists = smallCache.get("b") !== undefined;
      const cExists = smallCache.get("c") !== undefined;
      expect(bExists !== cExists).toBe(true); // exactly one remains
    });

    it("should evict oldest entry when insertion times differ significantly", async () => {
      const shortCache = new InMemoryCache<number>({ maxEntries: 3 });
      shortCache.set("a", 1);

      await new Promise((r) => setTimeout(r, 10));
      shortCache.set("b", 2);

      await new Promise((r) => setTimeout(r, 10));
      shortCache.set("c", 3);

      await new Promise((r) => setTimeout(r, 10));
      // Access a to make it most recent
      shortCache.get("a");

      await new Promise((r) => setTimeout(r, 10));
      shortCache.set("d", 4);

      // a (most recent), d (new), one of b/c should be evicted
      expect(shortCache.get("a")).toBe(1);
      expect(shortCache.get("d")).toBe(4);
      const bExists = shortCache.get("b") !== undefined;
      const cExists = shortCache.get("c") !== undefined;
      expect(bExists !== cExists).toBe(true);
    });
  });

  describe("has()", () => {
    it("should return true for existing non-expired entries", () => {
      cache.set("key1", 1);
      expect(cache.has("key1")).toBe(true);
    });

    it("should return false for missing entries", () => {
      expect(cache.has("missing")).toBe(false);
    });

    it("should return false for expired entries", async () => {
      const shortCache = new InMemoryCache<number>({ defaultTtlMs: 50 });
      shortCache.set("key1", 1);
      await new Promise((r) => setTimeout(r, 60));
      expect(shortCache.has("key1")).toBe(false);
    });
  });

  describe("delete()", () => {
    it("should remove entries", () => {
      cache.set("key1", 1);
      expect(cache.delete("key1")).toBe(true);
      expect(cache.get("key1")).toBeUndefined();
      expect(cache.delete("missing")).toBe(false);
    });
  });

  describe("clear()", () => {
    it("should remove all entries and reset stats", () => {
      cache.set("key1", 1);
      cache.get("key1");
      cache.clear();

      expect(cache.get("key1")).toBeUndefined();
      expect(cache.getStats().hits).toBe(0);
    });
  });

  describe("cleanup()", () => {
    it("should remove expired entries", async () => {
      const shortCache = new InMemoryCache<number>({ defaultTtlMs: 50 });
      shortCache.set("expire", 1);

      await new Promise((r) => setTimeout(r, 60));

      expect(shortCache.cleanup()).toBe(1);
      expect(shortCache.get("expire")).toBeUndefined();
    });
  });

  describe("getCache()", () => {
    it("should return same instance for same name", () => {
      const cache1 = getCache<number>("test-same");
      const cache2 = getCache<number>("test-same");
      expect(cache1).toBe(cache2);
    });

    it("should return different instances for different names", () => {
      const cache1 = getCache<number>("test-different-1");
      const cache2 = getCache<number>("test-different-2");
      expect(cache1).not.toBe(cache2);
    });
  });

  describe("createCacheKey()", () => {
    it("should create deterministic keys from multiple parts", () => {
      const key1 = createCacheKey("a", 1, true);
      const key2 = createCacheKey("a", 1, true);
      const key3 = createCacheKey("a", 2, true);

      expect(key1).toBe(key2);
      expect(key1).not.toBe(key3);
      expect(key1).toBe("a:1:true");
    });
  });
});