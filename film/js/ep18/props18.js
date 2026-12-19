// Ep18's characters and props, in the Granny cel-shaded look (toon ramp + ink outlines, bright cartoon colours):
// the T-rex, the woolly mammoth, the rock from space, the time portal, the chair's rocket and buttons, the pyramids,
// Bastet's statue, Biscuit's golden collar, cushion and fish, cat mummies, the Cyprus dig.
import * as THREE from 'three';
import { toon, M, canvasTex, between } from '../epgranny/toon3d.js';
import { mulberry32 } from '../util.js';

const V = (...a) => new THREE.Vector3(...a);
const cap = (r, len, mat, o = {}) => M(new THREE.CapsuleGeometry(r, len, 6, 16), mat, { ink: o.ink ?? 1, receive: false, ...o });
const INKC = '#1b1022';

// ---- T-rex: ~12 m long, hips ~3.1 m up, facing +z, origin on the ground between the feet ------------------------------
// pose({ t, walk (phase or null), jaw 0..1, head [pitch, yaw], reach 0..1 (the tiny arms grab forward), sniff 0..1,
//        lean (body pitch), tail (wag amount), blink })
export function makeTRex() {
  const g = new THREE.Group(), green = toon(0x58b84e), dark = toon(0x2f8a3a), belly = toon(0xeadf9a), white = toon(0xfffbef), mouthM = toon(0x9a1f2e);
  const body = new THREE.Group(); g.add(body);
  const torso = cap(1.05, 2.3, green); body.add(torso); torso.rotation.x = Math.PI / 2; torso.scale.set(1, 1, 1.12);
  const tum = M(new THREE.SphereGeometry(0.95, 24, 16), belly, { ink: 0, receive: false, pos: [0, -0.42, 0.25], scale: [0.85, 0.62, 1.45] }); body.add(tum);
  const spikes = []; for (let i = 0; i < 7; i++) { const s = M(new THREE.ConeGeometry(0.14, 0.34, 4), dark, { ink: 0.8, receive: false, pos: [0, 1.05, 1.3 - i * 0.42] }); body.add(s); spikes.push(s); }
  // neck and head (the head turns at the neck)
  const neck = new THREE.Group(); body.add(neck); neck.position.set(0, 0.55, 1.55);
  const neckM = cap(0.62, 0.7, green); neck.add(neckM); neckM.rotation.x = 0.9; neckM.position.set(0, 0.25, 0.3);
  const head = new THREE.Group(); neck.add(head); head.position.set(0, 0.7, 0.75);
  const skull = M(new THREE.SphereGeometry(0.62, 28, 20), green, { receive: false, scale: [1, 0.82, 1.15] }); head.add(skull);
  const snout = cap(0.4, 0.95, green); head.add(snout); snout.rotation.x = Math.PI / 2; snout.position.set(0, -0.08, 0.85); snout.scale.set(1.12, 1, 0.82);
  const jaw = new THREE.Group(); head.add(jaw); jaw.position.set(0, -0.28, 0.1);
  const jawM = cap(0.3, 1.05, belly); jaw.add(jawM); jawM.rotation.x = Math.PI / 2; jawM.position.set(0, -0.1, 0.78); jawM.scale.set(1.15, 1, 0.7);
  const inside = M(new THREE.SphereGeometry(0.36, 20, 14), mouthM, { ink: 0, receive: false, pos: [0, 0.05, 0.75], scale: [0.85, 0.5, 1.6] }); jaw.add(inside);
  const tongue = M(new THREE.SphereGeometry(0.2, 16, 10), toon(0xff6b88), { ink: 0, receive: false, pos: [0, 0.06, 0.7], scale: [1, 0.35, 1.8] }); jaw.add(tongue);
  for (const sx of [-1, 1]) for (let i = 0; i < 6; i++) {
    const z = 0.45 + i * 0.2, x = sx * (0.36 - i * 0.025);
    head.add(M(new THREE.ConeGeometry(0.05, 0.2 - i * 0.012, 6), white, { ink: 0.6, receive: false, pos: [x, -0.42, z], rot: [Math.PI, 0, 0] }));
    jaw.add(M(new THREE.ConeGeometry(0.045, 0.16, 6), white, { ink: 0.6, receive: false, pos: [x * 0.95, 0.12, z + 0.05] }));
  }
  const eyes = [];
  for (const sx of [-1, 1]) {
    const e = M(new THREE.SphereGeometry(0.15, 18, 12), white, { ink: 1, receive: false, pos: [sx * 0.42, 0.2, 0.32] }); head.add(e);
    const p = M(new THREE.SphereGeometry(0.075, 12, 10), toon(0x1b1022), { ink: 0, receive: false, pos: [sx * 0.04, 0.0, 0.1] }); e.add(p);
    const lid = M(new THREE.SphereGeometry(0.16, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2), green, { ink: 0.8, receive: false, pos: [0, 0.01, 0] }); e.add(lid); lid.rotation.x = -0.9;
    const brow = cap(0.07, 0.3, dark); head.add(brow); brow.rotation.set(0, 0, sx * 1.25); brow.position.set(sx * 0.38, 0.38, 0.4);
    eyes.push({ e, p, lid, brow });
    head.add(M(new THREE.SphereGeometry(0.04, 10, 8), toon(0x1b1022), { ink: 0, receive: false, pos: [sx * 0.15, 0.12, 1.35] }));
  }
  // tail: 8 segments
  const tail = []; for (let i = 0; i < 8; i++) { const s = cap(0.78 * (1 - i / 9), 0.5, green); g.add(s); tail.push(s); }
  // legs and the tiny arms
  const legs = [-1, 1].map((sx) => { const thigh = cap(0.55, 1.0, green), shin = cap(0.3, 1.0, green), foot = cap(0.24, 0.55, green); g.add(thigh, shin, foot);
    const claws = [-1, 0, 1].map((k) => { const c = M(new THREE.ConeGeometry(0.07, 0.25, 6), white, { ink: 0.6, receive: false }); g.add(c); return [c, k]; }); return { sx, thigh, shin, foot, claws }; });
  const arms = [-1, 1].map((sx) => { const up = cap(0.11, 0.3, green), lo = cap(0.09, 0.28, green); body.add(up, lo); const cl = [0, 1].map(() => { const c = M(new THREE.ConeGeometry(0.04, 0.13, 6), white, { ink: 0.5, receive: false }); body.add(c); return c; }); return { sx, up, lo, cl }; });
  const T = { group: g, body, head, jaw, neck, tail, legs, arms, eyes };
  T.pose = (p = {}) => {
    const t = p.t ?? 0, wk = p.walk, s = wk != null ? Math.sin(wk) : 0, c = wk != null ? Math.cos(wk) : 0;
    const bob = wk != null ? Math.abs(c) * 0.12 : Math.sin(t * 1.3) * 0.03;
    body.position.set(0, 3.15 + bob - (p.sniff ?? 0) * 0.5, 0); body.rotation.set((p.lean ?? 0) + (p.sniff ?? 0) * 0.25 + 0.03 * Math.sin(t * 1.1), wk != null ? s * 0.04 : 0, wk != null ? s * 0.03 : 0);
    const hd = p.head || [0, 0];
    neck.rotation.set(hd[0] * 0.5 + (p.sniff ?? 0) * 0.35, hd[1] * 0.5, 0);
    head.rotation.set(hd[0] * 0.5 + (p.jaw ?? 0) * -0.25 + (p.sniff ?? 0) * 0.2, hd[1] * 0.5, 0);
    jaw.rotation.x = (p.jaw ?? 0) * 0.85;
    const bl = p.blink ? 1 : 0;
    eyes.forEach(({ lid, p: pu }) => { lid.rotation.x = lerp(-0.9, 0.35, bl); pu.position.set(0, -(p.look ?? 0) * 0.05, 0.1); });
    // tail from the back of the body, swinging
    g.updateMatrixWorld(true); body.updateMatrixWorld(true);
    let a = body.localToWorld(V(0, 0.15, -1.55)); a = g.worldToLocal(a);
    for (let i = 0; i < 8; i++) { const k = (i + 1) / 8, sw = Math.sin(t * 1.6 - i * 0.5) * (p.tail ?? 0.25) * k;
      const b = a.clone().add(V(sw * 0.9, -0.12 + 0.05 * k, -0.62)); between(tail[i], a, b, 0.5 + 2 * 0.78 * (1 - i / 9) * 0.5); tail[i].scale.x = tail[i].scale.z = 1; a = b; }
    // legs: hip -> knee (forward) -> ankle (back) -> toe
    legs.forEach(({ sx, thigh, shin, foot, claws }) => {
      const ph = wk != null ? wk + (sx > 0 ? Math.PI : 0) : 0, sw = wk != null ? Math.sin(ph) : 0, lift = wk != null ? Math.max(0, Math.cos(ph)) * 0.5 : 0;
      const hip = V(sx * 0.75, body.position.y - 0.2, -0.15), toe = V(sx * 0.8, 0.12 + lift * 0.4, 0.75 + sw * 1.1);
      const ankle = V(sx * 0.8, 0.45 + lift, -0.05 + sw * 1.0), knee = V(sx * 0.82, 1.75 + lift * 0.4, 0.55 + sw * 0.6);
      between(thigh, hip, knee, 2.1); thigh.scale.x = thigh.scale.z = 1; between(shin, knee, ankle, 1.6); shin.scale.x = shin.scale.z = 1; between(foot, ankle, toe, 1.03); foot.scale.x = foot.scale.z = 1;
      claws.forEach(([cl, k]) => { cl.position.set(toe.x + k * 0.16, toe.y - 0.04, toe.z + 0.2); cl.rotation.set(Math.PI / 2, 0, 0); });
    });
    // the tiny arms: tucked, or reaching forward (and flapping) for the yarn
    const r = p.reach ?? 0;
    arms.forEach(({ sx, up, lo, cl }, i) => {
      const fl = Math.sin(t * 14 + i * 2) * 0.12 * r;
      const sh = V(sx * 0.72, -0.3, 1.75), el = V(sx * 0.86, -0.68 + 0.2 * r, 2.05 + 0.2 * r), hand = V(sx * 0.76, -0.55 + 0.45 * r + fl, 2.38 + 0.4 * r);
      between(up, sh, el, 0.52); up.scale.x = up.scale.z = 1; between(lo, el, hand, 0.46); lo.scale.x = lo.scale.z = 1;
      cl.forEach((c, j) => { c.position.copy(hand).add(V(sx * 0.03 * (j ? 1 : -1), -0.05, 0.08)); c.rotation.set(Math.PI / 2 + 0.6, 0, 0); });
    });
  };
  T.pose();
  return T;
}
const lerp = (a, b, k) => a + (b - a) * k;

