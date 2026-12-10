// Ep10 GIANT SQUID sets, added to the Ep7 sea world (the Kestrel, the sky, the ocean): the giant squid's arms (3D,
// tapering tubes with two rows of suckers, built fresh every frame along a path the shot gives, in ship space so they
// ride with the ship; anything under the waterline is hidden by the sea itself) and the round sucker marks the arm
// leaves on the starboard side. Becalmed: the Kestrel sits still at the origin, bow to +x, starboard to +z.
import * as THREE from 'three';
import { buildSea } from '../ep7/sets.js';
import { SHIP, wIn } from '../ep7/ship.js';

const x2u = (x) => x / SHIP.L + 0.5;
const SKIN_TOP = new THREE.Color('#a8283a'), SKIN_MID = new THREE.Color('#cf4a58'), SKIN_UNDER = new THREE.Color('#f2a294'), SPOT = new THREE.Color('#7a1828');

// a squid arm: set(points, o) rebuilds it along a Catmull-Rom curve through the points (ship space), thick at the
// first point and thin at the last. The sucker side is the inside of the curl (o.hint where the arm is straight).
export function makeArm({ N = 72, M = 16, MAXS = 90 } = {}) {
  const V = (N + 1) * (M + 1), pos = new Float32Array(V * 3), col = new Float32Array(V * 3), idx = [];
  for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = i * (M + 1) + j, b = a + M + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const geo = new THREE.BufferGeometry(); geo.setIndex(idx);
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, metalness: 0.0 });
  const mesh = new THREE.Mesh(geo, mat); mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false;
  const sm = new THREE.MeshStandardMaterial({ color: 0xf8e6d8, roughness: 0.5 });
  const suck = new THREE.InstancedMesh(new THREE.TorusGeometry(1, 0.42, 6, 14), sm, MAXS); suck.castShadow = true; suck.frustumCulled = false;
  const group = new THREE.Group(); group.add(mesh, suck);
  const P = [], T = [], Un = [], R = [];
  for (let i = 0; i <= N; i++) { P.push(new THREE.Vector3()); T.push(new THREE.Vector3()); Un.push(new THREE.Vector3()); }
  const tmp = new THREE.Vector3(), b = new THREE.Vector3(), n = new THREE.Vector3(), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), zA = new THREE.Vector3(0, 0, 1), sc = new THREE.Vector3();
  const hash = (i, j) => { const s = Math.sin(i * 12.9898 + j * 78.233) * 43758.5453; return s - Math.floor(s); };
  return { group, mesh, suck,
    set(pts, { r0 = 0.34, tip = 0.025, hint = [0, 0, -1], squeeze = 0, suckers = true, sk = 1, every = 2 } = {}) {   // sk: sucker size, every: spacing (thumbnail arms)
      const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
      for (let i = 0; i <= N; i++) curve.getPointAt(i / N, P[i]);
      for (let i = 0; i <= N; i++) { const a = P[Math.max(0, i - 1)], c = P[Math.min(N, i + 1)]; T[i].subVectors(c, a).normalize(); }
      // the inside of the curl, smoothed, kept on one side, the hint where the arm runs straight
      const H = new THREE.Vector3(...hint).normalize();
      for (let i = 0; i <= N; i++) {
        const a = P[Math.max(0, i - 2)], c = P[Math.min(N, i + 2)]; tmp.copy(a).add(c).addScaledVector(P[i], -2);
        const k = tmp.length(); Un[i].copy(H).multiplyScalar(0.02).addScaledVector(tmp, k > 1e-4 ? 1 / k * Math.min(1, k * 40) : 0);
      }
      for (let pass = 0; pass < 3; pass++) for (let i = 1; i < N; i++) Un[i].add(Un[i - 1]).add(Un[i + 1]).multiplyScalar(1 / 3);
      for (let i = 0; i <= N; i++) { Un[i].addScaledVector(T[i], -Un[i].dot(T[i])); if (Un[i].lengthSq() < 1e-8) Un[i].copy(H).addScaledVector(T[i], -H.dot(T[i])); Un[i].normalize(); if (i && Un[i].dot(Un[i - 1]) < 0) Un[i].negate(); }
      let s = 0;
      for (let i = 0; i <= N; i++) {
        const u = i / N, r = (r0 - tip) * Math.pow(1 - u, 0.85) * (1 - 0.12 * squeeze * Math.sin(u * 30)) + tip;
        R[i] = r; b.crossVectors(T[i], Un[i]).normalize();
        for (let j = 0; j <= M; j++) {
          const th = (j / M) * Math.PI * 2, cs = Math.cos(th), sn = Math.sin(th), v = (i * (M + 1) + j) * 3;
          n.copy(Un[i]).multiplyScalar(cs).addScaledVector(b, sn);
          pos[v] = P[i].x + n.x * r; pos[v + 1] = P[i].y + n.y * r; pos[v + 2] = P[i].z + n.z * r;
          const under = Math.min(1, Math.max(0, (cs + 0.15) / 0.75)), c = SKIN_MID.clone().lerp(SKIN_TOP, Math.max(0, -cs) * 0.9).lerp(SKIN_UNDER, under);
          if (cs < 0.2 && hash(i >> 1, j) > 0.86) c.lerp(SPOT, 0.7);
          col[v] = c.r; col[v + 1] = c.g; col[v + 2] = c.b;
        }
        // two rows of suckers along the inside, smaller toward the tip, none on the thick base (under water anyway)
        if (suckers && i > 6 && i < N - 1 && i % every === 0) for (const side of [-0.5, 0.5]) {
          if (s >= MAXS) break;
          const th = side + (i % (2 * every) === 0 ? 0.08 : -0.08); n.copy(Un[i]).multiplyScalar(Math.cos(th)).addScaledVector(b, Math.sin(th)).normalize();
          const rs = r * 0.3 * sk; q.setFromUnitVectors(zA, n); sc.set(rs, rs, rs * 0.9);
          m4.compose(tmp.copy(P[i]).addScaledVector(n, r * 0.97), q, sc); suck.setMatrixAt(s++, m4);
        }
      }
      suck.count = s; suck.instanceMatrix.needsUpdate = true; suck.visible = suckers && s > 0;
      geo.attributes.position.needsUpdate = true; geo.attributes.color.needsUpdate = true; geo.computeVertexNormals(); geo.computeBoundingSphere();
      return this;
    },
  };
}

