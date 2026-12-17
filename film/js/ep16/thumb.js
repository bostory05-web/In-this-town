// YouTube thumbnail for LOST LEGENDS Ep. 016 BERMUDA TRIANGLE, rendered through the film's own post chain, in the style
// of the viewer's favourite thumbnail (Ep6 STILL LIT): a real frame, one face big at the lower left, softly lit, the
// subject on the right (the ghost ship in the fog), two big yellow words top left in clear sky and one short white hook
// line under them (thumbShot in shots.js). Variants: g<framing>_<words>.
import * as THREE from 'three';
import { Post } from '../post.js';
import { buildWorld, thumbShot } from './shots.js';

const W = 1920, H = 1080;
for (const [n, u] of [['Anton', 'fonts/anton.woff2'], ['Caveat', 'fonts/caveat700.woff2'], ['FellSC', 'fonts/fell-sc.woff2']]) {
  try { const f = new FontFace(n, `url(${u})`); await f.load(); document.fonts.add(f); } catch (e) { /* the picture font only */ }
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

function shot(v) {
  const g = thumbShot(world, cam, v);
  const o = Object.assign({ focus: 30, aperture: 0, tilt: 0, bloom: 0.35, thresh: 1.0, exposure: 1, tint: [1, 1, 1], lift: [0, 0, 0], sat: 1, contrast: 1.05, vignette: 0.3, grain: 0, aberr: 0.0, set: 'sea' }, g);
  cam.near = 0.05; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  P.uFocus.value = o.focus; P.uAperture.value = o.aperture; P.uTilt.value = o.tilt; P.uBloom.value = o.bloom; P.uBloomThresh.value = o.thresh; P.uExposure.value = o.exposure;
  P.uTint.value.setRGB(...o.tint); P.uLift.value.setRGB(...o.lift); P.uSat.value = o.sat; P.uContrast.value = o.contrast; P.uVignette.value = o.vignette; P.uGrain.value = o.grain;
  P.uSepia.value = 0; P.uFade.value = 0; P.uFlash.value = 0; P.uAberration.value = o.aberr; P.uTime.value = 1; P.uTextAlpha.value = 0;
  post.render(world[o.set].scene, cam);
  const img = mk(); img.getContext('2d').drawImage(canvas, 0, 0, W, H); return { img };
}
const cache = {};
const get = (v) => cache[v] || (cache[v] = shot(v));
function block(s, x, y, { size = 240, fill = '#fff', track = 4 } = {}) {
  ctx.save(); ctx.translate(x, y);
  ctx.font = `${size}px "Anton"`; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'; ctx.lineJoin = 'round';
  if ('letterSpacing' in ctx) ctx.letterSpacing = `${track}px`;
  ctx.shadowColor = 'rgba(0,0,0,0.85)'; ctx.shadowBlur = 30; ctx.shadowOffsetY = 8;
  ctx.lineWidth = size * 0.07; ctx.strokeStyle = '#000'; ctx.strokeText(s, 0, 0);
  ctx.shadowColor = 'transparent'; ctx.fillStyle = fill; ctx.fillText(s, 0, 0);
  const w = ctx.measureText(s).width; ctx.restore(); return w;
}
const VARIANTS = {};
const corner = () => { const g = ctx.createRadialGradient(360, 230, 40, 360, 230, 860); g.addColorStop(0, 'rgba(0,6,18,0.4)'); g.addColorStop(1, 'rgba(0,6,18,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); };
for (const v of ['a', 'af', 'aq', 'b', 'bf', 'bq']) {
  VARIANTS['graw_' + v] = () => ctx.drawImage(get(v).img, 0, 0);
  // GHOST SHIP (yellow) / IN THE BERMUDA TRIANGLE (white)
  VARIANTS['g' + v + '_tri'] = () => { ctx.drawImage(get(v).img, 0, 0); corner(); block('GHOST SHIP', 56, 250, { size: 240, fill: '#ffe600', track: 8 }); block('IN THE BERMUDA TRIANGLE', 62, 395, { size: 118, fill: '#fff', track: 4 }); };
  // GHOST SHIP (yellow) / NOBODY AT THE WHEEL (white)
  VARIANTS['g' + v + '_wheel'] = () => { ctx.drawImage(get(v).img, 0, 0); corner(); block('GHOST SHIP', 56, 250, { size: 240, fill: '#ffe600', track: 8 }); block('BUT NOBODY IS ON IT', 62, 395, { size: 130, fill: '#fff', track: 5 }); };
}
window.THUMB = { variants: Object.keys(VARIANTS), render(n) { ctx.clearRect(0, 0, W, H); VARIANTS[n](); return out.toDataURL('image/png'); }, ready: true };