// ---- woolly mammoth: ~3.4 m at the shoulder, facing +z, origin on the ground ------------------------------------------
// pose({ t, walk, trunk 0..1 (curls up), lift [x, y, z] (the trunk tip goes there, local), head, earFlap })
export function makeMammoth() {
  const g = new THREE.Group(), fur = toon(0x9a5a34), fur2 = toon(0x7a4022), ivory = toon(0xfff3da), skin = toon(0x5a3a2a);
  const body = new THREE.Group(); g.add(body); body.position.y = 2.4;
  const torso = M(new THREE.SphereGeometry(1.5, 30, 22), fur, { receive: false, scale: [1.0, 0.95, 1.35] }); body.add(torso);
  const hump = M(new THREE.SphereGeometry(0.9, 24, 16), fur, { receive: false, pos: [0, 1.05, 0.7], scale: [1, 0.8, 1.1] }); body.add(hump);
  // a shaggy fringe hanging under the belly
  const rnd = mulberry32(4);
  for (let i = 0; i < 26; i++) { const a = (i / 26) * Math.PI * 2, x = Math.cos(a) * 1.25, z = Math.sin(a) * 1.75; const f = M(new THREE.ConeGeometry(0.22, 0.9 + rnd() * 0.4, 5), i % 2 ? fur : fur2, { ink: 0.7, receive: false, pos: [x, -0.95, z], rot: [Math.PI, a, 0] }); body.add(f); }
  const head = new THREE.Group(); body.add(head); head.position.set(0, 0.85, 1.75);
  head.add(M(new THREE.SphereGeometry(0.85, 26, 18), fur, { receive: false, scale: [1, 1.15, 0.95] }));
  head.add(M(new THREE.SphereGeometry(0.5, 20, 14), fur2, { receive: false, pos: [0, 0.75, -0.1], scale: [1, 0.8, 1] })); // the dome
  for (const sx of [-1, 1]) {
    const e = M(new THREE.SphereGeometry(0.1, 14, 10), toon(0xffffff), { ink: 0.8, receive: false, pos: [sx * 0.45, 0.25, 0.62] }); head.add(e);
    e.add(M(new THREE.SphereGeometry(0.055, 10, 8), toon(0x1b1022), { ink: 0, receive: false, pos: [0, 0, 0.06] }));
    const ear = M(new THREE.SphereGeometry(0.32, 16, 12), fur2, { ink: 0.8, receive: false, pos: [sx * 0.75, 0.15, -0.15], scale: [0.4, 1, 0.8] }); head.add(ear);
  }
  // tusks: curved tubes out and up
  const tusks = [-1, 1].map((sx) => { const curve = new THREE.CatmullRomCurve3([V(sx * 0.35, -0.35, 0.55), V(sx * 0.6, -1.1, 1.3), V(sx * 0.55, -0.9, 2.1), V(sx * 0.2, -0.2, 2.35)]);
    const m = M(new THREE.TubeGeometry(curve, 24, 0.11, 10), ivory, { ink: 0.9, receive: false }); head.add(m); return m; });
  // the trunk: 10 segments from under the face
  const trunk = []; for (let i = 0; i < 10; i++) { const s = M(new THREE.CapsuleGeometry(0.24 - i * 0.015, 0.2, 5, 12), fur2, { ink: 0.9, receive: false }); head.add(s); trunk.push(s); }
  const legs = []; for (let i = 0; i < 4; i++) { const l = M(new THREE.CylinderGeometry(0.42, 0.45, 2.2, 16), fur, { receive: false }); g.add(l); const f = M(new THREE.CylinderGeometry(0.48, 0.5, 0.22, 16), skin, { ink: 0.8, receive: false }); g.add(f); legs.push([l, f, i < 2 ? 1.1 : -1.2, i % 2 ? 0.75 : -0.75]); }
  const tail = cap(0.1, 0.6, fur2); body.add(tail); tail.position.set(0, 0.2, -2.0); tail.rotation.x = -0.5;
  const MM = { group: g, body, head, trunk, tusks };
  MM.pose = (p = {}) => {
    const t = p.t ?? 0, wk = p.walk;
    body.position.y = 2.4 + (wk != null ? Math.abs(Math.cos(wk)) * 0.08 : Math.sin(t * 1.1) * 0.02);
    const hd = p.head || [0, 0]; head.rotation.set(hd[0] + Math.sin(t * 0.9) * 0.03, hd[1], 0);
    legs.forEach(([l, f, z, x], i) => { const ph = wk != null ? wk + (i === 0 || i === 3 ? 0 : Math.PI) : 0, sw = wk != null ? Math.sin(ph) * 0.35 : 0, lift = wk != null ? Math.max(0, Math.cos(ph)) * 0.25 : 0;
      l.position.set(x, 1.15 + lift, z + sw * 0.5); l.rotation.set(sw * 0.3, 0, 0); f.position.set(x, 0.11 + lift, z + sw * 0.85); });
    // trunk: hangs and sways; curl lifts it toward `lift` (head space) or up in an S
    const cu = p.trunk ?? 0; let a = V(0, -0.35, 0.72), dir = V(0, -1, 0.15).normalize();
    const goal = p.lift ? V(...p.lift) : null;
    for (let i = 0; i < 10; i++) {
      const k = i / 9, sw = Math.sin(t * 1.4 - i * 0.4) * 0.08;
      let d = V(sw, -1, 0.12 + 0.05 * i).normalize();
      if (cu > 0) { const up = V(0, Math.sin(-1.2 + 2.8 * k * cu), 0.6 + 0.6 * cu).normalize(); d.lerp(up, cu).normalize(); }
      if (goal) d.lerp(goal.clone().sub(a).normalize(), 0.35 + 0.5 * k).normalize();
      dir = d; const b = a.clone().addScaledVector(dir, 0.3); between(trunk[i], a, b, 0.2 + 2 * (0.24 - i * 0.015)); trunk[i].scale.x = trunk[i].scale.z = 1; a = b;
    }
    MM.tip = a.clone();
  };
  MM.pose();
  return MM;
}

