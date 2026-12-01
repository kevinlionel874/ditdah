"use client";

import { isSpeechAvailable, SPEECH_UNAVAILABLE_MESSAGE } from "@/lib/speech";
import { useSyncExternalStore } from "react";

type Props = {
  phrases: readonly string[];
  onSpeak: (phrase: string) => void;
};

const noopSubscribe = () => () => {};

/** Eight numbered phrases. Activating one speaks it. */
export default function PhraseBoard({ phrases, onSpeak }: Props) {
  const speechOk = useSyncExternalStore(noopSubscribe, isSpeechAvailable, () => true);
  return (
    <section aria-labelledby="phrases-label" className="flex flex-col gap-3">
      <h2 id="phrases-label" className="text-xl font-semibold">
        Quick phrases
      </h2>
      <p className="text-base">
        Press a button to speak it. Or type a number from 1 to 8 on its own line and press Enter.
      </p>
      <ol className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {phrases.map((phrase, i) => (
          <li key={i}>
            <button
              type="button"
              onClick={() => onSpeak(phrase)}
              disabled={!speechOk}
              className="flex w-full items-center gap-3 rounded-lg border-2 border-current px-4 py-3 text-left text-xl focus:outline-4 focus:outline-offset-4 focus:outline-blue-600 disabled:opacity-50"
            >
              <span className="font-mono font-bold">{i + 1}</span>
              <span>{phrase}</span>
            </button>
          </li>
        ))}
      </ol>
      {!speechOk && <p role="alert" className="text-lg">{SPEECH_UNAVAILABLE_MESSAGE}</p>}
    </section>
  );
}
