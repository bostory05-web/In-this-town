// YouTube thumbnail for LOST LEGENDS Ep. 001, rendered from the episode's own harbour set,
// ship and cast. Bright, high-contrast night grade + bold comic lettering for small screens.
import * as THREE from 'three';
import { Post } from './post.js';
import { buildHarbor, ATMO } from './sets.js';
import { floatShip } from './builders.js';
import { waveHeight } from './env.js';
import { mulberry32 } from './util.js';

const W = 1920, H = 1080;
const V = (x, y, z) => new THREE.Vector3(x, y, z);

for (const [n, u] of [['Luckiest', 'fonts/luckiest.woff2'], ['Bangers', 'fonts/bangers.woff2'], ['FellSC', 'fonts/fell-sc.woff2']]) {
  const f = new FontFace(n, `url(${u})`); await f.load(); document.fonts.add(f);
}

const canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, logarithmicDepthBuffer: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.NoToneMapping;
const post = new Post(renderer, W, H);
const P = post.U;
const cam = new THREE.PerspectiveCamera(40, W / H, 0.1, 1600);
const Hb = buildHarbor();
const out = document.getElementById('out'), ctx = out.getContext('2d');

// A brighter, bluer moonlit night than the film uses — thumbnails have to read at phone size.
const NIGHT = {
  ...ATMO.moonCalm,
  zenith: [0.008, 0.022, 0.08], horizon: [0.05, 0.09, 0.2], fog: [0.03, 0.05, 0.1], fogDensity: 0.0035,
  sunColor: [0.45, 0.5, 0.62], sunSize: 0.0, cloud: [0.12, 0.16, 0.28], cloudCover: 0.35, horizonFog: 0.12,
  amp: 0.12, light: [0.55, 0.68, 1.0], lightIntensity: 1.5, sky: [0.3, 0.4, 0.7], ground: [0.04, 0.04, 0.06], hemi: 0.75,
};

// key light for the guard's face (the lantern he holds up) + a cool rim from the moon side
const faceKey = new THREE.PointLight(0xffb45a, 0, 6, 1.6); Hb.scene.add(faceKey);
const rim = new THREE.DirectionalLight(0x9ec4ff, 0); Hb.scene.add(rim, rim.target);
const fill = new THREE.DirectionalLight(0x6f8fd8, 0); Hb.scene.add(fill, fill.target);
// eerie glow rising from under the hull
const glow = new THREE.PointLight(0x3fd4ff, 0, 40, 1.2); Hb.scene.add(glow);

function moonTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d');
  const halo = x.createRadialGradient(256, 256, 60, 256, 256, 256); halo.addColorStop(0, 'rgba(190,215,255,0.55)'); halo.addColorStop(0.35, 'rgba(120,160,230,0.18)'); halo.addColorStop(1, 'rgba(80,120,200,0)');
  x.fillStyle = halo; x.fillRect(0, 0, 512, 512);
  const d = x.createRadialGradient(236, 236, 10, 256, 256, 92); d.addColorStop(0, '#fffdf2'); d.addColorStop(0.8, '#f1ecd8'); d.addColorStop(1, '#d9d3bd');
  x.fillStyle = d; x.beginPath(); x.arc(256, 256, 90, 0, 7); x.fill();
  const r = mulberry32(3); x.fillStyle = 'rgba(150,145,125,0.35)';
  for (let i = 0; i < 16; i++) { const a = r() * 7, rr = r() * 70; x.beginPath(); x.arc(256 + Math.cos(a) * rr, 256 + Math.sin(a) * rr, 5 + r() * 16, 0, 7); x.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const moonSprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: moonTexture(), fog: false, depthWrite: false, toneMapped: false }));
moonSprite.material.color.setScalar(1.6); Hb.scene.add(moonSprite);

const g = Hb.guards[1];
const head = g.head;
const mouthMesh = head.children.find((m) => m.geometry && m.geometry.type === 'SphereGeometry' && Math.abs(m.geometry.parameters.radius - 0.04) < 1e-6);
const brows = head.children.filter((m) => m.geometry && m.geometry.type === 'BoxGeometry' && Math.abs(m.geometry.parameters.width - 0.09) < 1e-6);
brows.forEach((b) => { b.userData.y0 = b.position.y; b.userData.rz = b.rotation.z; });

