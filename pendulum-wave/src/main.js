// Pendulum wave renderer: one fixed camera, rainbow bobs on bifilar strings,
// 3-sample motion blur. The 20 s video covers exactly one full cycle (seamless loop).
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import SIM from '../build/sim.json';
import { clamp, easeOutBack, smooth } from './util.js';
import interUrl from '@fontsource/inter/files/inter-latin-900-normal.woff2';

const W = 1080, H = 1920, FPS = 30, T0 = 1.6; // video starts 1.6 s after release (pattern already forming)
const SUBS = [-1 / 3, 0, 1 / 3], SHUTTER = 0.5 / FPS;
const BOB_R = 0.017, SPACING = 0.046, BAR_Y = 0.62, N = SIM.N;
let renderer, scene, camera, bobs = [], strings = [], out, outG, acc, accG;

function angleAt(i, s) {
  const x = clamp(s * SIM.HZ, 0, SIM.frames.length - 1.001), k = Math.floor(x), f = x - k;
  return SIM.frames[k][i] + (SIM.frames[k + 1][i] - SIM.frames[k][i]) * f;
}

async function init() {
  const ff = new FontFace('InterX', `url(${interUrl})`, { weight: '900' }); await ff.load(); document.fonts.add(ff);
  const glc = document.createElement('canvas'); glc.width = W; glc.height = H;
  renderer = new THREE.WebGLRenderer({ canvas: glc, antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1); renderer.setSize(W, H, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  scene = new THREE.Scene(); scene.background = new THREE.Color(0x0d0f14);
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.03).texture; scene.environmentIntensity = 0.3;
  scene.add(new THREE.HemisphereLight(0xcfd8ff, 0x101216, 0.35));
  const key = new THREE.SpotLight(0xffffff, 18, 6, Math.PI / 5, 0.5, 1.4);
  key.position.set(-0.6, 1.9, 1.0); key.target.position.set(0, 0.2, 0); key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0003; key.shadow.radius = 4; scene.add(key, key.target);
  const rim = new THREE.SpotLight(0x8fb4ff, 10, 6, Math.PI / 5, 0.6, 1.4); rim.position.set(0.8, 1.2, -1.2); rim.target.position.set(0, 0.25, 0); scene.add(rim, rim.target);

  // base, posts and top bar (walnut + brass)
  const wood = new THREE.MeshStandardMaterial({ color: 0x5b3a24, roughness: 0.45 });
  const brass = new THREE.MeshStandardMaterial({ color: 0xc9a35a, metalness: 1, roughness: 0.25 });
  const half = ((N - 1) / 2) * SPACING + 0.05;
  const base = new THREE.Mesh(new THREE.BoxGeometry(half * 2 + 0.12, 0.03, 0.42), wood); base.position.y = 0.015; base.receiveShadow = true; base.castShadow = true; scene.add(base);
  // A-frame legs at each end, splayed sideways so the view down the row stays clear
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const top = new THREE.Vector3(sx * half, BAR_Y, 0), foot = new THREE.Vector3(sx * half, 0.03, sz * 0.19);
    const d = top.clone().sub(foot), leg = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, d.length(), 20), brass);
    leg.position.copy(foot).addScaledVector(d, 0.5); leg.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); leg.castShadow = true; scene.add(leg);
  }
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, half * 2, 20), brass); bar.rotation.z = Math.PI / 2; bar.position.y = BAR_Y; bar.castShadow = true; scene.add(bar);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(12, 12), new THREE.MeshStandardMaterial({ color: 0x14171d, roughness: 0.35, metalness: 0.2 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);

  const strMat = new THREE.MeshBasicMaterial({ color: 0xdfe3ea, transparent: true, opacity: 0.75 });
  for (let i = 0; i < N; i++) {
    const col = new THREE.Color().setHSL(i / N * 0.82, 0.95, 0.5);
    const m = new THREE.Mesh(new THREE.SphereGeometry(BOB_R, 48, 32), new THREE.MeshPhysicalMaterial({ color: col, roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.1 }));
    m.castShadow = true; scene.add(m); bobs.push(m);
    const pair = [0, 1].map(() => { const s = new THREE.Mesh(new THREE.CylinderGeometry(0.0007, 0.0007, 1, 6), strMat); scene.add(s); return s; });
    strings.push(pair);
  }
  camera = new THREE.PerspectiveCamera(40, W / H, 0.01, 20);
  camera.position.set(0.86, 0.56, 0.0); camera.lookAt(-0.2, 0.33, 0.0);
  acc = document.createElement('canvas'); acc.width = W; acc.height = H; accG = acc.getContext('2d');
  out = document.createElement('canvas'); out.width = W; out.height = H; outG = out.getContext('2d');
}

