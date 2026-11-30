export const SIDETONE_HZ = 600;

type AudioCtor = typeof AudioContext;

function audioCtor(): AudioCtor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { AudioContext?: AudioCtor; webkitAudioContext?: AudioCtor };
  return w.AudioContext ?? w.webkitAudioContext ?? null;
}

export function isSidetoneAvailable(): boolean {
  return audioCtor() !== null;
}

export type Sidetone = { start(): void; stop(): void; dispose(): void };

/** A 600 Hz tone that plays between start() and stop(). Does nothing when Web Audio is missing. */
export function createSidetone(): Sidetone {
  let ctx: AudioContext | null = null;
  let osc: OscillatorNode | null = null;
  let gain: GainNode | null = null;

  function stop() {
    if (!osc || !gain || !ctx) return;
    const t = ctx.currentTime;
    gain.gain.cancelScheduledValues(t);
    gain.gain.setTargetAtTime(0, t, 0.005);
    osc.stop(t + 0.05);
    osc = null;
    gain = null;
  }

  function start() {
    if (osc) return;
    const Ctor = audioCtor();
    if (!Ctor) return;
    try {
      ctx ??= new Ctor();
      if (ctx.state === "suspended") void ctx.resume();
      osc = ctx.createOscillator();
      gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = SIDETONE_HZ;
      gain.gain.setValueAtTime(0, ctx.currentTime);
      gain.gain.setTargetAtTime(0.2, ctx.currentTime, 0.005);
      osc.connect(gain).connect(ctx.destination);
      osc.start();
    } catch {
      osc = null;
      gain = null;
    }
  }

  function dispose() {
    stop();
    if (ctx) {
      void ctx.close().catch(() => {});
      ctx = null;
    }
  }

  return { start, stop, dispose };
}
