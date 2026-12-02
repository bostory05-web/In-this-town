// Procedural sound design for the water-100x Short, generated from the
// simulation's own impact / floor-momentum / prop / tile events, so every sound
// lands on the actual collision.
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
const lgN = (N) => Math.log10(N) / 2; // 0 (1x) .. 1 (100x)
function subBoom(t, g, dur = 1.6, f0 = 70, f1 = 30) {
  mix(sweep(f0, f1, dur, dur * 0.45, 0.004), t, g, 0, 0.3);
  mix(biquad(noiseEnv(0.6, 0.12), 'lp', 700), t, g * 0.5, 0, 0.35);
}
// first contact of the water mass with the floor
function waterImpact(e) {
  const k = lgN(e.N), pf = pfOf(e.rate), st = 1 / pf;
  // bright splash crack -> darker and longer as the liquid gets heavier
  mix(biquad(noiseEnv(0.9 * st, (0.16 + 0.2 * k) * st, 0.003), 'bp', (2600 - 1700 * k) * pf, 0.6), e.t, 0.55 + 0.2 * k, 0, 0.4);
  mix(biquad(noiseEnv(1.4 * st, (0.3 + 0.3 * k) * st, 0.01), 'lp', (1400 - 800 * k) * pf), e.t, 0.35 + 0.35 * k, 0, 0.5);
  subBoom(e.t, 0.2 + 0.85 * k, (1.2 + 1.6 * k) * st, (75 - 30 * k) * pf + 10, 22);
  if (k > 0.6) mix(sweep(140 * pf, 30, 2.5 * st, 0.6 * st), e.t, 0.5 * k, 0, 0.4);
}
// continuous flow / splash bed driven by the momentum the liquid delivers to the floor
function flowBed(envs) {
  const byStage = new Map();
  for (const e of envs) { if (!byStage.has(e.stage)) byStage.set(e.stage, []); byStage.get(e.stage).push(e); }
  for (const [stg, list] of byStage) {
    const N = list[0].N, k = lgN(N);
    const t0 = list[0].t, t1 = list[list.length - 1].t + 1 / 30;
    const n = len(t1 - t0);
    const env = new Float32Array(n);
    for (let i = 0; i < list.length; i++) {
      const flow = list[i].floor / N;           // kg·m/s per frame of "water-equivalent" flow
      const g = clamp(Math.log10(1 + flow) / 2.6, 0, 1);
      const a = Math.round((list[i].t - t0) * SR), b = Math.min(n, a + len(1 / 30));
      for (let j = a; j < b; j++) env[j] = g;
    }
    // smooth the envelope
    let y = 0; for (let j = 0; j < n; j++) { y += (env[j] - y) * 0.0015; env[j] = y; }
    const noise1 = new Float32Array(n), noise2 = new Float32Array(n);
    for (let j = 0; j < n; j++) { noise1[j] = noise() * env[j]; noise2[j] = noise() * env[j]; }
    mix(biquad(biquad(noise1, 'bp', 1900 - 900 * k, 0.5), 'lp', 5000), t0, 0.5, -0.2, 0.3);
    mix(biquad(noise2, 'lp', 450 - 250 * k), t0, 0.35 + 0.5 * k, 0.2, 0.3);
  }
}
function droplets(e) {
  const c = Math.min(14, e.fast), pf = pfOf(e.rate);
  for (let i = 0; i < c; i++) {
    const f = (900 + rnd() * 2600) * pf * (1 - 0.35 * lgN(e.N));
    const b = new Float32Array(len(0.05)); let ph = 0;
    for (let j = 0; j < b.length; j++) { const tt = j / SR; ph += TAU * f * (1 + 2 * Math.exp(-tt * 120)) / SR; b[j] = Math.sin(ph) * Math.exp(-tt / 0.012); }
    mix(b, e.t + rnd() / 30, 0.05 + 0.03 * lgN(e.N), (rnd() - 0.5) * 1.4, 0.3);
  }
}
const PROP_SOUND = { crate: 'wood', crate2a: 'wood', crate2b: 'wood', bin: 'plastic', cone: 'plastic', concrete: 'stone', steel: 'metal' };
function propSound(t, prop, g, pf = 1) {
  const kind = PROP_SOUND[prop] || (prop.startsWith('shard') ? 'tile' : 'wood');
  const st = 1 / pf;
  if (kind === 'wood') mix(add(modal([210 * pf, 560 * pf, 1100 * pf], [0.08 * st, 0.05 * st, 0.03 * st], [0.6, 0.4, 0.2], 0.3 * st), biquad(noiseEnv(0.06, 0.012), 'bp', 900 * pf, 1)), t, g, (rnd() - 0.5), 0.25);
  else if (kind === 'plastic') mix(add(sweep(260 * pf, 140 * pf, 0.15 * st, 0.04 * st), biquad(noiseEnv(0.05, 0.01), 'bp', 1600 * pf, 1.2), 0.6), t, g * 0.8, (rnd() - 0.5), 0.2);
  else if (kind === 'stone') mix(add(sweep(120 * pf, 50, 0.3 * st, 0.07 * st), biquad(noiseEnv(0.25 * st, 0.05 * st), 'lp', 900 * pf), 0.8), t, g * 1.1, (rnd() - 0.5), 0.3);
  else if (kind === 'metal') mix(add(modal([480 * pf, 1290 * pf, 2380 * pf, 3700 * pf], [0.9 * st, 0.6 * st, 0.4 * st, 0.25 * st], [0.5, 0.35, 0.2, 0.12], 1.5 * st), sweep(110 * pf, 45, 0.3 * st, 0.08 * st), 0.8), t, g, (rnd() - 0.5), 0.4);
  else mix(add(modal([2400 * pf, 4100 * pf], [0.06, 0.04], [0.5, 0.3], 0.15), biquad(noiseEnv(0.04, 0.008), 'hp', 2500), 0.6), t, g * 0.7, (rnd() - 0.5), 0.3);
}
function crack(e) {
  const pf = pfOf(e.rate), st = 1 / pf;
  mix(biquad(noiseEnv(0.05 * st, 0.008 * st, 0.001), 'hp', 1800 * pf), e.t, 0.5, (rnd() - 0.5) * 0.6, 0.35);
  mix(modal([1700 * pf, 3300 * pf], [0.05 * st, 0.03 * st], [0.4, 0.2], 0.2 * st), e.t, 0.25, 0, 0.35);
}
function shatter(e) {
  const pf = pfOf(e.rate), st = 1 / pf;
  mix(biquad(noiseEnv(0.5 * st, 0.12 * st, 0.001), 'hp', 1500 * pf), e.t, 0.6, (rnd() - 0.5) * 0.6, 0.45);
  for (let i = 0; i < 22; i++) mix(modal([(2200 + rnd() * 3000) * pf], [0.04 * st], [0.5], 0.12 * st), e.t + Math.pow(rnd(), 1.6) * 0.6 * st, 0.1, (rnd() - 0.5) * 1.2, 0.4);
  subBoom(e.t, 0.35, 1.0 * st, 80, 30);
}
// stage change: soft whoosh + a low "drop" that gets heavier every stage
function stageCue(e) {
  const k = lgN(e.N);
  const w = biquad(noiseEnv(0.5, 9, 0.4), 'bp', 900, 0.6);
  for (let i = 0; i < w.length; i++) w[i] *= Math.pow(Math.sin(Math.PI * i / w.length), 2);
  mix(w, e.t - 0.3, 0.18, 0, 0.3);
  mix(sweep(90 - 30 * k, 32, 1.2, 0.35, 0.02), e.t, 0.3 + 0.25 * k, 0, 0.3);
}
function fallRoar(t0, N) {
  // the falling column (air rush) before it lands
  const d = 0.5, b = biquad(noiseEnv(d, 9, 0.02), 'bp', 700 - 200 * lgN(N), 0.7);
  for (let i = 0; i < b.length; i++) b[i] *= Math.min(1, i / (0.4 * b.length + 1)) * (1 - i / b.length * 0.3);
  mix(b, t0, 0.18, 0, 0.2);
}
function music(end) {
  const chords = [[45, 52, 57, 60], [41, 48, 53, 57], [43, 50, 55, 59], [40, 47, 52, 55]]; // Am F G Em
  const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
  const bar = 2.8;
  for (let k = 0; k * bar < end; k++) {
    const t0 = k * bar, d = Math.min(bar + 0.6, end - t0 + 0.3);
    const b = new Float32Array(len(d));
    for (const m of chords[k % 4]) { let ph = rnd() * TAU; const f = mtof(m); for (let i = 0; i < b.length; i++) { const tt = i / SR; ph += TAU * f / SR; b[i] += (Math.sin(ph) + 0.25 * Math.sin(2 * ph)) * Math.min(1, tt / 0.7) * Math.min(1, (d - tt) / 0.7) * 0.045; } }
    mix(biquad(b, 'lp', 900 + 60 * k), t0, 0.5, 0, 0.6);
  }
}

// ---------- assemble ----------
const end = events.find((e) => e.type === 'end').t;
music(end);
flowBed(events.filter((e) => e.type === 'env'));
const stageStarts = [0];
for (const e of events) {
  if (e.type === 'impact') waterImpact(e);
  else if (e.type === 'env') { if (e.fast > 0) droplets(e); }
  else if (e.type === 'hit') propSound(e.t, e.prop, clamp(0.12 + 0.12 * Math.log2(1 + e.dv), 0.1, 0.7), pfOf(e.rate));
  else if (e.type === 'thud' && !e.prop.startsWith('shard')) propSound(e.t, e.prop, clamp(0.06 * e.speed, 0.05, 0.5), pfOf(e.rate));
  else if (e.type === 'thud') { if (rnd() < 0.35) propSound(e.t, e.prop, clamp(0.03 * e.speed, 0.03, 0.25), pfOf(e.rate)); }
  else if (e.type === 'crack') crack(e);
  else if (e.type === 'shatter') shatter(e);
  else if (e.type === 'xfade') stageCue(e);
}
// falling column at the start of every stage
for (const e of events.filter((x) => x.type === 'impact')) fallRoar(Math.max(0, e.t - 0.45), e.N);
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
