// Ep18 "Granny Took Her Cat Back in Time" (Event Horizon, 1920x1080, ~4 min), in the Granny cel-shaded look.
// Granny's chair gets a rocket and two buttons (MOON, TIME); she presses TIME: the age of the dinosaurs (a T-rex), the
// Ice Age (a woolly mammoth, a sabre-toothed cat), ancient Egypt (Bastet's temple: Biscuit gets all nine lives back);
// then the true story of cats and Egypt, and the chair shoots forward in time.
// Every time jump is the same: the portal opens, the camera pushes in with the chair until the swirl fills the frame,
// the tunnel through time, one soft white flash, and a slow pull-back that reveals the new world.
// Camera moves come from one eased library (cm): push-ins, pull-back reveals, cranes, gentle orbits, a few snap
// punch-ins on the jokes; little shake. On screen: 1-3 word captions and Biscuit's hearts only when they matter.
import * as THREE from 'three';
import { T, WT, DURATION as DUR } from './timing.js';
import { clamp, lerp, smooth, ease, easeOut, easeIn, noise1 } from '../util.js';
import { setInk, toon, M } from '../epgranny/toon3d.js';
import { makeGranny } from '../epgranny/granny.js';
import { makeChair, makeKnitting, makeYarn } from '../epgranny/props.js';
import { buildBeach } from '../epgranny/sets.js';
import { makeCat } from '../ep17/cat.js';
import { makeMoon, makeSplash } from '../ep17/props17.js';
import { buildJungle, buildIce, buildEgypt, buildTemple, buildTunnel } from './sets18.js';
import * as P from './props18.js';

export const DURATION = DUR;
export const NEAR = { beach: 0.04, jungle: 0.04, ice: 0.04, egypt: 0.04, temple: 0.04, tunnel: 0.04 };
const IDS = Object.keys(T);
const S = (id, f = 0) => T[id][0] + f * T[id][1];
const E = (id) => T[id][0] + T[id][1];
const wordT = (id, re, end = false) => { const w = WT[id].find((x) => re.test(x[0])); return w ? (end ? w[2] : w[1]) : S(id, 0.5); };
const V = (...a) => new THREE.Vector3(...a);
const wpos = (o) => o.getWorldPosition(new THREE.Vector3());

let G, C, K, Y, CAT, ROCK, PORTAL, REX, MAM, SAB, WILD, AST, COLLAR, CROWN, CUSH, FISH, DIG, MOON, PUFF, SAND, HEARTS, GLOW;
let WORLD = null, CURW = null;

// ---- the time jumps -------------------------------------------------------------------------------------------------
const PRESS = { m2: () => wordT('m2', /presses/), d12: () => wordT('d12', /presses/), i9: () => wordT('i9', /presses/), e1: () => wordT('e1', /presses/), o4: () => wordT('o4', /wrong/) };
const FI1 = () => PRESS.m2() + 1.15, FO1 = () => wordT('d1', /^The/) - 0.12; // into the portal / out of the tunnel (the flash)
const FI2 = () => Math.max(PRESS.d12() + 1.0, wordT('d12', /^Just/) + 0.2), FO2 = () => wordT('i1', /Twenty/) - 0.12;
const FI3 = () => PRESS.i9() + 1.0, FO3 = () => wordT('g1', /Ancient/) - 0.12;
const FI4 = () => PRESS.e1() + 1.1;
// one soft white flash at each arrival, and the last one at the very end
function flashA(t) {
  let a = 0;
  for (const f of [FO1(), FO2(), FO3()]) { const d = t - f; if (d > -0.16 && d < 0) a = Math.max(a, easeIn(1 + d / 0.16)); else if (d >= 0 && d < 0.7) a = Math.max(a, 1 - easeOut(d / 0.7)); }
  a = Math.max(a, smooth(DURATION - 0.9, DURATION - 0.1, t));
  return a;
}

export async function buildWorld() {
  G = makeGranny(); C = makeChair(); K = makeKnitting(); Y = makeYarn();
  C.seat.add(G.root); G.root.add(K.needles[0], K.needles[1], K.scarf); C.group.rotation.order = 'YXZ';
  CAT = makeCat(); ROCK = P.makeRocket(); C.inner.add(ROCK.group);
  PORTAL = P.makePortal(); REX = P.makeTRex(); MAM = P.makeMammoth(); AST = P.makeAsteroid();
  SAB = makeCat({ fur: 0xd9a35a, dark: 0x9a6a30, cream: 0xf4e2c0, fangs: true }); SAB.root.scale.setScalar(2.5);
  WILD = makeCat({ fur: 0xcfa86e, dark: 0x8a6a40, cream: 0xf2e6cc });
  COLLAR = P.makeCollar(); CROWN = P.makeCrown(); CUSH = P.makeCushion(); FISH = P.makeFishBowl(); DIG = P.makeDig();
  MOON = makeMoon(); PUFF = makeSplash(30, 0xffffff); SAND = makeSplash(28, 0xe9d2a8);
  CAT.head.add(COLLAR); COLLAR.position.set(0, -0.125, -0.015); COLLAR.rotation.x = Math.PI / 2 + 0.25; COLLAR.visible = false;
  CAT.head.add(CROWN); CROWN.position.set(0, 0.13, -0.015); CROWN.visible = false;
  HEARTS = []; for (let i = 0; i < 8; i++) HEARTS.push(heart3());
  const w = { beach: buildBeach(), jungle: buildJungle(), ice: buildIce(), egypt: buildEgypt(), temple: buildTemple(), tunnel: buildTunnel() };
  w.beach.scene.add(MOON); MOON.scale.setScalar(28); MOON.position.set(60, 130, -330);
  w.jungle.scene.add(REX.group, AST);
  w.ice.scene.add(MAM.group, SAB.root);
  w.egypt.scene.add(DIG, WILD.root); DIG.position.copy(DIGP);
  w.temple.scene.add(CUSH, FISH); for (const h of HEARTS) w.temple.scene.add(h);
  GLOW = new THREE.PointLight(0xffd36a, 0, 6, 1.5); w.temple.scene.add(GLOW);
  for (const k of Object.keys(w)) w[k].scene.updateMatrixWorld(true);
  WORLD = w;
  return w;
}
function heart3() {
  const s = new THREE.Shape(); s.moveTo(0, -0.5); s.bezierCurveTo(-0.1, -0.3, -0.6, -0.1, -0.6, 0.2); s.bezierCurveTo(-0.6, 0.55, -0.15, 0.6, 0, 0.3);
  s.bezierCurveTo(0.15, 0.6, 0.6, 0.55, 0.6, 0.2); s.bezierCurveTo(0.6, -0.1, 0.1, -0.3, 0, -0.5);
  const geo = new THREE.ExtrudeGeometry(s, { depth: 0.2, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.06, bevelSegments: 3, curveSegments: 16 }); geo.center();
  const m = M(geo, toon(0xff3b4a, { emissive: 0x400010 }), { ink: 0.8, shadow: false, receive: false }); m.visible = false; return m;
}

// ---- the camera library -------------------------------------------------------------------------------------------
let CUR = { t0: 0, t1: 1 };
function aim(cam, p, q, fov = 38, roll = 0) {
  cam.position.copy(p); cam.up.set(0, 1, 0); cam.lookAt(q); if (roll) cam.rotateZ(roll);
  if (cam.fov !== fov) { cam.fov = fov; cam.updateProjectionMatrix(); }
}
function shake(cam, t, amt, f = 20) {
  if (amt <= 0) return;
  cam.rotateX(noise1(t * f) * 0.016 * amt); cam.rotateY(noise1(t * f + 40) * 0.016 * amt); cam.rotateZ(noise1(t * f + 90) * 0.008 * amt);
}
const handheld = (cam, t, a = 1) => { cam.rotateX(noise1(t * 0.6) * 0.004 * a); cam.rotateY(noise1(t * 0.5 + 9) * 0.005 * a); };
const orbit = (tg, yaw, pitch, d) => V(tg.x + Math.sin(yaw) * Math.cos(pitch) * d, tg.y + Math.sin(pitch) * d, tg.z + Math.cos(yaw) * Math.cos(pitch) * d);
const la = (v, e) => (Array.isArray(v) ? lerp(v[0], v[1], e) : v);
const val = (v, t) => (typeof v === 'function' ? v(t) : v);
// o: { tg, tg2 (crane: the target slides tg -> tg2), yaw, pitch, d (arrays = from -> to), fov, roll, ry (base yaw),
//      ease: glide | punch | out | lin, pos/pos2 (a fixed camera instead of an orbit), hand, shake }
function cm(cam, t, k, o) {
  const dt = t - CUR.t0;
  const e = o.ease === 'punch' ? 0.82 * easeOut(clamp(dt / 0.35)) + 0.18 * k : o.ease === 'lin' ? k : o.ease === 'out' ? easeOut(k) : o.ease === 'in' ? easeIn(k) : ease(k);
  const tgA = val(o.tg, t); const tg = o.tg2 ? tgA.clone().lerp(val(o.tg2, t), e) : tgA.clone();
  let pos;
  if (o.pos) pos = o.pos2 ? val(o.pos, t).clone().lerp(val(o.pos2, t), e) : val(o.pos, t).clone();
  else {
    const dv = val(o.d ?? 3, t), d = Array.isArray(dv) ? dv[0] * Math.pow(dv[1] / dv[0], e) : dv;
    pos = orbit(tg, la(val(o.yaw ?? 0, t), e) + (o.ry || 0), la(val(o.pitch ?? 0.12, t), e), d);
  }
  if (o.floor !== false) pos.y = Math.max(pos.y, 0.25);
  aim(cam, pos, tg, la(val(o.fov ?? 38, t), e), la(o.roll ?? 0, e));
  handheld(cam, t, o.hand ?? 0.7);
  if (o.shake) shake(cam, t, val(o.shake, t));
}

