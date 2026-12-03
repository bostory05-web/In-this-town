// YouTube thumbnail for LOST LEGENDS Ep. 003. A new look for this episode: no comic outline
// lettering. A tall condensed sans (Anton) in cold white, a handwritten line in red ink
// (La Belle Aurore), and a film frame from the episode's own set behind them.
import * as THREE from 'three';
import { Post } from '../post.js';
import { buildWorld, thumbShot } from './shots.js';

const W = 1920, H = 1080;
for (const [n, u] of [['Anton', 'fonts/anton.woff2'], ['Aurore', 'fonts/aurore.woff2'], ['Elite', 'fonts/elite.woff2'], ['Apple', 'fonts/apple.woff2'], ['Hand', 'fonts/hand.woff2']]) {
  const f = new FontFace(n, `url(${u})`); await f.load(); document.fonts.add(f);
}
const canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, logarithmicDepthBuffer: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.NoToneMapping;
const post = new Post(renderer, W, H); const P = post.U; P.uBars.value = 0;
const cam = new THREE.PerspectiveCamera(40, W / H, 0.05, 1600);
const world = await buildWorld();
const out = document.getElementById('out'), ctx = out.getContext('2d');

function frame(v) {
  const o = Object.assign({ focus: 30, aperture: 0, tilt: 0, bloom: 0.35, thresh: 1.0, exposure: 1, tint: [1, 1, 1], lift: [0, 0, 0], sat: 1, contrast: 1.05, vignette: 0.4, grain: 0.02, sepia: 0, fade: 0, flash: 0, aberr: 0.001 }, thumbShot(world, cam, v));
  cam.updateMatrixWorld();
  P.uFocus.value = o.focus; P.uAperture.value = o.aperture; P.uTilt.value = o.tilt; P.uBloom.value = o.bloom; P.uBloomThresh.value = o.thresh; P.uExposure.value = o.exposure;
  P.uTint.value.setRGB(...o.tint); P.uLift.value.setRGB(...o.lift); P.uSat.value = o.sat; P.uContrast.value = o.contrast; P.uVignette.value = o.vignette; P.uGrain.value = o.grain;
  P.uSepia.value = 0; P.uFade.value = 0; P.uFlash.value = 0; P.uAberration.value = o.aberr; P.uTime.value = 1; P.uTextAlpha.value = 0;
  post.render(world.sea.scene, cam);
  ctx.drawImage(canvas, 0, 0, W, H);
}
function text(s, x, y, { font, size, color = '#f1f3f5', align = 'left', spacing = 0, rot = 0, shadow = 0, shadowColor = 'rgba(0,0,0,0.85)', stroke = 0, strokeColor = '#000' }) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
  ctx.font = `${size}px "${font}"`; ctx.textAlign = align; ctx.textBaseline = 'alphabetic'; ctx.letterSpacing = `${spacing}px`;
  if (shadow) { ctx.shadowColor = shadowColor; ctx.shadowBlur = shadow; ctx.shadowOffsetY = shadow * 0.15; }
  if (stroke) { ctx.lineJoin = 'round'; ctx.lineWidth = stroke; ctx.strokeStyle = strokeColor; ctx.strokeText(s, 0, 0); }
  ctx.fillStyle = color; ctx.fillText(s, 0, 0); ctx.restore();
}
// a hand-drawn red underline: a quick double stroke
function scrawl(x0, y0, x1, y1, w = 12) {
  ctx.save(); ctx.strokeStyle = 'rgba(205,40,32,0.95)'; ctx.lineCap = 'round';
  for (const [dy, lw] of [[0, w], [w * 0.9, w * 0.6]]) {
    ctx.lineWidth = lw; ctx.beginPath(); ctx.moveTo(x0, y0 + dy);
    ctx.bezierCurveTo(x0 + (x1 - x0) * 0.3, y0 + dy - 10, x0 + (x1 - x0) * 0.7, y1 + dy + 12, x1, y1 + dy - 4); ctx.stroke();
  }
  ctx.restore();
}
// darken behind the lettering so it reads on a phone
function shade(x0, x1, a = 0.55) {
  const g = ctx.createLinearGradient(x0, 0, x1, 0); g.addColorStop(0, 'rgba(4,7,12,0)'); g.addColorStop(1, `rgba(4,7,12,${a})`);
  ctx.fillStyle = g; ctx.fillRect(x0, 0, x1 - x0, H);
}

const VARIANTS = {
  combo() {
    frame('combo'); shade(0, 1920, 0.2);
    text("DON'T ANSWER", 1880, 230, { font: 'Anton', size: 220, align: 'right', spacing: 8, shadow: 40 });
    scrawl(1000, 280, 1870, 272, 14);
    text('she knows your name.', 1860, 1000, { font: 'Aurore', size: 105, color: '#e0362c', align: 'right', rot: -0.04, shadow: 18 });
  },
  behind() {
    frame('behind'); shade(860, 1920, 0.5);
    text("DON'T", 1870, 380, { font: 'Anton', size: 300, align: 'right', spacing: 6, shadow: 40 });
    text('ANSWER', 1870, 700, { font: 'Anton', size: 300, align: 'right', spacing: 6, shadow: 40 });
    scrawl(1180, 752, 1860, 742, 14);
    text('come home, Finn...', 1830, 930, { font: 'Aurore', size: 120, color: '#e0362c', align: 'right', rot: -0.05, shadow: 18 });
  },
  lantern() {
    frame('lantern'); shade(0, 1920, 0.25);
    text("DON'T ANSWER", 960, 230, { font: 'Anton', size: 230, align: 'center', spacing: 8, shadow: 40 });
    scrawl(560, 280, 1360, 272, 14);
    text('she knows your name.', 1500, 960, { font: 'Aurore', size: 110, color: '#e0362c', align: 'right', rot: -0.04, shadow: 18 });
  },
};
window.THUMB = { variants: Object.keys(VARIANTS), render(n) { VARIANTS[n](); return out.toDataURL('image/png'); }, ready: true };