function scene(o) {
  const t = 12.0;
  Hb.atmosphere(NIGHT);
  Hb.U.uTime.value = t; Hb.U.uFlash.value = 0; Hb.U.uBeast.value.set(0, 0, 0, 0);
  Hb.U.uGlow.value.forEach((v) => v.set(0, 0, 0, 0)); Hb.U.uLamp.value.forEach((l) => l.set(0, 0, 0, 0));
  Hb.guards.forEach((p) => (p.group.visible = false)); Hb.inspector.group.visible = false;
  Hb.workers.forEach((w) => (w.group.visible = false)); Hb.rowboat.group.visible = false;
  Hb.mug.visible = false; Hb.drops.visible = false; Hb.splash.visible = false; Hb.plank.visible = false;
  Hb.boats.forEach(({ b, x, z, h }) => { b.group.position.set(x, waveHeight(x, z, t, NIGHT.amp) - 0.25, z); b.group.rotation.set(0, h, 0); });

  // the ship, at her berth, slightly listing — torn sails, lanterns still burning, nobody aboard
  const sh = Hb.ship; sh.group.visible = true; sh.sails.forEach((s) => (s.mesh.visible = true));
  floatShip(sh, o.ship.x, o.ship.z, o.ship.h, t, NIGHT.amp, { roll: 0.6, pitch: 0.5 });
  sh.group.rotation.x += 0.035;
  sh.update(t, 0.5, 0.6); sh.lanterns.forEach((l) => l.set(1)); sh.group.updateMatrixWorld(true);

  // camera + moon placed in frame
  cam.near = 0.15; cam.fov = o.fov; cam.position.copy(o.cam); cam.up.set(0, 1, 0); cam.lookAt(o.look); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  const fwd = new THREE.Vector3(); cam.getWorldDirection(fwd);
  const right = new THREE.Vector3().crossVectors(fwd, cam.up).normalize(), up = new THREE.Vector3().crossVectors(right, fwd).normalize();
  const moon = fwd.clone().addScaledVector(right, o.moon[0]).addScaledVector(up, o.moon[1]).normalize();
  Hb.U.uSunDir.value.copy(moon);
  moonSprite.position.copy(o.cam).addScaledVector(moon, 900); moonSprite.scale.setScalar(o.moonSize ?? 150); Hb.aimSun(V(o.ship.x, 0, o.ship.z), 120);
  rim.position.copy(o.ship).add(moon.clone().multiplyScalar(50)); rim.target.position.set(o.cam.x, 2, o.cam.z); rim.intensity = 1.6;
  fill.position.copy(o.cam).add(V(0, 30, 0)).addScaledVector(fwd, -20); fill.target.position.set(o.ship.x, 4, o.ship.z); fill.intensity = o.fill ?? 1.1;

  // the guard: big, shocked, in the left foreground, looking back at the ship
  g.group.visible = true; Hb.guardLantern.set(o.lantern ?? 1);
  g.group.position.set(0, 0, 0); g.group.rotation.set(0, 0, 0); g.pose(); g.group.updateMatrixWorld(true);
  const headY = head.getWorldPosition(new THREE.Vector3()).y;
  const hp = o.cam.clone().addScaledVector(fwd, o.guard.d).addScaledVector(right, o.guard.x).addScaledVector(up, o.guard.y);
  g.group.position.set(hp.x, hp.y - headY, hp.z);
  const face = o.cam.clone().addScaledVector(right, o.guard.face).addScaledVector(fwd, -1.5);
  g.group.rotation.y = Math.atan2(face.x - hp.x, face.z - hp.z);
  g.pose({ mouth: 1, lean: -0.12, pitch: -0.05, yaw: o.guard.yaw, armR: [-0.35, 0.15], armL: [-0.1, 0.1] });
  g.lookEyes(o.guard.eyes[0], o.guard.eyes[1]);
  if (mouthMesh) mouthMesh.scale.multiplyScalar(1.5);
  g.eyes.forEach((e) => e.scale.setScalar(1.45));
  brows.forEach((b) => { b.position.y = b.userData.y0 + 0.04; b.rotation.z = -b.userData.rz * 1.6; });
  g.group.updateMatrixWorld(true);
  const fp = head.getWorldPosition(new THREE.Vector3());
  faceKey.position.copy(fp).addScaledVector(right, 0.35).addScaledVector(fwd, -0.45).add(V(0, -0.35, 0)); faceKey.intensity = o.key ?? 3;

  // blue light under the hull
  const gp = V(o.ship.x + (o.glowAt ?? 2), 0, o.ship.z - 9);
  Hb.U.uGlow.value[0].set(gp.x, gp.z, 7, o.glow * 1.6); Hb.U.uGlow.value[1].set(gp.x - 8, gp.z + 3, 6, o.glow * 1.1); Hb.U.uGlow.value[2].set(gp.x + 8, gp.z + 3, 5, o.glow * 0.9);
  glow.position.set(gp.x, -0.5, gp.z + 3); glow.intensity = 60 * o.glow;
  const l0 = sh.group.localToWorld(V(sh.xAt(0) - 0.6, sh.topY(0) + 0.6, 0));
  Hb.U.uLamp.value[0].set(l0.x, l0.y, l0.z, 1);
  Hb.U.uLamp.value[1].set(fp.x, fp.y - 0.6, fp.z, 0.8);

  Object.assign(P, {});
  const pp = { focus: 20, aperture: 0, tilt: 0, bloom: 0.55, thresh: 0.85, exposure: 1.05, tint: [1, 1, 1], lift: [0.0, 0.004, 0.012], sat: 1.3, contrast: 1.12, vignette: 0.3, grain: 0.018, sepia: 0, fade: 0, flash: 0, aberr: 0.0008, ...(o.post || {}) };
  P.uFocus.value = pp.focus; P.uAperture.value = pp.aperture; P.uTilt.value = pp.tilt; P.uBloom.value = pp.bloom; P.uBloomThresh.value = pp.thresh;
  P.uExposure.value = pp.exposure; P.uTint.value.setRGB(...pp.tint); P.uLift.value.setRGB(...pp.lift); P.uSat.value = pp.sat; P.uContrast.value = pp.contrast;
  P.uVignette.value = pp.vignette; P.uGrain.value = pp.grain; P.uSepia.value = pp.sepia; P.uFade.value = 0; P.uFlash.value = 0; P.uAberration.value = pp.aberr;
  P.uTime.value = 3.0; P.uBars.value = 0; P.uTextAlpha.value = 0;
  post.render(Hb.scene, cam);
  ctx.drawImage(canvas, 0, 0, W, H);
}

