// 2D outlines (metres, CCW) for every shape, polygon offsetting (clearance and
// chamfer), and mesh builders for the plate-with-hole and the extruded piece.
import { ShapeUtils, Vector2 } from 'three';

const circle = (r, n = 64, cx = 0, cy = 0, a0 = 0) => Array.from({ length: n }, (_, i) => { const a = a0 + (i / n) * Math.PI * 2; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; });

export const SHAPES = [
  { id: 'circle', color: '#ff6b8a', poly: () => circle(0.12, 72) },
  { id: 'square', color: '#ffb547', poly: () => [[-0.115, -0.115], [0.115, -0.115], [0.115, 0.115], [-0.115, 0.115]] },
  { id: 'triangle', color: '#5bd17c', poly: () => { const r = 0.15; return [0, 1, 2].map((i) => [Math.cos(-Math.PI / 2 + i * 2.0944 + Math.PI) * r, Math.sin(-Math.PI / 2 + i * 2.0944 + Math.PI) * r]).reverse(); } },
  { id: 'star', color: '#ffd43b', poly: () => Array.from({ length: 10 }, (_, i) => { const a = Math.PI / 2 + (i / 10) * Math.PI * 2, r = i % 2 ? 0.068 : 0.155; return [Math.cos(a) * r, Math.sin(a) * r]; }) },
  { id: 'heart', color: '#ff4d6d', poly: () => {
    // two round lobes + a tip, soft cleft (like a real toy heart)
    const r = 0.068, cx = 0.052, cy = 0.035, tip = [0, -0.125];
    const tang = (C, sgn) => { const dx = tip[0] - C[0], dy = tip[1] - C[1], d = Math.hypot(dx, dy); const base = Math.atan2(dy, dx), off = Math.acos(r / d); return base + sgn * off; };
    const yi = cy + Math.sqrt(r * r - cx * cx); // lobes meet at (0, yi)
    const pts = [tip];
    // right lobe: from its tangent point, counter-clockwise up and over to the cleft
    const aR0 = tang([cx, cy], 1), aR1 = Math.atan2(yi - cy, -cx);
    let a0 = aR0, a1 = aR1; while (a1 < a0) a1 += Math.PI * 2;
    for (let i = 0; i <= 28; i++) { const a = a0 + (a1 - a0) * (i / 28); pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); }
    // left lobe: from the cleft over the top to its tangent point
    const aL0 = Math.atan2(yi - cy, cx), aL1 = tang([-cx, cy], -1);
    a0 = aL0; a1 = aL1; while (a1 < a0) a1 += Math.PI * 2;
    for (let i = 1; i <= 28; i++) { const a = a0 + (a1 - a0) * (i / 28); pts.push([-cx + Math.cos(a) * r, cy + Math.sin(a) * r]); }
    return pts.filter((p, i) => { const q = pts[(i + 1) % pts.length]; return Math.hypot(p[0] - q[0], p[1] - q[1]) > 1e-4; });
  } },
  { id: 'gear', color: '#4dabf7', poly: () => { const pts = [], teeth = 12, ro = 0.14, ri = 0.112; for (let k = 0; k < teeth; k++) { const a = (k / teeth) * Math.PI * 2, w = (Math.PI * 2) / teeth; for (const [f, r] of [[0, ri], [0.12, ri], [0.25, ro], [0.5, ro], [0.63, ri], [1, ri]]) { if (f === 1) continue; pts.push([Math.cos(a + f * w) * r, Math.sin(a + f * w) * r]); } } return pts; } },
  { id: 'jigsaw', color: '#9775fa', poly: () => {
    // square with knobs on the right & top edges, sockets on the left & bottom
    const s = 0.095, L = 2 * s, pts = [];
    const edge = (A, B, dir) => {
      const ux = (B[0] - A[0]) / L, uy = (B[1] - A[1]) / L, nx = uy, ny = -ux; // outward normal (CCW)
      const P = (u, v) => [A[0] + ux * u + nx * v * dir * -1, A[1] + uy * u + ny * v * dir * -1];
      const r = 0.13 * L, cu = 0.5 * L, cv = 0.15 * L;
      pts.push(P(0, 0), P(0.36 * L, 0), P(0.39 * L, 0.03 * L));
      for (let i = 0; i <= 22; i++) { const th = Math.PI + 0.85 - (i / 22) * (Math.PI + 1.7); pts.push(P(cu + Math.cos(th) * r, cv + Math.sin(th) * r)); }
      pts.push(P(0.61 * L, 0.03 * L), P(0.64 * L, 0));
    };
    edge([-s, -s], [s, -s], -1); edge([s, -s], [s, s], 1); edge([s, s], [-s, s], 1); edge([-s, s], [-s, -s], -1);
    return pts.filter((p, i) => { const q = pts[(i + 1) % pts.length]; return Math.hypot(p[0] - q[0], p[1] - q[1]) > 1e-4; });
  } },
];

export function area(poly) { let a = 0; for (let i = 0; i < poly.length; i++) { const p = poly[i], q = poly[(i + 1) % poly.length]; a += p[0] * q[1] - q[0] * p[1]; } return a / 2; }
export function ccw(poly) { return area(poly) < 0 ? [...poly].reverse() : poly; }

