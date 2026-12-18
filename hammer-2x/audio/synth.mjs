// Procedural sound for the hammer-2x Short, generated from the
// hammer impacts: each hit's sound depends on the target's material and the
// hammer's energy (doubling every hit).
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
function boom(t, g, d = 1.6, f0 = 70) { mix(sweep(f0, 26, d, d * 0.45, 0.004), t, g, 0, 0.35); mix(biquad(noiseEnv(0.5, 0.1), 'lp', 700), t, g * 0.5, 0, 0.35); }
function crunch(t, g, f = 900, d = 0.35) { mix(biquad(noiseEnv(d, d / 4, 0.001), 'bp', f, 0.8), t, g, 0, 0.3); for (let i = 0; i < 12; i++) mix(biquad(noiseEnv(0.03, 0.006), 'bp', f * (0.6 + rnd()), 1.5), t + rnd() * d, g * 0.3, (rnd() - 0.5) * 0.6, 0.3); }
function glass(t, g) { mix(biquad(noiseEnv(0.5, 0.1, 0.001), 'hp', 2500), t, g, 0, 0.45); for (let i = 0; i < 30; i++) mix(modal([2500 + rnd() * 5000], [0.05], [0.5], 0.15), t + Math.pow(rnd(), 1.6) * 0.7, g * 0.18, (rnd() - 0.5), 0.4); }
function clang(t, g) { mix(modal([420, 1130, 2210, 3420, 4980], [2.2, 1.6, 1.1, 0.7, 0.4], [0.5, 0.4, 0.3, 0.2, 0.1], 3.2), t, g, 0, 0.55); mix(biquad(noiseEnv(0.03, 0.004), 'hp', 2000), t, g * 0.8, 0, 0.3); }
function whoosh(t, g) { const d = 0.38, w = biquad(noiseEnv(d, 9, d * 0.9), 'bp', 700, 0.7); for (let i = 0; i < w.length; i++) w[i] *= Math.pow(i / w.length, 2); mix(w, t, g, 0, 0.15); }
function hitSound(e) {
  const lvl = Math.min(1, Math.log2(e.mass + 1) / 10), g = 0.35 + 0.45 * lvl;
  mix(sweep(160 - 90 * lvl, 40, 0.3 + 0.6 * lvl, 0.06 + 0.25 * lvl), e.t, g * 0.8, 0, 0.25); // the strike itself
  switch (e.target) {
    case 'NAIL': mix(modal([2800, 5200], [0.25, 0.12], [0.5, 0.3], 0.6), e.t, 0.35, 0, 0.3); break;
    case 'WALNUT': crunch(e.t, 0.35, 1800, 0.12); break;
    case 'GLASS BOTTLE': glass(e.t, 0.6); break;
    case 'BRICK': crunch(e.t, 0.5, 700, 0.4); break;
    case 'PHONE': glass(e.t, 0.35); crunch(e.t, 0.3, 2400, 0.15); break;
    case 'BOWLING BALL': mix(sweep(140, 60, 0.5, 0.12), e.t, 0.7, 0, 0.3); crunch(e.t, 0.4, 1100, 0.3); break;
    case 'CONCRETE BLOCK': crunch(e.t, 0.7, 500, 0.6); boom(e.t, 0.3, 1.0); break;
    default: // the anvil
      clang(e.t, e.result === 'survived' ? 0.5 : 0.35);
      if (e.result === 'bench') { crunch(e.t + 0.03, 0.7, 600, 0.6); boom(e.t, 0.5, 1.4); }
      if (e.result === 'floorcrack') { boom(e.t, 0.8, 2.0, 60); crunch(e.t, 0.5, 400, 0.8); }
      if (e.result === 'floorbreak') { boom(e.t, 1.0, 2.8, 55); crunch(e.t, 0.8, 350, 1.2); }
  }
}
const end = events.find((e) => e.type === 'end').t;
// soft workshop room tone + rising pulse
{ const b = new Float32Array(len(end)); for (let i = 0; i < b.length; i++) b[i] = noise() * 0.02; mix(biquad(b, 'lp', 500), 0, 0.6, 0, 0.2); }
for (const e of events) {
  if (e.type === 'hit') hitSound(e);
  else if (e.type === 'whoosh') whoosh(e.t, 0.25);
  else if (e.type === 'cut') whoosh(e.t - 0.2, 0.35);
  else if (e.type === 'endtext') boom(e.t, 0.25, 1.6, 50);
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
