// YouTube thumbnail for LOST LEGENDS Ep. 007 (same machinery as Ep6's page). Built the way the big story channels build theirs:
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
  const o = Object.assign({ focus: 30, aperture: 0, tilt: 0, bloom: 0.35, thresh: 1.0, exposure: 1, tint: [1, 1, 1], lift: [0, 0, 0], sat: 1, contrast: 1.05, vignette: 0.3, grain: 0, sepia: 0, fade: 0, flash: 0, aberr: 0.0, set: 'rock' }, thumbShot(world, cam, v));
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
const VARIANTS = {
  rawPoint() { ctx.drawImage(get('point').img, 0, 0); },
  rawPointB() { ctx.drawImage(get('pointB').img, 0, 0); },
  rawPointB_n() { ctx.drawImage(get('pointB_n').img, 0, 0); }, // a 1-2 mm camera nudge: a diff against rawPointB shows z-fighting
  turn0() { ctx.drawImage(get('turn0').img, 0, 0); }, turn1() { ctx.drawImage(get('turn1').img, 0, 0); },
  turn2() { ctx.drawImage(get('turn2').img, 0, 0); }, turn3() { ctx.drawImage(get('turn3').img, 0, 0); },
  turn0_n() { ctx.drawImage(get('turn0_n').img, 0, 0); },
  main() { // the frame + big yellow question top left + the white hook line that explains the picture
    ctx.drawImage(get('pointB').img, 0, 0);
    const g = ctx.createRadialGradient(430, 200, 40, 430, 200, 720); g.addColorStop(0, 'rgba(0,4,12,0.38)'); g.addColorStop(1, 'rgba(0,4,12,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    block('WHO IS HE?', 60, 225, { size: 210, align: 'left', fill: '#ffe600' });
    block("THE CREW CAN'T SEE HIM", 66, 350, { size: 100, align: 'left', fill: '#ffffff', track: 3 });
  },
};
window.THUMB = { variants: Object.keys(VARIANTS), render(n) { ctx.clearRect(0, 0, W, H); VARIANTS[n](); return out.toDataURL('image/png'); }, ready: true };
