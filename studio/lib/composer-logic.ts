import type { Output } from "@ditdah/decoder";
import { applyOutput, newLine } from "./text-edit";

export const UNKNOWN_HINT = "Not a letter, try again";

export type ComposerState = { text: string; status: string };

/**
 * Apply one decoder output to the composer state.
 * Speech (task 5) and suggestions (task 9) are not wired yet: enter only
 * starts a new line and accept does nothing.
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
