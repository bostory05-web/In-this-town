// Every hit, the hammer gets 2× heavier — renderer. One camera, one slow continuous pull-back.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { ConvexGeometry } from 'three/examples/jsm/geometries/ConvexGeometry.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { clamp, smooth, easeOutBack, mulberry32 } from './util.js';
import interUrl from '@fontsource/inter/files/inter-latin-900-normal.woff2';
import monoUrl from '@fontsource/jetbrains-mono/files/jetbrains-mono-latin-800-normal.woff2';

const W = 1080, H = 1920, FPS = 30, BENCH_Y = 0.85;
let META, POS, renderer, scene, camera, out, outG, slotMeshes = [], hammerHead, hammerHandle, bench, tilesG = [], crackDecal, pit, nailBoard, dust;

// edit: hook (flash-forward to the final hit), then the whole run, then the ending
let EDIT;
function buildEdit() {
  const last = META.HIT_T[META.HIT_T.length - 1];
  const shots = [
    { id: 'hook', v0: 0, v1: 1.4, s: (u) => last - 0.55 + u * 0.75 },
    { id: 'main', v0: 1.4, v1: 1.4 + (last + 1.1 - 0.55), s: (u) => 0.55 + u },
  ];
  const m = shots[1];
  shots.push({ id: 'end', v0: m.v1, v1: m.v1 + 2.4, s: (u) => last + 1.1 + u * 0.3 });
  return { shots, total: m.v1 + 2.4, at(t) { const sh = shots.find((x) => t < x.v1) || shots[shots.length - 1]; return { sh, s: sh.s(t - sh.v0) }; } };
}

function tex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }

function targetMesh(tg) {
  const steel = new THREE.MeshStandardMaterial({ color: 0x6f757d, metalness: 1, roughness: 0.35 });
  if (tg.kind === 'nail') { const g = new THREE.Group(); const s = new THREE.Mesh(new THREE.CylinderGeometry(0.0045, 0.0045, tg.size[1], 12), steel); const hd = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.004, 20), steel); hd.position.y = tg.size[1] / 2; g.add(s, hd); return g; }
  if (tg.kind === 'sphere') {
    if (tg.name === 'WALNUT') { const geo = new THREE.IcosahedronGeometry(tg.r, 4); const p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const v = new THREE.Vector3().fromBufferAttribute(p, i); v.multiplyScalar(1 + 0.08 * Math.sin(v.x * 300) * Math.sin(v.y * 260)); p.setXYZ(i, v.x, v.y, v.z); } geo.computeVertexNormals(); return new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: tg.color, roughness: 0.85 })); }
    const bt = tex(512, 256, (g, w, h) => { g.fillStyle = tg.color; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(255,255,255,0.08)'; for (let i = 0; i < 40; i++) g.fillRect(Math.random() * w, Math.random() * h, 30, 2); g.fillStyle = '#111'; for (const [x, y] of [[240, 90], [272, 90], [256, 120]]) { g.beginPath(); g.arc(x, y, 9, 0, 7); g.fill(); } });
    return new THREE.Mesh(new THREE.SphereGeometry(tg.r, 48, 32), new THREE.MeshPhysicalMaterial({ map: bt, roughness: 0.15, clearcoat: 1 }));
  }
  if (tg.kind === 'bottle') { const pts = []; for (let i = 0; i <= 20; i++) { const y = -tg.h / 2 + (i / 20) * tg.h; const r = y < tg.h * 0.15 ? tg.r : tg.r * (0.35 + 0.65 * Math.max(0, 1 - (y - tg.h * 0.15) / (tg.h * 0.25))); pts.push(new THREE.Vector2(r, y)); } return new THREE.Mesh(new THREE.LatheGeometry(pts, 40), new THREE.MeshPhysicalMaterial({ color: tg.color, roughness: 0.05, transmission: 0.6, transparent: true, opacity: 0.8, thickness: 0.01 })); }
  if (tg.kind === 'anvil') {
    const g = new THREE.Group(); const dark = new THREE.MeshStandardMaterial({ color: 0x2b2e33, metalness: 0.9, roughness: 0.35 });
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.1, 0.18), dark); base.position.y = -0.1; g.add(base);
    const waist = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.1, 0.12), dark); g.add(waist);
    const face = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.08, 0.16), dark); face.position.y = 0.09; g.add(face);
    const horn = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.18, 20), dark); horn.rotation.z = -Math.PI / 2; horn.position.set(0.25, 0.09, 0); g.add(horn);
    const top = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.004, 0.16), new THREE.MeshStandardMaterial({ color: 0xb8bec6, metalness: 1, roughness: 0.2 })); top.position.y = 0.131; g.add(top);
    return g;
  }
  // boxes
  const [a, b, c] = tg.size;
  if (tg.name === 'PHONE') { const g = new THREE.Group(); g.add(new THREE.Mesh(new RoundedBoxGeometry(a, b, c, 3, 0.004), new THREE.MeshStandardMaterial({ color: tg.color, metalness: 0.6, roughness: 0.3 }))); const scr = new THREE.Mesh(new THREE.PlaneGeometry(a * 0.9, c * 0.92), new THREE.MeshBasicMaterial({ color: 0x3f7cff })); scr.rotation.x = -Math.PI / 2; scr.position.y = b / 2 + 0.0005; g.add(scr); return g; }
  return new THREE.Mesh(new RoundedBoxGeometry(a, b, c, 2, Math.min(a, b, c) * 0.08), new THREE.MeshStandardMaterial({ color: tg.color, roughness: 0.85 }));
}
function shardMaterial(tg) {
  if (tg.glass) return new THREE.MeshPhysicalMaterial({ color: tg.color, roughness: 0.05, transmission: 0.5, transparent: true, opacity: 0.85 });
  if (tg.name === 'PHONE') return new THREE.MeshStandardMaterial({ color: 0x1b2a55, metalness: 0.5, roughness: 0.3 });
  if (tg.name === 'WALNUT') return new THREE.MeshStandardMaterial({ color: 0xc89a62, roughness: 0.8 });
  return new THREE.MeshStandardMaterial({ color: tg.color, roughness: 0.85 });
}

