// Procedural sound design, generated from the physics event log so every
// impact, break, release and gravity change is sample-accurately in sync.
// All sounds are synthesized here (original audio, no samples).
//
// usage: node audio/synth.mjs events.json out.wav durationSeconds [offsetSeconds]
import fs from 'fs';

const [, , evPath, outPath, durArg, offArg] = process.argv;
const SR = 48000;
const DUR = +durArg || 40;
const OFF = +offArg || 0;
const N = Math.ceil(DUR * SR);
const L = new Float32Array(N), Rr = new Float32Array(N), SEND = new Float32Array(N);
const events = JSON.parse(fs.readFileSync(evPath, 'utf8')).map((e) => ({ ...e, t: e.t - OFF }));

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

// ---------- sound objects ----------
function subBoom(t, g, dur = 1.6) {
  mix(sweep(70, 30, dur, dur * 0.45, 0.004), t, g, 0, 0.35);
  mix(biquad(noiseEnv(0.5, 0.09), 'lp', 900), t, g * 0.6, 0, 0.4);
}
function impactSound(e) {
  const E = Math.max(1, e.energy);
  const I = clamp((Math.log10(E) - 1) / 4.6, 0, 1);
  let g = (0.05 + 0.55 * Math.pow(I, 1.4)) * (e.frag ? 0.45 : 1);
  const pf = clamp(Math.pow(e.ts || 1, 0.22), 0.45, 1); // slow-motion: lower + longer
  const st = 1 / pf;
  let b;
  switch (e.mat) {
    case 'rubber':
      b = add(sweep(170 * pf, 55 * pf, 0.35 * st, 0.09 * st), modal([420 * pf, 1010 * pf], [0.035 * st, 0.02 * st], [0.5, 0.2], 0.15 * st), 1);
      b = add(b, biquad(noiseEnv(0.05, 0.008), 'bp', 2400 * pf, 1.2), 0.25); break;
    case 'tennis':
      b = add(sweep(260 * pf, 120 * pf, 0.2 * st, 0.05 * st), biquad(noiseEnv(0.06, 0.01), 'bp', 1700 * pf, 1.5), 0.6); break;
    case 'steel': {
      const f0 = 640 * pf;
      b = modal([f0, f0 * 2.76, f0 * 5.4, f0 * 8.93, f0 * 13.3], [0.9 * st, 0.6 * st, 0.35 * st, 0.2 * st, 0.1 * st], [0.5, 0.35, 0.25, 0.15, 0.1], 1.6 * st);
      b = add(b, biquad(noiseEnv(0.08, 0.012), 'hp', 2500), 0.5);
      b = add(b, sweep(110 * pf, 45 * pf, 0.4 * st, 0.12 * st), 0.9); g *= 0.8; break;
    }
    case 'wood':
      b = add(modal([230 * pf, 590 * pf, 1150 * pf], [0.08 * st, 0.05 * st, 0.03 * st], [0.6, 0.4, 0.2], 0.3 * st), biquad(noiseEnv(0.08, 0.015), 'bp', 900 * pf, 1.1), 0.7); break;
    case 'glass':
      b = add(modal([2100 * pf, 3950 * pf, 5600 * pf, 7700 * pf], [0.25 * st, 0.18 * st, 0.12 * st, 0.08 * st], [0.4, 0.3, 0.2, 0.15], 0.6 * st), biquad(noiseEnv(0.05, 0.006), 'hp', 3000), 0.4); g *= 0.7; break;
    case 'concrete':
    default:
      b = add(sweep(120 * pf, 50 * pf, 0.35 * st, 0.08 * st), biquad(noiseEnv(0.3 * st, 0.05 * st), 'lp', 700 * pf), 0.9); break;
  }
  mix(b, e.t, g, e.pan * 0.7, 0.18 + 0.2 * I);
  if (E > 2e4 && !e.frag) subBoom(e.t, clamp((Math.log10(E) - 4.3) * 0.45, 0.1, 0.7), 1.2 * st);
}
function breakSound(e) {
  const pf = clamp(Math.pow(e.ts || 1, 0.22), 0.45, 1), st = 1 / pf, pan = e.pan * 0.7;
  if (e.mat === 'glass') {
    mix(biquad(noiseEnv(0.6 * st, 0.12 * st), 'hp', 2800), e.t, 0.45, pan, 0.4);
    for (let k = 0; k < 40; k++) {
      const dt = Math.pow(rnd(), 1.8) * 0.8 * st, f = (2500 + rnd() * 6000) * pf;
      mix(modal([f, f * 1.7], [0.05 * st, 0.03 * st], [0.5, 0.3], 0.2 * st), e.t + dt, 0.12 * (1 - dt / (0.9 * st)), pan + (rnd() - 0.5) * 0.6, 0.5);
    }
  } else if (e.mat === 'wood') {
    mix(biquad(noiseEnv(0.15, 0.03), 'bp', 1400 * pf, 0.9), e.t, 0.7, pan, 0.3);
    for (let k = 0; k < 18; k++) mix(biquad(noiseEnv(0.03, 0.006), 'bp', (600 + rnd() * 2400) * pf, 2), e.t + rnd() * 0.5 * st, 0.25, pan + (rnd() - 0.5) * 0.5, 0.3);
    mix(modal([180 * pf, 410 * pf], [0.1 * st, 0.06 * st], [0.6, 0.3], 0.4 * st), e.t, 0.5, pan, 0.3);
  } else {
    mix(biquad(noiseEnv(1.0 * st, 0.25 * st), 'lp', 900 * pf), e.t, 0.8, pan, 0.4);
    for (let k = 0; k < 25; k++) mix(biquad(noiseEnv(0.05, 0.01), 'bp', (300 + rnd() * 1500) * pf, 1.5), e.t + rnd() * 0.9 * st, 0.2, pan + (rnd() - 0.5) * 0.6, 0.3);
  }
  subBoom(e.t, 0.45, 1.4 * st);
}
function gravityShift(e) {
  // whoosh into the cut, heavy mechanical clunk, servo whine rising with g
  const w = biquad(noiseEnv(0.45, 0.5, 0.35), 'bp', 900, 0.6);
  for (let i = 0; i < w.length; i++) w[i] *= Math.sin(Math.PI * i / w.length);
  mix(w, e.t - 0.38, 0.35, 0, 0.3);
  mix(add(biquad(noiseEnv(0.03, 0.004), 'hp', 1800), biquad(noiseEnv(0.03, 0.004), 'hp', 1800)), e.t, 0.5, 0, 0.2);
  mix(sweep(95, 50, 0.4, 0.08), e.t + 0.012, 0.8, 0, 0.3);
  mix(modal([1300, 2950], [0.05, 0.03], [0.4, 0.2], 0.15), e.t + 0.03, 0.3, 0, 0.3);
  // servo whine
  const d = 0.65, b = new Float32Array(len(d)); let ph = 0;
  const top = 180 * (1 + Math.log10(e.g) * 0.9);
  for (let i = 0; i < b.length; i++) { const t = i / SR; const f = 120 + (top - 120) * Math.min(1, t / 0.5); ph += TAU * f / SR; b[i] = (Math.sin(ph) + 0.4 * Math.sin(2 * ph) + 0.2 * Math.sin(3 * ph)) * Math.sin(Math.PI * t / d) * 0.5; }
  mix(biquad(b, 'lp', 2000), e.t + 0.05, 0.22, 0, 0.2);
}
function releaseClick(e) {
  mix(biquad(noiseEnv(0.02, 0.003), 'hp', 3000), e.t, 0.55, 0, 0.25);
  mix(biquad(noiseEnv(0.02, 0.003), 'hp', 2200), e.t + 0.018, 0.4, 0, 0.25);
  mix(sweep(140, 70, 0.15, 0.04), e.t, 0.5, 0, 0.2);
  // magnet power-down zap
  const b = new Float32Array(len(0.18)); let ph = 0;
  for (let i = 0; i < b.length; i++) { const t = i / SR; ph += TAU * (240 - 600 * t) / SR; b[i] = Math.sign(Math.sin(ph)) * Math.exp(-t / 0.05); }
  mix(biquad(b, 'lp', 1500), e.t, 0.1, 0, 0.2);
}
function slowWhoom(e, down = true) {
  const d = 0.9, b = new Float32Array(len(d)); let ph = 0;
  for (let i = 0; i < b.length; i++) { const t = i / SR; const f = down ? 160 * Math.exp(-t * 2.2) + 35 : 40 + 140 * t; ph += TAU * f / SR; b[i] = Math.sin(ph) * Math.sin(Math.PI * Math.min(1, t / d)) ; }
  mix(b, e.t - (down ? 0.05 : 0.4), down ? 0.45 : 0.2, 0, 0.4);
  const n = biquad(noiseEnv(d, 0.3, 0.1), 'lp', down ? 500 : 1500);
  mix(n, e.t - 0.05, 0.25, 0, 0.5);
}
function tick(e) {
  mix(modal([500 + e.g * 14], [0.03], [0.6], 0.08), e.t, 0.18, 0, 0.15);
  mix(biquad(noiseEnv(0.01, 0.002), 'hp', 4000), e.t, 0.25, 0, 0.1);
}
function freezeHit(e) {
  subBoom(e.t, 0.95, 2.6);
  mix(biquad(noiseEnv(0.8, 0.18), 'lp', 3000), e.t, 0.6, 0, 0.6);
  mix(modal([880, 1320, 1760, 2640], [2.4, 1.9, 1.5, 1.0], [0.25, 0.18, 0.12, 0.06], 5.5), e.t + 0.02, 0.32, 0, 0.7);
}