// ------------------------------------------------------------------ lettering
function outlined(text, x, y, { size = 150, font = 'Luckiest', fill = '#ffd21a', stroke = '#000', sw = 0.16, rot = 0, align = 'left', shadow = 0.07, grad = null } = {}) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
  ctx.font = `${size}px "${font}"`; ctx.textAlign = align; ctx.textBaseline = 'alphabetic'; ctx.lineJoin = 'round'; ctx.miterLimit = 2;
  ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.strokeStyle = 'rgba(0,0,0,0.6)'; ctx.lineWidth = size * sw;
  ctx.strokeText(text, size * shadow * 0.6, size * shadow); ctx.fillText(text, size * shadow * 0.6, size * shadow);
  ctx.strokeStyle = stroke; ctx.lineWidth = size * sw; ctx.strokeText(text, 0, 0);
  if (grad) { const gr = ctx.createLinearGradient(0, -size * 0.8, 0, 0); grad.forEach(([s, c]) => gr.addColorStop(s, c)); ctx.fillStyle = gr; } else ctx.fillStyle = fill;
  ctx.fillText(text, 0, 0);
  ctx.restore();
}
const YELLOW = [[0, '#fff27a'], [0.55, '#ffd21a'], [1, '#f3a50c']];

function sign(x, y, w, h, rot) {
  // a weathered, torn parchment/wood board
  const rnd = mulberry32(7);
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
  const pts = [];
  const jag = (a, b, n, amp) => { for (let i = 0; i <= n; i++) { const k = i / n; pts.push([a[0] + (b[0] - a[0]) * k + (rnd() - 0.5) * amp, a[1] + (b[1] - a[1]) * k + (rnd() - 0.5) * amp]); } };
  jag([0, 0], [w, 8], 22, 16); jag([w, 8], [w - 12, h], 6, 26); jag([w - 12, h], [6, h - 6], 22, 16); jag([6, h - 6], [0, 0], 6, 26);
  const path = () => { ctx.beginPath(); pts.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py))); ctx.closePath(); };
  ctx.shadowColor = 'rgba(0,0,0,0.7)'; ctx.shadowBlur = 30; ctx.shadowOffsetY = 12;
  path(); ctx.fillStyle = '#e9d3a4'; ctx.fill(); ctx.shadowColor = 'transparent';
  ctx.save(); path(); ctx.clip();
  const gr = ctx.createRadialGradient(w / 2, h / 2, h * 0.2, w / 2, h / 2, w * 0.62);
  gr.addColorStop(0, 'rgba(255,245,215,0.5)'); gr.addColorStop(0.7, 'rgba(160,110,50,0.15)'); gr.addColorStop(1, 'rgba(90,50,15,0.75)');
  ctx.fillStyle = gr; ctx.fillRect(-20, -20, w + 40, h + 40);
  for (let i = 0; i < 900; i++) { ctx.fillStyle = `rgba(${90 + rnd() * 60},${60 + rnd() * 40},${20 + rnd() * 30},${rnd() * 0.18})`; ctx.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 5, 1 + rnd() * 2); }
  ctx.strokeStyle = 'rgba(110,70,30,0.25)'; ctx.lineWidth = 2;
  for (let i = 0; i < 14; i++) { const yy = rnd() * h; ctx.beginPath(); ctx.moveTo(0, yy); ctx.bezierCurveTo(w * 0.3, yy + (rnd() - 0.5) * 20, w * 0.7, yy + (rnd() - 0.5) * 20, w, yy + (rnd() - 0.5) * 10); ctx.stroke(); }
  ctx.restore();
  path(); ctx.strokeStyle = '#2a1608'; ctx.lineWidth = 7; ctx.stroke();
  ctx.restore();
}
function brush(x, y, w, rot) { // red brush-stroke underline
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.fillStyle = '#c4161c';
  ctx.beginPath(); ctx.moveTo(0, 4); ctx.quadraticCurveTo(w * 0.5, -10, w, -2); ctx.lineTo(w - 10, 8); ctx.quadraticCurveTo(w * 0.5, 4, 8, 16); ctx.closePath(); ctx.fill(); ctx.restore();
}
function badge() { // channel mark, top-left — kept away from YouTube's duration stamp (bottom-right)
  ctx.save(); ctx.font = '40px "FellSC"'; ctx.textAlign = 'left'; ctx.fillStyle = '#e7c26b'; ctx.strokeStyle = 'rgba(0,0,0,0.85)'; ctx.lineWidth = 7; ctx.lineJoin = 'round';
  ctx.strokeText('LOST LEGENDS', 48, 1030); ctx.fillText('LOST LEGENDS', 48, 1030); ctx.restore();
}

