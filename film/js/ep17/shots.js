// Ep17 "Granny Took Her Cat to the Most Dangerous Places on Earth" (1920x1080, ~7.5 min), in the Granny Short's
// cel-shaded look. Granny and Biscuit (9 lives) visit a volcano, Everest, the Mariana Trench, Death Valley and the
// Bermuda Triangle; then the true story of the nine lives on the beach.
// Every shot is a stage (what happens, driven by the narrator's line times) plus one camera move from a small,
// consistent library (cm): an eased glide between two framings around a target, with push-ins, pull-back reveals,
// cranes (the target slides from a detail to a face), orbits, top-down spirals and snap punch-ins on the punchlines.
// On screen: 1-3 word captions, and Biscuit's hearts only when they matter (no timers).
import * as THREE from 'three';
import { T, WT, DURATION as DUR } from './timing.js';
import { clamp, lerp, smooth, ease, easeOut, easeIn, noise1 } from '../util.js';
import { setInk } from '../epgranny/toon3d.js';
import { makeGranny } from '../epgranny/granny.js';
import { makeChair, makeKnitting, makeYarn, makeUmbrella, makeCane, makeTea } from '../epgranny/props.js';
import { buildCrater, buildOutside, buildSky, buildBeach, speedLines } from '../epgranny/sets.js';
import { buildPeak, buildDeep, buildDesert, buildStorm, SLOPE } from './sets17.js';
import { makeCat, makeGhost } from './cat.js';
import * as P from './props17.js';
import { mulberry32 } from '../util.js';

export const DURATION = DUR;
export const NEAR = { crater: 0.04, outside: 0.5, sky: 0.04, beach: 0.04, peak: 0.04, deep: 0.04, desert: 0.04, storm: 0.04 };
const IDS = Object.keys(T);
const S = (id, f = 0) => T[id][0] + f * T[id][1];
const E = (id) => T[id][0] + T[id][1];
const wordT = (id, re, end = false) => { const w = WT[id].find((x) => re.test(x[0])); return w ? (end ? w[2] : w[1]) : S(id, 0.5); };
const V = (...a) => new THREE.Vector3(...a);
const wpos = (o) => o.getWorldPosition(new THREE.Vector3());

let G, C, K, Y, U, CANE, TEA, FX, THREAD, CAT, GHOST, HAT, BOWL, POT, STREAM, COMP, BAG, CUKE, LIST, PLANE, THERMO, ELE, MOON, SPL, PUFF, FLAGS, CITY, CATS, BOATS, TRI;
let WORLD = null, CURW = null;

// Biscuit's lives: the moment each one is lost (the word after "number" in the narrator's line)
const LOSS = ['v7', 'e8', 'e13', 'p7', 'd6', 'd11', 't6', 't10'].map((id) => wordT(id, /number/i, true) + 0.05);
const lostAt = (t) => LOSS.filter((x) => t >= x).length;

export async function buildWorld() {
  G = makeGranny(); C = makeChair(); K = makeKnitting(); Y = makeYarn(); U = makeUmbrella(); CANE = makeCane(); TEA = makeTea(); FX = speedLines();
  C.seat.add(G.root); G.root.add(K.needles[0], K.needles[1], K.scarf); C.group.rotation.order = 'YXZ';
  THREAD = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshToonMaterial({ color: 0xe8263a }));
  CAT = makeCat(); GHOST = makeGhost(); HAT = P.makeSunHat(); BOWL = P.makeBigBowl(); POT = P.makeTeapot(); STREAM = P.makeStream(); COMP = P.makeCompass();
  BAG = P.makeBag(); CUKE = P.makeCucumber(); LIST = P.makeList(); PLANE = P.makePlane(); THERMO = P.makeThermometer(); ELE = P.makeElephant();
  SPL = P.makeSplash(36, 0xffffff); PUFF = P.makeSplash(28, 0xe9d2a8);
  G.head.add(HAT); HAT.position.set(0, 0.24, 0); HAT.scale.setScalar(1.25); HAT.visible = false;
  G.head.add(BOWL); BOWL.position.set(0, 0.05, 0.0); BOWL.scale.setScalar(1.3); BOWL.visible = false;
  const w = { crater: buildCrater(), outside: buildOutside(), sky: buildSky(), beach: buildBeach(), peak: buildPeak(), deep: buildDeep(), desert: buildDesert(), storm: buildStorm() };
  // the egg rock right next to the chair in Death Valley; the thermometer
  w.desert.eggRock.position.set(0.85, 0.06, 0.75); w.desert.eggRock.scale.setScalar(0.6); w.desert.egg.position.set(0.85, 0.2, 0.75);
  w.desert.scene.add(THERMO.group); THERMO.group.position.set(1.6, 0, -0.9);
  // the Triangle on the sea: three red bars and the corner pins
  TRI = new THREE.Group(); w.storm.scene.add(TRI);
  const corners = [[V(-48, 0, 6), 'MIAMI'], [V(34, 0, -36), 'BERMUDA'], [V(26, 0, 40), 'PUERTO RICO']];
  corners.forEach(([p, name], i) => {
    const q = corners[(i + 1) % 3][0], d = q.clone().sub(p), bar = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.4, d.length()), new THREE.MeshBasicMaterial({ color: 0xff2a3a }));
    bar.position.copy(p).addScaledVector(d, 0.5).setY(0.5); bar.rotation.y = Math.atan2(d.x, d.z); TRI.add(bar);
    const m = P.makeMarker(name); m.position.copy(p); TRI.add(m);
  });
  const rb = mulberry32(8); BOATS = [];
  for (let i = 0; i < 9; i++) { const b = P.makeBoat(rb, [0xe8263a, 0x2f7bff, 0xffcc1a, 0x2fbf4a][i % 4]); b.scale.setScalar(2.5); const a = rb() * Math.PI * 2, d = 10 + rb() * 26; b.position.set(Math.cos(a) * d, 0, Math.sin(a) * d); b.rotation.y = rb() * 6; b.userData.v = 1 + rb(); w.storm.scene.add(b); BOATS.push(b); }
  // the beach: flags, the city cut-away far to the side, ten falling cats, the moon
  FLAGS = ['es', 'it', 'de'].map((k) => P.makeFlag(k)); FLAGS.forEach((f) => w.beach.scene.add(f));
  CITY = P.makeCity(); CITY.position.set(80, 0, 0); w.beach.scene.add(CITY);
  CATS = []; for (let i = 0; i < 10; i++) { const c = makeCat(); CITY.add(c.root); CATS.push(c); }
  MOON = P.makeMoon(); MOON.scale.setScalar(30); w.beach.scene.add(MOON);
  { const pc = V(3.2, 0.8, 5.0), top = V(0.65, 26, 0.3); MOON.position.copy(pc).addScaledVector(top.sub(pc).normalize(), 420); }
  w.beach.scene.add(CUKE); w.peak.scene.add(PLANE); w.deep.scene.add(ELE.group); ELE.group.position.set(30, 0, 0);
  for (const k of Object.keys(w)) w[k].scene.updateMatrixWorld(true); // the slope raycasts need world matrices before the first render
  WORLD = w;
  return w;
}

// ---- the camera library -------------------------------------------------------------------------------------------
let CUR = { t0: 0, t1: 1 };
function aim(cam, p, q, fov = 38, roll = 0) {
  cam.position.copy(p); cam.up.set(0, 1, 0); cam.lookAt(q); if (roll) cam.rotateZ(roll);
  if (cam.fov !== fov) { cam.fov = fov; cam.updateProjectionMatrix(); }
}
function shake(cam, t, amt, f = 22) {
  if (amt <= 0) return;
  cam.rotateX(noise1(t * f) * 0.02 * amt); cam.rotateY(noise1(t * f + 40) * 0.02 * amt); cam.rotateZ(noise1(t * f + 90) * 0.012 * amt);
}
const handheld = (cam, t, a = 1) => { cam.rotateX(noise1(t * 0.7) * 0.005 * a); cam.rotateY(noise1(t * 0.6 + 9) * 0.006 * a); };
const orbit = (tg, yaw, pitch, d) => V(tg.x + Math.sin(yaw) * Math.cos(pitch) * d, tg.y + Math.sin(pitch) * d, tg.z + Math.cos(yaw) * Math.cos(pitch) * d);
const la = (v, e) => (Array.isArray(v) ? lerp(v[0], v[1], e) : v);
const val = (v, t) => (typeof v === 'function' ? v(t) : v);
// o: { tg, tg2 (crane: the target slides tg -> tg2), yaw, pitch, d (arrays = from -> to), fov, roll, ry (base yaw),
//      ease: glide | punch | out | lin, pos/pos2 (a fixed camera instead of an orbit), hand, shake, fx }
function cm(cam, t, k, o) {
  const dt = t - CUR.t0;
  const e = o.ease === 'punch' ? 0.82 * easeOut(clamp(dt / 0.3)) + 0.18 * k : o.ease === 'lin' ? k : o.ease === 'out' ? easeOut(k) : ease(k);
  const tgA = val(o.tg, t); const tg = o.tg2 ? tgA.clone().lerp(val(o.tg2, t), e) : tgA.clone();
  let pos;
  if (o.pos) pos = o.pos2 ? val(o.pos, t).clone().lerp(val(o.pos2, t), e) : val(o.pos, t).clone();
  else {
    const dv = val(o.d ?? 3, t), d = Array.isArray(dv) ? dv[0] * Math.pow(dv[1] / dv[0], e) : dv;
    pos = orbit(tg, la(val(o.yaw ?? 0, t), e) + (o.ry || 0), la(val(o.pitch ?? 0.12, t), e), d);
  }
  if (o.floor) pos.y = Math.max(pos.y, o.floor(pos.x, pos.z) + 0.7);
  aim(cam, pos, tg, la(val(o.fov ?? 38, t), e), la(o.roll ?? 0, e));
  handheld(cam, t, o.hand ?? 1);
  if (o.shake) shake(cam, t, val(o.shake, t));
  if (o.fx && CURW) FX.place(CURW.scene, cam, t, val(o.fx, t), o.fxDir ?? 1);
}

// ---- Granny ---------------------------------------------------------------------------------------------------------
let scarfLen = 0.2;
function faceAt(t, name, look) { const blink = ['calm', 'look', 'smug', 'huh', 'content'].includes(name) && ((t * 0.37) % 1) < 0.045; G.setFace(blink && name !== 'content' ? 'content' : name, look); }
function needles(show = true) {
  K.needles[0].visible = K.needles[1].visible = K.scarf.visible = show; if (!show) return;
  const hl = G.arms[-1].hand.position, hr = G.arms[1].hand.position;
  K.needles[0].position.copy(hl); K.needles[0].rotation.set(-0.5, 0, -0.9);
  K.needles[1].position.copy(hr); K.needles[1].rotation.set(-0.5, 0, 0.9);
  K.scarf.position.set((hl.x + hr.x) / 2, (hl.y + hr.y) / 2 + 0.05, (hl.z + hr.z) / 2 + 0.03); K.setLength(scarfLen);
}
function knit(t, o = {}) {
  const c = Math.sin(t * 9) * 0.022, c2 = Math.cos(t * 9) * 0.018;
  G.pose({ lean: o.lean ?? 0.06, twist: o.twist || 0, head: o.head ?? [0.2 + Math.sin(t * 1.3) * 0.03, Math.sin(t * 0.7) * 0.06, 0],
    hand: { [-1]: [-0.1 + c2, 0.22 + c, 0.33], [1]: [0.1 - c2, 0.22 - c, 0.33] }, foot: o.foot, toe: o.toe });
  needles(true);
}
function sip(t, k, head) {
  TEA.group.visible = true; if (TEA.group.parent !== G.root) G.root.add(TEA.group); if (TEA.cup.parent !== G.root) G.root.add(TEA.cup);
  const hl = [-0.06, 0.4, 0.3], cup = [0, lerp(0.42, 0.66, k), lerp(0.32, 0.31, k)];
  G.pose({ lean: 0.02, head: head ?? [lerp(0.12, -0.12, k), 0, 0], hand: { [-1]: hl, [1]: [cup[0] + 0.1, cup[1] + 0.05, cup[2] + 0.01] }, elbow: { [1]: [0.9, -0.5, -0.4] } });
  TEA.group.position.set(hl[0] + 0.04, hl[1] + 0.045, hl[2] + 0.02); TEA.cup.position.set(...cup); TEA.cup.rotation.set(-0.9 * k, 0, 0); TEA.cup.visible = true;
  needles(false);
}
function cupInHand(hl) { // the cup on its saucer in her left (x<0) hand
  TEA.group.visible = true; if (TEA.group.parent !== G.root) G.root.add(TEA.group); if (TEA.cup.parent !== TEA.group) TEA.group.add(TEA.cup);
  TEA.group.position.set(hl[0] + 0.04, hl[1] + 0.045, hl[2] + 0.02); TEA.group.rotation.set(0, 0, 0); TEA.cup.position.set(0, 0.008, 0); TEA.cup.rotation.set(0, 0, 0); TEA.cup.visible = true;
}
function potInHand(hand, flip, tilt) { // the teapot by its handle in her right (x>0) hand; flip: spout toward -x
  POT.group.visible = true; if (POT.group.parent !== G.root) G.root.add(POT.group);
  POT.group.position.set(...hand); POT.group.rotation.set(0, flip ? Math.PI : 0, -tilt);
}
function umbrella(t, k, face = 'calm') {
  const hl = [-0.16, 0.5, 0.22];
  G.pose({ lean: 0.04, head: [0.12, 0, 0], hand: { [-1]: hl, [1]: [0.08, 0.24, 0.32] } }); needles(false);
  if (U.group.parent !== G.root) G.root.add(U.group); U.group.visible = true; U.group.position.set(...hl); U.group.rotation.set(0.08, 0, 0.12); U.open(k);
  faceAt(t, face);
}
function holdList(t, k, face = 'smug') { // the list held up in her right hand, unrolling (k 0..1)
  G.pose({ lean: 0.02, head: [0.15, 0.1, 0], hand: { [-1]: [-0.1, 0.22, 0.33], [1]: [0.14, 0.62, 0.38] } }); needles(false);
  if (LIST.group.parent !== G.root) G.root.add(LIST.group); LIST.group.visible = true; LIST.group.position.set(0.1, 0.65, 0.42); LIST.group.rotation.set(-0.08, 0.05, 0); LIST.setLen(easeOut(k));
  faceAt(t, face);
}
function caneTo(hand, dirW, len) { // the cane held at its tip in her right hand, the hook along dirW (world), length len
  if (CANE.parent !== G.root) G.root.add(CANE); CANE.visible = true;
  G.root.updateMatrixWorld(true);
  const hW = G.root.localToWorld(V(...hand)), loc = V(...hand), d = G.root.worldToLocal(hW.clone().add(dirW)).sub(loc).normalize();
  CANE.quaternion.setFromUnitVectors(V(0, 1, 0), d); CANE.scale.set(1, len / 0.97, 1); CANE.position.copy(loc).add(d.clone().multiplyScalar(0.89 * len / 0.97));
}
function threadTo(scene, p) {
  if (THREAD.parent !== scene) scene.add(THREAD); THREAD.visible = true;
  const a = wpos(G.arms[1].hand), mid = a.clone().lerp(p, 0.5); mid.y = Math.min(a.y, p.y) - 0.12;
  THREAD.geometry.dispose(); THREAD.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([a, mid, p]), 24, 0.008, 5);
}
const headW = () => wpos(G.head);