// ---------- music & ambience ----------
function music(freezeT, finaleRelease) {
  const bpm = 96, beat = 60 / bpm;
  const chords = [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]]; // Am F C G
  const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
  const barLen = beat * 4;
  const end = Math.min(DUR + OFF, freezeT);
  // pad: soft additive voices with slow attack; brighter as the video intensifies
  for (let bar = 0; bar * barLen < end; bar++) {
    const t0 = bar * barLen, ch = chords[bar % 4];
    const inten = clamp((t0 - 3) / 26, 0, 1);
    const d = Math.min(barLen + 0.6, end - t0 + 0.3);
    if (d <= 0) break;
    const b = new Float32Array(len(d));
    for (const m of [...ch, ch[0] - 12]) {
      const f = mtof(m);
      for (const det of [-0.12, 0.12]) {
        let ph = rnd() * TAU; const ff = f * Math.pow(2, det / 12 / 4);
        for (let i = 0; i < b.length; i++) {
          const t = i / SR; ph += TAU * ff / SR;
          const env = Math.min(1, t / 0.5) * Math.min(1, (d - t) / 0.5);
          b[i] += env * (Math.sin(ph) + (0.25 + 0.35 * inten) * Math.sin(2 * ph) + 0.15 * inten * Math.sin(3 * ph)) * 0.06;
        }
      }
    }
    mix(biquad(b, 'lp', 900 + 2500 * inten), t0 - OFF, 0.55, 0, 0.5);
    // bass pulse + kick from 8 s, hats from 17 s
    for (let k = 0; k < 4; k++) {
      const tb = t0 + k * beat;
      if (tb >= end) break;
      if (tb >= 8 - 0.01) mix(sweep(110, 45, 0.35, 0.12, 0.003), tb - OFF, 0.22 + 0.18 * inten, 0, 0.05);
      if (tb >= 17) {
        mix(biquad(noiseEnv(0.06, 0.012), 'hp', 7000), tb + beat / 2 - OFF, 0.12, 0.3, 0.1);
        mix(biquad(noiseEnv(0.04, 0.008), 'hp', 8000), tb + beat * 0.75 - OFF, 0.06, -0.3, 0.1);
      }
      if (tb >= 3 && tb < 8) mix(modal([mtof(ch[k % 3] + 12)], [0.25], [0.5], 0.6), tb - OFF, 0.06, k % 2 ? 0.3 : -0.3, 0.6);
    }
  }
  // tension drone rising 17 s → finale release
  {
    const a = 17, z = finaleRelease;
    const b = new Float32Array(len(z - a)); let p1 = 0, p2 = 0;
    for (let i = 0; i < b.length; i++) {
      const t = i / SR, x = t / (z - a);
      const f = 55 * Math.pow(2, x * 2.2);
      p1 += TAU * f / SR; p2 += TAU * f * 1.498 / SR;
      b[i] = (Math.sin(p1) + 0.5 * Math.sin(p2) + 0.3 * Math.sin(2 * p1)) * (0.25 + 0.75 * x * x) * Math.min(1, t / 1.5);
    }
    mix(biquad(b, 'lp', 1400), a - OFF, 0.16, 0, 0.3);
    // finale noise riser into the release
    const r0 = finaleRelease - 2.6, rb = biquad(noiseEnv(2.6, 99, 2.4), 'bp', 1200, 0.5);
    for (let i = 0; i < rb.length; i++) rb[i] *= Math.pow(i / rb.length, 2);
    mix(rb, r0 - OFF, 0.5, 0, 0.4);
  }
  // final resolve chord after the freeze
  {
    const t0 = freezeT + 1.2, d = 40 - t0;
    const b = new Float32Array(len(d));
    for (const m of [45, 52, 57, 60, 64, 69]) {
      let ph = 0; const f = mtof(m);
      for (let i = 0; i < b.length; i++) { const t = i / SR; ph += TAU * f / SR; b[i] += Math.sin(ph) * Math.min(1, t / 1.5) * Math.min(1, (d - t) / 1.2) * 0.07; }
    }
    mix(biquad(b, 'lp', 1800), t0 - OFF, 0.6, 0, 0.6);
  }
  // hook: rising swell into the first drop, and a cinematic hit at 0
  subBoom(0.0 - OFF, 0.5, 1.5);
  const hb = biquad(noiseEnv(1.0, 99, 0.9), 'bp', 1500, 0.7);
  for (let i = 0; i < hb.length; i++) hb[i] *= Math.pow(i / hb.length, 2);
  mix(hb, 0.05 - OFF, 0.3, 0, 0.4);
}
function ambience() {
  // lab room tone: mains hum + soft air
  let p = 0;
  const b = new Float32Array(N);
  for (let i = 0; i < N; i++) { p += TAU * 60 / SR; b[i] = (Math.sin(p) * 0.6 + Math.sin(2 * p) * 0.3) * 0.012 + noise() * 0.006; }
  const f = biquad(b, 'lp', 900);
  for (let i = 0; i < N; i++) { L[i] += f[i]; Rr[i] += f[i]; }
}

