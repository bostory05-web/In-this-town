// Episode 003 props: the crew (people.js), the ghosts in the fog, the lashing on the
// mainmast, Ruth Okafor's pistol, the cabin key, the mother's cameo and the logbook
// pages (Finn's careful hand, and one line in another). Every flat thing that lies on
// something else sits a few millimetres proud of it; nothing is coplanar.
import * as THREE from 'three';
import { mulberry32 } from '../util.js';
import { std, shadowed } from '../builders.js';
import { canvas, toTex, cached, parchment } from '../textures.js';
import { buildPerson } from '../people.js';
import { CREW } from '../crew.js';

export const SCALE = 1.1; // people.js figures are ~1.6 m at height 1; the ship wants ~1.75 m sailors
export function crewMember(id) {
  const p = buildPerson(CREW[id].opts);
  p.h = (CREW[id].opts.height || 1) * SCALE; p.group.scale.setScalar(p.h); p.id = id;
  return p;
}

// ------------------------------------------------------------------ paper
const INK = 'rgba(22,14,8,0.94)';
function write(ctx, text, x, y, size, { font = 'Hand', color = INK, rot = 0, bold = 0.04 } = {}) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.font = `${size}px "${font}"`; ctx.fillStyle = color; ctx.strokeStyle = color;
  ctx.lineWidth = size * bold; ctx.strokeText(text, 0, 0); ctx.fillText(text, 0, 0); ctx.restore();
}
function ruled(ctx, W, H, y0 = 220, dy = 92) {
  ctx.strokeStyle = 'rgba(70,60,90,0.2)'; ctx.lineWidth = 5;
  for (let y = y0; y < H - 60; y += dy) { ctx.beginPath(); ctx.moveTo(60, y); ctx.lineTo(W - 50, y); ctx.stroke(); }
  ctx.strokeStyle = 'rgba(150,40,30,0.25)'; ctx.beginPath(); ctx.moveTo(150, 60); ctx.lineTo(150, H - 40); ctx.stroke();
}
// kind: 'captain' (the ship's log, Crane's hand), 'finn' (a night's entry), 'last' (the last page)
export function pageTexture(kind) {
  return cached('ep3-page-' + kind, () => {
    const W = 1024, H = 1366, c = canvas(W, H), ctx = c.getContext('2d'); parchment(c, { captain: 61, finn: 62, last: 63, blank: 64 }[kind], 0.35);
    ruled(ctx, W, H);
    const r = mulberry32(kind.length * 7 + 3);
    if (kind === 'captain') {
      ['Octr. the 9th, 1751', 'Fog since the morning', 'watch. No wind. Drifting.', 'Lat. 45° 20′ N', 'J. Pike lost overboard', 'in the middle watch.', 'God rest him.', ''].forEach((l, k) => write(ctx, l, 180, 200 + k * 92, k ? 64 : 70, { rot: (r() - 0.5) * 0.02 }));
    } else if (kind === 'finn') {
      write(ctx, 'Night the 11th', 180, 200, 62);
      ['Mother is calling.', 'She sounds so close.', 'I will not answer.', 'I will not answer.', 'I will not answer.', 'I will not answer.', 'I will not answer.'].forEach((l, k) => write(ctx, l, 180, 292 + k * 92, 58, { rot: (r() - 0.5) * 0.012 }));
    } else if (kind === 'last') {
      write(ctx, 'Night the 15th', 180, 200, 62);
      ['She is at the window.', 'I will not answer.', 'I will not answer.'].forEach((l, k) => write(ctx, l, 180, 292 + k * 92, 58, { rot: (r() - 0.5) * 0.012 }));
      // the other hand: larger, slanted, a long loose stroke in faded brown-black ink
      write(ctx, 'Come home,', 170, 840, 92, { font: 'Aurore', color: 'rgba(48,26,20,0.9)', rot: -0.07, bold: 0.03 });
      write(ctx, 'Finn.', 420, 990, 110, { font: 'Aurore', color: 'rgba(48,26,20,0.9)', rot: -0.07, bold: 0.03 });
    }
    return toTex(c);
  });
}
// Mother's portrait: a painted silhouette cameo, the kind sailors carried
export function cameoTexture() {
  return cached('ep3-cameo', () => {
    const W = 512, H = 640, c = canvas(W, H), x = c.getContext('2d');
    const g = x.createRadialGradient(W / 2, H * 0.42, 40, W / 2, H / 2, 330); g.addColorStop(0, '#e9dcc0'); g.addColorStop(1, '#a8957a');
    x.fillStyle = g; x.fillRect(0, 0, W, H);
    x.fillStyle = '#1c1714'; x.beginPath();
    // profile facing right: bun, forehead, nose, lips, chin, neck, shoulders
    x.moveTo(150, 600); x.bezierCurveTo(150, 520, 180, 470, 220, 440); x.lineTo(222, 395);
    x.bezierCurveTo(205, 380, 190, 350, 196, 320); x.bezierCurveTo(160, 315, 120, 280, 130, 230);
    x.bezierCurveTo(140, 175, 200, 150, 240, 160); x.bezierCurveTo(300, 150, 335, 190, 340, 240);
    x.lineTo(338, 262); x.lineTo(362, 300); x.lineTo(344, 306); x.bezierCurveTo(350, 316, 346, 322, 340, 326);
    x.bezierCurveTo(346, 332, 344, 340, 336, 345); x.bezierCurveTo(338, 362, 326, 376, 300, 380);
    x.bezierCurveTo(290, 395, 292, 420, 300, 440); x.bezierCurveTo(350, 470, 380, 520, 380, 600); x.closePath(); x.fill();
    x.beginPath(); x.ellipse(150, 205, 48, 52, 0, 0, Math.PI * 2); x.fill(); // the bun
    return toTex(c);
  });
}

