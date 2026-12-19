// Biscuit, Granny's orange cat with nine lives, in the same cel-shaded look as Granny (toon ramp, ink outlines,
// a face drawn on a canvas wrapped on the head). makeCat() -> C with pose(p), setFace(name, look) and the
// states the story needs: flat (squished), fluff (lightning), frozen (ice cube), toast (Death Valley), dizzy, sweater,
// fishbowl helmet. makeGhost() is the little ghost cat that floats up when a life is lost.
import * as THREE from 'three';
import { toon, M, canvasTex, between } from '../epgranny/toon3d.js';

const V = (...a) => new THREE.Vector3(...a);
const ORANGE0 = 0xf0892a, CREAM0 = 0xffe6c4, PINK = 0xff9fb0, PAW = 0xfff4e6;
const PAL0 = { fur: '#f0892a', dark: '#d96a14', cream: '#ffe6c4' };

// ---- the face: an equirect canvas, front at u = 0.5 -------------------------------------------------------------
const FW = 1024, FH = 512, EX = 62, EY = 0.45 * FH; // eyes at u = 0.5 +- EX px, latitude ~ +9 deg
function drawFace(ctx, name, look = [0, 0], pal = PAL0) {
  const w = FW, h = FH, cx = w / 2;
  ctx.fillStyle = pal.fur; ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = pal.dark; // tabby stripes over the top and the back of the head
  for (let i = -3; i <= 3; i++) { ctx.beginPath(); ctx.ellipse(cx + i * 46, h * 0.2, 13, h * 0.17, i * 0.08, 0, 7); ctx.fill(); }
  for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.ellipse(w * (0.05 + i * 0.03), h * 0.35, 12, h * 0.2, 0, 0, 7); ctx.fill(); ctx.beginPath(); ctx.ellipse(w * (0.95 - i * 0.03), h * 0.35, 12, h * 0.2, 0, 0, 7); ctx.fill(); }
  ctx.fillStyle = pal.cream; // muzzle and chin
  ctx.beginPath(); ctx.ellipse(cx - 34, h * 0.585, 48, 34, 0, 0, 7); ctx.ellipse(cx + 34, h * 0.585, 48, 34, 0, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.ellipse(cx, h * 0.67, 70, 48, 0, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(255,120,130,0.35)'; ctx.beginPath(); ctx.ellipse(cx - 118, h * 0.56, 26, 15, 0, 0, 7); ctx.ellipse(cx + 118, h * 0.56, 26, 15, 0, 0, 7); ctx.fill();
  const ink = '#1b1022'; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const eye = (sx, open, pupil = 1) => { // open: 0 shut .. 1 wide; pupil: slit width
    const x = cx + sx * EX, y = EY;
    if (open <= 0.05) { ctx.strokeStyle = ink; ctx.lineWidth = 9; ctx.beginPath(); ctx.arc(x, y - 6, 26, 0.25 * Math.PI, 0.75 * Math.PI); ctx.stroke(); return; }
    ctx.fillStyle = '#fff'; ctx.strokeStyle = ink; ctx.lineWidth = 8;
    ctx.beginPath(); ctx.ellipse(x, y, 34, 40 * open, 0, 0, 7); ctx.fill(); ctx.stroke();
    ctx.save(); ctx.beginPath(); ctx.ellipse(x, y, 32, 38 * open, 0, 0, 7); ctx.clip();
    const px = x + look[0] * 14, py = y - look[1] * 12;
    ctx.fillStyle = '#7ccf3e'; ctx.beginPath(); ctx.ellipse(px, py, 24, 30, 0, 0, 7); ctx.fill();
    ctx.fillStyle = ink; ctx.beginPath(); ctx.ellipse(px, py, 7 * pupil, 24, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(px - 9, py - 12, 6, 0, 7); ctx.fill();
    ctx.restore();
  };
  const lid = (sx, k, tilt = 0) => { // a flat upper lid covering k of the eye, tilted (grumpy)
    const x = cx + sx * EX, y = EY;
    ctx.fillStyle = pal.fur; ctx.strokeStyle = ink; ctx.lineWidth = 8;
    ctx.beginPath(); ctx.moveTo(x - 40, y - 44 + 70 * k - tilt * sx * 14); ctx.lineTo(x + 40, y - 44 + 70 * k + tilt * sx * 14); ctx.lineTo(x + 40, y - 60); ctx.lineTo(x - 40, y - 60); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(x - 36, y - 44 + 70 * k - tilt * sx * 13); ctx.lineTo(x + 36, y - 44 + 70 * k + tilt * sx * 13); ctx.stroke();
  };
  const spiral = (sx) => { const x = cx + sx * EX, y = EY; ctx.strokeStyle = ink; ctx.lineWidth = 6; ctx.beginPath(); for (let a = 0; a < 16; a += 0.2) { const r = a * 2.1; ctx.lineTo(x + Math.cos(a * sx) * r, y + Math.sin(a * sx) * r); } ctx.stroke(); };
  // nose and mouth
  const ny = h * 0.545;
  ctx.fillStyle = '#ff7f98'; ctx.strokeStyle = ink; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(cx - 13, ny - 6); ctx.lineTo(cx + 13, ny - 6); ctx.lineTo(cx, ny + 8); ctx.closePath(); ctx.fill(); ctx.stroke();
  const mouthW = () => { ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(cx, ny + 8); ctx.lineTo(cx, ny + 18); ctx.arc(cx - 14, ny + 18, 14, 0, Math.PI); ctx.moveTo(cx + 28, ny + 18); ctx.arc(cx + 14, ny + 18, 14, 0, Math.PI); ctx.stroke(); };
  const mouthO = (r) => { ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(cx, ny + 8); ctx.lineTo(cx, ny + 14); ctx.stroke(); ctx.fillStyle = '#6a1626'; ctx.beginPath(); ctx.ellipse(cx, ny + 30, 16 * r, 18 * r, 0, 0, 7); ctx.fill(); ctx.stroke(); };
  const frown = () => { ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(cx, ny + 8); ctx.lineTo(cx, ny + 16); ctx.moveTo(cx - 24, ny + 30); ctx.quadraticCurveTo(cx, ny + 14, cx + 24, ny + 30); ctx.stroke(); };
  const smile = () => { ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(cx, ny + 8); ctx.lineTo(cx, ny + 14); ctx.stroke(); ctx.fillStyle = '#6a1626'; ctx.beginPath(); ctx.moveTo(cx - 26, ny + 16); ctx.quadraticCurveTo(cx, ny + 52, cx + 26, ny + 16); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#ff8fa3'; ctx.beginPath(); ctx.ellipse(cx, ny + 32, 10, 6, 0, 0, 7); ctx.fill(); };
  const hiss = () => { mouthO(1.25); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(cx - 14, ny + 14); ctx.lineTo(cx - 9, ny + 28); ctx.lineTo(cx - 5, ny + 14); ctx.moveTo(cx + 14, ny + 14); ctx.lineTo(cx + 9, ny + 28); ctx.lineTo(cx + 5, ny + 14); ctx.fill(); };
  switch (name) {
    case 'scared': eye(-1, 1.15, 0.6); eye(1, 1.15, 0.6); mouthO(0.8);
      ctx.fillStyle = '#9fe3ff'; ctx.strokeStyle = ink; ctx.lineWidth = 4; ctx.beginPath(); ctx.ellipse(cx + 150, EY - 40, 12, 18, 0, 0, 7); ctx.fill(); ctx.stroke(); break;
    case 'shock': eye(-1, 1.25, 0.35); eye(1, 1.25, 0.35); mouthO(1.2); break;
    case 'grumpy': eye(-1, 1, 1.4); eye(1, 1, 1.4); lid(-1, 0.5, -1); lid(1, 0.5, -1); frown(); break;
    case 'angry': eye(-1, 1, 0.8); eye(1, 1, 0.8); lid(-1, 0.42, -1.6); lid(1, 0.42, -1.6); hiss(); break;
    case 'happy': eye(-1, 0); eye(1, 0); smile(); break;
    case 'sleep': eye(-1, 0); eye(1, 0); mouthW(); break;
    case 'dizzy': spiral(-1); spiral(1); mouthO(0.7); break;
    case 'smug': eye(-1, 1, 1.2); eye(1, 1, 1.2); lid(-1, 0.45, 0.4); lid(1, 0.45, 0.4); mouthW(); break;
    case 'want': eye(-1, 1.2, 2.6); eye(1, 1.2, 2.6); mouthW(); break; // big round pupils: a light to chase
    default: eye(-1, 1, 1); eye(1, 1, 1); mouthW(); // calm
  }
}

function capsule(r, len, color, o = {}) { const g = new THREE.CapsuleGeometry(r, len, 6, 14); return M(g, toon(color), { ink: o.ink ?? 1, shadow: true, receive: false }); }

// opts (Ep18): another cat from the same model: { fur, dark, cream (hex numbers), fangs }
export function makeCat(opts = {}) {
  const ORANGE = opts.fur ?? ORANGE0, CREAM = opts.cream ?? CREAM0, DARK = opts.dark ?? 0xd96a14;
  const hx = (n) => '#' + n.toString(16).padStart(6, '0'), pal = { fur: hx(ORANGE), dark: hx(DARK), cream: hx(CREAM) };
  const root = new THREE.Group(); root.name = 'biscuit';
  const body = capsule(0.115, 0.16, ORANGE); root.add(body); body.userData.len = 0.39;
  const belly = M(new THREE.SphereGeometry(0.1, 20, 14), toon(CREAM), { ink: 0, receive: false }); body.add(belly); belly.position.set(0, 0.0, 0.03); belly.scale.set(0.9, 1.5, 0.95);
  const sweater = M(new THREE.CapsuleGeometry(0.121, 0.13, 6, 14), toon(0xffffff, { map: canvasTex(256, 256, (c, w, h) => {
    c.fillStyle = '#d8243a'; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; for (let y = 30; y < h; y += 64) c.fillRect(0, y, w, 16);
    c.strokeStyle = 'rgba(0,0,0,0.18)'; c.lineWidth = 3; for (let x = 0; x < w; x += 12) for (let y = 0; y < h; y += 12) { c.beginPath(); c.moveTo(x, y); c.lineTo(x + 6, y + 8); c.lineTo(x + 12, y); c.stroke(); }
  }) }), { ink: 1, receive: false }); body.add(sweater); sweater.position.y = 0.01; sweater.visible = false;
  // head
  const head = new THREE.Group(); root.add(head);
  const faceCanvas = document.createElement('canvas'); faceCanvas.width = FW; faceCanvas.height = FH;
  const faceTex = new THREE.CanvasTexture(faceCanvas); faceTex.colorSpace = THREE.SRGBColorSpace; faceTex.anisotropy = 4;
  const skull = M(new THREE.SphereGeometry(0.135, 40, 28, -Math.PI / 2), toon(0xffffff, { map: faceTex }), { ink: 1, receive: false }); head.add(skull); skull.scale.set(1.08, 0.94, 1);
  const cheeks = M(new THREE.SphereGeometry(0.06, 16, 12), toon(CREAM), { ink: 0, receive: false, pos: [0, -0.06, 0.1], scale: [1.6, 0.7, 0.8] }); head.add(cheeks);
  for (const s of [-1, 1]) {
    const ear = M(new THREE.ConeGeometry(0.058, 0.11, 4), toon(ORANGE), { ink: 1, receive: false, pos: [s * 0.08, 0.115, -0.01], rot: [-0.15, Math.PI / 4, s * -0.38] }); head.add(ear);
    const inner = M(new THREE.ConeGeometry(0.036, 0.07, 4), toon(PINK), { ink: 0, receive: false, pos: [0, -0.012, 0.022], rot: [0.08, 0, 0] }); ear.add(inner);
    for (const a of [-0.12, 0.1]) {
      const wk = M(new THREE.CylinderGeometry(0.0022, 0.0022, 0.13, 4), new THREE.MeshBasicMaterial({ color: 0x3a2a30 }), { ink: 0, shadow: false, receive: false });
      wk.position.set(s * 0.12, -0.045 + a * 0.1, 0.105); wk.rotation.set(0, 0, s * (Math.PI / 2 + a)); head.add(wk);
    }
  }
  const fangs = []; if (opts.fangs) for (const sx of [-1, 1]) { const f = M(new THREE.ConeGeometry(0.014, 0.12, 10), toon(0xfffbef), { ink: 0.8, receive: false, pos: [sx * 0.035, -0.12, 0.115], rot: [Math.PI + 0.12, 0, 0] }); head.add(f); fangs.push(f); }
  const bowl = M(new THREE.SphereGeometry(0.22, 32, 20), new THREE.MeshToonMaterial({ color: 0xcff4ff, gradientMap: null, transparent: true, opacity: 0.28, depthWrite: false }), { ink: 0.5, shadow: false, receive: false });
  head.add(bowl); bowl.position.set(0, -0.01, 0.01); bowl.visible = false; bowl.renderOrder = 5;
  // legs and paws
  const legs = [], paws = [];
  for (let i = 0; i < 4; i++) { const l = capsule(0.032, 0.1, ORANGE); root.add(l); legs.push(l); const p = M(new THREE.SphereGeometry(0.04, 16, 10), toon(PAW), { ink: 1, receive: false, scale: [1, 0.7, 1.25] }); root.add(p); paws.push(p); }
  // tail: 7 segments
  const tail = []; for (let i = 0; i < 7; i++) { const s = capsule(0.03 - i * 0.002, 0.04, i === 6 ? DARK : ORANGE); root.add(s); tail.push(s); }
  // effects: the ice block, the lightning fluff, the dizzy stars
  const ice = M(new THREE.BoxGeometry(0.62, 0.66, 0.72, 1, 1, 1), new THREE.MeshToonMaterial({ color: 0xbfeaff, transparent: true, opacity: 0.55, depthWrite: false }), { ink: 1.4, shadow: false, receive: false });
  root.add(ice); ice.position.set(0, 0.3, 0.04); ice.visible = false; ice.renderOrder = 4;
  const fluffGeo = new THREE.IcosahedronGeometry(0.26, 2); { const p = fluffGeo.attributes.position, v = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const n = Math.sin(v.x * 61 + v.y * 37) * Math.cos(v.z * 53 + v.y * 11); v.multiplyScalar(1 + 0.32 * Math.max(0, n)); p.setXYZ(i, v.x, v.y, v.z); } fluffGeo.computeVertexNormals(); }
  const fluff = M(fluffGeo, toon(ORANGE), { ink: 1, receive: false }); root.add(fluff); fluff.visible = false;
  const stars = []; for (let i = 0; i < 3; i++) { const s = M(new THREE.OctahedronGeometry(0.03, 0), toon(0xffe23a, { emissive: 0x6a5000 }), { ink: 0.8, receive: false }); s.scale.set(1, 1, 0.4); head.add(s); s.visible = false; stars.push(s); }
  const furMats = [body, ...legs, ...tail].map((m) => m.material);
  furMats.push(skull.material, fluff.material);

  let face = '', faceLook = '';
  const C = { root, body, head, skull, legs, paws, tail, sweater, bowl, ice, fluff,
    setFace(name = 'calm', look = [0, 0]) {
      const key = `${name}|${look.map((x) => x.toFixed(1)).join(',')}`; if (key === face + faceLook) return; face = name; faceLook = key.slice(name.length);
      drawFace(faceCanvas.getContext('2d'), name, look, pal); faceTex.needsUpdate = true;
    },
    // p: { sit 0..1, run: phase or null, speed, crouch 0..1, head: [pitch, yaw, roll], tail 0..1 (up), wag, t,
    //      flat 0..1, fluff 0..1, frozen bool, toast 0..1, dizzy bool, stretch (jump) 0..1, tuck 0..1 }
    pose(p = {}) {
      const t = p.t ?? 0, sit = p.sit ?? 0, crouch = p.crouch ?? 0, run = p.run;
      const bob = run != null ? Math.abs(Math.sin(run)) * 0.03 : Math.sin(t * 2.2) * 0.004;
      const H = V(0, 0.15 - crouch * 0.05 + bob, -0.1), ang = -sit * 0.75 + (p.stretch ?? 0) * 0.25 - (p.tuck ?? 0) * 0.2;
      const Cp = H.clone().add(V(0, 0.22 * Math.sin(-ang) + 0.01, 0.22 * Math.cos(ang)));
      between(body, H, Cp, body.userData.len * 0.62); body.scale.x = body.scale.z = 1;
      const hp = Cp.clone().add(V(0, 0.15 - crouch * 0.04, 0.07 - crouch * 0.02));
      head.position.copy(hp); const hd = p.head || [0, 0, 0];
      head.rotation.set(hd[0] + Math.sin(t * 1.7) * 0.02, hd[1], hd[2]);
      // legs: front from the chest, back from the hips; run swings them in opposite pairs
      const st = (p.stretch ?? 0), tk = (p.tuck ?? 0);
      for (let i = 0; i < 4; i++) {
        const front = i < 2, s = i % 2 ? 1 : -1, ph = run != null ? run + (front ? 0 : Math.PI) + (s > 0 ? 0.5 : 0) : 0;
        const top = (front ? Cp.clone().add(V(s * 0.065, -0.06, 0.0)) : H.clone().add(V(s * 0.075, -0.02, 0.02)));
        let paw;
        if (front) paw = V(s * 0.07, 0.02, Cp.z + 0.04 + (run != null ? Math.sin(ph) * 0.09 : 0) + st * 0.12);
        else paw = V(s * 0.08, 0.02, H.z + (sit ? 0.12 * sit : 0) + (run != null ? Math.sin(ph) * 0.09 : 0) - st * 0.12);
        if (run != null) paw.y += Math.max(0, Math.cos(ph)) * 0.05;
        if (tk) paw.lerp(top.clone().add(V(0, -0.06, front ? 0.03 : -0.02)), tk);
        between(legs[i], top, paw, 0.164); paws[i].position.copy(paw); paws[i].position.y -= 0.005;
      }
      // tail: up and curling at the tip, wagging
      const up = p.tail ?? 0.6, wag = Math.sin(t * (p.wag ?? 1.6)) * 0.35;
      let a = H.clone().add(V(0, 0.03, -0.1));
      for (let i = 0; i < 7; i++) {
        const k = (i + 1) / 7, th = -0.4 + up * 1.6 * k + (i > 4 ? up * 0.8 : 0);
        const dir = V(Math.sin(wag * k) * 0.5, Math.sin(th), -Math.cos(th)).normalize();
        const b = a.clone().addScaledVector(dir, 0.055); between(tail[i], a, b, 0.1); a = b;
      }
      // states
      const fl = p.flat ?? 0; root.scale.set(1 + 0.9 * fl, 1 - 0.88 * fl, 1 + 0.5 * fl);
      const fz = p.fluff ?? 0; fluff.visible = fz > 0.01; if (fluff.visible) { fluff.position.copy(H.clone().lerp(Cp, 0.5)); fluff.scale.setScalar(0.6 + 0.6 * fz); fluff.rotation.set(t * 0.3, t * 0.5, 0); }
      for (const l of [...legs, body]) l.visible = fz < 0.6;
      ice.visible = !!p.frozen;
      const tc = new THREE.Color(ORANGE).lerp(new THREE.Color(0x5a2a12), p.toast ?? 0);
      for (const m of furMats) if (m !== skull.material) m.color.copy(tc);
      skull.material.color.setScalar(1 - 0.55 * (p.toast ?? 0)); if (p.frozen) skull.material.color.setRGB(0.8, 0.92, 1);
      stars.forEach((s, i) => { s.visible = !!p.dizzy; const a2 = t * 5 + i * 2.1; s.position.set(Math.cos(a2) * 0.17, 0.17 + Math.sin(a2 * 2) * 0.02, Math.sin(a2) * 0.17); s.rotation.y = t * 6; });
    },
  };
  C.setFace('calm'); C.pose();
  return C;
}

// The little ghost cat: white, see-through, with a halo; floats up and fades (k 0..1 over the float).
export function makeGhost() {
  const g = new THREE.Group();
  const mat = new THREE.MeshToonMaterial({ color: 0xffffff, emissive: 0x8fb8ff, emissiveIntensity: 0.35, transparent: true, opacity: 0.8, depthWrite: false });
  const b = M(new THREE.SphereGeometry(0.12, 20, 14), mat, { ink: 0.6, receive: false, shadow: false, scale: [1, 1.2, 0.9] }); g.add(b);
  const h = M(new THREE.SphereGeometry(0.1, 20, 14), mat, { ink: 0.6, receive: false, shadow: false, pos: [0, 0.17, 0.02] }); g.add(h);
  for (const s of [-1, 1]) g.add(M(new THREE.ConeGeometry(0.04, 0.08, 4), mat, { ink: 0.6, receive: false, shadow: false, pos: [s * 0.06, 0.26, 0.01], rot: [0, Math.PI / 4, s * -0.4] }));
  const eyes = new THREE.MeshBasicMaterial({ color: 0x1b1022 });
  for (const s of [-1, 1]) g.add(M(new THREE.SphereGeometry(0.014, 8, 6), eyes, { ink: 0, pos: [s * 0.035, 0.19, 0.095], shadow: false, receive: false }));
  const halo = M(new THREE.TorusGeometry(0.07, 0.012, 8, 28), toon(0xffd84a, { emissive: 0x7a5a00 }), { ink: 0.7, receive: false, shadow: false, pos: [0, 0.33, 0], rot: [Math.PI / 2 - 0.2, 0, 0] }); g.add(halo);
  g.visible = false;
  g.userData.float = (t0, t, at) => { // at: where it starts (world position)
    const k = (t - t0) / 1.6; g.visible = k > 0 && k < 1; if (!g.visible) return;
    g.position.set(at.x + Math.sin(k * 9) * 0.08, at.y + 0.15 + k * 1.1, at.z); g.rotation.y = Math.sin(k * 5) * 0.4;
    mat.opacity = 0.8 * (1 - Math.max(0, (k - 0.6) / 0.4)); g.scale.setScalar(0.6 + 0.4 * Math.min(1, k * 4));
  };
  return g;
}
