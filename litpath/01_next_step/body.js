// The figure: a pose becomes joints (two-bone IK), the joints become one smooth skin (a blended distance field, meshed every frame).
export const V = (x, y, z) => [x, y, z], add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = (a) => Math.hypot(a[0], a[1], a[2]), mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k], nrm = (a) => mul(a, 1 / (len(a) || 1));
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], mix3 = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
export const rot = (v, ax, a) => { const c = Math.cos(a), s = Math.sin(a), d = dot(ax, v) * (1 - c), q = cross(ax, v); return [v[0] * c + q[0] * s + ax[0] * d, v[1] * c + q[1] * s + ax[1] * d, v[2] * c + q[2] * s + ax[2] * d]; };
export const STAND = { x: 0, y: 0, z: 0, yaw: 0, hx: 0, hy: 0.9, hf: 0, lean: 0.03, side: 0, twist: 0, np: 0, ny: 0, nr: 0, fL: [-0.1, 0.07, 0], fR: [0.1, 0.07, 0], tL: 0, tR: 0, hL: [-0.25, -0.48, 0.05], hR: [0.25, -0.48, 0.05], tum: 0, tax: 1, eye: 1, ex: 0, ey: 0, sh: 0 };
export const SIT = { ...STAND, hy: 0.15, hf: -0.2, lean: 0.38, np: 0.45, fL: [-0.11, 0.07, 0.3], fR: [0.11, 0.07, 0.3], hL: [0.02, -0.12, 0.42], hR: [-0.02, -0.16, 0.44] };
const L1 = 0.43, L2 = 0.43, A1 = 0.29, A2 = 0.28;
function ik(a, b, l1, l2, pole) { let d = sub(b, a), n = len(d); const m = (l1 + l2) * 0.998; if (n > m) { b = add(a, d, m / n); d = sub(b, a); n = m; } const u = nrm(d), x = (l1 * l1 - l2 * l2 + n * n) / (2 * n), h = Math.sqrt(Math.max(0, l1 * l1 - x * x)); let p = sub(pole, mul(u, dot(pole, u))); if (len(p) < 1e-4) p = [0, 0, 1]; return [add(add(a, u, x), nrm(p), h), b]; }
export const axes = (yaw) => { const s = Math.sin(yaw), c = Math.cos(yaw); return { r: [c, 0, s], f: [s, 0, -c] }; }; // yaw 0 looks at -z (the gate); + turns to +x
export const toLocal = (p, w) => { const { r, f } = axes(p.yaw), d = [w[0] - p.x, w[1] - p.y, w[2] - p.z]; return [dot(d, r), d[1], dot(d, f)]; };
export function joints(p) {
  const { r, f } = axes(p.yaw), O = [p.x, p.y, p.z], W = (q) => add(add(add(O, r, q[0]), [0, 1, 0], q[1]), f, q[2]);
  const H = W([p.hx, p.hy, p.hf]); let bu = rot([0, 1, 0], r, -p.lean); bu = rot(bu, f, p.side); let bf = nrm(sub(f, mul(bu, dot(f, bu)))), br = nrm(cross(bf, bu)); bf = rot(bf, bu, -p.twist); br = rot(br, bu, -p.twist);
  const C = add(H, bu, 0.4), hipR = nrm(add(r, br, 0.5));
  let hf = rot(bf, bu, -p.ny); let hr = nrm(cross(hf, bu)); hf = rot(hf, hr, -p.np); let hu = nrm(cross(hr, hf)); hu = rot(hu, hf, p.nr); hr = nrm(cross(hf, hu));
  const N = add(C, bu, 0.13), HD = add(N, nrm(add(hu, bu, 0.6)), 0.235);
  const J = { H, C, N, HD, bu, bf, br, hf, hu, hr };
  for (const [s, k] of [[-1, 'L'], [1, 'R']]) {
    const hp = add(add(H, hipR, s * 0.085), [0, 1, 0], -0.02); let ft = p['w' + k] || W(p['f' + k]); const kn = nrm(add(add(f, r, s * 0.22), [0, 1, 0], 0.15)); const [K, F] = ik(hp, ft, L1, L2, kn); J['hp' + k] = hp; J['K' + k] = K; J['F' + k] = F;
    const tp = p['t' + k] || 0; J['T' + k] = add(F, add(mul(nrm(add(f, r, s * 0.18)), Math.cos(tp)), [0, -Math.sin(tp), 0]), 0.15); J['T' + k][1] -= 0.018;
    const sh = add(add(C, br, s * 0.165), bu, 0.045 + p.sh); const q = p['h' + k], ht = p['wh' + k] || add(add(add(C, br, q[0]), bu, q[1]), bf, q[2]); const [E, D] = ik(sh, ht, A1, A2, add(add(mul(bf, -0.9), br, s * 0.55), bu, -0.35)); J['S' + k] = sh; J['E' + k] = E; J['D' + k] = D;
  }
  if (p.tum) { const ax = nrm(add(mul(r, p.tax), f, 1 - Math.abs(p.tax))), c = add(H, bu, 0.15); for (const k in J) if (/^(bu|bf|br|hf|hu|hr)$/.test(k)) J[k] = rot(J[k], ax, p.tum); else J[k] = add(c, rot(sub(J[k], c), ax, p.tum)); }
  return J;
}
// ---- distance field
const smin = (a, b, k) => { if (k < 1e-4) return Math.min(a, b); const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
function cap(P, a, b, ra, rb) { P.push(a[0], a[1], a[2], b[0] - a[0], b[1] - a[1], b[2] - a[2], 1 / (dot(sub(b, a), sub(b, a)) || 1e-9), ra, rb); }
export function field(J) {
  const P = []; cap(P, J.H, J.C, 0.115, 0.142); cap(P, J.C, J.N, 0.12, 0.06); cap(P, J.HD, add(J.HD, J.hu, 0.03), 0.187, 0.18);
  for (const k of 'LR') { cap(P, J['S' + k], J['E' + k], 0.058, 0.047); cap(P, J['E' + k], J['D' + k], 0.047, 0.04); cap(P, J['D' + k], add(J['D' + k], nrm(sub(J['D' + k], J['E' + k])), 0.05), 0.05, 0.046); cap(P, J['hp' + k], J['K' + k], 0.086, 0.064); cap(P, J['K' + k], J['F' + k], 0.063, 0.05); cap(P, J['F' + k], J['T' + k], 0.056, 0.05); }
  const Q = new Float64Array(P), D = new Float64Array(16);
  return (x, y, z) => { for (let i = 0, o = 0; i < 15; i++, o += 9) { const ax = x - Q[o], ay = y - Q[o + 1], az = z - Q[o + 2]; let h = (ax * Q[o + 3] + ay * Q[o + 4] + az * Q[o + 5]) * Q[o + 6]; h = h < 0 ? 0 : h > 1 ? 1 : h; const u = ax - Q[o + 3] * h, v = ay - Q[o + 4] * h, w = az - Q[o + 5] * h; D[i] = Math.sqrt(u * u + v * v + w * w) - (Q[o + 7] + (Q[o + 8] - Q[o + 7]) * h); }
    let b = smin(smin(D[0], D[1], 0.08), D[2], 0.05);
    for (let s = 0; s < 2; s++) { const i = 3 + s * 6; b = smin(b, D[i], 0.07); b = Math.min(b, smin(smin(D[i], D[i + 1], 0.03), D[i + 2], 0.03)); b = smin(b, D[i + 3], 0.07); b = Math.min(b, smin(smin(D[i + 3], D[i + 4], 0.04), D[i + 5], 0.05)); }
    return b; };
}
/** surface nets with empty blocks skipped; returns {pos, nor, idx, nv, ni} */
export function skin(J, h = 0.022, out) {
  const pts = Object.entries(J).filter(([k]) => !/^(bu|bf|br|hf|hu|hr)$/.test(k)).map(([, v]) => v), lo = [0, 1, 2].map((i) => Math.min(...pts.map((p) => p[i])) - 0.27), hi = [0, 1, 2].map((i) => Math.max(...pts.map((p) => p[i])) + 0.27);
  const B = 8, n = lo.map((l, i) => Math.ceil((hi[i] - l) / h / B) * B + 1), f = field(J), [nx, ny, nz] = n, G = new Float32Array(nx * ny * nz).fill(9), R = h * B * 0.87 + h, act = [];
  for (let k = 0; k < nz - 1; k += B) for (let j = 0; j < ny - 1; j += B) for (let i = 0; i < nx - 1; i += B) { if (Math.abs(f(lo[0] + (i + B / 2) * h, lo[1] + (j + B / 2) * h, lo[2] + (k + B / 2) * h)) > R + 0.05) { continue; } act.push([i, j, k]);
    for (let c = k; c <= k + B; c++) for (let b = j; b <= j + B; b++) { let o = i + nx * (b + ny * c); for (let a = i; a <= i + B; a++, o++) if (G[o] === 9) G[o] = f(lo[0] + a * h, lo[1] + b * h, lo[2] + c * h); } }
  const id = new Int32Array(nx * ny * nz).fill(-1), pos = out?.pos || [], nor = out?.nor || [], idx = out?.idx || []; let nv = 0, ni = 0; const sx = 1, sy = nx, sz = nx * ny, co = [0, sx, sy, sx + sy, sz, sz + sx, sz + sy, sz + sx + sy], ed = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  for (const [i0, j0, k0] of act) for (let k = k0; k < k0 + B; k++) for (let j = j0; j < j0 + B; j++) for (let i = i0; i < i0 + B; i++) { const o = i + nx * (j + ny * k); let m = 0; for (let c = 0; c < 8; c++) if (G[o + co[c]] < 0) m++; if (m === 0 || m === 8) continue;
    let x = 0, y = 0, z = 0, q = 0; for (const [a, b] of ed) { const u = G[o + co[a]], v = G[o + co[b]]; if ((u < 0) === (v < 0)) continue; const s = u / (u - v); x += (a & 1) + ((b & 1) - (a & 1)) * s; y += ((a >> 1) & 1) + (((b >> 1) & 1) - ((a >> 1) & 1)) * s; z += (a >> 2) + ((b >> 2) - (a >> 2)) * s; q++; }
    let X = lo[0] + (i + x / q) * h, Y = lo[1] + (j + y / q) * h, Z = lo[2] + (k + z / q) * h; const e = 0.008, d = f(X, Y, Z); let gx = f(X + e, Y, Z) - f(X - e, Y, Z), gy = f(X, Y + e, Z) - f(X, Y - e, Z), gz = f(X, Y, Z + e) - f(X, Y, Z - e); const l = Math.hypot(gx, gy, gz) || 1; gx /= l; gy /= l; gz /= l;
    pos[nv * 3] = X - gx * d; pos[nv * 3 + 1] = Y - gy * d; pos[nv * 3 + 2] = Z - gz * d; nor[nv * 3] = gx; nor[nv * 3 + 1] = gy; nor[nv * 3 + 2] = gz; id[o] = nv++; }
  const quad = (a, b, c, d, fl) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (fl) { idx[ni++] = a; idx[ni++] = b; idx[ni++] = c; idx[ni++] = a; idx[ni++] = c; idx[ni++] = d; } else { idx[ni++] = a; idx[ni++] = c; idx[ni++] = b; idx[ni++] = a; idx[ni++] = d; idx[ni++] = c; } };
  for (const [i0, j0, k0] of act) for (let k = k0; k < k0 + B; k++) for (let j = j0; j < j0 + B; j++) for (let i = i0; i < i0 + B; i++) { const o = i + nx * (j + ny * k), s = G[o] < 0; if (i && j && k) { if (s !== G[o + sx] < 0) quad(id[o - sy - sz], id[o - sz], id[o], id[o - sy], s); if (s !== G[o + sy] < 0) quad(id[o - sx - sz], id[o - sx], id[o], id[o - sz], s); if (s !== G[o + sz] < 0) quad(id[o - sx - sy], id[o - sy], id[o], id[o - sx], s); } }
  return { pos, nor, idx, nv, ni };
}
