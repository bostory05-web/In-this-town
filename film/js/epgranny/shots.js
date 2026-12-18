// Short: "What If a Grandma Fell Into a Volcano?" (vertical 1080x1920, ~40 s), in the reference video's style:
// a cel-shaded 3D cartoon with ink outlines, fast camera (whip pans, snap zooms, shake, speed lines),
// a countdown HUD at the top and 1-2 word captions. Every beat is timed to the narrator's lines (timing.js).
import * as THREE from 'three';
import { T, WT, DURATION as DUR } from './timing.js';
import { clamp, lerp, smooth, ease, easeOut, easeIn, noise1, keys } from '../util.js';
import { setInk } from './toon3d.js';
import { makeGranny } from './granny.js';
import { makeChair, makeKnitting, makeYarn, makeUmbrella, makeCane, makeTea } from './props.js';
import { buildCrater, buildOutside, buildSky, buildBeach, speedLines } from './sets.js';

export const DURATION = DUR;
export const NEAR = { crater: 0.04, outside: 0.5, sky: 0.04, beach: 0.04 };
const S = (id, f = 0) => T[id][0] + f * T[id][1]; // a moment inside line `id` (f = share of the line)
const E = (id) => T[id][0] + T[id][1];
const word = (id, i, end = false) => { const w = WT[id][Math.min(i, WT[id].length - 1)]; return end ? w[2] : w[1]; };
const V = (...a) => new THREE.Vector3(...a);

let G, C, K, Y, U, CANE, TEA, FX, THREAD;
const CH0 = V(0, 0.42, 0.25); // the chair's spot on the island
export async function buildWorld() {
  G = makeGranny(); C = makeChair(); K = makeKnitting(); Y = makeYarn(); U = makeUmbrella(); CANE = makeCane(); TEA = makeTea(); FX = speedLines();
  C.seat.add(G.root); G.root.add(K.needles[0], K.needles[1], K.scarf);
  THREAD = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshToonMaterial({ color: 0xe8263a }));
  return { crater: buildCrater(), outside: buildOutside(), sky: buildSky(), beach: buildBeach() };
}

