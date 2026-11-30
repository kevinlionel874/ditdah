export const PHRASE_COUNT = 8;
export const PHRASE_MAX_LENGTH = 60;

export const DEFAULT_PHRASES: readonly string[] = [
  "Yes",
  "No",
  "I need help",
  "Thank you",
  "Please wait",
  "I'm in pain",
  "Please call someone",
  "I'm okay",
];

/** The 0-based phrase index when the trimmed line is exactly one digit 1-8, else null. */
export function phraseCommand(line: string): number | null {
  const t = line.trim();
  if (!/^[1-8]$/.test(t)) return null;
  return Number(t) - 1;
}