// ---- Granny ---------------------------------------------------------------------------------------------------------
function faceAt(t, name, look) { const blink = ['calm', 'look', 'smug', 'huh', 'content'].includes(name) && ((t * 0.37) % 1) < 0.045; G.setFace(blink && name !== 'content' ? 'content' : name, look); }
function needles(show = true) {
  K.needles[0].visible = K.needles[1].visible = K.scarf.visible = show; if (!show) return;
  const hl = G.arms[-1].hand.position, hr = G.arms[1].hand.position;
  K.needles[0].position.copy(hl); K.needles[0].rotation.set(-0.5, 0, -0.9);
  K.needles[1].position.copy(hr); K.needles[1].rotation.set(-0.5, 0, 0.9);
  K.scarf.position.set((hl.x + hr.x) / 2, (hl.y + hr.y) / 2 + 0.05, (hl.z + hr.z) / 2 + 0.03); K.setLength(0.45);
}
function knit(t, o = {}) {
  const s = o.speed ?? 1, c = Math.sin(t * 9 * s) * 0.022, c2 = Math.cos(t * 9 * s) * 0.018;
  G.pose({ lean: o.lean ?? 0.06, twist: o.twist || 0, head: o.head ?? [0.2 + Math.sin(t * 1.3) * 0.03, Math.sin(t * 0.7) * 0.06, 0],
    hand: { [-1]: [-0.1 + c2, 0.22 + c, 0.33], [1]: [0.1 - c2, 0.22 - c, 0.33] } });
  needles(true);
}
// her right hand (x > 0) to a button on the armrest box: reach, press at tP, back
function pressBtn(t, tP, which, face = 'calm', look) {
  const k = smooth(tP - 0.55, tP - 0.08, t) * (1 - smooth(tP + 0.4, tP + 0.85, t));
  C.group.updateMatrixWorld(true);
  const b = G.root.worldToLocal(wpos(which === 'moon' ? ROCK.moonB : ROCK.timeB)).add(V(0.0, 0.05, 0.0));
  const rest = V(0.1, 0.22, 0.33), hr = rest.clone().lerp(b, k); if (t > tP - 0.08 && t < tP + 0.4) hr.y -= 0.015;
  G.pose({ lean: 0.04 + 0.08 * k, head: [0.12 + 0.3 * k, -0.35 * k, 0], hand: { [-1]: [-0.1, 0.22, 0.33], [1]: hr.toArray() } });
  needles(false); faceAt(t, face, look);
  return t > tP - 0.03 && t < tP + 0.4 ? which : null;
}
function holdUp(t, hand, face, head = [0.1, 0, 0]) { G.pose({ lean: 0.05, head, hand: { [-1]: [-0.1, 0.22, 0.33], [1]: hand } }); needles(false); faceAt(t, face); }
const headW = () => wpos(G.head);

// put the chair (and Granny) in a set; every prop starts hidden, each stage shows what it needs
function place(w, set, pos, ry = 0) {
  const sc = w[set].scene; CURW = w[set]; if (C.group.parent !== sc) sc.add(C.group);
  C.group.position.copy(pos); C.group.rotation.set(0, ry, 0, 'YXZ'); C.group.scale.set(1, 1, 1); C.rock(0);
  if (Y.parent !== G.root) G.root.add(Y); Y.position.set(0.12, 0.2, 0.3); Y.visible = true;
  ROCK.set(0, 0); PORTAL.visible = false; C.group.visible = true; CAT.root.visible = true;
  for (const o of [PUFF, SAND]) { if (o.parent !== sc) sc.add(o); o.userData.set(V(), -1, 1); }
  CAT.sweater.visible = false; CAT.sweater.scale.set(1, 1, 1); COLLAR.visible = false; CROWN.visible = false;
  C.group.updateMatrixWorld(true);
}
function sceneOnly(w, set) {
  CURW = w[set]; if (C.group.parent) C.group.parent.remove(C.group);
  if (CAT.root.parent) CAT.root.parent.remove(CAT.root);
  for (const o of [PUFF, SAND]) { if (o.parent !== w[set].scene) w[set].scene.add(o); o.userData.set(V(), -1, 1); }
  PORTAL.visible = false;
}
const chairPt = (x, y, z) => C.group.localToWorld(V(x, y, z));
function landSquash(t, t0, obj = C.group) { const k = t - t0; if (k < 0 || k > 0.45) return; const s = Math.exp(-k * 9) * Math.cos(k * 30) * 0.22; obj.scale.set(1 + s * 0.5, 1 - s, 1 + s * 0.5); }

// the portal: opens in front of the chair at the press; the chair rockets into it (u 0..1), in time for tIn
let PORTP = V(0, 1, 3), PORTF = V(0, 0, 1);
function putPortal(scene, p, rot, k, t) { if (PORTAL.parent !== scene) scene.add(PORTAL); PORTAL.position.copy(p); PORTAL.rotation.set(rot[0], rot[1], rot[2], 'YXZ'); PORTAL.userData.set(k, t); }
function portalIn(w, set, t, base, ry, tP, tIn) {
  const f = V(Math.sin(ry), 0, Math.cos(ry)), pc = base.clone().addScaledVector(f, 3.0).add(V(0, 1.0, 0));
  PORTP = pc; PORTF = f;
  const k = smooth(tP + 0.05, tP + 0.55, t) * 1.45, u = easeIn(clamp((t - (tP + 0.3)) / (tIn - tP - 0.3)));
  const p = base.clone().lerp(pc.clone().add(V(0, -0.75, 0)).addScaledVector(f, 1.6), u);
  place(w, set, p, ry); C.group.rotation.x = -0.12 * u;
  putPortal(w[set].scene, pc, [0, ry, 0], k, t);
  return { u, thrust: t > tP ? 1.2 * smooth(tP, tP + 0.2, t) : 0 };
}
// arriving: the portal opens in the air, the chair drops out of it and lands (tl: the flash)
const DROP = 0.5;
function dropAt(w, set, t, at, ry, tl, dust = PUFF, yaw = 0.4) {
  const k = clamp((t - tl) / DROP), y = t < tl ? 2.7 : 2.7 * (1 - k * k);
  const o = smooth(tl - 0.4, tl - 0.05, t) * (1 - smooth(tl + 0.9, tl + 1.5, t));
  place(w, set, at.clone().setY(at.y + y), ry);
  if (o > 0.002) putPortal(w[set].scene, at.clone().add(V(0, 3.0, 0)), [-0.75, yaw, 0], o * 1.3, t);
  landSquash(t, tl + DROP); dust.userData.set(at.clone(), t - tl - DROP, 0.6);
  return t > tl + DROP;
}

// ---- Biscuit --------------------------------------------------------------------------------------------------------
const CAT_BACK = V(0.33, 1.40, -0.40);
function catFace(t, name, look) { const blink = ['calm', 'smug', 'grumpy', 'want', 'happy'].includes(name) && ((t * 0.29 + 0.3) % 1) < 0.04; CAT.setFace(blink && name !== 'happy' ? 'sleep' : name, look); }
function catTo(parent, pos, ry = 0) { if (CAT.root.parent !== parent) parent.add(CAT.root); CAT.root.position.copy(pos); CAT.root.rotation.set(0, ry, 0); CAT.root.scale.set(1, 1, 1); }
function catBack(t, face = 'scared', o = {}) { catTo(C.inner, CAT_BACK, -0.25); CAT.pose({ t, sit: 1, crouch: 0.25, tail: 0.2, head: [0.12, -0.25, 0], ...o }); catFace(t, face, o.look); }
function catAt(w, set, t, p, ry, face, o = {}) { catTo(w[set].scene, p, ry); CAT.pose({ t, ...o }); catFace(t, face, o.look); }
function catBeside(w, set, t, face, o = {}, off = [0.62, 0, 0.28], ry = -0.5) { catAt(w, set, t, chairPt(...off), C.group.rotation.y + ry, face, { sit: 1, ...o }); }
function catJump(w, set, t, t0, dur, from, face = 'shock') { // a leap from a point beside the chair up onto the chair back
  const u = clamp((t - t0) / dur), a = from.clone(), b = C.inner.localToWorld(CAT_BACK.clone());
  const p = a.lerp(b, easeOut(u)); p.y += Math.sin(u * Math.PI) * 0.45;
  catAt(w, set, t, p, C.group.rotation.y - 0.25, face, { stretch: Math.sin(u * Math.PI), tail: 1 });
}
const catHeadW = () => wpos(CAT.head);
function sweaters(t) { CAT.sweater.visible = true; const s = t > S('i3') - 0.3 && t < FO3() ? 1.32 : 1; CAT.sweater.scale.set(s, 1.05, s); }
function godly(t) { COLLAR.visible = t > wordT('g6', /collar/); CROWN.visible = t > wordT('g6', /god/); }

// ---- grades ---------------------------------------------------------------------------------------------------------
const GRADE = {
  beach: { bars: 0, sat: 1.16, contrast: 1.05, bloom: 0.3, thresh: 1.0, vignette: 0.14, grain: 0.012, aberr: 0.0005 },
  jungle: { bars: 0, sat: 1.16, contrast: 1.06, bloom: 0.4, thresh: 0.95, vignette: 0.16, grain: 0.012, aberr: 0.0005, tint: [1.02, 1.02, 0.95] },
  ice: { bars: 0, sat: 1.12, contrast: 1.05, bloom: 0.35, thresh: 0.95, vignette: 0.15, grain: 0.012, aberr: 0.0005, tint: [0.97, 1, 1.05] },
  egypt: { bars: 0, sat: 1.15, contrast: 1.06, bloom: 0.4, thresh: 0.95, vignette: 0.15, grain: 0.012, aberr: 0.0005, tint: [1.05, 1, 0.93] },
  temple: { bars: 0, sat: 1.15, contrast: 1.07, bloom: 0.65, thresh: 0.82, vignette: 0.3, grain: 0.012, aberr: 0.0005, tint: [1.06, 1, 0.9] },
  tunnel: { bars: 0, sat: 1.2, contrast: 1.05, bloom: 0.8, thresh: 0.75, vignette: 0.25, grain: 0.012, aberr: 0.0006 },
};

// ======================================================================================================================
// STAGES
// ======================================================================================================================
// ---- the beach: the recap, the rocket, the TIME button ------------------------------------------------------------------
function stBeach(w, t) {
  const W = w.beach; W.tick(t, -1); setInk(3.4);
  const tP = PRESS.m2(), base = V(0, 0, 0);
  let press = null, thrust = 0;
  if (t > tP - 0.6 && t < FI1() + 0.2) { const r = portalIn(w, 'beach', t, base, 0, tP, FI1()); thrust = r.thrust; } else place(w, 'beach', base);
  C.rock(0.05 * Math.sin(t * 2.0) * (thrust > 0 ? 0.2 : 1));
  // Granny
  if (t > S('o3', 0.45) && t < E('o3') + 0.2) holdUp(t, [0.2, 0.9, 0.42], 'happy', [-0.25, 0.15, 0]);
  else if (t > S('o4') - 0.4 && t < S('o5')) press = pressBtn(t, PRESS.o4(), 'time', 'calm');
  else if (t > tP - 0.6) { press = pressBtn(t, tP, 'time', t > tP + 0.4 ? 'happy' : 'calm'); if (t > tP + 0.85) { knit(t); faceAt(t, 'content'); } }
  else { knit(t); faceAt(t, t > S('m1') && t < E('m1') ? 'smug' : 'calm'); }
  ROCK.set(t, thrust, press);
  if (t > S('o4') - 0.4 && t < S('o5')) { const k = smooth(PRESS.o4() + 0.05, PRESS.o4() + 0.5, t); putPortal(W.scene, V(0, 1.0, 3.0), [0, 0, 0], k * 1.3, t); }
  // Biscuit, still in last time's sweater
  if (t > tP - 0.1) { catBack(t, 'shock', { crouch: 0.4, tail: 0.9, look: [0, 0.2] }); }
  else if (t > PRESS.o4() && t < S('o5')) catBeside(w, 'beach', t, 'shock', { tail: 0.9, fluff: 0.3 });
  else {
    let face = 'grumpy', o = { tail: 0.3 };
    if (t > S('o3') && t < E('o3') + 0.2) { face = t > wordT('o3', /Moon/) ? 'happy' : 'calm'; o = { tail: 0.8, look: [0.2, 0.5], head: [-0.3, 0.2, 0] }; }
    if (t > S('o6')) face = 'calm';
    if (t > S('m1')) { face = 'want'; o = { tail: 0.6, look: [-0.3, 0.2] }; }
    catBeside(w, 'beach', t, face, o, [0.62, 0, 0.3], -0.3);
  }
  CAT.sweater.visible = true; godly(t);
  return W;
}

