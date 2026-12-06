// People, second generation: jointed, expressive characters in a soft "clay storybook" style.
// Replaces the peg-doll puppets. Each person has a real skeleton (spine, neck, shoulders, elbows,
// wrists, fingers, hips, knees, ankles) and a face rig (eyes that look, lids that blink, brows,
// mouth shapes), plus a natural walk and idle breathing.
// API is a superset of the old puppet: { group, hips, torso, head, arms, legs, eyes, pose(), walk(), lookEyes() }
import * as THREE from 'three';

// ------------------------------------------------------------------ materials
const fabricTex = (() => {
  let tex = null;
  return () => {
    if (tex) return tex;
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const x = c.getContext('2d'); const img = x.createImageData(128, 128);
    for (let j = 0; j < 128; j++) for (let i = 0; i < 128; i++) {
      // woven cloth: fine crossing threads + slow blotches
      const w = 0.5 + 0.25 * Math.sin(i * 1.9) * Math.sin(j * 1.7) + 0.25 * Math.sin((i + j) * 0.21) * Math.cos((i - j) * 0.13);
      const v = 205 + w * 50 + (Math.random() - 0.5) * 14;
      const k = (j * 128 + i) * 4; img.data[k] = img.data[k + 1] = img.data[k + 2] = v; img.data[k + 3] = 255;
    }
    x.putImageData(img, 0, 0);
    tex = new THREE.CanvasTexture(c); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(3, 3); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
    return tex;
  };
})();
const stripeTex = (() => {
  const cache = new Map();
  return (color, base = 0xe6dcc6) => {
    const key = color + ':' + base; if (cache.has(key)) return cache.get(key);
    const c = document.createElement('canvas'); c.width = 64; c.height = 64; const x = c.getContext('2d');
    const A = new THREE.Color(base), B = new THREE.Color(color);
    for (let y = 0; y < 64; y++) {
      const w = 0.5 + 0.5 * Math.tanh(2.0 * Math.sin(((y + 0.5) / 16) * Math.PI * 2));
      x.fillStyle = '#' + A.clone().lerp(B, w).getHexString(); x.fillRect(0, y, 64, 1);
    }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, 2.2); t.anisotropy = 8;
    cache.set(key, t); return t;
  };
})();
const cloth = (color, o = {}) => new THREE.MeshPhysicalMaterial({ color, map: fabricTex(), roughness: 0.92, sheen: 0.6, sheenRoughness: 0.8, sheenColor: new THREE.Color(color).lerp(new THREE.Color(0xffffff), 0.35), ...o });
const skinMat = (color) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.72, sheen: 0.3, sheenRoughness: 0.5, sheenColor: new THREE.Color(0xffc8a8) }); // no clearcoat: it put white specks on foreheads and noses
const plain = (color, roughness = 0.8, o = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness: 0, ...o });
const sh = (m) => { m.castShadow = true; m.receiveShadow = true; return m; };
const mesh = (g, m, parent, p = [0, 0, 0], s = null, r = null) => {
  const o = sh(new THREE.Mesh(g, m)); o.position.set(...p); if (s) o.scale.set(...s); if (r) o.rotation.set(...r); parent.add(o); return o;
};
const cap = (r, len, seg = 10) => new THREE.CapsuleGeometry(r, Math.max(0.001, len), 4, seg);
const lathe = (pts, seg = 20, phiStart = 0, phiLength = Math.PI * 2) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg, phiStart, phiLength);
const S = (r, w = 14, h = 10, ...rest) => new THREE.SphereGeometry(r, w, h, ...rest);
// a box with rounded edges and corners (exact: every vertex pushed out from the inner box by r)
const roundBox = (w, h, d, r, n = 4) => {
  const g = new THREE.BoxGeometry(w, h, d, n, n, n), p = g.attributes.position, hx = w / 2 - r, hy = h / 2 - r, hz = d / 2 - r, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), cx = Math.max(-hx, Math.min(hx, x)), cy = Math.max(-hy, Math.min(hy, y)), cz = Math.max(-hz, Math.min(hz, z));
    v.set(x - cx, y - cy, z - cz); if (v.lengthSq() < 1e-12) v.set(0, 0, Math.sign(z) || 1); v.normalize().multiplyScalar(r);
    p.setXYZ(i, cx + v.x, cy + v.y, cz + v.z);
  }
  g.computeVertexNormals(); return g;
};

