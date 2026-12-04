// YouTube thumbnail for LOST LEGENDS Ep. 004. A new look again: sunny and loud. A pirate blackletter
// (Pirata One) in sun-gold with a thick dark outline, a handwritten warning (Caveat), and a round
// "sunset clock" badge, because the whole episode is a race against the tide.
import * as THREE from 'three';
import { Post } from '../post.js';
import { buildWorld, thumbShot } from './shots.js';

const W = 1920, H = 1080;
for (const [n, u] of [['Pirata', 'fonts/pirata.woff2'], ['Caveat', 'fonts/caveat700.woff2'], ['Anton', 'fonts/anton.woff2']]) {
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
  cam.near = v === 'gold' ? 0.02 : 0.05; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  P.uFocus.value = o.focus; P.uAperture.value = o.aperture; P.uTilt.value = o.tilt; P.uBloom.value = o.bloom; P.uBloomThresh.value = o.thresh; P.uExposure.value = o.exposure;
  P.uTint.value.setRGB(...o.tint); P.uLift.value.setRGB(...o.lift); P.uSat.value = o.sat; P.uContrast.value = o.contrast; P.uVignette.value = o.vignette; P.uGrain.value = o.grain;
  P.uSepia.value = 0; P.uFade.value = 0; P.uFlash.value = 0; P.uAberration.value = o.aberr; P.uTime.value = 1; P.uTextAlpha.value = 0;
  post.render((v === 'gold' ? world.vault : world.sea).scene, cam);
  ctx.drawImage(canvas, 0, 0, W, H);
}
function text(s, x, y, { font, size, color = '#ffd24a', align = 'left', spacing = 0, rot = 0, shadow = 0, stroke = 0, strokeColor = '#2a1406', grad = null }) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
  ctx.font = `${size}px "${font}"`; ctx.textAlign = align; ctx.textBaseline = 'alphabetic'; ctx.letterSpacing = `${spacing}px`;
  if (shadow) { ctx.shadowColor = 'rgba(0,0,0,0.7)'; ctx.shadowBlur = shadow; ctx.shadowOffsetY = shadow * 0.25; }
  if (stroke) { ctx.lineJoin = 'round'; ctx.lineWidth = stroke; ctx.strokeStyle = strokeColor; ctx.strokeText(s, 0, 0); ctx.shadowColor = 'transparent'; }
  if (grad) { const g = ctx.createLinearGradient(0, -size * 0.75, 0, size * 0.05); grad.forEach(([k, c]) => g.addColorStop(k, c)); ctx.fillStyle = g; } else ctx.fillStyle = color;
  ctx.fillText(s, 0, 0); ctx.restore();
}
const GOLD = [[0, '#fff6c4'], [0.45, '#ffd23f'], [1, '#e48a12']];
// the sunset clock: a sun half sunk into the sea, inside a ring
function badge(x, y, r, label) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(-0.08);
  ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 30;
  ctx.fillStyle = '#2a1406'; ctx.beginPath(); ctx.arc(0, 0, r + 12, 0, Math.PI * 2); ctx.fill(); ctx.shadowColor = 'transparent';
  const sky = ctx.createLinearGradient(0, -r, 0, r); sky.addColorStop(0, '#ff9a3c'); sky.addColorStop(0.55, '#ffcf6b'); sky.addColorStop(0.56, '#1d8fb8'); sky.addColorStop(1, '#0b5d84');
  ctx.fillStyle = sky; ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
  ctx.save(); ctx.beginPath(); ctx.rect(-r, -r, 2 * r, r * 1.1); ctx.clip();
  ctx.fillStyle = '#fff1a8'; ctx.beginPath(); ctx.arc(0, r * 0.12, r * 0.42, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 5; for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.moveTo(-r * 0.5 + k * 12, r * 0.28 + k * 22); ctx.lineTo(r * 0.5 - k * 12, r * 0.28 + k * 22); ctx.stroke(); }
  ctx.restore();
  text(label, x, y + r + 78, { font: 'Anton', size: 64, color: '#fff', align: 'center', spacing: 3, stroke: 14, rot: -0.04 });
}

const VARIANTS = {
  beach() {
    frame('beach');
    const g = ctx.createLinearGradient(0, 0, 0, 420); g.addColorStop(0, 'rgba(10,30,50,0.45)'); g.addColorStop(1, 'rgba(10,30,50,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, 420);
    text('BE OFF BY SUNSET', 960, 210, { font: 'Pirata', size: 210, align: 'center', spacing: 4, stroke: 26, shadow: 30, grad: GOLD });
    text("he's been waiting 100 years...", 1850, 1010, { font: 'Caveat', size: 104, color: '#fff', align: 'right', rot: -0.04, stroke: 16, strokeColor: '#2a1406' });
    badge(250, 820, 135, '1 HOUR LEFT');
  },
  gold() {
    frame('gold');
    text('THE ISLAND', 1860, 200, { font: 'Pirata', size: 200, align: 'right', spacing: 4, stroke: 26, shadow: 30, grad: GOLD });
    text('THAT SINKS', 1860, 380, { font: 'Pirata', size: 200, align: 'right', spacing: 4, stroke: 26, shadow: 30, grad: GOLD });
    text('...with you on it', 1840, 1010, { font: 'Caveat', size: 110, color: '#fff', align: 'right', rot: -0.03, stroke: 16, strokeColor: '#2a1406' });
    badge(240, 800, 135, 'SUNSET 7:01');
  },
};
window.THUMB = { variants: Object.keys(VARIANTS), render(n) { VARIANTS[n](); return out.toDataURL('image/png'); }, ready: true };
