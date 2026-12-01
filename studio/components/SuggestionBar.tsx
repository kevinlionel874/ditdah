"use client";

import { flattenSuggestions } from "@/lib/suggestion-logic";
import type { Suggestions } from "@/lib/suggest-core";

type Props = {
  suggestions: Suggestions;
  /** Morse elements saved by accepted suggestions this session. */
  saved: number;
  onChoose: (suggestion: string) => void;
};

export default function SuggestionBar({ suggestions, saved, onChoose }: Props) {
  const items = flattenSuggestions(suggestions);
  return (
    <section aria-labelledby="suggestions-label" className="flex flex-col gap-2">
      <h2 id="suggestions-label" className="text-xl font-semibold">
        Suggestions
      </h2>
      <ul className="flex flex-wrap gap-3">
        {items.map((item, i) => (
          <li key={`${i}-${item}`}>
            <button
              type="button"
              onClick={() => onChoose(item)}
              aria-label={i === 0 ? `${item} (first choice, accepted with Tab, F13 or dit dit dah dah)` : item}
              className={`rounded-lg border-2 border-current px-5 py-3 text-xl focus:outline-4 focus:outline-offset-4 focus:outline-blue-600 ${
                i === 0 ? "font-bold underline decoration-4 underline-offset-4" : ""
              }`}
            >
              {item}
            </button>
          </li>
        ))}
        {items.length === 0 && <li className="text-lg">No suggestions yet.</li>}
      </ul>
      <p className="text-lg">
        Morse elements saved this session: <strong>{saved}</strong>
      </p>
    </section>
  );
}