// ---- helpers ---------------------------------------------------------------------------------------------
function aim(cam, p, q, fov = 40, roll = 0) {
  cam.position.copy(p); cam.up.set(0, 1, 0); cam.lookAt(q); if (roll) cam.rotateZ(roll);
  if (cam.fov !== fov) { cam.fov = fov; cam.updateProjectionMatrix(); }
}
function shake(cam, t, amt, f = 22) {
  if (amt <= 0) return;
  cam.rotateX(noise1(t * f) * 0.02 * amt); cam.rotateY(noise1(t * f + 40) * 0.02 * amt); cam.rotateZ(noise1(t * f + 90) * 0.012 * amt);
}
const handheld = (cam, t, a = 1) => { cam.rotateX(noise1(t * 0.7) * 0.006 * a); cam.rotateY(noise1(t * 0.6 + 9) * 0.008 * a); };
const wpos = (o) => o.getWorldPosition(new THREE.Vector3());
const headW = () => wpos(G.head);
function place(w, set, pos, ry = 0) { // put the chair (and Granny in it) in this set
  const sc = w[set].scene; if (C.group.parent !== sc) sc.add(C.group);
  C.group.position.copy(pos); C.group.rotation.set(0, ry, 0); C.group.scale.set(1, 1, 1); C.rock(0);
  if (THREAD.parent) THREAD.parent.remove(THREAD);
  if (Y.parent !== G.root) G.root.add(Y); Y.position.set(0.12, 0.2, 0.3); Y.visible = true; // the yarn sits in her lap
  U.group.visible = false; TEA.group.visible = true; if (TEA.group.parent !== C.inner) C.inner.add(TEA.group);
  TEA.group.position.set(0.29, 0.42 + 0.31, 0.12); TEA.group.rotation.set(0, 0, 0); if (TEA.cup.parent !== TEA.group) TEA.group.add(TEA.cup); TEA.cup.position.set(0, 0.008, 0); TEA.cup.rotation.set(0, 0, 0);
  if (CANE.parent !== C.inner) C.inner.add(CANE); CANE.position.set(-0.38, 1.0, 0.2); CANE.rotation.set(0.12, 0, 0.12); CANE.scale.set(1, 1, 1);
  FX.place(sc, { position: V(), quaternion: new THREE.Quaternion(), near: 0.1, fov: 40, aspect: 1 }, 0, 0);
}
function faceAt(t, name, look) { // open-eyed faces blink every few seconds
  const blink = ['calm', 'look', 'smug', 'huh'].includes(name) && ((t * 0.37) % 1) < 0.045;
  G.setFace(blink ? 'content' : name, look);
}
let scarfLen = 0.15;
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
function sip(t, k, head) { // k: 0 cup on the saucer at her chest, 1 at her lips
  if (TEA.group.parent !== G.root) G.root.add(TEA.group);
  if (TEA.cup.parent !== G.root) G.root.add(TEA.cup);
  const hl = [-0.06, 0.4, 0.3], cup = [lerp(0.0, 0.0, k), lerp(0.42, 0.66, k), lerp(0.32, 0.31, k)];
  G.pose({ lean: 0.02, head: head ?? [lerp(0.12, -0.12, k), 0, 0], hand: { [-1]: hl, [1]: [cup[0] + 0.1, cup[1] + 0.05, cup[2] + 0.01] }, elbow: { [1]: [0.9, -0.5, -0.4] } });
  TEA.group.position.set(hl[0] + 0.04, hl[1] + 0.045, hl[2] + 0.02);
  TEA.cup.position.set(...cup); TEA.cup.rotation.set(-0.9 * k, 0, 0);
  needles(false);
}
function heatAt(t) { return clamp((t - S('o3')) / (S('c3') - S('o3'))) ** 2 * 0.6 + smooth(S('c1') - 0.2, S('c1') + 0.3, t) * 0.4; }
function threadTo(scene, p) { // the red yarn thread from her needles to the yarn ball
  if (THREAD.parent !== scene) scene.add(THREAD);
  const a = wpos(G.arms[1].hand), mid = a.clone().lerp(p, 0.5); mid.y = Math.min(a.y, p.y) - 0.12;
  THREAD.geometry.dispose(); THREAD.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([a, mid, p]), 24, 0.007, 5);
}
const GRADE = {
  crater: { bars: 0, sat: 1.18, contrast: 1.07, bloom: 0.5, thresh: 0.95, vignette: 0.22, grain: 0.012, aberr: 0.0008, tint: [1.03, 1, 0.97] },
  outside: { bars: 0, sat: 1.15, contrast: 1.05, bloom: 0.35, thresh: 1.0, vignette: 0.15, grain: 0.012, aberr: 0.0006 },
  sky: { bars: 0, sat: 1.15, contrast: 1.05, bloom: 0.3, thresh: 1.0, vignette: 0.12, grain: 0.012, aberr: 0.0006 },
  beach: { bars: 0, sat: 1.16, contrast: 1.05, bloom: 0.3, thresh: 1.0, vignette: 0.14, grain: 0.012, aberr: 0.0006 },
};
const g = (set, o = {}) => ({ ...GRADE[set], ...o });

// ---- the crater shots --------------------------------------------------------------------------------------
const TL = () => S('o2') + 0.06; // the chair lands on the island
function crater(w, t, chairPos = CH0) {
  const W = w.crater; W.reset(); W.tick(t, heatAt(t)); setInk(6);
  place(w, 'crater', chairPos); C.rock(0.05 * Math.sin(t * 2.4));
  if (t < S('b3')) { if (Y.parent !== W.scene) W.scene.add(Y); Y.position.set(0.52, 0.52, 0.55); } // beside the chair
  return W;
}
function fallY(t) { const k = clamp(t / TL()); return 0.42 + 27 * (1 - k * k); }
function landSquash(t, t0) { const k = t - t0; if (k < 0 || k > 0.45) return; const s = Math.exp(-k * 9) * Math.cos(k * 30) * 0.28; C.group.scale.set(1 + s * 0.5, 1 - s, 1 + s * 0.5); }

const SH = [];
const shot = (name, set, t0, t1, run) => SH.push({ name, set, t0, t1, run });

