// Procedural ASMR sound design for the perfect-fit Short, generated from the
// simulation's contact / enter / through events, so every tap lands on the actual contact.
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
const pfOf = (rate) => clamp(Math.pow(Math.min(1, rate || 1), 0.25), 0.6, 1);
const SHAPE_F = { circle: 1500, square: 1250, triangle: 1400, star: 1700, heart: 1350, gear: 1900, jigsaw: 1150 };
function tap(e) {
  const pf = pfOf(e.rate), f = (SHAPE_F[e.shape] || 1400) * pf, g = clamp(0.05 + e.speed * 0.18, 0.04, 0.32);
  mix(add(modal([f, f * 2.3, f * 0.55], [0.035, 0.02, 0.05], [0.5, 0.2, 0.3], 0.12), biquad(noiseEnv(0.03, 0.005), 'bp', f * 1.8, 1.5), 0.5), e.t, g, (rnd() - 0.5) * 0.3, 0.15);
}
function slideIn(e) {
  // the piece sliding down the chamfer into the hole: soft rising "shhk"
  const pf = pfOf(e.rate), d = 0.16 / pf;
  const b = biquad(noiseEnv(d, 9, d * 0.7), 'bp', 2600 * pf, 1.2);
  for (let i = 0; i < b.length; i++) b[i] *= Math.sin(Math.PI * i / b.length);
  mix(b, e.t - d * 0.6, 0.22, 0, 0.15);
}
const NOTES = [72, 74, 76, 79, 81, 84, 88];
function through(e) {
  const pf = pfOf(e.rate);
  // satisfying release: low "thunk-pop" + airy fwump + a rising chime per shape
  mix(sweep(240 * pf, 85 * pf, 0.22 / pf, 0.06 / pf, 0.002), e.t, 0.55, 0, 0.2);
  mix(add(modal([620 * pf], [0.04], [0.5], 0.1), biquad(noiseEnv(0.025, 0.004), 'bp', 3200, 1.4), 0.6), e.t, 0.25, 0, 0.15);
  mix(biquad(noiseEnv(0.2, 0.06, 0.01), 'lp', 900), e.t, 0.18, 0, 0.2);
  if (!e.hook) { const f = 440 * Math.pow(2, (NOTES[e.station] - 69) / 12); mix(modal([f, f * 2, f * 3.01], [0.6, 0.3, 0.15], [0.5, 0.18, 0.08], 1.4), e.t + 0.06, 0.12, 0, 0.55); }
}
function trayThud(e) { mix(sweep(120, 55, 0.2, 0.05), e.t, 0.1, 0, 0.2); }
function slide(e) {
  // plate gliding on its rail + a soft mechanical latch
  const d = 0.42, b = biquad(noiseEnv(d, 9, d * 0.5), 'bp', 700, 0.8);
  for (let i = 0; i < b.length; i++) b[i] *= Math.sin(Math.PI * i / b.length) ** 1.5;
  mix(b, e.t, 0.14, 0, 0.15);
  mix(add(modal([2100, 4300], [0.02, 0.012], [0.5, 0.25], 0.06), biquad(noiseEnv(0.015, 0.003), 'hp', 3000), 0.5), e.t + 0.42, 0.16, 0, 0.12);
}
function release(e) { mix(add(modal([2800, 5600], [0.015, 0.01], [0.5, 0.2], 0.05), biquad(noiseEnv(0.012, 0.002), 'hp', 4000), 0.4), e.t + 0.01, 0.12, 0.05, 0.1); }
function whoosh(t, g, d = 0.35) { const w = biquad(noiseEnv(d, 9, d * 0.8), 'bp', 1300, 0.7); for (let i = 0; i < w.length; i++) w[i] *= Math.pow(Math.sin(Math.PI * i / w.length), 2); mix(w, t - d * 0.6, g, 0, 0.3); }
function pluckPad(end) {
  // soft lo-fi bed: gentle chord pads + a quiet plucked pattern
  const chords = [[60, 64, 67, 71], [57, 60, 64, 67], [53, 57, 60, 64], [55, 59, 62, 65]];
  const bar = 2.4;
  for (let k = 0; k * bar < end; k++) {
    const t0 = k * bar, d = Math.min(bar + 0.5, end - t0 + 0.3), ch = chords[k % 4];
    const b = new Float32Array(len(d));
    for (const m of ch) { let ph = rnd() * TAU; const f = 440 * Math.pow(2, (m - 12 - 69) / 12); for (let i = 0; i < b.length; i++) { const tt = i / SR; ph += TAU * f / SR; b[i] += Math.sin(ph) * Math.min(1, tt / 0.5) * Math.min(1, (d - tt) / 0.5) * 0.04; } }
    mix(biquad(b, 'lp', 900), t0, 0.5, 0, 0.5);
    for (let q = 0; q < 4; q++) { const tb = t0 + q * bar / 4; if (tb >= end) break; const f = 440 * Math.pow(2, (ch[q % 4] - 69) / 12); mix(modal([f], [0.25], [0.5], 0.5), tb, 0.03, q % 2 ? 0.25 : -0.25, 0.5); }
  }
}

// ---------- assemble ----------
const end = events.find((e) => e.type === 'end').t;
pluckPad(end);
for (const e of events) {
  if (e.type === 'contact') tap(e);
  else if (e.type === 'enter') slideIn(e);
  else if (e.type === 'through') through(e);
  else if (e.type === 'tray') trayThud(e);
  else if (e.type === 'slide') slide(e);
  else if (e.type === 'release') release(e);
  else if (e.type === 'cut') whoosh(e.t, 0.22);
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
