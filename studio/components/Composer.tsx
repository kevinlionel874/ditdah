"use client";

import { useCallback, useEffect, useState } from "react";
import type { Output } from "@ditdah/decoder";
import { reduceComposer } from "@/lib/composer-logic";
import type { ComposerState } from "@/lib/composer-logic";
import { DEFAULT_SETTINGS, loadSettings } from "@/lib/settings";
import type { Settings } from "@/lib/settings";
import { useMorseKey } from "@/lib/use-morse-key";

export default function Composer() {
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [{ text, status }, setState] = useState<ComposerState>({ text: "", status: "" });

  // Settings live in localStorage, so they can only be read after hydration.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSettings(loadSettings());
  }, []);

  const onOutputs = useCallback((outputs: Output[]) => {
    setState((prev) => outputs.reduce(reduceComposer, prev));
  }, []);

  const spacebarMode = settings.inputMode === "spacebar";
  const { pattern, onKeyDown, onKeyUp, onBlur } = useMorseKey({
    enabled: spacebarMode,
    wpm: settings.wpm,
    adaptive: settings.adaptive,
    sidetone: settings.sidetone,
    onOutputs,
  });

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
      <p role="status" className="min-h-6 text-lg">
        {status ||
          (spacebarMode
            ? "Click the box, then hold the spacebar. Short press is a dit, long press is a dah."
            : "Device mode.")}
      </p>
    </section>
  );
}
