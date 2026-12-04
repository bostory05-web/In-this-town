// YouTube thumbnail for LOST LEGENDS Ep. 005. Built the way the big story channels build theirs:
// one huge, frightened face cut out with a thick white outline, a bright background with ONE mystery in
// it (circled or arrowed in red), and 2-3 words of chunky comic lettering that end in "?!".
// The faces and backgrounds are our own 3D renders (thumbShot in shots.js), composited here.
import * as THREE from 'three';
import { Post } from '../post.js';
import { buildWorld, thumbShot } from './shots.js';

const W = 1920, H = 1080;
for (const [n, u] of [['Luckiest', 'fonts/luckiest.woff2'], ['Bangers', 'fonts/bangers.woff2'], ['Pirata', 'fonts/pirata.woff2'], ['Caveat', 'fonts/caveat700.woff2'], ['Anton', 'fonts/anton.woff2']]) {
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
const mk = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c; };

// render one thumbShot variant through the film's post chain into a canvas
function shot(v) {
  const o = Object.assign({ focus: 30, aperture: 0, tilt: 0, bloom: 0.35, thresh: 1.0, exposure: 1, tint: [1, 1, 1], lift: [0, 0, 0], sat: 1, contrast: 1.05, vignette: 0.3, grain: 0, sepia: 0, fade: 0, flash: 0, aberr: 0.0, set: 'sea' }, thumbShot(world, cam, v));
  cam.near = o.set === 'cabin' ? 0.02 : 0.05; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  P.uFocus.value = o.focus; P.uAperture.value = o.aperture; P.uTilt.value = o.tilt; P.uBloom.value = o.bloom; P.uBloomThresh.value = o.thresh; P.uExposure.value = o.exposure;
  P.uTint.value.setRGB(...o.tint); P.uLift.value.setRGB(...o.lift); P.uSat.value = o.sat; P.uContrast.value = o.contrast; P.uVignette.value = o.vignette; P.uGrain.value = o.grain;
  P.uSepia.value = 0; P.uFade.value = 0; P.uFlash.value = 0; P.uAberration.value = o.aberr; P.uTime.value = 1; P.uTextAlpha.value = 0;
  const scene = world[o.set].scene;
  post.render(scene, cam);
  const img = mk(); img.getContext('2d').drawImage(canvas, 0, 0, W, H);
  if (!o.cut) return { img };
  // mask pass: only the cut-out person, flat white on black
  const keep = new Set(); o.cut.traverse((m) => keep.add(m));
  const vis = []; scene.traverse((m) => { if ((m.isMesh || m.isLine || m.isPoints || m.isSprite) && !keep.has(m)) { vis.push([m, m.visible]); m.visible = false; } });
  const bg = scene.background, fog = scene.fog; scene.background = new THREE.Color(0); scene.fog = null;
  scene.overrideMaterial = new THREE.MeshBasicMaterial({ color: 0xffffff });
  renderer.setRenderTarget(null); renderer.render(scene, cam);
  scene.overrideMaterial = null; scene.background = bg; scene.fog = fog; vis.forEach(([m, v]) => { m.visible = v; });
  const mask = mk(), mx = mask.getContext('2d'); mx.drawImage(canvas, 0, 0, W, H);
  const d = mx.getImageData(0, 0, W, H); for (let i = 0; i < d.data.length; i += 4) { const a = d.data[i] > 100 ? 255 : 0; d.data[i] = d.data[i + 1] = d.data[i + 2] = 255; d.data[i + 3] = a; } mx.putImageData(d, 0, 0);
  // the person alone (scene pixels inside the mask)
  const cut = mk(), cx = cut.getContext('2d'); cx.drawImage(img, 0, 0); cx.globalCompositeOperation = 'destination-in'; cx.drawImage(mask, 0, 0);
  return { img, cut, mask };
}

