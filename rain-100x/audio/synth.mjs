// Procedural sound for the rain-100x Short, generated from the
// simulated hits: every resolved drop impact makes a sound that depends on its
// speed and what it hit; a rain bed scales with the stage.
// All audio is synthesized here (original, no samples).
//
// usage: node audio/synth.mjs events.json out.wav durationSeconds
import fs from 'fs';

const [, , evPath, outPath, durArg] = process.argv;
const SR = 48000;
const DUR = +durArg;
const OFF = 0;
const N = Math.ceil(DUR * SR);
const L = new Float32Array(N), Rr = new Float32Array(N), SEND = new Float32Array(N);
const events = JSON.parse(fs.readFileSync(evPath, 'utf8'));

// ---------- helpers ----------
let seed = 12345;
const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const noise = () => rnd() * 2 - 1;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const TAU = Math.PI * 2;

function mix(buf, t, gain = 1, pan = 0, send = 0.2) {
  const i0 = Math.round(t * SR);
  const gl = gain * Math.cos((pan + 1) * Math.PI / 4), gr = gain * Math.sin((pan + 1) * Math.PI / 4);
  for (let i = 0; i < buf.length; i++) {
    const j = i0 + i; if (j < 0) continue; if (j >= N) break;
    const v = buf[i];
    L[j] += v * gl; Rr[j] += v * gr; SEND[j] += v * gain * send;
  }
}
function biquad(x, type, f, q = 0.707) {
  const w = TAU * clamp(f, 10, SR * 0.45) / SR, c = Math.cos(w), s = Math.sin(w), a = s / (2 * q);
  let b0, b1, b2, a0 = 1 + a, a1 = -2 * c, a2 = 1 - a;
  if (type === 'lp') { b0 = (1 - c) / 2; b1 = 1 - c; b2 = (1 - c) / 2; }
  else if (type === 'hp') { b0 = (1 + c) / 2; b1 = -(1 + c); b2 = (1 + c) / 2; }
  else { b0 = a; b1 = 0; b2 = -a; } // bandpass
  const y = new Float32Array(x.length);
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < x.length; i++) {
    const v = (b0 * x[i] + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2) / a0;
    x2 = x1; x1 = x[i]; y2 = y1; y1 = v; y[i] = v;
  }
  return y;
}
const len = (s) => Math.max(1, Math.round(s * SR));
function modal(freqs, decays, amps, dur) {
  const b = new Float32Array(len(dur));
  for (let k = 0; k < freqs.length; k++) {
    const f = freqs[k], d = decays[k], a = amps[k], ph = rnd() * TAU;
    if (f > SR * 0.45) continue;
    for (let i = 0; i < b.length; i++) { const t = i / SR; b[i] += a * Math.sin(TAU * f * t + ph) * Math.exp(-t / d) * Math.min(1, t * 4000); }
  }
  return b;
}
function sweep(f0, f1, dur, decay, attack = 0.002) {
  const b = new Float32Array(len(dur)); let ph = 0;
  for (let i = 0; i < b.length; i++) {
    const t = i / SR; const f = f1 + (f0 - f1) * Math.exp(-t / (dur * 0.25));
    ph += TAU * f / SR; b[i] = Math.sin(ph) * Math.exp(-t / decay) * Math.min(1, t / attack);
  }
  return b;
}
function noiseEnv(dur, decay, attack = 0.001) {
  const b = new Float32Array(len(dur));
  for (let i = 0; i < b.length; i++) { const t = i / SR; b[i] = noise() * Math.exp(-t / decay) * Math.min(1, t / attack); }
  return b;
}
function add(a, b, gb = 1) { const o = new Float32Array(Math.max(a.length, b.length)); for (let i = 0; i < a.length; i++) o[i] += a[i]; for (let i = 0; i < b.length; i++) o[i] += b[i] * gb; return o; }
function scale(a, g) { for (let i = 0; i < a.length; i++) a[i] *= g; return a; }









