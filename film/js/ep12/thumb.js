// YouTube thumbnail for LOST LEGENDS Ep. 012 DOCTOR DOOM, rendered through the film's own post chain.
// The viewer's style since Ep10: the villain himself, huge, a few big words. thumbBig in shots.js: Doom in the hatch of his
// iron submarine (painted teeth, one glass eye) right beside the Kestrel, pointing at the crew screaming at the rail;
// DOCTOR (white) / DOOM (yellow) and one short white hook line, Anton, top left (v1).
// v2 (dmtxt_e, the one in use): thumbDoom, Doom huge with glowing eyes, only DOCTOR DOOM in steel and hood green.
import * as THREE from 'three';
import { Post } from '../post.js';
import { buildWorld, thumbBig, thumbDoom } from './shots.js';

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
  const g = v.startsWith('dm') ? thumbDoom(world, cam, v.slice(2) || 'a') : thumbBig(world, cam, v.slice(3) || 'a');
  const o = Object.assign({ focus: 30, aperture: 0, tilt: 0, bloom: 0.35, thresh: 1.0, exposure: 1, tint: [1, 1, 1], lift: [0, 0, 0], sat: 1, contrast: 1.05, vignette: 0.3, grain: 0, sepia: 0, fade: 0, flash: 0, aberr: 0.0, set: 'sea' }, g);
  cam.near = 0.05; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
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

let cache = {};
const get = (v) => cache[v] || (cache[v] = shot(v));
// clean two-word style (the big explainer channels): plain heavy sans, white + one accent colour, no comic extras
function block(s, x, y, { size = 240, fill = '#fff', align = 'left', glow = null, font = 'Anton', track = 4 } = {}) {
  ctx.save(); ctx.translate(x, y);
  ctx.font = `${size}px "${font}"`; ctx.textAlign = align; ctx.textBaseline = 'alphabetic'; ctx.lineJoin = 'round';
  if ('letterSpacing' in ctx) ctx.letterSpacing = `${track}px`;
  ctx.shadowColor = 'rgba(0,0,0,0.85)'; ctx.shadowBlur = 30; ctx.shadowOffsetY = 8;
  ctx.lineWidth = size * 0.07; ctx.strokeStyle = '#000'; ctx.strokeText(s, 0, 0);
  ctx.shadowColor = 'transparent';
  if (glow) { ctx.shadowColor = glow; ctx.shadowBlur = 60; ctx.fillStyle = fill; ctx.fillText(s, 0, 0); ctx.shadowBlur = 25; }
  ctx.fillStyle = fill; ctx.fillText(s, 0, 0);
  const w = ctx.measureText(s).width; ctx.restore(); return w;
}
const VARIANTS = {};
const TXT = { w: '#ffffff', y: '#ffe600' };
for (const v of ['a', 'b', 'c', 'd', 'e']) {
  VARIANTS['bigraw_' + v] = () => ctx.drawImage(get('big' + v).img, 0, 0);
  // two big words top left over a soft dark corner (so they read over the sky and the sails), a short hook line under them
  const corner = () => { const g = ctx.createRadialGradient(360, 260, 40, 360, 260, 820); g.addColorStop(0, 'rgba(0,8,24,0.5)'); g.addColorStop(1, 'rgba(0,8,24,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); };
  VARIANTS['bigwy_' + v] = () => {
    ctx.drawImage(get('big' + v).img, 0, 0); corner();
    block('DOCTOR', 54, 250, { size: 230, fill: TXT.w, track: 6 });
    block('DOOM', 58, 500, { size: 270, fill: TXT.y, track: 8 });
    block('ATTACKED OUR SHIP', 62, 610, { size: 84, fill: TXT.w, track: 3 });
  };
  VARIANTS['bigtwo_' + v] = () => {
    ctx.drawImage(get('big' + v).img, 0, 0); corner();
    block('DOCTOR DOOM', 54, 230, { size: 200, fill: TXT.w, track: 5 });
    block('ATTACKED US!', 58, 440, { size: 200, fill: TXT.y, track: 5 });
  };
}
window.THUMB = { variants: Object.keys(VARIANTS), render(n) { ctx.clearRect(0, 0, W, H); VARIANTS[n](); return out.toDataURL('image/png'); }, ready: true };

// the second thumbnail: only DOCTOR DOOM, in his own colours: DOCTOR in polished steel (the mask), DOOM in his hood green
function metal(s, x, y, { size = 240, stops, glow = null, track = 6 } = {}) {
  ctx.save(); ctx.translate(x, y); ctx.font = `${size}px "Anton"`; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'; ctx.lineJoin = 'round';
  if ('letterSpacing' in ctx) ctx.letterSpacing = `${track}px`;
  ctx.shadowColor = 'rgba(0,0,0,0.8)'; ctx.shadowBlur = 34; ctx.shadowOffsetY = 10;
  ctx.lineWidth = size * 0.11; ctx.strokeStyle = '#0b1410'; ctx.strokeText(s, 0, 0); ctx.shadowColor = 'transparent';
  if (glow) { ctx.shadowColor = glow; ctx.shadowBlur = 50; ctx.lineWidth = size * 0.035; ctx.strokeStyle = glow; ctx.strokeText(s, 0, 0); ctx.shadowBlur = 0; }
  const g = ctx.createLinearGradient(0, -size * 0.78, 0, 0); for (const [k, col] of stops) g.addColorStop(k, col);
  ctx.fillStyle = g; ctx.fillText(s, 0, 0);
  ctx.lineWidth = size * 0.012; ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.strokeText(s, 0, -size * 0.004);
  const w = ctx.measureText(s).width; ctx.restore(); return w;
}
const STEEL = [[0, '#ffffff'], [0.42, '#d6dde3'], [0.5, '#9aa6b0'], [0.62, '#c3ccd4'], [1, '#6e7a86']];
const GREEN = [[0, '#b6ff8a'], [0.45, '#4fd65a'], [0.55, '#249a3a'], [1, '#14652a']];
for (const v of ['a', 'b', 'c', 'd', 'e', 'f']) {
  VARIANTS['dmraw_' + v] = () => ctx.drawImage(get('dm' + v).img, 0, 0);
  VARIANTS['dmtxt_' + v] = () => {
    ctx.drawImage(get('dm' + v).img, 0, 0);
    const g = ctx.createRadialGradient(330, 230, 40, 330, 230, 760); g.addColorStop(0, 'rgba(0,10,6,0.42)'); g.addColorStop(1, 'rgba(0,10,6,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    metal('DOCTOR', 56, 245, { size: 225, stops: STEEL });
    metal('DOOM', 60, 500, { size: 285, stops: GREEN, glow: 'rgba(120,255,90,0.7)', track: 10 });
  };
}
