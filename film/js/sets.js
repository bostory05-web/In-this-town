// The five sets the film cuts between. Each set owns a THREE.Scene and exposes
// the objects shots animate. Shots (shots.js) decide what happens when.
import * as THREE from 'three';
import { makeEnvUniforms, createSky, createOcean } from './env.js';
import { buildShip, buildPuppet, buildBoat, buildCreature, buildCandle, buildLantern, std, shadowed } from './builders.js';
import { woodTexture, mapTexture, compassTexture, footprintTexture, symbolTexture, beamTexture, journalPageTexture, repeatedLetterTexture, sailTexture, radialGlowTexture } from './textures.js';
import { mulberry32 } from './util.js';
import { cast } from './cast.js';
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

export function exterior({ shadow = true } = {}) {
  const scene = new THREE.Scene();
  const U = makeEnvUniforms();
  scene.fog = new THREE.FogExp2(0x000000, 0.01);
  const sky = createSky(U), ocean = createOcean(U);
  scene.add(sky, ocean);
  const sun = new THREE.DirectionalLight(0xffffff, 2);
  sun.castShadow = shadow;
  if (shadow) {
    sun.shadow.mapSize.set(2048, 2048);
    const c = sun.shadow.camera; c.left = c.bottom = -40; c.right = c.top = 40; c.near = 1; c.far = 300;
    sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.04;
  }
  scene.add(sun, sun.target);
  const hemi = new THREE.HemisphereLight(0xffffff, 0x202020, 0.6);
  scene.add(hemi);
  const set = {
    scene, U, sky, ocean, sun, hemi,
    // Apply an atmosphere preset (all colours linear-ish HDR)
    atmosphere(a) {
      U.uZenith.value.setRGB(...a.zenith); U.uHorizon.value.setRGB(...a.horizon);
      U.uFogColor.value.setRGB(...a.fog); scene.fog.color.setRGB(...a.fog);
      scene.fog.density = a.fogDensity; U.uFogDensity.value = a.fogDensity;
      U.uSunDir.value.set(...a.sunDir).normalize();
      U.uSunColor.value.setRGB(...a.sunColor); U.uSunSize.value = a.sunSize ?? 1;
      U.uCloudColor.value.setRGB(...(a.cloud ?? [0.4, 0.4, 0.4])); U.uCloudCover.value = a.cloudCover ?? 0.3;
      U.uHorizonFog.value = a.horizonFog ?? 0.12;
      U.uAmp.value = a.amp; U.uFoam.value = a.foam ?? 0;
      U.uDeep.value.setRGB(...(a.deep ?? [0.01, 0.035, 0.05])); U.uSSS.value.setRGB(...(a.sss ?? [0.02, 0.1, 0.1]));
      sun.color.setRGB(...a.light); sun.intensity = a.lightIntensity;
      hemi.color.setRGB(...a.sky); hemi.groundColor.setRGB(...a.ground); hemi.intensity = a.hemi;
      set.atmo = a;
    },
    aimSun(target, dist = 120) {
      sun.target.position.copy(target);
      sun.position.copy(target).addScaledVector(U.uSunDir.value, dist);
    },
  };
  return set;
}

export const ATMO = {
  sunrise: {
    zenith: [0.05, 0.065, 0.11], horizon: [0.48, 0.25, 0.13], fog: [0.23, 0.155, 0.11], fogDensity: 0.0095,
    sunDir: [-1, 0.07, -0.35], sunColor: [1.7, 0.8, 0.35], sunSize: 1.1, cloud: [0.55, 0.42, 0.4], cloudCover: 0.35, horizonFog: 0.16,
    amp: 0.22, light: [1.0, 0.66, 0.4], lightIntensity: 2.4, sky: [0.55, 0.55, 0.65], ground: [0.25, 0.2, 0.16], hemi: 0.9,
    deep: [0.012, 0.03, 0.04], sss: [0.03, 0.08, 0.07],
  },
  morning: { // present-day investigation: pale overcast morning fog
    zenith: [0.13, 0.16, 0.2], horizon: [0.27, 0.27, 0.27], fog: [0.21, 0.215, 0.225], fogDensity: 0.012,
    sunDir: [-0.6, 0.35, -0.5], sunColor: [0.9, 0.8, 0.65], sunSize: 3, cloud: [0.4, 0.4, 0.42], cloudCover: 0.65, horizonFog: 0.2,
    amp: 0.2, light: [0.95, 0.88, 0.78], lightIntensity: 1.3, sky: [0.6, 0.65, 0.72], ground: [0.3, 0.28, 0.25], hemi: 1.0,
  },
  dawnBlue: { // the empty harbour, years later
    zenith: [0.08, 0.12, 0.2], horizon: [0.4, 0.44, 0.52], fog: [0.33, 0.37, 0.44], fogDensity: 0.016,
    sunDir: [-1, 0.03, -0.2], sunColor: [0.9, 0.55, 0.4], sunSize: 2, cloud: [0.3, 0.32, 0.38], cloudCover: 0.5, horizonFog: 0.22,
    amp: 0.18, light: [0.6, 0.65, 0.8], lightIntensity: 0.9, sky: [0.45, 0.5, 0.62], ground: [0.15, 0.15, 0.18], hemi: 0.8,
  },
  storm: {
    zenith: [0.01, 0.015, 0.025], horizon: [0.05, 0.06, 0.08], fog: [0.035, 0.045, 0.06], fogDensity: 0.012,
    sunDir: [0.4, 0.6, -0.3], sunColor: [0.08, 0.1, 0.14], sunSize: 0.0, cloud: [0.05, 0.055, 0.07], cloudCover: 0.85, horizonFog: 0.3,
    amp: 1.7, foam: 1, light: [0.35, 0.45, 0.7], lightIntensity: 0.35, sky: [0.2, 0.25, 0.4], ground: [0.02, 0.02, 0.03], hemi: 0.25,
    deep: [0.004, 0.012, 0.02], sss: [0.01, 0.05, 0.06],
  },
  dusk: { // flashback: a beautiful, slowly darkening calm sea
    zenith: [0.03, 0.05, 0.12], horizon: [0.75, 0.42, 0.2], fog: [0.2, 0.16, 0.16], fogDensity: 0.0045,
    sunDir: [-1, 0.03, 0.25], sunColor: [1.6, 0.72, 0.3], sunSize: 1.3, cloud: [0.35, 0.22, 0.2], cloudCover: 0.35, horizonFog: 0.1,
    amp: 0.07, light: [1.0, 0.6, 0.35], lightIntensity: 1.3, sky: [0.3, 0.35, 0.55], ground: [0.08, 0.06, 0.05], hemi: 0.55,
    deep: [0.008, 0.02, 0.04], sss: [0.02, 0.06, 0.07],
  },
  moonCalm: { // night, glassy water, moon
    zenith: [0.006, 0.012, 0.03], horizon: [0.03, 0.05, 0.08], fog: [0.025, 0.035, 0.05], fogDensity: 0.006,
    sunDir: [0.35, 0.32, -0.85], sunColor: [0.55, 0.65, 0.85], sunSize: 3.5, cloud: [0.03, 0.04, 0.06], cloudCover: 0.3, horizonFog: 0.15,
    amp: 0.06, light: [0.45, 0.55, 0.8], lightIntensity: 0.45, sky: [0.15, 0.2, 0.35], ground: [0.01, 0.01, 0.02], hemi: 0.3,
    deep: [0.003, 0.008, 0.016], sss: [0.0, 0.02, 0.03],
  },
  fogNight: {
    zenith: [0.012, 0.018, 0.03], horizon: [0.06, 0.075, 0.095], fog: [0.06, 0.075, 0.09], fogDensity: 0.022,
    sunDir: [0.5, 0.35, -1], sunColor: [0.25, 0.3, 0.4], sunSize: 1.2, cloud: [0.06, 0.07, 0.09], cloudCover: 0.6, horizonFog: 0.3,
    amp: 0.14, light: [0.4, 0.5, 0.7], lightIntensity: 0.25, sky: [0.2, 0.25, 0.35], ground: [0.02, 0.02, 0.03], hemi: 0.3,
    deep: [0.004, 0.01, 0.016], sss: [0.0, 0.02, 0.03],
  },
};

