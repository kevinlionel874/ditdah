import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import fc from "fast-check";
import { announce, completedWord, LIVE_REGION_ID, skipTarget } from "@/lib/accessibility";

const css = readFileSync(new URL("../app/globals.css", import.meta.url), "utf8");

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

/** The declarations inside the first block that starts with `selector`. */
function block(selector: string): string {
  const start = css.indexOf(selector);
  expect(start).toBeGreaterThanOrEqual(0);
  return css.slice(css.indexOf("{", start) + 1, css.indexOf("}", start));
}

function token(body: string, name: string): string {
  const m = new RegExp(`${name}:\\s*(#[0-9a-fA-F]{6})`).exec(body);
  expect(m).not.toBeNull();
  return m![1];
}

describe("skipTarget (Requirement 10.1)", () => {
  it("goes to the composer on the Studio page", () => {
    expect(skipTarget("/").href).toBe("#composer");
  });
  it("goes to the main content on other pages", () => {
    expect(skipTarget("/how-to").href).toBe("#main-content");
  });
});

describe("completedWord (Requirement 10.2)", () => {
  it("announces the word finished by a space", () => {
    expect(completedWord("i need", "i need ")).toBe("need");
  });
  it("announces the word finished by a newline", () => {
    expect(completedWord("hello", "hello\n")).toBe("hello");
  });
  it("is silent for a single letter, a repeated space or a backspace", () => {
    expect(completedWord("hel", "hell")).toBeNull();
    expect(completedWord("hello ", "hello  ")).toBeNull();
    expect(completedWord("hello ", "hello")).toBeNull();
  });
  it("never announces a change that adds a letter (property)", () => {
    fc.assert(
      fc.property(fc.string(), fc.constantFrom("a", "b", "z", "0"), (text, letter) => {
        expect(completedWord(text, text + letter)).toBeNull();
      }),
    );
  });
});

describe("announce", () => {
  afterEach(() => vi.useRealTimers());

  it("puts the message in the live region after emptying it", () => {
    vi.useFakeTimers();
    const region = { textContent: "old" as string | null };
    const doc = { getElementById: (id: string) => (id === LIVE_REGION_ID ? region : null) };
    announce("hello", doc);
    expect(region.textContent).toBe("");
    vi.advanceTimersByTime(100);
    expect(region.textContent).toBe("hello");
  });

  it("does nothing without a live region", () => {
    expect(() => announce("hello", { getElementById: () => null })).not.toThrow();
  });
});

describe("globals.css (Requirements 10.1, 10.3, 10.4)", () => {
  it("draws a 3 px offset focus outline on focus-visible", () => {
    expect(css).toMatch(/:focus-visible[\s\S]*?outline:\s*3px solid/);
    expect(css).toMatch(/outline-offset:\s*3px/);
  });

  it("makes the large-text composer at least 32 px", () => {
    const size = /html\[data-large-text\] #composer\s*{[^}]*font-size:\s*(\d+)px/.exec(css);
    expect(size).not.toBeNull();
    expect(Number(size![1])).toBeGreaterThanOrEqual(32);
  });

  it("high contrast meets WCAG AA for text and for the focus outline", () => {
    const body = block("html[data-high-contrast]");
    const bg = token(body, "--background");
    expect(contrast(token(body, "--foreground"), bg)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(token(body, "--focus"), bg)).toBeGreaterThanOrEqual(3);
  });

  it("default light and dark palettes meet WCAG AA", () => {
    const light = block(":root");
    expect(contrast(token(light, "--foreground"), token(light, "--background"))).toBeGreaterThanOrEqual(4.5);
    const dark = css.slice(css.indexOf("prefers-color-scheme: dark"), css.indexOf("/* Large text"));
    expect(contrast(token(dark, "--foreground"), token(dark, "--background"))).toBeGreaterThanOrEqual(4.5);
    expect(contrast(token(dark, "--focus"), token(dark, "--background"))).toBeGreaterThanOrEqual(3);
    expect(contrast(token(light, "--focus"), token(light, "--background"))).toBeGreaterThanOrEqual(3);
  });

  it("uses animation, transition and smooth scrolling only under no-preference", () => {
    const marker = "@media (prefers-reduced-motion: no-preference)";
    const at = css.indexOf(marker);
    expect(at).toBeGreaterThanOrEqual(0);
    const outside = css.slice(0, at);
    expect(outside).not.toMatch(/animation|transition|scroll-behavior/);
  });
});