// ---- the rock from space: a glowing rock and a long fire tail (set its position and aim along `dir`) --------------------
export function makeAsteroid() {
  const g = new THREE.Group();
  const geo = new THREE.IcosahedronGeometry(1, 2); { const p = geo.attributes.position, v = V(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); v.multiplyScalar(1 + 0.2 * Math.sin(v.x * 5) * Math.cos(v.y * 4 + v.z * 3)); p.setXYZ(i, v.x, v.y, v.z); } geo.computeVertexNormals(); }
  const rock = M(geo, toon(0x6a4a3a, { emissive: 0x3a1000 }), { ink: 1, shadow: false, receive: false }); g.add(rock);
  const glow = new THREE.Mesh(new THREE.SphereGeometry(1.5, 20, 14), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 1.1, 0.3), transparent: true, opacity: 0.55, depthWrite: false, fog: false })); g.add(glow);
  const tails = [[new THREE.Color(2.6, 0.9, 0.2), 1.6, 14, 0.6], [new THREE.Color(3, 2.4, 0.9), 0.9, 9, 0.9]].map(([c, r, l, o]) => {
    const m = new THREE.Mesh(new THREE.ConeGeometry(r, l, 18, 1, true), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, side: THREE.DoubleSide, fog: false }));
    m.rotation.x = Math.PI / 2; m.position.z = -l / 2; g.add(m); return m; });
  g.userData = { rock, glow, tails };
  return g;
}