// put the chair (and Granny) in a set; every prop starts hidden, each stage shows what it needs
function place(w, set, pos, ry = 0) {
  const sc = w[set].scene; CURW = w[set]; if (C.group.parent !== sc) sc.add(C.group);
  C.group.position.copy(pos); C.group.rotation.set(0, ry, 0, 'YXZ'); C.group.scale.set(1, 1, 1); C.rock(0);
  if (THREAD.parent) THREAD.parent.remove(THREAD);
  if (Y.parent !== G.root) G.root.add(Y); Y.position.set(0.12, 0.2, 0.3); Y.visible = true;
  for (const o of [U.group, TEA.group, CANE, POT.group, STREAM, COMP.group, LIST.group, HAT, BOWL, GHOST, SPL, PUFF, BAG]) o.visible = false;
  if (TEA.cup.parent !== TEA.group) TEA.group.add(TEA.cup);
  CAT.bowl.visible = false; CAT.sweater.visible = false; CAT.ice.scale.setScalar(1);
  for (const o of [GHOST, SPL, PUFF, STREAM]) if (o.parent !== sc) sc.add(o);
  FX.place(sc, { position: V(), quaternion: new THREE.Quaternion(), near: 0.1, fov: 40, aspect: 1 }, 0, 0);
  C.group.updateMatrixWorld(true);
}
function sceneOnly(w, set) { // a set without Granny's chair in it
  CURW = w[set]; if (C.group.parent) C.group.parent.remove(C.group);
  if (CAT.root.parent) CAT.root.parent.remove(CAT.root);
  for (const o of [GHOST, SPL, PUFF, STREAM]) { o.visible = false; if (o.parent !== w[set].scene) w[set].scene.add(o); }
  FX.place(w[set].scene, { position: V(), quaternion: new THREE.Quaternion(), near: 0.1, fov: 40, aspect: 1 }, 0, 0);
}
const chairPt = (x, y, z) => C.group.localToWorld(V(x, y, z));

// ---- Biscuit --------------------------------------------------------------------------------------------------------
const CAT_BACK = V(0.33, 1.40, -0.40);
function catFace(t, name, look) { const blink = ['calm', 'smug', 'grumpy', 'want', 'happy'].includes(name) && ((t * 0.29 + 0.3) % 1) < 0.04; CAT.setFace(blink && name !== 'happy' ? 'sleep' : name, look); }
function catTo(parent, pos, ry = 0) { if (CAT.root.parent !== parent) parent.add(CAT.root); CAT.root.position.copy(pos); CAT.root.rotation.set(0, ry, 0); CAT.root.scale.set(1, 1, 1); }
function catBack(t, face = 'scared', o = {}) { catTo(C.inner, CAT_BACK, -0.25); CAT.pose({ t, sit: 1, crouch: 0.25, tail: 0.2, head: [0.12, -0.25, 0], ...o }); catFace(t, face, o.look); }
function catAt(w, set, t, p, ry, face, o = {}) { catTo(w[set].scene, p, ry); CAT.pose({ t, ...o }); catFace(t, face, o.look); }
function catBeside(w, set, t, face, o = {}, off = [0.62, 0, 0.28], ry = -0.5) { catAt(w, set, t, chairPt(...off), C.group.rotation.y + ry, face, { sit: 1, ...o }); }
function catUnder(t, face = 'scared', o = {}) { catTo(C.inner, V(0, 0, 0.06), 0); CAT.pose({ t, crouch: 1, tail: 0.1, head: [0.1, 0, 0], ...o }); catFace(t, face, o.look); }
const catHeadW = () => wpos(CAT.head);
function ghost(t) { // the little ghost cat at each lost life, from Biscuit's head
  for (const lt of LOSS) { const t0 = lt - 0.55; if (t >= t0 && t < t0 + 1.6) { GHOST.userData.float(t0, t, catHeadW().add(V(0, -0.1, 0))); return; } }
  GHOST.visible = false;
}
const ICE = new THREE.Color(0xd8f2ff);
function frost(f) { for (const m of [CAT.body, ...CAT.legs, ...CAT.tail]) m.material.color.lerp(ICE, f); }
function landSquash(t, t0, obj = C.group) { const k = t - t0; if (k < 0 || k > 0.45) return; const s = Math.exp(-k * 9) * Math.cos(k * 30) * 0.28; obj.scale.set(1 + s * 0.5, 1 - s, 1 + s * 0.5); }

// ---- grades ---------------------------------------------------------------------------------------------------------
const GRADE = {
  crater: { bars: 0, sat: 1.18, contrast: 1.07, bloom: 0.5, thresh: 0.95, vignette: 0.22, grain: 0.012, aberr: 0.0006, tint: [1.03, 1, 0.97] },
  outside: { bars: 0, sat: 1.15, contrast: 1.05, bloom: 0.35, thresh: 1.0, vignette: 0.15, grain: 0.012, aberr: 0.0005 },
  sky: { bars: 0, sat: 1.15, contrast: 1.05, bloom: 0.3, thresh: 1.0, vignette: 0.12, grain: 0.012, aberr: 0.0005 },
  beach: { bars: 0, sat: 1.16, contrast: 1.05, bloom: 0.3, thresh: 1.0, vignette: 0.14, grain: 0.012, aberr: 0.0005 },
  peak: { bars: 0, sat: 1.12, contrast: 1.05, bloom: 0.35, thresh: 0.95, vignette: 0.16, grain: 0.012, aberr: 0.0005, tint: [0.98, 1, 1.04] },
  deep: { bars: 0, sat: 1.2, contrast: 1.06, bloom: 0.6, thresh: 0.85, vignette: 0.32, grain: 0.014, aberr: 0.0006, tint: [0.95, 1, 1.06] },
  desert: { bars: 0, sat: 1.15, contrast: 1.06, bloom: 0.4, thresh: 0.95, vignette: 0.16, grain: 0.012, aberr: 0.0005, tint: [1.05, 1, 0.94] },
  storm: { bars: 0, sat: 1.12, contrast: 1.06, bloom: 0.4, thresh: 0.95, vignette: 0.2, grain: 0.012, aberr: 0.0005 },
};

// ======================================================================================================================
// STAGES: what happens at time t in each place
// ======================================================================================================================
// ---- the volcano (the cold open falls into it; stop one) --------------------------------------------------------------
const CH0 = V(0, 0.42, 0.25);
const TL = () => S('o3') + 0.05; // the chair lands on the island
const fallY = (t) => { const k = clamp(t / TL()); return 0.42 + 55 * (1 - (0.55 * k + 0.45 * k * k)); };
const heat = (t) => (t < S('v1') ? 0.3 : 0.3 + 0.4 * clamp((t - S('v1')) / (S('v13') - S('v1'))) ** 2 + (t > S('v10') ? 0.3 : 0));
function rocksFall(W, t, t0, list, floor = 0.42) {
  list.forEach(([x, z, d], i) => { const k = t - t0 - d, r = W.rocks[i]; if (k < 0) return; const y = 20 - 7.84 * k * k;
    if (y < floor) { W.burst(i % 4, [x, floor, z], k - Math.sqrt((20 - floor) / 7.84), 0.6); return; }
    r.visible = true; r.position.set(x, y, z); r.rotation.set(k * 4, k * 3, 0); });
}
const ROCKS_A = [[0.0, 0, 9], [-1.0, -0.6, 0.0], [1.1, -0.3, 0.2], [-0.4, -2.6, 0.35], [1.6, 1.8, 0.5], [-2.0, 0.9, 0.62]];
const ROCKS_B = [[0.9, 0.9, 0], [-0.8, 0.6, 0.45], [0.5, -0.7, 0.9], [-0.95, -0.3, 1.3], [0.2, 1.2, 1.7], [1.0, -0.2, 2.1]];
function stCrater(w, t) {
  const W = w.crater; W.reset(); W.tick(t, heat(t)); setInk(3.4);
  const pos = CH0.clone(); if (t < TL()) pos.y = fallY(t);
  place(w, 'crater', pos); C.rock(0.05 * Math.sin(t * 2.4));
  if (t < TL()) C.group.rotation.z = Math.sin(t * 1.7) * 0.06;
  landSquash(t, TL());
  const cr = (W.cracks.material.opacity = t > S('v10') ? 0.9 : 0); void cr;
  // Granny
  if (t > S('o3', 0.3) && t < S('o5')) holdList(t, (t - S('o3', 0.3)) / 0.7, t < S('o4', 0.6) ? 'smug' : 'happy');
  else if (t > S('v4') && t < S('v5')) { const k = smooth(S('v4'), S('v4') + 0.5, t), r = Math.sin(t * 3) * 0.02; G.pose({ lean: 0.15 * k, head: [0.05, 0, 0], hand: { [-1]: [lerp(-0.1, -0.2, k), lerp(0.22, 0.36, k) + r, lerp(0.33, 0.52, k)], [1]: [lerp(0.1, 0.2, k), lerp(0.22, 0.36, k) - r, lerp(0.33, 0.52, k)] } }); needles(k < 0.2); faceAt(t, 'happy'); }
  else if (t > S('v11') && t < S('v13')) umbrella(t, smooth(S('v11'), S('v11') + 0.4, t), t > wordT('v11', /bounce/) + 0.3 ? 'smug' : 'calm');
  else { knit(t); faceAt(t, t < TL() ? 'calm' : (t > S('v10') ? 'calm' : 'content')); }
  // the rocks, the bubble
  if (t > S('v10') && t < S('v12')) rocksFall(W, t, S('v10', 0.35), ROCKS_A.map(([x, z, d]) => [x, z, d]));
  if (t > S('v12')) rocksFall(W, t, S('v12') - 0.6, ROCKS_B.map(([x, z, d]) => [x, z + 0.25, d]));
  if (t > S('v11') && t < S('v12')) { // the rock that bounces off the umbrella
    const r = W.rocks[0], kk = t - wordT('v11', /bounce/) + 0.1, top = wpos(U.canopy).add(V(0, 0.15, 0));
    if (kk < 0) { r.visible = true; r.position.set(top.x, top.y + kk * kk * 30, top.z); r.rotation.set(t * 4, t * 3, 0); }
    else { r.visible = true; r.position.set(top.x + kk * 3.2, top.y + kk * 4 - 9.8 * kk * kk, top.z + kk * 1.2); r.rotation.set(t * 6, t * 5, 0); U.canopy.scale.y *= 1 - Math.exp(-kk * 10) * Math.sin(kk * 40) * 0.25; }
  }
  const bp = V(0.4, 0, 1.95), pop = S('v6', 0.72);
  if (t > S('v6') && t < S('v7') + 0.6) { W.big.visible = t < pop; W.big.position.copy(bp); const r = 0.7 * easeOut(clamp((t - S('v6')) / (pop - S('v6')))) * (1 + 0.04 * Math.sin(t * 20)); W.big.scale.set(r, r * 0.9, r); W.burst(2, [bp.x, 0.1, bp.z], t - pop, 1.3); }
  // Biscuit
  if (t < S('v2', 0.4)) catBack(t, t < TL() ? 'shock' : (t < S('o5') ? 'scared' : 'grumpy'), { look: t < TL() ? [0, -0.6] : [0.3, 0] });
  else if (t < S('v5')) { const j = clamp((t - S('v2', 0.4)) / 0.5); if (j < 1) { catTo(C.inner, CAT_BACK.clone().lerp(V(0.62, 0, 0.28), easeIn(j)).add(V(0, Math.sin(j * Math.PI) * 0.4, 0)), -0.4); CAT.pose({ t, sit: 1 - j, stretch: Math.sin(j * Math.PI) }); catFace(t, 'scared'); } else catBeside(w, 'crater', t, t > S('v3') ? 'scared' : 'grumpy', { tail: 0.3, look: [0.5, -0.3] }); }
  else if (t < pop + 0.2) catUnder(t, t > S('v6') ? 'shock' : 'scared', { look: [0.4, 0] });
  else if (t < S('v8')) { const p = chairPt(0.15, 0, 0.85); catAt(w, 'crater', t, p, 0.4, 'dizzy', { crouch: 1, tuck: 0.4, toast: 0.85, dizzy: true, tail: 0 }); }
  else if (t < S('v10')) catAt(w, 'crater', t, chairPt(0.15, 0, 0.85), 0.2, 'grumpy', { sit: 1, toast: 0.45, tail: 0.1 });
  else if (t < S('v12')) catUnder(t, 'scared', { look: [0, 0.4] });
  else { const a = (t - S('v12')) * 3.4, p = chairPt(0.95 * Math.cos(a), 0, 0.95 * Math.sin(a)); catAt(w, 'crater', t, p, Math.atan2(-Math.sin(a), Math.cos(a)), 'scared', { run: t * 24, tail: 0.9, toast: 0.2 }); }
  ghost(t);
  return W;
}
function stOutside(w, t, erupt) { sceneOnly(w, 'outside'); w.outside.tick(t, erupt); setInk(2.8, 60); return w.outside; }
function stSky(w, t, y, face = 'calm', catFaceName = 'shock') {
  w.sky.tick(t); setInk(3.4); place(w, 'sky', V(0, y, 0)); C.rock(0.08 * Math.sin(t * 2.4)); knit(t); faceAt(t, face);
  w.sky.gull.group.position.set(40, 40, 0); catBack(t, catFaceName, { crouch: 0.4, tail: 0.9, look: [0, -0.5] }); ghost(t);
  return w.sky;
}

