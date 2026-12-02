// Procedural sound design for the metal-ball-vs-trampoline Short, generated from the
// simulation's own contact / spring-snap / floor events, so every sound lands on
// the actual collision.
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
const pfOf = (rate) => clamp(Math.pow(Math.min(1, rate || 1), 0.28), 0.38, 1);
function subBoom(t, g, dur = 1.6, f0 = 70, f1 = 30) {
  mix(sweep(f0, f1, dur, dur * 0.45, 0.004), t, g, 0, 0.3);
  mix(biquad(noiseEnv(0.5, 0.09), 'lp', 900), t, g * 0.5, 0, 0.35);
}
// deep metallic impact of the hollow steel ball on the mat
function contact(e) {
  const pf = pfOf(e.rate), st = 1 / pf, mk = Math.log10(e.mass / 100); // 0..1
  const g = 0.35 + 0.35 * mk;
  const f0 = 300 * pf * (1 - 0.25 * mk);
  mix(modal([f0, f0 * 2.41, f0 * 3.93, f0 * 5.8], [0.9 * st, 0.6 * st, 0.4 * st, 0.25 * st], [0.4, 0.3, 0.2, 0.1], 1.8 * st), e.t, g * 0.55, 0, 0.35);
  mix(sweep(95 * pf, 38, 0.6 * st, 0.16 * st), e.t, g, 0, 0.25);                 // fabric thump
  mix(biquad(noiseEnv(0.2 * st, 0.05 * st), 'lp', 1200 * pf), e.t, g * 0.5, 0, 0.3);
  subBoom(e.t, 0.25 + 0.4 * mk, 1.2 * st, 60 * pf + 10, 26);
}
// fabric stretch + spring tension while the mat is loaded (contact -> deepest point -> leave)
function stretch(t0, t1, mass, rate) {
  const d = Math.max(0.1, t1 - t0), pf = pfOf(rate), mk = Math.log10(mass / 100);
  const n = biquad(noiseEnv(d, 99, d * 0.6), 'bp', 380 * pf, 1.4);
  for (let i = 0; i < n.length; i++) n[i] *= Math.sin(Math.PI * i / n.length);
  mix(n, t0, 0.35 + 0.25 * mk, 0, 0.2);
  // creak: slow pulse train through a resonant band
  const b = new Float32Array(len(d)); let ph = 0;
  for (let i = 0; i < b.length; i++) { const tt = i / SR; ph += TAU * (35 * pf + 25 * Math.sin(Math.PI * tt / d)) / SR; b[i] = Math.pow(Math.max(0, Math.sin(ph)), 12) * Math.sin(Math.PI * tt / d); }
  mix(biquad(b, 'bp', 900 * pf, 3), t0, 0.5 + 0.3 * mk, 0, 0.25);
  // spring choir: many coil springs ringing slightly detuned
  for (let k = 0; k < 6; k++) {
    const f = (520 + 60 * k + rnd() * 30) * pf;
    const s = new Float32Array(len(d + 0.4)); let p2 = rnd() * TAU;
    for (let i = 0; i < s.length; i++) { const tt = i / SR; p2 += TAU * f * (1 + 0.02 * Math.sin(tt * 9)) / SR; s[i] = Math.sin(p2) * Math.min(1, tt / 0.05) * Math.exp(-Math.max(0, tt - d) / 0.12) * 0.5; }
    mix(s, t0, 0.04 + 0.02 * mk, (k - 2.5) / 3, 0.4);
  }
}
// rebound: springs release their energy
function rebound(e) {
  const pf = pfOf(e.rate);
  const d = 0.5 / pf, b = new Float32Array(len(d)); let ph = 0;
  for (let i = 0; i < b.length; i++) { const tt = i / SR; const f = (180 + 260 * (1 - Math.exp(-tt * 9))) * pf; ph += TAU * f / SR; b[i] = Math.sin(ph) * Math.exp(-tt / (0.12 / pf)) * Math.min(1, tt * 400); }
  mix(b, e.t, 0.22, 0, 0.3);
  const w = biquad(noiseEnv(0.35 / pf, 0.12 / pf, 0.03), 'bp', 900 * pf, 0.8);
  mix(w, e.t, 0.12, 0, 0.2);
}
function snap(e) {
  const pf = pfOf(e.rate), st = 1 / pf;
  mix(biquad(noiseEnv(0.03 * st, 0.004 * st), 'hp', 2500 * pf), e.t, 0.28, (rnd() - 0.5) * 1.6, 0.3);
  const f = (1400 + rnd() * 900) * pf;
  mix(modal([f, f * 2.7, f * 0.48], [0.12 * st, 0.06 * st, 0.2 * st], [0.4, 0.2, 0.3], 0.5 * st), e.t, 0.12, (rnd() - 0.5) * 1.6, 0.45);
}
function floorHit(e) {
  const pf = pfOf(e.rate), st = 1 / pf;
  if (e.speed < 2) { mix(sweep(90, 40, 0.4, 0.1), e.t, 0.25 * e.speed / 2, 0, 0.3); return; }
  subBoom(e.t, 1.0, 2.6, 55, 22);
  mix(biquad(noiseEnv(1.2 * st, 0.3 * st, 0.002), 'lp', 1800 * pf), e.t, 0.7, 0, 0.5);
  mix(modal([210 * pf, 505 * pf, 830 * pf], [1.4 * st, 0.9 * st, 0.6 * st], [0.5, 0.3, 0.2], 2.5 * st), e.t, 0.45, 0, 0.5);
  for (let k = 0; k < 18; k++) mix(biquad(noiseEnv(0.05, 0.01), 'bp', 400 + rnd() * 1800, 1.5), e.t + rnd() * 0.9, 0.1, (rnd() - 0.5) * 1.4, 0.3);
}
function winch(e) {
  const d = e.dur, b = new Float32Array(len(d)); let ph = 0;
  for (let i = 0; i < b.length; i++) { const tt = i / SR; const f = 95 + 40 * Math.min(1, tt / 0.3); ph += TAU * f / SR; b[i] = (Math.sin(ph) + 0.5 * Math.sin(2 * ph) + 0.25 * Math.sign(Math.sin(3 * ph))) * Math.min(1, tt / 0.08) * Math.min(1, (d - tt) / 0.15); }
  mix(biquad(b, 'lp', 1400), e.t, 0.07, 0, 0.1);
}
function release(e) {
  mix(biquad(noiseEnv(0.025, 0.004), 'hp', 2500), e.t, 0.4, 0, 0.2);
  mix(sweep(160, 60, 0.25, 0.06), e.t, 0.35, 0, 0.2);
  const b = new Float32Array(len(0.2)); let ph = 0;
  for (let i = 0; i < b.length; i++) { const tt = i / SR; ph += TAU * (120 - 300 * tt) / SR; b[i] = Math.sign(Math.sin(ph)) * Math.exp(-tt / 0.05); }
  mix(biquad(b, 'lp', 1200), e.t, 0.06, 0, 0.2);
}
function swish(t, g = 0.12) {
  const d = 0.35, w = biquad(noiseEnv(d, 9, d * 0.8), 'bp', 1100, 0.7);
  for (let i = 0; i < w.length; i++) w[i] *= Math.pow(Math.sin(Math.PI * i / w.length), 2);
  mix(w, t - d * 0.6, g, 0, 0.3);
}