// ---- the tunnel through time ------------------------------------------------------------------------------------------
function stTunnel(w, t, fwd = false) {
  const W = w.tunnel; W.tick(t, 1.0, fwd); setInk(3.4);
  place(w, 'tunnel', V(0.08 * Math.sin(t * 0.9), -0.9 + 0.06 * Math.sin(t * 1.7), 0), fwd ? 0 : Math.PI);
  C.group.rotation.z = 0.07 * Math.sin(t * 1.3); C.rock(0.05 * Math.sin(t * 2.2)); C.group.updateMatrixWorld(true);
  ROCK.set(t, 1.1);
  knit(t); faceAt(t, fwd && t > S('e3') ? 'smug' : 'calm');
  catBack(t, fwd && t > S('e3') ? 'grumpy' : 'shock', { crouch: 0.45, tail: 0.95, look: [0, -0.2] });
  if (t < FO3()) sweaters(t); godly(t);
  if (fwd && t > S('e3', 0.5)) { const u = easeIn(clamp((t - S('e3', 0.5)) / (DURATION - S('e3', 0.5)))); C.group.position.z += u * 14; C.group.updateMatrixWorld(true); }
  return W;
}

// ---- stop one: the age of the dinosaurs ---------------------------------------------------------------------------------
const REXP = V(4.6, 0, 0.55);
function rexAt(t, cold) {
  const o = { t, walk: null, jaw: 0.05, head: [0, 0], reach: 0, sniff: 0, lean: 0, tail: 0.25, blink: ((t * 0.21) % 1) < 0.03 };
  let x = REXP.x, z = REXP.z, ry = -Math.PI / 2;
  const tw0 = S('d4'), tw1 = S('d5', 0.3);
  if (!cold && t < tw0) return null;
  if (!cold && t < tw1) { const k = (t - tw0) / (tw1 - tw0); x = lerp(34, REXP.x, k); z = lerp(6, REXP.z, k); ry = Math.atan2(REXP.x - 34, REXP.z - 6); o.walk = (t - tw0) * 2.6; }
  else if (cold || t > S('d8')) {
    // close in on Biscuit: one step, then sniff
    const st = cold ? 1 : smooth(S('d8'), S('d8', 0.3), t); x = lerp(REXP.x, 3.55, st); if (!cold && st < 1) o.walk = (t - S('d8')) * 3;
    o.sniff = st; o.lean = 0.32 * st; o.head = [0.55 * st, 0.1 * st]; o.look = 1;
    if (!cold && t > S('d9')) { const k = smooth(S('d9'), S('d9', 0.2), t); o.sniff = 1 - 0.5 * k; o.head = [0.45, 0.35 * k]; o.reach = smooth(wordT('d9', /grab/) - 0.3, wordT('d9', /grab/), t); o.tail = 0.5; }
    const tr = cold ? wordT('o1', /Tyrann/) + 0.1 : wordT('d10', /roars/);
    if (t > tr - 0.4 && (cold || t < S('d11'))) { const k = smooth(tr - 0.4, tr, t), off = 1 - smooth(tr + 1.6, tr + 2.1, t); o.sniff = lerp(o.sniff, 0.3, k); o.lean = lerp(o.lean, 0.18, k); o.head = [lerp(o.head[0], 0.15, k), 0.05 * Math.sin(t * 9) * k]; o.jaw = 0.05 + 0.95 * k * off; o.reach = 0; o.tail = 0.6; }
    if (!cold && t > S('d11')) { const k = smooth(S('d11'), S('d11', 0.25), t); o.sniff = 0; o.lean = -0.1 * k; o.head = [-0.75 * k, -0.2 * k]; o.jaw = 0.35 * k; o.look = -1; }
  } else { // standing, showing off: the teeth, the bite, the tiny arms
    o.head = [0.1, 0.25]; o.look = 0.5;
    if (t > wordT('d5', /teeth/) - 0.2) o.jaw = 0.6 * smooth(wordT('d5', /teeth/) - 0.2, wordT('d5', /teeth/) + 0.2, t);
    if (t > S('d6')) { const d = t - S('d6', 0.15); o.jaw = d > 0 && d < 1.6 ? Math.abs(Math.sin(d * 5.9)) * 0.85 : 0.05; o.head = [0.2, 0.3]; }
    if (t > S('d7')) { o.jaw = 0.1; o.reach = 0.55 + 0.25 * Math.sin(t * 3); o.head = [0.6, 0.0]; o.look = 1; }
  }
  return { x, z, ry, o };
}
function astAt(t) { const k = clamp((t - S('d11', 0.3)) / (FI2() + 1 - S('d11', 0.3))); const a = V(120, 160, -320), b = V(40, 50, -250); return { p: a.lerp(b, k), dir: V(-100, -110, 65).normalize(), on: t > S('d11', 0.3) }; }
function stJungle(w, t, cold = false) {
  const W = w.jungle; W.tick(t); setInk(3.4);
  const glow = smooth(S('d11', 0.25), S('d11', 0.6), t); W.sun.intensity = 2.7 + 1.5 * glow; W.hemi.intensity = 1.1 + 0.5 * glow;
  const tl = FO1(), tP = PRESS.d12();
  let landed = true, press = null, thrust = 0;
  if (cold) place(w, 'jungle', V(0, 0, 0));
  else if (t < tl + 1.6) landed = dropAt(w, 'jungle', t, V(0, 0, 0), 0, tl);
  else if (t > tP - 0.6) { const r = portalIn(w, 'jungle', t, V(0, 0, 0), 0, tP, FI2()); thrust = r.thrust; }
  else place(w, 'jungle', V(0, 0, 0));
  C.rock(0.04 * Math.sin(t * 2.0));
  // the T-rex
  const r = rexAt(t, cold); REX.group.visible = !!r;
  if (r) { REX.group.position.set(r.x, 0, r.z); REX.group.rotation.set(0, r.ry, 0); REX.pose(r.o); }
  // the rock from space
  const a = astAt(t); AST.visible = !cold && a.on; if (AST.visible) { AST.position.copy(a.p); AST.scale.setScalar(10); AST.lookAt(a.p.clone().add(a.dir)); AST.userData.glow.scale.setScalar(1 + 0.08 * Math.sin(t * 20)); }
  // Granny
  if (!cold && t > S('d9') && t < S('d10')) { const k = smooth(S('d9'), S('d9', 0.15), t), wob = Math.sin(t * 7) * 0.02, hr = [lerp(0.12, 0.33, k), lerp(0.22, 0.66, k) + wob, lerp(0.3, 0.5, k)]; holdUp(t, hr, 'happy', [-0.15 * k, 0.5 * k, 0]); Y.position.set(hr[0] + 0.02, hr[1] + 0.06, hr[2] + 0.02); }
  else if (!cold && t > tP - 0.6) { press = pressBtn(t, tP, 'time', t > tP + 0.3 ? 'smug' : 'calm'); if (t > tP + 0.85) { knit(t); faceAt(t, 'smug'); } }
  else if (!cold && t > S('d11')) { knit(t, { head: [-0.45, 0.1, 0] }); faceAt(t, 'huh'); }
  else if (!cold && t > S('d5') && t < S('d8')) { knit(t, { head: [0.0, 0.55, 0] }); faceAt(t, 'look'); }
  else { knit(t); faceAt(t, cold ? 'calm' : (t < tl + 1 ? 'calm' : 'content')); }
  ROCK.set(t, thrust, press);
  // Biscuit
  const ten = (face, o = {}) => catBeside(w, 'jungle', t, face, { tail: 0.3, ...o }, [0.62, 0, 0.3], -0.35);
  if (cold) { const tr = wordT('o1', /Tyrann/) + 0.1; ten(t > tr ? 'shock' : 'scared', t > tr ? { fluff: 0.4 * smooth(tr, tr + 0.3, t), head: [-0.25, 0.3, 0], look: [0.4, 0.4] } : { crouch: 0.3, head: [-0.2, 0.4, 0], look: [0.5, 0.5] }); }
  else if (!landed) catBack(t, 'shock');
  else if (t > tP - 0.1) { if (t < tP + 0.4) catJump(w, 'jungle', t, tP - 0.1, 0.45, chairPt(0.62, 0, 0.3), 'scared'); else catBack(t, 'scared', { crouch: 0.4, tail: 0.9, look: [-0.3, 0.4] }); }
  else if (t < S('d4')) ten(t > S('d2') ? 'grumpy' : 'shock', { head: [0, Math.sin(t * 0.8) * 0.5, 0] });
  else if (t < S('d5')) ten('scared', { crouch: 0.3 + 0.2 * Math.max(0, Math.sin((t - S('d4')) * 2.6 * 2)), head: [0, 0.8, 0], look: [0.6, 0] });
  else if (t < S('d7')) ten('shock', { crouch: 0.5, head: [-0.3, 0.6, 0], look: [0.5, 0.5] });
  else if (t < S('d8')) ten('smug', { head: [-0.2, 0.6, 0], tail: 0.6 });
  else if (t < S('d9')) ten('shock', { head: [-0.35, 0.5, 0], look: [0.3, 0.5], tail: 0.0 }); // not a single whisker
  else if (t < S('d10')) ten('scared', { crouch: 0.6, head: [-0.2, 0.5, 0], look: [0.4, 0.4] });
  else if (t < S('d11')) { const tr = wordT('d10', /roars/); ten('shock', { fluff: 0.5 * smooth(tr, tr + 0.25, t) * (1 - smooth(E('d10') + 0.1, E('d10') + 0.5, t)), head: [-0.3, 0.5, 0], look: [0.4, 0.3] }); }
  else ten('shock', { head: [-0.6, 0, 0], look: [0, 0.6], tail: 0.8 });
  CAT.sweater.visible = true;
  return W;
}