// ---- Everest --------------------------------------------------------------------------------------------------------
const PK = V(1.25, 0, 0.55), PKRY = -0.35;
const RAY = new THREE.Raycaster(), DOWN = V(0, -1, 0);
function groundY(W, x, z) { RAY.set(V(x, 20, z), DOWN); const h = RAY.intersectObject(W.summit, false)[0]; if (h) return h.point.y; const r = Math.hypot(x, z); return -(r - 2.2) * 0.75; }
const pathPt = (W, s) => { const x = PK.x + SLOPE.dir.x * s, z = PK.z + SLOPE.dir.z * s; return V(x, groundY(W, x, z), z); };
const tSled = () => S('e12', 0.3);
const sledS = (t) => { const d = Math.max(0, t - tSled()); return 1.5 * d + 0.55 * d * d; };
const avStart = () => S('e10', 0.8);
function stPeak(w, t) {
  const W = w.peak; setInk(3.4);
  const wind = t > S('e4') && t < S('e5') ? 2.6 : 1, av = t - avStart(), s = sledS(t);
  W.tick(t, wind, av, s, (q) => pathPt(W, q));
  const tl = S('e1', 0.12);
  if (t < S('e12', 0.25)) { const y = t < tl ? 10 * (1 - ((t - S('e1') + 0.3) / (tl - S('e1') + 0.3)) ** 2) : 0; place(w, 'peak', V(PK.x, Math.max(y, 0), PK.z), PKRY); landSquash(t, tl); C.rock(0.04 * Math.sin(t * 2.2)); }
  else { // the sled run
    const p = pathPt(W, s), q = pathPt(W, s + 0.6), ang = Math.atan2(p.y - q.y, 0.6), ry = Math.atan2(SLOPE.dir.x, SLOPE.dir.z);
    place(w, 'peak', p, ry); C.group.rotation.set(ang, ry, 0, 'YXZ'); C.rock(-0.3 * smooth(S('e12', 0.1), S('e12', 0.3), t) + 0.03 * Math.sin(t * 9)); C.group.updateMatrixWorld(true);
  }
  SPL.userData.set(V(PK.x, 0, PK.z), t - tl, 0.5);
  PLANE.visible = t > S('e2') && t < S('e3'); if (PLANE.visible) { if (PLANE.parent !== W.scene) W.scene.add(PLANE); PLANE.scale.setScalar(1); const k = (t - S('e2')) / (S('e3') - S('e2')); PLANE.position.set(lerp(-70, 90, k), -5 + k * 2, 32); PLANE.rotation.set(0, 0, 0.04); }
  // Granny
  if (t > S('e5') && t < S('e6')) { // pouring herself a cup
    const k = smooth(S('e5'), S('e5', 0.25), t), tilt = 0.75 * smooth(S('e5', 0.3), S('e5', 0.45), t) * (1 - smooth(S('e5', 0.85), S('e5', 0.95), t));
    const hl = [-0.04, 0.28, 0.36], hr = [lerp(0.3, 0.2, k), lerp(0.2, 0.48, k), 0.36];
    G.pose({ lean: 0.08, head: [0.35, 0, 0], hand: { [-1]: hl, [1]: hr } }); needles(false); cupInHand(hl); potInHand(hr, true, tilt);
    G.root.updateMatrixWorld(true); STREAM.userData.set(wpos(POT.tip), wpos(TEA.cup).add(V(0, 0.07, 0)), tilt > 0.5); faceAt(t, 'content');
  } else if (t > S('e6') && t < S('e7')) { const k = smooth(S('e6', 0.1), S('e6', 0.3), t) * (1 - smooth(S('e6', 0.55), S('e6', 0.7), t)); sip(t, k); TEA.tick(t, 0.25); faceAt(t, t > S('e6', 0.62) ? 'angry' : (k > 0.6 ? 'sip' : 'huh')); }
  else if (t > S('e9') && t < S('e9', 0.5)) { // defrosting Biscuit with the teapot
    const k = smooth(S('e9'), S('e9', 0.12), t), hr = [lerp(0.2, 0.42, k), lerp(0.3, 0.46, k), lerp(0.3, 0.45, k)];
    G.pose({ lean: 0.3 * k, twist: 0.25 * k, head: [0.3, 0.45, 0], hand: { [-1]: [-0.1, 0.22, 0.33], [1]: hr } }); needles(false); potInHand(hr, false, 0.9 * k);
    G.root.updateMatrixWorld(true); faceAt(t, 'content');
  } else if (t > S('e2') && t < S('e3')) { knit(t, { head: [0.0, lerp(0.7, -0.7, (t - S('e2')) / (S('e3') - S('e2'))), 0] }); faceAt(t, 'look'); }
  else if (t > S('e3') && t < S('e4')) { const b = Math.sin((t - S('e3')) * 1.6) * 0.5 + 0.5; knit(t, { lean: -0.06 * b, head: [lerp(0.2, -0.1, b), 0, 0] }); faceAt(t, 'content'); }
  else if (t >= S('e12', 0.25)) { knit(t, { lean: -0.15 }); faceAt(t, 'happy'); }
  else { knit(t); faceAt(t, t > S('e10') ? 'huh' : 'calm'); }
  // Biscuit
  if (t < S('e1', 0.5)) catBack(t, 'shock');
  else if (t < S('e12', 0.25)) {
    const fr = t > S('e7') ? clamp((t - S('e7')) / (S('e7', 0.75) - S('e7'))) : 0, frozen = t > S('e7', 0.75) && t < S('e9', 0.45);
    const shiver = t > S('e4') && t < S('e7', 0.8) ? Math.sin(t * 60) * 0.012 : 0;
    let face = 'grumpy', o = { tail: 0.3 };
    if (t > S('e3') && t < S('e4')) { face = 'shock'; o.head = [0.1 + Math.sin(t * 14) * 0.08, 0, 0]; }
    if (t > S('e4') && t < S('e7')) face = 'scared';
    if (t > S('e7')) face = 'shock';
    if (t > S('e9', 0.45)) face = t > wordT('e9', /sneez/) - 0.15 && t < wordT('e9', /sneez/) + 0.5 ? 'shock' : 'grumpy';
    if (t > S('e10')) face = 'scared';
    const sn = t - wordT('e9', /sneez/); if (sn > -0.2 && sn < 0.4) o.head = [Math.max(-0.4, -0.5 * Math.sin(clamp((sn + 0.2) / 0.6) * Math.PI)), 0, 0];
    catBeside(w, 'peak', t, face, { ...o, frozen }, [0.62 + shiver, 0, 0.3], -0.6);
    if (fr > 0) frost(t > S('e9', 0.45) ? 0 : fr); if (frozen) { const melt = smooth(S('e9', 0.15), S('e9', 0.45), t); CAT.ice.scale.set(1 - melt * 0.9, 1 - melt * 0.95, 1 - melt * 0.9); }
    if (t > S('e9') && t < S('e9', 0.5)) STREAM.userData.set(wpos(POT.tip), wpos(CAT.root).add(V(0, 0.68 * (1 - smooth(S('e9', 0.15), S('e9', 0.45), t)), 0)), smooth(S('e9'), S('e9', 0.12), t) > 0.6);
  } else if (t < S('e14')) { // running from the avalanche, then swallowed
    const cs = s - 0.6 - 1.9 * smooth(S('e13'), S('e13', 0.5), t), p = pathPt(w.peak, Math.max(cs, -1));
    catAt(w, 'peak', t, p, Math.atan2(SLOPE.dir.x, SLOPE.dir.z), 'scared', { run: t * 26, tail: 0.9 });
    if (t > S('e13', 0.5)) CAT.root.visible = false; else CAT.root.visible = true;
  } else { CAT.root.visible = true; catBack(t, 'shock', { crouch: 0.4, tail: 0.9 }); }
  if (t < S('e14') && t > S('e13', 0.5)) { GHOST.visible = false; for (const lt of LOSS) { const t0 = lt - 0.55; if (t >= t0 && t < t0 + 1.6) GHOST.userData.float(t0, t, pathPt(w.peak, s - 3.6).add(V(0, 0.8, 0))); } }
  else ghost(t);
  return W;
}
function stSplash(w, t, tImpact) { // the ocean after the cliff: the chair drops in with a splash (the storm set, calm)
  const W = w.storm; setInk(3.4); W.tick(t, 0, 0, 0); TRI.visible = false; BOATS.forEach((b) => (b.visible = false));
  const y = t < tImpact ? 26 * ((tImpact - t) / 1.2) ** 2 : -0.12 + W.waveH(0, 0, t, 0);
  place(w, 'storm', V(0, y, 0)); C.rock(0.06 * Math.sin(t * 2)); C.group.rotation.x = t < tImpact ? -0.5 : 0.04 * Math.sin(t * 1.3);
  knit(t); faceAt(t, 'calm'); catBack(t, 'shock', { crouch: 0.4 }); SPL.userData.set(V(0, 0, 0), t - tImpact, 1);
  return W;
}