async function init() {
  for (const [fam, url, w] of [['InterX', interUrl, 900], ['JBMono', monoUrl, 800]]) { const ff = new FontFace(fam, `url(${url})`, { weight: String(w) }); await ff.load(); document.fonts.add(ff); }
  META = await (await fetch('meta.json')).json();
  POS = new Float32Array(await (await fetch('sim.bin')).arrayBuffer());
  EDIT = buildEdit();
  const glc = document.createElement('canvas'); glc.width = W; glc.height = H;
  renderer = new THREE.WebGLRenderer({ canvas: glc, antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1); renderer.setSize(W, H, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  scene = new THREE.Scene(); scene.background = new THREE.Color(0x24262a);
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.03).texture; scene.environmentIntensity = 0.45;
  scene.add(new THREE.HemisphereLight(0xfff1e0, 0x2a2622, 0.5));
  const key = new THREE.SpotLight(0xfff0dc, 140, 20, Math.PI / 4, 0.5, 1.3); key.position.set(1.5, 5.5, 3); key.target.position.set(0, 0.6, 0); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0003; scene.add(key, key.target);
  const rim = new THREE.DirectionalLight(0x9db8ff, 0.6); rim.position.set(-3, 3, -4); scene.add(rim);
  // concrete wall
  const wallT = tex(1024, 1024, (g, w) => { const r = mulberry32(3); g.fillStyle = '#4a4c50'; g.fillRect(0, 0, w, w); for (let i = 0; i < 20000; i++) { const v = 60 + r() * 40; g.fillStyle = `rgba(${v},${v},${v},0.3)`; g.fillRect(r() * w, r() * w, 2, 2); } g.strokeStyle = 'rgba(0,0,0,0.3)'; g.lineWidth = 4; g.strokeRect(0, 0, w, w); });
  wallT.wrapS = wallT.wrapT = THREE.RepeatWrapping; wallT.repeat.set(4, 2);
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(16, 8), new THREE.MeshStandardMaterial({ map: wallT, roughness: 0.9 })); wall.position.set(0, 4, -3.2); wall.receiveShadow = true; scene.add(wall);
  // floor tiles + pit
  const tileMat = new THREE.MeshStandardMaterial({ color: 0x6d6f73, roughness: 0.75 });
  for (let i = -6; i < 6; i++) for (let j = -6; j < 6; j++) { const x = (i + 0.5) * 0.5, z = (j + 0.5) * 0.5; const t = new THREE.Mesh(new THREE.BoxGeometry(0.495, 0.08, 0.495), tileMat); t.position.set(x, -0.04, z); t.receiveShadow = true; scene.add(t); tilesG.push({ x, z, mesh: t }); }
  pit = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 0.8, 0.7, 40, 1, true), new THREE.MeshStandardMaterial({ color: 0x2b2018, roughness: 1, side: THREE.BackSide })); pit.position.y = -0.38; pit.visible = false; scene.add(pit);
  const pitFloor = new THREE.Mesh(new THREE.CircleGeometry(1.0, 40), new THREE.MeshStandardMaterial({ color: 0x241a12, roughness: 1 })); pitFloor.rotation.x = -Math.PI / 2; pitFloor.position.y = -0.7; pitFloor.receiveShadow = true; pit.add(pitFloor); pitFloor.position.set(0, -0.32, 0);
  crackDecal = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 3.2), new THREE.MeshBasicMaterial({ map: tex(1024, 1024, (g, w) => { const r = mulberry32(7); g.strokeStyle = 'rgba(15,15,15,0.95)'; g.lineCap = 'round'; for (let k = 0; k < 14; k++) { let x = w / 2, y = w / 2, a = r() * Math.PI * 2; g.lineWidth = 7; g.beginPath(); g.moveTo(x, y); for (let s = 0; s < 18; s++) { a += (r() - 0.5) * 0.7; x += Math.cos(a) * 26; y += Math.sin(a) * 26; g.lineTo(x, y); g.lineWidth = Math.max(1, 7 - s * 0.35); } g.stroke(); } }), transparent: true, depthWrite: false }));
  crackDecal.rotation.x = -Math.PI / 2; crackDecal.position.y = 0.002; crackDecal.visible = false; scene.add(crackDecal);
  // bench
  bench = new THREE.Group();
  const wood = new THREE.MeshStandardMaterial({ color: 0x8a5a33, roughness: 0.7 }), legM = new THREE.MeshStandardMaterial({ color: 0x3b3f45, metalness: 0.8, roughness: 0.4 });
  const top = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.06, 0.76), wood); top.position.y = BENCH_Y - 0.03; bench.add(top);
  for (const [x, z] of [[-0.58, -0.32], [0.58, -0.32], [-0.58, 0.32], [0.58, 0.32]]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.08, BENCH_Y - 0.06, 0.08), legM); l.position.set(x, (BENCH_Y - 0.06) / 2, z); bench.add(l); }
  bench.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); scene.add(bench);
  nailBoard = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.04, 0.18), new THREE.MeshStandardMaterial({ color: 0xc49563, roughness: 0.6 })); nailBoard.position.set(0, BENCH_Y + 0.02, 0); nailBoard.castShadow = true; scene.add(nailBoard);
  // slot meshes (targets, shards, bench pieces, tiles)
  META.slots.forEach((sl) => {
    let m;
    if (sl.kind === 'target') m = targetMesh(META.TARGETS[sl.key]);
    else if (sl.kind === 'shard') m = new THREE.Mesh(new ConvexGeometry(sl.hull.map((p) => new THREE.Vector3(...p))), shardMaterial(META.TARGETS[sl.key]));
    else if (sl.kind === 'tile') m = new THREE.Mesh(new ConvexGeometry(sl.hull.map((p) => new THREE.Vector3(...p))), tileMat);
    else m = new THREE.Mesh(new THREE.BoxGeometry(...sl.size), sl.kind === 'leg' ? legM : wood);
    m.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    m.visible = false; scene.add(m); slotMeshes.push(m);
  });
  // hammer
  hammerHead = new THREE.Mesh(new RoundedBoxGeometry(1, 1, 1, 3, 0.06), new THREE.MeshStandardMaterial({ color: 0x3a3e44, metalness: 1, roughness: 0.3 })); hammerHead.castShadow = true; scene.add(hammerHead);
  hammerHandle = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 20), new THREE.MeshStandardMaterial({ color: 0xb07a45, roughness: 0.6 })); hammerHandle.castShadow = true; scene.add(hammerHandle);
  // dust
  const n = 900, dg = new THREE.BufferGeometry(), dp = new Float32Array(n * 3), ds = new Float32Array(n), da = new Float32Array(n);
  dg.setAttribute('position', new THREE.BufferAttribute(dp, 3)); dg.setAttribute('aSize', new THREE.BufferAttribute(ds, 1)); dg.setAttribute('aAlpha', new THREE.BufferAttribute(da, 1));
  dust = new THREE.Points(dg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uScale: { value: 1000 } }, vertexShader: 'attribute float aSize; attribute float aAlpha; varying float vA; uniform float uScale; void main(){ vec4 mv=modelViewMatrix*vec4(position,1.0); gl_Position=projectionMatrix*mv; gl_PointSize=aSize*uScale/-mv.z; vA=aAlpha; }', fragmentShader: 'varying float vA; void main(){ float r=length(gl_PointCoord-0.5)*2.0; if(r>1.0) discard; gl_FragColor=vec4(vec3(0.72,0.69,0.64), pow(1.0-r,1.6)*vA); }' }));
  dust.frustumCulled = false; dust.userData = { dp, ds, da, dg, n }; scene.add(dust);
  camera = new THREE.PerspectiveCamera(40, W / H, 0.01, 60);
  out = document.createElement('canvas'); out.width = W; out.height = H; outG = out.getContext('2d');
}

