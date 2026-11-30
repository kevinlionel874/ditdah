import { afterEach, describe, expect, it, vi } from "vitest";
import { isSpeechAvailable, speak } from "@/lib/speech";

class FakeUtterance {
  rate = 1;
  voice: { name: string } | null = null;
  constructor(public text: string) {}
}

function fakeSynth(voiceNames: string[] = []) {
  const log: string[] = [];
  const spoken: FakeUtterance[] = [];
  return {
    log,
    spoken,
    cancel: () => void log.push("cancel"),
    speak: (u: FakeUtterance) => {
      log.push("speak");
      spoken.push(u);
    },
    getVoices: () => voiceNames.map((name) => ({ name })),
  };
}

function installSpeech(synth: ReturnType<typeof fakeSynth>) {
  vi.stubGlobal("window", { speechSynthesis: synth });
  vi.stubGlobal("SpeechSynthesisUtterance", FakeUtterance);
}

afterEach(() => vi.unstubAllGlobals());

describe("isSpeechAvailable", () => {
  it("is false without a window", () => {
    expect(isSpeechAvailable()).toBe(false);
  });

  it("is false when the window has no speech synthesis", () => {
    vi.stubGlobal("window", {});
    expect(isSpeechAvailable()).toBe(false);
  });

  it("is true when speech synthesis exists", () => {
    installSpeech(fakeSynth());
    expect(isSpeechAvailable()).toBe(true);
  });
});

describe("speak", () => {
  it("cancels what is speaking, then speaks at the chosen rate", () => {
    const synth = fakeSynth();
    installSpeech(synth);
    speak("hello", { voiceName: null, rate: 1.5 });
    expect(synth.log).toEqual(["cancel", "speak"]);
    expect(synth.spoken[0]).toMatchObject({ text: "hello", rate: 1.5, voice: null });
  });

  it("uses the chosen voice when it exists", () => {
    const synth = fakeSynth(["Alex", "Samantha"]);
    installSpeech(synth);
    speak("hi", { voiceName: "Samantha", rate: 1 });
    expect(synth.spoken[0].voice).toEqual({ name: "Samantha" });
  });

  it("keeps the default voice when the chosen one is missing", () => {
    const synth = fakeSynth(["Alex"]);
    installSpeech(synth);
    speak("hi", { voiceName: "Samantha", rate: 1 });
    expect(synth.spoken[0].voice).toBeNull();
  });

  it("does nothing for blank text", () => {
    const synth = fakeSynth();
    installSpeech(synth);
    speak("   ", { voiceName: null, rate: 1 });
    expect(synth.log).toEqual([]);
  });

  it("does nothing without speech synthesis", () => {
    expect(() => speak("hello", { voiceName: null, rate: 1 })).not.toThrow();
  });
});
