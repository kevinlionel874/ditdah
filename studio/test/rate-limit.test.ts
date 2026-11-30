import { describe, expect, it } from "vitest";
import { createRateLimiter } from "@/lib/rate-limit";

describe("createRateLimiter", () => {
  it("allows up to the limit within the window, then refuses", () => {
    const rl = createRateLimiter({ limit: 3, windowMs: 1000 });
    expect([0, 10, 20, 30].map((t) => rl.allow("a", t))).toEqual([true, true, true, false]);
  });

  it("counts each key separately", () => {
    const rl = createRateLimiter({ limit: 1, windowMs: 1000 });
    expect(rl.allow("a", 0)).toBe(true);
    expect(rl.allow("b", 0)).toBe(true);
    expect(rl.allow("a", 1)).toBe(false);
  });

  it("slides: a call stops counting once the window has passed", () => {
    const rl = createRateLimiter({ limit: 2, windowMs: 1000 });
    expect(rl.allow("a", 0)).toBe(true);
    expect(rl.allow("a", 500)).toBe(true);
    expect(rl.allow("a", 999)).toBe(false);
    expect(rl.allow("a", 1000)).toBe(true); // the call at 0 has expired
    expect(rl.allow("a", 1001)).toBe(false); // 500 and 1000 still count
  });

  it("does not count refused calls, so hammering does not extend the wait", () => {
    const rl = createRateLimiter({ limit: 1, windowMs: 1000 });
    expect(rl.allow("a", 0)).toBe(true);
    for (let t = 1; t < 1000; t += 100) expect(rl.allow("a", t)).toBe(false);
    expect(rl.allow("a", 1000)).toBe(true);
  });

  it("drops idle keys first when there are too many", () => {
    const rl = createRateLimiter({ limit: 5, windowMs: 1000, maxKeys: 2 });
    rl.allow("old", 0);
    rl.allow("b", 1500);
    rl.allow("c", 1600); // "old" is idle by now, so it is the one dropped
    expect(rl.size()).toBe(2);
    expect(rl.allow("b", 1700)).toBe(true);
  });

  it("drops the least recently used key when every key is active", () => {
    const rl = createRateLimiter({ limit: 1, windowMs: 1000, maxKeys: 2 });
    rl.allow("a", 0);
    rl.allow("b", 1);
    rl.allow("c", 2); // "a" is dropped, so it starts fresh
    expect(rl.size()).toBe(2);
    expect(rl.allow("a", 3)).toBe(true);
    expect(rl.allow("c", 4)).toBe(false);
  });

  it("never keeps more than maxKeys keys", () => {
    const rl = createRateLimiter({ limit: 1, windowMs: 60_000, maxKeys: 100 });
    for (let i = 0; i < 10_000; i++) rl.allow(`ip-${i}`, i);
    expect(rl.size()).toBeLessThanOrEqual(100);
  });
});
