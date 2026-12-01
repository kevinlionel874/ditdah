"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { KeyboardEvent } from "react";
import type { Output } from "@ditdah/decoder";
import { handleEnter, reduceComposer } from "@/lib/composer-logic";
import type { ComposerState } from "@/lib/composer-logic";
import { isSpeechAvailable, speak, SPEECH_UNAVAILABLE_MESSAGE } from "@/lib/speech";
import { currentLine, currentWord } from "@/lib/text-edit";
import { DEFAULT_SETTINGS, loadSettings } from "@/lib/settings";
import type { Settings } from "@/lib/settings";
import { useMorseKey } from "@/lib/use-morse-key";
import { useSuggestions } from "@/lib/use-suggestions";
import { acceptWithSavings, firstSuggestion } from "@/lib/suggestion-logic";
import SuggestionBar from "@/components/SuggestionBar";

export default function Composer() {
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [state, setState] = useState<ComposerState>({ text: "", status: "" });
  const { text, status } = state;
  const [speechOk, setSpeechOk] = useState(true);
  const [saved, setSaved] = useState(0);
  const suggestions = useSuggestions(text);
  const suggestionsRef = useRef(suggestions);

  // Settings live in localStorage, so they can only be read after hydration.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSettings(loadSettings());
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSpeechOk(isSpeechAvailable());
  }, []);

  const settingsRef = useRef(settings);
  const stateRef = useRef<ComposerState>(state);
  useEffect(() => {
    settingsRef.current = settings;
    suggestionsRef.current = suggestions;
  });

  // Replace the unfinished word with `suggestion` and add what it saved.
  const accept = useCallback((suggestion: string | null) => {
    if (suggestion === null) return;
    const result = acceptWithSavings(stateRef.current.text, suggestion);
    const next = { text: result.text, status: "" };
    stateRef.current = next;
    setState(next);
    setSaved((n) => n + result.saved);
    document.getElementById("composer")?.focus();
  }, []);

  const speakText = useCallback((text: string | null) => {
    if (text === null) return;
    const s = settingsRef.current;
    speak(text, { voiceName: s.voiceName, rate: s.speechRate });
  }, []);

  const onOutputs = useCallback(
    (outputs: Output[]) => {
      let next = stateRef.current;
      for (const output of outputs) {
        if (output.kind === "accept") {
          stateRef.current = next;
          accept(firstSuggestion(suggestionsRef.current));
          next = stateRef.current;
        } else if (output.kind === "enter") {
          const result = handleEnter(next.text, settingsRef.current.phrases);
          next = { text: result.text, status: "" };
          speakText(result.speak);
        } else {
          next = reduceComposer(next, output);
        }
      }
      stateRef.current = next;
      setState(next);
    },
    [speakText, accept],
  );

  const onSpeakClick = () => {
    speakText(currentLine(stateRef.current.text));
    document.getElementById("composer")?.focus();
  };

  const spacebarMode = settings.inputMode === "spacebar";
  const { pattern, onKeyDown: onMorseKeyDown, onKeyUp, onBlur } = useMorseKey({
    enabled: spacebarMode,
    wpm: settings.wpm,
    adaptive: settings.adaptive,
    sidetone: settings.sidetone,
    onOutputs,
  });

  const onKeyDown = (e: KeyboardEvent) => {
    const first = firstSuggestion(suggestions);
    // Tab finishes a half-typed word. With no unfinished word it moves focus as usual,
    // so a keyboard user can always reach Speak and the suggestion buttons.
    const tabAccepts =
      e.key === "Tab" && spacebarMode && !e.shiftKey && first !== null && currentWord(stateRef.current.text) !== "";
    if (e.key === "F13" || tabAccepts) {
      e.preventDefault();
      if (!e.repeat) accept(first);
      return;
    }
    if (e.key === "Enter") {
      e.preventDefault();
      if (!e.repeat) onOutputs([{ kind: "enter" }]);
      return;
    }
    onMorseKeyDown(e);
  };

  return (
    <section aria-labelledby="composer-label" className="flex flex-col gap-4">
      <h2 id="composer-label" className="text-xl font-semibold">
        Your text
      </h2>
      <div
        id="composer"
        role="textbox"
        aria-multiline="true"
        aria-readonly="true"
        aria-labelledby="composer-label"
        tabIndex={0}
        onKeyDown={onKeyDown}
        onKeyUp={onKeyUp}
        onBlur={onBlur}
        className="min-h-48 whitespace-pre-wrap break-words rounded-lg border-2 border-current p-4 text-2xl focus:outline-4 focus:outline-offset-4 focus:outline-blue-600"
      >
        {text}
        <span aria-hidden="true" className="inline-block w-0.5 h-[1em] align-middle bg-current" />
      </div>
      <p className="min-h-10 font-mono text-3xl tracking-widest">
        <span className="sr-only">Letter in progress: </span>
        {pattern}
      </p>
      <div className="flex flex-wrap items-center gap-4">
        <button
          type="button"
          onClick={onSpeakClick}
          disabled={!speechOk}
          className="rounded-lg border-2 border-current px-6 py-3 text-xl font-semibold focus:outline-4 focus:outline-offset-4 focus:outline-blue-600 disabled:opacity-50"
        >
          Speak
        </button>
        {!speechOk && <p role="alert" className="text-lg">{SPEECH_UNAVAILABLE_MESSAGE}</p>}
      </div>
      <SuggestionBar suggestions={suggestions} saved={saved} onChoose={accept} />
      <p role="status" className="min-h-6 text-lg">
        {status ||
          (spacebarMode
            ? "Click the box, then hold the spacebar. Short press is a dit, long press is a dah."
            : "Device mode.")}
      </p>
    </section>
  );
}