// round pale sucker marks on the starboard side (ship space), between the waterline and the rail, from x0 to x1
export function makeMarks(x0 = 1.0, x1 = 4.6) {
  const g = new THREE.Group(), ring = new THREE.RingGeometry(0.05, 0.1, 20), dot = new THREE.CircleGeometry(0.05, 16);
  const mr = new THREE.MeshStandardMaterial({ color: 0xe8d6c4, roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
  const md = new THREE.MeshStandardMaterial({ color: 0x9a6a5a, roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
  const up = new THREE.Vector3(0, 0, 1);
  for (let k = 0, x = x0; x <= x1; x += 0.24, k++) for (const row of [0, 1]) {
    const y = 1.35 + 0.95 * ((x - x0) / (x1 - x0)) + row * 0.24 + 0.05 * Math.sin(k * 1.7), u = x2u(x), z = wIn(u, y);
    const dzdy = (wIn(u, y + 0.02) - wIn(u, y - 0.02)) / 0.04, dzdx = (wIn(x2u(x + 0.05), y) - wIn(x2u(x - 0.05), y)) / 0.1;
    const nrm = new THREE.Vector3(-dzdx, -dzdy, 1).normalize(), s = 0.75 + 0.35 * ((x - x0) / (x1 - x0));
    for (const [geo, mat, off] of [[ring, mr, 0.012], [dot, md, 0.01]]) {
      const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z).addScaledVector(nrm, off); m.quaternion.setFromUnitVectors(up, nrm); m.scale.setScalar(s); g.add(m);
    }
  }
  return g;
}

// the giant squid's head and mantle, for the thumbnail only (Dec 2026, the viewer: 'the squid big, grabbing the ship
// with one arm and the crew with the other'): a long red mantle with the arrowhead fins at the top, the head at the
// bottom with two huge eyes (white, gold iris, black pupil) under angry lids. Origin at the bottom middle, up +y,
// the face toward +z. eyes(look) turns the pupils (look: [x, y] in -1..1, in the eye's own frame).
export function makeSquidHead({ s = 1 } = {}) {
  const g = new THREE.Group();
  const prof = [[0.01, -6], [3.6, -5.6], [4.6, -3.6], [5.15, -1], [5.05, 2.5], [4.6, 4.9], [4.9, 6.4], [5.2, 8.6], [4.95, 11.4], [4.2, 14.2], [2.9, 16.8], [1.3, 18.8], [0.01, 19.6]];
  const line = new THREE.SplineCurve(prof.map(([r, y]) => new THREE.Vector2(r * s, y * s))).getPoints(90);
  const geo = new THREE.LatheGeometry(line, 72), p = geo.attributes.position, col = new Float32Array(p.count * 3);
  const hash = (a, b) => { const v = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return v - Math.floor(v); };
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i) / s, z = p.getZ(i), th = Math.atan2(x, z), front = Math.cos(th);   // front: toward +z
    const c = SKIN_MID.clone().lerp(SKIN_TOP, Math.max(0, -front) * 0.8 + Math.max(0, (y - 12) / 16) * 0.35).lerp(SKIN_UNDER, Math.max(0, front - 0.55) * 0.5 * Math.max(0, 1 - Math.abs(y - 1) / 9));
    // soft round dark spots (smooth bumps, not cells), fewer on the face
    const sp = Math.sin(th * 7.0 + y * 0.9) * Math.sin(y * 1.7 - th * 3.0) * Math.sin(th * 11.0 + 1.3) * Math.cos(y * 0.6 + th * 5.0);
    c.lerp(SPOT, 0.6 * Math.min(1, Math.max(0, (sp - 0.22) / 0.2)) * (front > 0.6 && y < 6 ? 0.3 : 1));
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.computeVertexNormals();
  const skin = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55 });
  const body = new THREE.Mesh(geo, skin); body.castShadow = body.receiveShadow = true; g.add(body);
  // the fins: one flat arrowhead across the top of the mantle
  const fs = new THREE.Shape(); fs.moveTo(0, 21.2); fs.quadraticCurveTo(4.2, 18.0, 7.0, 12.6); fs.quadraticCurveTo(3.4, 12.2, 0, 9.8); fs.quadraticCurveTo(-3.4, 12.2, -7.0, 12.6); fs.quadraticCurveTo(-4.2, 18.0, 0, 21.2);
  const fg = new THREE.ExtrudeGeometry(fs, { depth: 0.7, bevelEnabled: true, bevelThickness: 0.35, bevelSize: 0.35, bevelSegments: 3, curveSegments: 24 }); fg.translate(0, 0, -0.35); fg.scale(s, s, s);
  const fin = new THREE.Mesh(fg, new THREE.MeshStandardMaterial({ color: SKIN_TOP.clone().lerp(SKIN_MID, 0.35), roughness: 0.45 })); fin.castShadow = true; g.add(fin);
  // the eyes
  const R = 2.05 * s, SC = [1, 1.12, 0.62], white = new THREE.MeshStandardMaterial({ color: 0xf4f6f8, roughness: 0.25 });
  const flat = (c, off) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.3, polygonOffset: true, polygonOffsetFactor: off, polygonOffsetUnits: off });
  const irisM = flat(0xd6a43c, -2), pupM = flat(0x0c0a10, -4), hiM = new THREE.MeshBasicMaterial({ color: 0xffffff, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 });
  const lidM = new THREE.MeshStandardMaterial({ color: SKIN_TOP.clone().lerp(SKIN_MID, 0.3), roughness: 0.45, side: THREE.DoubleSide });
  const browM = new THREE.MeshStandardMaterial({ color: SPOT, roughness: 0.5 });
  const eyes = [];
  for (const side of [-1, 1]) {
    const e = new THREE.Group(), ex = side * 2.45 * s, ey = 1.6 * s, rr = 5.08 * s, ez = Math.sqrt(rr * rr - ex * ex);
    e.position.set(ex, ey, ez - 0.25 * s); e.rotation.y = Math.atan2(ex, ez) * 0.75; g.add(e);
    const sc = new THREE.Mesh(new THREE.SphereGeometry(R, 40, 28), white); sc.scale.set(...SC); sc.castShadow = true; e.add(sc);
    const disc = (r, m) => { const d = new THREE.Mesh(new THREE.CircleGeometry(r, 36), m); e.add(d); return d; };
    const iris = disc(R * 0.46, irisM), pup = disc(R * 0.31, pupM), hi = disc(R * 0.1, hiM);
    // angry lid: a shell over the top of the eye, the inner corner (toward the middle) pulled down
    const lid = new THREE.Mesh(new THREE.SphereGeometry(R * 1.07, 40, 20, 0, Math.PI * 2, 0, 1.2), lidM); lid.scale.set(...SC); lid.rotation.z = side * 0.42; lid.castShadow = true; e.add(lid);
    const brow = new THREE.Mesh(new THREE.CapsuleGeometry(0.42 * s, R * 1.9, 6, 12), browM); brow.rotation.z = Math.PI / 2 + side * 0.42; e.add(brow);
    brow.position.set(0, 0, 0);
    eyes.push({ e, iris, pup, hi, lid, brow, side });
  }
  const api = {
    group: g, body,
    // look: where the pupils point (x right, y up, -1..1); lid: 0 open .. 1 shut (the angry slant stays)
    eyes(look = [0, 0], { lid = 0.0, angry = 0.42 } = {}) {
      for (const { iris, pup, hi, lid: L, brow, side } of eyes) {
        const d = new THREE.Vector3(look[0] * 0.55, look[1] * 0.5, 1).normalize(), a = SC.map((k) => R * k);
        const t = 1 / Math.sqrt((d.x / a[0]) ** 2 + (d.y / a[1]) ** 2 + (d.z / a[2]) ** 2), q = d.clone().multiplyScalar(t);
        const n = new THREE.Vector3(q.x / a[0] ** 2, q.y / a[1] ** 2, q.z / a[2] ** 2).normalize(), quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), n);
        for (const [m, off] of [[iris, 0.02], [pup, 0.04], [hi, 0.06]]) { m.position.copy(q).addScaledVector(n, off * s); m.quaternion.copy(quat); }
        hi.position.x += -0.32 * R; hi.position.y += 0.3 * R;
        L.rotation.set(0.25 + lid * 0.9, 0, side * angry);
        brow.position.set(-side * 0.1 * R, R * (1.12 - 0.08), R * 0.32); brow.rotation.set(0, 0, Math.PI / 2 + side * (angry + 0.08));
      }
      return api;
    },
  };
  return api.eyes();
}

export function buildSquidWorld() {
  const S = buildSea(), sh = S.ship.group;
  const arms = [makeArm(), makeArm(), makeArm()]; arms.forEach((a) => { a.group.visible = false; sh.add(a.group); });   // the third: only the cold open
  const marks = makeMarks(); marks.visible = false; sh.add(marks);
  return Object.assign(S, { arms, marks });
}
