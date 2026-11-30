// Procedural sound design for the doubling-ball Short, generated from the
// edit/physics event list so every bounce, doubling cue and cut is in sync.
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
function subBoom(t, g, dur = 1.6, f0 = 70, f1 = 30) {
  mix(sweep(f0, f1, dur, dur * 0.45, 0.004), t, g, 0, 0.3);
  mix(biquad(noiseEnv(0.5, 0.09), 'lp', 900), t, g * 0.5, 0, 0.35);
}
function bounce(e) {
  const lv = e.level, pf = Math.max(0.55, Math.pow(Math.min(1, e.rate || 1), 0.2));
  const base = 420 / Math.pow(2, (lv - 1) * 0.55) * pf;
  // rubbery "boing": pitch-bent sine with wobble
  const d = 0.35 + lv * 0.08, b = new Float32Array(len(d)); let ph = 0;
  for (let i = 0; i < b.length; i++) { const t = i / SR; const f = base * (1 + 0.6 * Math.exp(-t * 30)) * (1 + 0.04 * Math.sin(t * 60)); ph += TAU * f / SR; b[i] = Math.sin(ph) * Math.exp(-t / (0.08 + lv * 0.03)) * Math.min(1, t * 3000); }
  mix(b, e.t, 0.35, 0, 0.15);
  mix(biquad(noiseEnv(0.06, 0.01), 'bp', 1800 * pf, 1), e.t, 0.25 - lv * 0.025, 0, 0.1);
  // body thud, deeper and heavier every level
  mix(sweep(150 / (1 + lv * 0.35), 38, 0.5 + lv * 0.2, 0.1 + lv * 0.06), e.t, 0.25 + lv * 0.11, 0, 0.25);
  if (lv >= 3) subBoom(e.t, 0.12 * (lv - 2), 0.8 + lv * 0.2, 80 - lv * 5, 28);
  if (lv >= 4) mix(biquad(noiseEnv(0.9, 0.2 + lv * 0.05, 0.005), 'lp', 600), e.t, 0.08 * lv, 0, 0.4);
}
function growCue(e) {
  // ascending power-up: one step higher every doubling
  const notes = [0, 72, 74, 76, 79, 81, 84];
  const f = 440 * Math.pow(2, (notes[e.level] - 69) / 12);
  const d = 0.32, b = new Float32Array(len(d)); let ph = 0, ph2 = 0;
  for (let i = 0; i < b.length; i++) { const t = i / SR; const k = Math.min(1, t / 0.12); const ff = f * (0.5 + 0.5 * k * k); ph += TAU * ff / SR; ph2 += TAU * ff * 2.01 / SR; b[i] = (Math.sin(ph) + 0.35 * Math.sin(ph2)) * Math.min(1, t / 0.01) * Math.exp(-Math.max(0, t - 0.12) / 0.08); }
  mix(b, e.t + 0.01, 0.22, 0, 0.45);
  for (let k = 0; k < 3; k++) mix(modal([f * 2 * (1 + k * 0.5)], [0.15], [0.5], 0.4), e.t + 0.1 + k * 0.045, 0.06, (k - 1) * 0.5, 0.6);
}
function finalImpact(t, g = 1) {
  subBoom(t, 1.0 * g, 2.8, 60, 24);
  mix(biquad(noiseEnv(1.6, 0.35, 0.002), 'lp', 2200), t, 0.75 * g, 0, 0.5);
  mix(sweep(120, 35, 1.2, 0.25), t, 0.8 * g, 0, 0.3);
  for (let k = 0; k < 30; k++) mix(biquad(noiseEnv(0.06, 0.012), 'bp', 300 + rnd() * 1600, 1.4), t + 0.05 + rnd() * 1.2, 0.18 * g, (rnd() - 0.5) * 1.4, 0.3);
}
function whoosh(t, g = 0.25, d = 0.28) {
  const w = biquad(noiseEnv(d, 9, d * 0.8), 'bp', 1400, 0.7);
  for (let i = 0; i < w.length; i++) w[i] *= Math.pow(Math.sin(Math.PI * i / w.length), 2);
  mix(w, t - d * 0.7, g, 0, 0.2);
}
function propHit(e) { mix(modal([600 + rnd() * 500, 1500 + rnd() * 700], [0.03, 0.02], [0.5, 0.3], 0.08), e.t, Math.min(0.12, 0.02 * e.speed), (rnd() - 0.5) * 1.2, 0.2); }
function freezeHit(t) {
  mix(modal([1320, 1980, 2640], [1.4, 1.0, 0.7], [0.3, 0.2, 0.1], 2), t, 0.25, 0, 0.6);
  mix(biquad(noiseEnv(0.25, 0.05), 'hp', 3000), t, 0.3, 0, 0.5);
}

