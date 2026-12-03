// Episode 002 sets. "sea" holds the Anne Marie, the island and the longboat in one
// world so every shot of them agrees; "cabin" is the ship's cabin and, re-dressed
// across the room, the collector's study years later; "under" is the sounding line.
import * as THREE from 'three';
import { mulberry32 } from '../util.js';
import { buildShip, buildLantern, buildCandle, buildPuppet, std, shadowed } from '../builders.js';
import { woodTexture, radialGlowTexture, beamTexture } from '../textures.js';
import { exterior, buildUnderwater } from '../sets.js';
import { buildIsland, isleHeight, ISLE } from './island.js';
import { cast2, CAST2, buildHat, buildLongboat, chartTexture, logbookTexture, islandMapTexture } from './props.js';

export const SHIP0 = { x: -6, z: 128, h: 0 }; // anchorage, broadside to the beach
export const LANDING = { x: -8, z: 62.5 };     // where the longboat grounds

// Fit the sun's shadow map tightly around what the shot is about, and snap it to
// whole shadow texels so its edges don't crawl as the camera moves.
export function fitShadow(S, center, radius = 14, dist = 120) {
  const sun = S.sun, c = sun.shadow.camera, size = sun.shadow.mapSize.x;
  c.left = c.bottom = -radius; c.right = c.top = radius; c.near = 1; c.far = dist * 2; c.updateProjectionMatrix();
  const dir = S.U.uSunDir.value.clone().normalize();
  const texel = (2 * radius) / size;
  const lookM = new THREE.Matrix4().lookAt(new THREE.Vector3(), dir.clone().negate(), new THREE.Vector3(0, 1, 0));
  const inv = lookM.clone().invert();
  const lc = center.clone().applyMatrix4(inv);
  lc.x = Math.round(lc.x / texel) * texel; lc.y = Math.round(lc.y / texel) * texel;
  const snapped = lc.applyMatrix4(lookM);
  sun.target.position.copy(snapped); sun.position.copy(snapped).addScaledVector(dir, dist);
  sun.target.updateMatrixWorld(); sun.updateMatrixWorld();
}

function heightTexture() {
  const N = 256, SX = ISLE.rx * 2.5, SZ = ISLE.rz * 2.5, data = new Uint16Array(N * N);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = -SX / 2 + (i + 0.5) / N * SX, z = -SZ / 2 + (j + 0.5) / N * SZ;
    data[j * N + i] = THREE.DataUtils.toHalfFloat(isleHeight(x, z));
  }
  const t = new THREE.DataTexture(data, N, N, THREE.RedFormat, THREE.HalfFloatType);
  t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true;
  return { tex: t, box: new THREE.Vector4(-SX / 2, -SZ / 2, SX, SZ) };
}

// ===================================================================== the sea
export function buildSea() {
  const S = exterior({ shadow: true });
  const { scene, U } = S;
  S.sun.shadow.mapSize.set(2048, 2048); S.sun.shadow.bias = -0.0004; S.sun.shadow.normalBias = 0.03;
  const island = buildIsland(U); scene.add(island.group);
  const ht = heightTexture(); U.uIsleTex.value = ht.tex; U.uIsleBox.value.copy(ht.box); U.uIsleK.value = 1;
  const ship = buildShip({ torn: false, seed: 12, name: 'ANNE MARIE', hull: { band: [38, 64, 96], wood: [100, 72, 46], top: [44, 34, 24], gunports: false }, flagKind: 'ensign', cannons: false, lanternLights: 2 });
  scene.add(ship.group);
  const people = {};
  for (const id of Object.keys(CAST2)) { people[id] = cast2(id); scene.add(people[id].group); }
  const crew = Object.keys(CAST2).filter((k) => k.startsWith('hand')).map((k) => people[k]);
  // telescope for the captain
  const scope = new THREE.Group();
  const brass = std({ color: 0x9a7a3a, metalness: 0.85, roughness: 0.3 });
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, 0.75, 10), brass); tube.position.y = -0.2; scope.add(tube);
  people.captain.arms[1].userData.grip.add(scope);
  // hand lanterns for the search party
  const handLanterns = [people.hand2, people.hand5].map((p) => { const L = buildLantern({ intensity: 3, distance: 9 }); p.arms[1].userData.grip.add(L.group); return L; });
  const boat = buildLongboat(); scene.add(boat.group);
  const beachLantern = buildLantern({ intensity: 7, distance: 16 }); scene.add(beachLantern.group);
  const hat = buildHat(); scene.add(hat);
  const moonGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: radialGlowTexture(), color: 0x9fc0ff, transparent: true, depthWrite: false, opacity: 0, fog: false }));
  moonGlow.scale.setScalar(140); scene.add(moonGlow);
  return Object.assign(S, { name: 'sea', island, ship, people, crew, scope, handLanterns, boat, beachLantern, hat, moonGlow });
}