function cameraAt(t, sh) {
  // one slow pull-back across the whole run (hook/end use the final framing)
  const T = META.HIT_T, last = T[T.length - 1];
  const s = sh.id === 'main' ? EDIT.at(t).s : last + 1;
  const k = clamp(s / last, 0, 1);
  const d = 0.95 * Math.exp(Math.log(6.2 / 0.95) * smooth(k) ** 1.15);
  const ty = 0.95 + (k * k) * 0.55 - (s > T[8] ? 0.3 * smooth((s - T[8]) / 1.5) : 0);
  camera.position.set(d * 0.42, ty + d * 0.32, d * 0.85); camera.lookAt(0, ty, 0);
}

function setScene(t) {
  const { sh, s } = EDIT.at(t);
  const x = clamp(s * META.REC_HZ, 0, META.frames - 1.001), k = Math.floor(x), f = x - k, S = META.MAXB * 8 + 8;
  const o0 = k * S, o1 = (k + 1) * S;
  META.slots.forEach((sl, i) => {
    const a = o0 + i * 8, b = o1 + i * 8, m = slotMeshes[i];
    if (POS[a] !== 1) { m.visible = false; return; }
    m.visible = true; const B = POS[b] === 1 ? b : a;
    m.position.set(POS[a + 1] + (POS[B + 1] - POS[a + 1]) * f, POS[a + 2] + (POS[B + 2] - POS[a + 2]) * f, POS[a + 3] + (POS[B + 3] - POS[a + 3]) * f);
    m.quaternion.set(POS[a + 4], POS[a + 5], POS[a + 6], POS[a + 7]);
  });
  // nail driven into the board after the first hit
  const nailSlot = META.slots.findIndex((sl) => sl.kind === 'target' && sl.key === 0);
  if (nailSlot >= 0) { const m = slotMeshes[nailSlot]; m.visible = s < META.HIT_T[1] - 0.5; const drive = s >= META.HIT_T[0] ? 0.11 : 0; m.position.y -= drive; }
  nailBoard.visible = s < META.HIT_T[1] - 0.5;
  // hammer
  const hx = POS[o0 + META.MAXB * 8], hy = POS[o0 + META.MAXB * 8 + 1], ang = POS[o0 + META.MAXB * 8 + 3], a = POS[o0 + META.MAXB * 8 + 4], len = POS[o0 + META.MAXB * 8 + 5], px = POS[o0 + META.MAXB * 8 + 6], py = POS[o0 + META.MAXB * 8 + 7];
  const hx1 = POS[o1 + META.MAXB * 8], hy1 = POS[o1 + META.MAXB * 8 + 1], ang1 = POS[o1 + META.MAXB * 8 + 3];
  const HX = hx + (hx1 - hx) * f, HY = hy + (hy1 - hy) * f, AN = ang + (ang1 - ang) * f;
  hammerHead.position.set(HX, HY, 0); hammerHead.rotation.set(0, 0, AN); hammerHead.scale.set(a * 2, len, a * 2);
  const hr = Math.max(0.012, a * 0.28), handleLen = Math.hypot(HX - px, HY - py) + a * 0.6;
  const dir = new THREE.Vector3(HX - px, HY - py, 0).normalize();
  hammerHandle.scale.set(hr, handleLen, hr); hammerHandle.position.set(px + dir.x * (handleLen / 2 - a * 0.6), py + dir.y * (handleLen / 2 - a * 0.6), 0);
  hammerHandle.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
  // bench / floor states from the events
  const ev = META.events;
  const benchE = ev.find((e) => e.result === 'bench'), crackE = ev.find((e) => e.result === 'floorcrack'), breakE = ev.find((e) => e.result === 'floorbreak');
  bench.visible = !(benchE && s >= benchE.t);
  crackDecal.visible = !!(crackE && s >= crackE.t);
  const broken = breakE && s >= breakE.t;
  pit.visible = !!broken;
  for (const tl of tilesG) tl.mesh.visible = !(broken && breakE.tilesBroken.some(([x, z]) => Math.abs(x - tl.x) < 1e-3 && Math.abs(z - tl.z) < 1e-3));
  // dust puffs at every impact (bigger with energy)
  const du = dust.userData; let nd = 0;
  for (const e of ev) {
    const age = s - e.t; if (age < 0 || age > 2.2) continue;
    const r = mulberry32(e.k * 977 + 1), cnt = Math.min(140, 10 + e.k * 13), y0 = e.k >= 9 ? 0.02 : BENCH_Y + 0.02, spread = 0.25 + e.k * 0.12;
    for (let j = 0; j < cnt && nd < du.n; j++) {
      const an = r() * Math.PI * 2, sp = spread * (0.5 + r()), ff = (1 - Math.exp(-2.5 * age)) / 2.5;
      du.dp.set([Math.cos(an) * sp * ff * 2, y0 + r() * 0.4 * ff * (1 + e.k * 0.2), Math.sin(an) * sp * ff * 2], nd * 3);
      du.ds[nd] = (0.03 + e.k * 0.02) * (1 + age * 2); du.da[nd] = 0.35 * (1 - age / 2.2) * Math.min(1, age / 0.05); nd++;
    }
  }
  for (let i = nd; i < du.n; i++) { du.da[i] = 0; du.ds[i] = 0; }
  for (const kk of ['position', 'aSize', 'aAlpha']) du.dg.attributes[kk].needsUpdate = true;
  cameraAt(t, sh);
  dust.material.uniforms.uScale.value = (H / 2) / Math.tan((camera.fov * Math.PI) / 360);
  return { sh, s };
}

