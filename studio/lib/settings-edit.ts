import { PHRASE_MAX_LENGTH } from "./phrases";

export const WPM_MIN = 6;
export const WPM_MAX = 25;
export const RATE_MIN = 0.5;
export const RATE_MAX = 2;

/** Round to a whole WPM and keep it in 6..25. Non-numbers give `fallback`. */
export function clampWpm(value: number, fallback: number): number {
  if (!Number.isFinite(value)) return fallback;
  return Math.min(WPM_MAX, Math.max(WPM_MIN, Math.round(value)));
}

/** Keep a speaking rate in 0.5..2. Non-numbers give `fallback`. */
export function clampRate(value: number, fallback: number): number {
  if (!Number.isFinite(value)) return fallback;
  return Math.min(RATE_MAX, Math.max(RATE_MIN, value));
}

/** An error message for a phrase that can't be saved, or null when it is fine. */
export function phraseError(text: string): string | null {
  if (text.trim().length === 0) return "A phrase can't be empty.";
  if (text.length > PHRASE_MAX_LENGTH) return `A phrase can have at most ${PHRASE_MAX_LENGTH} characters.`;
  return null;
}

/** Copy of `phrases` with the one at `index` replaced by `text`, or the same list when `text` is invalid. */
export function withPhrase(phrases: readonly string[], index: number, text: string): string[] {
  const next = [...phrases];
  if (index < 0 || index >= next.length || phraseError(text) !== null) return next;
  next[index] = text;
  return next;
}