// ---- the Mariana Trench -------------------------------------------------------------------------------------------------
const DLAND = () => S('p1', 0.7);
const FISH_IN = () => S('p9'), FISH_OUT = () => S('p12', 0.3);
function fishAt(t) { // the anglerfish: comes out of the dark toward Granny, gets bonked, swims away
  if (t < FISH_IN()) return null;
  if (t < S('p10')) { const k = (t - FISH_IN()) / (S('p10') - FISH_IN()); return { p: V(Math.sin(t) * 0.3, 1.0, lerp(10, 3.4, easeOut(k))), ry: Math.PI, open: 0 }; }
  if (t < FISH_OUT()) { const k = clamp((t - S('p10')) / (S('p11') - S('p10'))); return { p: V(0, 0.95, lerp(3.4, 2.5, ease(k))), ry: Math.PI, open: smooth(0.2, 0.6, k) * (0.8 + 0.2 * Math.sin(t * 3)) }; }
  const k = (t - FISH_OUT()) / (E('p12') - FISH_OUT()), turn = smooth(0.05, 0.35, k);
  return { p: V(lerp(0, -5, easeIn(k)), 0.95 + 0.4 * k + (k < 0.08 ? 0.12 * Math.sin(k / 0.08 * Math.PI) : 0), lerp(2.5, 4.5, k)), ry: Math.PI + turn * 2.2, open: 1 - turn };
}
function subAt(t) { const k = clamp((t - S('p13')) / T.p13[1]); return V(lerp(-9, 7, k), lerp(2.6, 8.5, k), lerp(-1.2, 1.0, k)); }
function stDeep(w, t) {
  const W = w.deep; W.tick(t); setInk(3.4);
  const dim = smooth(S('p4'), S('p4', 0.6), t) * (1 - smooth(S('p13'), S('p13', 0.5), t));
  W.hemi.intensity = 1.0 - 0.6 * dim; W.key.intensity = 1.3 - 0.75 * dim;
  let pos = V(0, 0, 0);
  if (t < DLAND()) pos.y = 8 * (1 - easeOut(clamp((t - S('p1') + 1.0) / (DLAND() - S('p1') + 1.0))));
  const tow = smooth(S('p13', 0.3), S('p13', 0.7), t);
  if (tow > 0) { const sp = subAt(t).add(V(-2.2, -3.2, 0)); pos = pos.lerp(sp, tow); }
  place(w, 'deep', pos); C.rock(0.04 * Math.sin(t * 2.0)); if (tow > 0) C.group.rotation.z = Math.sin(t * 2) * 0.1 * tow;
  BOWL.visible = true; CAT.bowl.visible = true;
  PUFF.userData.set(V(0, 0, 0), t - DLAND(), 0.6);
  // the fish
  const f = fishAt(t); W.fish.visible = !!f && t < E('p12') + 0.2;
  if (f) { W.fish.position.copy(f.p); W.fish.rotation.set(0, f.ry, 0); W.jaw.rotation.x = 0.45 * f.open; W.lureLight.intensity = t < E('p12') ? 3.2 : 0; } else W.lureLight.intensity = 0;
  W.sub.visible = t > S('p13') - 0.2; if (W.sub.visible) { W.sub.position.copy(subAt(t)); W.sub.rotation.set(0, 0, 0.35); W.subLight.intensity = 30; }
  // Granny
  if (t > S('p12') && t < S('p12', 0.45)) { // the bonk
    const tS = S('p12', 0.05), tH = S('p12', 0.22), tB = S('p12', 0.4), sw = smooth(tS, tH, t), back = smooth(tH + 0.05, tB, t);
    const hand = [0.22, lerp(0.85, 0.5, sw) + back * 0.15, lerp(-0.05, 0.42, sw) - back * 0.3];
    G.pose({ lean: lerp(0.1, 0.4, sw) * (1 - back * 0.7), twist: -0.1 * sw, head: [0.1, 0, 0], hand: { [-1]: [-0.2, 0.25, 0.25], [1]: hand } }); needles(false);
    const fh = W.fish.position.clone().add(V(0, 0.45, 0.1)); G.root.updateMatrixWorld(true);
    const hW = G.root.localToWorld(V(...hand)), to = fh.sub(hW), reach = to.length(), out = sw * (1 - back);
    caneTo(hand, V(0.05, 1, -0.3).normalize().lerp(to.normalize(), out).normalize(), lerp(0.97, Math.min(reach, 2.2), out)); faceAt(t, t < tH ? 'angry' : 'smug');
  } else { knit(t); faceAt(t, t > S('p8') && t < S('p9') ? 'smug' : (t > S('p9') && t < S('p12') ? 'look' : 'calm')); }
  if (t > S('p13', 0.2)) threadTo(W.scene, W.sub.localToWorld(V(-1.95, -0.2, 0)));
  // Biscuit
  const press = smooth(S('p5'), S('p6'), t);
  if (t < S('p7')) catBeside(w, 'deep', t, t > S('p5') ? 'scared' : 'grumpy', { crouch: press * 0.8, tail: 0.3 * (1 - press) });
  else if (t < S('p9')) { const fl = 0.7 * smooth(S('p7'), S('p7') + 0.15, t) * (1 - smooth(S('p8', 0.6), S('p9'), t)); catBeside(w, 'deep', t, fl > 0.35 ? 'dizzy' : 'grumpy', { flat: fl, sit: 1 - fl / 0.7, dizzy: fl > 0.35 }); }
  else if (t < S('p11', 0.6)) catBeside(w, 'deep', t, t > S('p10', 0.5) ? 'want' : 'look', { crouch: t > S('p11') ? 0.7 : 0, sit: t > S('p11') ? 0 : 1, wag: t > S('p11') ? 9 : 1.6, tail: 0.6, look: [-0.4, 0.4] }, [0.62, 0, 0.28], -0.9);
  else if (t < S('p12', 0.45)) { // the pounce at the light, and back down
    const j = clamp((t - S('p11', 0.6)) / (S('p12', 0.45) - S('p11', 0.6))), a = chairPt(0.62, 0, 0.28), b = V(0.25, 1.1, 1.35), u = j < 0.55 ? easeOut(j / 0.55) : 1 - easeIn((j - 0.55) / 0.45);
    const p = a.clone().lerp(b, u); catAt(w, 'deep', t, p, Math.PI * 0.05, j < 0.55 ? 'want' : 'shock', { stretch: Math.sin(clamp(j / 0.55) * Math.PI), look: [0, 0.5] });
  } else catBeside(w, 'deep', t, t > S('p13') ? 'shock' : 'huh', { tail: 0.5 });
  if (CAT.root.parent === W.scene && tow > 0) { CAT.root.position.copy(chairPt(0.62, 0, 0.28)); } // carried along (holding the chair)
  if (tow > 0.01) { catBack(t, 'shock', { crouch: 0.4 }); CAT.bowl.visible = true; }
  ghost(t);
  return W;
}
function stElephant(w, t) { sceneOnly(w, 'deep'); w.deep.tick(t); setInk(3.4); w.deep.hemi.intensity = 1.5; w.deep.key.intensity = 2.0; ELE.el.rotation.z = Math.sin(t * 2.2) * 0.05; ELE.thumb.scale.set(1.08, 0.92 + 0.03 * Math.sin(t * 4.4), 1.08); return w.deep; }

// ---- Death Valley -----------------------------------------------------------------------------------------------------
const DRUN = () => S('d10');
function stDesert(w, t) {
  const W = w.desert; setInk(3.4);
  const storm = t > S('d12') ? t - S('d12', 0.1) : -1, mir = smooth(S('d9'), S('d9', 0.5), t) * (1 - smooth(S('d11', 0.5), S('d12'), t));
  W.tick(t, storm, mir); if (t > DRUN()) W.mirage.position.z = -18 - Math.min(t - DRUN(), 6) * 2.2;
  let pos = V(0, 0, 0), ry = 0;
  const lift = t > S('d13') ? t - S('d13') : -1;
  if (lift > 0) pos = V(lift * 2.5, 0.5 * lift * lift * 3 + lift * 1.5, lift * 1.5);
  place(w, 'desert', pos, ry); C.rock(0.04 * Math.sin(t * 2.0));
  if (lift > 0) { C.group.rotation.set(0.3 * Math.sin(lift * 3), lift * 1.4, 0.25 * Math.sin(lift * 2.3), 'YXZ'); C.group.updateMatrixWorld(true); }
  THERMO.setLevel(t < S('d2') ? 0.25 : lerp(0.25, 0.97, smooth(S('d2'), S('d2', 0.85), t)));
  // the egg
  const tT = S('d7', 0.42), tL = S('d7', 0.6), egg = W.egg, shell = W.shell;
  egg.visible = t > tL; if (egg.visible) { const s = Math.min(1, (t - tL) * 6) * (1 + 0.04 * Math.sin(t * 30)); egg.scale.set(s, 1, s); }
  // Granny
  HAT.visible = t > S('d4');
  if (t > S('d4') && t < S('d4', 0.45)) { const k = smooth(S('d4'), S('d4', 0.4), t); HAT.position.y = 0.24 + 0.3 * (1 - k);
    G.pose({ lean: 0.02, head: [0.05, 0, 0], hand: { [-1]: [-0.28, lerp(0.5, 1.12, Math.min(1, k * 3)) - 0.25 * k, 0.12], [1]: [0.28, lerp(0.5, 1.12, Math.min(1, k * 3)) - 0.25 * k, 0.12] } }); needles(false); faceAt(t, 'content'); }
  else if (t > S('d7') && t < tL) { // the egg: tap on the armrest, toss onto the rock
    HAT.position.y = 0.24; const k = clamp((t - S('d7')) / (tT - S('d7'))), tap = Math.max(0, Math.sin(k * Math.PI * 3)) * (k < 0.7 ? 1 : 0);
    const hr = t < tT ? [0.3, 0.42 - tap * 0.14, 0.2] : [lerp(0.3, 0.42, smooth(tT, tT + 0.2, t)), lerp(0.42, 0.55, smooth(tT, tT + 0.2, t)), 0.32];
    G.pose({ lean: 0.08, head: [0.25, 0.35, 0], hand: { [-1]: [-0.1, 0.22, 0.33], [1]: hr } }); needles(false); faceAt(t, 'content');
    shell.visible = true; G.root.updateMatrixWorld(true);
    if (t < tT) shell.position.copy(G.root.localToWorld(V(hr[0], hr[1] + 0.06, hr[2])));
    else { const a = G.root.localToWorld(V(0.42, 0.6, 0.32)), b = egg.position.clone().add(V(0, 0.03, 0)), u = (t - tT) / (tL - tT); shell.position.copy(a.lerp(b, u)); shell.position.y += Math.sin(u * Math.PI) * 0.35; shell.rotation.set(u * 9, 0, u * 5); }
  } else { HAT.position.y = 0.24; if (lift > 0) knit(t); else knit(t, { head: t > S('d8', 0.4) && t < S('d9') ? [0.1, -0.9, 0] : undefined }); faceAt(t, t > S('d8', 0.4) && t < S('d9') ? 'huh' : (t > S('d12') && lift < 0 ? 'huh' : (t < S('d2') ? 'content' : 'calm'))); }
  if (!(t > S('d7') && t < tL)) shell.visible = false;
  // Biscuit
  const OFF = [-0.68, 0, 0.32];
  if (t < S('d5')) catBeside(w, 'desert', t, t > S('d3') ? 'shock' : 'grumpy', t > S('d3') && t < S('d4') ? { run: t * 16, sit: 0, tail: 0.8 } : { tail: 0.2 }, OFF, 0.45);
  else if (t < S('d6')) { const k = smooth(S('d5'), S('d5', 0.4), t); catBeside(w, 'desert', t, k > 0.6 ? 'sleep' : 'calm', { sit: 1 - k, crouch: k, tuck: 0.5 * k, tail: 0.1 }, OFF, 0.45); }
  else if (t < S('d9')) catBeside(w, 'desert', t, t < S('d7') ? 'shock' : 'grumpy', { sit: t < S('d6', 0.3) ? 0 : 1, crouch: t < S('d6', 0.3) ? 1 : 0, toast: 1 - 0.55 * smooth(S('d7'), S('d8'), t), tail: 0.1 }, OFF, 0.45);
  else if (t < DRUN()) catBeside(w, 'desert', t, 'want', { tail: 0.8, toast: 0.45, look: [0, 0.3] }, OFF, Math.PI);
  else if (t < S('d12')) { // runs toward the lake that never gets closer, then drops
    const run = Math.min(t - DRUN(), S('d11', 0.3) - DRUN()), p = chairPt(-0.68, 0, 0.32 - run * 3.0), drop = t > S('d11', 0.3);
    catAt(w, 'desert', t, p, Math.PI, drop ? 'dizzy' : 'want', drop ? { crouch: 1, tuck: 0.3, dizzy: true, toast: 0.45 } : { run: t * 20, tail: 0.9, toast: 0.45, look: [0, 0.3] });
  } else catBack(t, t > S('d13') ? 'shock' : 'scared', { crouch: 0.4, toast: 0.3 });
  ghost(t);
  return W;
}