// ---------- sounds ----------
function rainBed(t0, d, mult) {
  const k = Math.log10(mult) / 2; // 0..1
  const b = new Float32Array(len(d));
  for (let i = 0; i < b.length; i++) b[i] = noise() * Math.min(1, i / (0.15 * SR)) * Math.min(1, (b.length - i) / (0.1 * SR));
  mix(biquad(b, 'bp', 2500 + 3500 * k, 0.4), t0, 0.12 + 0.18 * k, 0, 0.2);
  mix(biquad(b, 'lp', 400 + 600 * k), t0, 0.15 + 0.35 * k, 0, 0.2);
}
function hit(e) {
  const pan = (rnd() - 0.5) * 0.8;
  if (e.mult === 1) { mix(biquad(noiseEnv(0.02, 0.004), 'bp', 3000 + rnd() * 2000, 1.5), e.t, 0.04, pan, 0.2); return; }
  if (e.mult === 10) { mix(add(modal([1800 + rnd() * 1500], [0.02], [0.5], 0.06), biquad(noiseEnv(0.02, 0.003), 'hp', 2500), 0.7), e.t, 0.07, pan, 0.2); return; }
  if (e.surf === 'glass') { mix(modal([3200 + rnd() * 2500, 6000], [0.05, 0.03], [0.5, 0.3], 0.15), e.t, e.mult >= 100 ? 0.08 : 0.1, pan, 0.3); return; }
  if (e.surf === 'melon') { mix(biquad(noiseEnv(0.05, 0.01), 'lp', 900), e.t, 0.12, pan, 0.2); return; }
  // metal: ping at 50x, supersonic crack + clank at 100x
  if (e.mult === 50) mix(add(modal([1400 + rnd() * 900, 3100 + rnd() * 900], [0.08, 0.05], [0.5, 0.3], 0.2), biquad(noiseEnv(0.02, 0.003), 'hp', 3000), 0.5), e.t, 0.08, pan, 0.3);
  else { mix(biquad(noiseEnv(0.012, 0.002), 'hp', 1500), e.t, 0.14, pan, 0.25); mix(modal([900 + rnd() * 700, 2300], [0.1, 0.06], [0.5, 0.25], 0.25), e.t + 0.002, 0.06, pan, 0.3); }
}
function thunder(t, g) { const b = biquad(noiseEnv(2.5, 0.9, 0.08), 'lp', 260); mix(b, t, g, 0, 0.5); mix(sweep(70, 30, 2.2, 0.8, 0.05), t, g * 0.6, 0, 0.4); }
function shatter(t) { mix(biquad(noiseEnv(0.7, 0.15, 0.001), 'hp', 2200), t, 0.6, 0.1, 0.45); for (let i = 0; i < 40; i++) mix(modal([2500 + rnd() * 5000], [0.05], [0.5], 0.15), t + Math.pow(rnd(), 1.6) * 0.9, 0.08, (rnd() - 0.5), 0.4); mix(sweep(120, 40, 0.8, 0.2), t, 0.5, 0, 0.3); }
function splat(t) { mix(biquad(noiseEnv(0.35, 0.08, 0.002), 'lp', 1200), t, 0.55, 0.3, 0.3); mix(sweep(180, 60, 0.3, 0.07), t, 0.5, 0.3, 0.2); }
const end = events.find((e) => e.type === 'end').t;
for (const e of events) {
  if (e.type === 'stage') { rainBed(e.t, e.d, e.mult); if (e.mult > 1) thunder(e.t, 0.25 + 0.15 * Math.log10(e.mult)); }
  else if (e.type === 'hookrain') rainBed(e.t, e.d, 100);
  else if (e.type === 'hit') hit(e);
  else if (e.type === 'shatter') shatter(e.t);
  else if (e.type === 'melon') splat(e.t);
  else if (e.type === 'endtext') { thunder(e.t + 0.1, 0.35); for (let i = 0; i < 18; i++) mix(modal([1200 + rnd() * 900], [0.05], [0.5], 0.12), e.t + 0.3 + rnd() * 2.2, 0.05, (rnd() - 0.5), 0.4); }
}
// Schroeder reverb on the send bus
function reverb(x) {
  const combs = [1557, 1617, 1491, 1422, 1277, 1356].map((d) => Math.round(d * SR / 44100 * 1.6));
  const outL = new Float32Array(N), outR = new Float32Array(N);
  combs.forEach((d, ci) => {
    const buf = new Float32Array(d); let idx = 0, lp = 0; const fb = 0.84, damp = 0.3;
    const out = ci % 2 ? outR : outL;
    for (let i = 0; i < N; i++) { const y = buf[idx]; lp = y * (1 - damp) + lp * damp; buf[idx] = x[i] + lp * fb; idx = (idx + 1) % d; out[i] += y; }
  });
  for (const out of [outL, outR]) for (const d of [556, 441, 341]) {
    const dd = Math.round(d * SR / 44100), buf = new Float32Array(dd); let idx = 0;
    for (let i = 0; i < N; i++) { const bo = buf[idx]; const v = out[i]; const y = -v + bo; buf[idx] = v + bo * 0.5; idx = (idx + 1) % dd; out[i] = y; }
  }
  return [outL, outR];
}
const [rl, rr] = reverb(SEND);
for (let i = 0; i < N; i++) { L[i] += rl[i] * 0.09; Rr[i] += rr[i] * 0.09; }


// master: soft limiter, normalise, hard stop with a 40 ms tail fade
let peak = 0;
for (let i = 0; i < N; i++) peak = Math.max(peak, Math.abs(L[i]), Math.abs(Rr[i]));
const pre = 1.5 / Math.max(peak, 1e-6);
const fadeStart = N - Math.round(0.04 * SR);
const pcm = Buffer.alloc(N * 4);
for (let i = 0; i < N; i++) {
  const f = i > fadeStart ? (N - i) / (N - fadeStart) : 1;
  const l = Math.tanh(L[i] * pre) * 0.94 * f, r = Math.tanh(Rr[i] * pre) * 0.94 * f;
  pcm.writeInt16LE(Math.round(l * 32767), i * 4); pcm.writeInt16LE(Math.round(r * 32767), i * 4 + 2);
}
const hdr = Buffer.alloc(44);
hdr.write('RIFF', 0); hdr.writeUInt32LE(36 + pcm.length, 4); hdr.write('WAVE', 8); hdr.write('fmt ', 12);
hdr.writeUInt32LE(16, 16); hdr.writeUInt16LE(1, 20); hdr.writeUInt16LE(2, 22); hdr.writeUInt32LE(SR, 24);
hdr.writeUInt32LE(SR * 4, 28); hdr.writeUInt16LE(4, 32); hdr.writeUInt16LE(16, 34); hdr.write('data', 36); hdr.writeUInt32LE(pcm.length, 40);
fs.writeFileSync(outPath, Buffer.concat([hdr, pcm]));
console.log(`audio: ${events.length} events -> ${outPath}`);
