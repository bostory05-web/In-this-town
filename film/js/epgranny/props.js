// Granny's things: the rocking chair, knitting (needles, the red yarn ball, the growing scarf), the floral
// umbrella, the hooked cane and a cup of tea with steam.
import * as THREE from 'three';
import { toon, M, canvasTex, between } from './toon3d.js';

const WOOD = 0x9a5f30, WOOD2 = 0x7a4522;

// The rocking chair. Its origin is on the floor under the seat; `rock(a)` rolls it on its rockers.
export const SEAT_Y = 0.42;
export function makeChair() {
  const base = new THREE.Group(), outer = new THREE.Group(), inner = new THREE.Group(); base.add(outer); outer.add(inner);
  const wood = toon(WOOD), dark = toon(WOOD2), cush = toon(0xffffff, { map: plaid() });
  const RR = 1.3, arc = 0.85;
  for (const s of [-1, 1]) {
    const r = M(new THREE.TorusGeometry(RR, 0.035, 8, 40, arc), dark, { parent: inner });
    r.rotation.set(0, Math.PI / 2, -Math.PI / 2 - arc / 2); r.position.set(s * 0.27, RR, 0.02);
    for (const z of [-0.2, 0.22]) M(new THREE.CylinderGeometry(0.028, 0.03, SEAT_Y - 0.02, 10), wood, { pos: [s * 0.27, (SEAT_Y - 0.02) / 2 + 0.02, z], parent: inner });
    // armrest and its front post
    M(new THREE.BoxGeometry(0.06, 0.04, 0.52), wood, { pos: [s * 0.29, SEAT_Y + 0.27, 0.02], parent: inner });
    M(new THREE.CylinderGeometry(0.022, 0.022, 0.27, 8), wood, { pos: [s * 0.29, SEAT_Y + 0.135, 0.22], parent: inner });
    // back posts with knobs
    const post = M(new THREE.CylinderGeometry(0.03, 0.032, 0.95, 10), wood, { pos: [s * 0.25, SEAT_Y + 0.46, -0.27], rot: [-0.14, 0, 0], parent: inner });
    M(new THREE.SphereGeometry(0.045, 12, 10), dark, { pos: [0, 0.5, 0], parent: post, ink: 0.7 });
  }
  M(new THREE.BoxGeometry(0.6, 0.05, 0.54), wood, { pos: [0, SEAT_Y - 0.03, 0], parent: inner });
  M(new THREE.BoxGeometry(0.5, 0.07, 0.46), cush, { pos: [0, SEAT_Y + 0.03, 0.01], parent: inner, ink: 0.8 });
  const top = M(new THREE.BoxGeometry(0.58, 0.1, 0.05), dark, { pos: [0, SEAT_Y + 0.86, -0.33], rot: [-0.14, 0, 0], parent: inner });
  for (let i = 0; i < 4; i++) M(new THREE.CylinderGeometry(0.014, 0.014, 0.78, 6), wood, { pos: [-0.15 + i * 0.1, SEAT_Y + 0.46, -0.27], rot: [-0.14, 0, 0], parent: inner, ink: 0.6 });
  void top;
  const seat = new THREE.Group(); seat.position.set(0, SEAT_Y + 0.065, 0.0); inner.add(seat); // Granny sits here
  const C = { group: base, inner, seat, RR };
  C.rock = (a) => { inner.position.set(0, -RR, 0); outer.position.set(0, RR, RR * a); outer.rotation.x = a; }; // rolls on the rockers
  C.rock(0);
  return C;
}
function plaid() {
  return canvasTex(128, 128, (c, w, h) => {
    c.fillStyle = '#e04848'; c.fillRect(0, 0, w, h);
    c.fillStyle = 'rgba(255,230,120,0.55)'; for (let i = 0; i < 4; i++) { c.fillRect(i * 32 + 12, 0, 8, h); c.fillRect(0, i * 32 + 12, w, 8); }
    c.fillStyle = 'rgba(90,20,30,0.35)'; for (let i = 0; i < 4; i++) { c.fillRect(i * 32 + 24, 0, 4, h); c.fillRect(0, i * 32 + 24, w, 4); }
  });
}