// ---- the Bermuda Triangle ---------------------------------------------------------------------------------------------
const tLand = () => S('t1', 0.2);
const stormK = (t) => smooth(S('t5'), S('t5', 0.8), t) * (1 - smooth(S('t12'), S('t12', 0.5), t));
const whK = (t) => smooth(S('t8'), S('t8', 0.8), t) * (1 - smooth(S('t11', 0.5), S('t12', 0.4), t));
const tBolt = () => S('t6', 0.3);
function stStorm(w, t) {
  const W = w.storm, st = stormK(t), wh = whK(t); setInk(3.4);
  const fl = Math.max(0, 1 - Math.abs(t - tBolt()) * 5) + 0.5 * Math.max(0, 1 - Math.abs(t - tBolt() - 0.35) * 8) + (st > 0.6 ? 0.6 * Math.max(0, 1 - ((t * 0.37) % 1) * 12) * st : 0);
  W.tick(t, st, wh, fl, V());
  TRI.visible = t < S('t3') || t > S('t13'); BOATS.forEach((b, i) => { b.visible = t > S('t13'); b.position.addScaledVector(V(Math.sin(b.rotation.y), 0, Math.cos(b.rotation.y)), 0); const d = (t - S('t13')) * b.userData.v; b.userData.p0 = b.userData.p0 || b.position.clone(); b.position.copy(b.userData.p0).add(V(Math.sin(b.rotation.y) * d, W.waveH(b.userData.p0.x, b.userData.p0.z, t, 0), Math.cos(b.rotation.y) * d)); b.rotation.z = Math.sin(t * 1.3 + i) * 0.04; });
  W.bolt.visible = t > tBolt() - 0.03 && t < tBolt() + 0.18; const bt = V(1.3, 0, 0.9); W.bolt.position.copy(bt).sub(W.bolt.userData.end); W.flashL.position.set(bt.x, 3, bt.z);
  // the chair: drops in, floats, circles the whirlpool
  const R = 3.2 * wh, ang = (t - S('t8')) * 1.4 * wh, cx = Math.cos(ang) * R, cz = Math.sin(ang) * R;
  let y = -0.12 + W.waveH(cx, cz, t, st) * (1 - wh * Math.exp(-R * R / 60)) - wh * 1.4 * Math.exp(-R * R / 30);
  if (t < tLand()) y = 30 * ((tLand() - t) / 1.4) ** 2;
  place(w, 'storm', V(cx, y, cz), wh > 0.01 ? -ang + 0.0 : 0);
  C.rock(0.08 * Math.sin(t * 2.1) * (1 + st)); C.group.rotation.x = 0.05 * Math.sin(t * 1.3) * (1 + 2 * st); C.group.rotation.z = 0.05 * Math.sin(t * 1.1 + 1) * (1 + 2 * st); C.group.updateMatrixWorld(true);
  SPL.userData.set(V(0, 0, 0), t - tLand(), 1.1);
  PLANE.visible = t > S('t2', 0.4) && t < S('t3'); // a plane flies over the Triangle and vanishes
  if (PLANE.visible) { if (PLANE.parent !== W.scene) W.scene.add(PLANE); const k = (t - S('t2', 0.4)) / (S('t3') - S('t2', 0.4)), tv = wordT('t2', /vanish/); PLANE.position.set(lerp(-60, 40, k), 22, lerp(30, -10, k)); PLANE.rotation.set(0, Math.atan2(40, -100) + Math.PI / 2, 0.1); PLANE.scale.setScalar(3 * (1 - smooth(tv, tv + 0.35, t)));
    if (t > tv) { SPL.userData.set(PLANE.position.clone().setY(22), (t - tv) * 0.8, 3); } }
  // Granny
  if (t > S('t4') && t < S('t5')) { const k = smooth(S('t4'), S('t4', 0.15), t); G.pose({ lean: 0.1, head: [0.4, 0, 0], hand: { [-1]: [-0.12, 0.22, 0.33], [1]: [0.04, lerp(0.22, 0.34, k), 0.38] } }); needles(false);
    COMP.group.visible = true; if (COMP.group.parent !== G.root) G.root.add(COMP.group); COMP.group.position.set(0.0, lerp(0.22, 0.36, k), 0.43); COMP.group.rotation.set(0.5, 0, 0);
    const sp = smooth(S('t4', 0.25), S('t4', 0.45), t); COMP.needle.rotation.y = Math.sin(t * 2) * 0.1 * (1 - sp) + sp * (t - S('t4', 0.25)) * 14; faceAt(t, sp > 0.3 ? 'huh' : 'look'); }
  else { knit(t, { lean: 0.06 }); faceAt(t, t > S('t3') && t < S('t4') ? 'smug' : (t > S('t9') && t < S('t10') ? 'happy' : 'calm')); }
  // Biscuit
  const fz = t > S('t4', 0.6) && t < tBolt() ? 0.22 : (t > tBolt() && t < S('t8') ? smooth(tBolt(), tBolt() + 0.2, t) : 0);
  const tFall = S('t10', 0.45);
  if (t > S('t10') && t > tFall && t < S('t11')) { // falls into the whirlpool
    const u = (t - tFall) / 0.6; if (u < 1) { const a = C.inner.localToWorld(CAT_BACK.clone()), p = a.clone().add(V(0.6 * u, -1.6 * u * u + 0.4 * u, 0.3 * u)); catAt(w, 'storm', t, p, 0, 'dizzy', { tuck: 1, dizzy: true }); CAT.root.rotation.z = u * 3; }
    else { const a = C.inner.localToWorld(CAT_BACK.clone()); catAt(w, 'storm', t, a.add(V(0.6, -1.2, 0.3)), 0, 'dizzy', {}); CAT.root.visible = false; }
    SPL.userData.set(C.inner.localToWorld(CAT_BACK.clone()).add(V(0.6, 0, 0.3)).setY(0), t - tFall - 0.55, 0.5);
  } else { CAT.root.visible = true; catBack(t, t > S('t10') && t < S('t11') ? 'dizzy' : (fz > 0.5 ? 'shock' : (t > S('t11') && t < S('t12') ? 'scared' : (st > 0.3 ? 'scared' : 'grumpy'))), { fluff: fz, dizzy: t > S('t10') && t < S('t11'), crouch: 0.3 + 0.2 * st }); }
  ghost(t);
  return W;
}

// ---- the beach: the true story ----------------------------------------------------------------------------------------
const FALL = [V(-2.6, 4.6, -2.4), V(-2.5, 0, -1.9)];
function stBeach(w, t) {
  const W = w.beach; W.tick(t, -1); setInk(3.4); place(w, 'beach', V(0, 0, 0)); C.rock(0.05 * Math.sin(t * 2.0));
  CITY.visible = t > S('r4') - 0.1 && t < S('r5') + 0.1; FLAGS.forEach((f, i) => { f.visible = t > S('r6') && t < S('r8'); f.position.copy(chairPt(1.05 + i * 0.3, 0, 0.35 - i * 0.05)); f.rotation.y = -0.5 + Math.sin(t * 2 + i) * 0.05; });
  CUKE.visible = t > S('r8') && t < S('r10'); CUKE.position.copy(chairPt(0.78, 0.05, 0.95)); CUKE.rotation.set(0, 0.3, Math.PI / 2);
  // Granny
  if (t > S('r9') && t < S('r10')) { const wag = Math.sin(t * 9) * 0.05; G.pose({ lean: 0.06, head: [0.05, 0.0, 0], hand: { [-1]: [-0.1, 0.22, 0.33], [1]: [0.2 + wag, 0.8, 0.42] } }); needles(false); faceAt(t, 'look'); }
  else if (t > S('r10') && t < S('r10', 0.45)) { const up = easeOut(clamp((t - S('r10')) / 0.6)); scarfLen = lerp(0.5, 0.8, up);
    G.pose({ lean: 0, head: [lerp(0.15, -0.05, up), lerp(0, 0.25, up), 0], hand: { [-1]: [-0.14, 0.22, 0.3], [1]: [lerp(0.1, 0.36, up), lerp(0.24, 1.0, up), lerp(0.33, 0.2, up)] } });
    needles(false); K.scarf.visible = true; K.setLength(scarfLen); K.scarf.position.copy(G.arms[1].hand.position).add(V(0, 0.02, 0)); K.scarf.rotation.set(0.08 * Math.sin(t * 2.3), 0, 0.1 * Math.sin(t * 3.1)); faceAt(t, 'grin'); }
  else if (t > S('r11') && t < S('r11', 0.5)) { // puts the shopping bag down behind him
    const k = smooth(S('r11'), S('r11', 0.4), t); G.pose({ lean: 0.2 * Math.sin(k * Math.PI), twist: 0.3 * Math.sin(k * Math.PI), head: [0.3, 0.5, 0], hand: { [-1]: [-0.1, 0.22, 0.33], [1]: [lerp(0.3, 0.5, k), lerp(0.3, 0.05, k), lerp(0.2, 0.0, k)] } }); needles(false); faceAt(t, 'calm');
  } else if (t > S('r13') && t < S('r14')) holdList(t, (t - S('r13')) / 0.6, 'smug');
  else if (t > S('r14', 0.3)) { const k = smooth(S('r14', 0.35), S('r14', 0.5), t) * (1 - smooth(S('r14', 0.75), S('r14', 0.9), t)); sip(t, k); TEA.tick(t, 0.8); faceAt(t, k > 0.6 ? 'sip' : 'smug'); }
  else { knit(t); faceAt(t, t > S('r12') && t < S('r13') ? 'huh' : 'calm'); }
  BAG.visible = t > S('r11') && t < S('r12', 0.6); if (BAG.visible) { if (BAG.parent !== W.scene) W.scene.add(BAG); const k = smooth(S('r11'), S('r11', 0.4), t), a = wpos(G.arms[1].hand).add(V(0, -0.3, 0)), b = chairPt(0.66, 0, -0.12); BAG.position.copy(a.lerp(b, k)); BAG.rotation.set(0, 0.4, 0); }
  // Biscuit
  const sw = t > S('r10', 0.45);
  CAT.sweater.visible = sw;
  if (t > S('r2') && t < S('r4')) { // up the palm, then the slow-motion fall: he turns in the air and lands on his feet
    if (t < S('r3')) catAt(w, 'beach', t, FALL[0], 0.3, 'smug', { sit: 1, tail: 0.5 });
    else { const k = clamp((t - S('r3')) / (S('r3', 0.8) - S('r3'))), p = FALL[0].clone().lerp(FALL[1], easeIn(k)), tw = smooth(0.1, 0.7, k);
      catAt(w, 'beach', t, p, 0.3, k < 0.95 ? 'shock' : 'smug', { tuck: k < 0.95 ? 0.8 * (1 - tw) : 0, stretch: k > 0.7 && k < 0.98 ? 0.6 : 0, tail: 0.9 });
      CAT.root.rotation.z = Math.PI * (1 - tw); CAT.head.rotation.z += -0.8 * Math.sin(tw * Math.PI); landSquash(t, S('r3', 0.8), CAT.root); }
  } else if (t > S('r5') && t < S('r6')) { const d = (t - S('r5')) * 0.55; catAt(w, 'beach', t, chairPt(0.62 - d * 0.3, 0, 0.3 - d), Math.PI - 0.3, 'calm', { run: t * 8, tail: 0.8 }); }
  else if (t > S('r12') && t < S('r14', 0.12)) { // the jump
    const k = clamp((t - S('r12')) / (E('r12') - S('r12'))), u = easeIn(clamp((t - S('r13', 0.6)) / (S('r14', 0.12) - S('r13', 0.6))));
    const top = chairPt(0.65, 26 * easeOut(k), 0.3), p = t < S('r13', 0.6) ? top : top.lerp(C.inner.localToWorld(CAT_BACK.clone()), u);
    catAt(w, 'beach', t, p, 0, 'shock', { stretch: 1, fluff: t < S('r12', 0.25) ? 0.6 : 0, tail: 1 });
  } else if (t >= S('r14', 0.12)) { catBack(t, t > S('r14', 0.4) ? 'grumpy' : 'shock', { tail: 0.3 }); CAT.sweater.visible = true; landSquash(t, S('r14', 0.12), CAT.root); }
  else {
    let face = 'calm', o = { tail: 0.4 }, off = [0.65, 0, 0.3];
    if (t < S('r2')) face = 'grumpy';
    if (t > S('r6')) face = 'look';
    if (t > S('r7')) face = t < S('r8') ? 'shock' : 'calm';
    if (t > S('r8') && t < S('r10')) { face = 'scared'; o = { crouch: 0.6, fluff: 0.15, look: [0.2, -0.3] }; off = [0.62, 0, 0.3 - 0.15 * smooth(S('r8'), S('r8', 0.3), t)]; }
    if (t > S('r10', 0.45)) face = 'happy';
    catBeside(w, 'beach', t, face, o, off, -0.25);
  }
  // the ten cats in the city cut-away: each falls, turns and lands on its feet; the last one lands with a bump
  CATS.forEach((c, i) => { const td = S('r4', 0.08) + i * 0.32, k = clamp((t - td) / 0.55), last = i === 9;
    c.root.position.set(-3.15 + i * 0.7, 3.4 * (1 - k * k), 1.2); c.root.rotation.set(0, 0, k < 1 ? Math.PI * (1 - smooth(0.1, 0.8, k)) : (last ? 0 : 0));
    c.pose({ t: t + i, sit: k >= 1 && !last ? 1 : 0, crouch: k >= 1 && last ? 1 : 0, tuck: k < 1 ? 0.6 : (last ? 0.4 : 0), dizzy: last && k >= 1, tail: 0.6 });
    c.setFace(k < 1 ? 'shock' : (last ? 'dizzy' : 'happy')); });
  ghost(t);
  return W;
}

// ======================================================================================================================
// SHOTS: each starts at a moment in a line and runs to the next shot
// ======================================================================================================================
const SH = [];
const g = (set, o = {}) => ({ ...GRADE[set], ...o });
function sh(id, f, set, stage, cam, grade = {}) { SH.push({ name: `${id}${f ? '@' + f : ''}`, set, t0: () => (SH.length === 0 ? 0 : S(id, f)), stage, cam, grade }); }
const Gh = () => headW().add(V(0, -0.05, 0));
const Ch = () => catHeadW();
const chairY = (dy = 0.85) => () => wpos(C.group).add(V(0, dy, 0));
const between2 = (a, b, f = 0.5) => () => val(a, 0).clone().lerp(val(b, 0), f);