// ------------------------------------------------------------------ the person
export function buildPerson(o = {}) {
  const {
    skin = 0xd29a74, hair = 0x3a2416, hairStyle = 'short', beard = null, iris = 0x4a3420, nose = 'bulb',
    build = 1, height = 1, belly = 0, shirt = 0xd9cdb3, stripes = null, vest = null, coat = null, coatLen = 0.5,
    trousers = 0x4a4234, boots = 0x2a1d14, hat = null, hatColor = 0x2a2420, scarf = null, sash = null, trim = null, sleeves = 'rolled',
    earring = false, patch = false, gloves = null,
  } = o;
  const root = new THREE.Group();
  const HIP = 0.9;
  const SK = skinMat(skin), HK = gloves !== null ? cloth(gloves, { roughness: 0.95 }) : SK, HR = plain(hair, 0.95), TR = cloth(trousers), BT = plain(boots, 0.6, { roughness: 0.55 });
  const SH = stripes !== null ? new THREE.MeshPhysicalMaterial({ map: stripeTex(stripes), roughness: 0.9, sheen: 0.5, sheenColor: new THREE.Color(0xffffff) }) : cloth(shirt);
  const CT = coat !== null ? cloth(coat) : null, VS = vest !== null ? cloth(vest) : null;
  const sleeveM = CT || SH;

  // ---- skeleton: human proportions, stylized (Ep7 redesign). Legs ~ half the height, a head of about
  // 1/6 of an adult (bigger for children), shoulders wider than the waist, real arm and leg lengths.
  const hips = new THREE.Group(); hips.position.y = HIP; root.add(hips);
  const spine = new THREE.Group(); hips.add(spine);
  const chest = new THREE.Group(); chest.position.y = 0.2; spine.add(chest);
  const neck = new THREE.Group(); neck.position.y = 0.3; chest.add(neck);
  const head = new THREE.Group(); head.position.y = 0.085; neck.add(head);
  const hd = new THREE.Group(); hd.scale.setScalar(1.05 * (1 + Math.max(0, 1 - height) * 0.75)); head.add(hd);
  const torso = spine; // compatibility: old code rotates `torso`

  // ---- the torso, built like a person: pelvis (trousers) -> narrow waist (shirt) -> chest that widens to
  // the shoulders and slopes in to the neck. Wider than deep (no barrel). Pieces that overlap are kept
  // >= 8 mm apart, and the pelvis/waist seam sits inside the belt.
  const sxP = 1.2 * build, szP = 0.76 + belly * 0.06, sxW = 1.17 * build, szW = 0.7 + belly * 0.14, sxC = 1.22 * build, szC = 0.78;
  const PEL = [[0.001, -0.16], [0.09, -0.155], [0.148, -0.11], [0.165, -0.04], [0.16, 0.04], [0.155, 0.08], [0.001, 0.08]];
  const WST = [[0.001, 0.045], [0.153, 0.045], [0.146 + belly * 0.06, 0.12], [0.15 + belly * 0.06, 0.19], [0.158 + belly * 0.02, 0.27], [0.001, 0.27]];
  const CHS = [[0.001, -0.05], [0.152, -0.05], [0.166, 0.04], [0.178, 0.12], [0.182, 0.18], [0.172, 0.225], [0.135, 0.268], [0.085, 0.295], [0.001, 0.305]];
  // the outer surface of a profile, d further out, between heights lo and hi (ends interpolated exactly)
  const grow = (P, d, lo = -1, hi = 1) => {
    const Q = P.filter(([r]) => r > 0.01), at = (y) => { for (let i = 0; i < Q.length - 1; i++) { const [r0, y0] = Q[i], [r1, y1] = Q[i + 1]; if (y >= y0 && y <= y1) return r0 + (r1 - r0) * (y - y0) / (y1 - y0); } return y < Q[0][1] ? Q[0][0] : Q[Q.length - 1][0]; };
    const a = Math.max(lo, Q[0][1]), b = Math.min(hi, Q[Q.length - 1][1]);
    return [[at(a) + d, a], ...Q.filter(([, y]) => y > a && y < b).map(([r, y]) => [r + d, y]), [at(b) + d, b]];
  };
  mesh(lathe(PEL, 40), TR, spine, [0, 0, 0], [sxP, 1, szP]);
  mesh(lathe(WST, 40), SH, spine, [0, 0, belly * 0.015], [sxW, 1, szW]);
  mesh(lathe(CHS, 48), SH, chest, [0, 0, 0], [sxC, 1, szC]);
  const beltM = plain(0x23170f, 0.5), BR = 0.157;
  const bX = 0.157 * (sxP + sxW) / 2, bZ = 0.157 * (szP + szW) / 2; // the belt rides over both seams
  mesh(new THREE.TorusGeometry(BR, 0.022, 8, 48), beltM, spine, [0, 0.06, 0], [bX / BR, (bZ + belly * 0.01) / BR, 1], [Math.PI / 2, 0, 0]);
  mesh(new THREE.BoxGeometry(0.06, 0.05, 0.02), plain(0xb08a40, 0.35, { metalness: 0.7 }), spine, [0, 0.06, bZ + belly * 0.01 + 0.02]);
  if (sash !== null) mesh(new THREE.TorusGeometry(0.163, 0.032, 8, 48), cloth(sash), spine, [0, 0.115, 0], [sxW, szW + 0.06, 1], [Math.PI / 2, 0, 0]);
  const DS = (m) => { m.material.side = THREE.DoubleSide; return m; };
  if (VS) { // open at the front (phi = 0 is +z), 9-10 mm off the shirt
    DS(mesh(lathe(grow(CHS, 0.012, -0.05, 0.27), 48, Math.PI * 0.14, Math.PI * 1.72), VS, chest, [0, 0, 0], [sxC, 1, szC]));
    DS(mesh(lathe(grow(WST, 0.014, 0.09, 0.2), 40, Math.PI * 0.14, Math.PI * 1.72), VS, spine, [0, 0, belly * 0.015], [sxW, 1, szW]));
  }
  let coatR = null;
  if (CT) {
    coatR = grow(CHS, 0.022, -0.05, 0.29);
    DS(mesh(lathe(coatR, 48, Math.PI * 0.1, Math.PI * 1.8), CT, chest, [0, 0, 0], [sxC, 1, szC]));
    DS(mesh(lathe(grow(WST, 0.024, 0.08, 0.17), 40, Math.PI * 0.1, Math.PI * 1.8), CT, spine, [0, 0, belly * 0.015], [sxW, 1, szW]));
    for (const s of [-1, 1]) { // tails: from the belt down, open at the front, split at the back
      DS(mesh(lathe([[0.185 + belly * 0.03, 0.07], [0.19, -0.05], [0.2, -0.2 * coatLen / 0.5], [0.215, -0.36 * coatLen / 0.5]], 20, s > 0 ? Math.PI * 0.6 : Math.PI * 1.03, Math.PI * 0.37), CT, spine, [0, 0, 0], [sxP, 1, szP + 0.04]));
    }
    if (trim !== null) { // buttons sit ON the coat, along each front edge (half sunk, never grazing)
      const TM = plain(trim, 0.35, { metalness: 0.75 });
      const rAt = (y) => { for (let i = 0; i < coatR.length - 1; i++) { const [r0, y0] = coatR[i], [r1, y1] = coatR[i + 1]; if (y <= y1) return r0 + (r1 - r0) * (y - y0) / (y1 - y0); } return coatR[coatR.length - 1][0]; };
      for (const s of [-1, 1]) for (let k = 0; k < 3; k++) {
        const y = -0.02 + k * 0.075, ph = Math.PI * 0.1 + 0.12, r = rAt(y);
        mesh(S(0.011, 12, 8), TM, chest, [s * Math.sin(ph) * r * sxC, y, Math.cos(ph) * r * szC + 0.001]);
      }
    }
  }
  if (scarf !== null) {
    const SC = cloth(scarf);
    mesh(new THREE.TorusGeometry(0.072, 0.026, 10, 32), SC, neck, [0, 0.0, 0.004], [1.05, 1, 0.95], [Math.PI / 2, 0, 0]);
    mesh(cap(0.02, 0.07), SC, neck, [0.03, -0.075, 0.07], null, [0.3, 0, 0.4]);
    mesh(cap(0.018, 0.06), SC, neck, [-0.01, -0.085, 0.074], null, [0.25, 0, -0.2]);
  }
  // neck: a real neck (slightly wider at the base, into the jaw), not a ball
  mesh(lathe([[0.001, -0.06], [0.06, -0.06], [0.055, 0.0], [0.05, 0.07], [0.052, 0.12], [0.001, 0.13]], 28), SK, neck, [0, 0, -0.005], [1, 1, 0.95]);

  // ---- head
  // one smooth head: an egg with fuller cheeks, a forward jaw and a rounded chin (no seams)
  const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const deformHead = (g) => {
    const hp = g.attributes.position;
    for (let i = 0; i < hp.count; i++) {
      let x = hp.getX(i), y = hp.getY(i) * 1.1, z = hp.getZ(i) * 1.02;
      const jaw = sstep(0.0, -0.14, y), cheek = Math.exp(-(((y + 0.035) / 0.05) ** 2));
      x *= 1 + 0.05 * cheek - 0.2 * jaw * jaw;
      if (z > 0) z *= 1 + 0.12 * jaw + 0.04 * cheek;
      hp.setXYZ(i, x * 0.97, y, z);
    }
    g.computeVertexNormals(); return g;
  };
  const skull = mesh(deformHead(new THREE.SphereGeometry(0.15, 56, 40)), SK, hd, [0, 0.12, 0]);
  // Hair: the skull itself, pushed out 7 mm above the hairline and sunk 4 mm inside below it, so the
  // hair never runs parallel to the skin (the old separate dome crossed the forehead at a grazing
  // angle and shimmered). The hairline stays above the brows; shallow grooves give clay strands.
  const hairShell = (line0 = 0.235, vol = 0.011) => {
    // a fine mesh and a 2.4 cm soft edge: the old 8 mm edge spanned under two rows of the mesh, so the
    // slanted hairline at the temples came out as a stair-step of square notches
    const g = deformHead(new THREE.SphereGeometry(0.15, 192, 128)), p = g.attributes.position, n = g.attributes.normal;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), az = Math.atan2(x, z), yy = y + 0.12;
      // forehead, temples, down in front of the ear, then down behind the ear to the nape (the old single
      // slope left a bare diagonal patch between the ear and the nape)
      const A = Math.abs(az), line = line0 - 0.08 * sstep(0.6, 1.4, A) - 0.125 * sstep(1.4, 1.85, A);
      const m = sstep(line - 0.012, line + 0.012, yy);
      const off = -0.004 + m * (vol + 0.0016 * Math.sin(az * 34 + yy * 18));
      p.setXYZ(i, x + n.getX(i) * off, y + n.getY(i) * off, z + n.getZ(i) * off);
    }
    g.computeVertexNormals(); return g;
  };
  for (const s of [-1, 1]) mesh(S(0.034, 10, 8), SK, hd, [s * 0.138, 0.11, -0.005], [0.5, 1, 0.8]); // ears
  if (earring) mesh(new THREE.TorusGeometry(0.014, 0.004, 6, 14), plain(0xd8b050, 0.3, { metalness: 0.9 }), hd, [0.142, 0.07, 0.0], null, [0, Math.PI / 2, 0]);
  // nose
  if (nose === 'bulb') mesh(S(0.033, 14, 12), SK, hd, [0, 0.1, 0.152], [1, 0.95, 1.0]);
  else if (nose === 'long') { mesh(cap(0.018, 0.045, 10), SK, hd, [0, 0.113, 0.155], null, [-0.6, 0, 0]); mesh(S(0.021, 12, 10), SK, hd, [0, 0.092, 0.172]); }
  else if (nose === 'hook') { mesh(cap(0.019, 0.04, 10), SK, hd, [0, 0.118, 0.155], null, [-0.45, 0, 0]); mesh(S(0.022, 12, 10), SK, hd, [0, 0.093, 0.168], [1, 1.25, 1]); }
  else mesh(S(0.024, 12, 10), SK, hd, [0, 0.1, 0.148], [1.1, 0.9, 1]); // button
  // eyes: white, iris, pupil, catch-light; lids rotate to blink.
  // Layering rule (no z-fighting, nothing poking through a closed lid): iris, pupil and catch-light
  // are thin caps lying ON the eyeball (radii 0.0323 / 0.0326 / 0.0329, all finely tessellated
  // so their facets never cross), every lid is >= 2 mm outside the highest cap, and the two lids
  // are 1.2 mm apart from each other.
  const EYE_R = 0.032;
  const capG = (r, th, w = 40, h = 10) => { const g = new THREE.SphereGeometry(r, w, h, 0, Math.PI * 2, 0, th); g.rotateX(Math.PI / 2); return g; };
  const WHT = plain(0xf4eee2, 0.25), IR = plain(iris, 0.3), PU = plain(0x060404, 0.2), CL = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const lidM = SK, eyes = [], lids = [], brows = [], BRW = plain(new THREE.Color(hair).multiplyScalar(0.9).getHex(), 1);
  const noCast = (m) => { m.castShadow = false; return m; };
  for (const s of [-1, 1]) {
    const blind = patch && s > 0; // the patched eye is not built at all
    const sock = new THREE.Group(); sock.position.set(s * 0.055, 0.135, 0.118); hd.add(sock);
    const ball = new THREE.Group(); sock.add(ball);
    if (!blind) {
      noCast(mesh(S(EYE_R, 48, 32), WHT, ball));
      noCast(mesh(capG(EYE_R + 0.0003, 0.56), IR, ball));
      noCast(mesh(capG(EYE_R + 0.0006, 0.29), PU, ball));
      const cl = new THREE.Group(); cl.rotation.set(-Math.asin(0.006 / EYE_R), Math.asin((0.006 * -s + 0.002) / EYE_R), 0); ball.add(cl);
      noCast(mesh(capG(EYE_R + 0.0009, 0.085, 16, 4), CL, cl));
    }
    eyes.push(ball);
    const up = new THREE.Group(); sock.add(up);
    const lo = new THREE.Group(); sock.add(lo);
    if (!blind) {
      noCast(mesh(S(0.0362, 48, 16, 0, Math.PI * 2, 0, Math.PI * 0.5), lidM, up));
      noCast(mesh(S(0.0350, 48, 16, 0, Math.PI * 2, 0, Math.PI * 0.5), lidM, lo, [0, 0, 0], null, [Math.PI, 0, 0]));
    }
    lids.push({ up, lo });
    const b = new THREE.Group(); b.position.set(s * 0.058, 0.176, 0.134); hd.add(b);
    noCast(mesh(cap(0.0095, 0.042, 16), BRW, b, [0, 0, 0], [1, 1, 0.55], [0, 0, Math.PI / 2])); // matte: a shine ran along the top as a pale line
    brows.push(b);
  }
  // front of the skull at (x, y) in head space (same shape as the skull mesh above) — brows ride on it
  const skullZ = (x, y) => 1.02 * Math.sqrt(Math.max(0, 0.0225 - (x / 0.97) ** 2 - ((y - 0.12) / 1.1) ** 2));
  // mouth: dark opening + upper lip line that bends into a smile or frown
  const mouthG = new THREE.Group(); mouthG.position.set(0, 0.045, 0.137 + (beard !== null && o.beardStyle !== 'mustache' && o.beardStyle !== 'goatee' ? 0.012 : 0)); hd.add(mouthG);
  const mouthIn = mesh(S(0.03, 16, 10), plain(0x3a120c, 0.9), mouthG, [0, 0, 0], [1.2, 0.15, 0.5]);
  const teeth = mesh(new THREE.BoxGeometry(0.034, 0.007, 0.004), plain(0xeee6d4, 0.4), mouthG, [0, 0, 0]); teeth.visible = false;
  const lipM = plain(new THREE.Color(skin).multiplyScalar(0.5).getHex(), 1); // matte: a glossy lip caught the sun as a white hook
  const lip = mesh(new THREE.TorusGeometry(0.026, 0.0035, 6, 16, Math.PI * 0.8), lipM, mouthG, [0, 0.0, 0.012], null, [0, 0, Math.PI * 1.1]);

  // hair
  // kids get a lower hairline and fuller hair (a high, thin hairline read as half bald on the boys)
  const kid = height < 0.9, LINE0 = o.hairLine ?? (kid ? 0.205 : 0.235), VOL = kid ? 0.017 : 0.011;
  if (hairStyle === 'short' || hairStyle === 'long' || hairStyle === 'tied') {
    mesh(hairShell(LINE0, VOL), HR, hd, [0, 0.12, 0]);
    for (const s of [-1, 1]) mesh(S(0.034, 24, 16), HR, hd, [s * 0.13, 0.15, 0.015], [0.42, 1.05, 0.75]); // sideburns (smooth, tucked into the hair edge)
    if (hairStyle === 'tied') mesh(cap(0.03, 0.1), HR, hd, [0, 0.07, -0.15], null, [0.35, 0, 0]);
    if (hairStyle === 'long') mesh(S(0.14, 16, 10, 0, Math.PI * 2, Math.PI * 0.3, Math.PI * 0.45), HR, hd, [0, 0.12, -0.03], [1.02, 1.25, 1.0]);
  } else if (hairStyle === 'curly') {
    // one full head of hair (the shell: no scalp shows anywhere) with small round curls set into it all over
    // (the old version was 26 loose balls with bald gaps between them)
    const line0 = o.hairLine ?? (kid ? 0.21 : 0.225);
    mesh(hairShell(line0, 0.016), HR, hd, [0, 0.12, 0]);
    const NC = 260, cg = S(kid ? 0.023 : 0.025, 14, 10);
    for (let k = 0; k < NC; k++) {
      const yv = 1 - 2 * (k + 0.5) / NC, rr = Math.sqrt(1 - yv * yv), ph = k * 2.39996;
      const dx = Math.cos(ph) * rr, dz = Math.sin(ph) * rr, yy = 0.12 + 0.165 * yv, A = Math.abs(Math.atan2(dx, dz));
      const line = line0 - 0.08 * sstep(0.6, 1.4, A) - 0.125 * sstep(1.4, 1.85, A);
      if (yy < line + 0.006) continue;
      const nx = dx / 0.1455, ny = yv / 0.165, nz = dz / 0.153, nl = Math.hypot(nx, ny, nz);
      const out = 0.012 + 0.003 * Math.sin(k * 1.7);
      mesh(cg, HR, hd, [0.1455 * dx + nx / nl * out, yy + ny / nl * out, 0.153 * dz + nz / nl * out]);
    }
  } else if (hairStyle === 'bald') {
    for (const s of [-1, 1]) mesh(S(0.05, 8, 6), HR, hd, [s * 0.125, 0.12, -0.04], [0.55, 0.9, 1.2]);
  }
  // facial hair
  if (beard !== null) {
    const BD = plain(beard, 1);
    const full = o.beardStyle !== 'goatee' && o.beardStyle !== 'mustache';
    if (o.beardStyle !== 'mustache') {
      // Like the hair: the skull pushed out where the beard grows and sunk inside elsewhere, so its
      // edge crosses the cheek steeply instead of grazing it (the old half-sphere beard had a
      // jagged, shimmering edge along the cheeks). Full beards get extra volume at the chin.
      const g = deformHead(new THREE.SphereGeometry(0.15, 112, 72)), bp = g.attributes.position, bn = g.attributes.normal;
      for (let i = 0; i < bp.count; i++) {
        const x = bp.getX(i), y = bp.getY(i), z = bp.getZ(i), az = Math.abs(Math.atan2(x, z)), yy = y + 0.12;
        let m;
        if (full) { const line = 0.066 + 0.022 * sstep(0.3, 0.9, az) + 0.07 * sstep(1.15, 1.5, az); m = sstep(line + 0.009, line - 0.009, yy) * sstep(1.78, 1.5, az); } // a soft edge: a hard one stair-stepped across the cheek
        else m = sstep(0.036, 0.026, yy) * sstep(0.5, 0.38, az); // goatee: the chin
        const bulk = full ? 0.022 * sstep(0.07, -0.03, yy) * sstep(1.1, 0.2, az) : 0.006 * sstep(0.02, -0.04, yy);
        const off = -0.004 + m * (0.011 + bulk + 0.0018 * m * Math.sin(Math.atan2(x, z) * 40 + yy * 30));
        bp.setXYZ(i, x + bn.getX(i) * off, y + bn.getY(i) * off, z + bn.getZ(i) * off);
      }
      g.computeVertexNormals(); mesh(g, BD, hd, [0, 0.12, 0]);
    }
    for (const s of [-1, 1]) mesh(cap(0.013, 0.04, 16), BD, hd, [s * 0.024, 0.07, 0.158 + (full ? 0.009 : o.beardStyle === 'mustache' ? -0.01 : 0)], null, [0, 0, s * (Math.PI / 2 - 0.4)]); // mustache
  }
  if (patch) {
    mesh(S(0.04, 24, 10, 0, Math.PI * 2, 0, Math.PI * 0.5), plain(0x0c0a08, 0.7), hd, [0.055, 0.135, 0.128], [1, 1, 0.5], [Math.PI / 2, 0, 0]);
    // strap: a loop in a plane tilted down toward the patch, lying 6 mm off the skull all the way round
    const th = -0.45, yc = 0.135 + 0.055 * Math.sin(-th), pts = [];
    const inside = (v) => (v.x / (0.97 * 0.15)) ** 2 + ((v.y - 0.12) / (1.1 * 0.15)) ** 2 + (v.z / (1.04 * 0.15)) ** 2 < 1;
    for (let k = 0; k < 48; k++) {
      const a = (k / 48) * Math.PI * 2, d = new THREE.Vector3(Math.sin(a), 0, Math.cos(a)).applyAxisAngle(new THREE.Vector3(0, 0, 1), th);
      let lo = 0, hi = 0.25; for (let it = 0; it < 24; it++) { const m = (lo + hi) / 2; inside(new THREE.Vector3(0, yc, 0).addScaledVector(d, m)) ? (lo = m) : (hi = m); }
      pts.push(new THREE.Vector3(0, yc, 0).addScaledVector(d, lo + 0.006));
    }
    mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 96, 0.0045, 6, true), plain(0x0c0a08, 0.7), hd);
  }
  // hats
  const HT = cloth(hatColor);
  if (hat === 'tricorne') {
    const h = new THREE.Group(); h.position.set(0, 0.235, -0.01); h.rotation.x = -0.12; hd.add(h);
    mesh(S(0.152, 56, 20, 0, Math.PI * 2, 0, Math.PI * 0.5), HT, h, [0, 0.005, 0], [1, 0.75, 1.03]); // crown (smooth: the old 20-sided crown showed facet lines)
    // brim: an upturned cone pinched into three corners (one at the front)
    const corner = (x, z) => { const t = Math.atan2(x, z), c = Math.cos(1.5 * t); return 0.86 + 0.5 * Math.pow(Math.abs(c), 6); };
    const g = new THREE.CylinderGeometry(0.245, 0.16, 0.13, 96, 4, true); const pa = g.attributes.position;
    for (let i = 0; i < pa.count; i++) {
      const x = pa.getX(i), y = pa.getY(i), z = pa.getZ(i), u = (y + 0.065) / 0.13, k = 1 + (corner(x, z) - 1) * u;
      pa.setXYZ(i, x * k, y - (corner(x, z) - 1) * 0.12 * u, z * k);
    }
    g.computeVertexNormals();
    DS(mesh(g, HT, h, [0, 0.04, 0]));
    // (no band: it stood out of the brim's inside as a ring line)
  } else if (hat === 'beanie') {
    brows.forEach((b) => (b.visible = false)); // pulled down over the brows (they would poke through the band)
    // finely tessellated: the old 24-sided roll cut across the forehead in a jagged, faceted line
    mesh(S(0.158, 64, 32, 0, Math.PI * 2, 0, Math.PI * 0.55), HT, hd, [0, 0.165, -0.01], [1, 1.05, 1.04]);
    mesh(new THREE.TorusGeometry(0.15, 0.028, 16, 72), HT, hd, [0, 0.165, -0.01], [1, 1, 1.04], [Math.PI / 2 - 0.08, 0, 0]);
  } else if (hat === 'fur') {
    brows.forEach((b) => (b.visible = false)); // the fur roll comes down over the brows
    const FUR = new THREE.MeshPhysicalMaterial({ color: hatColor, map: fabricTex(), roughness: 1, sheen: 1, sheenRoughness: 0.9, sheenColor: new THREE.Color(hatColor).lerp(new THREE.Color(0xffffff), 0.5) });
    mesh(S(0.162, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.55), HT, hd, [0, 0.17, -0.01], [1, 1.08, 1.05]);
    mesh(new THREE.TorusGeometry(0.152, 0.045, 10, 28), FUR, hd, [0, 0.17, -0.01], [1.03, 1, 1.07], [Math.PI / 2 - 0.1, 0, 0]);
    for (const s of [-1, 1]) mesh(S(0.06, 12, 10), FUR, hd, [s * 0.162, 0.07, -0.025], [0.55, 1.25, 0.95]); // ear flaps
  } else if (hat === 'bandana') {
    mesh(S(0.157, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.4), HT, hd, [0, 0.155, -0.01], [1, 1, 1.04]); // hem above the brows
    mesh(S(0.028, 8, 6), HT, hd, [0, 0.17, -0.16]);
    mesh(cap(0.017, 0.07), HT, hd, [0.02, 0.12, -0.17], null, [0.35, 0, 0.3]);
    mesh(cap(0.016, 0.06), HT, hd, [-0.025, 0.12, -0.17], null, [0.3, 0, -0.35]);
  } else if (hat === 'wide') {
    mesh(new THREE.CylinderGeometry(0.29, 0.3, 0.014, 28), HT, hd, [0, 0.245, 0]);
    mesh(new THREE.CylinderGeometry(0.13, 0.15, 0.11, 18), HT, hd, [0, 0.3, 0]);
    mesh(new THREE.CylinderGeometry(0.151, 0.151, 0.022, 18), plain(0x2a1810, 0.6), hd, [0, 0.262, 0]);
  } else if (hat === 'peaked') { // a skipper's / keeper's peaked cap: flat crown, band, black visor at the front
    const h = new THREE.Group(); h.position.set(0, 0.2, -0.005); h.rotation.x = -0.08; hd.add(h);
    mesh(new THREE.CylinderGeometry(0.175, 0.156, 0.12, 40), HT, h, [0, 0.05, -0.01], [1, 1, 1.06]); // deep enough to cover the hair shell
    mesh(new THREE.CylinderGeometry(0.159, 0.159, 0.035, 40), plain(0x0e0e10, 0.5), h, [0, -0.012, 0], [1, 1, 1.06]);
    mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.012, 32, 1, false, -Math.PI / 2, Math.PI), plain(0x0a0a0a, 0.3, { side: THREE.DoubleSide }), h, [0, -0.03, 0.09], [1, 1, 0.55], [0.22, 0, 0]);
    if (o.badge) mesh(S(0.018, 10, 8), plain(0xc8a040, 0.3, { metalness: 0.8 }), h, [0, 0.01, 0.168], [1.3, 1, 0.5]);
  } else if (hat === 'flat') { // a flat cloth cap: deep crown, a band, and a peak tucked under the band
    // The crown is deep enough to cover the whole hair shell (its top is at 0.292 in head space). The band
    // meets the crown edge to edge (no overlap), and the peak is one curved piece whose back edge is hidden
    // inside the band: the old half-disc peak lay level with the crown rim (a flickering seam with a slit
    // of forehead showing through) and its square corners stuck out at the sides.
    const h = new THREE.Group(); h.position.set(0, 0.214, 0.0); h.rotation.x = 0.07; hd.add(h);
    const SX = 1.03, SZ = 1.12, R = 0.168;
    const cg = S(R, 64, 32, 0, Math.PI * 2, 0, Math.PI * 0.5), cp = cg.attributes.position;
    for (let i = 0; i < cp.count; i++) { const y = cp.getY(i) / R; cp.setZ(i, cp.getZ(i) + 0.035 * y * y); } // top pulled forward
    cg.computeVertexNormals();
    mesh(cg, HT, h, [0, -0.012, -0.004], [SX, 0.8, SZ]);
    const IN = plain(new THREE.Color(hatColor).multiplyScalar(0.3).getHex(), 1, { side: THREE.BackSide });
    mesh(S(R - 0.003, 48, 16, 0, Math.PI * 2, 0, Math.PI * 0.5), IN, h, [0, -0.012, -0.004], [SX, 0.8, SZ]); // lining
    const BAND = cloth(new THREE.Color(hatColor).multiplyScalar(0.78).getHex());
    mesh(new THREE.CylinderGeometry(R, R, 0.016, 64, 1, true), BAND, h, [0, -0.02, -0.004], [SX, 1, SZ]);
    mesh(new THREE.CylinderGeometry(R - 0.003, R - 0.003, 0.016, 48, 1, true), IN, h, [0, -0.02, -0.004], [SX, 1, SZ]);
    // peak: a crescent between an ellipse inside the band and one reaching 7 cm in front of it, sloping down
    const sh = new THREE.Shape(), N = 40, ax = R * SX - 0.006, inZ = R * SZ - 0.012, outZ = R * SZ + 0.07;
    for (let k = 0; k <= N; k++) { const t = -Math.PI / 2 + Math.PI * k / N; const x = ax * Math.sin(t), z = outZ * Math.cos(t); k ? sh.lineTo(x, z) : sh.moveTo(x, z); }
    for (let k = N; k >= 0; k--) { const t = -Math.PI / 2 + Math.PI * k / N; sh.lineTo(ax * Math.sin(t), inZ * Math.cos(t)); }
    const pg = new THREE.ExtrudeGeometry(sh, { depth: 0.009, bevelEnabled: true, bevelThickness: 0.002, bevelSize: 0.002, bevelSegments: 2, curveSegments: 4 });
    pg.rotateX(Math.PI / 2); const pp = pg.attributes.position;
    for (let i = 0; i < pp.count; i++) { const z = pp.getZ(i); pp.setY(i, pp.getY(i) - 0.22 * Math.max(0, z - inZ) ** 1.15); }
    pg.computeVertexNormals();
    mesh(pg, HT, h, [0, -0.024, -0.004]);
  }

  // ---- arms: shoulder -> elbow -> wrist -> fingers. Shaped like arms: a deltoid at the shoulder, the biceps
  // swelling and narrowing to the elbow, a forearm thick below the elbow and slim at the wrist; a real-sized
  // hand (palm + jointed fingers + thumb), not a ball with sausages.
  const arms = [], elbows = [], wrists = [], fingers = [];
  const UA = [[0.001, -0.3], [0.046, -0.296], [0.051, -0.27], [0.057, -0.2], [0.063, -0.12], [0.065, -0.05], [0.061, 0.0], [0.045, 0.035], [0.001, 0.045]];
  const FA = [[0.001, -0.268], [0.032, -0.264], [0.034, -0.22], [0.042, -0.14], [0.05, -0.07], [0.049, -0.02], [0.038, 0.02], [0.001, 0.03]];
  const kA = 0.8 + 0.2 * build, kL = build; // limbs follow the build (thighs exactly, so they never touch)
  const sl = (P, d) => P.map(([r, y]) => [r > 0.01 ? r + d : r, y]);
  for (const s of [-1, 1]) {
    const sho = new THREE.Group(); sho.rotation.order = 'XZY'; sho.position.set(s * 0.17 * sxC, 0.222, -0.005); chest.add(sho);
    const dg = S(0.068, 24, 18); { const uv = dg.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setY(i, 1); } // one band of the sleeve's colour: stripes made a target of rings on top of the shoulder
    mesh(dg, sleeveM, sho, [0, -0.022, 0], [kA, 1.0, kA * 1.0]); // deltoid: blends into the slope of the shoulder
    mesh(lathe(sl(UA, 0.008), 28), sleeveM, sho, [0, 0, 0], [kA, 1, kA]);
    const elb = new THREE.Group(); elb.position.y = -0.29; sho.add(elb);
    mesh(S(0.056, 20, 14), sleeveM, elb, [0, 0, 0], [kA, 1, kA]);
    const rolled = sleeves === 'rolled' && !CT;
    if (rolled) {
      mesh(new THREE.TorusGeometry(0.052, 0.017, 10, 28), sleeveM, elb, [0, -0.03, 0], [kA, kA, 1], [Math.PI / 2, 0, 0]);
      mesh(lathe(FA, 28), SK, elb, [0, 0, 0], [kA, 1, kA]);
    } else {
      mesh(lathe(sl(FA.filter(([, y]) => y > -0.21).concat([[0.001, -0.215]]).sort((p, q) => p[1] - q[1]), 0.008), 28), sleeveM, elb, [0, 0, 0], [kA, 1, kA]);
      mesh(new THREE.CylinderGeometry(0.051, 0.049, 0.05, 24), CT || sleeveM, elb, [0, -0.205, 0], [kA, 1, kA]); // cuff
      mesh(lathe(FA.filter(([, y]) => y < -0.17).concat([[0.001, -0.17]]).sort((p, q) => p[1] - q[1]), 24), HK, elb, [0, 0, 0], [kA, 1, kA]);
    }
    const wri = new THREE.Group(); wri.position.y = -0.262; elb.add(wri);
    mesh(cap(0.029, 0.02, 10), HK, wri, [0, -0.012, 0], [1.15 * kA, 1, 0.8 * kA]); // wrist into the hand
    mesh(roundBox(0.078, 0.084, 0.029, 0.012), HK, wri, [0, -0.054, 0.0]); // palm
    const fs = [];
    for (let k = 0; k < 4; k++) {
      const f = new THREE.Group(); f.position.set((k - 1.5) * 0.019, -0.093, 0.0); wri.add(f);
      const L1 = [0.026, 0.03, 0.029, 0.024][k], L2 = [0.02, 0.024, 0.023, 0.018][k];
      mesh(cap(0.0092, L1, 8), HK, f, [0, -L1 / 2 - 0.004, 0]);
      const f2 = new THREE.Group(); f2.position.y = -L1 - 0.006; f.add(f2);
      mesh(cap(0.0085, L2, 8), HK, f2, [0, -L2 / 2 - 0.004, 0]);
      fs.push([f, f2]);
    }
    const th = new THREE.Group(); th.position.set(s * -0.03, -0.035, -0.006); wri.add(th);
    mesh(cap(0.0105, 0.032, 8), HK, th, [0, -0.02, 0]);
    th.rotation.set(0.5, 0, s * 0.6);
    fs.thumb = th;
    const grip = new THREE.Group(); grip.position.set(0, -0.085, 0.03); wri.add(grip);
    sho.userData.grip = grip;
    // `hold`: the centre of the closed fist (the palm faces local -z, fingers curl toward -z).
    // Parent held props here: they then follow the hand exactly, with no drift.
    const hold = new THREE.Group(); hold.position.set(0, -0.09, -0.024); wri.add(hold);
    sho.userData.hold = hold;
    arms.push(sho); elbows.push(elb); wrists.push(wri); fingers.push(fs);
  }

  // ---- legs: hip -> knee -> ankle. A thigh that tapers to the knee, a calf that swells below it and slims
  // to the ankle, trousers tucked into boots, and shoes with a real footprint (heel, waist, ball, toe).
  const legs = [], knees = [], ankles = [];
  const TH = [[0.001, -0.415], [0.058, -0.41], [0.063, -0.36], [0.072, -0.25], [0.081, -0.13], [0.086, -0.04], [0.084, 0.02], [0.06, 0.065], [0.001, 0.075]];
  const SHN = [[0.001, -0.215], [0.057, -0.21], [0.061, -0.15], [0.066, -0.08], [0.063, -0.02], [0.055, 0.03], [0.001, 0.04]];
  const footprint = (() => { // heel at -0.075, toe at 0.195 (z); half-widths along the foot
    const sh2 = new THREE.Shape(), N = 28, zs = (t) => -0.075 + 0.27 * t, hw = (t) => 0.034 + 0.02 * Math.sin(Math.PI * Math.min(1, t * 1.35)) * (t < 0.35 ? 0.6 : 1) - (t > 0.8 ? 0.06 * (t - 0.8) ** 1.5 * 8 : 0);
    const pts = []; for (let k = 0; k <= N; k++) { const t = k / N; pts.push([hw(t), zs(t)]); }
    sh2.moveTo(0, -0.075 - 0.002); pts.forEach(([x, z]) => sh2.lineTo(x, z)); sh2.lineTo(0, 0.197); for (let k = N; k >= 0; k--) { const [x, z] = pts[k]; sh2.lineTo(-x, z); }
    const g = new THREE.ExtrudeGeometry(sh2, { depth: 0.014, bevelEnabled: true, bevelThickness: 0.002, bevelSize: 0.003, bevelSegments: 2, curveSegments: 4 });
    g.rotateX(Math.PI / 2); return g;
  })();
  const shoeUpper = (() => { // a half-egg on the footprint: low toe, higher instep, flat underside
    const g = new THREE.SphereGeometry(1, 32, 20), pa = g.attributes.position;
    for (let i = 0; i < pa.count; i++) {
      let x = pa.getX(i), y = Math.max(-0.72, pa.getY(i)), z = pa.getZ(i);
      const front = Math.max(0, z); y *= 1 - 0.38 * front * front; // the toe is lower than the instep
      pa.setXYZ(i, x * 0.05, y * 0.042, z * 0.128);
    }
    g.computeVertexNormals(); return g;
  })();
  for (const s of [-1, 1]) {
    const hip = new THREE.Group(); hip.position.set(s * 0.104 * build, -0.06, 0); hips.add(hip);
    mesh(lathe(sl(TH, 0.006), 32), TR, hip, [0, 0, 0], [kL, 1, kL]);
    const kn = new THREE.Group(); kn.position.y = -0.4; hip.add(kn);
    mesh(S(0.061, 20, 14), TR, kn, [0, -0.005, 0], [kL, 1.1, kL]); // the knee: no wider than the thigh above it
    mesh(lathe(SHN, 32), TR, kn, [0, 0, 0], [kL, 1, kL]);
    mesh(lathe([[0.001, -0.392], [0.048, -0.388], [0.05, -0.33], [0.057, -0.25], [0.068, -0.175], [0.001, -0.17]], 32), BT, kn, [0, 0, 0], [kL, 1, kL]); // boot shaft
    mesh(new THREE.TorusGeometry(0.068, 0.01, 8, 32), BT, kn, [0, -0.178, 0], [kL, kL, 1], [Math.PI / 2, 0, 0]); // boot cuff
    const an = new THREE.Group(); an.position.y = -0.385; kn.add(an);
    mesh(shoeUpper, BT, an, [0, -0.018, 0.06], [kL, 1, 1]);
    mesh(footprint, plain(0x120c08, 0.7), an, [0, -0.04, 0], [kL, 1, 1]); // sole: top at -0.04, bottom at -0.056 (the ground)
    legs.push(hip); knees.push(kn); ankles.push(an);
  }
  root.scale.setScalar(height);

  // ---- rig controls
  const EXPR = {
    neutral: { brow: 0, browIn: 0, lid: 0.15, smile: 0, open: 0 },
    happy: { brow: 0.3, browIn: 0, lid: 0.3, smile: 1, open: 0.15 },
    scared: { brow: 1, browIn: 0.8, lid: -0.35, smile: -0.6, open: 0.45 },
    worried: { brow: 0.6, browIn: 0.9, lid: 0.15, smile: -0.7, open: 0 },
    angry: { brow: -0.8, browIn: -0.9, lid: 0.35, smile: -0.6, open: 0.2 },
    shout: { brow: -0.6, browIn: -0.7, lid: 0.1, smile: -0.2, open: 1 },
    awe: { brow: 0.8, browIn: 0.2, lid: -0.2, smile: 0.1, open: 0.55 },
    sad: { brow: 0.4, browIn: 1, lid: 0.45, smile: -1, open: 0 },
    determined: { brow: -0.35, browIn: -0.4, lid: 0.3, smile: -0.15, open: 0 },
  };
  function face({ expr = 'neutral', brow, browIn, lid, smile, open, blink = 0, look = [0, 0] } = {}) {
    const e = { ...EXPR[expr] || EXPR.neutral };
    if (brow !== undefined) e.brow = brow; if (browIn !== undefined) e.browIn = browIn;
    if (lid !== undefined) e.lid = lid; if (smile !== undefined) e.smile = smile; if (open !== undefined) e.open = open;
    brows.forEach((b, i) => {
      const s = i ? 1 : -1;
      b.position.y = 0.188 + e.brow * 0.014; b.rotation.z = s * (-e.browIn * 0.32);
      b.position.x = s * (0.058 - Math.abs(e.browIn) * 0.004);
      b.position.z = skullZ(b.position.x, b.position.y) + 0.0034; // sits on the forehead at any height
    });
    // upper lid: 0 = open wide, 1 = shut. Lower lid hugs the bottom.
    const L = THREE.MathUtils.clamp(0.35 + e.lid * 0.45 + blink * (1 - (0.35 + e.lid * 0.45)), 0, 1);
    lids.forEach(({ up, lo }) => { up.rotation.x = -1.35 + L * 2.35; lo.rotation.x = 1.25 - blink * 0.35 - Math.max(0, e.smile) * 0.2; });
    eyes.forEach((b) => { b.rotation.set(-look[1] * 0.45, look[0] * 0.55, 0); });
    const op = THREE.MathUtils.clamp(e.open, 0, 1);
    const sy = 0.15 + op * 0.95; mouthIn.scale.set(1.1 + e.smile * 0.25 - op * 0.2, sy, 0.5);
    mouthIn.position.y = -op * 0.012;
    const ry = 0.03 * sy; teeth.visible = false; // the tooth bar floated as a white block above the open mouth: the open "O" reads better without it
    void op; teeth.position.set(0, mouthIn.position.y + ry * 0.62, 0.015 * 0.78 + 0.002);
    teeth.scale.x = Math.min(1, (1.1 + e.smile * 0.25 - op * 0.2) * 0.75);
    lip.visible = false; // the lip arc read as a stray pale hook in the mouth: the dark mouth shape alone reads cleaner
    lip.rotation.z = e.smile >= 0 ? Math.PI * 1.1 : Math.PI * 0.1;
    lip.scale.set(1, 0.3 + Math.abs(e.smile) * 0.35, 1);
    lip.position.y = e.smile >= 0 ? 0.012 : -0.016;
  }
  function hands(curlL = 0.3, curlR = 0.3, ptL = 0, ptR = 0) { // pt: the index finger straightens (pointing), the rest make a fist
    [curlL, curlR].forEach((c, i) => { const pt = i ? ptR : ptL; if (pt) c = Math.max(c, pt);
      fingers[i].forEach(([f, f2], k) => { const cc = k === 0 ? c * (1 - pt) : c; f.rotation.x = cc * 1.25 + k * 0.03 * cc; f2.rotation.x = cc * 1.4; }); fingers[i].thumb.rotation.x = 0.5 + c * 0.6; });
  }
  const PALM = new THREE.Vector3(0, -0.052, -0.014); // palm surface (wrist space)
  const P = {
    group: root, hips, torso, spine, chest, neck, head, arms, elbows, wrists, legs, knees, ankles, eyes,
    // Angles in radians. arm: [forward(-)/back(+), out], elbow: bend, leg: forward(-)/back(+), knee: bend.
    pose({ armL = [0, 0], armR = [0, 0], elbowL = 0.15, elbowR = 0.15, wristL = 0, wristR = 0, legL = 0, legR = 0, kneeL = 0.04, kneeR = 0.04,
      lean = 0, chestLean = 0, yaw = 0, pitch = 0, tilt = 0, bob = 0, twist = 0, side = 0, mouth: mo, curl = 0.3, curlL, curlR, pointL = 0, pointR = 0, breath = 0, ...f } = {}) {
      arms[0].rotation.set(armL[0], armL[2] || 0, -0.12 - armL[1]); arms[1].rotation.set(armR[0], -(armR[2] || 0), 0.12 + armR[1]);
      elbows[0].rotation.x = -elbowL; elbows[1].rotation.x = -elbowR;
      wrists[0].rotation.x = wristL; wrists[1].rotation.x = wristR;
      legs[0].rotation.x = legL; legs[1].rotation.x = legR; knees[0].rotation.x = kneeL; knees[1].rotation.x = kneeR;
      ankles[0].rotation.x = -(legL + kneeL) * 0.85; ankles[1].rotation.x = -(legR + kneeR) * 0.85;
      spine.rotation.set(lean, twist * 0.5, side); chest.rotation.set(chestLean - breath * 0.02, twist * 0.5, 0);
      chest.scale.set(1 + breath * 0.012, 1 + breath * 0.01, 1 + breath * 0.02);
      neck.rotation.set(pitch * 0.4, yaw * 0.4, tilt * 0.5); head.rotation.set(pitch * 0.6, yaw * 0.6, tilt * 0.5);
      // keep the feet on the ground when knees bend
      const drop = Math.max(0, Math.min(kneeL, kneeR) - 0.04) * 0.11;
      hips.position.y = HIP + bob - drop;
      hands(curlL ?? curl, curlR ?? curl, pointL, pointR);
      face({ ...f, open: mo !== undefined ? mo : f.open });
    },
    // natural walk: heel strike, knee bend in swing, counter-swinging arms, a little bounce and twist
    walk(phase, amt = 1, extra = {}) {
      const leg = (p) => ({ hip: -0.48 * Math.sin(p) * amt, knee: (0.1 + 0.75 * Math.pow(Math.max(0, Math.cos(p)), 1.6)) * amt });
      const l = leg(phase), r = leg(phase + Math.PI);
      P.pose({
        legL: l.hip, kneeL: l.knee, legR: r.hip, kneeR: r.knee,
        armL: [0.38 * Math.sin(phase) * amt, 0.06], armR: [-0.38 * Math.sin(phase) * amt, 0.06],
        elbowL: 0.25 + 0.2 * Math.max(0, -Math.sin(phase)) * amt, elbowR: 0.25 + 0.2 * Math.max(0, Math.sin(phase)) * amt,
        bob: (Math.abs(Math.cos(phase)) - 0.6) * 0.035 * amt, twist: -0.12 * Math.sin(phase) * amt, side: 0.025 * Math.cos(phase) * amt,
        lean: 0.04 * amt, ...extra,
      });
    },
    lookEyes(x = 0, y = 0) { eyes.forEach((b) => b.rotation.set(-y * 0.45, x * 0.55, 0)); },
    // Two-bone IK, analytic: the elbow angle is found so the hand point sits exactly as far from the
    // shoulder as the target (bisection — distance falls monotonically as the elbow bends), then the
    // whole arm is turned onto the target with a quaternion, twisted about the shoulder→target line so
    // the elbow points down and out (pole). point: 'hold' (fist centre), 'palm' or a Vector3 in wrist
    // space. Call after pose(). Returns the remaining gap in metres (0 unless out of reach).
    reach(i, target, { point = 'hold', pole } = {}) {
      const sho = arms[i], elb = elbows[i], wri = wrists[i], par = sho.parent;
      const local = point === 'hold' ? sho.userData.hold.position : point === 'palm' ? PALM : point;
      root.updateWorldMatrix(true, true);
      const inv = new THREE.Matrix4().copy(par.matrixWorld).invert();
      const T = target.clone().applyMatrix4(inv).sub(sho.position); // target from the shoulder, parent space
      const handAt = (e) => { // hand point from the shoulder, parent space, with the shoulder unrotated
        sho.quaternion.identity(); elb.rotation.x = e; sho.updateMatrixWorld(true);
        return wri.localToWorld(new THREE.Vector3().copy(local)).applyMatrix4(inv).sub(sho.position);
      };
      const d = T.length();
      let lo = -2.7, hi = -0.02; // lo: most bent (short), hi: straight (long)
      if (handAt(hi).length() <= d) lo = hi;
      else if (handAt(lo).length() >= d) hi = lo;
      else for (let k = 0; k < 40; k++) { const m = (lo + hi) / 2; if (handAt(m).length() > d) hi = m; else lo = m; }
      const e = (lo + hi) / 2;
      const h = handAt(e), elbowP = elb.position.clone().applyQuaternion(sho.quaternion); // (shoulder unrotated)
      // forearm-plane pole: elbow down, a little out to this arm's side and back
      const side = Math.sign(sho.position.x) || (i ? 1 : -1);
      const P0 = pole ? pole.clone() : new THREE.Vector3(side * 0.55, -1, -0.45);
      const q1 = new THREE.Quaternion().setFromUnitVectors(h.clone().normalize(), T.clone().normalize());
      const tn = T.clone().normalize();
      const proj = (v) => v.clone().sub(tn.clone().multiplyScalar(v.dot(tn)));
      const eNow = proj(elbowP.clone().applyQuaternion(q1)), want = proj(P0);
      let tw = 0;
      if (eNow.lengthSq() > 1e-10 && want.lengthSq() > 1e-10) { eNow.normalize(); want.normalize(); tw = Math.atan2(tn.dot(eNow.clone().cross(want)), eNow.dot(want)); }
      sho.quaternion.copy(new THREE.Quaternion().setFromAxisAngle(tn, tw).multiply(q1));
      elb.rotation.x = e;
      sho.updateMatrixWorld(true);
      return wri.localToWorld(new THREE.Vector3().copy(local)).distanceTo(target);
    },
    // world position of a hand point (for contact checks)
    handPoint(i, point = 'hold') { root.updateWorldMatrix(true, true); const l = point === 'hold' ? arms[i].userData.hold.position : point === 'palm' ? PALM : point; return wrists[i].localToWorld(new THREE.Vector3().copy(l)); },
    face, hands,
  };
  P.pose();
  return P;
}