// ---- the time portal: a swirling disc (spiral bands) with a glowing ring; set(k open 0..1, t) --------------------------
export function makePortal() {
  const mat = new THREE.ShaderMaterial({ uniforms: { uT: { value: 0 }, uK: { value: 1 } }, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader: /* glsl */`uniform float uT, uK; varying vec2 vUv;
      void main(){ vec2 p = vUv*2.0-1.0; float r = length(p); if (r > 1.0) discard; float a = atan(p.y, p.x);
        float s = sin(a*3.0 + log(r+0.02)*7.0 - uT*5.0);
        vec3 c1 = vec3(0.35, 0.2, 1.4), c2 = vec3(0.1, 1.2, 1.6), c3 = vec3(2.2, 2.0, 2.6);
        vec3 col = mix(c1, c2, smoothstep(-0.2, 0.2, s)); col = mix(col, c3, smoothstep(0.35, 0.0, r));
        float edge = smoothstep(1.0, 0.86, r); gl_FragColor = vec4(col, edge*uK); }` });
  const disc = new THREE.Mesh(new THREE.CircleGeometry(1, 64), mat); disc.renderOrder = 6;
  const ring = M(new THREE.TorusGeometry(1.02, 0.06, 10, 64), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 1.9, 2.8) }), { ink: 1.2, shadow: false, receive: false });
  const g = new THREE.Group(); g.add(disc, ring);
  g.userData.set = (k, t) => { mat.uniforms.uT.value = t; mat.uniforms.uK.value = Math.min(1, k * 1.5); g.scale.setScalar(Math.max(0.001, k)); g.visible = k > 0.002; };
  return g;
}
// the tunnel through time: a long tube with spiral stripes and clocks rushing past (the camera flies inside it)
export function makeTunnel() {
  const tex = canvasTex(512, 512, (c, w, h) => { const gr = c.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, '#4a1fd6'); gr.addColorStop(0.5, '#19c6ff'); gr.addColorStop(1, '#4a1fd6'); c.fillStyle = gr; c.fillRect(0, 0, w, h);
    c.strokeStyle = 'rgba(255,255,255,0.75)'; c.lineWidth = 10; for (let i = -4; i < 8; i++) { c.beginPath(); c.moveTo(i * 90, 0); c.lineTo(i * 90 + 260, h); c.stroke(); }
    c.fillStyle = 'rgba(255,240,120,0.9)'; for (let i = 0; i < 14; i++) { const x = (i * 97) % w, y = (i * 173) % h; c.beginPath(); c.arc(x, y, 5, 0, 7); c.fill(); } }, { repeat: [3, 10] });
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(4, 4, 200, 48, 1, true), new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide, fog: false }));
  tube.rotation.x = Math.PI / 2;
  const g = new THREE.Group(); g.add(tube);
  // clock faces drifting past
  const face = canvasTex(256, 256, (c, w) => { c.fillStyle = '#fff8e0'; c.beginPath(); c.arc(w / 2, w / 2, w / 2 - 8, 0, 7); c.fill(); c.strokeStyle = INKC; c.lineWidth = 12; c.stroke();
    c.lineWidth = 8; for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; c.beginPath(); c.moveTo(w / 2 + Math.cos(a) * 92, w / 2 + Math.sin(a) * 92); c.lineTo(w / 2 + Math.cos(a) * 108, w / 2 + Math.sin(a) * 108); c.stroke(); } });
  const clocks = []; const rnd = mulberry32(12);
  for (let i = 0; i < 18; i++) { const cl = new THREE.Group(); const d = new THREE.Mesh(new THREE.CircleGeometry(0.7, 32), new THREE.MeshBasicMaterial({ map: face, fog: false, side: THREE.DoubleSide })); cl.add(d);
    const hands = [0.45, 0.3].map((l, j) => { const h = new THREE.Mesh(new THREE.PlaneGeometry(0.07, l), new THREE.MeshBasicMaterial({ color: 0x1b1022, side: THREE.DoubleSide })); h.position.z = 0.01 + j * 0.005; h.geometry.translate(0, l / 2, 0); cl.add(h); return h; });
    cl.userData = { a: rnd() * Math.PI * 2, r: 2.2 + rnd() * 1.2, z: -rnd() * 180, spin: (rnd() - 0.5) * 3, hands }; g.add(cl); clocks.push(cl); }
  g.userData.tick = (t, speed = 1) => { tex.offset.y = -t * 0.9 * speed; tex.offset.x = t * 0.08;
    clocks.forEach((cl) => { const u = cl.userData; const z = ((u.z + t * 40 * speed) % 180 + 180) % 180 - 175; cl.position.set(Math.cos(u.a + t * 0.3) * u.r, Math.sin(u.a + t * 0.3) * u.r, z); cl.rotation.z = t * u.spin; u.hands[0].rotation.z = -t * 9; u.hands[1].rotation.z = -t * 1.4; }); };
  return g;
}

