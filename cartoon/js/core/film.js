// The film engine: a shot list on a timeline, a camera, the light "grade" and the film finish (grain, vignette, iris).
// An episode module exports { FPS, SHOTS: [{ name, dur, draw(ctx, lt, shot, t) , cues: [[lt, sound, opts]] }], MUSIC }.
import { frameBegin } from './ink.js';
import { hash, clamp } from './util.js';

// Frame size: vertical 1080x1920 by default; an episode can export SIZE = [1920, 1080] for horizontal (setSize).
export let W = 1080, H = 1920;
export function setSize(w, h) { W = w; H = h; }

// world → screen: (x, y) is the world point at the centre of frame, z the zoom; shake adds a small tremble.
export function camera(ctx, c, fn) {
  ctx.save();
  ctx.translate(W / 2, H / 2);
  if (c.rot) ctx.rotate(c.rot);
  ctx.scale(c.z, c.z);
  ctx.translate(-c.x + (c.sx || 0), -c.y + (c.sy || 0));
  fn(ctx);
  ctx.restore();
}
export function shake(t, amp, freq = 28) {
  if (!amp) return [0, 0];
  const k = Math.floor(t * freq);
  return [(hash(k * 1.3) - 0.5) * 2 * amp, (hash(k * 2.7 + 5) - 0.5) * 2 * amp];
}

// Light: multiply the whole frame by a tint (night blue, dawn gold), alpha 0..1
export function tint(ctx, color, a = 1) {
  if (a <= 0) return;
  ctx.save(); ctx.setTransform(ctx.__base); ctx.globalCompositeOperation = 'multiply'; ctx.globalAlpha = a;
  ctx.fillStyle = color; ctx.fillRect(0, 0, W, H); ctx.restore();
}
export function wash(ctx, color, a = 1, op = 'screen') {
  if (a <= 0) return;
  ctx.save(); ctx.setTransform(ctx.__base); ctx.globalCompositeOperation = op; ctx.globalAlpha = a;
  ctx.fillStyle = color; ctx.fillRect(0, 0, W, H); ctx.restore();
}
export function vignette(ctx, a = 0.35, color = '20,16,40') {
  ctx.save(); ctx.setTransform(ctx.__base);
  const g = ctx.createRadialGradient(W / 2, H * 0.48, H * 0.32, W / 2, H * 0.5, H * 0.72);
  g.addColorStop(0, `rgba(${color},0)`); g.addColorStop(1, `rgba(${color},${a})`);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); ctx.restore();
}
// Classic cartoon iris: everything outside a circle at (x, y) screen px, radius r, goes black.
export function iris(ctx, x, y, r) {
  ctx.save(); ctx.setTransform(ctx.__base);
  ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.arc(x, y, Math.max(0, r), 0, Math.PI * 2, true);
  ctx.fillStyle = '#0b0710'; ctx.fill('evenodd');
  if (r > 0) { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.lineWidth = 6; ctx.strokeStyle = '#0b0710'; ctx.stroke(); }
  ctx.restore();
}
export function flash(ctx, color, a) { wash(ctx, color, a, 'source-over'); }

// Paper grain: three pre-made noise tiles, swapped 12 times a second.
let GRAIN = null;
function makeGrain() {
  GRAIN = [0, 1, 2].map((k) => {
    const c = document.createElement('canvas'); c.width = 540; c.height = 960;
    const x = c.getContext('2d'); const img = x.createImageData(540, 960);
    let s = 1234 + k * 999;
    for (let i = 0; i < img.data.length; i += 4) {
      s = (s * 16807) % 2147483647; const v = 128 + ((s / 2147483647) - 0.5) * 70;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = v; img.data[i + 3] = 255;
    }
    x.putImageData(img, 0, 0);
    // soft paper fibres
    x.globalAlpha = 0.05; x.strokeStyle = '#000';
    for (let i = 0; i < 260; i++) { s = (s * 16807) % 2147483647; const a = s / 2147483647; x.beginPath(); x.moveTo(a * 540, (a * 7919) % 960); x.lineTo(a * 540 + 30, (a * 7919) % 960 + 6); x.stroke(); }
    return c;
  });
}
export function grain(ctx, t, a = 0.06) {
  if (!GRAIN) makeGrain();
  ctx.save(); ctx.setTransform(ctx.__base); ctx.globalCompositeOperation = 'overlay'; ctx.globalAlpha = a;
  ctx.drawImage(GRAIN[Math.floor(t * 12) % 3], 0, 0, W, H); ctx.restore();
}

export function makeFilm(ep, canvas, scale = 1) {
  const ctx = canvas.getContext('2d');
  let t0 = 0;
  const SHOTS = ep.SHOTS.map((s) => { const o = { ...s, t0, t1: t0 + s.dur }; t0 += s.dur; return o; });
  const DURATION = t0;
  const CUES = [];
  for (const s of SHOTS) for (const [lt, name, opts] of s.cues || []) CUES.push({ t: +(s.t0 + lt).toFixed(3), name, ...(opts || {}), shot: s.name });
  CUES.sort((a, b) => a.t - b.t);
  function renderAt(t) {
    t = clamp(t, 0, DURATION - 1e-4);
    let i = SHOTS.findIndex((s) => t < s.t1); if (i < 0) i = SHOTS.length - 1;
    const s = SHOTS[i];
    frameBegin(t);
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.__base = ctx.getTransform();
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
    s.draw(ctx, t - s.t0, s, t);
    ctx.setTransform(ctx.__base);
    grain(ctx, t, ep.GRAIN ?? 0.055);
    return s.name;
  }
  return { renderAt, SHOTS: SHOTS.map(({ name, t0, t1 }) => ({ name, t0, t1 })), DURATION, CUES, MUSIC: ep.MUSIC || [], AMB: ep.AMBIENCE || [], FPS: ep.FPS || 30, ready: true };
}

// Draw fn into an offscreen layer and multiply it by a light tint (only where the layer has paint), then put it on ctx.
// This is how characters and sets are "lit" by the moon or the dawn while the sky behind stays as painted.
let OFF = null;
export function tinted(ctx, color, fn, alpha = 1) {
  const cw = ctx.canvas.width, ch = ctx.canvas.height;
  if (!OFF || OFF[0].width !== cw || OFF[0].height !== ch) OFF = [0, 1].map(() => { const c = document.createElement('canvas'); c.width = cw; c.height = ch; return c; });
  const [A, B] = OFF;
  const a = A.getContext('2d');
  a.setTransform(1, 0, 0, 1, 0, 0); a.globalCompositeOperation = 'source-over'; a.globalAlpha = 1; a.clearRect(0, 0, cw, ch);
  a.setTransform(ctx.getTransform()); a.__base = ctx.__base;
  fn(a);
  if (color) {
    const b = B.getContext('2d');
    b.setTransform(1, 0, 0, 1, 0, 0); b.globalCompositeOperation = 'source-over'; b.globalAlpha = 1; b.clearRect(0, 0, cw, ch);
    b.fillStyle = color; b.fillRect(0, 0, cw, ch);
    b.globalCompositeOperation = 'destination-in'; b.drawImage(A, 0, 0); b.globalCompositeOperation = 'source-over';
    a.setTransform(1, 0, 0, 1, 0, 0); a.globalCompositeOperation = 'multiply'; a.globalAlpha = 1; a.drawImage(B, 0, 0); a.globalCompositeOperation = 'source-over';
  }
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = alpha; ctx.drawImage(A, 0, 0); ctx.restore();
}