// ---------- music: 128 BPM beat that builds with each level ----------
const fin = events.find((e) => e.type === 'impact' && e.final && !e.hook);
const freeze = events.find((e) => e.type === 'freeze');
const firstCut = events.find((e) => e.type === 'cut' && e.big);
const silenceAt = fin.t - 0.5;
function music() {
  const bpm = 128, beat = 60 / bpm, t0 = firstCut.t;
  const levelAt = (t) => { let lv = 0; for (const e of events) if (e.type === 'impact' && !e.hook && e.t <= t) lv = e.level; return lv; };
  const bassNotes = [45, 45, 48, 43];
  for (let k = 0; ; k++) {
    const t = t0 + k * beat; if (t >= silenceAt - 0.02) break;
    const lv = levelAt(t), bar = Math.floor(k / 4);
    mix(sweep(130, 42, 0.3, 0.09, 0.002), t, 0.32 + 0.03 * lv, 0, 0.05);           // kick
    if (k % 2 === 1) mix(biquad(noiseEnv(0.15, 0.04), 'bp', 1600, 0.8), t, 0.16 + 0.02 * lv, 0, 0.3); // clap
    for (const h of [0.5]) if (t + h * beat < silenceAt) mix(biquad(noiseEnv(0.04, 0.008), 'hp', 7500), t + h * beat, 0.08, 0.25, 0.1);
    if (lv >= 2) mix(biquad(noiseEnv(0.03, 0.006), 'hp', 9000), t + 0.25 * beat, 0.05, -0.3, 0.1);
    // bass
    const f = 440 * Math.pow(2, (bassNotes[bar % 4] - 69) / 12);
    const d = Math.min(beat * 0.9, silenceAt - t);
    if (d > 0.02) { const b = new Float32Array(len(d)); let ph = 0; for (let i = 0; i < b.length; i++) { const tt = i / SR; ph += TAU * f / SR; b[i] = (Math.sin(ph) + 0.3 * Math.sin(2 * ph)) * Math.min(1, tt / 0.01) * Math.exp(-tt / 0.25); } mix(biquad(b, 'lp', 500 + 200 * lv), t + 0.02, 0.14 + 0.02 * lv, 0, 0.05); }
  }
  // riser into the final fall
  const r0 = fin.t - 3.2, rd = 2.7, rb = biquad(noiseEnv(rd, 99, rd * 0.95), 'bp', 1500, 0.5);
  for (let i = 0; i < rb.length; i++) rb[i] *= Math.pow(i / rb.length, 2.2);
  mix(rb, r0, 0.35, 0, 0.4);
}

// ---------- assemble ----------
music();
for (const e of events) {
  if (e.type === 'impact') {
    if (e.final) finalImpact(e.t, e.hook ? 0.85 : 1);
    else { bounce(e); growCue(e); }
  } else if (e.type === 'cut') whoosh(e.t, e.big ? 0.5 : 0.16, e.big ? 0.45 : 0.25);
  else if (e.type === 'prop') propHit(e);
  else if (e.type === 'freeze') freezeHit(e.t);
}
// brief silence right before the final impact (everything except the hit itself)
{
  const a = Math.round((silenceAt) * SR), b = Math.round(fin.t * SR);
  for (let i = a; i < b && i < N; i++) { const k = Math.max(0.03, 1 - (i - a) / (0.06 * SR)); L[i] *= k; Rr[i] *= k; SEND[i] *= k; }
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