// ---- the chair's rocket engine (on the back of the chair, chair space) and the two buttons on the right armrest ---------
export function makeRocket() {
  const g = new THREE.Group(), red = toon(0xe8263a), metal = toon(0xd8dde6), dark = toon(0x3a3f4a);
  M(new THREE.CylinderGeometry(0.12, 0.12, 0.62, 20), metal, { parent: g, pos: [0, 0.55, -0.44] });
  M(new THREE.ConeGeometry(0.12, 0.2, 20), red, { parent: g, pos: [0, 0.96, -0.44] });
  M(new THREE.CylinderGeometry(0.09, 0.15, 0.14, 20), dark, { parent: g, pos: [0, 0.17, -0.44] });
  for (const a of [0, 2.1, 4.2]) M(new THREE.BoxGeometry(0.02, 0.16, 0.12), red, { parent: g, pos: [Math.cos(a) * 0.13, 0.3, -0.44 + Math.sin(a) * 0.13], rot: [0, -a, 0], ink: 0.7 });
  const flame = new THREE.Group(); flame.position.set(0, 0.1, -0.44); g.add(flame);
  const f1 = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.6, 16), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.8, 1.3, 0.3), transparent: true, opacity: 0.9, depthWrite: false })); f1.rotation.x = Math.PI; f1.position.y = -0.3; flame.add(f1);
  const f2 = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.38, 16), new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 2.8, 1.6), transparent: true, opacity: 0.95, depthWrite: false })); f2.rotation.x = Math.PI; f2.position.y = -0.19; flame.add(f2);
  // the button box on the right armrest
  // side by side across the armrest (MOON inside, TIME outside), each name on the box's front, readable from the front
  const box = new THREE.Group(); box.position.set(0.335, 0.735, 0.255); g.add(box);
  M(new THREE.BoxGeometry(0.2, 0.06, 0.11), toon(0x3a6fd8), { parent: box, ink: 0.7 });
  const btn = (col, x, label) => { const b = M(new THREE.CylinderGeometry(0.032, 0.035, 0.028, 18), toon(col), { parent: box, pos: [x, 0.04, -0.005], ink: 0.6 });
    const lab = new THREE.Mesh(new THREE.PlaneGeometry(0.085, 0.034), new THREE.MeshBasicMaterial({ map: canvasTex(256, 102, (c, w, h) => { c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); c.fillStyle = INKC; c.font = 'bold 80px Anton, sans-serif'; c.textAlign = 'center'; c.fillText(label, w / 2, 84); }) }));
    lab.position.set(x, 0, 0.0565); box.add(lab); return b; };
  const moonB = btn(0xffd21a, -0.05, 'MOON'), timeB = btn(0xe8263a, 0.05, 'TIME');
  const R = { group: g, flame, box, moonB, timeB };
  R.set = (t, thrust = 0, press = null) => { flame.visible = thrust > 0.01; flame.scale.set(1, thrust * (0.85 + 0.15 * Math.sin(t * 40)), 1);
    moonB.position.y = 0.04 - (press === 'moon' ? 0.014 : 0); timeB.position.y = 0.04 - (press === 'time' ? 0.014 : 0); };
  R.set(0);
  return R;
}