// ------------------------------------------------------------------ logbook
// An open book lying on a surface at y = 0: cover, page block, two page planes 2.5 mm
// above the block. setPages('captain', 'blank') swaps the textures.
export function buildLogbook() {
  const g = new THREE.Group();
  const leather = std({ color: 0x2c1a12, roughness: 0.7 });
  const cover = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.012, 0.34), leather)); cover.position.y = 0.006; g.add(cover);
  const block = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.49, 0.02, 0.32), std({ color: 0xd4c098, roughness: 0.9 }))); block.position.y = 0.022; g.add(block);
  const mk = () => { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.235, 0.31), std({ roughness: 0.9 })); m.rotation.x = -Math.PI / 2; m.receiveShadow = true; g.add(m); return m; };
  const L = mk(), R = mk(); L.position.set(-0.122, 0.0345, 0); R.position.set(0.122, 0.0345, 0);
  g.userData.setPages = (a, b) => { L.material.map = pageTexture(a); R.material.map = pageTexture(b); L.material.needsUpdate = R.material.needsUpdate = true; };
  g.userData.setPages('captain', 'blank');
  return g;
}
// The closed book, carried
export function buildClosedBook() {
  const g = new THREE.Group();
  const leather = std({ color: 0x2c1a12, roughness: 0.7 });
  g.add(shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.05, 0.34), leather)));
  const pages = new THREE.Mesh(new THREE.BoxGeometry(0.245, 0.034, 0.32), std({ color: 0xd4c098, roughness: 0.9 })); pages.position.x = 0.012; g.add(pages);
  return g;
}

// ------------------------------------------------------------------ ghosts
// A woman in a long dress, as one revolved silhouette, with two arms that can beckon.
// Unlit and faded toward the hem, so she seems to stand on the fog rather than the water.
const GHOST_PROFILE = [[0.001, 0], [0.4, 0.02], [0.36, 0.3], [0.29, 0.7], [0.21, 0.95], [0.155, 1.06], [0.18, 1.2], [0.2, 1.31], [0.215, 1.4], [0.13, 1.45], [0.06, 1.49],
  [0.06, 1.53], [0.1, 1.56], [0.125, 1.64], [0.12, 1.72], [0.085, 1.78], [0.001, 1.8]];
let ghostGeo = null, armGeo = null;
function ghostGeometry() {
  if (ghostGeo) return ghostGeo;
  // long hair falls down the back: push the profile out behind the head and shoulders
  ghostGeo = new THREE.LatheGeometry(GHOST_PROFILE.map(([r, y]) => new THREE.Vector2(r, y)), 28);
  const p = ghostGeo.attributes.position, col = [];
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i), z = p.getZ(i);
    if (y > 1.25 && z < 0) p.setZ(i, z * (1 + 0.35 * THREE.MathUtils.smoothstep(y, 1.25, 1.55)));
    const a = THREE.MathUtils.smoothstep(y, 0.0, 0.75);
    col.push(1, 1, 1, a);
  }
  ghostGeo.setAttribute('color', new THREE.Float32BufferAttribute(col, 4));
  ghostGeo.computeVertexNormals();
  armGeo = new THREE.CapsuleGeometry(0.045, 0.56, 4, 10); armGeo.translate(0, -0.3, 0);
  return ghostGeo;
}
export function buildGhost(color = 0xdfe8f0) {
  const geo = ghostGeometry();
  const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.5, vertexColors: true, fog: true, depthWrite: true });
  const armMat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.5, fog: true });
  const g = new THREE.Group();
  const body = new THREE.Mesh(geo, mat); body.renderOrder = 2; g.add(body);
  const arms = [-1, 1].map((s) => { const a = new THREE.Group(); a.position.set(s * 0.2, 1.38, 0.02); g.add(a); const m = new THREE.Mesh(armGeo, armMat); m.renderOrder = 3; a.add(m); return a; });
  return {
    group: g, mat, arms,
    set(op, { reach = 0, sway = 0, t = 0 } = {}) {
      g.visible = op > 0.002; mat.opacity = op; armMat.opacity = op;
      arms[0].rotation.set(-0.08 + Math.sin(t * 0.7) * 0.04 * sway, 0, -0.08);
      arms[1].rotation.set(-0.08 - reach * 1.25 + Math.sin(t * 1.3) * 0.12 * reach, 0, 0.08 + reach * 0.15);
      g.rotation.z = Math.sin(t * 0.5) * 0.02 * sway;
    },
  };
}