// draw a cut-out with a thick white outline and a soft dark shadow, scaled/positioned (sx: scale, x,y: where the crop's top-left goes)
function sticker({ cut, mask }, { crop = [0, 0, W, H], x = 0, y = 0, s = 1, outline = 16, flip = false }) {
  const [x0, y0, w0, h0] = crop, w = w0 * s, h = h0 * s;
  const ring = mk(), rx = ring.getContext('2d');
  const put = (c, dx, dy, g) => { g.save(); if (flip) { g.translate(x + w + dx, y + dy); g.scale(-1, 1); g.drawImage(c, x0, y0, w0, h0, 0, 0, w, h); } else g.drawImage(c, x0, y0, w0, h0, x + dx, y + dy, w, h); g.restore(); };
  for (let a = 0; a < 32; a++) put(mask, Math.cos(a / 32 * 6.283) * outline, Math.sin(a / 32 * 6.283) * outline, rx);
  ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.55)'; ctx.shadowBlur = 40; ctx.shadowOffsetY = 10; ctx.drawImage(ring, 0, 0); ctx.restore();
  put(cut, 0, 0, ctx);
}
// chunky comic lettering: fill + thick black stroke + a hard drop shadow, slight tilt
function word(s, x, y, { size = 200, fill = '#ffe23a', fill2 = null, stroke = 26, rot = -0.05, align = 'left', font = 'Luckiest' } = {}) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
  ctx.font = `${size}px "${font}"`; ctx.textAlign = align; ctx.textBaseline = 'alphabetic'; ctx.lineJoin = 'round';
  ctx.lineWidth = stroke * 1.9; ctx.strokeStyle = '#000'; ctx.strokeText(s, 9, 12); // hard shadow
  ctx.lineWidth = stroke; ctx.strokeStyle = '#000'; ctx.strokeText(s, 0, 0);
  if (fill2) { const g = ctx.createLinearGradient(0, -size * 0.8, 0, 0); g.addColorStop(0, fill); g.addColorStop(1, fill2); ctx.fillStyle = g; } else ctx.fillStyle = fill;
  ctx.fillText(s, 0, 0); ctx.restore();
}
function arrow(x0, y0, x1, y1, w = 34) { // a fat red hand-drawn arrow
  const a = Math.atan2(y1 - y0, x1 - x0), L = Math.hypot(x1 - x0, y1 - y0);
  ctx.save(); ctx.translate(x0, y0); ctx.rotate(a);
  const path = () => { ctx.beginPath(); ctx.moveTo(0, -w * 0.35); ctx.quadraticCurveTo(L * 0.5, -w * 0.55, L - w * 1.6, -w * 0.5); ctx.lineTo(L - w * 1.7, -w * 1.25); ctx.lineTo(L, 0); ctx.lineTo(L - w * 1.7, w * 1.25); ctx.lineTo(L - w * 1.6, w * 0.5); ctx.quadraticCurveTo(L * 0.5, w * 0.55, 0, w * 0.35); ctx.closePath(); };
  path(); ctx.lineJoin = 'round'; ctx.lineWidth = 14; ctx.strokeStyle = '#fff'; ctx.stroke(); ctx.fillStyle = '#e8141c'; ctx.fill();
  ctx.restore();
}
function ring(x, y, rx, ry) { ctx.save(); ctx.lineWidth = 22; ctx.strokeStyle = '#fff'; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, -0.1, 0, 6.283); ctx.stroke(); ctx.lineWidth = 13; ctx.strokeStyle = '#e8141c'; ctx.stroke(); ctx.restore(); }
function sweat(x, y, s = 1) { // a comic sweat drop
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.beginPath(); ctx.moveTo(0, -46); ctx.bezierCurveTo(18, -14, 30, 4, 30, 18); ctx.arc(0, 18, 30, 0, Math.PI); ctx.bezierCurveTo(-30, 4, -18, -14, 0, -46); ctx.closePath();
  ctx.lineWidth = 9; ctx.strokeStyle = '#0b2a4a'; ctx.stroke(); ctx.fillStyle = '#7fd3ff'; ctx.fill();
  ctx.beginPath(); ctx.ellipse(-9, 14, 7, 12, 0.3, 0, 6.283); ctx.fillStyle = '#fff'; ctx.fill(); ctx.restore();
}

let cache = {};
const get = (v) => cache[v] || (cache[v] = shot(v));
const VARIANTS = {
  rawIce() { ctx.drawImage(get('plateIce').img, 0, 0); },
  rawFace() { ctx.drawImage(get('faceYou').img, 0, 0); },
  rawCabin() { ctx.drawImage(get('plateCabin').img, 0, 0); },
  frozen() { // main: "200 YEARS IN ICE?!" — you, terrified; the Octavius in the ice under the aurora, her helmsman circled
    ctx.drawImage(get('plateIce').img, 0, 0);
    ring(RING.x, RING.y, RING.rx, RING.ry);
    sticker(get('faceYou'), { crop: [380, 0, 1160, 1080], x: -170, y: 120, s: 1.0 });
    sweat(640, 430, 0.95);
    word('200 YEARS', 1890, 200, { size: 165, align: 'right', fill: '#ffffff', rot: -0.05 });
    word('IN ICE?!', 1890, 400, { size: 215, align: 'right', fill: '#bff3ff', fill2: '#41c8ff', rot: -0.05 });
  },
  alive() { // alt: "HE'S STILL ALIVE?!" — you, terrified; the frozen captain at his desk looking right at you
    ctx.drawImage(get('plateCabin').img, 0, 0);
    sticker(get('faceYou'), { crop: [380, 0, 1160, 1080], x: -170, y: 120, s: 1.0 });
    sweat(640, 430, 0.95);
    word("HE'S STILL", 1890, 200, { size: 165, align: 'right', fill: '#ffffff', rot: -0.05 });
    word('ALIVE?!', 1890, 400, { size: 230, align: 'right', fill: '#fff35a', fill2: '#ff9d1c', rot: -0.05 });
  },
};
const RING = { x: 1198, y: 535, rx: 95, ry: 120 };
window.THUMB = { variants: Object.keys(VARIANTS), render(n) { ctx.clearRect(0, 0, W, H); VARIANTS[n](); return out.toDataURL('image/png'); }, ready: true };