function hud(t, sh, s) {
  const g = outG;
  const vg = g.createRadialGradient(W / 2, H * 0.5, H * 0.3, W / 2, H * 0.5, H * 0.78); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.45)'); g.fillStyle = vg; g.fillRect(0, 0, W, H);
  const txt = (text, y, size, fill, bg, sc = 1, a = 1, font = 'InterX') => { if (a <= 0 || sc <= 0) return; g.save(); g.globalAlpha = a; g.translate(W / 2, y); g.scale(sc, sc); g.font = `900 ${size}px "${font}", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; const w = g.measureText(text).width, mw = W - 110; if (w > mw) g.scale(mw / w, mw / w); if (bg) { g.fillStyle = bg; g.beginPath(); g.roundRect(-w / 2 - 26, -size * 0.6, w + 52, size * 1.18, 20); g.fill(); } else { g.lineWidth = size * 0.14; g.lineJoin = 'round'; g.strokeStyle = 'rgba(0,0,0,0.85)'; g.strokeText(text, 0, 0); } g.fillStyle = fill; g.fillText(text, 0, 2); g.restore(); };
  if (sh.id === 'hook') { txt('EVERY HIT, THE HAMMER', 170, 84, '#ffffff', null, easeOutBack(t / 0.3)); txt('GETS 2× HEAVIER', 285, 96, '#10131a', '#ffb020', easeOutBack((t - 0.15) / 0.3), t > 0.15 ? 1 : 0); return; }
  if (sh.id === 'end') { const a = t - sh.v0; txt('HOW MANY HITS TO', 175, 96, '#ffffff', null, easeOutBack(a / 0.3)); txt('BREAK THE PLANET?', 295, 96, '#10131a', '#ff4a5a', easeOutBack((a - 0.15) / 0.3), a > 0.15 ? 1 : 0); return; }
  // which hit is coming / just happened
  let k = META.HIT_T.findIndex((T) => s < T + 0.45); if (k < 0) k = META.HIT_T.length - 1;
  const mass = 2 ** k, tg = META.TARGETS[k], since = s - META.HIT_T[k];
  const col = k < 4 ? '#ffffff' : k < 7 ? '#ffd43b' : k < 9 ? '#ff9f1c' : '#ff3b4a';
  const massTxt = mass >= 1000 ? '1,024 KG' : `${mass} KG`;
  txt(massTxt, 175, 150, col, null, 1);
  g.save(); g.font = '800 40px "JBMono", monospace'; g.textAlign = 'center'; g.fillStyle = '#fff'; g.lineWidth = 8; g.strokeStyle = 'rgba(0,0,0,0.8)'; g.strokeText(`HIT #${k + 1}  ·  VS ${tg.name}`, W / 2, 282); g.fillText(`HIT #${k + 1}  ·  VS ${tg.name}`, W / 2, 282); g.restore();
  const e = META.events[k];
  if (e && since >= 0) {
    const label = { driven: ['NAILED IT', '#d8e4ff'], broken: ['DESTROYED', '#ff4a5a'], survived: ['IT SURVIVED!', '#2fd06a'], bench: ['THE BENCH BROKE', '#ff9f1c'], floorcrack: ['THE FLOOR CRACKED', '#ff9f1c'], floorbreak: ['THE FLOOR IS GONE', '#ff3b4a'] }[e.result];
    txt(label[0], 380, 56, '#10131a', label[1], easeOutBack(since / 0.25), 1);
  }
}

