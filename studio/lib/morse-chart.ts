import { MORSE } from "@ditdah/decoder";

export type ChartRow = { char: string; pattern: string };

/** Letters A–Z and digits 0–9 from the decoder's table, in that order. */
export function chartRows(table: Readonly<Record<string, string>> = MORSE): {
  letters: ChartRow[];
  digits: ChartRow[];
} {
  const rows = Object.entries(table).map(([char, pattern]) => ({ char, pattern }));
  const letters = rows.filter((r) => /^[A-Z]$/.test(r.char));
  const digits = rows
    .filter((r) => /^[0-9]$/.test(r.char))
    .sort((a, b) => a.char.localeCompare(b.char));
  return { letters, digits };
}