const BASE = {
  ship: { x: -4, z: -12, h: 0.12 }, cam: V(28, 3.4, -50.4), look: V(-5, 10.8, 19.6), fov: 40, moon: [0.56, 0.3], glow: 1.4, glowAt: 2,
  guard: { d: 2.15, x: -0.9, y: -0.36, face: 0.8, yaw: 0.3, eyes: [-0.9, 0.25] },
};

const VARIANTS = {
  // A — channel-style: one short question, yellow with a heavy black outline
  question() {
    scene(BASE);
    outlined('WHERE IS', 560, 190, { size: 160, grad: YELLOW, align: 'center', rot: -0.04 });
    outlined('THE CREW?', 560, 372, { size: 190, grad: YELLOW, align: 'center', rot: -0.04 });
    badge();
  },
  // B — the full title on a torn sign, RETURNED in red
  sign() {
    scene({ ...BASE, look: V(-5, 9.8, 19.6) });
    sign(50, 40, 860, 400, -0.025);
    ctx.save(); ctx.translate(50, 40); ctx.rotate(-0.025);
    outlined('THE SHIP THAT', 430, 112, { size: 92, font: 'Luckiest', fill: '#111', stroke: '#f4e6c4', sw: 0.0, shadow: 0, align: 'center' });
    outlined('RETURNED', 430, 262, { size: 158, font: 'Luckiest', fill: '#c4161c', stroke: '#1a0505', sw: 0.07, shadow: 0.03, align: 'center' });
    outlined('WITHOUT ITS CREW', 430, 352, { size: 74, font: 'Luckiest', fill: '#111', stroke: '#f4e6c4', sw: 0.0, shadow: 0, align: 'center' });
    brush(170, 380, 520, 0.0);
    ctx.restore();
    badge();
  },
  // C — the lights: glow dominant, the warning as the hook
  lights() {
    scene({ ...BASE, glow: 1.8, post: { exposure: 1.3, sat: 1.35 } });
    outlined('DON\'T FOLLOW', 560, 180, { size: 132, grad: YELLOW, align: 'center', rot: -0.03 });
    outlined('THE LIGHTS', 560, 345, { size: 172, grad: [[0, '#d9fbff'], [0.5, '#5fe3ff'], [1, '#1aa3e0']], align: 'center', rot: -0.03 });
    badge();
  },
  plain() { scene(BASE); },
};

window.THUMB = { variants: Object.keys(VARIANTS), render(n) { VARIANTS[n](); return out.toDataURL('image/png'); }, ready: true };