// ---------- subtle music: slow pad + soft pulse ----------
function music(end) {
  const chords = [[50, 57, 62, 65], [46, 53, 58, 62], [48, 55, 60, 64], [45, 52, 57, 61]]; // Dm Bb C A
  const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
  const bar = 2.4;
  for (let k = 0; k * bar < end; k++) {
    const t0 = k * bar, d = Math.min(bar + 0.5, end - t0 + 0.4);
    const b = new Float32Array(len(d));
    for (const m of chords[k % 4]) { let ph = rnd() * TAU; const f = mtof(m); for (let i = 0; i < b.length; i++) { const tt = i / SR; ph += TAU * f / SR; b[i] += (Math.sin(ph) + 0.2 * Math.sin(2 * ph)) * Math.min(1, tt / 0.6) * Math.min(1, (d - tt) / 0.6) * 0.05; } }
    mix(biquad(b, 'lp', 1100), t0, 0.5, 0, 0.6);
    for (let q = 0; q < 4; q++) { const tb = t0 + q * bar / 4; if (tb < end) mix(sweep(80, 45, 0.25, 0.08), tb, 0.08 + 0.04 * Math.min(1, t0 / 15), 0, 0.05); }
  }
}

// ---------- assemble ----------
const end = events.find((e) => e.type === 'end').t;
const firstFloor = events.find((e) => e.type === 'floor' && e.speed > 2);
music(firstFloor ? firstFloor.t - 0.05 : end);
// pair contacts with the following leave/bottom for the stretch sounds (per shot run)
const contacts = events.filter((e) => e.type === 'contact');
for (const c of contacts) {
  // skip micro re-contacts within 30 ms of sim time
  if (contacts.some((o) => o !== c && o.exp === c.exp && Math.abs(o.t - c.t) < 0.08 && o.t < c.t)) continue;
  contact(c);
  const lv = events.find((e) => e.type === 'leave' && e.exp === c.exp && e.t > c.t + 0.02);
  const fl = events.find((e) => e.type === 'floor' && e.exp === c.exp && e.t > c.t);
  const t1 = Math.min(lv ? lv.t : c.t + 1.5, fl ? fl.t : 1e9, events.find((e) => e.type === 'cut' && e.t > c.t)?.t ?? 1e9);
  stretch(c.t, t1, c.mass, c.rate);
  if (lv && lv.t <= t1 + 1e-6 && lv.vy > 1) rebound(lv);
}
for (const e of events) {
  if (e.type === 'snap') snap(e);
  else if (e.type === 'floor') floorHit(e);
  else if (e.type === 'lift') winch(e);
  else if (e.type === 'release') release(e);
  else if (e.type === 'cut' && e.xfade) swish(e.t, 0.14);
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