// ===================================================================== cabin + study
export function buildCabin() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0, 0, 0);
  scene.fog = new THREE.FogExp2(0x0a0705, 0.04);
  const rnd = mulberry32(88);
  const wallMat = std({ map: woodTexture({ seed: 91, base: [104, 74, 48], planks: 9, dirt: 0.6 }), roughness: 0.85 });
  const floorTex = woodTexture({ seed: 92, base: [96, 70, 46], planks: 8, dirt: 0.8 }).clone(); floorTex.needsUpdate = true; floorTex.repeat.set(2, 2);
  const floorMat = std({ map: floorTex, roughness: 0.9 });
  const beamMat = std({ color: 0x2c1e12, roughness: 0.9 });
  const hemi = new THREE.HemisphereLight(0x8a7a6a, 0x1a1208, 0.25); scene.add(hemi);

  // ---------------- the Anne Marie's cabin: x -3..3, z -3..3, stern windows at z = -3
  const cabin = new THREE.Group(); scene.add(cabin);
  const H = 2.5, T = 0.12; // walls are boxes with thickness, so nothing is coplanar
  const box = (w, h, d, x, y, z, m = wallMat) => { const b = shadowed(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m)); b.position.set(x, y, z); cabin.add(b); return b; };
  box(6.4, 0.1, 6.4, 0, -0.05, 0, floorMat); box(6.4, 0.1, 6.4, 0, H + 0.05, 0);
  box(T, H, 6.4, -3.2 + T / 2, H / 2, 0); box(T, H, 6.4, 3.2 - T / 2, H / 2, 0); box(6.4, H, T, 0, H / 2, 3.2 - T / 2);
  for (let z = -2.6; z <= 2.8; z += 1.1) box(6.2, 0.16, 0.2, 0, H - 0.08, z, beamMat);
  // stern windows: frame boxes around 4 openings, panes recessed 3 cm behind the frame
  const backZ = -3.2 + T / 2;
  box(6.4, 0.95, T, 0, 0.475, backZ); box(6.4, 0.45, T, 0, H - 0.225, backZ);
  const paneMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.55, 0.62, 0.72) });
  for (let k = 0; k < 5; k++) box(0.22, 1.1, T, -2.4 + k * 1.2, 1.5, backZ);
  const panes = [];
  for (let k = 0; k < 4; k++) { const p = new THREE.Mesh(new THREE.PlaneGeometry(0.98, 1.1), paneMat); p.position.set(-1.8 + k * 1.2, 1.5, backZ - 0.03); cabin.add(p); panes.push(p); }
  const winLight = new THREE.SpotLight(0xc8d4e8, 30, 14, 0.85, 0.7, 1.4); winLight.position.set(0, 1.9, -4.6); winLight.target.position.set(0, 0.6, 0.5); winLight.castShadow = true; winLight.shadow.mapSize.set(1024, 1024); winLight.shadow.bias = -0.0005; cabin.add(winLight, winLight.target);
  // desk
  const deskMat = std({ map: woodTexture({ seed: 93, base: [92, 58, 32], planks: 4 }), roughness: 0.55 });
  const desk = new THREE.Group(); desk.position.set(0, 0, -1.6); cabin.add(desk);
  const top = shadowed(new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.06, 1.0), deskMat)); top.position.y = 0.8; desk.add(top);
  for (const x of [-0.85, 0.85]) for (const z of [-0.42, 0.42]) { const l = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.77, 0.07), deskMat)); l.position.set(x, 0.385, z); desk.add(l); }
  const DY = 0.83; // desk surface
  // the chart, 4 mm above the desk; dividers on top
  const chart = shadowed(new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.8), std({ map: chartTexture(), roughness: 0.9 })), false, true);
  chart.rotation.x = -Math.PI / 2; chart.position.set(-0.05, DY + 0.004, 0.02); desk.add(chart);
  const dividers = new THREE.Group(); const steel = std({ color: 0x9aa0a8, metalness: 0.9, roughness: 0.3 });
  for (const s of [-1, 1]) { const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.006, 0.2, 5), steel); leg.position.set(s * 0.03, 0.0, 0); leg.rotation.z = s * 0.3; leg.position.y = 0.095; dividers.add(leg); }
  dividers.position.set(0.2, DY + 0.006, 0.0); desk.add(dividers);
  // the logbook: two page planes on a leather cover, all separated by real thickness
  const logbook = new THREE.Group(); logbook.position.set(0.62, DY, 0.12); logbook.rotation.y = -0.15; desk.add(logbook);
  const leather = std({ color: 0x3a1e12, roughness: 0.7 });
  const cover = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.012, 0.34), leather)); cover.position.y = 0.006; logbook.add(cover);
  const block = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.49, 0.02, 0.32), std({ color: 0xd8c49a, roughness: 0.9 }))); block.position.y = 0.022; logbook.add(block);
  const pageL = new THREE.Mesh(new THREE.PlaneGeometry(0.235, 0.31), std({ map: logbookTexture('entry'), roughness: 0.9 })); pageL.rotation.x = -Math.PI / 2; pageL.position.set(-0.122, 0.0345, 0); logbook.add(pageL);
  const pageR = new THREE.Mesh(new THREE.PlaneGeometry(0.235, 0.31), std({ map: logbookTexture('later'), roughness: 0.9 })); pageR.rotation.x = -Math.PI / 2; pageR.position.set(0.122, 0.0345, 0); logbook.add(pageR);
  const inkwell = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.07, 10), std({ color: 0x101010, roughness: 0.1 }))); inkwell.position.set(0.86, DY + 0.035, -0.3); desk.add(inkwell);
  const quill = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.34, 4), std({ color: 0xe8e0d0 })); quill.rotation.set(0.5, 0, -0.9); quill.position.set(0.9, DY + 0.12, -0.3); desk.add(quill);
  const candle = buildCandle(0.2); candle.group.position.set(-0.75, DY, -0.3); desk.add(candle.group);
  const candleLight = new THREE.PointLight(0xffa050, 2.4, 6, 1.5); candleLight.position.set(-0.75, DY + 0.4, -0.3); candleLight.castShadow = true; candleLight.shadow.mapSize.set(512, 512); candleLight.shadow.bias = -0.002; desk.add(candleLight);
  const chair = new THREE.Group(); chair.position.set(0, 0, -0.75); desk.add(chair);
  const seat = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.05, 0.45), deskMat)); seat.position.y = 0.46; chair.add(seat);
  for (const x of [-0.21, 0.21]) for (const z of [-0.19, 0.19]) { const l = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.44, 0.05), deskMat)); l.position.set(x, 0.22, z); chair.add(l); }
  const back = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.6, 0.05), deskMat)); back.position.set(0, 0.78, 0.22); chair.add(back);
  // a hanging lantern
  const hang = buildLantern({ intensity: 2.5, distance: 7 }); hang.group.position.set(1.2, H - 0.2, 0.6); cabin.add(hang.group);
  const reed = cast2('reed'); scene.add(reed.group);
  const captain = cast2('captain'); scene.add(captain.group);

  // ---------------- the study, years later (x = 40)
  const study = new THREE.Group(); study.position.set(40, 0, 0); scene.add(study);
  const sbox = (w, h, d, x, y, z, m = wallMat) => { const b = shadowed(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m)); b.position.set(x, y, z); study.add(b); return b; };
  const plaster = std({ color: 0x5a4a3c, roughness: 0.95 });
  sbox(8, 0.1, 8, 0, -0.05, 0, floorMat); sbox(T, 3, 8, -4, 1.5, 0, plaster); sbox(8, 3, T, 0, 1.5, -2.6, plaster);
  // bookshelves against the back wall (books are boxes that never touch each other)
  const shelfMat = std({ color: 0x3a2414, roughness: 0.8 });
  const bookCols = [0x5a1a14, 0x1a2a3a, 0x2a3a1a, 0x4a3a1a, 0x3a1a2a, 0x6a4a2a].map((c) => std({ color: c, roughness: 0.7 }));
  for (let s = 0; s < 5; s++) {
    sbox(3.6, 0.04, 0.4, -1.4, 0.3 + s * 0.5, -2.3, shelfMat);
    let x = -3.1;
    while (x < 0.3) { const w = 0.05 + rnd() * 0.05, h = 0.26 + rnd() * 0.16; if (rnd() < 0.1) { x += 0.08; continue; } sbox(w, h, 0.26, x + w / 2, 0.32 + s * 0.5 + h / 2, -2.28, bookCols[Math.floor(rnd() * 6)]); x += w + 0.004; }
  }
  sbox(0.06, 2.5, 0.4, -3.2, 1.25, -2.3, shelfMat); sbox(0.06, 2.5, 0.4, 0.4, 1.25, -2.3, shelfMat);
  const sdesk = new THREE.Group(); sdesk.position.set(0.8, 0, -0.6); study.add(sdesk);
  const stop = shadowed(new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.06, 1.0), deskMat)); stop.position.y = 0.8; sdesk.add(stop);
  for (const x of [-0.82, 0.82]) for (const z of [-0.42, 0.42]) { const l = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.77, 0.07), deskMat)); l.position.set(x, 0.385, z); sdesk.add(l); }
  // a stack of old charts (rolled tubes and flat sheets, separated)
  const parch = std({ color: 0xc8b088, roughness: 0.9 });
  for (let k = 0; k < 5; k++) { const r = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.7, 10), parch)); r.rotation.z = Math.PI / 2; r.rotation.y = 0.2 * (k - 2); r.position.set(-0.55, DY + 0.045 + (k > 2 ? 0.09 : 0), -0.3 + (k % 3) * 0.1); sdesk.add(r); }
  // the logbook (closed → opens) with the folded map inside
  const oldLog = new THREE.Group(); oldLog.position.set(0.15, DY, 0.05); oldLog.rotation.y = 0.1; sdesk.add(oldLog);
  const oldLeather = std({ color: 0x2e1810, roughness: 0.75 });
  const baseCover = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.012, 0.34), oldLeather)); baseCover.position.set(0.13, 0.006, 0); oldLog.add(baseCover);
  const pages = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.245, 0.03, 0.32), std({ color: 0xcdb68a, roughness: 0.9 }))); pages.position.set(0.128, 0.027, 0); oldLog.add(pages);
  const lidPivot = new THREE.Group(); lidPivot.position.set(0, 0.045, 0); oldLog.add(lidPivot); // spine on the left
  const lid = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.012, 0.34), oldLeather)); lid.position.set(0.13, 0.006, 0); lidPivot.add(lid);
  const lidPage = new THREE.Mesh(new THREE.PlaneGeometry(0.235, 0.31), std({ map: logbookTexture('later'), roughness: 0.9 })); lidPage.rotation.x = Math.PI / 2; lidPage.position.set(0.13, -0.0015, 0); lidPivot.add(lidPage);
  const firstPage = new THREE.Mesh(new THREE.PlaneGeometry(0.235, 0.31), std({ map: logbookTexture('entry'), roughness: 0.9 })); firstPage.rotation.x = -Math.PI / 2; firstPage.position.set(0.128, 0.0435, 0); oldLog.add(firstPage);
  // the map: folded in half (top half hinges open), lies on the desk beside the book
  const mapTex = islandMapTexture();
  const map = new THREE.Group(); map.position.set(-0.32, DY + 0.003, 0.1); map.rotation.y = -0.08; sdesk.add(map);
  const halfGeo = (v0, v1) => { const g = new THREE.PlaneGeometry(0.64, 0.24); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setY(i, v0 + (v1 - v0) * uv.getY(i)); g.rotateX(-Math.PI / 2); return g; };
  const mapMat = std({ map: mapTex, roughness: 0.92, side: THREE.DoubleSide });
  const lower = new THREE.Mesh(halfGeo(0, 0.5), mapMat); lower.position.set(0, 0, 0.12); map.add(lower);
  const mapHinge = new THREE.Group(); mapHinge.position.set(0, 0.0, 0.0); map.add(mapHinge);
  const upper = new THREE.Mesh(halfGeo(0.5, 1.0), mapMat); upper.position.set(0, 0.0, -0.12); mapHinge.add(upper);
  const scandle = buildCandle(0.24); scandle.group.position.set(0.75, DY, -0.3); sdesk.add(scandle.group);
  const sLight = new THREE.PointLight(0xffa050, 2.6, 7, 1.5); sLight.position.set(0.75, DY + 0.45, -0.3); sLight.castShadow = true; sLight.shadow.mapSize.set(512, 512); sLight.shadow.bias = -0.002; sdesk.add(sLight);
  const dust = (() => { const N = 400, pp = new Float32Array(N * 3), r = mulberry32(5); for (let i = 0; i < N; i++) { pp[i * 3] = 40 + (r() - 0.5) * 5; pp[i * 3 + 1] = r() * 2.5; pp[i * 3 + 2] = (r() - 0.5) * 4; } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pp, 3)); const P = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xd8b888, size: 0.008, transparent: true, opacity: 0.5 })); scene.add(P); return P; })();

  return {
    name: 'cabin', scene, hemi, cabin, desk, DY, chart, dividers, logbook, candle, candleLight, chair, hang, winLight, paneMat, panes, reed, captain, quill,
    study, sdesk, oldLog, lidPivot, map, mapHinge, scandle, sLight, dust,
    update(t) { candle.update(t); scandle.update(t); hang.set(0.8); candleLight.intensity = 2.4 * (0.9 + 0.1 * Math.sin(t * 11) * Math.sin(t * 7.7)); sLight.intensity = 2.6 * (0.9 + 0.1 * Math.sin(t * 10.3) * Math.sin(t * 6.1)); },
  };
}

// ===================================================================== under: the sounding line
export function buildUnder() {
  const W = buildUnderwater();
  W.beast.group.visible = false; W.beastLight.intensity = 0;
  const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1, 6), std({ color: 0x8a7a5a, roughness: 1 }));
  const lead = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.11, 0.35, 10), std({ color: 0x5a5a60, metalness: 0.7, roughness: 0.4 }));
  W.scene.add(rope, lead);
  return Object.assign(W, { rope, lead, name: 'under' });
}

export { CAST2, buildPuppet };