// ---- cold open: falling into the volcano ----------------------------------------------------------------------------
sh('o1', 0, 'crater', stCrater, (t, k) => ({ tg: Ch, tg2: chairY(1.0), yaw: [0.55, 0.25], pitch: [0.05, 0.25], d: [0.75, 3.6], fov: 38, fx: 0.5, shake: 0.25 }));
sh('o2', 0, 'crater', stCrater, (t, k) => ({ tg: chairY(0.9), yaw: [-0.4, -0.1], pitch: [-0.9, -0.7], d: [5, 3.2], fov: 40, fx: 0.6, shake: 0.3 }));
sh('o2', 0.6, 'crater', stCrater, (t, k) => ({ tg: Ch, yaw: [-0.2, -0.3], pitch: 0.05, d: [1.4, 0.9], ease: 'punch', fx: 0.4, shake: 0.3 }));
sh('o3', 0, 'crater', stCrater, (t, k) => ({ tg: chairY(0.85), yaw: [0.3, 0.15], pitch: [0.2, 0.12], d: [4.2, 3.2], shake: () => Math.max(0, 1.6 - (t - TL()) * 3) }));
sh('o3', 0.45, 'crater', stCrater, (t, k) => ({ tg: () => wpos(LIST.group).add(V(0, -0.25, 0)), tg2: Gh, yaw: [0.25, 0.1], pitch: 0.05, d: [1.2, 1.7] }));
sh('o4', 0, 'crater', stCrater, (t, k) => ({ tg: () => wpos(LIST.paper).add(V(0, 0.35, 0)), tg2: () => wpos(LIST.paper).add(V(0, -0.35, 0)), yaw: 0.1, pitch: 0.0, d: 0.75, fov: 36 }));
sh('o4', 0.62, 'crater', stCrater, (t, k) => ({ tg: Ch, yaw: [-0.5, -0.35], pitch: 0.08, d: [1.3, 0.8], ease: 'punch' }));
sh('o5', 0, 'crater', stCrater, (t, k) => ({ tg: Ch, tg2: chairY(0.6), yaw: [-0.3, 0.9], pitch: [0.08, 0.55], d: [0.9, 9], fov: 38 }));
sh('o6', 0, 'crater', stCrater, (t, k) => ({ tg: chairY(0.95), yaw: [0.5, 0.2], pitch: [0.12, 0.08], d: [3.2, 2.4] }));
// ---- stop one: the volcano -----------------------------------------------------------------------------------------
sh('v1', 0, 'outside', (w, t) => stOutside(w, t, -1), (t, k) => ({ tg: V(0, 40, 0), yaw: [0.3, 0.1], pitch: [0.12, 0.2], d: [420, 260], fov: 40, hand: 0.5 }));
sh('v2', 0, 'crater', stCrater, (t, k) => ({ tg: V(0, 0.9, 0.2), yaw: [0.9, 0.2], pitch: [0.5, 0.25], d: [9, 4.5] }));
sh('v3', 0, 'crater', stCrater, (t, k) => ({ pos: V(-3.5, 0.35, 4.6), pos2: V(-1.6, 0.6, 3.2), tg: V(0.6, 0.15, 1.2), tg2: V(0, 0.8, 0.25), fov: 40 }));
sh('v4', 0, 'crater', stCrater, (t, k) => ({ tg: Gh, yaw: [-0.35, -0.15], pitch: 0.05, d: [2.4, 1.6] }));
sh('v5', 0, 'crater', stCrater, (t, k) => ({ tg: () => chairPt(0, 0.3, 0.2), tg2: Ch, yaw: [0.25, 0.1], pitch: [0.12, 0.04], d: [2.2, 0.9] }));
sh('v6', 0, 'crater', stCrater, (t, k) => ({ tg: V(0.25, 0.45, 1.4), yaw: [0.9, 0.7], pitch: [0.08, 0.05], d: [3.4, 3.0], shake: () => (t > S('v6', 0.72) ? 1.3 * Math.exp(-(t - S('v6', 0.72)) * 3) : 0.15) }));
sh('v7', 0, 'crater', stCrater, (t, k) => ({ tg: () => Ch().add(V(0, 0.15, 0)), yaw: [0.3, 0.5], pitch: [0.3, 0.45], d: [1.6, 1.1], ease: 'punch' }));
sh('v8', 0, 'crater', stCrater, (t, k) => ({ tg: Ch, yaw: [-0.2, 0.1], pitch: 0.06, d: [1.2, 0.85] }));
sh('v9', 0, 'crater', stCrater, (t, k) => ({ tg: () => wpos(G.arms[1].hand), tg2: Gh, yaw: [0.4, 0.25], pitch: 0.06, d: [1.0, 1.8] }));
sh('v10', 0, 'crater', stCrater, (t, k) => ({ pos: V(1.4, 1.1, 3.6), tg: chairY(0.8), tg2: V(0.3, 7, -1.5), fov: 44, shake: 0.8 }));
sh('v11', 0, 'crater', stCrater, (t, k) => ({ tg: chairY(1.25), yaw: [0.1, -0.1], pitch: 0.12, d: [3.6, 3.0], shake: () => (Math.abs(t - wordT('v11', /bounce/)) < 0.3 ? 1 : 0.2) }));
sh('v12', 0, 'crater', stCrater, (t, k) => ({ tg: () => Ch().add(V(0, -0.1, 0)), yaw: () => Math.PI / 2 - (t - S('v12')) * 3.4 + 0.6, pitch: 0.3, d: [1.9, 2.3], shake: 0.6, hand: 2 }));
sh('v13', 0, 'outside', (w, t) => stOutside(w, t, t - S('v13', 0.15)), (t, k) => ({ tg: V(0, 55, 0), yaw: 0.05, pitch: [0.08, 0.15], d: [330, 280], ease: 'out', shake: () => (t > S('v13', 0.15) ? 2.4 * Math.exp(-(t - S('v13', 0.15)) * 1.2) + 0.4 : 0.3) }), (t) => ({ flash: t > S('v13', 0.15) ? Math.max(0, 1 - (t - S('v13', 0.15)) * 5) * 0.9 : 0, bloom: 0.5 }));
sh('v13', 0.5, 'sky', (w, t) => stSky(w, t, lerp(-40, 0, easeOut(clamp((t - S('v13', 0.5)) / (E('v13') - S('v13', 0.5) + 0.8))))), (t, k) => ({ tg: chairY(0.95), yaw: [0.7, 0.35], pitch: [-0.25, 0.05], d: [3.4, 3.0], fx: 0.6, shake: 0.4 }));
// ---- stop two: Everest ---------------------------------------------------------------------------------------------
sh('e1', 0, 'peak', stPeak, (t, k) => ({ tg: () => V(PK.x, 0.9, PK.z), yaw: [0.2 + PKRY, 1.3 + PKRY], pitch: [0.08, 0.42], d: [2.6, 46], fov: 38, shake: () => (t > S('e1', 0.12) ? 1.4 * Math.exp(-(t - S('e1', 0.12)) * 4) : 0) }));
sh('e2', 0, 'peak', stPeak, (t, k) => ({ pos: () => chairPt(-0.55, 1.75, -1.35), tg: () => V(lerp(-20, 30, k), -4, 32) }));
sh('e3', 0, 'peak', stPeak, (t, k) => ({ tg: Ch, tg2: Gh, yaw: [-0.6, -0.3], pitch: 0.06, d: [1.0, 1.9], ry: PKRY }));
sh('e4', 0, 'peak', stPeak, (t, k) => ({ tg: chairY(0.75), yaw: [1.0, 0.3], pitch: [0.18, 0.1], d: [4.2, 3.2], ry: PKRY, hand: 2 }));
sh('e5', 0, 'peak', stPeak, (t, k) => ({ tg: () => wpos(TEA.cup), tg2: Gh, yaw: [0.5, 0.3], pitch: [0.25, 0.05], d: [0.8, 1.6], ry: PKRY }));
sh('e6', 0, 'peak', stPeak, (t, k) => ({ tg: Gh, yaw: [0.3, 0.2], pitch: 0.05, d: [2.0, 1.6], ry: PKRY }));
sh('e6', 0.62, 'peak', stPeak, (t, k) => ({ tg: Gh, yaw: 0.05, pitch: 0.03, d: [1.8, 0.95], ease: 'punch', ry: PKRY }));
sh('e7', 0, 'peak', stPeak, (t, k) => ({ tg: Ch, yaw: [-0.9, -0.6], pitch: [0.1, 0.06], d: [1.8, 1.0], ry: PKRY }));
sh('e8', 0, 'peak', stPeak, (t, k) => ({ tg: () => Ch().add(V(0, -0.1, 0)), yaw: [-0.2, 0.3], pitch: [0.2, 0.3], d: [1.7, 1.3], ease: 'punch', ry: PKRY }));
sh('e9', 0, 'peak', stPeak, (t, k) => ({ tg: () => chairPt(0.35, 0.6, 0.3), yaw: [-0.5, -0.2], pitch: 0.12, d: [2.6, 2.1], ry: PKRY }));
sh('e9', 0.62, 'peak', stPeak, (t, k) => ({ tg: Ch, yaw: [-0.3, -0.2], pitch: 0.05, d: [1.0, 0.8], ease: 'punch', ry: PKRY }));
sh('e10', 0, 'peak', stPeak, (t, k) => ({ tg: V(0.9, 0.4, 1.0), yaw: [0.6, 0.4], pitch: [0.75, 0.55], d: [9, 6] }));
sh('e11', 0, 'peak', stPeak, (t, k) => ({ pos: () => pathPt(w17().peak, 5).add(V(3.2, 2.2, -1.8)), tg: chairY(0.9), tg2: () => V(PK.x - 1.5, 2.5, PK.z - 2.5), fov: 42, shake: 0.9 }));
sh('e12', 0, 'peak', stPeak, (t, k) => ({ tg: chairY(0.8), yaw: [1.1, 0.8], pitch: [0.25, 0.3], d: [3.2, 3.8], ry: Math.atan2(SLOPE.dir.x, SLOPE.dir.z), fx: () => 0.5 * smooth(S('e12', 0.3), S('e12', 0.6), t), shake: 0.5, floor: (x, z) => groundY(w17().peak, x, z) }));
sh('e13', 0, 'peak', stPeak, (t, k) => ({ tg: () => pathPt(w17().peak, sledS(t) - 0.6 - 1.9 * smooth(S('e13'), S('e13', 0.5), t)).add(V(0, 0.35, 0)), yaw: Math.atan2(SLOPE.dir.x, SLOPE.dir.z) + 1.4, pitch: [0.12, 0.2], d: [6.5, 7.5], fx: 0.4, shake: 0.6, floor: (x, z) => groundY(w17().peak, x, z) }));
sh('e14', 0, 'peak', stPeak, (t, k) => ({ tg: chairY(0.8), yaw: [0.5, 0.9], pitch: [0.75, 0.95], d: [6, 10], ry: Math.atan2(SLOPE.dir.x, SLOPE.dir.z), fx: 0.5, shake: 0.5, floor: (x, z) => groundY(w17().peak, x, z) }));
const tOcean = () => wordT('e14', /ocean/) + 0.1;
sh('e14', 0.62, 'storm', (w, t) => stSplash(w, t, tOcean()), (t, k) => ({ pos: V(3.2, 0.6, 5.2), tg: () => V(0, Math.max(0.8, wpos(C.group).y + 0.8), 0), fov: 42, shake: () => (t > tOcean() ? 1.2 * Math.exp(-(t - tOcean()) * 3) : 0.1) }));
// ---- stop three: the Mariana Trench -----------------------------------------------------------------------------------
sh('p1', 0, 'deep', stDeep, (t, k) => ({ tg: chairY(0.6), yaw: [0.0, 1.5], pitch: [1.38, 0.55], d: [14, 4.2], fov: 40 }));
sh('p2', 0, 'deep', stDeep, (t, k) => ({ tg: chairY(0.6), yaw: [1.5, 1.9], pitch: [0.6, 1.35], d: [3.5, 30], fov: 40 }));
sh('p3', 0, 'deep', stDeep, (t, k) => ({ tg: Ch, tg2: Gh, yaw: [-0.5, -0.2], pitch: 0.06, d: [1.0, 1.9] }));
sh('p4', 0, 'deep', stDeep, (t, k) => ({ pos: () => chairPt(0.6, 0.9, 2.4), tg: Gh, tg2: () => headW().add(V(0, 7, -2)), fov: 42 }));
sh('p5', 0, 'deep', stDeep, (t, k) => ({ tg: Ch, yaw: [-0.4, -0.3], pitch: [0.9, 0.7], d: [2.2, 1.4] }));
sh('p6', 0, 'deep', stElephant, (t, k) => ({ tg: V(30, 1.9, 0), yaw: [0.5, 0.25], pitch: [-0.05, 0.05], d: [7.5, 5.8] }));
sh('p7', 0, 'deep', stDeep, (t, k) => ({ tg: () => chairPt(0.62, 0.1, 0.28), yaw: [-0.6, -0.5], pitch: [0.12, 0.16], d: [1.4, 0.95], ease: 'punch' }));
sh('p8', 0, 'deep', stDeep, (t, k) => ({ tg: Gh, yaw: [0.35, 0.15], pitch: 0.05, d: [2.2, 1.5] }));
sh('p9', 0, 'deep', stDeep, (t, k) => ({ pos: () => chairPt(-0.8, 2.2, -1.9), pos2: () => chairPt(-0.7, 2.0, -1.4), tg: () => (w17().deep.lure.getWorldPosition(V())), fov: 40 }));
sh('p10', 0, 'deep', stDeep, (t, k) => ({ tg: () => w17().deep.lure.getWorldPosition(V()), tg2: () => w17().deep.fish.position.clone().add(V(0, 0.2, 0)), yaw: [Math.PI * 0.92, Math.PI * 0.85], pitch: [0.0, 0.08], d: [0.6, 3.2] }));
sh('p11', 0, 'deep', stDeep, (t, k) => ({ tg: () => chairPt(0.5, 0.5, 0.9), yaw: [1.35, 1.2], pitch: 0.12, d: [3.0, 2.7] }));
sh('p12', 0, 'deep', stDeep, (t, k) => ({ tg: () => chairPt(0.0, 1.0, 1.1), yaw: [-1.3, -1.1], pitch: 0.1, d: [3.6, 3.2], shake: () => (Math.abs(t - S('p12', 0.22)) < 0.2 ? 1 : 0.1) }));
sh('p13', 0, 'deep', stDeep, (t, k) => ({ tg: () => wpos(C.group).add(V(0, 1.6, 0)), yaw: [0.15, 0.35], pitch: [0.1, -0.1], d: [6, 7.5], fov: 42 }));
// ---- stop four: Death Valley -----------------------------------------------------------------------------------------
sh('d1', 0, 'desert', stDesert, (t, k) => ({ tg: Gh, tg2: chairY(0.8), yaw: [0.15, 0.75], pitch: [0.03, 0.32], d: [0.95, 26], fov: 38 }));
sh('d2', 0, 'desert', stDesert, (t, k) => ({ tg: () => THERMO.group.position.clone().add(V(0, 0.2, 0)), tg2: () => THERMO.group.position.clone().add(V(0, 1.55, 0)), yaw: 0.35, pitch: 0.05, d: 1.5 }));
sh('d3', 0, 'desert', stDesert, (t, k) => ({ tg: () => Ch().add(V(0, -0.18, 0)), yaw: [-0.2, 0.1], pitch: [0.02, 0.06], d: [1.4, 1.0] }));
sh('d4', 0, 'desert', stDesert, (t, k) => ({ tg: Gh, yaw: [0.25, 0.1], pitch: 0.08, d: [2.1, 1.7] }));
sh('d5', 0, 'desert', stDesert, (t, k) => ({ tg: () => chairPt(-0.68, 0.15, 0.32), yaw: [0.2, 0.5], pitch: [0.25, 0.15], d: [1.6, 1.05] }));
sh('d6', 0, 'desert', stDesert, (t, k) => ({ tg: () => chairPt(-0.68, 0.2, 0.42), yaw: [0.1, -0.15], pitch: [0.3, 0.35], d: [1.5, 1.05], ease: 'punch' }));
sh('d7', 0, 'desert', stDesert, (t, k) => ({ tg: () => chairPt(0.45, 0.55, 0.45), yaw: [0.9, 0.7], pitch: [0.2, 0.3], d: [2.4, 2.0] }));
sh('d7', 0.62, 'desert', stDesert, (t, k) => ({ tg: () => w17().desert.egg.position.clone(), yaw: [0.6, 0.9], pitch: [0.7, 0.85], d: [0.9, 0.6] }));
sh('d8', 0, 'desert', stDesert, (t, k) => ({ tg: () => w17().desert.sign.position.clone().add(V(0, 1.15, 0)), yaw: [0.7, 0.5], pitch: 0.05, d: [3.0, 1.8] }));
sh('d8', 0.55, 'desert', stDesert, (t, k) => ({ tg: Gh, yaw: [-0.9, -0.7], pitch: 0.05, d: [1.8, 1.5] }));
sh('d9', 0, 'desert', stDesert, (t, k) => ({ pos: () => chairPt(-0.95, 0.8, 1.5), pos2: () => chairPt(-0.85, 0.7, 1.15), tg: () => V(-0.7, 0.3, -20), fov: 40 }));
sh('d10', 0, 'desert', stDesert, (t, k) => ({ tg: () => Ch().add(V(0, -0.15, 0)), yaw: [Math.PI * 0.62, Math.PI * 0.55], pitch: 0.1, d: [2.0, 2.4], hand: 2 }));
sh('d10', 0.42, 'desert', stDesert, (t, k) => ({ tg: () => Ch().add(V(0, -0.1, -1.0)), yaw: [1.75, 1.6], pitch: [0.08, 0.12], d: [4.2, 3.8], fov: 40 }));
sh('d11', 0, 'desert', stDesert, (t, k) => ({ tg: () => Ch().add(V(0, -0.1, 0)), yaw: [2.6, 2.8], pitch: [0.4, 0.55], d: [1.8, 1.2], ease: 'punch' }));
sh('d12', 0, 'desert', stDesert, (t, k) => ({ pos: V(1.6, 0.6, 3.2), tg: chairY(1.0), tg2: V(0, 8, -40), fov: 44, shake: () => 0.2 + 0.4 * smooth(S('d12', 0.5), E('d12'), t) }));
sh('d13', 0, 'desert', stDesert, (t, k) => ({ tg: chairY(0.8), yaw: [0.4, 1.1], pitch: [0.1, -0.2], d: [3.5, 6], shake: 0.8, fx: 0.5 }), { tint: [1.08, 0.98, 0.88] });
sh('d13', 0.5, 'sky', (w, t) => stSky(w, t, Math.sin(t * 1.5) * 0.1, 'calm', 'shock'), (t, k) => ({ tg: chairY(0.9), yaw: [1.3, 1.0], pitch: 0.05, d: [3.2, 2.8], fx: 0.8, fxDir: 1, shake: 0.3 }));
// ---- stop five: the Bermuda Triangle ---------------------------------------------------------------------------------
sh('t1', 0, 'storm', stStorm, (t, k) => ({ tg: V(0, 0.8, 0), yaw: [0.4, 0.0], pitch: [0.25, 1.25], d: [4, 150], fov: 40, shake: () => (t > tLand() ? 1.2 * Math.exp(-(t - tLand()) * 3) : 0) }));
sh('t2', 0, 'storm', stStorm, (t, k) => ({ tg: V(-4, 0, 2), yaw: [0.0, 0.1], pitch: 1.3, d: [150, 138], fov: 40 }));
sh('t3', 0, 'storm', stStorm, (t, k) => ({ tg: chairY(0.8), yaw: [0.5, 0.2], pitch: [0.02, 0.06], d: [3.2, 2.4] }));
sh('t4', 0, 'storm', stStorm, (t, k) => ({ tg: () => wpos(COMP.group), tg2: Gh, yaw: [0.15, 0.25], pitch: [0.7, 0.1], d: [0.55, 1.6] }));
sh('t4', 0.62, 'storm', stStorm, (t, k) => ({ tg: Ch, yaw: [0.6, 0.5], pitch: 0.05, d: [1.2, 0.9], ease: 'punch' }));
sh('t5', 0, 'storm', stStorm, (t, k) => ({ tg: chairY(0.9), yaw: [0.4, -0.5], pitch: [0.15, 0.08], d: [6, 4.5], hand: 2 }));
sh('t6', 0, 'storm', stStorm, (t, k) => ({ tg: () => chairPt(0.6, 0.9, 0.5), yaw: [0.9, 0.7], pitch: 0.12, d: [4.2, 3.6], shake: () => (t > tBolt() ? 1.6 * Math.exp(-(t - tBolt()) * 3) : 0.3) }), (t) => ({ flash: Math.max(0, 1 - Math.abs(t - tBolt()) * 6) * 0.7 }));
sh('t7', 0, 'storm', stStorm, (t, k) => ({ tg: Ch, yaw: [-0.5, -0.3], pitch: 0.06, d: [1.6, 1.0], ease: 'punch', hand: 1.5 }));
sh('t8', 0, 'storm', stStorm, (t, k) => ({ tg: V(0, 0, 0), yaw: [0, 1.6], pitch: [1.4, 1.1], d: [26, 12], fov: 40 }));
sh('t9', 0, 'storm', stStorm, (t, k) => ({ tg: chairY(0.8), yaw: () => -((t - S('t8')) * 1.4 * whK(t)) + Math.PI * 0.5 + 0.4, pitch: [0.3, 0.4], d: [4, 4.6], hand: 1.5 }));
sh('t10', 0, 'storm', stStorm, (t, k) => ({ tg: () => C.inner.localToWorld(CAT_BACK.clone()).add(V(0.3, 0, 0.1)), yaw: [0.5, 0.8], pitch: [0.2, 0.35], d: [2.2, 2.8], hand: 1.5 }));
sh('t11', 0, 'storm', stStorm, (t, k) => ({ tg: Ch, yaw: [0.2, 0.1], pitch: 0.04, d: [1.4, 0.75], hand: 0.6 }), { vignette: 0.45 });
sh('t12', 0, 'storm', stStorm, (t, k) => ({ tg: chairY(0.8), yaw: [0.3, 0.7], pitch: [0.08, 0.3], d: [3, 12] }));
sh('t13', 0, 'storm', stStorm, (t, k) => ({ tg: V(-4, 0, 2), yaw: [0.5, 0.05], pitch: [0.45, 1.25], d: [30, 145], fov: 40 }));
// ---- the true story: the beach --------------------------------------------------------------------------------------
sh('r1', 0, 'beach', stBeach, (t, k) => ({ tg: chairY(0.7), yaw: [0.7, 0.3], pitch: [0.25, 0.12], d: [8, 3.6] }));
sh('r2', 0, 'beach', stBeach, (t, k) => ({ pos: V(-0.8, 0.6, 2.6), tg: V(-2.6, 1.0, -2.4), tg2: () => FALL[0].clone().add(V(0, 0.3, 0)), fov: 40 }));
sh('r3', 0, 'beach', stBeach, (t, k) => ({ tg: Ch, yaw: [0.5, 0.3], pitch: [0.05, 0.12], d: [2.4, 2.0] }), (t) => ({ sat: 1.05 }));
sh('r4', 0, 'beach', stBeach, (t, k) => ({ tg: () => V(80 + lerp(-3.4, 3.4, k), 0.7, 1.2), yaw: 0.15, pitch: 0.1, d: 4.2, ease: 'lin' }));
sh('r5', 0, 'beach', stBeach, (t, k) => ({ tg: () => Ch().add(V(0, -0.2, 0)), yaw: [0.4, 0.2], pitch: 0.06, d: [2.2, 3.2] }));
sh('r6', 0, 'beach', stBeach, (t, k) => ({ tg: () => chairPt(1.35, 0.55, 0.3), tg2: Ch, yaw: [0.2, -0.1], pitch: 0.06, d: [1.3, 1.5] }));
sh('r7', 0, 'beach', stBeach, (t, k) => ({ tg: Ch, yaw: [-0.1, -0.2], pitch: 0.05, d: [1.4, 0.85], ease: 'punch' }));
sh('r8', 0, 'beach', stBeach, (t, k) => ({ tg: () => chairPt(0.7, 0.2, 0.7), yaw: [1.2, 1.4], pitch: [0.15, 0.1], d: [1.8, 1.4] }));
sh('r9', 0, 'beach', stBeach, (t, k) => ({ tg: Gh, yaw: [0.15, 0.05], pitch: 0.04, d: [2.2, 1.4] }));
sh('r10', 0, 'beach', stBeach, (t, k) => ({ tg: () => wpos(G.arms[1].hand).add(V(0, -0.2, 0)), yaw: [0.1, 0.25], pitch: 0.06, d: [2.4, 2.0] }));
sh('r10', 0.45, 'beach', stBeach, (t, k) => ({ tg: () => Ch().add(V(0, -0.15, 0)), tg2: Ch, yaw: [-0.3, -0.1], pitch: [0.1, 0.03], d: [1.4, 1.0] }));
sh('r11', 0, 'beach', stBeach, (t, k) => ({ tg: () => chairPt(0.66, 0.25, 0.1), yaw: [0.35, 0.25], pitch: [0.06, 0.1], d: [1.8, 1.2] }));
sh('r12', 0, 'beach', stBeach, (t, k) => ({ pos: V(3.2, 0.8, 5.0), tg: Ch, fov: [40, 16], ease: 'out', shake: () => (t < S('r12', 0.15) ? 0.8 : 0.1) }));
sh('r13', 0, 'beach', stBeach, (t, k) => ({ tg: () => wpos(LIST.paper).add(V(0, 0.3, 0)), tg2: () => wpos(LIST.paper).add(V(0, -0.42, 0)), yaw: 0.12, pitch: 0.0, d: [0.95, 0.65], fov: 36 }));
sh('r14', 0, 'beach', stBeach, (t, k) => ({ tg: chairY(1.0), yaw: [0.35, 0.6], pitch: [0.1, 0.35], d: [2.6, 8.5] }));