function mug() {
  const g = new THREE.Group();
  const m = std({ color: 0x6e4c30, roughness: 0.45 });
  const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.048, 0.11, 14, 1, true), m);
  cup.material = std({ color: 0x6e4c30, roughness: 0.45, side: THREE.DoubleSide });
  const bottom = new THREE.Mesh(new THREE.CircleGeometry(0.048, 14), m); bottom.rotation.x = -Math.PI / 2; bottom.position.y = -0.055;
  const coffee = new THREE.Mesh(new THREE.CircleGeometry(0.05, 14), std({ color: 0x1c0e05, roughness: 0.15 })); coffee.rotation.x = -Math.PI / 2; coffee.position.y = 0.035;
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.035, 0.01, 6, 12, Math.PI), m); handle.rotation.z = -Math.PI / 2; handle.position.x = 0.055;
  g.add(cup, bottom, coffee, handle);
  g.userData.coffee = coffee;
  return g;
}

// ===================================================================== harbour
export function buildHarbor() {
  const S = exterior();
  const { scene } = S;
  const rnd = mulberry32(1718);
  const pierWood = std({ map: woodTexture({ seed: 51, base: [104, 84, 64], planks: 14, dirt: 0.8 }), roughness: 0.9 });
  const postMat = std({ color: 0x2e241a, roughness: 0.9 });
  // main pier along x at z = 0
  const pier = shadowed(new THREE.Mesh(new THREE.BoxGeometry(110, 0.3, 6), pierWood));
  pier.position.set(-15, 1.65, 0); scene.add(pier);
  const spur = shadowed(new THREE.Mesh(new THREE.BoxGeometry(5, 0.3, 40), pierWood));
  spur.position.set(32, 1.65, 20); scene.add(spur);
  const postGeo = new THREE.CylinderGeometry(0.22, 0.26, 9, 7);
  const posts = new THREE.InstancedMesh(postGeo, postMat, 80);
  posts.castShadow = true;
  const m4 = new THREE.Matrix4(); let n = 0;
  for (let x = -70; x <= 40; x += 4) for (const z of [-2.9, 2.9]) { m4.makeTranslation(x, -2.95 + ((x / 4) % 3 === 0 ? 0.7 : 0), z); posts.setMatrixAt(n++, m4); }
  for (let z = 4; z < 40; z += 5) for (const x of [29.6, 34.4]) { m4.makeTranslation(x, -2.1, z); posts.setMatrixAt(n++, m4); }
  posts.count = n; scene.add(posts);
  // shore & town
  const land = shadowed(new THREE.Mesh(new THREE.BoxGeometry(600, 8, 300), std({ color: 0x4a4436, roughness: 1 })), false, true);
  land.position.set(0, -2.6, 188); scene.add(land);
  const wallMats = [0xb8ab92, 0xa28d6c, 0x8c7a62, 0xc2b8a2, 0x7d6a55].map((c) => std({ color: c, roughness: 0.95 }));
  const roofMats = [0x5a2a1e, 0x4a3326, 0x3b2a22].map((c) => std({ color: c, roughness: 0.9 }));
  const winMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.0, 0.6, 0.25).multiplyScalar(1.5) });
  const darkWin = std({ color: 0x15110d });
  for (let k = 0; k < 46; k++) {
    const w = 6 + rnd() * 8, h = 5 + rnd() * 8, d = 6 + rnd() * 6;
    const x = -150 + k * 7 + rnd() * 4, z = 50 + rnd() * 50 + (k % 3) * 8;
    const b = shadowed(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallMats[k % 5]));
    b.position.set(x, 1.4 + h / 2, z); scene.add(b);
    const rr = (d / Math.sqrt(3)) * 1.12;
    const roof = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(rr, rr, w * 1.04, 3, 1), roofMats[k % 3]));
    roof.geometry.rotateZ(Math.PI / 2); roof.geometry.rotateX(-Math.PI / 2);
    roof.scale.set(1, 0.6, 1); roof.position.set(x, 1.4 + h + 0.3 * rr, z); scene.add(roof);
    for (let wi = 0; wi < 3; wi++) {
      const win = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 1.2), rnd() < 0.25 ? winMat : darkWin);
      win.rotation.y = Math.PI; win.position.set(x - w / 3 + wi * w / 3, 1.4 + h * 0.6, z - d / 2 - 0.02); scene.add(win);
    }
  }
  // fort tower
  const stone = std({ color: 0x6f6a60, roughness: 1 });
  const tower = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(6, 7, 22, 16), stone)); tower.position.set(-95, 12, 42); scene.add(tower);
  for (let k = 0; k < 12; k++) {
    const cr = shadowed(new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.6, 1.6), stone));
    const a = (k / 12) * Math.PI * 2; cr.position.set(-95 + Math.cos(a) * 6, 23.6, 42 + Math.sin(a) * 6); scene.add(cr);
  }
  const wall = shadowed(new THREE.Mesh(new THREE.BoxGeometry(60, 6, 4), stone)); wall.position.set(-125, 4, 38); scene.add(wall);
  // pier clutter
  const crateMat = std({ map: woodTexture({ seed: 61, base: [120, 90, 58], planks: 4, vertical: true }), roughness: 0.9 });
  for (let k = 0; k < 14; k++) {
    const isBarrel = k % 3 === 0;
    const g = isBarrel ? new THREE.CylinderGeometry(0.4, 0.4, 0.95, 12) : new THREE.BoxGeometry(0.9, 0.8, 0.9);
    const o = shadowed(new THREE.Mesh(g, crateMat));
    o.position.set(-40 + k * 5.5 + rnd() * 2, 1.8 + (isBarrel ? 0.47 : 0.4), 1.2 + rnd() * 1.2); o.rotation.y = rnd() * 3;
    if (Math.abs(o.position.x - 10) < 3) o.position.x += 5;
    scene.add(o);
  }
  for (let x = -60; x <= 30; x += 12) {
    const bol = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.6, 8), postMat)); bol.position.set(x, 2.1, -2.5); scene.add(bol);
  }
  // moored small boats
  const boats = [];
  for (const [x, z, h] of [[20, 7, 0.2], [26, 10, -0.3], [-30, 6, 0.1], [36, 30, 1.6]]) {
    const b = buildBoat(); b.lantern.set(0); b.lantern.light && (b.lantern.light.intensity = 0);
    b.group.position.set(x, 0, z); b.group.rotation.y = h; scene.add(b.group); boats.push({ b, x, z, h });
  }
  // dock workers carrying barrels
  const workers = [0x5a4a3a, 0x3a4a5a, 0x6a5a40, 0x4a3a30].map((c, k) => {
    const p = cast(`worker${k + 1}`); void c;
    const barrel = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.7, 12), crateMat));
    barrel.rotation.x = Math.PI / 2; barrel.position.set(0, 0.62, 0.42); p.torso.add(barrel);
    scene.add(p.group); return p;
  });
  // the guards' rowing boat
  const rowboat = buildBoat({ pole: false, rod: false, oars: true }); scene.add(rowboat.group);
  const rowers = [0, 1, 2].map((k) => { const p = cast(`guard${k + 1}`); rowboat.group.add(p.group); return p; });
  // the ship
  const ship = buildShip({ torn: true, lanterns: true, lanternLights: 0 });
  ship.lanterns.forEach((l) => l.set(0));
  scene.add(ship.group);
  // gangplank (pier → ship rail)
  const plank = shadowed(new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.12, 6.5), pierWood)); scene.add(plank);
  // people
  const guards = [
    cast('guard1'), cast('guard2'), cast('guard3'),
  ];
  const inspector = cast('inspector');
  [...guards, inspector].forEach((p) => scene.add(p.group));
  const guardLantern = buildLantern({ intensity: 3, distance: 8 });
  guards[1].arms[1].userData.grip.add(guardLantern.group);
  const theMug = mug(); guards[0].arms[1].userData.grip.add(theMug);
  theMug.position.set(0, -0.02, 0.03);
  const drops = new THREE.InstancedMesh(new THREE.SphereGeometry(0.018, 5, 4), std({ color: 0x24120a, roughness: 0.1 }), 26);
  drops.frustumCulled = false; scene.add(drops);
  const splash = new THREE.Mesh(new THREE.CircleGeometry(1, 20), std({ color: 0x2a1508, roughness: 0.1, transparent: true, opacity: 0.9 }));
  splash.rotation.x = -Math.PI / 2; scene.add(splash);
  return Object.assign(S, { name: 'harbor', workers, rowboat, rowers, ship, plank, guards, inspector, mug: theMug, drops, splash, guardLantern, boats });
}