// o1: she falls into the crater in her chair, knitting, calm. (a) from below, (b) falling with her
shot('fall-down', 'crater', 0, () => S('o1', 0.5), (w, t, k, cam) => {
  const y = fallY(t); crater(w, t, V(0, y, 0.25)); knit(t, { head: [-0.25, 0, 0] }); faceAt(t, 'calm');
  C.group.rotation.z = Math.sin(t * 1.7) * 0.06;
  aim(cam, V(0.35, y + lerp(2.3, 2.0, k), 2.15), V(0, y + 0.15, 0.1), 50); handheld(cam, t, 2); shake(cam, t, 0.25);
  FX.place(w.crater.scene, cam, t, 0.55, 1);
  return g('crater');
});
shot('fall-with', 'crater', () => S('o1', 0.5), TL, (w, t, k, cam) => {
  const y = fallY(t); crater(w, t, V(0, y, 0.25)); knit(t, { head: [0.0, 0.05, 0] }); faceAt(t, k > 0.45 ? 'look' : 'calm');
  C.group.rotation.z = Math.sin(t * 1.7) * 0.06;
  const h = headW();
  aim(cam, V(lerp(2.0, 1.5, k), h.y - 0.35, lerp(1.3, 1.6, k)), V(0, h.y - 0.5, 0.25), 44, -0.12); handheld(cam, t, 2); shake(cam, t, 0.3);
  FX.place(w.crater.scene, cam, t, 0.7, 1);
  return g('crater');
});
// o2: THUMP onto the island; she keeps knitting
shot('land', 'crater', TL, () => S('o3'), (w, t, k, cam) => {
  crater(w, t); landSquash(t, TL()); knit(t); faceAt(t, t - TL() < 0.6 ? 'calm' : 'content');
  const dt = t - TL(); w.crater.burst(0, [0.9, 0.42, 0.6], dt, 0.7); w.crater.burst(1, [-0.9, 0.42, 0.4], dt - 0.03, 0.6);
  aim(cam, V(0.35, 1.3, 3.1 - 0.5 * ease(k)), V(0, 1.15, 0.25), 42); handheld(cam, t); shake(cam, t, Math.max(0, 1.6 - dt * 3));
  return g('crater');
});
// o3: the wide view, the lake bubbling; the countdown appears
shot('wide', 'crater', () => S('o3'), () => S('o4'), (w, t, k, cam) => {
  crater(w, t); knit(t); faceAt(t, 'calm');
  aim(cam, V(lerp(7, 4.5, ease(k)), lerp(9, 6, ease(k)), lerp(11, 7, ease(k))), V(0, 0.8, 0.2), 40); shake(cam, t, 0.25 + 0.3 * Math.max(0, Math.sin(t * 2)));
  return g('crater');
});
// o4: close on her face: not in a hurry
shot('face1', 'crater', () => S('o4'), () => S('a1'), (w, t, k, cam) => {
  crater(w, t); knit(t, { head: [0.02, 0.0, 0] }); faceAt(t, 'look');
  const h = headW(); aim(cam, V(h.x + 0.22, h.y + 0.02, h.z + lerp(1.75, 1.45, ease(k))), V(h.x, h.y - 0.12, h.z), 40); handheld(cam, t);
  return g('crater', { focus: 1.2 });
});
// a1: the floor cracks and glows
shot('cracks', 'crater', () => S('a1'), () => S('a2'), (w, t, k, cam) => {
  const W = crater(w, t); knit(t); faceAt(t, 'calm');
  W.cracks.material.opacity = smooth(0.05, 0.7, k) * (0.85 + 0.15 * Math.sin(t * 9));
  aim(cam, V(0.95, 0.66, 2.45), V(0.05, lerp(0.6, 0.85, ease(k)), 0.2), 46); shake(cam, t, 0.5);
  return g('crater');
});
// a2: feet down on the warm floor: she loves heated floors
shot('toes', 'crater', () => S('a2'), () => S('a3'), (w, t, k, cam) => {
  const W = crater(w, t); W.cracks.material.opacity = 0.9;
  const wig = Math.sin(t * 10) * 0.25 * smooth(0.25, 0.4, k);
  knit(t, { foot: { [-1]: [-0.15, -0.39, 0.34], [1]: [0.15, -0.39, 0.34] }, toe: { [-1]: wig, [1]: -wig }, head: [0.05, 0, 0] });
  faceAt(t, k > 0.3 ? 'happy' : 'calm');
  aim(cam, V(0.5, 1.2, 3.25), V(0, 1.0, 0.25), 44); handheld(cam, t);
  return g('crater');
});
// a3: a huge lava bubble swells and pops
shot('bubble', 'crater', () => S('a3'), () => S('a4'), (w, t, k, cam) => {
  const W = crater(w, t); W.cracks.material.opacity = 0.9; knit(t); faceAt(t, 'calm');
  const bp = V(-0.75, 0, 2.45), pop = 0.78; W.big.visible = k < pop; W.big.position.copy(bp);
  const r = 0.75 * easeOut(k / pop) * (1 + 0.04 * Math.sin(t * 20)); W.big.scale.set(r, r * 0.9, r);
  W.burst(2, [bp.x, 0.1, bp.z], (k - pop) * T.a3[1], 1.4);
  aim(cam, V(0.35, 0.45, 4.6), V(-0.35, 0.6, 1.4), 46); shake(cam, t, k > pop ? 1.4 : 0.2);
  return g('crater');
});
// a4: her tea is hotter (a geyser of steam)
shot('tea', 'crater', () => S('a4'), () => S('b1'), (w, t, k, cam) => {
  const W = crater(w, t); W.cracks.material.opacity = 0.9;
  const s = smooth(0.0, 0.3, k); sip(t, s); faceAt(t, s > 0.6 ? 'sip' : 'calm'); TEA.tick(t, 1.2 + 2.2 * smooth(0.2, 0.5, k));
  const h = headW(); aim(cam, V(h.x - 0.45, h.y - 0.02, h.z + 1.35), V(h.x + 0.02, h.y - 0.08, h.z + 0.1), 40); handheld(cam, t);
  return g('crater', { bloom: 0.55 });
});
// b1: rocks start falling from the rim
const ROCKS = [[0.9, -1.6, 0], [-1.3, -2.4, 0.12], [2.0, -1.0, 0.25], [-0.4, -3.2, 0.38], [1.4, -2.6, 0.5], [-2.2, -1.4, 0.6]];
function rocks(W, t, t0) {
  ROCKS.forEach(([x, z, d], i) => { const k = t - t0 - d; const r = W.rocks[i]; if (k < 0) return; const y = 20 - 9.8 * k * k * 0.8;
    if (y < 0) { W.burst(i % 4, [x, 0.05, z], k - Math.sqrt(20 / 7.84), 0.8); return; }
    r.visible = true; r.position.set(x, y, z); r.rotation.set(k * 4, k * 3, 0); });
}
shot('rocks', 'crater', () => S('b1'), () => S('b2'), (w, t, k, cam) => {
  const W = crater(w, t); W.cracks.material.opacity = 0.9; knit(t); faceAt(t, 'calm');
  rocks(W, t, S('b1') - 0.5);
  aim(cam, V(0.5, 1.1, 3.4), V(0.1, lerp(9, 2.2, ease(k)), -1.6), 50); shake(cam, t, 0.8);
  return g('crater');
});
// b2: she brought an umbrella; a rock bounces off it
shot('umbrella', 'crater', () => S('b2'), () => S('b3'), (w, t, k, cam) => {
  const W = crater(w, t); W.cracks.material.opacity = 0.9; faceAt(t, k > 0.7 ? 'smug' : 'calm');
  const hl = [-0.16, 0.5, 0.22];
  G.pose({ lean: 0.04, head: [0.12, 0, 0], hand: { [-1]: hl, [1]: [0.08, 0.24, 0.32] } }); needles(false);
  if (U.group.parent !== G.root) G.root.add(U.group); U.group.visible = true; U.group.position.set(...hl); U.group.rotation.set(0.08, 0, 0.12);
  const op = smooth(0.08, 0.2, k), hit = 0.5; U.open(op);
  const r = W.rocks[0], kk = (k - hit) * T.b2[1];
  const top = wpos(U.canopy).add(V(0, 0.15, 0));
  if (kk < 0) { const y = top.y + (-kk) * (-kk) * 30; r.visible = true; r.position.set(top.x, y, top.z); r.rotation.set(t * 4, t * 3, 0); }
  else { r.visible = true; r.position.set(top.x + kk * 3.2, top.y + kk * 4 - 9.8 * kk * kk, top.z + kk * 1.2); r.rotation.set(t * 6, t * 5, 0);
    const sq = Math.exp(-kk * 10) * Math.sin(kk * 40) * 0.25; U.canopy.scale.y *= 1 - sq; }
  aim(cam, V(0.25, 1.45, 3.4), V(-0.05, 1.45, 0.25), 44); handheld(cam, t); shake(cam, t, kk > 0 && kk < 0.3 ? 1.0 : 0.15);
  return g('crater');
});
// b3: her yarn rolls off the edge onto a crust slab on the lava
function yarnPath(k) { // island top -> the edge -> drop onto the slab
  if (k < 0.55) { const u = ease(k / 0.55); return V(lerp(0.52, 0.47, u), 0.52, lerp(0.55, 1.35, u)); }
  const u = clamp((k - 0.55) / 0.3); return V(0.47, 0.52 - 0.37 * u * u + 0.05 * Math.sin(u * Math.PI), lerp(1.35, 2.08, u));
}
shot('yarn', 'crater', () => S('b3'), () => S('b4'), (w, t, k, cam) => {
  const W = crater(w, t); W.cracks.material.opacity = 0.9; knit(t); faceAt(t, k > 0.7 ? 'huh' : 'calm');
  if (Y.parent !== W.scene) W.scene.add(Y);
  const p = yarnPath(k); Y.position.copy(p); Y.rotation.set(k * 14, 0, 0); threadTo(W.scene, p);
  const c = V(1.9, 0.95, lerp(0.7, 1.5, ease(k)));
  aim(cam, c, V(p.x - 0.2, 0.42, p.z + 0.25), 46); handheld(cam, t, 2);
  return g('crater');
});
// b4: now she's angry (snap zoom)
shot('angry', 'crater', () => S('b4'), () => S('b5'), (w, t, k, cam) => {
  const W = crater(w, t); W.cracks.material.opacity = 0.9; if (Y.parent !== W.scene) W.scene.add(Y); Y.position.set(0.47, 0.12, 2.08);
  knit(t * 0.2, { head: [0.0, 0, 0], lean: 0.15 }); faceAt(t, 'angry');
  const h = headW(), z = easeOut(k / 0.12);
  aim(cam, V(h.x, h.y + 0.02, h.z + lerp(2.4, 1.2, z)), V(h.x, h.y - 0.08, h.z), 40); shake(cam, t, 0.9 * (1 - k * 0.5), 30);
  FX.place(W.scene, cam, t, 0.9 * smooth(0.0, 0.1, k), 0);
  return g('crater', { tint: [1.12, 0.95, 0.9], vignette: 0.35 });
});
// b5: one swing of the cane, yarn saved
shot('cane', 'crater', () => S('b5'), () => S('c1'), (w, t, k, cam) => {
  const W = crater(w, t); W.cracks.material.opacity = 0.9; if (Y.parent !== W.scene) W.scene.add(Y);
  const tS = word('b5', 1), tH = word('b5', 4, true), tY = word('b5', 5, true);
  const lean = keys([[S('b5'), 0.15], [tS, 0.45], [tH, 0.55], [tY, 0.2]], t);
  const sw = smooth(tS - 0.1, tH, t), back = smooth(tH + 0.05, tY + 0.1, t);
  const hand = [0.22, lerp(0.85, 0.42, sw) + back * 0.1, lerp(-0.05, 0.5, sw) - back * 0.3];
  G.pose({ lean, twist: -0.15 * sw, head: [lerp(0.1, 0.45, sw) * (1 - back), 0, 0], hand: { [-1]: [-0.2, 0.25, 0.25], [1]: hand } }); needles(false);
  faceAt(t, t < tY ? 'angry' : 'smug');
  // the cane, held by its tip, its hook reaching (stretching a little) for the yarn
  if (CANE.parent !== G.root) G.root.add(CANE);
  G.root.updateMatrixWorld(true);
  const hW = wpos(G.arms[1].hand), slabY = V(0.47, 0.12, 2.08);
  const yarnW = t < tH ? slabY : slabY.clone().lerp(V(...G.root.localToWorld(V(0.02, 0.22, 0.32)).toArray()), easeIn(clamp((t - tH) / (tY - tH))));
  if (t >= tH) yarnW.y += Math.sin(Math.PI * clamp((t - tH) / (tY - tH))) * 0.6;
  Y.position.copy(yarnW); Y.rotation.set(t * 10, t * 4, 0); threadTo(W.scene, yarnW);
  const up = V(0.05, 1, -0.4).normalize(), toSlab = slabY.clone().sub(hW), reach = toSlab.length(), out = sw * (1 - back);
  const dirW = up.clone().lerp(toSlab.normalize(), out).normalize(), hook = lerp(0.97, reach, out);
  const loc = G.root.worldToLocal(hW.clone()), locTip = G.root.worldToLocal(hW.clone().add(dirW));
  const d = locTip.sub(loc).normalize();
  CANE.quaternion.setFromUnitVectors(V(0, 1, 0), d); CANE.scale.set(1, hook / 0.97, 1); CANE.position.copy(loc).add(d.clone().multiplyScalar(0.89 * hook / 0.97));
  aim(cam, V(2.9, 1.5, 3.5), V(0.3, 0.72, 1.3), 50); handheld(cam, t); shake(cam, t, t > tH - 0.05 && t < tH + 0.25 ? 1 : 0.1);
  FX.place(W.scene, cam, t, smooth(tS - 0.1, tS + 0.05, t) * (1 - smooth(tH, tH + 0.25, t)) * 0.7, 0);
  return g('crater');
});
// c1: ten seconds: the whole crater shakes and glows
shot('ten', 'crater', () => S('c1'), () => S('c2'), (w, t, k, cam) => {
  crater(w, t).cracks.material.opacity = 1; knit(t); faceAt(t, 'calm');
  aim(cam, V(lerp(6, 3.6, easeOut(k)), lerp(8, 4.6, easeOut(k)), lerp(9, 5.6, easeOut(k))), V(0, 0.7, 0), 42); shake(cam, t, 1.3, 26);
  return g('crater', { bloom: 0.65 });
});
// c2: she sits back down, the chair rock-walks onto the vent; then low on the glowing vent
const hopZ = (k) => { const n = 3, u = clamp(k) * n, i = Math.floor(Math.min(u, n - 1e-6)), f = u - i; return lerp(0.25, -0.55, (i + ease(f)) / n); };
shot('hop', 'crater', () => S('c2'), () => S('c2', 0.5), (w, t, k, cam) => {
  const W = crater(w, t); W.cracks.material.opacity = 1;
  const kk = clamp((k - 0.15) / 0.85); const z = hopZ(kk); W.ventSmoke(t, 0.5);
  place(w, 'crater', V(0, 0.42 + Math.abs(Math.sin(kk * Math.PI * 3)) * 0.08, z)); C.rock(-Math.sin(kk * Math.PI * 6) * 0.22);
  knit(t, { lean: lerp(0.4, 0.06, smooth(0, 0.15, k)) }); faceAt(t, 'calm');
  aim(cam, V(2.3, 1.4, 3.1), V(0, 1.1, -0.15), 44); shake(cam, t, 0.6);
  return g('crater');
});
shot('vent', 'crater', () => S('c2', 0.5), () => S('c3'), (w, t, k, cam) => {
  const W = crater(w, t, V(0, 0.42, -0.55)); W.cracks.material.opacity = 1; knit(t); faceAt(t, 'content');
  W.ventGlow.material.color.setRGB(4 + Math.sin(t * 20), 1.8, 0.3);
  aim(cam, V(1.55, 1.05, 2.45), V(0, 1.05, -0.55), 48); shake(cam, t, 1.1, 30); W.ventSmoke(t, 1);
  return g('crater', { bloom: 0.7 });
});