// ---- the thumbnail (Ep6 style: a real frame from the film): ?thumb=a|b|c, rendered with `render.mjs stills 0`.
// Everest: Biscuit frozen in his ice cube, big at the lower left; Granny sipping her tea behind him; clear sky top left.
const THUMB = new URLSearchParams(location.search).get('thumb');
// ?thumb=v (the viewer's pick, in the reference channel's style): Granny big in the middle, smug, tea in hand, looking at
// us, while the volcano goes off all around her (rocks raining, lava bursting) and Biscuit panics, singed, his ghost
// floating up. Words (render/ep17_thumb.py): 8 LIVES GONE. / SHE'S FINE.
function stThumbV(w) {
  const q = new URLSearchParams(location.search), t = S('v12') + 1.0;
  const W = stCrater(w, t);
  const hl = [-0.08, 0.36, 0.34]; G.pose({ lean: 0.03, head: [0.02, 0, -0.06], hand: { [-1]: hl, [1]: [0.06, 0.42, 0.37] } }); needles(false); cupInHand(hl); TEA.tick(0, 0.25);
  U.group.visible = false; G.setFace(q.get('gf') || 'smug', [0, 0]);
  // Biscuit leaping in a panic beside her, singed
  const cp = chairPt(+(q.get('kx') ?? 0.66), +(q.get('ky') ?? 0.5), +(q.get('kz') ?? 0.5));
  catAt(w, 'crater', t, cp, C.group.rotation.y - 0.35, q.get('cf') || 'shock', { run: 1.4, stretch: 0.8, tail: 1, toast: 0.6, look: [-0.3, 0.2] });
  GHOST.visible = false;
  // rocks raining down all around her (in the frame), lava bursting out of the lake
  if (!W.trails) W.trails = W.rocks.map(() => { // a fire trail behind each falling rock (thumbnail only)
    const g = new THREE.Group(), mk = (r, h, c, o) => { const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, 18, 1, true), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false })); m.position.y = h / 2; g.add(m); };
    mk(0.2, 1.5, 0xff5a10, 0.55); mk(0.12, 1.0, 0xffd040, 0.8); W.scene.add(g); return g; });
  [[-1.05, 1.75, -0.6], [1.25, 2.1, -1.4], [-1.7, 1.0, -2.2], [1.7, 1.1, -0.3], [-0.55, 2.45, -1.8], [0.55, 1.55, -2.6]].forEach(([x, y, z], i) => {
    const r = W.rocks[i]; if (!r) return; r.visible = true; r.position.copy(chairPt(x, y, z)); r.rotation.set(i * 1.3, i * 0.7, 0); r.scale.setScalar(0.55);
    const tr = W.trails[i]; tr.position.copy(r.position); tr.rotation.set(0, 0, x > 0 ? -0.45 : 0.45); tr.scale.setScalar(0.85); });
  W.burst(0, [-1.6, 0.42, -1.2], 0.3, 1.2); W.burst(1, [1.9, 0.42, -0.9], 0.4, 1.1); W.burst(2, [-0.3, 0.1, -2.6], 0.35, 1.4); W.burst(3, [1.2, 0.1, -3.2], 0.3, 1.2);
  return W;
}
// ?thumb=s: the channel banner and profile picture. Granny floating in her chair in the blue sky, smug, tea in hand,
// looking at us; Biscuit on the chair back, worried (render/channel_art.py puts the words on).
function stThumbS(w) {
  const q = new URLSearchParams(location.search), t = 1.0;
  const W = stSky(w, t, 0, 'smug', q.get('cf') || 'scared');
  const hl = [-0.08, 0.36, 0.34]; G.pose({ lean: 0.03, head: [0.02, +(q.get('gy') ?? 0), -0.06], hand: { [-1]: hl, [1]: [0.06, 0.42, 0.37] } }); needles(false); cupInHand(hl); TEA.tick(0, 0.25);
  G.setFace(q.get('gf') || 'smug', [0, 0]); C.rock(0);
  catBack(t, q.get('cf') || 'scared', { crouch: 0.3, tail: 0.9, head: [0.05, -0.35, 0], look: [-0.3, 0] }); GHOST.visible = false;
  if (q.get('cb')) { CAT.root.position.set(+q.get('cb'), +(q.get('cby') ?? 0.58), 0.22); CAT.root.rotation.set(0, -0.3, 0); } // on the armrest (banner)
  W.gull.group.visible = false;
  return W;
}
function stThumb(w, v) {
  if (v[0] === 'v') return stThumbV(w);
  if (v[0] === 's') return stThumbS(w);
  const W = stPeak(w, S('e8', 0.2)); GHOST.visible = false; PLANE.visible = false;
  const hl = [-0.06, 0.36, 0.34]; G.pose({ lean: 0.04, head: [0.05, -0.25, 0.08], hand: { [-1]: hl, [1]: [0.05, 0.42, 0.37] } }); needles(false); cupInHand(hl); TEA.tick(0, 0.25);
  faceAt(0.5, v === 'b' ? 'happy' : 'content');
  catBeside(w, 'peak', 0, new URLSearchParams(location.search).get('cf') || 'shock', { frozen: true, tail: 0.3, look: [0.4, 0.1], head: [0.05, 0.25, 0.12] }, [-0.66, 0, 0.42], 0.45); frost(1);
  return W;
}
function thumbCam() {
  const q = new URLSearchParams(location.search), n = (k, d) => +(q.get(k) ?? d);
  return { pos: () => chairPt(n('cx', -0.55), n('cy', 0.5), n('cz', 2.1)), tg: () => chairPt(n('tx', -0.05), n('ty', 0.78), n('tz', 0.2)), fov: n('fov', 42), hand: 0 };
}
function w17() { return WORLD; }
const SHOTS_ALL = SH.map((s, i) => {
  const t0 = i === 0 ? 0 : s.t0(), nx = SH[i + 1], t1 = nx ? nx.t0() : DURATION;
  return { name: s.name, set: s.set, t0, t1, run: (w, t, k, cam) => {
    CUR = { t0, t1 }; scarfLen = 0.2 + 0.6 * clamp(t / S('r10'));
    s.stage(w, t); cm(cam, t, k, s.cam(t, k));
    const gr = typeof s.grade === 'function' ? s.grade(t, k) : s.grade;
    return g(s.set, gr);
  } };
});
const TSET = THUMB ? ({ v: 'crater', s: 'sky' }[THUMB[0]] || 'peak') : null;
export const SHOTS = THUMB ? [{ name: 'thumb', set: TSET, t0: 0, t1: DURATION, run: (w, t, k, cam) => {
  CUR = { t0: 0, t1: DURATION }; scarfLen = 0.5; stThumb(w, THUMB); cm(cam, 0, 0, thumbCam(THUMB));
  return g(TSET, { vignette: 0.28, sat: 1.2, grain: 0 });
} }] : SHOTS_ALL;

