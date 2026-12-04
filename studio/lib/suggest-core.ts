import { FALLBACK_WORDS } from "./fallback-words";
import { currentLine, currentWord } from "./text-edit";

export type Suggestions = { words: string[]; phrases: string[] };
export type ChatMessage = { role: "system" | "user"; content: string };

export const MAX_WORDS = 3;
export const MAX_PHRASES = 2;
export const MAX_SUGGESTION_LENGTH = 40;
/**
 * AI calls the server allows per IP address per minute. Typing nonstop at 10 WPM
 * asks about once per letter, roughly 50 times a minute.
 */
export const AI_CALLS_PER_MINUTE = 60;

const WORD_PATTERN = /^[a-z0-9']{1,40}$/;

/** How long the server waits for the AI while a word is half typed: a Morse letter takes over a second to key. */
export const AI_TIMEOUT_MS = 2500;
/** How long it waits when the text ends between words: the person is pausing then, so a slower answer still helps. */
export const NEXT_WORD_TIMEOUT_MS = 5000;

const INTRO = "You help a person who types very slowly using Morse code (an AAC user). ";
const PHRASES_AND_RULES =
  '"phrases": [2 short phrases, under 6 words, that could come next]}. Lowercase. No explanations.';
const COMPLETE_WORD_PROMPT =
  INTRO +
  'Given their text, return JSON only: {"words": [3 likely whole words that start with the last, unfinished word], ' +
  PHRASES_AND_RULES;
// Without its own prompt, text ending in a space got the last word repeated ("i need " -> need, needed, needs).
const NEXT_WORD_PROMPT =
  INTRO + 'Their text ends with a finished word. Return JSON only: {"words": [3 likely next words], ' + PHRASES_AND_RULES;

/** True when the text ends between words (empty, or ending in a space or new line), so the next word is wanted. */
export function wantsNextWord(text: string): boolean {
  return currentWord(text) === "";
}

/** How long to wait for the AI for this text. */
export function aiTimeoutFor(text: string): number {
  return wantsNextWord(text) ? NEXT_WORD_TIMEOUT_MS : AI_TIMEOUT_MS;
}

/** The chat messages for the AI call: complete the half-typed word, or predict the next one. */
export function buildMessages(text: string): ChatMessage[] {
  return [
    { role: "system", content: wantsNextWord(text) ? NEXT_WORD_PROMPT : COMPLETE_WORD_PROMPT },
    { role: "user", content: text },
  ];
}

function asObject(json: string): Record<string, unknown> | null {
  try {
    const value: unknown = JSON.parse(json);
    return typeof value === "object" && value !== null && !Array.isArray(value)
      ? (value as Record<string, unknown>)
      : null;
  } catch {
    return null;
  }
}

/** The end of the {...} object that starts at `start`, skipping braces inside strings, or -1 if it never closes. */
function objectEnd(text: string, start: number): number {
  let depth = 0;
  let inString = false;
  let escaped = false;
  for (let i = start; i < text.length; i++) {
    const ch = text[i];
    if (inString) {
      if (escaped) escaped = false;
      else if (ch === "\\") escaped = true;
      else if (ch === '"') inString = false;
    } else if (ch === '"') inString = true;
    else if (ch === "{") depth++;
    else if (ch === "}" && --depth === 0) return i;
  }
  return -1;
}

/**
 * The first JSON object in a model's reply. Takes the first complete {...} that parses,
 * so text or a second object after it doesn't matter. If the model kept writing extra
 * keys until max_tokens cut it off, keeps everything up to the last complete array.
 */
export function firstJsonObject(text: string): Record<string, unknown> | null {
  let start = text.indexOf("{");
  for (let tries = 0; start !== -1 && tries < 5; tries++) {
    const end = objectEnd(text, start);
    if (end === -1) break;
    const object = asObject(text.slice(start, end + 1));
    if (object) return object;
    start = text.indexOf("{", start + 1);
  }
  if (start === -1) return null;
  // Cut off: close the object after the last "]" that leaves valid JSON.
  for (let end = text.lastIndexOf("]"), tries = 0; end > start && tries < 10; tries++) {
    const object = asObject(`${text.slice(start, end + 1)}}`);
    if (object) return object;
    end = text.lastIndexOf("]", end - 1);
  }
  return null;
}

function cleanPhrase(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const phrase = value.replace(/[\r\n\t]+/g, " ").replace(/ {2,}/g, " ").trim();
  if (phrase.length < 1 || phrase.length > MAX_SUGGESTION_LENGTH) return null;
  return phrase;
}

/**
 * Remove a reasoning model's thinking, which may contain braces of its own:
 * whole <think>...</think> blocks, everything before a closing tag whose
 * opening tag was in the prompt, and an unclosed <think> cut off by max_tokens.
 */
export function stripReasoning(raw: string): string {
  let text = raw.replace(/<think>[\s\S]*?<\/think>/gi, "");
  const close = text.toLowerCase().lastIndexOf("</think>");
  if (close !== -1) text = text.slice(close + "</think>".length);
  return text.replace(/<think>[\s\S]*$/i, "");
}

/**
 * Pull the first JSON object out of the model's reply and keep only valid items.
 * `prefix` is the unfinished word the completions must start with; the word
 * itself is not a completion, so it is dropped.
 * Returns empty lists when nothing usable is found.
 */
export function cleanResponse(raw: string, prefix: string): Suggestions {
  const empty: Suggestions = { words: [], phrases: [] };
  const parsed = firstJsonObject(stripReasoning(raw));
  if (parsed === null) return empty;
  const { words: rawWords, phrases: rawPhrases } = parsed;
  const lowerPrefix = prefix.toLowerCase();

  const words: string[] = [];
  if (Array.isArray(rawWords)) {
    for (const item of rawWords) {
      if (typeof item !== "string") continue;
      const word = item.trim().toLowerCase();
      if (!WORD_PATTERN.test(word) || !word.startsWith(lowerPrefix) || word === lowerPrefix) continue;
      if (words.includes(word)) continue;
      words.push(word);
      if (words.length === MAX_WORDS) break;
    }
  }

  const phrases: string[] = [];
  if (Array.isArray(rawPhrases)) {
    for (const item of rawPhrases) {
      const phrase = cleanPhrase(item);
      if (phrase === null || phrases.includes(phrase)) continue;
      phrases.push(phrase);
      if (phrases.length === MAX_PHRASES) break;
    }
  }

  return { words, phrases };
}

/**
 * The built-in word list entries that start with `prefix`, up to `limit`,
 * skipping `exclude` and the prefix itself (already typed, so not a completion).
 */
export function fallbackWords(prefix: string, limit = MAX_WORDS, exclude: readonly string[] = []): string[] {
  const lowerPrefix = prefix.toLowerCase();
  const result: string[] = [];
  for (const word of FALLBACK_WORDS) {
    if (result.length === limit) break;
    if (word.startsWith(lowerPrefix) && word !== lowerPrefix && !exclude.includes(word)) result.push(word);
  }
  return result;
}

function fallbackPhrases(text: string): string[] {
  const line = currentLine(text).toLowerCase();
  if (/(^|\s)i need\s*$/.test(line)) return ["help please", "water please"];
  if (/(^|\s)thank\s*$/.test(line)) return ["thank you"];
  return ["yes please", "no thank you"];
}

/** Suggestions from the built-in lists, with no network. */
export function fallbackSuggest(text: string): Suggestions {
  return {
    words: fallbackWords(currentWord(text)),
    phrases: fallbackPhrases(text),
  };
}