// ------------------------------------------------------------------ fog wisps
export function wispTexture() {
  return cached('ep3-wisp', () => {
    const N = 256, c = canvas(N, N), x = c.getContext('2d'), r = mulberry32(9);
    for (let k = 0; k < 26; k++) {
      const px = N / 2 + (r() - 0.5) * N * 0.45, py = N / 2 + (r() - 0.5) * N * 0.25, rad = 30 + r() * 60;
      const g = x.createRadialGradient(px, py, 0, px, py, rad); g.addColorStop(0, 'rgba(255,255,255,0.16)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = g; x.beginPath(); x.arc(px, py, rad, 0, 7); x.fill();
    }
    const t = toTex(c); return t;
  });
}
// Drifting fog banks: additive sprites, so their draw order never matters (no popping)
export function buildWisps(n = 46, seed = 4, R = 46) {
  const r = mulberry32(seed), group = new THREE.Group(), list = [];
  const mat = new THREE.SpriteMaterial({ map: wispTexture(), color: 0xffffff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: true, opacity: 0.5 });
  for (let i = 0; i < n; i++) {
    const s = new THREE.Sprite(mat); const a = r() * Math.PI * 2, d = 6 + r() * R;
    s.userData = { x: Math.cos(a) * d, z: Math.sin(a) * d, y: 0.6 + r() * 4.5, sc: 9 + r() * 14, sp: 0.25 + r() * 0.5, ph: r() * 9 };
    group.add(s); list.push(s);
  }
  return {
    group, mat,
    update(t, cx, cz, { k = 1, color = [1, 1, 1], drift = 1 } = {}) {
      group.visible = k > 0.002; mat.opacity = k; mat.color.setRGB(...color);
      for (const s of list) {
        const u = s.userData; let x = u.x + ((t * u.sp * drift + u.ph * 10) % 100) - 50;
        s.position.set(cx + x, u.y + Math.sin(t * 0.2 + u.ph) * 0.3, cz + u.z); s.scale.set(u.sc * 1.8, u.sc * 0.55, 1);
      }
    },
  };
}

// ------------------------------------------------------------------ the lashing (Haldor and the mainmast)
// Loops are ellipses around the mast and the man in front of it, in the mast's frame:
// the mast at the origin, the man at (-d, 0, 0). snapped() shows torn ends instead.
export function buildLashing(rope = 0x8a7550) {
  const mat = std({ color: rope, roughness: 1 });
  const loops = new THREE.Group(), torn = new THREE.Group(), g = new THREE.Group(); g.add(loops, torn);
  const loop = (y, a, b, cx) => {
    const pts = []; for (let i = 0; i <= 48; i++) { const t = (i / 48) * Math.PI * 2; pts.push(new THREE.Vector3(cx + Math.cos(t) * a, y + Math.sin(t * 2) * 0.012, Math.sin(t) * b)); }
    const m = shadowed(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 64, 0.022, 6, true), mat)); loops.add(m); return m;
  };
  g.userData.build = (d, specs) => { // specs: [[y, halfDepthOfMan], ...]
    loops.clear(); torn.clear();
    for (const [y, hb, hw] of specs) loop(y, (d + 0.36 + hb) / 2 + 0.03, hw, -(d + hb - 0.36) / 2);
    // torn: a short wrap left around the mast, ends hanging, and pieces on the deck
    for (const [y] of specs) {
      const pts = []; for (let i = 0; i <= 24; i++) { const t = -0.5 + (i / 24) * Math.PI * 1.6; pts.push(new THREE.Vector3(Math.cos(t) * 0.38, y, Math.sin(t) * 0.38)); }
      pts.push(new THREE.Vector3(-0.42, y - 0.2, -0.32), new THREE.Vector3(-0.44, y - 0.45, -0.28));
      torn.add(shadowed(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.022, 6), mat)));
    }
    const r = mulberry32(7);
    for (let k = 0; k < 4; k++) {
      const pts = [], x0 = -0.8 - r() * 0.8, z0 = (r() - 0.5) * 1.4, a = r() * 3;
      for (let i = 0; i < 6; i++) pts.push(new THREE.Vector3(x0 + Math.cos(a + i * 0.4) * i * 0.11, 0.024, z0 + Math.sin(a + i * 0.4) * i * 0.11));
      torn.add(shadowed(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 20, 0.022, 6), mat)));
    }
  };
  g.userData.state = (s) => { loops.visible = s === 'tied'; torn.visible = s === 'torn'; };
  return g;
}