// ---- overlay: Biscuit's hearts (only when they matter) and 1-3 word captions -----------------------------------------
function heartWindow(t) {
  const win = [[0, E('o2') + 0.4], [S('o5'), E('o5') + 0.2], [S('t11') - 0.2, E('t11') + 0.8], [S('r6'), E('r7') + 0.3], [S('r14'), DURATION + 1]];
  for (const lt of LOSS) win.push([lt - 1.6, lt + 2.4]);
  let a = 0; for (const [x, y] of win) a = Math.max(a, smooth(x - 0.01, x + 0.25, t) * (1 - smooth(y - 0.25, y, t)));
  return a;
}
const HOT = new Set(['NINE', 'LIVES.', 'ONE', 'LEFT.', 'GONE.', 'VOLCANO.', 'LAVA', 'EVEREST.', 'OXYGEN', 'FREEZES', 'SOLID.', 'AVALANCHE.', 'TRENCH.', 'ELEPHANT', 'THUMB.', 'FLAT.', 'ANGLERFISH.', 'BONK', 'DEATH', 'VALLEY,', 'TOASTED.', 'EGG', 'MIRAGE.', 'DUST', 'STORM', 'BERMUDA', 'TRIANGLE.', 'LIGHTNING', 'WHIRLPOOL.', 'DIZZY,', 'SEVEN', 'CUCUMBER', 'CUCUMBERS.', 'MOON.', 'MOON', 'COMMENTS.', 'TWO.', 'THREE.', 'FOUR.', 'FIVE.', 'SIX.', 'SEVEN.', 'EIGHT.', 'REFLEX.', 'SWEATER.', 'FISHBOWLS.']);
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
  const WEAK = new Set(['a', 'an', 'the', 'to', 'of', 'into', 'in', 'on', 'at', 'is', 'it', 'her', 'his', 'she', 'he', 'so', 'but', 'then', 'and', 'over', 'for', 'with', 'by', 'than', 'that', 'all', 'one', 'very', 'right', 'up', 'its']);
  for (let i = 0; i < out.length - 1; i++) {
    const c = out[i], nx = out[i + 1], last = c.words[c.words.length - 1];
    if (c.words.length > 1 && WEAK.has(last.toLowerCase()) && nx.line === c.line && (last.length + 1 + nx.words.join(' ').length) <= 18) { c.words.pop(); nx.words.unshift(last); nx.t0 = c.wt.pop(); }
  }
  out.forEach((c, i) => { const nx = out[i + 1]; c.end = nx ? Math.min(nx.t0, c.t1 + 0.35) : c.t1 + 0.5; });
  return out;
})();
export function overlay(t) {
  const L = [];
  if (THUMB && THUMB[0] !== 'a') return L;
  if (THUMB) { // 8 lives gone, 1 left (the words go on in render/ep17_thumb.py)
    const q = new URLSearchParams(location.search), hx = +(q.get('hx') ?? 0.05), hy = +(q.get('hy') ?? 0.085);
    for (let i = 0; i < 9; i++) L.push({ heart: true, x: hx + i * 0.046, y: hy, size: 96, scale: i === 0 ? 1.25 : 1, rot: 0, alpha: 1, color: i === 0 ? '#ff3b4a' : 'rgba(120,120,135,0.8)', stroke: '#1b1022' });
    return L;
  }
  const a = heartWindow(t);
  if (a > 0.01) {
    let slots = 9, lost = lostAt(t);
    const ex = wordT('o2', /exactly/); if (t < S('o3')) lost = Math.floor(8 * clamp((t - ex) / 1.4));
    const sevenK = smooth(S('r6', 0.4), S('r6', 0.7), t) * (1 - smooth(E('r7'), E('r7') + 0.3, t));
    const allGone = t > S('r7', 0.45) && t < E('r7') + 0.3;
    for (let i = 0; i < slots; i++) {
      const lostIdx = 8 - i; // the rightmost heart goes first
      let isLost = lostIdx < lost, sc = 1, rot = 0;
      if (t >= S('o3')) { const lt = LOSS[lostIdx]; if (lt !== undefined) { const d = t - lt; if (d > -0.02 && d < 0.5) { sc = 1 + 0.7 * Math.sin(clamp(d / 0.5) * Math.PI); rot = Math.sin(d * 40) * 0.15 * (1 - d / 0.5); } } }
      if (i === 0 && allGone) { isLost = true; const d = t - S('r7', 0.45); if (d < 0.5) sc = 1 + 0.7 * Math.sin(clamp(d / 0.5) * Math.PI); }
      if (i >= 7) sc *= 1 - sevenK;
      if (i === 0 && t > S('t11') - 0.2 && t < E('t11') + 0.8) sc *= 1.25 + 0.12 * Math.sin(t * 8);
      if (sc < 0.02) continue;
      L.push({ heart: true, x: 0.036 + i * 0.033, y: 0.075, size: 56, scale: sc, rot, alpha: a, color: isLost ? 'rgba(120,120,135,0.55)' : '#ff3b4a', stroke: '#1b1022' });
    }
  }
  const c = CHUNKS.find((x) => t >= x.t0 - 0.03 && t < x.end);
  if (c) {
    const pop = 1 + 0.2 * (1 - easeOut((t - c.t0 + 0.03) / 0.12));
    const text = c.words.join(' ').toUpperCase(), fit = Math.min(1, 15 / text.length);
    const hot = c.words.some((w) => HOT.has(w.toUpperCase()));
    L.push({ block: true, text, size: 84 * fit, scale: pop, x: 0.5, y: 0.88, align: 'center', color: hot ? '#ffe600' : '#ffffff', track: 2, edge: 0.18, shadow: 0.7 });
  }
  return L;
}