// ---- stop two: the Ice Age ----------------------------------------------------------------------------------------------
function mamAt(t) {
  const t0 = S('i4'), t1 = S('i5', 0.05), A = V(-42, 0, -22), B = V(-6.2, 0, -2.6);
  if (t < t0 - 0.2) return null;
  const k = clamp((t - t0) / (t1 - t0)), p = A.clone().lerp(B, k);
  const face = Math.atan2(B.x - A.x, B.z - A.z), toChair = Math.atan2(-B.x, -B.z), ry = lerp(face, toChair, smooth(0.9, 1, k) * 0 + smooth(t1, t1 + 0.8, t));
  const o = { t, walk: k < 1 ? (t - t0) * 2.4 : null, trunk: 0, head: [0, 0] };
  if (t > S('i5')) { const u = smooth(S('i5', 0.1), S('i5', 0.3), t) * (1 - smooth(S('i5', 0.75), S('i5', 0.95), t)); o.trunk = u; o.head = [-0.25 * u, 0]; }
  if (t > S('i7')) o.head = [0, 0.4];
  return { p, ry, o };
}
const SABA = V(7.5, 0, -5.5), SABB = V(3.0, 0, -1.4);
function stIce(w, t) {
  const W = w.ice; W.tick(t, 1); setInk(3.4);
  const tl = FO2(), tP = PRESS.i9();
  let landed = true, press = null, thrust = 0;
  if (t < tl + 1.6) landed = dropAt(w, 'ice', t, V(0, 0, 0), 0, tl, PUFF, -0.45);
  else if (t > tP - 0.6) { const r = portalIn(w, 'ice', t, V(0, 0, 0), 0, tP, FI3()); thrust = r.thrust; }
  else place(w, 'ice', V(0, 0, 0));
  C.rock(0.04 * Math.sin(t * 2.0));
  // the mammoth
  const m = mamAt(t); MAM.group.visible = !!m; if (MAM.group.parent !== W.scene) W.scene.add(MAM.group);
  if (m) { MAM.group.position.copy(m.p); MAM.group.rotation.set(0, m.ry, 0); MAM.group.scale.setScalar(1); MAM.pose(m.o); }
  // the sabre-tooth: stalks in, pounces at "lunch", lands where Biscuit sat, rears up at the chair
  SAB.root.visible = t > S('i7') - 0.2;
  const tp = wordT('i8', /lunch/) - 0.3;
  if (SAB.root.visible) {
    let p, face = 'want', o = { t, crouch: 0.8, tail: 0.2 }, ry;
    if (t < S('i7', 0.6)) { const k = smooth(S('i7'), S('i7', 0.6), t); p = SABA.clone().lerp(SABB, k); o.run = t * 6; o.crouch = 0.9; }
    else if (t < tp) { p = SABB.clone(); face = t > wordT('i8', /Its/) && t < wordT('i8', /Biscuit/) ? 'angry' : 'want'; o.head = [-0.15, 0, 0]; }
    else if (t < tp + 0.55) { const u = (t - tp) / 0.55, b = V(0.75, 0, 0.45); p = SABB.clone().lerp(b, u); p.y = Math.sin(u * Math.PI) * 1.2; o = { t, stretch: 1, tail: 0.9 }; face = 'angry'; }
    else { p = V(0.75, 0, 0.45); face = 'angry'; o = t > S('i9') ? { t, stretch: 0.6, sit: 0, tail: 0.9, head: [-0.5, 0, 0] } : { t, crouch: 1, tail: 0.6 }; }
    ry = Math.atan2(-p.x + 0.2, -p.z + 0.3); SAB.root.position.copy(p); SAB.root.rotation.set(0, ry, 0); SAB.pose(o); SAB.root.scale.multiplyScalar(2.5); SAB.setFace(face, [0.2, 0]);
  }
  // Granny
  if (t > tP - 0.6) { press = pressBtn(t, tP, 'time', 'smug'); if (t > tP + 0.85) { knit(t); faceAt(t, 'smug'); } }
  else if (t > S('i3') && t < S('i4')) { knit(t, { speed: 2.2 }); faceAt(t, 'content'); }
  else if (t > S('i4') && t < S('i7')) { knit(t, { head: [0.05, -0.5, 0] }); faceAt(t, 'look'); }
  else { knit(t); faceAt(t, 'calm'); }
  ROCK.set(t, thrust, press);
  // Biscuit: three sweaters, shivering
  const sh = Math.sin(t * 55) * 0.008;
  const ten = (face, o = {}, off = [0.62 + sh, 0, 0.3]) => catBeside(w, 'ice', t, face, { tail: 0.2, ...o }, off, -0.35);
  if (!landed) catBack(t, 'shock');
  else if (t > tp - 0.05) { if (t < tp + 0.4) catJump(w, 'ice', t, tp - 0.05, 0.4, chairPt(0.62, 0, 0.3), 'shock'); else catBack(t, t > S('i9') ? 'scared' : 'shock', { crouch: 0.45, tail: 0.95, look: [0.3, 0.3] }); }
  else if (t < S('i4')) ten('grumpy');
  else if (t < S('i7')) ten(t < S('i5') ? 'shock' : 'calm', { head: [-0.25, -0.6, 0], look: [-0.5, 0.3] });
  else if (t < wordT('i8', /Biscuit/)) ten(t > wordT('i7', /cousin/) - 0.3 ? 'happy' : 'calm', { head: [-0.1, 0.5, 0], look: [0.5, 0.2], tail: 0.6 });
  else { const k = smooth(wordT('i8', /Biscuit/), wordT('i8', /hello/), t); ten('happy', { head: [-0.15, 0.4, 0], look: [0.5, 0.2], tail: 0.9, run: k < 1 ? t * 10 : null, sit: 1 - k }, [0.62 + 0.35 * k, 0, 0.3 - 0.2 * k]); }
  sweaters(t);
  return W;
}
// i6: a mammoth walking past the pyramids (Egypt, without Granny)
function stMamEgypt(w, t) {
  const W = w.egypt; W.tick(t); setInk(3.4); sceneOnly(w, 'egypt');
  if (MAM.group.parent !== W.scene) W.scene.add(MAM.group); MAM.group.visible = true;
  const k = (t - S('i6')) / T.i6[1]; MAM.group.position.set(lerp(46, 30, k), 0, -52); MAM.group.rotation.set(0, -Math.PI / 2, 0); MAM.group.scale.setScalar(1.3); MAM.pose({ t, walk: t * 2.4 });
  WILD.root.visible = false;
  return W;
}

