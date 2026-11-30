export type SpeakOptions = {
  voiceName: string | null;
  rate: number;
};

export const SPEECH_UNAVAILABLE_MESSAGE =
  "Speech is not available in this browser. Everything else still works.";

/** True when the browser has speech synthesis. */
export function isSpeechAvailable(): boolean {
  return typeof window !== "undefined" && "speechSynthesis" in window && !!window.speechSynthesis;
}

/** Speak text, cancelling anything already speaking. Does nothing for blank text or without speech support. */
export function speak(text: string, { voiceName, rate }: SpeakOptions): void {
  if (!isSpeechAvailable() || text.trim() === "") return;
  const synth = window.speechSynthesis;
  synth.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.rate = rate;
  if (voiceName) {
    const voice = synth.getVoices().find((v) => v.name === voiceName);
    if (voice) utterance.voice = voice;
  }
  synth.speak(utterance);
}