const tmpA = new THREE.Vector3(), tmpB = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0);
function setScene(s) {
  for (let i = 0; i < N; i++) {
    const L = SIM.lengths[i], a = angleAt(i, s), x = (i - (N - 1) / 2) * SPACING;
    const p = new THREE.Vector3(x, BAR_Y - L * Math.cos(a), L * Math.sin(a));
    bobs[i].position.copy(p);
    // bifilar V: two strings from pivots at x ± 2.2 cm to the top of the bob
    const top = p.clone().add(new THREE.Vector3(0, Math.cos(a), -Math.sin(a)).multiplyScalar(BOB_R));
    strings[i].forEach((st, k) => {
      tmpA.set(x + (k ? 0.022 : -0.022), BAR_Y, 0); tmpB.copy(top);
      const d = tmpB.clone().sub(tmpA), len = d.length();
      st.position.copy(tmpA).addScaledVector(d, 0.5); st.scale.set(1, len, 1); st.quaternion.setFromUnitVectors(Y, d.normalize());
    });
  }
}

function frame(f) {
  const t = f / FPS, s = T0 + t;
  for (let k = 0; k < SUBS.length; k++) { setScene(s + SUBS[k] * SHUTTER); renderer.render(scene, camera); accG.globalAlpha = 1 / (k + 1); accG.drawImage(renderer.domElement, 0, 0); }
  accG.globalAlpha = 1; outG.drawImage(acc, 0, 0);
  const g = outG;
  const vg = g.createRadialGradient(W / 2, H * 0.5, H * 0.3, W / 2, H * 0.5, H * 0.75); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.45)'); g.fillStyle = vg; g.fillRect(0, 0, W, H);
  // minimal captions: hook, and a tag when they realign
  const txt = (text, y, size, fill, bg, sc, a) => { if (a <= 0) return; g.save(); g.globalAlpha = a; g.translate(W / 2, y); g.scale(sc, sc); g.font = `900 ${size}px "InterX", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; const w = g.measureText(text).width; if (bg) { g.fillStyle = bg; g.beginPath(); g.roundRect(-w / 2 - 26, -size * 0.6, w + 52, size * 1.18, 20); g.fill(); } else { g.lineWidth = size * 0.14; g.lineJoin = 'round'; g.strokeStyle = 'rgba(0,0,0,0.85)'; g.strokeText(text, 0, 0); } g.fillStyle = fill; g.fillText(text, 0, 2); g.restore(); };
  const fade = 1 - smooth((t - 2.6) / 0.4);
  if (t < 3) { txt('15 PENDULUMS.', 200, 100, '#ffffff', null, easeOutBack(t / 0.3), fade); txt('WAIT FOR IT…', 325, 100, '#11131a', '#ffd43b', easeOutBack((t - 0.15) / 0.3), t > 0.15 ? fade : 0); }
  const al = SIM.CYCLE - T0; // realignment time in the video
  const a2 = smooth((t - al + 0.25) / 0.2) * (1 - smooth((t - al - 1.0) / 0.3));
  txt('PERFECTLY IN SYNC', 260, 84, '#11131a', '#7cf2c4', easeOutBack((t - al + 0.25) / 0.3), a2);
  return out.toDataURL('image/jpeg', 0.93);
}

// a note each time a bob reaches its forward extreme (peaks of the angle)
function events() {
  const ev = [], total = SIM.CYCLE;
  for (let i = 0; i < N; i++) {
    for (let k = 1; k < SIM.frames.length - 1; k++) {
      const a = SIM.frames[k - 1][i], b = SIM.frames[k][i], c = SIM.frames[k + 1][i];
      if (b > a && b >= c && b > 0) { const t = k / SIM.HZ - T0; if (t >= 0 && t < total) ev.push({ type: 'peak', t, i }); }
    }
  }
  ev.push({ type: 'end', t: total });
  return ev.sort((x, y) => x.t - y.t);
}

window.__init = init;
window.__frame = frame;
window.__events = events;
window.__info = () => ({ total: SIM.CYCLE, frames: SIM.CYCLE * FPS, shots: [], impacts: SIM.lengths, masses: null });
