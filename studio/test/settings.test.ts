import { afterEach, describe, expect, it, vi } from "vitest";
import { DEFAULT_PHRASES } from "@/lib/phrases";
import { DEFAULT_SETTINGS, loadSettings, saveSettings, SETTINGS_KEY } from "@/lib/settings";

function fakeStorage(initial?: string) {
  const data = new Map<string, string>();
  if (initial !== undefined) data.set(SETTINGS_KEY, initial);
  return {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
    data,
  };
}

afterEach(() => vi.unstubAllGlobals());

describe("defaults", () => {
  it("match the spec", () => {
    expect(DEFAULT_SETTINGS).toMatchObject({
      version: 1,
      inputMode: "spacebar",
      wpm: 10,
      adaptive: true,
      sidetone: true,
      voiceName: null,
      speechRate: 1,
      largeText: false,
      highContrast: false,
    });
    expect(DEFAULT_SETTINGS.phrases).toEqual([...DEFAULT_PHRASES]);
  });
});

describe("loadSettings", () => {
  it("returns defaults when nothing is stored", () => {
    vi.stubGlobal("localStorage", fakeStorage());
    expect(loadSettings()).toEqual(DEFAULT_SETTINGS);
  });

  it("returns defaults for invalid JSON", () => {
    vi.stubGlobal("localStorage", fakeStorage("{not json"));
    expect(loadSettings()).toEqual(DEFAULT_SETTINGS);
  });

  it("returns defaults when localStorage is unavailable", () => {
    // Node has no localStorage here, so access throws a ReferenceError or returns undefined.
    vi.stubGlobal("localStorage", undefined);
    expect(loadSettings()).toEqual(DEFAULT_SETTINGS);
    vi.stubGlobal("localStorage", {
      getItem: () => {
        throw new Error("denied");
      },
    });
    expect(loadSettings()).toEqual(DEFAULT_SETTINGS);
  });

  it("keeps valid fields and defaults out-of-range ones", () => {
    vi.stubGlobal(
      "localStorage",
      fakeStorage(JSON.stringify({ wpm: 30, speechRate: 0.1, inputMode: "device", largeText: true })),
    );
    const s = loadSettings();
    expect(s.wpm).toBe(10);
    expect(s.speechRate).toBe(1);
    expect(s.inputMode).toBe("device");
    expect(s.largeText).toBe(true);
  });

  it("accepts boundary values", () => {
    vi.stubGlobal("localStorage", fakeStorage(JSON.stringify({ wpm: 6, speechRate: 2 })));
    expect(loadSettings()).toMatchObject({ wpm: 6, speechRate: 2 });
  });

  it("rejects wrong types and unknown modes", () => {
    vi.stubGlobal(
      "localStorage",
      fakeStorage(JSON.stringify({ inputMode: "bluetooth", adaptive: "yes", wpm: "12", voiceName: 5 })),
    );
    expect(loadSettings()).toEqual(DEFAULT_SETTINGS);
  });

  it("falls back to default phrases for wrong count, empty or too-long entries", () => {
    for (const phrases of [
      ["a", "b"],
      [...DEFAULT_PHRASES, "extra"],
      ["", ...DEFAULT_PHRASES.slice(1)],
      ["x".repeat(61), ...DEFAULT_PHRASES.slice(1)],
    ]) {
      vi.stubGlobal("localStorage", fakeStorage(JSON.stringify({ phrases })));
      expect(loadSettings().phrases).toEqual([...DEFAULT_PHRASES]);
    }
  });

  it("accepts custom valid phrases", () => {
    const phrases = Array.from({ length: 8 }, (_, i) => `p${i}`);
    vi.stubGlobal("localStorage", fakeStorage(JSON.stringify({ phrases })));
    expect(loadSettings().phrases).toEqual(phrases);
  });
});

describe("saveSettings", () => {
  it("round-trips through loadSettings", () => {
    vi.stubGlobal("localStorage", fakeStorage());
    const custom = { ...DEFAULT_SETTINGS, wpm: 15, voiceName: "Zira", highContrast: true };
    saveSettings(custom);
    expect(loadSettings()).toEqual(custom);
  });

  it("ignores storage failures", () => {
    vi.stubGlobal("localStorage", {
      setItem: () => {
        throw new Error("quota");
      },
    });
    expect(() => saveSettings(DEFAULT_SETTINGS)).not.toThrow();
    vi.stubGlobal("localStorage", undefined);
    expect(() => saveSettings(DEFAULT_SETTINGS)).not.toThrow();
  });
});
