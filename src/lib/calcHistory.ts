/**
 * Calculation history store.
 * In-memory Map for single-instance deployments.
 * Replace with Redis/DB-backed implementation for multi-instance production.
 * Includes memory monitoring to detect potential leaks.
 * Includes LRU eviction when store exceeds MAX_USERS to prevent memory exhaustion.
 */

export interface CalculationRecord {
  id: string;
  calculatorSlug: string;
  inputs: Record<string, string | number>;
  results: Record<string, string | number>;
  createdAt: number;
}

const CALC_HISTORY_TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 days
const MAX_USERS = 10_000; // LRU eviction threshold — prevents memory exhaustion from unique user keys

const store = new Map<string, CalculationRecord[]>();

// Memory monitoring
const MB = 1024 * 1024;
function getMemoryMB(): number {
  if (typeof process !== 'undefined' && process.memoryUsage) {
    return Math.round(process.memoryUsage().heapUsed / MB);
  }
  return 0;
}

// Log memory stats periodically (every 10 cleanup cycles ≈ ~10 hours)
let cleanupCount = 0;

function logStoreStats() {
  cleanupCount++;
  if (cleanupCount % 10 === 0) {
    let totalRecords = 0;
    for (const records of store.values()) {
      totalRecords += records.length;
    }
    console.debug(`[CalcHistory] Memory: ${getMemoryMB()}MB, Users: ${store.size}, Records: ${totalRecords}`);
  }
}

// Cleanup expired entries periodically
const CLEANUP_INTERVAL_MS = 60 * 60 * 1000; // 1 hour
const cleanupTimer = setInterval(() => {
  const cutoff = Date.now() - CALC_HISTORY_TTL_MS;
  for (const [key, records] of store.entries()) {
    const filtered = records.filter(r => r.createdAt > cutoff);
    if (filtered.length === 0) {
      store.delete(key);
    } else if (filtered.length !== records.length) {
      store.set(key, filtered);
    }
  }
  logStoreStats();
}, CLEANUP_INTERVAL_MS);
cleanupTimer.unref();

export function generateId(): string {
  return `calc_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

export function saveCalculation(
  userKey: string,
  record: Omit<CalculationRecord, 'id' | 'createdAt'>
): CalculationRecord {
  // Evict oldest user if at capacity — prevents memory exhaustion from unique user keys
  if (!store.has(userKey) && store.size >= MAX_USERS) {
    let oldestKey: string | null = null;
    let oldestTime = Infinity;
    for (const [key, records] of store.entries()) {
      const lastRecord = records[records.length - 1];
      if (lastRecord && lastRecord.createdAt < oldestTime) {
        oldestTime = lastRecord.createdAt;
        oldestKey = key;
      }
    }
    if (oldestKey) store.delete(oldestKey);
  }

  const existing = store.get(userKey) ?? [];
  const newRecord: CalculationRecord = {
    ...record,
    id: generateId(),
    createdAt: Date.now(),
  };
  // Keep last 50 calculations per user
  const updated = [newRecord, ...existing].slice(0, 50);
  store.set(userKey, updated);
  return newRecord;
}

export function getCalculations(userKey: string, limit = 20): CalculationRecord[] {
  const records = store.get(userKey) ?? [];
  return records.slice(0, limit);
}

export function getCalculationById(
  userKey: string,
  id: string
): CalculationRecord | null {
  const records = store.get(userKey) ?? [];
  return records.find(r => r.id === id) ?? null;
}

export function deleteCalculation(
  userKey: string,
  id: string
): boolean {
  const records = store.get(userKey) ?? [];
  const idx = records.findIndex(r => r.id === id);
  if (idx === -1) return false;
  records.splice(idx, 1);
  store.set(userKey, records);
  return true;
}