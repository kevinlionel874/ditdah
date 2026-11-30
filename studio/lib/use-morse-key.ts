"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { KeyboardEvent } from "react";
import { MorseDecoder } from "@ditdah/decoder";
import type { Output } from "@ditdah/decoder";
import { createSidetone } from "./sidetone";
import type { Sidetone } from "./sidetone";
import { unitForWpm } from "./composer-logic";

export const TICK_MS = 15;

type Options = {
  /** True in spacebar mode. */
  enabled: boolean;
  wpm: number;
  adaptive: boolean;
  sidetone: boolean;
  onOutputs: (outputs: Output[]) => void;
};

/** Spacebar to decoder. Attach `onKeyDown`, `onKeyUp` and `onBlur` to the composer. */
export function useMorseKey({ enabled, wpm, adaptive, sidetone, onOutputs }: Options) {
  const [pattern, setPattern] = useState("");
  const decoderRef = useRef<MorseDecoder | null>(null);
  const toneRef = useRef<Sidetone | null>(null);
  const downRef = useRef(false);
  const onOutputsRef = useRef(onOutputs);
  const sidetoneRef = useRef(sidetone);

  useEffect(() => {
    onOutputsRef.current = onOutputs;
    sidetoneRef.current = sidetone;
  });

  const emit = useCallback((outputs: Output[]) => {
    if (outputs.length > 0) onOutputsRef.current(outputs);
    setPattern(decoderRef.current?.pattern ?? "");
  }, []);

  const release = useCallback(() => {
    const decoder = decoderRef.current;
    if (!downRef.current || !decoder) return;
    downRef.current = false;
    toneRef.current?.stop();
    emit(decoder.keyUp(performance.now()));
  }, [emit]);

  // Decoder and tick loop. Recreated when the speed settings or the mode change.
  useEffect(() => {
    if (!enabled) return;
    const decoder = new MorseDecoder({ unitMs: unitForWpm(wpm), mode: "single", adaptive });
    decoderRef.current = decoder;
    const id = setInterval(() => emit(decoder.tick(performance.now())), TICK_MS);
    const onWindowBlur = () => release();
    window.addEventListener("blur", onWindowBlur);
    return () => {
      clearInterval(id);
      window.removeEventListener("blur", onWindowBlur);
      release();
      decoderRef.current = null;
      setPattern("");
    };
  }, [enabled, wpm, adaptive, emit, release]);

  useEffect(() => {
    const tone = createSidetone();
    toneRef.current = tone;
    return () => {
      tone.dispose();
      toneRef.current = null;
    };
  }, []);

  const onKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (!enabled || e.code !== "Space") return;
      e.preventDefault();
      if (e.repeat || downRef.current) return;
      const decoder = decoderRef.current;
      if (!decoder) return;
      downRef.current = true;
      if (sidetoneRef.current) toneRef.current?.start();
      emit(decoder.keyDown(performance.now()));
    },
    [enabled, emit],
  );

  const onKeyUp = useCallback(
    (e: KeyboardEvent) => {
      if (!enabled || e.code !== "Space") return;
      e.preventDefault();
      release();
    },
    [enabled, release],
  );

  return { pattern, onKeyDown, onKeyUp, onBlur: release };
}
