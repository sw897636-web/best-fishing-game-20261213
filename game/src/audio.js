// audio.js — small procedural sounds: no files, just oscillators and noise.
// Everything is created on the first user gesture, as browsers require.

let ctx = null;
let muted = false;

export function ensureAudio() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) ctx = new AC();
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

export function isMuted() {
  return muted;
}

function tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null) {
  if (!ctx || muted) return;
  const t = ctx.currentTime;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  amp.gain.setValueAtTime(gain, t);
  amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(amp).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

function noiseBurst(dur, gain = 0.08, lowpass = 900) {
  if (!ctx || muted) return;
  const t = ctx.currentTime;
  const buffer = ctx.createBuffer(1, Math.max(1, ctx.sampleRate * dur), ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = lowpass;
  const amp = ctx.createGain();
  amp.gain.value = gain;
  src.connect(filter).connect(amp).connect(ctx.destination);
  src.start(t);
}

export const sfx = {
  cast() { noiseBurst(0.35, 0.05, 1400); },
  plip() { tone(620, 0.16, 'sine', 0.1, 240); noiseBurst(0.12, 0.05, 700); },
  nibble() { tone(880, 0.07, 'triangle', 0.05); },
  bite() { tone(1180, 0.14, 'triangle', 0.14); tone(1560, 0.2, 'triangle', 0.1); },
  strike() { noiseBurst(0.18, 0.09, 1800); },
  reel() { tone(1900, 0.03, 'square', 0.015); },
  splash() { noiseBurst(0.4, 0.11, 600); },
  landed() { tone(523, 0.18, 'triangle', 0.12); setTimeout(() => tone(659, 0.18, 'triangle', 0.12), 110); setTimeout(() => tone(784, 0.3, 'triangle', 0.13), 220); },
  snap() { tone(240, 0.22, 'sawtooth', 0.08, 70); },
  coin() { tone(1320, 0.1, 'square', 0.05); setTimeout(() => tone(1760, 0.16, 'square', 0.05), 70); },
  denied() { tone(180, 0.16, 'square', 0.05); },
};