// ------------------------------------------------------------------ small things
export function buildPistol() { // lies on its side; origin at its lowest point
  const g = new THREE.Group(), steel = std({ color: 0x3a3a3e, metalness: 0.85, roughness: 0.35 }), wood = std({ color: 0x4a2a16, roughness: 0.6 }), brass = std({ color: 0xb08a3a, metalness: 0.85, roughness: 0.3 });
  const barrel = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.013, 0.26, 10), steel)); barrel.rotation.z = Math.PI / 2; barrel.position.set(0.1, 0.016, 0); g.add(barrel);
  const stock = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.026, 0.03), wood)); stock.position.set(0.03, 0.014, 0); g.add(stock);
  const grip = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.03, 0.036), wood)); grip.rotation.y = 0; grip.rotation.z = 0; grip.position.set(-0.11, 0.016, 0.045); grip.rotation.y = -0.6; g.add(grip);
  const butt = shadowed(new THREE.Mesh(new THREE.SphereGeometry(0.024, 10, 8), brass)); butt.position.set(-0.165, 0.024, 0.085); g.add(butt);
  const lock = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.012, 0.016), steel); lock.position.set(-0.01, 0.034, 0.0); g.add(lock);
  const guard = new THREE.Mesh(new THREE.TorusGeometry(0.018, 0.003, 4, 10, Math.PI), brass); guard.rotation.x = Math.PI / 2; guard.position.set(-0.04, 0.016, 0.022); g.add(guard);
  return g;
}
export function buildKey() {
  const g = new THREE.Group(), brass = std({ color: 0xb89048, metalness: 0.9, roughness: 0.28 });
  const bow = new THREE.Mesh(new THREE.TorusGeometry(0.018, 0.005, 6, 14), brass); bow.position.x = -0.06; g.add(bow);
  const shank = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.1, 6), brass); shank.rotation.z = Math.PI / 2; shank.position.x = 0.008; g.add(shank);
  const bit = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.018, 0.004), brass); bit.position.set(0.048, -0.01, 0); g.add(bit);
  return g;
}
export function buildCameo() { // lies flat, origin at its underside
  const g = new THREE.Group(), brass = std({ color: 0xb08a3a, metalness: 0.9, roughness: 0.3 });
  const back = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.008, 28), brass)); back.scale.z = 1.25; back.position.y = 0.004; g.add(back);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.005, 6, 32), brass); rim.rotation.x = Math.PI / 2; rim.scale.y = 1.25; rim.position.y = 0.009; g.add(rim);
  const face = new THREE.Mesh(new THREE.CircleGeometry(0.046, 32), std({ map: cameoTexture(), roughness: 0.4 })); face.rotation.x = -Math.PI / 2; face.scale.y = 1.25; face.position.y = 0.0105; g.add(face);
  return g;
}
export function buildBandana(color = 0x8a1a1a) { // a cloth tied to a rail: knot and a flapping tail
  const g = new THREE.Group(), mat = std({ color, roughness: 0.9, side: THREE.DoubleSide });
  const knot = shadowed(new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), mat)); g.add(knot);
  const geo = new THREE.PlaneGeometry(0.5, 0.14, 12, 2); geo.translate(0.25, 0, 0);
  const tail = shadowed(new THREE.Mesh(geo, mat)); g.add(tail);
  const base = geo.attributes.position.array.slice();
  g.userData.update = (t, wind = 1) => {
    const p = geo.attributes.position.array;
    for (let i = 0; i < p.length; i += 3) { const x = base[i]; p[i + 2] = Math.sin(t * 5 + x * 9) * 0.05 * x * 2 * wind; p[i + 1] = base[i + 1] - x * x * (1.4 - wind) * 0.8; }
    geo.attributes.position.needsUpdate = true; geo.computeVertexNormals();
  };
  return g;
}
