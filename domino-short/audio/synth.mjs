// Procedural sound design for the domino-chain Short, generated from the
// simulation's strike / slam events, so every knock lands on the actual hit.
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
const pfOf = (rate) => clamp(Math.pow(Math.min(1, rate || 1), 0.3), 0.5, 1);
function subBoom(t, g, dur = 1.6, f0 = 70, f1 = 26) { mix(sweep(f0, f1, dur, dur * 0.45, 0.004), t, g, 0, 0.35); }
// wooden knock whose pitch falls with domino size (modes scale ~ 1/size)
function knock(e) {
  const size = e.h / 0.05, pf = pfOf(e.rate), st = 1 / pf;
  const f0 = clamp(2600 / Math.pow(size, 0.55), 70, 2600) * pf;
  const L = Math.log10(Math.max(1e-3, e.mass)) ; // -2.4 .. 4.5
  const g = clamp(0.12 + 0.07 * (L + 2.4), 0.12, 0.75);
  const dec = (0.03 + 0.02 * Math.log2(size + 1)) * st;
  mix(add(modal([f0, f0 * 2.3, f0 * 4.1], [dec, dec * 0.6, dec * 0.35], [0.6, 0.35, 0.15], dec * 6), biquad(noiseEnv(0.04 * st, 0.006 * st), 'bp', Math.min(6000, f0 * 3), 1.2), 0.6), e.t, g, 0, 0.2 + 0.03 * Math.log2(size + 1));
  if (size > 40) subBoom(e.t, clamp((Math.log2(size) - 5.3) * 0.18, 0.05, 0.6), (0.8 + 0.25 * Math.log2(size / 40)) * st, 80, 30);
}
// musical build: each strike adds the next note of a rising scale
const SCALE = [60, 62, 64, 67, 69, 72, 74, 76, 79, 81, 84, 86, 88];
function note(e) {
  const f = 440 * Math.pow(2, (SCALE[Math.min(SCALE.length - 1, e.from)] - 69) / 12);
  mix(modal([f, f * 4, f * 10], [0.5, 0.12, 0.04], [0.5, 0.15, 0.05], 1.2), e.t + 0.01, 0.075, (e.from % 2 ? 0.2 : -0.2), 0.5);
}
function slam(e) {
  subBoom(e.t, 1.0, 3.0, 55, 20);
  mix(biquad(noiseEnv(1.8, 0.4, 0.002), 'lp', 1400), e.t, 0.9, 0, 0.55);
  mix(add(modal([62, 148, 260], [1.2, 0.8, 0.5], [0.6, 0.35, 0.2], 2.5), sweep(140, 35, 1.4, 0.35), 0.8), e.t, 0.7, 0, 0.5);
  for (let i = 0; i < 26; i++) mix(biquad(noiseEnv(0.07, 0.015), 'bp', 300 + rnd() * 1500, 1.4), e.t + 0.05 + Math.pow(rnd(), 1.5) * 1.4, 0.12, (rnd() - 0.5) * 1.4, 0.3);
  // final chord
  for (const m of [48, 55, 60, 64, 67]) mix(modal([440 * Math.pow(2, (m - 69) / 12)], [2.2], [0.5], 4), e.t + 0.05, 0.06, 0, 0.7);
}
function tap(e) { mix(add(modal([3200, 6100], [0.02, 0.01], [0.5, 0.3], 0.08), biquad(noiseEnv(0.01, 0.002), 'hp', 4000), 0.5), e.t, 0.15, -0.1, 0.2); }
function whoosh(t, g, d = 0.4) { const w = biquad(noiseEnv(d, 9, d * 0.8), 'bp', 1200, 0.7); for (let i = 0; i < w.length; i++) w[i] *= Math.pow(Math.sin(Math.PI * i / w.length), 2); mix(w, t - d * 0.6, g, 0, 0.3); }
function pad(t0, d, notes, g = 0.5) {
  const b = new Float32Array(len(d));
  for (const m of notes) { let ph = rnd() * TAU; const f = 440 * Math.pow(2, (m - 69) / 12); for (let i = 0; i < b.length; i++) { const tt = i / SR; ph += TAU * f / SR; b[i] += (Math.sin(ph) + 0.2 * Math.sin(2 * ph)) * Math.min(1, tt / 0.8) * Math.min(1, (d - tt) / 0.8) * 0.045; } }
  mix(biquad(b, 'lp', 1100), t0, g, 0, 0.6);
}

// ---------- assemble ----------
const end = events.find((e) => e.type === 'end').t;
const slamMain = events.find((e) => e.type === 'slam' && !e.hook);
// soft pads building under the chain, ducking out just before the slam
pad(0, 1.5, [48, 55, 60], 0.4);
let t0 = 1.35; const chords = [[48, 55, 60, 64], [45, 52, 57, 60], [41, 48, 53, 57], [43, 50, 55, 59]];
for (let k = 0; t0 < slamMain.t - 0.3; k++) { const d = Math.min(3.2, slamMain.t - 0.3 - t0 + 0.5); pad(t0, d, chords[k % 4], 0.35 + 0.04 * k); t0 += 3.0; }
pad(slamMain.t + 0.2, end - slamMain.t, [48, 55, 60, 64, 67], 0.5);
for (const e of events) {
  if (e.type === 'strike') { knock(e); if (!e.hook) note(e); }
  else if (e.type === 'slam') slam(e);
  else if (e.type === 'tap') tap(e);
  else if (e.type === 'cut') whoosh(e.t, 0.3);
  else if (e.type === 'endtext') whoosh(e.t, 0.1);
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