// ---------- assemble ----------
const freeze = events.find((e) => e.type === 'freeze');
const freezeT = freeze ? freeze.t + OFF : 1e9;
const fin = events.find((e) => e.type === 'release' && e.t + OFF > 29);
music(freezeT, fin ? fin.t + OFF : 31.4);
ambience();

// voice budget: thin dense impact clusters (keep loudest per 25 ms per material)
const impacts = events.filter((e) => e.type === 'impact').sort((a, b) => b.energy - a.energy);
const slots = new Map();
let used = 0;
for (const e of impacts) {
  const k = e.mat + ':' + Math.floor(e.t / 0.025);
  const c = slots.get(k) || 0;
  if (c >= 2) continue;
  slots.set(k, c + 1); used++;
  impactSound(e);
}
for (const e of events) {
  if (e.type === 'break') breakSound(e);
  else if (e.type === 'gravity') gravityShift(e);
  else if (e.type === 'release') releaseClick(e);
  else if (e.type === 'slow') slowWhoom(e, true);
  else if (e.type === 'fast') slowWhoom(e, false);
  else if (e.type === 'tick') tick(e);
  else if (e.type === 'freeze') freezeHit(e);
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

// master: tail fade, soft limiter, normalise
let peak = 0;
for (let i = 0; i < N; i++) { peak = Math.max(peak, Math.abs(L[i]), Math.abs(Rr[i])); }
const pre = 1.6 / Math.max(peak, 1e-6) * 0.9;
const fadeStart = (DUR + OFF > 39 ? 39.2 - OFF : DUR) * SR;
const pcm = Buffer.alloc(N * 4);
let outPeak = 0;
for (let i = 0; i < N; i++) {
  const f = i > fadeStart ? Math.max(0, 1 - (i - fadeStart) / (N - fadeStart)) : 1;
  const l = Math.tanh(L[i] * pre) * 0.94 * f, r = Math.tanh(Rr[i] * pre) * 0.94 * f;
  outPeak = Math.max(outPeak, Math.abs(l), Math.abs(r));
  pcm.writeInt16LE(Math.round(l * 32767), i * 4); pcm.writeInt16LE(Math.round(r * 32767), i * 4 + 2);
}
const hdr = Buffer.alloc(44);
hdr.write('RIFF', 0); hdr.writeUInt32LE(36 + pcm.length, 4); hdr.write('WAVE', 8); hdr.write('fmt ', 12);
hdr.writeUInt32LE(16, 16); hdr.writeUInt16LE(1, 20); hdr.writeUInt16LE(2, 22); hdr.writeUInt32LE(SR, 24);
hdr.writeUInt32LE(SR * 4, 28); hdr.writeUInt16LE(4, 32); hdr.writeUInt16LE(16, 34); hdr.write('data', 36); hdr.writeUInt32LE(pcm.length, 40);
fs.writeFileSync(outPath, Buffer.concat([hdr, pcm]));
console.log(`audio: ${events.length} events, ${used} impact voices, peak ${outPeak.toFixed(2)} -> ${outPath}`);
