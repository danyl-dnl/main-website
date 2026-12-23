/**
 * Synthesizes a brief atmospheric volcanic rumble and rising sub-bass portal sweep
 * using browser Web Audio API on user gesture (no external audio assets required).
 */
export function playVolcanicEruptionSound(): void {
  if (typeof window === "undefined") return;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return;

  try {
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    const duration = 2.05;

    // 1. Deep filtered brown/pink seismic rumble noise buffer
    const bufferSize = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      lastOut = (lastOut + 0.04 * white) / 1.04;
      data[i] = lastOut * 3.2;
    }

    const noiseSrc = ctx.createBufferSource();
    noiseSrc.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(95, now);
    filter.frequency.exponentialRampToValueAtTime(360, now + 0.7);
    filter.frequency.exponentialRampToValueAtTime(1100, now + 1.55);
    filter.frequency.exponentialRampToValueAtTime(120, now + duration);
    filter.Q.value = 1.8;

    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0.001, now);
    noiseGain.gain.linearRampToValueAtTime(0.28, now + 0.25);
    noiseGain.gain.setValueAtTime(0.24, now + 1.25);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    noiseSrc.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(ctx.destination);
    noiseSrc.start(now);
    noiseSrc.stop(now + duration);

    // 2. Sub-bass portal resonance sweep when EXCEL surges forward
    const osc = ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(48, now);
    osc.frequency.exponentialRampToValueAtTime(86, now + 1.2);
    osc.frequency.exponentialRampToValueAtTime(36, now + duration);

    const oscGain = ctx.createGain();
    oscGain.gain.setValueAtTime(0.001, now);
    oscGain.gain.linearRampToValueAtTime(0.18, now + 0.35);
    oscGain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(oscGain);
    oscGain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration);

    window.setTimeout(() => {
      ctx.close().catch(() => {});
    }, Math.round((duration + 0.25) * 1000));
  } catch {
    // Ignore autoplay or Web Audio restrictions silently
  }
}