// Knitting: two needles (a group each, the tip along +y) and the scarf hanging from them.
export function makeKnitting() {
  const metal = toon(0xd8dde8), bead = toon(0xff5d8f);
  const needles = [0, 1].map(() => {
    const g = new THREE.Group();
    M(new THREE.CylinderGeometry(0.008, 0.008, 0.36, 8), metal, { pos: [0, 0.12, 0], parent: g, ink: 0.4, shadow: false });
    M(new THREE.SphereGeometry(0.02, 10, 8), bead, { pos: [0, -0.06, 0], parent: g, ink: 0.5, shadow: false });
    return g;
  });
  const tex = canvasTex(64, 256, (c, w, h) => {
    for (let i = 0; i < 8; i++) { c.fillStyle = i % 4 === 3 ? '#fff2e6' : '#e8263a'; c.fillRect(0, i * 32, w, 32); }
    c.strokeStyle = 'rgba(80,0,10,0.25)'; c.lineWidth = 2; // knit Vs
    for (let y = 0; y < h; y += 8) for (let x = 0; x < w; x += 16) { c.beginPath(); c.moveTo(x, y); c.lineTo(x + 8, y + 6); c.lineTo(x + 16, y); c.stroke(); }
  }, { repeat: [1, 1] });
  tex.wrapT = THREE.RepeatWrapping;
  const geo = new THREE.BoxGeometry(0.17, 1, 0.025); geo.translate(0, -0.5, 0);
  const scarf = M(geo, toon(0xffffff, { map: tex }), { ink: 0.7 });
  const S = { needles, scarf, tex };
  S.setLength = (L) => { scarf.scale.y = Math.max(L, 0.01); tex.repeat.y = Math.max(L, 0.01) * 1.6; };
  return S;
}

export function makeYarn() {
  const tex = canvasTex(256, 128, (c, w, h) => {
    c.fillStyle = '#e8263a'; c.fillRect(0, 0, w, h);
    c.strokeStyle = '#a3101f'; c.lineWidth = 3;
    for (let i = -6; i < 14; i++) { c.beginPath(); c.moveTo(i * 22, 0); c.bezierCurveTo(i * 22 + 30, h * 0.3, i * 22 - 10, h * 0.7, i * 22 + 26, h); c.stroke(); }
    c.strokeStyle = '#ff6e7d'; c.lineWidth = 2;
    for (let i = 0; i < 9; i++) { c.beginPath(); c.moveTo(0, i * 15 + 4); c.bezierCurveTo(w * 0.3, i * 15 - 6, w * 0.6, i * 15 + 14, w, i * 15 + 2); c.stroke(); }
  });
  const g = new THREE.Group();
  M(new THREE.SphereGeometry(0.1, 28, 20), toon(0xffffff, { map: tex }), { parent: g });
  return g;
}

// The floral umbrella: grip at the origin, the shaft up +y, the canopy open (open = 0..1).
export function makeUmbrella() {
  const g = new THREE.Group();
  const tex = canvasTex(512, 128, (c, w, h) => {
    for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? '#ffe7f1' : '#ff5d95'; c.fillRect(i * w / 8, 0, w / 8, h); }
    for (let i = 0; i < 8; i++) { const x = (i + 0.5) * w / 8, y = h * 0.62; c.fillStyle = i % 2 ? '#ff5d95' : '#fff6c8';
      for (let p = 0; p < 5; p++) { const a = p / 5 * Math.PI * 2; c.beginPath(); c.arc(x + Math.cos(a) * 9, y + Math.sin(a) * 9, 7, 0, 7); c.fill(); }
      c.fillStyle = '#ffc93a'; c.beginPath(); c.arc(x, y, 6, 0, 7); c.fill(); }
  });
  const canopy = new THREE.Group(); canopy.position.y = 0.78; g.add(canopy);
  const cone = M(new THREE.ConeGeometry(0.62, 0.24, 8, 1, true), toon(0xffffff, { map: tex, side: THREE.DoubleSide }), { parent: canopy, pos: [0, 0, 0] });
  M(new THREE.SphereGeometry(0.025, 8, 6), toon(0xffc93a), { pos: [0, 0.14, 0], parent: canopy, ink: 0.6 });
  M(new THREE.CylinderGeometry(0.014, 0.014, 0.86, 8), toon(0x3a2a3a), { pos: [0, 0.38, 0], parent: g, ink: 0.5 });
  const hook = M(new THREE.TorusGeometry(0.06, 0.02, 8, 16, Math.PI), toon(0xc0405a), { pos: [-0.06, -0.05, 0], rot: [0, 0, Math.PI], parent: g, ink: 0.6 });
  void hook; void cone;
  const U = { group: g, canopy };
  U.open = (k) => { canopy.scale.set(0.25 + 0.75 * k, 1.4 - 0.4 * k, 0.25 + 0.75 * k); };
  U.open(1);
  return U;
}

