import { describe, expect, it } from "vitest";
import fc from "fast-check";
import {
  LruCache,
  acceptWithSavings,
  firstSuggestion,
  flattenSuggestions,
  isAiResult,
  isSuggestions,
  lastChars,
} from "@/lib/suggestion-logic";

describe("isAiResult", () => {
  it("is true only for answers the AI gave, so built-in answers are not remembered", () => {
    expect(isAiResult({ words: [], phrases: [], source: "ai" })).toBe(true);
    expect(isAiResult({ words: [], phrases: [], source: "fallback", reason: "timeout" })).toBe(false);
    expect(isAiResult({ words: [], phrases: [] })).toBe(false);
    expect(isAiResult(null)).toBe(false);
    expect(isAiResult("ai")).toBe(false);
  });
});

describe("suggestion-logic", () => {
  it("lastChars keeps at most the last 300 characters", () => {
    fc.assert(
      fc.property(fc.string({ maxLength: 800 }), (text) => {
        const out = lastChars(text);
        expect(out.length).toBeLessThanOrEqual(300);
        expect(text.endsWith(out)).toBe(true);
      }),
    );
    expect(lastChars("abc")).toBe("abc");
  });

  it("orders words before phrases and picks the first", () => {
    const s = { words: ["want"], phrases: ["water please"] };
    expect(flattenSuggestions(s)).toEqual(["want", "water please"]);
    expect(firstSuggestion(s)).toBe("want");
    expect(firstSuggestion({ words: [], phrases: ["yes please"] })).toBe("yes please");
    expect(firstSuggestion({ words: [], phrases: [] })).toBeNull();
  });

  it("acceptWithSavings replaces the word and counts saved elements", () => {
    expect(acceptWithSavings("hel", "hello")).toEqual({ text: "hello ", saved: 7 });
    expect(acceptWithSavings("i need w", "water")).toEqual({ text: "i need water ", saved: 7 });
  });

  it("LruCache evicts the least recently used entry", () => {
    const c = new LruCache<number>(2);
    c.set("a", 1);
    c.set("b", 2);
    c.get("a");
    c.set("c", 3);
    expect(c.get("b")).toBeUndefined();
    expect(c.get("a")).toBe(1);
    expect(c.get("c")).toBe(3);
  });

  it("isSuggestions validates the server shape", () => {
    expect(isSuggestions({ words: ["a"], phrases: [] })).toBe(true);
    expect(isSuggestions({ words: [1], phrases: [] })).toBe(false);
    expect(isSuggestions(null)).toBe(false);
    expect(isSuggestions({ words: [] })).toBe(false);
  });
});
