// YouTube thumbnail for LOST LEGENDS Ep. 006 (copied from Ep5's page). Built the way the big story channels build theirs:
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
const VARIANTS = {
  kid0() { ctx.drawImage(get('kid0').img, 0, 0); },
  kid0n() { ctx.drawImage(get('kid0n').img, 0, 0); },
  kid1() { ctx.drawImage(get('kid1').img, 0, 0); },
  kid1n() { ctx.drawImage(get('kid1n').img, 0, 0); },
  kid2() { ctx.drawImage(get('kid2').img, 0, 0); },
  kid2n() { ctx.drawImage(get('kid2n').img, 0, 0); },
  kid3() { ctx.drawImage(get('kid3').img, 0, 0); },
  kid3n() { ctx.drawImage(get('kid3n').img, 0, 0); },
  kid4() { ctx.drawImage(get('kid4').img, 0, 0); },
  kid4n() { ctx.drawImage(get('kid4n').img, 0, 0); },
  kid5() { ctx.drawImage(get('kid5').img, 0, 0); },
  kid5n() { ctx.drawImage(get('kid5n').img, 0, 0); },
  joe0() { ctx.drawImage(get('joe0').img, 0, 0); },
  joe0n() { ctx.drawImage(get('joe0n').img, 0, 0); },
  joe1() { ctx.drawImage(get('joe1').img, 0, 0); },
  joe1n() { ctx.drawImage(get('joe1n').img, 0, 0); },
  joe2() { ctx.drawImage(get('joe2').img, 0, 0); },
  joe2n() { ctx.drawImage(get('joe2n').img, 0, 0); },
  joe3() { ctx.drawImage(get('joe3').img, 0, 0); },
  joe3n() { ctx.drawImage(get('joe3n').img, 0, 0); },
  joe4() { ctx.drawImage(get('joe4').img, 0, 0); },
  joe4n() { ctx.drawImage(get('joe4n').img, 0, 0); },
  joe5() { ctx.drawImage(get('joe5').img, 0, 0); },
  joe5n() { ctx.drawImage(get('joe5n').img, 0, 0); },
  rawSee() { ctx.drawImage(get('see').img, 0, 0); },
  rawPlate() { ctx.drawImage(get('plate').img, 0, 0); },
  rawDonald() { ctx.drawImage(get('faceDonald').img, 0, 0); },
  rawKeepers() { ctx.drawImage(get('keepers').img, 0, 0); },
  rawBig() { ctx.drawImage(get('bigface').img, 0, 0); },
  rawBig0() { ctx.drawImage(get('bigface0').img, 0, 0); },
  rawBig1() { ctx.drawImage(get('bigface1').img, 0, 0); },
  rawBig2() { ctx.drawImage(get('bigface2').img, 0, 0); },
  rawYou() { ctx.drawImage(get('faceYou').img, 0, 0); },
};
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
// a cut-out with a soft coloured glow instead of a sticker outline
function glowCut({ cut, mask }, { crop = [0, 0, W, H], x = 0, y = 0, s = 1, glow = 'rgba(120,220,255,0.9)', blur = 70 }) {
  const [x0, y0, w0, h0] = crop, w = w0 * s, h = h0 * s;
  ctx.save(); ctx.filter = `blur(${blur}px)`; ctx.globalAlpha = 0.95;
  const tint = mk(), tx = tint.getContext('2d'); tx.drawImage(mask, x0, y0, w0, h0, x, y, w, h); tx.globalCompositeOperation = 'source-in'; tx.fillStyle = glow; tx.fillRect(0, 0, W, H);
  ctx.drawImage(tint, 0, 0); ctx.drawImage(tint, 0, 0); ctx.restore();
  ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 30; ctx.drawImage(cut, x0, y0, w0, h0, x, y, w, h); ctx.restore();
}
function shade(x0, x1, a = 0.6, col = '0,4,12') { // darken one side so the words and the face pop
  const g = ctx.createLinearGradient(x0, 0, x1, 0); g.addColorStop(0, `rgba(${col},${a})`); g.addColorStop(1, `rgba(${col},0)`);
  ctx.fillStyle = g; ctx.fillRect(Math.min(x0, x1), 0, Math.abs(x1 - x0), H);
}
Object.assign(VARIANTS, {
  see() { // main (v2): one real frame, no cut-out: you, shocked, staring up at the tower; two clean words
    ctx.drawImage(get('see').img, 0, 0);
    // v3: bright yellow words (the strongest contrast on a dark-blue night) with a heavy black edge, top left
    // in the clear sky above the beam; the boy's face is lit warm below them
    const g = ctx.createRadialGradient(420, 260, 40, 420, 260, 700); g.addColorStop(0, 'rgba(0,4,12,0.4)'); g.addColorStop(1, 'rgba(0,4,12,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    // the hook line under the big words says what is wrong with the picture: the light is on, nobody is there
    block('STILL LIT', 64, 235, { size: 215, align: 'left', fill: '#ffe600' });
    block('BUT NO ONE IS THERE', 70, 375, { size: 112, align: 'left', fill: '#ffffff', track: 3 });
  },
  big() { // option A (for an A/B test): the scared face huge on the left, the lit tower top right, a 3-word question on the dark rock
    ctx.drawImage(get('bigface2').img, 0, 0);
    const g = ctx.createRadialGradient(1500, 790, 40, 1500, 790, 620); g.addColorStop(0, 'rgba(0,4,12,0.45)'); g.addColorStop(1, 'rgba(0,4,12,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    block('WHO', 1870, 725, { size: 250, align: 'right', fill: '#ffe600' });
    block('LIT IT?', 1870, 965, { size: 250, align: 'right', fill: '#ffe600' });
  },
  lit() { // main: "STILL / LIT": the drowned keeper staring at you; the tower blazing behind
    ctx.drawImage(get('plate').img, 0, 0);
    shade(1920, 700, 0.75);
    glowCut(get('faceDonald'), DON);
    block('STILL', 70, 300, { size: 270, align: 'left', fill: '#ffffff', glow: 'rgba(255,220,150,0.6)' });
    block('LIT', 70, 560, { size: 270, align: 'left', fill: '#ff2a2a', glow: 'rgba(255,0,0,0.55)' });
  },
  nobody() { // alt (Test & Compare): you, terrified; "NOBODY / INSIDE"
    ctx.drawImage(get('plate').img, 0, 0);
    shade(1920, 750, 0.75);
    glowCut(get('faceYou'), YOU);
    block('NOBODY', 70, 300, { size: 240, align: 'left', fill: '#ffffff', glow: 'rgba(255,220,150,0.6)' });
    block('INSIDE', 70, 540, { size: 240, align: 'left', fill: '#ff2a2a', glow: 'rgba(255,0,0,0.55)' });
  },
});
const DON = { crop: [460, 0, 1000, 1080], x: 930, y: 40, s: 1.05, glow: 'rgba(120,255,220,0.8)', blur: 70 };
const YOU = { crop: [460, 0, 1000, 1080], x: 860, y: 60, s: 1.05, glow: 'rgba(255,40,30,0.9)', blur: 80 };
window.THUMB = { variants: Object.keys(VARIANTS), render(n) { ctx.clearRect(0, 0, W, H); VARIANTS[n](); return out.toDataURL('image/png'); }, ready: true };
