/**
 * Automated Web Audio synthesizer for the 4-second volcanic stone eruption
 * seamlessly transitioning into the fly-in portal zoom-in whoosh (~6.2s total).
 */
export function startVolcanicSequenceAudio(
  getElapsedMs: () => number,
  totalDurationMs = 6200,
): () => void {
  if (typeof window === "undefined") return () => {};
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!AudioCtx) return () => {};

  let stopped = false;
  let started = false;
  let ctx: AudioContext | null = null;
  let masterGain: GainNode | null = null;
  let endTimer: number | null = null;

  const removeUnlockListeners = () => {
    window.removeEventListener("pointerdown", tryUnlock, true);
    window.removeEventListener("touchstart", tryUnlock, true);
    window.removeEventListener("keydown", tryUnlock, true);
  };

  const scheduleFromOffset = (offsetSec: number) => {
    if (stopped || started || !ctx || ctx.state !== "running") return;
    const totalSec = totalDurationMs / 1000;
    const remainingSec = totalSec - offsetSec;
    if (remainingSec <= 0.25) {
      cleanup();
      return;
    }

    started = true;
    removeUnlockListeners();

    const now = ctx.currentTime;
    const bufLen = Math.max(1, Math.floor(ctx.sampleRate * totalSec));

    // Full-timeline buffer: 0-4s volcanic rumble + basalt crackle, 4-7.25s portal wind whoosh
    const buffer = ctx.createBuffer(1, bufLen, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let brown = 0;
    for (let i = 0; i < bufLen; i++) {
      const t = i / ctx.sampleRate;
      const white = Math.random() * 2 - 1;
      brown = (brown + 0.036 * white) / 1.036;

      // Crackle grain bursts during the 4-second stone eruption
      const eruptMix = t < 4.3 ? 1 - Math.max(0, (t - 3.6) / 0.7) : 0;
      const crackle =
        eruptMix > 0 && Math.random() > 0.9965
          ? (Math.random() * 2 - 1) * 0.62 * eruptMix
          : 0;

      data[i] = Math.max(-1, Math.min(1, brown * 3.1 + crackle));
    }

    masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(0.001, now);
    masterGain.gain.linearRampToValueAtTime(0.95, now + 0.35);

    const fadeOutStart = Math.max(0.05, remainingSec - 0.65);
    masterGain.gain.setValueAtTime(0.95, now + fadeOutStart);
    masterGain.gain.exponentialRampToValueAtTime(0.001, now + remainingSec);
    masterGain.connect(ctx.destination);

    // Filtered noise bed aligned to exact timeline offset
    const noiseSrc = ctx.createBufferSource();
    noiseSrc.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.Q.value = 1.65;

    const at = (sec: number) => Math.max(0, sec - offsetSec);
    filter.frequency.setValueAtTime(offsetSec < 4 ? 145 : 320, now);
    if (offsetSec < 3.8) {
      filter.frequency.exponentialRampToValueAtTime(290, now + at(3.8));
    }
    if (offsetSec < 5.0) {
      filter.frequency.exponentialRampToValueAtTime(660, now + at(5.0));
    }
    filter.frequency.exponentialRampToValueAtTime(115, now + remainingSec);

    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0.28, now);

    noiseSrc.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(masterGain);
    noiseSrc.start(now, offsetSec, remainingSec);

    // Deep sub-bass portal resonance swelling smoothly as camera flies into the vortex
    const osc = ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(offsetSec < 4 ? 44 : 62, now);
    if (offsetSec < 5.1) {
      osc.frequency.exponentialRampToValueAtTime(78, now + at(5.1));
    }
    osc.frequency.exponentialRampToValueAtTime(34, now + remainingSec);

    const oscGain = ctx.createGain();
    oscGain.gain.setValueAtTime(offsetSec < 3.4 ? 0.06 : 0.14, now);
    if (offsetSec < 4.3) {
      oscGain.gain.linearRampToValueAtTime(0.17, now + at(4.3));
    }
    oscGain.gain.exponentialRampToValueAtTime(0.001, now + remainingSec);

    osc.connect(oscGain);
    oscGain.connect(masterGain);
    osc.start(now);
    osc.stop(now + remainingSec);

    endTimer = window.setTimeout(
      cleanup,
      Math.round((remainingSec + 0.15) * 1000),
    );
  };

  function tryUnlock() {
    if (stopped || started || !ctx) return;
    ctx
      .resume()
      .then(() => {
        if (!stopped && ctx && ctx.state === "running") {
          scheduleFromOffset(Math.max(0, getElapsedMs() / 1000));
        }
      })
      .catch(() => {});
  }

  function cleanup() {
    if (stopped) return;
    stopped = true;
    removeUnlockListeners();
    if (endTimer !== null) {
      window.clearTimeout(endTimer);
      endTimer = null;
    }
    if (ctx && masterGain && ctx.state === "running") {
      try {
        const t = ctx.currentTime;
        masterGain.gain.cancelScheduledValues(t);
        masterGain.gain.setValueAtTime(
          Math.max(0.001, masterGain.gain.value),
          t,
        );
        masterGain.gain.exponentialRampToValueAtTime(0.0005, t + 0.15);
      } catch {
        // Ignore fade cleanup error
      }
      const closingCtx = ctx;
      window.setTimeout(() => {
        closingCtx.close().catch(() => {});
      }, 180);
    } else if (ctx) {
      ctx.close().catch(() => {});
    }
    ctx = null;
    masterGain = null;
  }

  try {
    ctx = new AudioCtx();
    if (ctx.state === "running") {
      scheduleFromOffset(Math.max(0, getElapsedMs() / 1000));
    } else {
      ctx
        .resume()
        .then(() => {
          if (!stopped && ctx && ctx.state === "running") {
            scheduleFromOffset(Math.max(0, getElapsedMs() / 1000));
          }
        })
        .catch(() => {});
      window.addEventListener("pointerdown", tryUnlock, true);
      window.addEventListener("touchstart", tryUnlock, true);
      window.addEventListener("keydown", tryUnlock, true);
    }
  } catch {
    // Ignore autoplay or Web Audio restrictions silently
  }

  return cleanup;
}