// ---- outside: the volcano blows ------------------------------------------------------------------------------
shot('blow', 'outside', () => S('c3'), () => S('c4'), (w, t, k, cam) => {
  const tb = S('c3') + 0.08; w.outside.tick(t, t - tb); setInk(5, 60);
  if (C.group.parent) C.group.parent.remove(C.group);
  aim(cam, V(14, 26, lerp(330, 290, easeOut(k))), V(0, lerp(52, 75, easeOut(k)), 0), 40); shake(cam, t, t > tb ? 2.4 * Math.exp(-(t - tb) * 1.2) + 0.4 : 0.3, 18);
  return g('outside', { flash: Math.max(0, 1 - (t - tb) * 5) * (t > tb ? 0.9 : 0), bloom: 0.5 });
});

// ---- sky: two miles up, still rocking -------------------------------------------------------------------------
shot('rise', 'sky', () => S('c4'), () => S('c5'), (w, t, k, cam) => {
  w.sky.tick(t); setInk(6);
  const y = lerp(-40, 0, easeOut(k)); place(w, 'sky', V(0, y, 0)); C.rock(0.05 * Math.sin(t * 2.4)); knit(t); faceAt(t, 'calm');
  w.sky.gull.group.position.set(40, 40, 0);
  aim(cam, V(0.7, y + 1.1, 3.0), V(0, y + 0.85, 0.1), 46); shake(cam, t, 0.6 * (1 - k));
  FX.place(w.sky.scene, cam, t, 0.65 * (1 - smooth(0.6, 1, k)), 1);
  return g('sky');
});
shot('float', 'sky', () => S('c5'), () => S('d1'), (w, t, k, cam) => {
  w.sky.tick(t); setInk(6);
  const y = Math.sin(t * 1.4) * 0.05; place(w, 'sky', V(0, y, 0)); C.rock(0.12 * Math.sin(t * 2.2)); knit(t); faceAt(t, 'content');
  const gx = lerp(2.4, 0.75, easeOut(k * 1.6)); w.sky.gull.group.position.set(gx, 1.55 + Math.sin(t * 3) * 0.04, 0.45); w.sky.gull.group.rotation.set(0, -Math.PI / 2 - 0.5 * smooth(0.5, 0.7, k), 0);
  aim(cam, V(0.9, 1.2, 3.1), V(0.15, 0.95, 0.1), 42); handheld(cam, t);
  return g('sky');
});

