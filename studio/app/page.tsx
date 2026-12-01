"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import Composer from "@/components/Composer";
import PhraseBoard from "@/components/PhraseBoard";
import SettingsPanel from "@/components/SettingsPanel";
import { DEFAULT_SETTINGS, loadSettings, saveSettings } from "@/lib/settings";
import type { Settings } from "@/lib/settings";
import { speak } from "@/lib/speech";

export default function Home() {
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [loaded, setLoaded] = useState(false);

  // Settings live in localStorage, so they can only be read after hydration.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSettings(loadSettings());
    setLoaded(true);
  }, []);

  // Save only after the stored settings were read, so defaults never overwrite them.
  useEffect(() => {
    if (loaded) saveSettings(settings);
  }, [loaded, settings]);

  // Large text and high contrast are CSS hooks on <html> (see globals.css).
  useEffect(() => {
    const root = document.documentElement;
    root.toggleAttribute("data-large-text", settings.largeText);
    root.toggleAttribute("data-high-contrast", settings.highContrast);
  }, [settings.largeText, settings.highContrast]);

  const update = useCallback((patch: Partial<Settings>) => {
    setSettings((s) => ({ ...s, ...patch }));
  }, []);

  const speakPhrase = useCallback(
    (phrase: string) => speak(phrase, { voiceName: settings.voiceName, rate: settings.speechRate }),
    [settings.voiceName, settings.speechRate],
  );

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-8 p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-4">
        <h1 className="text-3xl font-bold">DitDah Studio</h1>
        {/* First thing a new user can reach, by mouse or by Tab. */}
        <Link
          href="/how-to"
          className="text-lg underline focus:outline-4 focus:outline-offset-4 focus:outline-blue-600"
        >
          How to use DitDah
        </Link>
      </div>
      <Composer settings={settings} />
      <PhraseBoard phrases={settings.phrases} onSpeak={speakPhrase} />
      <SettingsPanel settings={settings} onChange={update} />
      <p className="text-sm">
        DitDah is a student prototype, not a medical device.
      </p>
    </main>
  );
}