function frame(fi) {
  const t = fi / FPS, { sh, s } = setScene(t);
  renderer.render(scene, camera); outG.drawImage(renderer.domElement, 0, 0);
  let fl = sh.id === 'main' ? Math.max(0, 0.6 * (1 - (t - sh.v0) / 0.2)) : 0;
  for (const e of META.events) { const a = s - e.t; if (a >= 0 && a < 0.1 && e.k >= 7) fl = Math.max(fl, 0.08 * (e.k - 6) * (1 - a / 0.1)); }
  if (fl > 0) { outG.fillStyle = `rgba(255,255,255,${Math.min(0.7, fl)})`; outG.fillRect(0, 0, W, H); }
  hud(t, sh, s);
  return out.toDataURL('image/jpeg', 0.93);
}

function events() {
  const ev = [];
  for (const sh of EDIT.shots) {
    if (sh.id === 'end') continue;
    for (const e of META.events) { const u = sh.id === 'main' ? e.t - 0.55 : (e.t - (META.HIT_T[META.HIT_T.length - 1] - 0.55)) / 0.75; if (u >= 0 && u < sh.v1 - sh.v0) ev.push({ ...e, t: sh.v0 + u, hook: sh.id === 'hook' }); }
    if (sh.id === 'main') for (const T of META.HIT_T) { const u = T - 0.55 - 0.35; if (u > 0) ev.push({ type: 'whoosh', t: sh.v0 + u }); }
  }
  ev.push({ type: 'cut', t: 1.4 }); ev.push({ type: 'endtext', t: EDIT.shots[2].v0 }); ev.push({ type: 'end', t: EDIT.total });
  return ev.sort((a, b) => a.t - b.t);
}

window.__init = init;
window.__frame = frame;
window.__events = events;
window.__info = () => ({ total: EDIT.total, frames: Math.round(EDIT.total * FPS), shots: EDIT.shots.map((s) => ({ id: s.id, v0: s.v0, v1: s.v1 })), impacts: META.events, masses: null });
