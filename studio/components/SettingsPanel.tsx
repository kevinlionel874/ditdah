"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import type { InputMode, Settings } from "@/lib/settings";
import { PHRASE_MAX_LENGTH } from "@/lib/phrases";
import { isSidetoneAvailable } from "@/lib/sidetone";
import { isSpeechAvailable, SPEECH_UNAVAILABLE_MESSAGE } from "@/lib/speech";
import { clampRate, clampWpm, phraseError, RATE_MAX, RATE_MIN, WPM_MAX, WPM_MIN, withPhrase } from "@/lib/settings-edit";

type Props = {
  settings: Settings;
  onChange: (patch: Partial<Settings>) => void;
};

const focus = "focus:outline-4 focus:outline-offset-4 focus:outline-blue-600";
const field = `rounded-lg border-2 border-current bg-transparent px-3 py-2 text-lg ${focus}`;
const checkbox = `h-6 w-6 ${focus}`;

const noopSubscribe = () => () => {};

function useVoices(): SpeechSynthesisVoice[] {
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  useEffect(() => {
    if (!isSpeechAvailable()) return;
    const synth = window.speechSynthesis;
    const load = () => setVoices(synth.getVoices());
    load();
    synth.addEventListener("voiceschanged", load);
    return () => synth.removeEventListener("voiceschanged", load);
  }, []);
  return voices;
}

/**
 * The starting speed. The box keeps what is typed, so "18" can be typed one digit at a
 * time; only a whole number from 6 to 25 is saved, and leaving the box shows the saved value.
 */
function WpmField({ value, onCommit }: { value: number; onCommit: (wpm: number) => void }) {
  const [draft, setDraft] = useState(String(value));
  const [prev, setPrev] = useState(value);
  if (value !== prev) {
    setPrev(value);
    setDraft(String(value));
  }
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor="setting-wpm" className="text-lg font-semibold">
        Starting speed (words per minute, {WPM_MIN} to {WPM_MAX})
      </label>
      <input
        id="setting-wpm"
        type="number"
        min={WPM_MIN}
        max={WPM_MAX}
        step={1}
        value={draft}
        onChange={(e) => {
          setDraft(e.target.value);
          const n = e.target.valueAsNumber;
          if (Number.isInteger(n) && n === clampWpm(n, value)) onCommit(n);
        }}
        onBlur={() => setDraft(String(value))}
        className={`${field} w-32`}
      />
    </div>
  );
}

function PhraseField({ index, value, onCommit }: { index: number; value: string; onCommit: (text: string) => void }) {
  const [draft, setDraft] = useState(value);
  const [prev, setPrev] = useState(value);
  if (value !== prev) {
    setPrev(value);
    setDraft(value);
  }
  const error = phraseError(draft);
  const errorId = `phrase-${index}-error`;
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={`phrase-${index}`} className="text-lg font-semibold">
        Phrase {index + 1}
      </label>
      <input
        id={`phrase-${index}`}
        type="text"
        value={draft}
        maxLength={PHRASE_MAX_LENGTH}
        aria-invalid={error !== null}
        aria-describedby={error ? errorId : undefined}
        onChange={(e) => {
          setDraft(e.target.value);
          if (phraseError(e.target.value) === null) onCommit(e.target.value);
        }}
        onBlur={() => {
          if (error !== null) setDraft(value);
        }}
        className={field}
      />
      {error && (
        <p id={errorId} role="alert" className="text-base">
          {error}
        </p>
      )}
    </div>
  );
}

export default function SettingsPanel({ settings, onChange }: Props) {
  const voices = useVoices();
  const speechOk = useSyncExternalStore(noopSubscribe, isSpeechAvailable, () => true);
  const sidetoneOk = useSyncExternalStore(noopSubscribe, isSidetoneAvailable, () => true);

  return (
    <section aria-labelledby="settings-label" className="flex flex-col gap-4">
      <h2 id="settings-label" className="text-xl font-semibold">
        Settings
      </h2>

      <div className="flex flex-col gap-1">
        <label htmlFor="setting-mode" className="text-lg font-semibold">
          Input mode
        </label>
        <select
          id="setting-mode"
          value={settings.inputMode}
          onChange={(e) => onChange({ inputMode: e.target.value as InputMode })}
          className={field}
        >
          <option value="spacebar">Spacebar (the Studio decodes Morse)</option>
          <option value="device">DitDah device (it types letters)</option>
        </select>
      </div>

      <WpmField value={settings.wpm} onCommit={(wpm) => onChange({ wpm })} />

      <label className="flex items-center gap-3 text-lg">
        <input
          type="checkbox"
          checked={settings.adaptive}
          onChange={(e) => onChange({ adaptive: e.target.checked })}
          className={checkbox}
        />
        Adapt to my speed
      </label>

      {sidetoneOk && (
        <label className="flex items-center gap-3 text-lg">
          <input
            type="checkbox"
            checked={settings.sidetone}
            onChange={(e) => onChange({ sidetone: e.target.checked })}
            className={checkbox}
          />
          Play a tone while the spacebar is held
        </label>
      )}

      {speechOk ? (
        <>
          <div className="flex flex-col gap-1">
            <label htmlFor="setting-voice" className="text-lg font-semibold">
              Voice
            </label>
            <select
              id="setting-voice"
              value={settings.voiceName ?? ""}
              onChange={(e) => onChange({ voiceName: e.target.value === "" ? null : e.target.value })}
              className={field}
            >
              <option value="">Browser default</option>
              {settings.voiceName !== null && !voices.some((v) => v.name === settings.voiceName) && (
                <option value={settings.voiceName}>{settings.voiceName}</option>
              )}
              {voices.map((v) => (
                <option key={v.name} value={v.name}>
                  {v.name} ({v.lang})
                </option>
              ))}
            </select>
          </div>
          <div className="flex flex-col gap-1">
            <label htmlFor="setting-rate" className="text-lg font-semibold">
              Speaking rate ({settings.speechRate.toFixed(2)}x)
            </label>
            <input
              id="setting-rate"
              type="range"
              min={RATE_MIN}
              max={RATE_MAX}
              step={0.1}
              value={settings.speechRate}
              onChange={(e) => onChange({ speechRate: clampRate(e.target.valueAsNumber, settings.speechRate) })}
              className={`w-full max-w-sm ${focus}`}
            />
          </div>
        </>
      ) : (
        <p role="alert" className="text-lg">
          {SPEECH_UNAVAILABLE_MESSAGE}
        </p>
      )}

      <label className="flex items-center gap-3 text-lg">
        <input
          type="checkbox"
          checked={settings.largeText}
          onChange={(e) => onChange({ largeText: e.target.checked })}
          className={checkbox}
        />
        Large text
      </label>
      <label className="flex items-center gap-3 text-lg">
        <input
          type="checkbox"
          checked={settings.highContrast}
          onChange={(e) => onChange({ highContrast: e.target.checked })}
          className={checkbox}
        />
        High contrast
      </label>

      <fieldset className="flex flex-col gap-3">
        <legend className="text-lg font-semibold">Quick phrases ({PHRASE_MAX_LENGTH} characters at most)</legend>
        {settings.phrases.map((p, i) => (
          <PhraseField
            key={i}
            index={i}
            value={p}
            onCommit={(text) => onChange({ phrases: withPhrase(settings.phrases, i, text) })}
          />
        ))}
      </fieldset>
    </section>
  );
}
