// LOST LEGENDS — Ep14 props: MrBeast's treasure chest (a big iron-banded chest heaped with gold coins and a few bars),
// a heap of coins for the deck, and a stack of gold bars. Bright, not mirror-metal: the sea set has no reflection map.
import * as THREE from 'three';
import { mulberry32 } from '../util.js';
import { std, shadowed } from '../builders.js';
import { buildChest } from '../ep4/props.js';

const GOLD = () => std({ color: 0xf4c232, metalness: 0.35, roughness: 0.32, emissive: 0x4a3000 });
const GOLD_DK = () => std({ color: 0xd99a1c, metalness: 0.35, roughness: 0.4, emissive: 0x2a1800 });

function coins(g, n, rnd, place) { // n flat coins (4.5 cm), each placed by place(i) -> [x, y, z, tiltX, tiltZ]
  const geo = new THREE.CylinderGeometry(0.0225, 0.0225, 0.005, 16), m1 = GOLD(), m2 = GOLD_DK();
  for (let i = 0; i < n; i++) { const [x, y, z, ax, az] = place(i); const c = new THREE.Mesh(geo, rnd() < 0.7 ? m1 : m2);
    c.position.set(x, y, z); c.rotation.set(ax, rnd() * 6.3, az); g.add(c); }
}
export function buildBar() { // a gold bar 0.18 x 0.05 x 0.08, origin at its base centre
  const g = new THREE.BoxGeometry(0.18, 0.05, 0.08); g.translate(0, 0.025, 0);
  return shadowed(new THREE.Mesh(g, GOLD()));
}
// the chest: scale k (1 = the 0.9 m ep4 chest); open: lid angle (0 shut .. 1 wide open); returns { group, lid, open(f) }
export function buildGoldChest(k = 1.35, seed = 7) {
  const rnd = mulberry32(seed), C = buildChest(true), g = new THREE.Group(); g.add(C.group); C.group.scale.setScalar(k);
  const W = 0.9, D = 0.55, H = 0.45;
  // the heap: the ep4 dome in bright gold, coins scattered over it, three bars sticking out
  const fill = C.group.children.find((m) => m.isMesh && m.geometry.type === 'SphereGeometry'); fill.material = GOLD(); fill.scale.y = 0.16;
  coins(C.group, 140, rnd, () => { const u = rnd() * 2 - 1, v = rnd() * 2 - 1, r = Math.min(1, Math.hypot(u, v)); const h = 0.16 * Math.sqrt(Math.max(0, 1 - r * r));
    return [u * (W / 2 - 0.08), H - 0.03 + h, v * (D / 2 - 0.08), (rnd() - 0.5) * 0.7, (rnd() - 0.5) * 0.7]; });
  for (const [x, z, ry, rz] of [[-0.22, 0.05, 0.3, 0.35], [0.18, -0.06, -0.5, -0.3], [0.02, 0.1, 1.3, 0.2]]) { const b = buildBar(); b.position.set(x, H + 0.06, z); b.rotation.set(0, ry, rz); C.group.add(b); }
  const open = (f) => { C.lid.rotation.x = -1.9 * f; fill.visible = true; };
  return { group: g, lid: C.lid, open };
}
// coins spilled on the deck round a point (radius r), origin on the deck
export function buildSpill(n = 40, r = 0.45, seed = 3) {
  const rnd = mulberry32(seed), g = new THREE.Group();
  coins(g, n, rnd, () => { const a = rnd() * 6.3, d = r * Math.sqrt(rnd()); return [Math.cos(a) * d, 0.003 + rnd() * 0.004, Math.sin(a) * d * 0.7, (rnd() - 0.5) * 0.1, (rnd() - 0.5) * 0.1]; });
  return g;
}