// ---- beach: chair first; one scarf, finished; where next? ------------------------------------------------------
const TI = () => word('d1', 5); // impact on "Chair"
shot('land-beach', 'beach', () => S('d1'), () => S('d2'), (w, t, k, cam) => {
  const ti = TI(), u = clamp((t - S('d1') + 0.2) / (ti - S('d1') + 0.2)); const y = 14 * (1 - u * u);
  w.beach.tick(t, t - ti, [0, 0, 0]); setInk(6);
  place(w, 'beach', V(0, Math.max(y, 0), 0)); landSquash(t, ti); knit(t); faceAt(t, 'calm');
  if (t > ti) scarfLen = 0.5;
  aim(cam, V(1.4, Math.max(0.55, y * 0.55 + 0.55), 3.4), V(0, Math.max(y + 0.95, 0.9), 0), 46); shake(cam, t, t > ti ? 2 * Math.exp(-(t - ti) * 3) : 0.1);
  if (t < ti) FX.place(w.beach.scene, cam, t, 0.4 * smooth(ti - 0.6, ti - 0.3, t), 1);
  return g('beach');
});
shot('scarf', 'beach', () => S('d2'), () => S('d3'), (w, t, k, cam) => {
  w.beach.tick(t, 9); setInk(6); place(w, 'beach', V(0, 0, 0));
  const up = easeOut(k / 0.25); scarfLen = lerp(0.5, 1.15, up);
  G.pose({ lean: 0, head: [lerp(0.15, -0.08, up), lerp(0, 0.25, up), 0], hand: { [-1]: [-0.14, 0.22, 0.3], [1]: [lerp(0.1, 0.36, up), lerp(0.24, 1.02, up), lerp(0.33, 0.2, up)] } });
  needles(false); K.scarf.visible = true; K.setLength(scarfLen); K.scarf.position.copy(G.arms[1].hand.position).add(V(0, 0.02, 0)); K.scarf.rotation.set(0.08 * Math.sin(t * 2.3), 0, 0.12 * Math.sin(t * 3.1) * up);
  faceAt(t, up > 0.5 ? 'grin' : 'calm');
  aim(cam, V(0.3, 1.25, 2.9), V(0, 1.0, 0.2), 44); handheld(cam, t);
  return g('beach');
});
shot('next', 'beach', () => S('d3'), () => DURATION, (w, t, k, cam) => {
  w.beach.tick(t, 9); setInk(6); place(w, 'beach', V(0, 0, 0)); scarfLen = 1.15;
  const s = smooth(0.15, 0.35, k) * (1 - smooth(0.75, 0.9, k)); sip(t, s, [lerp(0.05, -0.12, s), 0, 0]);
  faceAt(t, s > 0.6 ? 'sip' : 'smug'); TEA.tick(t, 0.8); K.scarf.visible = false;
  const h = headW(); aim(cam, V(h.x + 0.4, h.y - 0.05, h.z + lerp(2.7, 1.9, ease(k))), V(h.x, h.y - 0.3, h.z), 42); handheld(cam, t);
  return g('beach');
});

