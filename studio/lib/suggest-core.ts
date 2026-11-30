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

const SYSTEM_PROMPT =
  "You help a person who types very slowly using Morse code (an AAC user). " +
  'Given their text, return JSON only: {"words": [3 likely whole words that start with the last, unfinished word], ' +
  '"phrases": [2 short phrases, under 6 words, that could come next]}. Lowercase. No explanations.';

/** The chat messages for the AI call. */
export function buildMessages(text: string): ChatMessage[] {
  return [
    { role: "system", content: SYSTEM_PROMPT },
    { role: "user", content: text },
  ];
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
 * Pull the first {...} block out of the model's reply and keep only valid items.
 * `prefix` is the unfinished word the completions must start with; the word
 * itself is not a completion, so it is dropped.
 * Returns empty lists when nothing usable is found.
 */
export function cleanResponse(raw: string, prefix: string): Suggestions {
  const empty: Suggestions = { words: [], phrases: [] };
  const answer = stripReasoning(raw);
  const start = answer.indexOf("{");
  const end = answer.lastIndexOf("}");
  if (start === -1 || end <= start) return empty;

  let parsed: unknown;
  try {
    parsed = JSON.parse(answer.slice(start, end + 1));
  } catch {
    return empty;
  }
  if (typeof parsed !== "object" || parsed === null) return empty;
  const { words: rawWords, phrases: rawPhrases } = parsed as Record<string, unknown>;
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