// The cane: grip at the origin (under the hook), the stick down -y, the hook over the top.
export function makeCane() {
  const g = new THREE.Group(), w = toon(0x6a3c1e);
  M(new THREE.CylinderGeometry(0.018, 0.016, 0.92, 10), w, { pos: [0, -0.42, 0], parent: g, ink: 0.7 });
  M(new THREE.TorusGeometry(0.075, 0.018, 8, 20, Math.PI), w, { pos: [0.075, 0.04, 0], parent: g, ink: 0.7 });
  M(new THREE.CylinderGeometry(0.02, 0.02, 0.03, 10), toon(0x30201a), { pos: [0, -0.89, 0], parent: g, ink: 0.5 });
  return g;
}

// A teacup on its saucer (the saucer in one hand, the cup can lift off it). Steam puffs rise from the tea.
export function makeTea() {
  const g = new THREE.Group();
  const band = canvasTex(256, 64, (c, w, h) => { c.fillStyle = '#fffaf2'; c.fillRect(0, 0, w, h); c.fillStyle = '#ff6c9e'; c.fillRect(0, h * 0.18, w, h * 0.22);
    for (let i = 0; i < 8; i++) { c.fillStyle = '#ff9cc0'; c.beginPath(); c.arc(i * 32 + 16, h * 0.7, 6, 0, 7); c.fill(); } });
  const china = toon(0xffffff, { map: band, side: THREE.DoubleSide }), plain = toon(0xfffaf2);
  const saucer = M(new THREE.CylinderGeometry(0.1, 0.075, 0.014, 28), plain, { parent: g, ink: 0.6 });
  void saucer;
  const cup = new THREE.Group(); cup.position.y = 0.008; g.add(cup);
  M(new THREE.LatheGeometry([[0.001, 0], [0.035, 0], [0.05, 0.012], [0.062, 0.05], [0.066, 0.075]].map(([r, y]) => new THREE.Vector2(r, y)), 28), china, { parent: cup, ink: 0.6 });
  M(new THREE.CircleGeometry(0.06, 24), toon(0x9a5a2a), { pos: [0, 0.066, 0], rot: [-Math.PI / 2, 0, 0], parent: cup, ink: 0 });
  M(new THREE.TorusGeometry(0.022, 0.007, 6, 14), plain, { pos: [0.068, 0.04, 0], parent: cup, ink: 0.5 });
  const steam = new THREE.Group(); cup.add(steam);
  const sm = toon(0xffffff, { transparent: true, opacity: 0.85 });
  const puffs = [];
  for (let i = 0; i < 5; i++) { const p = M(new THREE.IcosahedronGeometry(0.03, 2), sm, { parent: steam, ink: 0, shadow: false }); puffs.push(p); }
  const T = { group: g, cup, steam };
  T.tick = (t, amt = 1) => {
    puffs.forEach((p, i) => { const k = ((t * 0.55 + i / puffs.length) % 1);
      p.position.set(Math.sin(t * 2 + i * 1.7) * 0.02 * (1 + k), 0.08 + k * 0.28 * Math.max(1, amt * 0.7), Math.cos(t * 1.6 + i) * 0.012);
      p.scale.setScalar(amt * (0.6 + k * 1.2) * Math.sin(Math.PI * Math.min(k * 1.3, 1)) + 1e-3); });
  };
  T.tick(0, 0);
  return T;
}

export { between };
