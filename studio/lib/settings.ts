import { DEFAULT_PHRASES, PHRASE_COUNT, PHRASE_MAX_LENGTH } from "./phrases";

export const SETTINGS_KEY = "ditdah-settings";

export type InputMode = "spacebar" | "device";

export type Settings = {
  version: 1;
  inputMode: InputMode;
  wpm: number;
  adaptive: boolean;
  sidetone: boolean;
  voiceName: string | null;
  speechRate: number;
  largeText: boolean;
  highContrast: boolean;
  phrases: string[];
};

export const DEFAULT_SETTINGS: Settings = {
  version: 1,
  inputMode: "spacebar",
  wpm: 10,
  adaptive: true,
  sidetone: true,
  voiceName: null,
  speechRate: 1,
  largeText: false,
  highContrast: false,
  phrases: [...DEFAULT_PHRASES],
};

function defaults(): Settings {
  return { ...DEFAULT_SETTINGS, phrases: [...DEFAULT_PHRASES] };
}

function isNumberIn(v: unknown, min: number, max: number): v is number {
  return typeof v === "number" && Number.isFinite(v) && v >= min && v <= max;
}

export function isValidPhrases(v: unknown): v is string[] {
  return (
    Array.isArray(v) &&
    v.length === PHRASE_COUNT &&
    v.every((p) => typeof p === "string" && p.length >= 1 && p.length <= PHRASE_MAX_LENGTH)
  );
}

/** Validate each field of unknown data; invalid or missing fields take their default. */
export function validateSettings(raw: unknown): Settings {
  const out = defaults();
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) return out;
  const r = raw as Record<string, unknown>;

  if (r.inputMode === "spacebar" || r.inputMode === "device") out.inputMode = r.inputMode;
  if (isNumberIn(r.wpm, 6, 25)) out.wpm = r.wpm;
  if (typeof r.adaptive === "boolean") out.adaptive = r.adaptive;
  if (typeof r.sidetone === "boolean") out.sidetone = r.sidetone;
  if (r.voiceName === null || typeof r.voiceName === "string") out.voiceName = r.voiceName;
  if (isNumberIn(r.speechRate, 0.5, 2)) out.speechRate = r.speechRate;
  if (typeof r.largeText === "boolean") out.largeText = r.largeText;
  if (typeof r.highContrast === "boolean") out.highContrast = r.highContrast;
  if (isValidPhrases(r.phrases)) out.phrases = [...r.phrases];
  return out;
}

/** Load settings from localStorage; any failure gives the defaults. */
export function loadSettings(): Settings {
  try {
    const text = globalThis.localStorage.getItem(SETTINGS_KEY);
    if (text === null) return defaults();
    return validateSettings(JSON.parse(text));
  } catch {
    return defaults();
  }
}

/** Save settings to localStorage; failures (private mode, quota) are ignored. */
export function saveSettings(settings: Settings): void {
  try {
    globalThis.localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Settings just won't persist.
  }
}
