import { encode } from "@ditdah/decoder";
import type { Output } from "@ditdah/decoder";

/** Apply one decoder output to the text. enter, accept and unknown are handled by the caller. */
export function applyOutput(text: string, output: Output): string {
  switch (output.kind) {
    case "char":
      return text + output.value.toLowerCase();
    case "space":
      if (text === "" || text.endsWith(" ") || text.endsWith("\n")) return text;
      return text + " ";
    case "backspace":
      return text.slice(0, -1);
    default:
      return text;
  }
}

/** The text after the last newline. */
export function currentLine(text: string): string {
  return text.slice(text.lastIndexOf("\n") + 1);
}

/** The text after the last space on the current line. */
export function currentWord(text: string): string {
  const line = currentLine(text);
  return line.slice(line.lastIndexOf(" ") + 1);
}

/**
 * Replace the current word with the suggestion and a trailing space.
 * A phrase (a suggestion containing a space) goes after the line's last
 * complete word, so an unfinished word is replaced the same way.
 */
export function acceptSuggestion(text: string, suggestion: string): string {
  const word = currentWord(text);
  return text.slice(0, text.length - word.length) + suggestion.toLowerCase() + " ";
}

/** Morse elements (dits and dahs) needed to type the rest of `word` after `prefix`. */
export function elementsSaved(prefix: string, word: string): number {
  let total = 0;
  for (const ch of word.slice(prefix.length)) {
    try {
      total += encode(ch)[0].length;
    } catch {
      // Characters without a Morse pattern cost nothing.
    }
  }
  return total;
}

/** Append a newline. */
export function newLine(text: string): string {
  return text + "\n";
}
