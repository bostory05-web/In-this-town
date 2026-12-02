// Liquid surface reconstruction: particles -> smooth scalar field on a grid
// fitted to the particle bounds -> marching cubes, with normals from the field
// gradient (smooth shading).
import { edgeTable, triTable } from 'three/examples/jsm/objects/MarchingCubes.js';

const EDGE = [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]];
const CORNER = [[0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0], [0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]];

export class Surface {
  constructor({ cell = 0.03, radius = 0.095, iso = 0.32, maxVerts = 3_000_000 } = {}) {
    this.cell = cell; this.R = radius; this.iso = iso;
    this.pos = new Float32Array(maxVerts * 3); this.nrm = new Float32Array(maxVerts * 3);
    this.field = null; this.cap = 0;
  }

  build(px, count) {
    // bounds
    let x0 = 1e9, y0 = 1e9, z0 = 1e9, x1 = -1e9, y1 = -1e9, z1 = -1e9;
    for (let i = 0; i < count; i++) {
      const x = px[i * 3], y = px[i * 3 + 1], z = px[i * 3 + 2];
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z;
    }
    if (count === 0) return 0;
    const c = this.cell, R = this.R, m = R + c * 2;
    x0 -= m; y0 = Math.max(-c, y0 - m); z0 -= m; x1 += m; y1 += m; z1 += m;
    const nx = Math.ceil((x1 - x0) / c) + 1, ny = Math.ceil((y1 - y0) / c) + 1, nz = Math.ceil((z1 - z0) / c) + 1;
    const N = nx * ny * nz;
    if (N > this.cap) { this.field = new Float32Array(N); this.cap = N; } else this.field.fill(0, 0, N);
    const F = this.field, R2 = R * R, rc = Math.ceil(R / c);
    const sx = ny * nz, sy = nz;
    for (let i = 0; i < count; i++) {
      const x = px[i * 3], y = px[i * 3 + 1], z = px[i * 3 + 2];
      const ci = Math.round((x - x0) / c), cj = Math.round((y - y0) / c), ck = Math.round((z - z0) / c);
      for (let a = Math.max(0, ci - rc); a <= Math.min(nx - 1, ci + rc); a++) {
        const dx = x0 + a * c - x, dx2 = dx * dx;
        if (dx2 > R2) continue;
        for (let b = Math.max(0, cj - rc); b <= Math.min(ny - 1, cj + rc); b++) {
          const dy = y0 + b * c - y, dxy = dx2 + dy * dy;
          if (dxy > R2) continue;
          const base = a * sx + b * sy;
          for (let k = Math.max(0, ck - rc); k <= Math.min(nz - 1, ck + rc); k++) {
            const dz = z0 + k * c - z, r2 = dxy + dz * dz;
            if (r2 >= R2) continue;
            const q = 1 - r2 / R2;
            F[base + k] += q * q * q;
          }
        }
      }
    }
    // smooth the field (separable 3-tap blur, two passes) -> calmer, glassier surface
    if (!this.tmp || this.tmp.length < N) this.tmp = new Float32Array(N);
    const Tm = this.tmp;
    for (let pass = 0; pass < 2; pass++) {
      for (const [stride, len, other] of [[sx, nx, 0], [sy, ny, 1], [1, nz, 2]]) {
        Tm.set(F.subarray(0, N));
        for (let i = 0; i < N; i++) {
          const coord = other === 0 ? Math.floor(i / sx) : other === 1 ? Math.floor(i / sy) % ny : i % nz;
          const a = coord > 0 ? Tm[i - stride] : Tm[i], b = coord < len - 1 ? Tm[i + stride] : Tm[i];
          F[i] = 0.25 * a + 0.5 * Tm[i] + 0.25 * b;
        }
      }
    }
    // marching cubes
    const iso = this.iso, P = this.pos, Nn = this.nrm;
    let v = 0;
    const vals = new Float32Array(8), vx = new Float32Array(36), gr = new Float32Array(36);
    const g = (a, b, k) => {
      // gradient by central differences (clamped)
      const i0 = Math.max(0, a - 1), i1 = Math.min(nx - 1, a + 1), j0 = Math.max(0, b - 1), j1 = Math.min(ny - 1, b + 1), k0 = Math.max(0, k - 1), k1 = Math.min(nz - 1, k + 1);
      return [F[i1 * sx + b * sy + k] - F[i0 * sx + b * sy + k], F[a * sx + j1 * sy + k] - F[a * sx + j0 * sy + k], F[a * sx + b * sy + k1] - F[a * sx + b * sy + k0]];
    };
    const maxV = P.length / 3 - 16;
    for (let a = 0; a < nx - 1; a++) for (let b = 0; b < ny - 1; b++) {
      const rowBase = a * sx + b * sy;
      for (let k = 0; k < nz - 1; k++) {
        let idx = 0;
        for (let q = 0; q < 8; q++) {
          const cc = CORNER[q];
          const val = F[rowBase + cc[0] * sx + cc[1] * sy + cc[2] + k];
          vals[q] = val;
          if (val > iso) idx |= 1 << q;
        }
        const em = edgeTable[idx];
        if (em === 0) continue;
        for (let e = 0; e < 12; e++) {
          if (!(em & (1 << e))) continue;
          const [c0, c1] = EDGE[e];
          const t = (iso - vals[c0]) / (vals[c1] - vals[c0]);
          const A = CORNER[c0], B = CORNER[c1];
          vx[e * 3] = x0 + (a + A[0] + (B[0] - A[0]) * t) * c;
          vx[e * 3 + 1] = y0 + (b + A[1] + (B[1] - A[1]) * t) * c;
          vx[e * 3 + 2] = z0 + (k + A[2] + (B[2] - A[2]) * t) * c;
          const gA = g(a + A[0], b + A[1], k + A[2]), gB = g(a + B[0], b + B[1], k + B[2]);
          gr[e * 3] = -(gA[0] + (gB[0] - gA[0]) * t); gr[e * 3 + 1] = -(gA[1] + (gB[1] - gA[1]) * t); gr[e * 3 + 2] = -(gA[2] + (gB[2] - gA[2]) * t);
        }
        const tb = idx << 4;
        for (let q = 0; triTable[tb + q] !== -1 && v < maxV; q++) {
          const e = triTable[tb + q];
          P[v * 3] = vx[e * 3]; P[v * 3 + 1] = Math.max(0.001, vx[e * 3 + 1]); P[v * 3 + 2] = vx[e * 3 + 2];
          const l = Math.hypot(gr[e * 3], gr[e * 3 + 1], gr[e * 3 + 2]) || 1;
          Nn[v * 3] = gr[e * 3] / l; Nn[v * 3 + 1] = gr[e * 3 + 1] / l; Nn[v * 3 + 2] = gr[e * 3 + 2] / l;
          v++;
        }
      }
    }
    return v;
  }
}