// ===================================================================== storm (flashback)
export function buildStorm() {
  const S = exterior({ shadow: false });
  const { scene } = S;
  const ship = buildShip({ torn: false, lanterns: true, lanternLights: 4, seed: 5 });
  scene.add(ship.group);
  const crew = [];
  const cols = [0x2a4a6a, 0x6a2a2a, 0x3a5a3a, 0x5a4a2a, 0x2a2a5a, 0x6a5a3a, 0x4a2a4a, 0x2a5a5a];
  for (let k = 0; k < 8; k++) {
    const p = cast(`sailor${k + 1}`); void cols;
    scene.add(p.group); crew.push(p);
  }
  const captain = cast('captain');
  scene.add(captain.group);
  const scope = new THREE.Group();
  const brass = std({ color: 0x9a7a3a, metalness: 0.85, roughness: 0.3 });
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, 0.75, 10), brass); tube.position.y = -0.2; scope.add(tube);
  const lens = new THREE.Mesh(new THREE.CircleGeometry(0.05, 10), new THREE.MeshBasicMaterial({ color: 0x8aa0c0 })); lens.rotation.x = Math.PI / 2; lens.position.y = -0.58; scope.add(lens);
  captain.arms[1].userData.grip.add(scope);
  // rain
  const N = 2600, rp = new Float32Array(N * 6), rnd = mulberry32(9);
  const seeds = Array.from({ length: N }, () => [rnd(), rnd(), rnd(), 0.6 + rnd() * 0.8]);
  const rainGeo = new THREE.BufferGeometry(); rainGeo.setAttribute('position', new THREE.BufferAttribute(rp, 3));
  const rain = new THREE.LineSegments(rainGeo, new THREE.LineBasicMaterial({ color: new THREE.Color(0.5, 0.6, 0.75), transparent: true, opacity: 0.35 }));
  rain.frustumCulled = false; scene.add(rain);
  // lightning bolts
  const bolts = [];
  for (let b = 0; b < 3; b++) {
    const r2 = mulberry32(100 + b), pts = []; let x = 0, y = 260, z = 0;
    while (y > 0) { pts.push(new THREE.Vector3(x, y, z)); x += (r2() - 0.5) * 30; z += (r2() - 0.5) * 20; y -= 12 + r2() * 14; }
    pts.push(new THREE.Vector3(x, -5, z));
    const bm = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.1), 80, 1.2, 4), new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 3.5, 5), fog: false }));
    bm.visible = false; scene.add(bm); bolts.push(bm);
  }
  const flash = new THREE.DirectionalLight(0xbfd0ff, 0); flash.position.set(-50, 120, -80); scene.add(flash);
  // the thing beyond the bow
  const beast = buildCreature(); beast.group.visible = false; scene.add(beast.group);
  // wave crash: droplets in ship-local space
  const DN = 600, drops = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 6, 4), new THREE.MeshStandardMaterial({ color: 0xbfd8e8, roughness: 0.1, transparent: true, opacity: 0.85 }), DN);
  drops.frustumCulled = false; drops.visible = false; ship.group.add(drops);
  const dseed = Array.from({ length: DN }, (_, i) => { const r = mulberry32(900 + i); return [r(), r(), r(), r()]; });
  const sheetMat = new THREE.SpriteMaterial({ map: radialGlowTexture(), color: 0x9fb8c8, transparent: true, depthWrite: false, opacity: 0.0 });
  const sheets = Array.from({ length: 14 }, () => { const s = new THREE.Sprite(sheetMat.clone()); s.visible = false; ship.group.add(s); return s; });
  const blueLight = new THREE.PointLight(0x3a9aff, 0, 60, 1.2); scene.add(blueLight);
  const helmsman = cast('helmsman');
  scene.add(helmsman.group);
  const m4c = new THREE.Matrix4();
  function crash(t, t0, x0, deckY) {
    const a = t - t0, on = a > 0 && a < 2.4;
    drops.visible = on; sheets.forEach((s) => (s.visible = on));
    if (!on) return;
    for (let i = 0; i < DN; i++) {
      const [r1, r2, r3, r4] = dseed[i];
      const tt = a - r4 * 0.35; if (tt < 0) { m4c.makeScale(0, 0, 0); drops.setMatrixAt(i, m4c); continue; }
      const vx = (r1 - 0.5) * 4, vy = 5 + r2 * 6, vz = -(3 + r3 * 6);
      const y = deckY + 1.5 + vy * tt - 4.9 * tt * tt;
      const sc = (0.04 + r3 * 0.1) * (y < deckY ? 0 : 1) * Math.max(0, 1 - tt / 2);
      m4c.makeScale(sc, sc * 1.6, sc).setPosition(x0 + (r1 - 0.5) * 9 + vx * tt, Math.max(y, deckY), 4.2 + vz * tt);
      drops.setMatrixAt(i, m4c);
    }
    drops.instanceMatrix.needsUpdate = true;
    sheets.forEach((s, k) => {
      const tt = a - k * 0.04, r = mulberry32(k + 5)();
      s.position.set(x0 + (k / 14 - 0.5) * 10, deckY + 1.2 + 3.5 * Math.sin(Math.min(1, tt / 1.0) * Math.PI) * (0.6 + r * 0.6), 4.3 - tt * 5);
      s.scale.setScalar(1.6 + tt * 1.5); s.material.opacity = 0.14 * Math.max(0, Math.sin(Math.min(1, tt / 1.6) * Math.PI));
    });
  }
  return Object.assign(S, {
    name: 'storm', ship, crew, captain, scope, rain, bolts, flash, beast, crash, helmsman, blueLight,
    updateRain(cam, t, wind = 0.35) {
      const p = rainGeo.attributes.position.array, c = cam.position;
      for (let i = 0; i < N; i++) {
        const [a, b, d, sp] = seeds[i];
        const y = c.y + 18 - ((b * 36 + t * 22 * sp) % 36);
        const x = c.x + (a - 0.5) * 50 + (y - c.y) * wind, z = c.z + (d - 0.5) * 50;
        p[i * 6] = x; p[i * 6 + 1] = y; p[i * 6 + 2] = z;
        p[i * 6 + 3] = x - wind * 1.4; p[i * 6 + 4] = y - 1.4; p[i * 6 + 5] = z;
      }
      rainGeo.attributes.position.needsUpdate = true;
    },
  });
}