// ---- stop three: ancient Egypt ----------------------------------------------------------------------------------------
const EGP = V(0, 0, -10);
function stEgypt(w, t) {
  const W = w.egypt; W.tick(t); setInk(3.4); WILD.root.visible = false;
  if (MAM.group.parent === W.scene) MAM.group.visible = false;
  const tl = FO3(), landed = dropAt(w, 'egypt', t, EGP, 0, tl, SAND, 0.2);
  C.rock(0.04 * Math.sin(t * 2.0));
  knit(t, t > S('g2') ? { head: [-0.15, -0.4, 0] } : undefined); faceAt(t, t > S('g2') ? 'look' : 'content');
  if (!landed) catBack(t, 'shock'); else catBeside(w, 'egypt', t, t > S('g2') ? 'calm' : 'grumpy', { tail: 0.5, head: [-0.2, -0.3, 0] }, [0.62, 0, 0.3], -0.3);
  return W;
}
const TPOS = V(2.4, 0, -9), TRY = Math.atan2(-2.4, -8.5), CUSHP = V(0, 0, -18.4), FISHP = V(0.72, 0, -18.25);
const PAWS = () => wordT('g8', /^Two/i);
function stTemple(w, t) {
  const W = w.temple; W.tick(t, t > S('r4') - 0.2 && t < S('e1') ? 1 : 0); setInk(3.4);
  const tP = PRESS.e1();
  let press = null, thrust = 0;
  if (t > tP - 0.6) { const r = portalIn(w, 'temple', t, TPOS, TRY, tP, FI4()); thrust = r.thrust; } else place(w, 'temple', TPOS, TRY);
  C.rock(0.04 * Math.sin(t * 2.0));
  // the cushion, the fish, the glow, the hearts
  const pop = (t0) => { const d = t - t0; return d < 0 ? 0 : 1 + 0.25 * Math.exp(-d * 6) * Math.sin(d * 18) * (d < 1 ? 1 : 0); };
  const cu = pop(wordT('g6', /cushion/)), fi = pop(wordT('g6', /fish/));
  CUSH.visible = cu > 0 && t < S('e1'); CUSH.position.copy(CUSHP); CUSH.scale.setScalar(cu || 1);
  FISH.visible = fi > 0 && t < S('e1'); FISH.position.copy(FISHP); FISH.scale.setScalar(1.3 * (fi || 1)); FISH.rotation.y = -0.4;
  const gl = smooth(S('g7'), S('g7', 0.4), t) * (1 - smooth(E('g8') + 0.4, E('g8') + 1.4, t)); GLOW.position.copy(CUSHP).add(V(0, 0.8, 0.5)); GLOW.intensity = 2.2 * gl * (0.9 + 0.1 * Math.sin(t * 6));
  const nums = WT.g8.map((x) => x[1]);
  HEARTS.forEach((h, i) => { const d = t - nums[i]; h.visible = d > 0 && d < 1.6; if (!h.visible) return; const u = d / 1.6;
    h.position.copy(CUSHP).add(V(Math.sin(i * 2.4) * 0.35 * u, 0.55 + u * 1.6, 0.1)); h.scale.setScalar(0.16 * Math.min(1, d * 8) * (1 - smooth(0.7, 1, u))); h.rotation.set(0, Math.sin(d * 4) * 0.5, 0); });
  // Granny
  if (t > tP - 0.6) { press = pressBtn(t, tP, 'moon', t > tP + 0.3 ? 'happy' : 'calm'); if (t > tP + 0.85) { knit(t); faceAt(t, 'happy'); } }
  else if (t > S('g5') && t < E('g5') + 0.2) { const k = smooth(S('g5', 0.45), S('g5', 0.6), t); G.pose({ lean: 0.03, head: [0.02, 0, 0], hand: { [-1]: [lerp(-0.1, -0.09, k), lerp(0.22, 0.86, k), lerp(0.33, 0.2, k)], [1]: [lerp(0.1, 0.09, k), lerp(0.22, 0.86, k), lerp(0.33, 0.2, k)] } }); needles(false); faceAt(t, k > 0.5 ? 'shock' : 'huh'); }
  else if (t > S('g8') && t < E('g8') + 0.5) { knit(t, { head: [0.1, -0.3, 0] }); faceAt(t, 'happy'); }
  else { knit(t, t > S('g3') && t < S('g5') ? { head: [-0.1, -0.2, 0] } : undefined); faceAt(t, t > S('g3') && t < S('g4') ? 'look' : 'calm'); }
  ROCK.set(t, thrust, press);
  // Biscuit
  godly(t);
  const front = V(0, 0, -17.7), onCush = CUSHP.clone().add(V(0, 0.15, 0.02));
  if (t > S('e1') - 0.3) catBack(t, t > tP ? 'shock' : 'happy', { crouch: 0.3, tail: 0.8, look: [0, 0.2] });
  else if (t > S('r4') - 0.2) { const k = smooth(S('r4'), S('r4', 0.45), t), p = V(-5.9, 0, lerp(-3.5, -9.5, k)); catAt(w, 'temple', t, p, k < 1 ? Math.PI : Math.PI / 2, t > S('r4', 0.5) ? 'shock' : 'calm', k < 1 ? { run: t * 12, tail: 0.6 } : { sit: 1, head: [0, -0.5, 0], look: [-0.3, 0], tail: 0.2 }); }
  else if (t > S('r1') - 0.2) catAt(w, 'temple', t, onCush, 0, 'smug', { sit: 1, tail: 0.5 });
  else if (t < S('g3')) catAt(w, 'temple', t, V(0, 0, 6), Math.PI, 'calm', { sit: 1 });
  else if (t < S('g4')) { const t1 = wordT('g3', /there/), k = clamp((t - S('g3')) / (t1 - S('g3'))); const p = V(0, 0, lerp(-5, front.z, easeOut(k)));
    catAt(w, 'temple', t, p, Math.PI, k < 1 ? 'calm' : 'shock', k < 1 ? { run: t * 22, tail: 0.6 } : { sit: 1, head: [-0.55, 0, 0], look: [0, 0.7], tail: 0.9 }); }
  else if (t < S('g6')) catAt(w, 'temple', t, front, Math.PI, t > S('g5') ? 'calm' : 'smug', { sit: 1, head: [-0.45, 0, 0], tail: 0.5 });
  else if (t < S('g7')) { const on = t > wordT('g6', /cushion/) + 0.2; catAt(w, 'temple', t, on ? onCush : front, on ? 0 : Math.PI, t > wordT('g6', /fish/) && t < wordT('g6', /not/) ? 'happy' : (t > wordT('g6', /god/) ? 'smug' : 'calm'), { sit: 1, tail: 0.6, head: t > wordT('g6', /fish/) && t < wordT('g6', /not/) ? [0.35, 0.5, 0] : [0, 0, 0] }); }
  else if (t < S('g8')) catAt(w, 'temple', t, onCush, 0, 'shock', { sit: 1, head: [0.3, 0, 0], look: [0, -0.5], tail: 0.8 });
  else { // a little hop at every number, a big spin on "nine"
    let hop = 0; for (const n of nums) { const d = t - n; if (d > 0 && d < 0.3) hop = Math.max(hop, Math.sin(d / 0.3 * Math.PI) * 0.08); }
    const n9 = nums[7], d9 = t - n9, big = d9 > 0 && d9 < 0.8 ? Math.sin(d9 / 0.8 * Math.PI) * 0.55 : 0;
    catAt(w, 'temple', t, onCush.clone().add(V(0, hop + big, 0)), d9 > 0 && d9 < 0.8 ? easeOut(d9 / 0.8) * Math.PI * 2 : 0, 'happy', { sit: big > 0 ? 0 : 1, stretch: big > 0 ? 0.8 : 0, tail: 1 });
  }
  return W;
}
// the true story, outside: the dig on Cyprus, and the African wildcat
const DIGP = V(-36, 0, 34), WP = V(-28, 0, 52);
function stDig(w, t) {
  const W = w.egypt; W.tick(t); setInk(3.4); WILD.root.visible = false; if (MAM.group.parent === W.scene) MAM.group.visible = false;
  place(w, 'egypt', DIGP.clone().add(V(2.6, 0, 1.6)), -2.1); C.rock(0.03 * Math.sin(t * 2.0));
  knit(t, { head: [0.35, 0.3, 0] }); faceAt(t, 'look'); godly(t);
  catAt(w, 'egypt', t, DIGP.clone().add(V(0.9, 0, 1.25)), Math.PI + 0.3, 'calm', { sit: 1, head: [0.5, 0, 0], tail: 0.5 });
  return W;
}
function stWild(w, t) {
  const W = w.egypt; W.tick(t); setInk(3.4); sceneOnly(w, 'egypt'); if (MAM.group.parent === W.scene) MAM.group.visible = false;
  WILD.root.visible = true; godly(t);
  const look = t > wordT('r3', /looks/) - 0.2, both = t > wordT('r3', /tabby/) + 0.2;
  const turn = (a) => (both ? 0 : (look ? a : 0));
  catAt(w, 'egypt', t, WP.clone().add(V(0.62, 0, 0)), -0.15, look ? (both ? 'smug' : 'calm') : 'calm', { sit: 1, head: [0, turn(0.7), 0], tail: 0.6 });
  WILD.root.position.copy(WP); WILD.root.rotation.set(0, 0.15, 0); WILD.pose({ t: t + 1, sit: 1, head: [0, turn(-0.7) + (look ? 0 : Math.sin(t * 0.7) * 0.4), 0], tail: 0.5 }); WILD.setFace(both ? 'smug' : 'calm', [0, 0]);
  return W;
}

// ======================================================================================================================
// SHOTS: each starts at a moment (a line, a share of it, or a time) and runs to the next shot
// ======================================================================================================================
const SH = [];
const g = (set, o = {}) => ({ ...GRADE[set], ...o });
function sh(id, f, set, stage, cam, grade = {}) { SH.push({ name: `${id}${f ? '@' + (typeof f === 'function' ? 'w' : f) : ''}`, set, t0: () => (SH.length === 0 ? 0 : (typeof f === 'function' ? f() : S(id, f))), stage, cam, grade }); }
const Gh = () => headW().add(V(0, -0.05, 0));
const Ch = () => catHeadW();
const chairY = (dy = 0.85) => () => wpos(C.group).add(V(0, dy, 0));
const rexHead = () => wpos(REX.head);
const intoPortal = (from = 5.5) => (t, k) => ({ pos: () => PORTP.clone().addScaledVector(PORTF, -from).add(V(0.35, 0.35, 0)), pos2: () => PORTP.clone().addScaledVector(PORTF, -0.7), tg: () => PORTP.clone(), ease: 'in', fov: [40, 44], hand: 0.3 });
// the arrival: tight on the portal in the sky, pulling back to the whole new world
const reveal = (at, yaw, pitch, d, tgy = 1.4) => (t, k) => ({ tg: () => at.clone().add(V(0, lerp(2.0, tgy, ease(k)), 0)), yaw, pitch, d, ease: 'out', fov: 40, hand: 0.4 });