// ---- Egypt: a pyramid (sandstone, a gold cap), Bastet's statue, the collar, the cushion, the fish ---------------------
export function makePyramid(h = 30) {
  const g = new THREE.Group(), s = h * 1.55;
  M(new THREE.ConeGeometry(s * 0.72, h, 4), toon(0xe9c27a), { parent: g, pos: [0, h / 2, 0], rot: [0, Math.PI / 4, 0], ink: 0.4, shadow: false });
  M(new THREE.ConeGeometry(s * 0.72 * 0.12, h * 0.12, 4), toon(0xffd34a, { emissive: 0x4a3000 }), { parent: g, pos: [0, h * 0.94, 0], rot: [0, Math.PI / 4, 0], ink: 0.4, shadow: false });
  return g;
}
// Bastet: a tall golden goddess with a cat's head (black-lined eyes), a blue and gold dress, an ankh in one hand; ~4.5 m
export function makeBastet() {
  const g = new THREE.Group(), gold = toon(0xffc93a, { emissive: 0x3a2400 }), blue = toon(0x2a5ad8), dark = toon(0x1b1022);
  M(new THREE.BoxGeometry(2.0, 0.5, 2.0), toon(0xd9b47a), { parent: g, pos: [0, 0.25, 0], ink: 0.8 }); // plinth
  const dress = M(new THREE.CylinderGeometry(0.42, 0.72, 2.3, 24), blue, { parent: g, pos: [0, 1.65, 0] });
  const bands = canvasTex(64, 256, (c, w, h) => { c.fillStyle = '#2a5ad8'; c.fillRect(0, 0, w, h); c.fillStyle = '#ffc93a'; for (let y = 10; y < h; y += 40) c.fillRect(0, y, w, 10); });
  dress.material = toon(0xffffff, { map: bands });
  M(new THREE.SphereGeometry(0.5, 20, 14), gold, { parent: g, pos: [0, 2.95, 0], scale: [1.05, 0.7, 0.8] }); // shoulders
  M(new THREE.TorusGeometry(0.36, 0.08, 8, 24), blue, { parent: g, pos: [0, 3.15, 0.02], rot: [Math.PI / 2 - 0.15, 0, 0], ink: 0.6 }); // collar
  for (const sx of [-1, 1]) {
    const arm = cap(0.11, 0.85, gold); g.add(arm); arm.position.set(sx * 0.55, 2.55, 0.2); arm.rotation.set(-0.6, 0, sx * 0.15);
  }
  // the ankh in her right hand
  const ankh = new THREE.Group(); ankh.position.set(0.6, 2.2, 0.55); g.add(ankh);
  M(new THREE.CylinderGeometry(0.03, 0.03, 0.4, 8), gold, { parent: ankh, pos: [0, -0.1, 0] }); M(new THREE.BoxGeometry(0.28, 0.05, 0.05), gold, { parent: ankh, pos: [0, 0.12, 0] }); M(new THREE.TorusGeometry(0.08, 0.025, 8, 16), gold, { parent: ankh, pos: [0, 0.25, 0] });
  // the head: a golden cat with kohl-lined green eyes
  const face = canvasTex(1024, 512, (c, w, h) => { c.fillStyle = '#ffc93a'; c.fillRect(0, 0, w, h); const cx = w / 2, y = h * 0.45;
    for (const sx of [-1, 1]) { c.fillStyle = '#fff'; c.strokeStyle = INKC; c.lineWidth = 10; c.beginPath(); c.ellipse(cx + sx * 64, y, 34, 26, 0, 0, 7); c.fill(); c.stroke();
      c.fillStyle = '#2fbf6a'; c.beginPath(); c.ellipse(cx + sx * 64, y, 16, 22, 0, 0, 7); c.fill(); c.fillStyle = INKC; c.beginPath(); c.ellipse(cx + sx * 64, y, 5, 20, 0, 0, 7); c.fill();
      c.lineWidth = 9; c.beginPath(); c.moveTo(cx + sx * 30, y - 4); c.lineTo(cx + sx * 120, y - 14); c.lineTo(cx + sx * 140, y + 6); c.stroke(); }
    c.fillStyle = '#c4862a'; c.beginPath(); c.moveTo(cx - 16, h * 0.56); c.lineTo(cx + 16, h * 0.56); c.lineTo(cx, h * 0.6); c.fill(); c.strokeStyle = INKC; c.lineWidth = 6; c.beginPath(); c.moveTo(cx, h * 0.6); c.lineTo(cx, h * 0.64); c.stroke(); });
  const head = new THREE.Group(); head.position.set(0, 3.55, 0.02); g.add(head);
  M(new THREE.SphereGeometry(0.4, 32, 24, -Math.PI / 2), toon(0xffffff, { map: face }), { parent: head, scale: [1.05, 0.95, 1] });
  M(new THREE.SphereGeometry(0.18, 16, 12), gold, { parent: head, pos: [0, -0.18, 0.28], scale: [1.4, 0.75, 0.9], ink: 0 });
  for (const sx of [-1, 1]) M(new THREE.ConeGeometry(0.16, 0.42, 4), gold, { parent: head, pos: [sx * 0.24, 0.4, -0.02], rot: [-0.1, Math.PI / 4, sx * -0.3] });
  M(new THREE.TorusGeometry(0.05, 0.015, 8, 16), gold, { parent: head, pos: [0.33, -0.05, 0.05], rot: [0, Math.PI / 2, 0], ink: 0.5 }); // an earring
  void dark;
  return g;
}
export function makeCollar() { return M(new THREE.TorusGeometry(0.1, 0.022, 10, 28), toon(0xffc93a, { emissive: 0x4a3000 }), { ink: 0.8, receive: false }); }
export function makeCushion() {
  const g = new THREE.Group();
  M(new THREE.CylinderGeometry(0.42, 0.45, 0.16, 28), toon(0xb0123a), { parent: g, pos: [0, 0.08, 0], scale: [1, 1, 0.82] });
  for (const a of [0.8, 2.35, 3.9, 5.5]) M(new THREE.SphereGeometry(0.05, 10, 8), toon(0xffc93a), { parent: g, pos: [Math.cos(a) * 0.42, 0.06, Math.sin(a) * 0.34], ink: 0.5 });
  return g;
}
export function makeFishBowl() { // a golden bowl with three little fish poking out
  const g = new THREE.Group();
  M(new THREE.SphereGeometry(0.16, 20, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), toon(0xffc93a, { side: THREE.DoubleSide }), { parent: g, pos: [0, 0.16, 0], ink: 0.7 });
  for (let i = 0; i < 3; i++) { const f = new THREE.Group(); f.position.set((i - 1) * 0.07, 0.16, 0); f.rotation.set(0, 0, (i - 1) * 0.5 + Math.PI / 2 - 0.3); g.add(f);
    M(new THREE.SphereGeometry(0.035, 12, 8), toon(0x8fd0ff), { parent: f, scale: [1, 2.2, 0.6], pos: [0, 0.06, 0], ink: 0.5 }); M(new THREE.ConeGeometry(0.03, 0.05, 3), toon(0x5aa6ff), { parent: f, pos: [0, -0.02, 0], rot: [Math.PI, 0, 0], ink: 0.4 }); }
  return g;
}
export function makeCrown() { // a tiny golden crown for Biscuit (Egypt's blue and gold stripes)
  const g = new THREE.Group();
  M(new THREE.CylinderGeometry(0.075, 0.08, 0.05, 20, 1, true), toon(0xffc93a, { side: THREE.DoubleSide, emissive: 0x3a2400 }), { parent: g, ink: 0.6 });
  for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; M(new THREE.ConeGeometry(0.018, 0.05, 4), toon(0xffc93a), { parent: g, pos: [Math.cos(a) * 0.077, 0.045, Math.sin(a) * 0.077], ink: 0.5 }); }
  M(new THREE.SphereGeometry(0.018, 10, 8), toon(0x2a5ad8), { parent: g, pos: [0, 0, 0.08], ink: 0.4 });
  return g;
}
// a cat mummy: bandaged body, a painted face, pointy ears; ~0.6 m, standing up
export function makeMummy() {
  const g = new THREE.Group();
  const band = canvasTex(128, 256, (c, w, h) => { c.fillStyle = '#d9b98a'; c.fillRect(0, 0, w, h); c.strokeStyle = '#a07a4a'; c.lineWidth = 6; for (let y = -40; y < h + 40; y += 18) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y + 30); c.stroke(); } });
  M(new THREE.CapsuleGeometry(0.13, 0.32, 6, 16), toon(0xffffff, { map: band }), { parent: g, pos: [0, 0.29, 0] });
  const face = canvasTex(256, 128, (c, w, h) => { c.fillStyle = '#d9b98a'; c.fillRect(0, 0, w, h); c.fillStyle = INKC; c.beginPath(); c.ellipse(w * 0.4, h * 0.45, 10, 14, 0, 0, 7); c.ellipse(w * 0.6, h * 0.45, 10, 14, 0, 0, 7); c.fill(); c.strokeStyle = INKC; c.lineWidth = 5; c.beginPath(); c.moveTo(w * 0.47, h * 0.68); c.lineTo(w * 0.5, h * 0.72); c.lineTo(w * 0.53, h * 0.68); c.stroke(); });
  M(new THREE.SphereGeometry(0.11, 20, 14, -Math.PI / 2), toon(0xffffff, { map: face }), { parent: g, pos: [0, 0.66, 0] });
  for (const sx of [-1, 1]) M(new THREE.ConeGeometry(0.045, 0.1, 4), toon(0xd9b98a), { parent: g, pos: [sx * 0.065, 0.76, 0], rot: [0, Math.PI / 4, sx * -0.3], ink: 0.6 });
  return g;
}
// the Cyprus dig: a pit in the ground with a person's outline and a little cat's outline next to it, and a sign
export function makeDig() {
  const g = new THREE.Group();
  const tex = canvasTex(1024, 640, (c, w, h) => { c.fillStyle = '#b08a5a'; c.fillRect(0, 0, w, h); c.fillStyle = '#9a7448'; const r = mulberry32(2); for (let i = 0; i < 300; i++) { c.beginPath(); c.arc(r() * w, r() * h, 2 + r() * 6, 0, 7); c.fill(); }
    c.strokeStyle = '#fff6e0'; c.lineWidth = 14; c.lineCap = c.lineJoin = 'round';
    // a person lying on their side (simple bones)
    c.beginPath(); c.arc(260, 250, 46, 0, 7); c.stroke(); c.beginPath(); c.moveTo(300, 280); c.lineTo(520, 330); c.stroke();
    for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(330 + i * 34, 270 + i * 8); c.quadraticCurveTo(345 + i * 34, 330, 335 + i * 34, 360); c.stroke(); }
    c.beginPath(); c.moveTo(520, 330); c.lineTo(640, 300); c.lineTo(760, 360); c.stroke(); c.beginPath(); c.moveTo(520, 330); c.lineTo(630, 400); c.lineTo(740, 430); c.stroke();
    c.beginPath(); c.moveTo(330, 290); c.lineTo(380, 400); c.lineTo(460, 420); c.stroke();
    // the little cat next to them
    c.beginPath(); c.arc(640, 500, 26, 0, 7); c.stroke(); c.beginPath(); c.moveTo(625, 478); c.lineTo(630, 452); c.lineTo(645, 474); c.stroke(); c.beginPath(); c.moveTo(650, 476); c.lineTo(665, 455); c.lineTo(664, 482); c.stroke();
    c.beginPath(); c.moveTo(664, 505); c.lineTo(780, 520); c.stroke(); c.beginPath(); c.moveTo(780, 520); c.quadraticCurveTo(850, 520, 860, 470); c.stroke();
    for (const x of [690, 720, 750, 770]) { c.beginPath(); c.moveTo(x, 512); c.lineTo(x + 6, 560); c.stroke(); } });
  M(new THREE.BoxGeometry(3.2, 0.06, 2.0), toon(0xffffff, { map: tex }), { parent: g, pos: [0, 0.0, 0], ink: 0.8 });
  // the pit's rim
  for (const [x, z, sx, sz] of [[0, -1.05, 3.4, 0.12], [0, 1.05, 3.4, 0.12], [-1.65, 0, 0.12, 2.2], [1.65, 0, 0.12, 2.2]]) M(new THREE.BoxGeometry(sx, 0.18, sz), toon(0xd9b47a), { parent: g, pos: [x, 0.06, z], ink: 0.7 });
  const sign = new THREE.Group(); sign.position.set(-2.1, 0, -0.9); sign.rotation.y = 0.45; g.add(sign);
  M(new THREE.CylinderGeometry(0.04, 0.04, 1.2, 6), toon(0x7a5232), { parent: sign, pos: [0, 0.6, -0.04] });
  M(new THREE.BoxGeometry(1.1, 0.5, 0.05), toon(0xffffff, { map: canvasTex(560, 256, (c, w, h) => { c.fillStyle = '#fff6e0'; c.fillRect(0, 0, w, h); c.strokeStyle = INKC; c.lineWidth = 10; c.strokeRect(8, 8, w - 16, h - 16);
    c.fillStyle = INKC; c.textAlign = 'center'; c.font = 'bold 64px Anton, sans-serif'; c.fillText('CYPRUS', w / 2, 100); c.font = 'bold 44px Anton, sans-serif'; c.fillText('9,500 YEARS AGO', w / 2, 180); }) }), { parent: sign, pos: [0, 1.15, 0] });
  return g;
}
// a white flash card in front of the camera (the time jumps): set(scene, cam, a)
export function makeFlash() {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthTest: false, depthWrite: false, fog: false }));
  m.renderOrder = 1000; m.frustumCulled = false;
  return { mesh: m, set(scene, cam, a) { if (m.parent !== scene) scene.add(m); m.visible = a > 0.003; if (!m.visible) return; m.material.opacity = Math.min(1, a);
    const d = cam.near * 2; m.position.copy(cam.position).add(cam.getWorldDirection(new THREE.Vector3()).multiplyScalar(d)); m.quaternion.copy(cam.quaternion);
    const hgt = 2 * d * Math.tan((cam.fov * Math.PI) / 360); m.scale.set(hgt * cam.aspect * 1.2, hgt * 1.2, 1); } };
}