// ===================================================================== underwater
export function buildUnderwater() {
  const scene = new THREE.Scene();
  const U = makeEnvUniforms();
  const ocean = createOcean(U); scene.add(ocean);
  scene.background = new THREE.Color(0.0, 0.012, 0.022);
  scene.fog = new THREE.FogExp2(new THREE.Color(0.0, 0.015, 0.028), 0.016);
  U.uUnderFog.value.setRGB(0.0, 0.015, 0.028);
  U.uZenith.value.setRGB(0.08, 0.14, 0.2); U.uSunColor.value.setRGB(0.1, 0.12, 0.16);
  U.uAmp.value = 1.7;
  const hemi = new THREE.HemisphereLight(0x4a7090, 0x000000, 0.6); scene.add(hemi);
  const top = new THREE.DirectionalLight(0x6a8aa8, 0.5); top.position.set(0, 50, 0); scene.add(top);
  const ship = buildShip({ torn: false, lanterns: false, seed: 5 });
  scene.add(ship.group);
  const beast = buildCreature(); scene.add(beast.group);
  const beastLight = new THREE.PointLight(0x3aa0ff, 0, 80, 1.2); beast.group.add(beastLight); beastLight.position.set(0, 8, 0);
  // light shafts
  const shafts = [];
  const sm = new THREE.MeshBasicMaterial({ map: beamTexture(), color: new THREE.Color(0.08, 0.14, 0.2), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
  for (let k = 0; k < 10; k++) {
    const s = new THREE.Mesh(new THREE.PlaneGeometry(4 + (k % 3) * 2, 60), sm);
    s.position.set(-40 + k * 9, -26, -10 + (k % 4) * 8); s.rotation.set(0, k * 0.7, 0.25); scene.add(s); shafts.push(s);
  }
  // marine snow
  const N = 1500, pp = new Float32Array(N * 3), rnd = mulberry32(3);
  for (let i = 0; i < N; i++) { pp[i * 3] = (rnd() - 0.5) * 120; pp[i * 3 + 1] = -rnd() * 40; pp[i * 3 + 2] = (rnd() - 0.5) * 120; }
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pp, 3));
  const snow = new THREE.Points(pg, new THREE.PointsMaterial({ color: 0x5a7a90, size: 0.12, transparent: true, opacity: 0.7 }));
  scene.add(snow);
  return { name: 'under', scene, U, ocean, ship, beast, beastLight, shafts, snow, hemi };
}

// ===================================================================== fog night (years later)
export function buildFogNight() {
  const S = exterior({ shadow: false });
  const boat = buildBoat(); S.scene.add(boat.group);
  const fisher = cast('fisherman');
  boat.group.add(fisher.group);
  const ghost = buildShip({ torn: true, lanterns: false, seed: 3 });
  S.scene.add(ghost.group);
  return Object.assign(S, { name: 'fog', boat, fisher, ghost });
}

