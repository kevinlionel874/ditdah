export type RateLimiter = {
  /** True if `key` may make another call now; the call is then counted. Refused calls are not counted. */
  allow(key: string, now?: number): boolean;
  /** How many keys are being tracked. */
  size(): number;
};

export type RateLimitOptions = {
  /** Calls allowed per key within one window. */
  limit: number;
  /** Window length in milliseconds. The window slides: a call stops counting `windowMs` after it was made. */
  windowMs: number;
  /** Most keys kept in memory. Past this, idle keys are dropped first, then the least recently used. */
  maxKeys?: number;
};

/**
 * A sliding-window rate limiter kept in memory. Each server instance has its
 * own, so on a host that runs several instances it is a soft limit.
 * Memory stays bounded: at most `maxKeys` keys, each with at most `limit` timestamps.
 */
export function createRateLimiter({ limit, windowMs, maxKeys = 5000 }: RateLimitOptions): RateLimiter {
  // Map keeps insertion order, and a key is re-inserted on each allowed call, so keys are
  // ordered by their last allowed call: idle keys (no call inside the window) come first.
  const calls = new Map<string, number[]>();

  function prune(now: number): void {
    for (const [key, times] of calls) {
      const idle = times[times.length - 1] <= now - windowMs;
      if (!idle && calls.size <= maxKeys) break;
      calls.delete(key);
    }
  }

  return {
    allow(key, now = Date.now()) {
      const recent = (calls.get(key) ?? []).filter((t) => t > now - windowMs);
      if (recent.length >= limit) {
        calls.set(key, recent);
        return false;
      }
      recent.push(now);
      calls.delete(key);
      calls.set(key, recent);
      if (calls.size > maxKeys) prune(now);
      return true;
    },
    size: () => calls.size,
  };
}
