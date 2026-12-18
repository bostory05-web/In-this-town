// Procedural sound design for the planet-drop Short, generated from the
// simulation's own impact events (per lane, panned to the lane), so every
// sound lands on the actual collision.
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
const pfOf = (rate) => clamp(Math.pow(Math.min(1, rate || 1), 0.3), 0.4, 1);
const panOf = (lane) => (lane - 2) * 0.32;
function subBoom(t, g, dur = 1.4, f0 = 70, f1 = 28, pan = 0) { mix(sweep(f0, f1, dur, dur * 0.45, 0.004), t, g, pan, 0.3); }
function clang(e) {
  const pf = pfOf(e.rate), st = 1 / pf, v = e.speed, k = clamp(Math.log10(v) / 1.75, 0, 1);
  const g = clamp(0.12 + 0.35 * k, 0.08, 0.6) * (e.first ? 1 : 0.6);
  if (e.mat === 'steel') {
    const f0 = 720 * pf;
    mix(modal([f0, f0 * 2.76, f0 * 5.4, f0 * 8.9], [1.1 * st, 0.7 * st, 0.4 * st, 0.2 * st], [0.5, 0.35, 0.2, 0.1], 1.8 * st), e.t, g, panOf(e.lane), 0.4);
    mix(sweep(140 * pf, 50, 0.4 * st, 0.08 * st), e.t, g * 0.9, panOf(e.lane), 0.2);
  } else {
    const f0 = 2300 * pf;
    mix(modal([f0, f0 * 1.71, f0 * 2.9], [0.25 * st, 0.15 * st, 0.08 * st], [0.5, 0.3, 0.15], 0.6 * st), e.t, g * 0.8, panOf(e.lane), 0.45);
  }
  if (v > 12) subBoom(e.t, clamp((v - 12) / 40, 0.15, 0.9), 1.6 * st, 75 * pf, 26, panOf(e.lane));
}
function landChime(e, rank) {
  // finishing-place chime: higher note for an earlier finish
  const notes = [88, 84, 81, 79, 76];
  const f = 440 * Math.pow(2, (notes[rank] - 69) / 12);
  mix(modal([f, f * 2], [0.35, 0.18], [0.5, 0.2], 0.9), e.t + 0.03, 0.1, panOf(e.lane), 0.5);
}
function plateBreak(e) {
  const pf = pfOf(e.rate), st = 1 / pf;
  mix(biquad(noiseEnv(0.25 * st, 0.05 * st, 0.001), 'bp', 2200 * pf, 0.8), e.t, 0.6, panOf(e.lane), 0.4);
  for (let i = 0; i < 14; i++) mix(modal([(900 + rnd() * 2400) * pf], [0.18 * st], [0.5], 0.4 * st), e.t + Math.pow(rnd(), 1.5) * 0.4 * st, 0.12, panOf(e.lane) + (rnd() - 0.5) * 0.3, 0.45);
  subBoom(e.t, 0.95, 2.2 * st, 70, 24, panOf(e.lane));
}
function shatter(e) {
  const pf = pfOf(e.rate), st = 1 / pf, k = clamp(e.speed / 50, 0.2, 1);
  mix(biquad(noiseEnv(0.5 * st, 0.1 * st, 0.001), 'hp', 2600 * pf), e.t, 0.35 + 0.35 * k, panOf(e.lane), 0.45);
  for (let i = 0; i < 30; i++) { const f = (2500 + rnd() * 5000) * pf; mix(modal([f, f * 1.6], [0.05 * st, 0.03 * st], [0.5, 0.3], 0.2 * st), e.t + Math.pow(rnd(), 1.7) * 0.7 * st, 0.07 + 0.05 * k, panOf(e.lane) + (rnd() - 0.5) * 0.3, 0.5); }
  if (e.speed > 20) subBoom(e.t, 0.5 * k, 1.2 * st, 70, 30, panOf(e.lane));
}
function release(e) {
  for (let l = 0; l < 5; l++) {
    mix(biquad(noiseEnv(0.02, 0.003), 'hp', 2600), e.t + l * 0.004, 0.25, panOf(l), 0.2);
    mix(sweep(170, 70, 0.18, 0.05), e.t + l * 0.004, 0.18, panOf(l), 0.2);
  }
}
function swoosh(t, g = 0.15) {
  const d = 0.35, w = biquad(noiseEnv(d, 9, d * 0.8), 'bp', 1200, 0.7);
  for (let i = 0; i < w.length; i++) w[i] *= Math.pow(Math.sin(Math.PI * i / w.length), 2);
  mix(w, t - d * 0.6, g, 0, 0.3);
}
function tension(t0, t1) {
  // soft clock tick + low pulse while the balls fall
  for (let t = t0; t < t1; t += 0.25) {
    mix(biquad(noiseEnv(0.02, 0.003), 'bp', 3200, 3), t, 0.05, 0, 0.1);
    if (Math.round((t - t0) / 0.25) % 4 === 0) mix(sweep(90, 50, 0.3, 0.09), t, 0.12, 0, 0.05);
  }
}
function pad(t0, d, notes, g = 0.5) {
  const b = new Float32Array(len(d));
  for (const m of notes) { let ph = rnd() * TAU; const f = 440 * Math.pow(2, (m - 69) / 12); for (let i = 0; i < b.length; i++) { const tt = i / SR; ph += TAU * f / SR; b[i] += (Math.sin(ph) + 0.2 * Math.sin(2 * ph)) * Math.min(1, tt / 0.6) * Math.min(1, (d - tt) / 0.6) * 0.05; } }
  mix(biquad(b, 'lp', 1200), t0, g, 0, 0.6);
}

// ---------- assemble ----------
const end = events.find((e) => e.type === 'end').t;
const rels = events.filter((e) => e.type === 'release');
pad(0, 4.6, [45, 52, 57, 60]); pad(4.4, 4.8, [41, 48, 53, 57]); pad(9.0, 4.8, [43, 50, 55, 59]); pad(13.6, end - 13.6 + 0.2, [45, 52, 57, 61], 0.6);
for (const r of rels) { release(r); if (!r.hook) tension(r.t, r.t + 5.5); }
// finishing order per round, from first landings
const lands = events.filter((e) => e.type === 'land' && !e.hook);
const rankOf = new Map();
for (const r of [0, 1]) lands.filter((e) => e.round === r).sort((a, b) => a.t - b.t).forEach((e, i) => rankOf.set(`${r}:${e.lane}`, i));
for (const e of events) {
  if (e.type === 'hit') clang(e);
  else if (e.type === 'land' && !e.hook && e.round === 0) landChime(e, rankOf.get(`${e.round}:${e.lane}`));
  else if (e.type === 'plateBreak') plateBreak(e);
  else if (e.type === 'shatter') shatter(e);
  else if (e.type === 'cut') swoosh(e.t, e.id === 'setup1' ? 0.3 : 0.14);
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
