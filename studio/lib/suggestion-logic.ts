import type { Suggestions } from "./suggest-core";
import { acceptSuggestion, currentWord, elementsSaved } from "./text-edit";

export const DEBOUNCE_MS = 300;
export const CONTEXT_CHARS = 300;
export const CACHE_SIZE = 20;

/** The part of the text sent to the server. */
export function lastChars(text: string, count = CONTEXT_CHARS): string {
  return text.length > count ? text.slice(text.length - count) : text;
}

/** All suggestions in display order: words first, then phrases. */
export function flattenSuggestions(s: Suggestions): string[] {
  return [...s.words, ...s.phrases];
}

/** The suggestion that Tab, F13 and `..--` accept, or null when there is none. */
export function firstSuggestion(s: Suggestions): string | null {
  return flattenSuggestions(s)[0] ?? null;
}

/** Text after accepting `suggestion`, and the Morse elements that saved. */
export function acceptWithSavings(text: string, suggestion: string): { text: string; saved: number } {
  return {
    text: acceptSuggestion(text, suggestion),
    saved: elementsSaved(currentWord(text), suggestion),
  };
}

/** A small map that keeps only the most recently used entries. */
export class LruCache<V> {
  private readonly map = new Map<string, V>();
  constructor(private readonly size = CACHE_SIZE) {}

  get(key: string): V | undefined {
    const value = this.map.get(key);
    if (value === undefined) return undefined;
    this.map.delete(key);
    this.map.set(key, value);
    return value;
  }

  set(key: string, value: V): void {
    this.map.delete(key);
    this.map.set(key, value);
    if (this.map.size > this.size) {
      const oldest = this.map.keys().next().value;
      if (oldest !== undefined) this.map.delete(oldest);
    }
  }
}

/** True when `value` has the shape the server returns. */
export function isSuggestions(value: unknown): value is Suggestions {
  if (typeof value !== "object" || value === null) return false;
  const { words, phrases } = value as Record<string, unknown>;
  const strings = (v: unknown) => Array.isArray(v) && v.every((x) => typeof x === "string");
  return strings(words) && strings(phrases);
}

/**
 * True when a server answer came from the AI. Only these are remembered: an answer
 * from the built-in list (after a timeout, say) would otherwise stop that text from
 * ever asking the AI again.
 */
export function isAiResult(value: unknown): boolean {
  return typeof value === "object" && value !== null && (value as { source?: unknown }).source === "ai";
}