// ---- cold open ------------------------------------------------------------------------------------------------------
const cold = (w, t) => stJungle(w, t, true);
sh('o1', 0, 'jungle', cold, (t, k) => ({ tg: Ch, tg2: () => V(1.8, 2.4, 0.6), yaw: [0.15, -0.35], pitch: [-0.07, 0.08], d: [0.62, 7.5], fov: 38, shake: () => (t > wordT('o1', /Tyrann/) + 0.1 ? 0.8 * Math.exp(-(t - wordT('o1', /Tyrann/) - 0.1) * 2.5) : 0) }));
sh('o1', () => wordT('o1', /Tyrann/) + 0.05, 'jungle', cold, (t, k) => ({ tg: rexHead, yaw: [-1.35, -1.2], pitch: [-0.15, -0.1], d: [5.5, 4.2], ry: 0, ease: 'punch', shake: () => 0.6 * Math.exp(-(t - CUR.t0) * 2) }));
sh('o2', 0, 'beach', stBeach, (t, k) => ({ tg: chairY(0.8), yaw: [0.5, 0.25], pitch: [0.2, 0.1], d: [5.5, 3.4] }));
sh('o3', 0, 'beach', stBeach, (t, k) => ({ tg: Gh, tg2: () => Gh().lerp(MOON.position, 0.012), pos: () => chairPt(0.9, 0.5, 2.9), fov: [36, 40] }));
sh('o4', 0, 'beach', stBeach, (t, k) => ({ tg: () => wpos(ROCK.box), yaw: [0.55, 0.45], pitch: [0.4, 0.35], d: [0.8, 0.55], fov: 36 }));
sh('o4', () => PRESS.o4() + 0.1, 'beach', stBeach, (t, k) => ({ tg: Ch, yaw: [0.5, 0.35], pitch: 0.05, d: [1.4, 0.8], ease: 'punch' }));
sh('o5', 0, 'beach', stBeach, (t, k) => ({ tg: Ch, yaw: [-0.2, 0.1], pitch: 0.05, d: [1.2, 0.95] }));
sh('o5', () => wordT('o5', /dinosaur/) - 0.15, 'jungle', (w, t) => stJungle(w, S('d5', 0.5) + t - wordT('o5', /dinosaur/)), (t, k) => ({ tg: () => V(2.4, 2.2, 0.4), yaw: [-0.6, -0.4], pitch: [0.05, 0.12], d: [10, 8] }));
sh('o5', () => wordT('o5', /woolly/) - 0.15, 'ice', (w, t) => stIce(w, S('i5', 0.25) + t - wordT('o5', /woolly/)), (t, k) => ({ tg: () => V(-3.4, 2.0, -1.4), yaw: [0.5, 0.75], pitch: [0.0, 0.08], d: [9, 7.5] }));
sh('o5', () => wordT('o5', /whole/) - 0.15, 'temple', (w, t) => stTemple(w, S('g6', 0.85) + t - wordT('o5', /whole/)), (t, k) => ({ tg: () => CUSHP.clone().add(V(0, 0.5, 0)), tg2: () => CUSHP.clone().add(V(0, 2.5, -2)), yaw: [0.3, 0.1], pitch: [-0.05, 0.1], d: [1.6, 5.5] }));
sh('o6', 0, 'beach', stBeach, (t, k) => ({ tg: Ch, tg2: chairY(0.8), yaw: [-0.3, 0.3], pitch: [0.05, 0.12], d: [1.0, 3.6] }));
// ---- the rocket -------------------------------------------------------------------------------------------------------
sh('m1', 0, 'beach', stBeach, (t, k) => ({ tg: () => chairPt(0, 0.75, -0.44), tg2: chairY(0.8), yaw: [Math.PI * 0.8, Math.PI * 0.35], pitch: [0.15, 0.2], d: [1.6, 3.0] }));
sh('m1', () => wordT('m1', /two/), 'beach', stBeach, (t, k) => ({ tg: () => wpos(ROCK.box), tg2: () => wpos(ROCK.moonB).add(V(0, -0.02, 0.03)), yaw: [0.7, 0.45], pitch: [0.45, 0.35], d: [0.9, 0.42], fov: 36 }));
sh('m2', 0, 'beach', stBeach, (t, k) => ({ tg: () => wpos(ROCK.timeB).add(V(0, -0.02, 0.03)), yaw: [0.55, 0.5], pitch: [0.35, 0.3], d: [0.5, 0.4], fov: 36 }));
sh('m2', () => PRESS.m2() - 0.45, 'beach', stBeach, (t, k) => ({ tg: chairY(0.9), yaw: [0.7, 0.4], pitch: [0.15, 0.1], d: [3.0, 3.8] }));
sh('m2', () => PRESS.m2() + 0.35, 'beach', stBeach, intoPortal(5.5));
// ---- back in time -----------------------------------------------------------------------------------------------------
sh('m3', FI1, 'tunnel', (w, t) => stTunnel(w, t), (t, k) => ({ tg: chairY(0.9), yaw: [0.4, -0.25], pitch: [0.12, 0.05], d: [4.2, 2.6], ry: Math.PI, hand: 1.2 }));
sh('m3', () => S('m3', 0.55), 'tunnel', (w, t) => stTunnel(w, t), (t, k) => ({ tg: Ch, tg2: Gh, yaw: [-0.5, -0.2], pitch: 0.06, d: [1.2, 1.9], ry: Math.PI, hand: 1.2 }));
// ---- stop one: the dinosaurs -------------------------------------------------------------------------------------------
sh('d1', FO1, 'jungle', stJungle, reveal(V(0, 0, 0), [0.35, 0.55], [0.12, 0.2], [3.6, 13]));
sh('d2', 0, 'jungle', stJungle, (t, k) => ({ pos: V(-5, 1.0, 9), pos2: V(-3.2, 1.3, 7), tg: V(30, 9, -60), tg2: V(-4, 2, -40), fov: 42, hand: 0.5 }));
sh('d2', 0.55, 'jungle', stJungle, (t, k) => ({ tg: Ch, yaw: [0.2, 0.0], pitch: 0.05, d: [1.4, 1.0] }));
sh('d3', 0, 'jungle', stJungle, (t, k) => ({ tg: Gh, yaw: [-0.35, -0.15], pitch: [0.1, 0.05], d: [2.4, 1.6] }));
sh('d4', 0, 'jungle', stJungle, (t, k) => ({ tg: Ch, yaw: [-0.3, -0.1], pitch: 0.04, d: [1.3, 0.85], shake: () => (t > S('d4') ? 0.35 * Math.sin((t - S('d4')) * 2.6) ** 8 : 0) })); // on the T-rex's footsteps
sh('d5', 0, 'jungle', stJungle, (t, k) => ({ pos: () => chairPt(-0.6, 0.35, 1.3), tg: () => chairPt(0.6, 0.6, 0.3), tg2: rexHead, fov: [42, 46] }));
sh('d5', () => wordT('d5', /long/) - 0.1, 'jungle', stJungle, (t, k) => ({ tg: () => V(3.8, 2.6, 0.5), yaw: [-0.05, 0.3], pitch: [0.05, 0.1], d: [17, 14.5] }));
sh('d5', () => wordT('d5', /teeth/) - 0.2, 'jungle', stJungle, (t, k) => ({ tg: () => REX.jaw.localToWorld(V(0, 0, 0.8)), yaw: [-0.9, -0.7], pitch: [-0.1, 0.0], d: [2.6, 1.7], ry: 0 }));
sh('d6', 0, 'jungle', stJungle, (t, k) => ({ tg: () => REX.jaw.localToWorld(V(0, 0.1, 0.6)), yaw: [-1.75, -1.5], pitch: 0.05, d: [2.8, 2.2], shake: () => 0.25 * Math.max(0, Math.sin((t - S('d6', 0.15)) * 5.9 * 2)) ** 10 }));
sh('d7', 0, 'jungle', stJungle, (t, k) => ({ tg: () => REX.body.localToWorld(V(0, -0.1, 1.7)), yaw: [-1.1, -1.3], pitch: [0.1, 0.05], d: [3.0, 2.0] }));
sh('d7', () => wordT('d7', /About/), 'jungle', stJungle, (t, k) => ({ tg: Ch, yaw: [0.0, -0.15], pitch: 0.05, d: [1.2, 0.85], ease: 'punch' }));
sh('d8', 0, 'jungle', stJungle, (t, k) => ({ tg: () => Ch().lerp(rexHead(), 0.45), yaw: [-0.15, 0.05], pitch: [0.0, 0.05], d: [3.6, 2.5] }));
sh('d8', () => wordT('d8', /Biscuit/), 'jungle', stJungle, (t, k) => ({ tg: Ch, yaw: [0.05, 0.0], pitch: 0.03, d: [0.95, 0.8], hand: 0.2 }));
sh('d9', 0, 'jungle', stJungle, (t, k) => ({ tg: () => wpos(Y), tg2: Gh, yaw: [-0.4, -0.3], pitch: 0.08, d: [1.6, 2.0] }));
sh('d9', () => wordT('d9', /tries/), 'jungle', stJungle, (t, k) => ({ tg: () => REX.body.localToWorld(V(0, 0.0, 1.8)).lerp(wpos(Y), 0.4), yaw: [-0.65, -0.45], pitch: [0.0, 0.05], d: [4.5, 3.8] }));
sh('d10', 0, 'jungle', stJungle, (t, k) => ({ tg: Ch, yaw: [-0.3, -0.45], pitch: [0.08, 0.15], d: [1.8, 2.3], shake: () => { const d = t - wordT('d10', /roars/); return d > 0 ? 0.7 * Math.exp(-d * 1.8) : 0; } }));
sh('d10', () => wordT('d10', /fur/) - 0.1, 'jungle', stJungle, (t, k) => ({ tg: Ch, yaw: [0.5, 0.4], pitch: 0.05, d: [0.9, 0.75], ease: 'punch', shake: 0.25 }));
sh('d11', 0, 'jungle', stJungle, (t, k) => ({ pos: V(-1.5, 0.6, 4.5), tg: chairY(1.0), tg2: () => astAt(t).p, fov: [42, 48], hand: 0.5 }), (t) => ({ bloom: 0.4 + 0.5 * smooth(S('d11', 0.25), S('d11', 0.6), t), tint: [1.08, 1.0, 0.9] }));
sh('d11', () => wordT('d11', /rock/), 'jungle', stJungle, (t, k) => ({ pos: V(-3, 1.0, 4), tg: () => astAt(t).p, fov: [34, 26], hand: 0.5 }), (t) => ({ bloom: 0.9, tint: [1.08, 1.0, 0.9] }));
sh('d12', 0, 'jungle', stJungle, (t, k) => ({ pos: V(1.6, 1.6, -3.4), tg: chairY(0.9), tg2: () => V(9, 7, -40), fov: 44 }), (t) => ({ bloom: 0.9, tint: [1.1, 1.0, 0.88] }));
sh('d12', () => PRESS.d12() - 0.45, 'jungle', stJungle, (t, k) => ({ tg: chairY(0.95), yaw: [0.55, 0.35], pitch: 0.12, d: [3.0, 3.6] }), { bloom: 0.8, tint: [1.08, 1.0, 0.9] });
sh('d12', () => PRESS.d12() + 0.35, 'jungle', stJungle, intoPortal(5.5), { bloom: 0.8, tint: [1.08, 1.0, 0.9] });
sh('d12', FI2, 'tunnel', (w, t) => stTunnel(w, t), (t, k) => ({ tg: chairY(0.9), yaw: [-0.5, 0.2], pitch: [0.2, 0.08], d: [4.0, 2.8], ry: Math.PI, hand: 1.2 }));
// ---- stop two: the Ice Age ----------------------------------------------------------------------------------------------
sh('i1', FO2, 'ice', stIce, reveal(V(0, 0, 0), [-0.35, -0.55], [0.1, 0.18], [3.6, 13]));
sh('i2', 0, 'ice', stIce, (t, k) => ({ tg: V(-10, 14, -110), tg2: V(10, 16, -110), pos: V(-6, 3.5, 10), pos2: V(4, 4.2, 9), fov: 44, hand: 0.4 }));
sh('i2', 0.55, 'ice', stIce, (t, k) => ({ tg: chairY(0.8), yaw: [0.0, 0.6], pitch: [0.3, 0.18], d: [16, 9] }));
sh('i3', 0, 'ice', stIce, (t, k) => ({ tg: () => wpos(K.scarf), tg2: Gh, yaw: [-0.2, -0.1], pitch: [0.3, 0.05], d: [0.8, 1.6] }));
sh('i3', () => wordT('i3', /Biscuit/), 'ice', stIce, (t, k) => ({ tg: () => Ch().add(V(0, -0.15, 0)), yaw: [0.4, 0.25], pitch: 0.06, d: [1.3, 0.95], ease: 'punch' }));
sh('i4', 0, 'ice', stIce, (t, k) => ({ pos: () => chairPt(0.9, 1.1, -1.6), tg: chairY(0.9), tg2: () => MAM.group.position.clone().add(V(0, 2.4, 0)), fov: 44 }));
sh('i4', () => wordT('i4', /woolly/) - 0.2, 'ice', stIce, (t, k) => ({ tg: () => MAM.group.position.clone().add(V(0, 2.6, 0)), yaw: [0.7, 0.9], pitch: [0.05, 0.12], d: [9, 7.5] }));
sh('i5', 0, 'ice', stIce, (t, k) => ({ tg: () => MAM.head.localToWorld(V(0, -0.3, 1.0)), yaw: [1.15, 0.85], pitch: [-0.3, -0.15], d: [5.0, 4.0] }));
sh('i6', 0, 'egypt', stMamEgypt, (t, k) => ({ pos: V(30, 1.4, -26), pos2: V(32, 1.8, -27), tg: () => MAM.group.position.clone().add(V(0, 3, 0)), tg2: V(40, 30, -270), fov: 42 }));
sh('i7', 0, 'ice', stIce, (t, k) => ({ tg: () => SAB.head.getWorldPosition(V()), yaw: [-0.9, -0.6], pitch: [0.1, 0.05], d: [5, 2.6], ry: 0 }));
sh('i7', () => wordT('i7', /His/), 'ice', stIce, (t, k) => ({ tg: () => Ch().lerp(SAB.head.getWorldPosition(V()), 0.5), yaw: [-0.05, 0.15], pitch: [0.08, 0.05], d: [3.8, 3.2] }));
sh('i8', 0, 'ice', stIce, (t, k) => ({ tg: () => SAB.head.localToWorld(V(0, -0.13, 0.12)), yaw: [-1.0, -0.8], pitch: [-0.05, 0.05], d: [1.6, 1.15] }));
sh('i8', () => wordT('i8', /Biscuit/), 'ice', stIce, (t, k) => ({ tg: Ch, yaw: [0.5, 0.3], pitch: 0.05, d: [1.2, 1.0] }));
sh('i8', () => wordT('i8', /lunch/) - 0.45, 'ice', stIce, (t, k) => ({ tg: () => V(1.6, 0.9, -0.3), yaw: [0.25, 0.1], pitch: [0.1, 0.12], d: [5.2, 4.4], shake: () => (t > wordT('i8', /lunch/) + 0.25 ? 0.5 * Math.exp(-(t - wordT('i8', /lunch/) - 0.25) * 4) : 0) }));
sh('i9', () => PRESS.i9() - 0.5, 'ice', stIce, (t, k) => ({ tg: chairY(1.0), yaw: [0.35, 0.5], pitch: 0.12, d: [3.6, 3.8] }));
sh('i9', () => PRESS.i9() + 0.3, 'ice', stIce, intoPortal(5.0));
sh('i9', FI3, 'tunnel', (w, t) => stTunnel(w, t), (t, k) => ({ tg: chairY(0.9), yaw: [0.5, -0.2], pitch: [0.06, 0.16], d: [3.8, 2.7], ry: Math.PI, hand: 1.2 }));
// ---- stop three: ancient Egypt -------------------------------------------------------------------------------------------
sh('g1', FO3, 'egypt', stEgypt, reveal(EGP, [0.55, 0.4], [0.1, 0.12], [3.6, 15], 3.0));
sh('g2', 0, 'egypt', stEgypt, (t, k) => ({ pos: () => EGP.clone().add(V(-1.6, 1.2, 2.6)), pos2: () => EGP.clone().add(V(-1.2, 2.2, 3.2)), tg: Gh, tg2: V(-60, 30, -230), fov: 40 }));
sh('g3', 0, 'temple', stTemple, (t, k) => ({ tg: () => wpos(CAT.root).add(V(0, 0.3, 0)), yaw: [0.15, 0.05], pitch: [0.12, 0.1], d: [1.6, 2.4] }));
sh('g3', () => wordT('g3', /there/) - 0.1, 'temple', stTemple, (t, k) => ({ pos: () => V(0.6, 0.35, -15.6), tg: () => V(0, 0.6, -17.6), tg2: V(0, 5.6, -21.5), fov: [42, 46], ease: 'out' }));
sh('g3', () => wordT('g3', /Her/), 'temple', stTemple, (t, k) => ({ tg: V(0, 5.6, -21.9), yaw: [0.2, 0.05], pitch: [-0.25, -0.12], d: [6, 4.4] }));
sh('g4', 0, 'temple', stTemple, (t, k) => ({ pos: V(-5.6, 2.8, -5.5), pos2: V(-5.6, 2.8, -11.0), tg: V(-7.5, 2.6, -6.5), tg2: V(-7.5, 2.6, -12.0), fov: 44, ease: 'lin' }));
sh('g4', 0.5, 'temple', stTemple, (t, k) => ({ tg: () => V(0, 1.6, -19), yaw: [0.3, -0.1], pitch: [0.1, 0.15], d: [5.0, 4.0] }));
sh('g5', 0, 'temple', stTemple, (t, k) => ({ tg: Gh, yaw: [0.05, 0.0], pitch: 0.04, d: [1.6, 1.15], ry: TRY }));
sh('g6', 0, 'temple', stTemple, (t, k) => ({ tg: () => CUSHP.clone().add(V(0, 0.45, 0)), yaw: [0.2, -0.15], pitch: [0.2, 0.15], d: [2.6, 1.6] }));
sh('g6', () => wordT('g6', /He's/), 'temple', stTemple, (t, k) => ({ pos: () => CUSHP.clone().add(V(0.4, 0.2, 1.3)), tg: Ch, tg2: () => CUSHP.clone().add(V(0, 2.2, -3)), fov: [40, 44] }));
sh('g6', () => wordT('g6', /god/) - 0.1, 'temple', stTemple, (t, k) => ({ tg: Ch, yaw: [0.25, 0.2], pitch: [-0.15, -0.1], d: [1.0, 0.8], ease: 'punch' }));
sh('g7', 0, 'temple', stTemple, (t, k) => ({ tg: () => CUSHP.clone().add(V(0, 0.4, 0)), yaw: [-0.2, 0.15], pitch: [0.15, 0.1], d: [2.4, 1.8] }));
sh('g8', 0, 'temple', stTemple, (t, k) => ({ tg: () => CUSHP.clone().add(V(0, 0.75, 0)), yaw: [0.25, -0.25], pitch: [0.08, 0.12], d: [2.2, 2.8] }));
// ---- the true story -------------------------------------------------------------------------------------------------
sh('r1', 0, 'temple', stTemple, (t, k) => ({ tg: V(0, 3, -16), yaw: [0.25, 0.0], pitch: [0.1, 0.14], d: [16, 12] }));
sh('r2', 0, 'egypt', stDig, (t, k) => ({ tg: () => DIGP.clone(), yaw: [0.0, 0.9], pitch: [1.35, 1.0], d: [9, 5.5] }));
sh('r2', 0.55, 'egypt', stDig, (t, k) => ({ tg: () => DIGP.clone().add(V(0.6, 0.0, 0.2)), tg2: () => DIGP.clone().add(V(-2.1, 1.1, -0.9)), yaw: [0.6, 0.3], pitch: [0.5, 0.15], d: [3.6, 3.0] }));
sh('r3', 0, 'egypt', stWild, (t, k) => ({ tg: () => WP.clone().add(V(0.31, 0.3, 0)), yaw: [-0.5, -0.1], pitch: [0.06, 0.08], d: [2.6, 1.9] }));
sh('r3', () => wordT('r3', /still/) - 0.1, 'egypt', stWild, (t, k) => ({ tg: () => WP.clone().add(V(0.31, 0.6, 0)), yaw: [0.6, 0.3], pitch: [0.25, 0.15], d: [12, 6] }));
sh('r3', () => wordT('r3', /looks/) - 0.15, 'egypt', stWild, (t, k) => ({ tg: () => WP.clone().add(V(0.31, 0.38, 0)), yaw: [0.0, 0.0], pitch: 0.05, d: [1.6, 1.25] }));
sh('r4', 0, 'temple', stTemple, (t, k) => ({ pos: V(-3.4, 1.2, -1.0), pos2: V(-3.4, 1.2, -7.5), tg: V(-6.6, 0.6, -3.5), tg2: V(-6.6, 0.6, -11), fov: 44, ease: 'lin' }));
sh('r4', 0.55, 'temple', stTemple, (t, k) => ({ tg: Ch, yaw: [Math.PI / 2 + 0.3, Math.PI / 2 + 0.15], pitch: 0.05, d: [1.3, 0.95], ease: 'punch' }));
// ---- the end: the Moon button ----------------------------------------------------------------------------------------
sh('e1', 0, 'temple', stTemple, (t, k) => ({ tg: chairY(1.0), yaw: [0.4, 0.15], pitch: [0.15, 0.1], d: [4.2, 3.0], ry: TRY }));
sh('e1', () => PRESS.e1() - 0.5, 'temple', stTemple, (t, k) => ({ tg: () => wpos(ROCK.moonB).add(V(0, -0.02, 0.03)), yaw: [0.4, 0.35], pitch: [0.35, 0.3], d: [0.5, 0.4], ry: TRY, fov: 36 }));
sh('e1', () => PRESS.e1() + 0.3, 'temple', stTemple, intoPortal(5.0));
sh('e2', FI4, 'tunnel', (w, t) => stTunnel(w, t, true), (t, k) => ({ tg: chairY(0.9), yaw: [-0.4, 0.3], pitch: [0.1, 0.05], d: [4.0, 2.6], hand: 1.2 }));
sh('e2', () => wordT('e2', /Very/), 'tunnel', (w, t) => stTunnel(w, t, true), (t, k) => ({ tg: Ch, tg2: Gh, yaw: [0.5, 0.2], pitch: 0.06, d: [1.2, 1.8], hand: 1.2 }));
sh('e3', 0, 'tunnel', (w, t) => stTunnel(w, t, true), (t, k) => ({ tg: Gh, yaw: [0.15, 0.0], pitch: 0.05, d: [1.7, 1.25], hand: 1.0 }));
sh('e3', 0.5, 'tunnel', (w, t) => stTunnel(w, t, true), (t, k) => ({ pos: V(0.3, 0.2, -2.6), tg: chairY(0.6), fov: 42, hand: 0.8 }));

// ---- the thumbnail (?thumb=...) --------------------------------------------------------------------------------------
const THUMB = new URLSearchParams(location.search).get('thumb');
function w18() { return WORLD; }
void w18;
// A NEW style for Ep18 (the viewer asked for another one): a split screen. Left: Granny's hand pressing the red TIME
// button beside the yellow MOON one (?thumb=b); right: the T-rex roaring over Biscuit's terrified face (?thumb=r).
// render/ep18_thumb.py cuts them together along a jagged white split and puts WRONG / BUTTON on.
function stThumb(w, v) {
  const q = new URLSearchParams(location.search), n = (k, d) => +(q.get(k) ?? d);
  if (v[0] === 'b') {
    const tP = 10; const W = w.beach; W.tick(1, -1); setInk(n('ink', 3.0)); place(w, 'beach', V(0, 0, 0)); C.rock(0);
    if (q.get('g') === 'press') { const pr = pressBtn(tP + n('pt', -0.15), tP, 'time', 'calm'); ROCK.set(tP, 0, null); } else { knit(1, { head: [0.1, 0.3, 0] }); faceAt(1, 'smug'); ROCK.set(tP, 0, null); }
    G.root.visible = q.get('g') !== 'hide'; catBeside(w, 'beach', 1, 'shock', { tail: 0.9 }, [0.62, 0, 0.3], -0.3); CAT.sweater.visible = true;
    return W;
  }
  const W = stJungle(w, wordT('o1', /Tyrann/) - 1, true);
  REX.group.position.set(n('rx', 3.55), 0, n('rz', 0.55)); REX.pose({ t: 1, sniff: n('sn', 0.8), lean: n('le', 0.3), head: [n('hp', 0.45), n('hy', 0.15)], jaw: n('jaw', 1), look: 1, tail: 0.6 });
  catBeside(w, 'jungle', 1, q.get('cf') || 'shock', { fluff: n('fl', 0.0), head: [-0.3, 0.5, 0], look: [n('lx', 0.45), n('ly', 0.45)], tail: 0.9 }, [0.62, 0, 0.3], -0.35);
  return W;
}
function thumbCam(v) {
  const q = new URLSearchParams(location.search), n = (k, d) => +(q.get(k) ?? d);
  if (v[0] === 'b') return { tg: () => wpos(ROCK.box).add(V(n('bx', 0), 0.01, n('bz', 0.0))), yaw: n('yaw', 0.45), pitch: n('pitch', 0.4), d: n('d', 0.4), fov: n('fov', 34), hand: 0 };
  return { pos: () => catHeadW().add(V(n('cx', -0.3), n('cy', -0.08), n('cz', 1.1))), tg: () => (q.get('tx') ? catHeadW().add(V(n('tx', 0), n('ty', 0), n('tz', 0))) : catHeadW().lerp(REX.jaw.localToWorld(V(0, 0, 0.7)), n('m', 0.5))), fov: n('fov', 55), hand: 0 };
}
const SHOTS_ALL = SH.map((s, i) => {
  const t0 = i === 0 ? 0 : s.t0(), nx = SH[i + 1], t1 = nx ? nx.t0() : DURATION;
  return { name: s.name, set: s.set, t0, t1, run: (w, t, k, cam) => {
    CUR = { t0, t1 };
    s.stage(w, t); cm(cam, t, k, s.cam(t, k));
    const gr = typeof s.grade === 'function' ? s.grade(t, k) : s.grade;
    return g(s.set, { ...gr, flash: Math.max(gr.flash || 0, flashA(t)) });
  } };
});
// ---- the 360 style reel (?spin=1): one smooth turn around Granny and Biscuit in the dinosaur jungle, then a crane up
// that shows the whole world with the T-rex behind them. Render: EP=18 EXTRA=spin=1 node render/render.mjs video 24 0 24 spin.mp4
const SPIN = new URLSearchParams(location.search).get('spin');
const SP_R = 0.489, SP_Y0 = 0.35, SP_T = 23.5;
const spYaw = (t) => { // ramp up over 1.5 s, one full steady turn, slow to a stop in front (12.8-15.8 s), then the crane
  const a = Math.min(t, 1.5), b = clamp(t - 1.5, 0, 11.28), c = clamp(t - 12.78, 0, 3);
  return SP_Y0 + SP_R * (a * a / 3 + b + c - c * c / 6);
};
const SP_END = spYaw(SP_T), SP_REX = V(-Math.sin(SP_END) * 9.5, 0, -Math.cos(SP_END) * 9.5);
function stSpin(w, t) {
  const W = stJungle(w, 40 + t, true);
  REX.group.visible = true; REX.group.position.copy(SP_REX); REX.group.rotation.set(0, Math.atan2(-SP_REX.x, -SP_REX.z), 0);
  const roar = smooth(19.0, 19.8, t) * (1 - smooth(22.0, 22.9, t));
  REX.pose({ t: 40 + t, walk: null, jaw: 0.06 + 0.03 * Math.sin(t * 1.7) + 0.85 * roar, head: [0.22 + 0.04 * Math.sin(t * 0.9) - 0.3 * roar, 0.18 * Math.sin(t * 0.35)], reach: 0, sniff: 0,
    lean: 0.05 + 0.1 * roar, tail: 0.3 + 0.1 * Math.sin(t * 0.8), blink: ((t * 0.21) % 1) < 0.03, look: 1 });
  REX.group.scale.setScalar(1.3);
  knit(t); faceAt(t, t > 19.3 ? 'smug' : 'content');
  const look = Math.sin(spYaw(t) - 0.35);   // Biscuit's head follows the camera a little
  catBeside(w, 'jungle', t, t > 19.3 ? 'shock' : 'happy', { tail: 0.5 + 0.3 * Math.sin(t * 2.2), head: [0, clamp(look * 0.6, -0.6, 0.6), 0], look: [clamp(look * 0.5, -0.5, 0.5), 0], fluff: 0.5 * roar }, [0.62, 0, 0.3], -0.35);
  return W;
}
function spinCam(t) {
  const k = ease(clamp((t - 13) / 7));
  return { tg: V(0.2, lerp(0.72, 1.9, k), 0.1), yaw: spYaw(t), pitch: lerp(0.12, 0.17, k), d: lerp(2.6, 6.2, k), fov: lerp(38, 50, k), hand: 0 };
}
const TSET = THUMB ? (THUMB[0] === 'b' ? 'beach' : 'jungle') : null;
export const SHOTS = SPIN ? [{ name: 'spin', set: 'jungle', t0: 0, t1: DURATION, run: (w, t, k, cam) => {
  CUR = { t0: 0, t1: DURATION }; stSpin(w, t); cm(cam, t, 0, spinCam(t));
  return g('jungle', { flash: 0, grain: 0.006 });
} }] : THUMB ? [{ name: 'thumb', set: TSET, t0: 0, t1: DURATION, run: (w, t, k, cam) => {
  CUR = { t0: 0, t1: DURATION }; stThumb(w, THUMB); cm(cam, 0, 0, thumbCam(THUMB));
  return g(TSET, { vignette: 0.2, sat: 1.22, grain: 0, flash: 0 });
} }] : SHOTS_ALL;

// ---- overlay: Biscuit's hearts (only when they matter) and 1-3 word captions -----------------------------------------
function heartWindow(t) {
  const win = [[0, E('o1') + 0.3], [S('o2'), E('o2') + 0.4], [S('o6'), E('o6') + 0.2], [S('g7'), E('g8') + 1.6], [S('e1'), FI4() + 0.6]];
  let a = 0; for (const [x, y] of win) a = Math.max(a, smooth(x - 0.01, x + 0.25, t) * (1 - smooth(y - 0.25, y, t)));
  return a;
}
function livesAt(t) {
  if (t < S('o2')) return 1;
  if (t < S('o3')) { const ex = wordT('o2', /eight/); return 9 - Math.floor(8 * clamp((t - ex) / 1.2)); }
  return 1 + WT.g8.filter((x) => t >= x[1]).length;
}
const HOT = new Set(['ONE', 'LIFE', 'TYRANNOSAURUS', 'REX', 'T-REX', 'EIGHT', 'MOON', 'TIME', 'WRONG', 'DINOSAUR', 'DINOSAURS', 'MAMMOTH', 'GOD', 'NINE', 'LIVES', 'ROCKET',
  'SIXTY-EIGHT', 'MILLION', 'BUS', 'BANANAS', 'TINY', 'ROARS', 'SPACE', 'ICE', 'AGE', 'SWEATERS', 'PYRAMIDS', 'SABRE-TOOTHED', 'LUNCH', 'PENCIL', 'EGYPT', 'BASTET', 'EYEBROWS',
  'COLLAR', 'TWO', 'THREE', 'FOUR', 'FIVE', 'SIX', 'SEVEN', 'CYPRUS', 'WILDCAT', 'TABBY', 'MUMMIES', 'FORWARD', 'COMMENTS', 'HUNDRED']);
const CHUNKS = (() => {
  const out = [];
  for (const id of IDS) {
    let cur = null;
    WT[id].forEach(([w, t0, t1]) => {
      const len = cur ? cur.words.join(' ').length + 1 + w.length : 99;
      if (!cur || len > 15 || cur.words.length >= 3 || /[.?!,]$/.test(cur.words[cur.words.length - 1])) { cur = { words: [], wt: [], t0, t1, line: id }; out.push(cur); }
      cur.words.push(w); cur.wt.push(t0); cur.t1 = t1;
    });
  }
  const WEAK = new Set(['a', 'an', 'the', 'to', 'of', 'into', 'in', 'on', 'at', 'is', 'it', 'her', 'his', 'she', 'he', 'so', 'but', 'then', 'and', 'over', 'for', 'with', 'by', 'than', 'that', 'all', 'one', 'very', 'right', 'up', 'its', 'as']);
  for (let i = 0; i < out.length - 1; i++) {
    const c = out[i], nx = out[i + 1], last = c.words[c.words.length - 1];
    if (c.words.length > 1 && WEAK.has(last.toLowerCase()) && nx.line === c.line && (last.length + 1 + nx.words.join(' ').length) <= 18) { c.words.pop(); nx.words.unshift(last); nx.t0 = c.wt.pop(); }
  }
  out.forEach((c, i) => { const nx = out[i + 1]; c.end = nx ? Math.min(nx.t0, c.t1 + 0.35) : c.t1 + 0.5; });
  return out;
})();
export function overlay(t) {
  const L = [];
  if (THUMB || SPIN) return L;
  const a = heartWindow(t) * (1 - flashA(t));
  if (a > 0.01) {
    const lives = livesAt(t), nums = WT.g8.map((x) => x[1]), ex = wordT('o2', /eight/);
    for (let i = 0; i < 9; i++) {
      const isLost = i >= lives; let sc = 1, rot = 0;
      if (i >= 1) { const n = nums[i - 1], d = t - n; if (d > -0.02 && d < 0.5) { sc = 1 + 0.8 * Math.sin(clamp(d / 0.5) * Math.PI); rot = Math.sin(d * 40) * 0.15 * (1 - d / 0.5); } }
      if (t < S('o3') && t > S('o2')) { const lt = ex + (8 - i) * 0.15, d = t - lt; if (i >= 1 && d > -0.02 && d < 0.4) sc = 1 + 0.5 * Math.sin(clamp(d / 0.4) * Math.PI); }
      if (i === 0 && lives === 1) sc *= 1.2 + 0.1 * Math.sin(t * 8);
      L.push({ heart: true, x: 0.036 + i * 0.033, y: 0.075, size: 56, scale: sc, rot, alpha: a, color: isLost ? 'rgba(120,120,135,0.55)' : '#ff3b4a', stroke: '#1b1022' });
    }
  }
  const c = CHUNKS.find((x) => t >= x.t0 - 0.03 && t < x.end);
  if (c && flashA(t) < 0.5) {
    const pop = 1 + 0.2 * (1 - easeOut((t - c.t0 + 0.03) / 0.12));
    const text = c.words.join(' ').toUpperCase(), fit = Math.min(1, 15 / text.length);
    const hot = c.words.some((w) => HOT.has(w.toUpperCase().replace(/[^A-Z0-9-]/g, '')));
    L.push({ block: true, text, size: 84 * fit, scale: pop, x: 0.5, y: 0.88, align: 'center', color: hot ? '#ffe600' : '#ffffff', track: 2, edge: 0.18, shadow: 0.7 });
  }
  return L;
}
