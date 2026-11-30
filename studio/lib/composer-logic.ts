import type { Output } from "@ditdah/decoder";
import { DEFAULT_PHRASES, phraseCommand } from "./phrases";
import { applyOutput, currentLine, newLine } from "./text-edit";

export const UNKNOWN_HINT = "Not a letter, try again";

export type ComposerState = { text: string; status: string };

export type EnterResult = { text: string; speak: string | null };

/**
 * What Enter does. A line holding only a digit 1-8 speaks that phrase and
 * clears the line. Any other line is spoken and a new line starts.
 */
export function handleEnter(text: string, phrases: readonly string[] = DEFAULT_PHRASES): EnterResult {
  const line = currentLine(text);
  const index = phraseCommand(line);
  if (index !== null) {
    const phrase = phrases[index];
    return { text: text.slice(0, text.length - line.length), speak: phrase ?? null };
  }
  return { text: newLine(text), speak: line.trim() === "" ? null : line };
}

/**
 * Apply one decoder output to the composer state. Enter is handled by the
 * caller with `handleEnter` (it needs the phrases and speaks); here it only
 * starts a new line. Suggestions (task 9) are not wired yet: accept does nothing.
 */
export function reduceComposer(state: ComposerState, output: Output): ComposerState {
  switch (output.kind) {
    case "unknown":
      return { text: state.text, status: UNKNOWN_HINT };
    case "enter":
      return { text: newLine(state.text), status: "" };
    case "accept":
      return state;
    default:
      return { text: applyOutput(state.text, output), status: "" };
  }
}

/** Unit length in ms for a words-per-minute setting. */
export function unitForWpm(wpm: number): number {
  return 1200 / wpm;
}
