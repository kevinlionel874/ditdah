import { describe, expect, it } from "vitest";
import { clampRate, clampWpm, phraseError, withPhrase } from "../lib/settings-edit";
import { DEFAULT_PHRASES } from "../lib/phrases";
import { unitForWpm } from "../lib/composer-logic";

describe("settings-edit", () => {
  it("clamps and rounds WPM", () => {
    expect(clampWpm(3, 10)).toBe(6);
    expect(clampWpm(40, 10)).toBe(25);
    expect(clampWpm(12.6, 10)).toBe(13);
    expect(clampWpm(Number.NaN, 10)).toBe(10);
  });

  it("clamps speaking rate", () => {
    expect(clampRate(0.1, 1)).toBe(0.5);
    expect(clampRate(5, 1)).toBe(2);
    expect(clampRate(1.25, 1)).toBe(1.25);
    expect(clampRate(Number.NaN, 1)).toBe(1);
  });

  it("validates phrase length 1..60", () => {
    expect(phraseError("")).not.toBeNull();
    expect(phraseError("   ")).not.toBeNull();
    expect(phraseError("a")).toBeNull();
    expect(phraseError("a".repeat(60))).toBeNull();
    expect(phraseError("a".repeat(61))).not.toBeNull();
  });

  it("replaces a phrase only when valid", () => {
    const next = withPhrase(DEFAULT_PHRASES, 2, "Water please");
    expect(next[2]).toBe("Water please");
    expect(next).toHaveLength(8);
    expect(withPhrase(DEFAULT_PHRASES, 2, "")).toEqual([...DEFAULT_PHRASES]);
    expect(withPhrase(DEFAULT_PHRASES, 9, "x")).toEqual([...DEFAULT_PHRASES]);
  });

  it("maps WPM to the decoder unit (1200 / wpm)", () => {
    expect(unitForWpm(clampWpm(20, 10))).toBe(60);
  });
});