// offset a CCW polygon by d (d > 0 grows it), mitre limited
export function offset(poly, d) {
  const n = poly.length, out = [];
  for (let i = 0; i < n; i++) {
    const a = poly[(i - 1 + n) % n], b = poly[i], c = poly[(i + 1) % n];
    const e1 = [b[0] - a[0], b[1] - a[1]], e2 = [c[0] - b[0], c[1] - b[1]];
    const l1 = Math.hypot(...e1), l2 = Math.hypot(...e2);
    const n1 = [e1[1] / l1, -e1[0] / l1], n2 = [e2[1] / l2, -e2[0] / l2];
    const bx = n1[0] + n2[0], by = n1[1] + n2[1];
    let k = Math.min(4, 2 / Math.max(0.25, 1 + n1[0] * n2[0] + n1[1] * n2[1]));
    // concave corner (w.r.t. the offset direction): limit the mitre so the outline cannot fold over itself
    const cross = e1[0] * e2[1] - e1[1] * e2[0];
    if (cross < 0 && d > 0) k = Math.min(k, 1.0);
    out.push([b[0] + bx * d * k * 0.5 * (Math.hypot(bx, by) > 1e-9 ? 1 : 0), b[1] + by * d * k * 0.5]);
  }
  return out;
}

const tri = (contour, holes = []) => ShapeUtils.triangulateShape(contour.map((p) => new Vector2(p[0], p[1])), holes.map((h) => h.map((p) => new Vector2(p[0], p[1]))));

// plate (top at y = 0) with a chamfered hole; returns {positions:Float32Array, indices:Uint32Array}
export function plateMesh(hole, { half = 0.34, T = 0.07, chamfer = 0.012 } = {}) {
  const P = ccw(hole), Q = offset(P, chamfer);
  const rect = [[-half, -half], [half, -half], [half, half], [-half, half]];
  const pos = [], idx = [];
  const v = (x, y, z) => { pos.push(x, y, z); return pos.length / 3 - 1; };
  // NB: 2D (x, y) maps to 3D (x, -z) so that looking down the outline reads the same
  const V = (p, y) => v(p[0], y, -p[1]);
  // top: rect minus Q
  { const Qr = [...Q].reverse(); const base = pos.length / 3; [...rect, ...Qr].forEach((p) => V(p, 0)); for (const t of tri(rect, [Qr])) idx.push(base + t[0], base + t[2], base + t[1]); }
  // bottom: rect minus P
  { const Pr = [...P].reverse(); const base = pos.length / 3; [...rect, ...Pr].forEach((p) => V(p, -T)); for (const t of tri(rect, [Pr])) idx.push(base + t[0], base + t[1], base + t[2]); }
  // chamfer ring (Q at y=0 -> P at y=-chamfer) and hole walls (P down to -T)
  const n = P.length;
  const qT = Q.map((p) => V(p, 0)), pC = P.map((p) => V(p, -chamfer)), pB = P.map((p) => V(p, -T));
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    idx.push(qT[i], pC[i], qT[j], qT[j], pC[i], pC[j]);
    idx.push(pC[i], pB[i], pC[j], pC[j], pB[i], pB[j]);
  }
  // outer sides
  const r0 = rect.map((p) => V(p, 0)), r1 = rect.map((p) => V(p, -T));
  for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; idx.push(r0[i], r0[j], r1[i], r1[i], r0[j], r1[j]); }
  return { positions: new Float32Array(pos), indices: new Uint32Array(idx) };
}

// extruded piece: list of convex prisms (for physics) + a closed mesh (for rendering)
// Hertel–Mehlhorn: greedily merge triangles across shared edges while the union stays convex
function convexPieces(P, tris) {
  let polys = tris.map((t) => { const a = P[t[0]], b = P[t[1]], c = P[t[2]]; const cr = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); return cr >= 0 ? [t[0], t[1], t[2]] : [t[0], t[2], t[1]]; });
  const convex = (poly) => { for (let i = 0; i < poly.length; i++) { const a = P[poly[i]], b = P[poly[(i + 1) % poly.length]], c = P[poly[(i + 2) % poly.length]]; if ((b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]) < -1e-12) return false; } return true; };
  let merged = true;
  while (merged) {
    merged = false;
    outer: for (let i = 0; i < polys.length; i++) for (let j = i + 1; j < polys.length; j++) {
      const A = polys[i], B = polys[j];
      for (let a = 0; a < A.length; a++) {
        const u = A[a], v = A[(a + 1) % A.length];
        const b = B.findIndex((x, k) => x === v && B[(k + 1) % B.length] === u);
        if (b < 0) continue;
        // splice: A ... u, [B from after u ... before v], v ...
        const Bseq = []; for (let k = 2; k < B.length; k++) Bseq.push(B[(b + k) % B.length]);
        const U = [...A.slice(0, a + 1), ...Bseq, ...A.slice(a + 1)];
        if (convex(U)) { polys[i] = U; polys.splice(j, 1); merged = true; break outer; }
      }
    }
  }
  return polys;
}

export function pieceParts(outline, H = 0.1) {
  const P = ccw(outline);
  const tris = tri(P);
  const pieces = convexPieces(P, tris);
  const prisms = pieces.map((poly) => {
    const pts = [];
    for (const k of poly) for (const y of [-H / 2, H / 2]) pts.push(P[k][0], y, -P[k][1]);
    return new Float32Array(pts);
  });
  return { P, tris, prisms, H, pieces: pieces.length };
}