// The shot table with times resolved
export const SHOTS = SH.map((s) => {
  const t0 = typeof s.t0 === 'function' ? s.t0() : s.t0, t1 = typeof s.t1 === 'function' ? s.t1() : s.t1;
  return { name: s.name, set: s.set, t0, t1, run: (w, t, k, cam) => { scarfLen = 0.15 + 0.35 * clamp(t / S('d1')); return s.run(w, t, k, cam); } };
});

// ---- overlay: the countdown HUD and 1-2 word captions ----------------------------------------------------------
function clock(t) {
  const a = S('o3'), b = S('c1'), c = S('c3') + 0.08;
  if (t < a + 0.05 || t > S('c4') + 0.2) return null;
  if (t < b) return 30 - 20 * (t - a) / (b - a);
  if (t < c) return 10 - 10 * (t - b) / (c - b);
  return 0;
}
const HOT = new Set(['VOLCANO?', 'THIRTY', 'SECONDS.', 'LAVA.', 'LAVA', 'FLOORS.', 'HOTTER.', 'UMBRELLA.', 'ANGRY.', 'CANE.', 'SAVED.', 'TEN', 'LEFT.', 'VENT.', 'BLOWS.', 'TWO', 'MILES', 'BEACH.', 'FINISHED.', 'GRANNY']);
const CHUNKS = (() => {
  const out = [];
  for (const id of Object.keys(WT)) {
    let cur = null;
    WT[id].forEach(([w, t0, t1], i) => {
      const len = cur ? cur.words.join(' ').length + 1 + w.length : 99;
      if (!cur || len > 13 || cur.words.length >= 3 || /[.?!,]$/.test(cur.words[cur.words.length - 1])) { cur = { words: [], wt: [], t0, t1, line: id }; out.push(cur); }
      cur.words.push(w); cur.wt.push(t0); cur.t1 = t1;
      void i;
    });
  }
  const WEAK = new Set(['a', 'an', 'the', 'to', 'of', 'into', 'in', 'on', 'at', 'is', 'it', 'her', 'she', 'so', 'but', 'then', 'and', 'over', 'for', 'right', 'one', 'two', 'back', 'sits']);
  for (let i = 0; i < out.length - 1; i++) {
    const c = out[i], nx = out[i + 1], last = c.words[c.words.length - 1];
    if (c.words.length > 1 && WEAK.has(last.toLowerCase()) && nx.line === c.line && (last.length + 1 + nx.words.join(' ').length) <= 16) {
      c.words.pop(); nx.words.unshift(last); nx.t0 = c.wt.pop();
    }
  }
  out.forEach((c, i) => { const nx = out[i + 1]; c.end = nx ? Math.min(nx.t0, c.t1 + 0.35) : c.t1 + 0.5; });
  return out;
})();
export function overlay(t) {
  const L = [];
  const v = clock(t);
  if (v !== null) {
    const s = Math.max(0, Math.ceil(v - 1e-6)), red = v <= 10, pulse = red ? 1 + 0.06 * Math.max(0, Math.sin((v % 1) * Math.PI)) : 1;
    L.push({ box: true, x: 0.19, y: 0.055, w: 0.62, h: 0.062, r: 0.03, color: 'rgba(15,10,20,0.72)', stroke: red ? 'rgba(255,60,50,0.9)' : 'rgba(255,255,255,0.25)', lw: 0.005 });
    L.push({ block: true, text: 'ERUPTION', size: 44, x: 0.235, y: 0.101, align: 'left', color: '#ffffff', track: 3, edge: 0.0, shadow: 0 });
    L.push({ block: true, text: `0:${String(s).padStart(2, '0')}`, size: 50 * pulse, x: 0.77, y: 0.103, align: 'right', color: red ? '#ff3b30' : '#ffe600', track: 2, edge: 0.0, shadow: 0 });
  }
  const c = CHUNKS.find((x) => t >= x.t0 - 0.03 && t < x.end);
  if (c) {
    const pop = 1 + 0.22 * (1 - easeOut((t - c.t0 + 0.03) / 0.12));
    const text = c.words.join(' ').toUpperCase(), fit = Math.min(1, 13 / text.length);
    const hot = c.words.some((w) => HOT.has(w.toUpperCase()));
    L.push({ block: true, text, size: 74 * fit, scale: pop, x: 0.5, y: 0.73, align: 'center', color: hot ? '#ffe600' : '#ffffff', track: 2, edge: 0.18, shadow: 0.7 });
  }
  return L;
}