// ===================================================================== interior
export function buildInterior() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0, 0, 0);
  scene.fog = new THREE.FogExp2(0x0a0705, 0.03);
  const rnd = mulberry32(47);
  const wallTex = woodTexture({ seed: 71, base: [96, 66, 42], planks: 9, dirt: 0.6 });
  const wallMat = std({ map: wallTex, roughness: 0.85 });
  const floorTex = woodTexture({ seed: 72, base: [104, 76, 50], planks: 8, dirt: 0.8 }).clone(); floorTex.needsUpdate = true; floorTex.repeat.set(2, 3);
  const floorMat = std({ map: floorTex, roughness: 0.9 });
  const beamMat = std({ color: 0x2c1e12, roughness: 0.9 });
  const H = 2.75;
  // shell: galley z 0..9, cabin z -8..0, x -4..4
  const floor = shadowed(new THREE.Mesh(new THREE.PlaneGeometry(8, 17), floorMat), false, true); floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0, 0.5); scene.add(floor);
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(8, 17), wallMat); ceil.rotation.x = Math.PI / 2; ceil.position.set(0, H, 0.5); scene.add(ceil);
  for (const s of [-1, 1]) {
    const w = shadowed(new THREE.Mesh(new THREE.PlaneGeometry(17, H), wallMat), false, true); w.rotation.y = -s * Math.PI / 2; w.position.set(s * 4, H / 2, 0.5); scene.add(w);
  }
  const endWall = new THREE.Mesh(new THREE.PlaneGeometry(8, H), wallMat); endWall.rotation.y = Math.PI; endWall.position.set(0, H / 2, 9); scene.add(endWall);
  for (let z = -7.5; z <= 9; z += 1.4) { const b = new THREE.Mesh(new THREE.BoxGeometry(8, 0.2, 0.22), beamMat); b.position.set(0, H - 0.1, z); scene.add(b); }
  // partition with doorway at x=0 (door 1.2 x 2.1)
  for (const s of [-1, 1]) { const p = shadowed(new THREE.Mesh(new THREE.BoxGeometry(3.4, H, 0.18), wallMat)); p.position.set(s * 2.3, H / 2, 0); scene.add(p); }
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(1.2, H - 2.1, 0.18), wallMat); lintel.position.set(0, 2.1 + (H - 2.1) / 2, 0); scene.add(lintel);
  const doorPivot = new THREE.Group(); doorPivot.position.set(-0.6, 0, 0); scene.add(doorPivot);
  const doorMat = std({ map: woodTexture({ seed: 73, base: [70, 46, 28], planks: 5, vertical: true }), roughness: 0.8 });
  const door = shadowed(new THREE.Mesh(new THREE.BoxGeometry(1.2, 2.1, 0.08), doorMat)); door.position.set(0.6, 1.05, 0); doorPivot.add(door);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), std({ color: 0x8a6a30, metalness: 0.8, roughness: 0.3 })); knob.position.set(1.05, 1.0, 0.07); doorPivot.add(knob);
  // stern windows on the cabin's back wall (z = -8)
  const back = new THREE.Group(); scene.add(back);
  const paneMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.2, 1.1, 0.95).multiplyScalar(1.4) });
  const sill = new THREE.Mesh(new THREE.BoxGeometry(8, 1.0, 0.2), wallMat); sill.position.set(0, 0.5, -8); back.add(sill);
  const topw = new THREE.Mesh(new THREE.BoxGeometry(8, 0.6, 0.2), wallMat); topw.position.set(0, H - 0.3, -8); back.add(topw);
  for (let k = -3; k <= 3; k++) {
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 1.15), paneMat); pane.position.set(k * 1.1, 1.62, -8.05); back.add(pane);
    const mull = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.2, 0.12), beamMat); mull.position.set(k * 1.1 + 0.55, 1.62, -7.98); back.add(mull);
    const cross = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.06, 0.1), beamMat); cross.position.set(k * 1.1, 1.62, -7.98); back.add(cross);
  }
  const windowLight = new THREE.SpotLight(0xdfe6f0, 60, 18, 0.9, 0.6, 1.2);
  windowLight.position.set(0, 2.2, -9.5); windowLight.target.position.set(0, 0, -2); windowLight.castShadow = true;
  windowLight.shadow.mapSize.set(1024, 1024); windowLight.shadow.bias = -0.001;
  scene.add(windowLight, windowLight.target);
  const shaftMat = new THREE.MeshBasicMaterial({ map: beamTexture(), color: new THREE.Color(0.22, 0.24, 0.26), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
  const shafts = [];
  for (let k = -2; k <= 2; k++) {
    const s = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 6), shaftMat); s.position.set(k * 1.3, 1.1, -5.2); s.rotation.set(-1.05, 0, 0); scene.add(s); shafts.push(s);
  }
  // portholes in galley
  const portMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.9, 0.95, 1.0).multiplyScalar(0.7) });
  for (const z of [2.5, 6.5]) for (const s of [-1, 1]) {
    const p = new THREE.Mesh(new THREE.CircleGeometry(0.22, 16), portMat); p.rotation.y = -s * Math.PI / 2; p.position.set(s * 3.98, 1.7, z); scene.add(p);
  }
  scene.add(new THREE.HemisphereLight(0x6a6050, 0x1a120a, 0.25));

  // galley table + dinner
  const tableMat = std({ map: woodTexture({ seed: 74, base: [110, 72, 40], planks: 4 }), roughness: 0.6 });
  const table = new THREE.Group(); table.position.set(0, 0, 5.2); scene.add(table);
  const top = shadowed(new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.08, 3.4), tableMat)); top.position.y = 0.8; table.add(top);
  for (const x of [-0.55, 0.55]) for (const z of [-1.5, 1.5]) { const l = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.8, 0.09), tableMat)); l.position.set(x, 0.4, z); table.add(l); }
  const pewter = std({ color: 0x8a8a86, metalness: 0.6, roughness: 0.4 });
  const foodMats = { bread: std({ color: 0xb07a3a }), meat: std({ color: 0x6a3018, roughness: 0.5 }), apple: std({ color: 0x8a1a12, roughness: 0.4 }), cheese: std({ color: 0xd8b050 }), wine: std({ color: 0x3a0508, roughness: 0.1 }) };
  const seats = [[-0.35, -1.1], [0.35, -1.1], [-0.35, 0], [0.35, 0], [-0.35, 1.1], [0.35, 1.1]];
  seats.forEach(([x, z], k) => {
    const plate = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.13, 0.025, 18), pewter)); plate.position.set(x, 0.855, z); table.add(plate);
    const f = rnd();
    if (f < 0.4) { const m = shadowed(new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), foodMats.meat)); m.scale.set(1.2, 0.6, 0.9); m.position.set(x, 0.9, z); table.add(m); const bone = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.12, 5), std({ color: 0xe0d8c0 })); bone.rotation.z = 1.3; bone.position.set(x + 0.09, 0.91, z); table.add(bone); }
    else if (f < 0.7) { const b = shadowed(new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), foodMats.bread)); b.scale.set(1.5, 0.7, 0.9); b.position.set(x, 0.9, z); table.add(b); }
    else { const c = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.06, 3), foodMats.cheese)); c.position.set(x, 0.9, z); table.add(c); }
    const mugM = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.05, 0.13, 10), pewter)); mugM.position.set(x + (x < 0 ? -0.18 : 0.18) * 0.8, 0.91, z + 0.2); table.add(mugM);
    const knife = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.006, 0.18), pewter); knife.position.set(x + (x < 0 ? 0.2 : -0.2), 0.848, z); knife.rotation.y = rnd() * 0.4; table.add(knife);
  });
  for (let k = 0; k < 5; k++) { const a = shadowed(new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), foodMats.apple)); a.position.set((rnd() - 0.5) * 0.3, 0.885, -0.5 + rnd() * 1.0); table.add(a); }
  const bottle = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.26, 10), std({ color: 0x1a2a12, roughness: 0.15, metalness: 0.2 }))); bottle.position.set(0.05, 0.97, 0.55); table.add(bottle);
  const spilled = new THREE.Mesh(new THREE.CircleGeometry(0.12, 16), foodMats.wine); spilled.rotation.x = -Math.PI / 2; spilled.position.set(-0.1, 0.842, 0.4); spilled.scale.set(1.4, 0.8, 1); table.add(spilled);
  const tippedGoblet = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.02, 0.12, 10), pewter)); tippedGoblet.rotation.z = Math.PI / 2; tippedGoblet.position.set(-0.03, 0.875, 0.33); table.add(tippedGoblet);
  const candles = [];
  for (const z of [-0.8, 0.25, 1.3]) {
    const c = buildCandle(0.22 + rnd() * 0.1); c.group.position.set(0, 0.84, z); table.add(c.group);
    candles.push(c);
  }
  const candleLights = [0, 2].map((i) => { const L = new THREE.PointLight(0xffa050, 2.2, 7, 1.5); L.position.set(0, 1.25, candles[i].group.position.z); table.add(L); return L; });
  // chairs/benches
  const chairs = [];
  const mkChair = () => {
    const g = new THREE.Group();
    const seat = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.05, 0.45), tableMat)); seat.position.y = 0.46; g.add(seat);
    for (const x of [-0.19, 0.19]) for (const z of [-0.19, 0.19]) { const l = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.46, 0.05), tableMat)); l.position.set(x, 0.23, z); g.add(l); }
    const backr = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.55, 0.05), tableMat)); backr.position.set(0, 0.76, -0.2); g.add(backr);
    return g;
  };
  seats.forEach(([x, z], k) => { const c = mkChair(); c.position.set(x * 3.1, 0, 5.2 + z); c.rotation.y = x < 0 ? Math.PI / 2 : -Math.PI / 2; c.rotation.y += (rnd() - 0.5) * 0.5; scene.add(c); });
  // head-of-table chair that swings (pivot at back legs)
  const swingPivot = new THREE.Group(); swingPivot.position.set(0, 0, 3.05); scene.add(swingPivot);
  const swingChair = mkChair(); swingChair.position.set(0, 0, 0.19); swingPivot.add(swingChair);
  swingPivot.rotation.y = 0.15;
  // hanging lantern over table
  const hang = buildLantern({ intensity: 3.5, distance: 9 });
  hang.group.position.set(0, H - 0.2, 5.2); scene.add(hang.group);
  const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.3, 4), std({ color: 0x111111 })); chain.position.y = 0.1; hang.pivot.add(chain);
  // galley clutter
  for (let k = 0; k < 6; k++) {
    const b = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.9, 12), std({ map: woodTexture({ seed: 21, base: [100, 70, 42], planks: 5, vertical: true }) })));
    b.position.set((k % 2 ? 1 : -1) * 3.5, 0.45, 7.5 + (k >> 1) * 0.5 - 1); scene.add(b);
  }

  // cabin: desk, compass, letter, maps
  const desk = new THREE.Group(); desk.position.set(0, 0, -5.4); scene.add(desk);
  const dtop = shadowed(new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.08, 1.1), tableMat)); dtop.position.y = 0.82; desk.add(dtop);
  const dbody = shadowed(new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.78, 1.0), std({ map: woodTexture({ seed: 75, base: [70, 40, 22], planks: 4, vertical: true }) }))); dbody.position.y = 0.39; desk.add(dbody);
  // the captain's journal (open), with one turnable page
  const journal = new THREE.Group(); journal.position.set(0.02, 0.862, 0.06); journal.rotation.y = 0.06; desk.add(journal);
  const leather = std({ color: 0x3a1f12, roughness: 0.7 });
  const coverL = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.255, 0.012, 0.335), leather)); coverL.position.set(-0.125, 0.0, 0); journal.add(coverL);
  const coverR = coverL.clone(); coverR.position.x = 0.125; journal.add(coverR);
  const stack = (x) => { const s = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.235, 0.02, 0.315), std({ color: 0xd8c49a, roughness: 0.9 }))); s.position.set(x, 0.016, 0); journal.add(s); };
  stack(-0.122); stack(0.122);
  const pageGeo = new THREE.PlaneGeometry(0.23, 0.31); pageGeo.rotateX(-Math.PI / 2);
  const pageMat = (k) => std({ map: journalPageTexture(k), roughness: 0.92 });
  const leftPage = new THREE.Mesh(pageGeo, pageMat('early1')); leftPage.position.set(-0.12, 0.0275, 0); journal.add(leftPage);
  const rightPage = new THREE.Mesh(pageGeo, pageMat('late2')); rightPage.position.set(0.12, 0.0275, 0); journal.add(rightPage);
  const turnPivot = new THREE.Group(); turnPivot.position.y = 0.029; journal.add(turnPivot);
  const tFront = new THREE.Mesh(pageGeo, pageMat('early2')); tFront.position.x = 0.12; turnPivot.add(tFront);
  const backGeo = pageGeo.clone(); backGeo.rotateZ(Math.PI); // face down, readable once flipped
  const tBack = new THREE.Mesh(backGeo, pageMat('late1')); tBack.position.x = 0.12; tBack.position.y = -0.0005; turnPivot.add(tBack);
  const lateLeft = pageMat('late1'), earlyLeft = leftPage.material;
  // folded letter with a black wax seal; top half hinges open
  const letter = new THREE.Group(); letter.position.set(0.5, 0.864, 0.12); letter.rotation.y = -0.12; desk.add(letter);
  const ltex = repeatedLetterTexture();
  const halfGeo = (top) => { const g = new THREE.PlaneGeometry(0.34, 0.225); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setY(i, top ? 0.5 + uv.getY(i) * 0.5 : uv.getY(i) * 0.5); g.rotateX(-Math.PI / 2); return g; };
  const lowerGeo = halfGeo(false); lowerGeo.translate(0, 0, 0.1125);
  const lower = shadowed(new THREE.Mesh(lowerGeo, std({ map: ltex, roughness: 0.9, side: THREE.DoubleSide })), false, true); letter.add(lower);
  const hinge = new THREE.Group(); letter.add(hinge);
  const upperGeo = halfGeo(true); upperGeo.translate(0, 0, -0.1125);
  const upper = shadowed(new THREE.Mesh(upperGeo, std({ map: ltex, roughness: 0.9 })), true, true); hinge.add(upper);
  const upperBackGeo = new THREE.PlaneGeometry(0.34, 0.225); upperBackGeo.rotateX(Math.PI / 2); upperBackGeo.translate(0, -0.0008, -0.1125);
  const upperBack = new THREE.Mesh(upperBackGeo, std({ color: 0xcdb48a, roughness: 0.95 })); hinge.add(upperBack);
  const sealMat = std({ color: 0x050505, roughness: 0.25, metalness: 0.1 });
  const seal = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 0.012, 9), sealMat)); seal.position.set(0, -0.007, -0.2); hinge.add(seal);
  const compass = new THREE.Group(); compass.position.set(-0.6, 0.86, 0.05); desk.add(compass);
  const ring = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.17, 0.05, 28, 1, true), std({ color: 0xa07a30, metalness: 0.9, roughness: 0.25, side: THREE.DoubleSide }))); ring.position.y = 0.025; compass.add(ring);
  const face = new THREE.Mesh(new THREE.CircleGeometry(0.155, 32), std({ map: compassTexture(), roughness: 0.6 })); face.rotation.x = -Math.PI / 2; face.position.y = 0.012; compass.add(face);
  const needle = new THREE.Group(); needle.position.y = 0.03; compass.add(needle);
  const nN = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.13, 4), std({ color: 0x9a1a10, metalness: 0.4, roughness: 0.4 })); nN.rotation.x = -Math.PI / 2; nN.position.z = -0.065; needle.add(nN);
  const nS = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.13, 4), std({ color: 0x181818, metalness: 0.6, roughness: 0.4 })); nS.rotation.x = Math.PI / 2; nS.position.z = 0.065; needle.add(nS);
  const pin = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 6), std({ color: 0xc0a050, metalness: 0.9, roughness: 0.2 })); pin.position.y = 0.005; needle.add(pin);
  const glass = new THREE.Mesh(new THREE.CircleGeometry(0.16, 28), new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.08, roughness: 0.05, metalness: 0.5 })); glass.rotation.x = -Math.PI / 2; glass.position.y = 0.05; compass.add(glass);
  const deskCandle = buildCandle(0.18); deskCandle.group.position.set(0.75, 0.86, -0.25); desk.add(deskCandle.group);
  const deskLight = new THREE.PointLight(0xffa050, 1.6, 5, 1.5); deskLight.position.set(0.75, 1.2, -0.25); desk.add(deskLight);
  const inkwell = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.07, 10), std({ color: 0x101010, roughness: 0.1 })); inkwell.position.set(0.88, 0.895, 0.32); desk.add(inkwell);
  const quill = new THREE.Mesh(new THREE.ConeGeometry(0.02, 0.32, 4), std({ color: 0xe8e0d0 })); quill.rotation.set(0.5, 0, -0.9); quill.position.set(0.93, 0.98, 0.32); desk.add(quill);
  for (let k = 0; k < 3; k++) { const bk = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.07, 0.22), std({ color: [0x4a1a10, 0x1a2a1a, 0x3a2a10][k] }))); bk.position.set(-0.85, 0.895 + k * 0.07, -0.35); bk.rotation.y = k * 0.2; desk.add(bk); }
  const captChair = mkChair(); captChair.position.set(0.3, 0, -6.4); captChair.rotation.y = 0.4; scene.add(captChair);
  // maps on walls
  const maps = [];
  const mapSpots = [[-3.97, 1.5, -2.0, Math.PI / 2, 1.5], [-3.97, 1.4, -4.4, Math.PI / 2, 1.2], [-3.97, 1.6, -6.4, Math.PI / 2, 1.0], [3.97, 1.5, -6.0, -Math.PI / 2, 1.3], [-1.9, 1.5, -0.1, Math.PI, 1.1], [2.3, 1.6, -0.1, Math.PI, 0.9], [3.97, 1.5, -1.0, -Math.PI / 2, 0.9]];
  mapSpots.forEach(([x, y, z, ry, s], k) => {
    const m = shadowed(new THREE.Mesh(new THREE.PlaneGeometry(s * 1.33, s), std({ map: mapTexture(k + 1), roughness: 0.9 })), false, true);
    m.position.set(x, y, z); m.rotation.y = ry; m.rotation.z = (rnd() - 0.5) * 0.06; scene.add(m); maps.push(m);
  });
  // footprints: 47 sets converge on the middle of the cabin and stop
  const fp = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.13, 0.28), new THREE.MeshLambertMaterial({ map: footprintTexture(), color: 0x5a4a38, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), 47 * 12);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), sc = new THREE.Vector3(1, 1, 1);
  let n = 0;
  const center = new THREE.Vector3(0, 0, -3.0);
  const fr = mulberry32(4747);
  for (let s = 0; s < 47; s++) {
    const start = new THREE.Vector3((fr() - 0.5) * 0.9, 0, 3.0 + fr() * 1.5);
    const end = new THREE.Vector3(center.x + (fr() - 0.5) * 1.3, 0, center.z + (fr() - 0.5) * 1.1);
    const steps = 10 + Math.floor(fr() * 3);
    for (let k = 0; k < steps; k++) {
      const a = k / (steps - 1);
      v.lerpVectors(start, end, a);
      const dir = Math.atan2(end.x - start.x, end.z - start.z) + Math.PI;
      const side = k % 2 ? 1 : -1;
      v.x += Math.cos(dir) * 0.1 * side; v.z -= Math.sin(dir) * 0.1 * side;
      v.y = 0.003 + (n % 7) * 0.0003;
      e.set(-Math.PI / 2, 0, dir + (fr() - 0.5) * 0.3); q.setFromEuler(e);
      const ss = 0.9 + fr() * 0.2; sc.set(ss, ss, 1);
      m4.compose(v, q, sc); fp.setMatrixAt(n++, m4);
    }
  }
  fp.count = n; scene.add(fp);
  const symbol = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.5), new THREE.MeshStandardMaterial({ map: symbolTexture(), transparent: true, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -2 }));
  symbol.position.set(3.97, 1.35, -3.3); symbol.rotation.y = -Math.PI / 2; scene.add(symbol);
  // dust motes
  const D = 500, dp = new Float32Array(D * 3), dr = mulberry32(8);
  const dseed = Array.from({ length: D }, () => [dr() * 8 - 4, dr() * H, dr() * 16 - 7.5]);
  const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.BufferAttribute(dp, 3));
  const dust = new THREE.Points(dg, new THREE.PointsMaterial({ color: 0xbfae90, size: 0.012, transparent: true, opacity: 0.8 }));
  dust.frustumCulled = false; scene.add(dust);
  // treasure chest in the galley corner
  const chest = new THREE.Group(); chest.position.set(-2.7, 0, 8.25); chest.rotation.y = 0.5; scene.add(chest);
  const chestWood = std({ map: woodTexture({ seed: 91, base: [90, 52, 28], planks: 3 }), roughness: 0.7 });
  const ironB = std({ color: 0x2a2622, metalness: 0.7, roughness: 0.4 });
  const cBody = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.5, 0.56), chestWood)); cBody.position.y = 0.25; chest.add(cBody);
  for (const x of [-0.3, 0.3]) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.52, 0.58), ironB); b.position.set(x, 0.25, 0); chest.add(b); }
  const lidPivot = new THREE.Group(); lidPivot.position.set(0, 0.5, -0.28); chest.add(lidPivot);
  const lid = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.9, 12, 1, false, 0, Math.PI), chestWood)); lid.rotation.z = Math.PI / 2; lid.rotation.y = Math.PI / 2; lid.position.z = 0.28; lid.scale.set(1, 1, 0.55); lidPivot.add(lid);
  lidPivot.rotation.x = -1.9;
  const gold = std({ color: 0xd4a043, metalness: 1.0, roughness: 0.25 });
  const coins = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.03, 0.03, 0.006, 12), gold, 420);
  { const cr = mulberry32(55), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e3 = new THREE.Euler();
    for (let i = 0; i < 420; i++) {
      let x, y, z;
      if (i < 340) { x = (cr() - 0.5) * 0.82; z = (cr() - 0.5) * 0.48; y = 0.42 + 0.14 * (1 - (x / 0.45) ** 2) * (1 - (z / 0.26) ** 2) + cr() * 0.04; }
      else { const a = cr() * 6.28, r = 0.5 + cr() * 0.5; x = Math.cos(a) * r; z = 0.35 + Math.abs(Math.sin(a)) * r * 0.6; y = 0.004 + cr() * 0.01; }
      e3.set((cr() - 0.5) * 1.2, cr() * 6, (cr() - 0.5) * 1.2); q.setFromEuler(e3);
      m.compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(1, 1, 1)); coins.setMatrixAt(i, m);
    } }
  coins.castShadow = true; chest.add(coins);
  const glints = [];
  for (let k = 0; k < 10; k++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: radialGlowTexture(), color: 0xffe0a0, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); const cr = mulberry32(300 + k); s.position.set((cr() - 0.5) * 0.7, 0.55 + cr() * 0.05, (cr() - 0.5) * 0.4); s.scale.setScalar(0.05); chest.add(s); glints.push(s); }
  const chestLight = new THREE.PointLight(0xffa850, 2.0, 4, 1.6); chestLight.position.set(-2.2, 1.3, 7.6); scene.add(chestLight);
  // steam over the warm dinner
  const steam = [];
  const steamMat = new THREE.SpriteMaterial({ map: radialGlowTexture(), color: 0xd8d0c4, transparent: true, depthWrite: false, opacity: 0.12 });
  seats.forEach(([x, z], k) => { if (k % 2) return; for (let j = 0; j < 8; j++) { const s = new THREE.Sprite(steamMat.clone()); s.userData = { x: x, z: 5.2 + z, ph: j / 8 + k * 0.13 }; scene.add(s); steam.push(s); } });
  // hammocks (sleeping quarters) at the galley's far end
  const hammocks = [];
  const hamTex = sailTexture(77, false);
  [[-3.3, 1.75], [-2.45, 1.9], [2.45, 1.85], [3.3, 1.7]].forEach(([x, y], k) => {
    const g = new THREE.PlaneGeometry(0.8, 2.3, 4, 16); const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const u = p.getY(i) / 1.15, v = p.getX(i) / 0.4; p.setZ(i, -0.42 * (1 - u * u) + 0.16 * v * v); p.setX(i, p.getX(i) * (0.55 + 0.45 * (1 - u * u))); }
    g.rotateX(-Math.PI / 2); g.computeVertexNormals();
    const pivot = new THREE.Group(); pivot.position.set(x, y, 7.55); scene.add(pivot);
    const h = shadowed(new THREE.Mesh(g, std({ map: hamTex, side: THREE.DoubleSide, roughness: 1 }))); pivot.add(h);
    const ropes = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints([V3(0, 0.16, -1.15), V3(0, 2.75 - y, -1.6), V3(0, 0.16, 1.15), V3(0, 2.75 - y, 1.6)]), new THREE.LineBasicMaterial({ color: 0x3a2e1e }));
    pivot.add(ropes);
    if (k === 1) { const blanket = new THREE.Mesh(new THREE.SphereGeometry(0.3, 10, 6), std({ color: 0x5a4a3a, roughness: 1 })); blanket.scale.set(0.9, 0.25, 1.8); blanket.position.y = -0.3; pivot.add(blanket); }
    hammocks.push(pivot);
  });
  // investigators (present-day)
  const guard = cast('guard1');
  scene.add(guard.group);
  const guardLantern = buildLantern({ intensity: 3.5, distance: 7 });
  guard.arms[1].userData.grip.add(guardLantern.group);
  return {
    name: 'interior', scene, chest, lidPivot, glints, steam, hammocks, journal, turnPivot, leftPage, lateLeft, earlyLeft, letter, hinge, doorPivot, candles, candleLights, swingPivot, hang, compass, needle, letter, maps, symbol, guard, guardLantern, deskCandle, deskLight, windowLight, shafts, footprints: fp, paneMat,
    turnPage(k) { turnPivot.rotation.z = Math.PI * k; turnPivot.position.y = 0.029 + Math.sin(Math.PI * k) * 0.01; leftPage.material = k > 0.98 ? lateLeft : earlyLeft; },
    unfold(k) { hinge.rotation.x = -Math.PI * (1 - k) * 0.995; },
    update(t) {
      steam.forEach((s) => { const a = (t * 0.35 + s.userData.ph) % 1; s.position.set(s.userData.x + Math.sin(t * 1.3 + s.userData.ph * 9) * 0.04 * a, 0.95 + a * 0.55, s.userData.z + Math.cos(t + s.userData.ph * 7) * 0.03); s.scale.setScalar(0.08 + a * 0.25); s.material.opacity = 0.16 * Math.sin(Math.PI * a); });
      glints.forEach((g, k) => { const f = Math.max(0, Math.sin(t * 2.3 + k * 2.1)) ** 12; g.scale.setScalar(0.02 + 0.09 * f); g.material.opacity = f; });
      hammocks.forEach((h, k) => { h.rotation.z = Math.sin(t * 0.7 + k * 0.4) * 0.08; });
      candles.forEach((c, i) => { const f = c.update(t); if (i === 0) candleLights[0].intensity = 2.2 * f; if (i === 2) candleLights[1].intensity = 2.2 * f; });
      deskLight.intensity = 1.6 * deskCandle.update(t);
      const p = dg.attributes.position.array;
      for (let i = 0; i < D; i++) {
        const [x, y, z] = dseed[i];
        p[i * 3] = x + Math.sin(t * 0.2 + i) * 0.15; p[i * 3 + 1] = (y + t * 0.03 + Math.sin(t * 0.3 + i * 2) * 0.05) % H; p[i * 3 + 2] = z + Math.cos(t * 0.17 + i) * 0.15;
      }
      dg.attributes.position.needsUpdate = true;
    },
  };
}
