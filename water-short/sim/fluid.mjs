// Position Based Fluids (Macklin & Müller 2013) with two-way rigid coupling.
//
// The liquid's density is rho0 * N (N = 1, 10, 50, 100). Incompressible flow under
// gravity alone is independent of density, so the column falls exactly the same way
// in every stage. What N changes, physically:
//   * particle mass -> momentum / pressure delivered to props and to the floor,
//   * buoyancy (pressure on submerged bodies scales with rho),
//   * air drag on isolated droplets and spray (drag accel ~ rho_air / rho_liquid).
export class Fluid {
  constructor(opts) {
    Object.assign(this, {
      s: 0.045,            // particle spacing (m)
      hRatio: 2.0,
      iters: 4,
      eps: 120,            // CFM relaxation
      kCorr: 0.0008, nCorr: 4, qCorr: 0.2,
      xsph: 0.012,
      dom: 7.0, domY: 6.5, // simulation domain (|x|,|z| <= dom, 0 <= y <= domY)
      maxN: 56,
      N: 1,                // density multiplier
      cohesion: 0.16,
      rhoW: 1000,
    }, opts);
    this.h = this.s * this.hRatio;
    this.r = this.s * 0.5;
    this.mass = this.rhoW * this.N * this.s ** 3; // kg per particle
    const h = this.h;
    this.poly6 = 315 / (64 * Math.PI * h ** 9);
    this.spiky = -45 / (Math.PI * h ** 6);
    this.cell = h;
    this.gx = Math.ceil((2 * this.dom) / this.cell) + 1;
    this.gy = Math.ceil(this.domY / this.cell) + 1;
    this.gz = this.gx;
  }

  init(points, vels) {
    const n = points.length;
    this.n = n;
    this.x = new Float64Array(n * 3); this.p = new Float64Array(n * 3); this.v = new Float64Array(n * 3);
    this.vPred = new Float64Array(n * 3);
    this.lam = new Float64Array(n); this.dens = new Float64Array(n);
    this.alive = new Uint8Array(n).fill(1);
    this.nbr = new Int32Array(n * this.maxN); this.nCount = new Int32Array(n);
    this.cellOf = new Int32Array(n); this.sorted = new Int32Array(n);
    this.cellStart = new Int32Array(this.gx * this.gy * this.gz + 1);
    this.dx = new Float64Array(n * 3);
    points.forEach((q, i) => { this.x.set(q, i * 3); this.v.set(vels[i], i * 3); });
    // rest density from a perfect lattice sample
    let rho = 0; const s = this.s, h2 = this.h * this.h;
    for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) for (let c = -3; c <= 3; c++) {
      const r2 = (a * a + b * b + c * c) * s * s;
      if (r2 < h2) rho += this.poly6 * (h2 - r2) ** 3;
    }
    this.rho0 = rho;
    this.wq = this.poly6 * (h2 - (this.qCorr * this.h) ** 2) ** 3;
  }

  cellIndex(x, y, z) {
    let i = Math.floor((x + this.dom) / this.cell), j = Math.floor(y / this.cell), k = Math.floor((z + this.dom) / this.cell);
    if (i < 0) i = 0; else if (i >= this.gx) i = this.gx - 1;
    if (j < 0) j = 0; else if (j >= this.gy) j = this.gy - 1;
    if (k < 0) k = 0; else if (k >= this.gz) k = this.gz - 1;
    return (i * this.gy + j) * this.gz + k;
  }

  buildNeighbors() {
    const n = this.n, p = this.p, cs = this.cellStart;
    cs.fill(0);
    for (let i = 0; i < n; i++) {
      if (!this.alive[i]) { this.cellOf[i] = -1; continue; }
      const c = this.cellIndex(p[i * 3], p[i * 3 + 1], p[i * 3 + 2]);
      this.cellOf[i] = c; cs[c + 1]++;
    }
    for (let c = 0; c < cs.length - 1; c++) cs[c + 1] += cs[c];
    const fill = cs.slice(0, cs.length - 1);
    for (let i = 0; i < n; i++) { const c = this.cellOf[i]; if (c >= 0) this.sorted[fill[c]++] = i; }
    const h2 = this.h * this.h, M = this.maxN, gy = this.gy, gz = this.gz;
    for (let i = 0; i < n; i++) {
      this.nCount[i] = 0;
      if (!this.alive[i]) continue;
      const xi = p[i * 3], yi = p[i * 3 + 1], zi = p[i * 3 + 2];
      const ci = Math.floor((xi + this.dom) / this.cell), cj = Math.floor(yi / this.cell), ck = Math.floor((zi + this.dom) / this.cell);
      let cnt = 0;
      for (let a = ci - 1; a <= ci + 1; a++) {
        if (a < 0 || a >= this.gx) continue;
        for (let b = cj - 1; b <= cj + 1; b++) {
          if (b < 0 || b >= gy) continue;
          for (let c = ck - 1; c <= ck + 1; c++) {
            if (c < 0 || c >= gz) continue;
            const cell = (a * gy + b) * gz + c;
            for (let q = cs[cell]; q < cs[cell + 1]; q++) {
              const j = this.sorted[q];
              if (j === i) continue;
              const dx = xi - p[j * 3], dy = yi - p[j * 3 + 1], dz = zi - p[j * 3 + 2];
              if (dx * dx + dy * dy + dz * dz < h2 && cnt < M) this.nbr[i * M + cnt++] = j;
            }
          }
        }
      }
      this.nCount[i] = cnt;
    }
  }

  // bodies: [{ sdf(x,y,z) -> {d, nx,ny,nz}, bound:{x,y,z,r}, vel(x,y,z)->{x,y,z}, impulse(jx,jy,jz,px,py,pz) }]
  step(dt, g, bodies, floorHit) {
    const n = this.n, x = this.x, p = this.p, v = this.v, M = this.maxN, h = this.h, h2 = h * h;
    const r = this.r, N = this.N;
    // 1) external forces + air drag on isolated droplets (scaled by 1/N)
    const dragK = 0.22 / N;
    for (let i = 0; i < n; i++) {
      if (!this.alive[i]) continue;
      const o = i * 3;
      v[o + 1] -= g * dt;
      if (this.nCount[i] < 7) {
        const sp = Math.hypot(v[o], v[o + 1], v[o + 2]);
        const k = 1 / (1 + dragK * sp * dt);
        v[o] *= k; v[o + 1] *= k; v[o + 2] *= k;
      }
      this.vPred[o] = v[o]; this.vPred[o + 1] = v[o + 1]; this.vPred[o + 2] = v[o + 2];
      p[o] = x[o] + v[o] * dt; p[o + 1] = x[o + 1] + v[o + 1] * dt; p[o + 2] = x[o + 2] + v[o + 2] * dt;
    }
    this.buildNeighbors();
    const rho0 = this.rho0, p6 = this.poly6, sp6 = this.spiky;
    for (let it = 0; it < this.iters; it++) {
      // density + lambda
      for (let i = 0; i < n; i++) {
        if (!this.alive[i]) continue;
        const xi = p[i * 3], yi = p[i * 3 + 1], zi = p[i * 3 + 2];
        let rho = p6 * h2 * h2 * h2, gx = 0, gy = 0, gz = 0, sum2 = 0;
        for (let q = 0; q < this.nCount[i]; q++) {
          const j = this.nbr[i * M + q];
          const dx = xi - p[j * 3], dy = yi - p[j * 3 + 1], dz = zi - p[j * 3 + 2];
          const r2 = dx * dx + dy * dy + dz * dz;
          if (r2 >= h2) continue;
          const d = h2 - r2; rho += p6 * d * d * d;
          const rl = Math.sqrt(r2);
          if (rl > 1e-9) {
            const w = (sp6 * (h - rl) * (h - rl)) / rl / rho0;
            gx += w * dx; gy += w * dy; gz += w * dz; sum2 += w * w * r2;
          }
        }
        sum2 += gx * gx + gy * gy + gz * gz;
        this.dens[i] = rho;
        // two-sided constraint: pushes apart when compressed, mild cohesion when stretched
        const Cr = rho / rho0 - 1;
        const C = Cr > 0 ? Cr : Math.max(-0.06, Cr) * this.cohesion;
        this.lam[i] = -C / (sum2 + this.eps);
      }
      // position correction
      for (let i = 0; i < n; i++) {
        const o = i * 3;
        if (!this.alive[i]) { this.dx[o] = this.dx[o + 1] = this.dx[o + 2] = 0; continue; }
        const xi = p[o], yi = p[o + 1], zi = p[o + 2], li = this.lam[i];
        let ax = 0, ay = 0, az = 0;
        for (let q = 0; q < this.nCount[i]; q++) {
          const j = this.nbr[i * M + q];
          const dx = xi - p[j * 3], dy = yi - p[j * 3 + 1], dz = zi - p[j * 3 + 2];
          const r2 = dx * dx + dy * dy + dz * dz;
          if (r2 >= h2) continue;
          const rl = Math.sqrt(r2);
          if (rl < 1e-9) continue;
          const d = h2 - r2;
          const sc = -this.kCorr * Math.pow((p6 * d * d * d) / this.wq, this.nCorr);
          const w = ((li + this.lam[j] + sc) * sp6 * (h - rl) * (h - rl)) / rl / rho0;
          ax += w * dx; ay += w * dy; az += w * dz;
        }
        this.dx[o] = ax; this.dx[o + 1] = ay; this.dx[o + 2] = az;
      }
      for (let i = 0; i < n; i++) {
        if (!this.alive[i]) continue;
        const o = i * 3;
        p[o] += this.dx[o]; p[o + 1] += this.dx[o + 1]; p[o + 2] += this.dx[o + 2];
        this.collide(i, bodies);
      }
    }
    // 2) velocity update, XSPH viscosity, coupling impulses
    for (let i = 0; i < n; i++) {
      if (!this.alive[i]) continue;
      const o = i * 3;
      v[o] = (p[o] - x[o]) / dt; v[o + 1] = (p[o + 1] - x[o + 1]) / dt; v[o + 2] = (p[o + 2] - x[o + 2]) / dt;
    }
    const c = this.xsph;
    for (let i = 0; i < n; i++) {
      if (!this.alive[i]) continue;
      const o = i * 3;
      let ax = 0, ay = 0, az = 0;
      for (let q = 0; q < this.nCount[i]; q++) {
        const j = this.nbr[i * M + q];
        const dx = p[o] - p[j * 3], dy = p[o + 1] - p[j * 3 + 1], dz = p[o + 2] - p[j * 3 + 2];
        const r2 = dx * dx + dy * dy + dz * dz;
        if (r2 >= h2) continue;
        const w = (p6 * (h2 - r2) ** 3) / rho0;
        ax += (v[j * 3] - v[o]) * w; ay += (v[j * 3 + 1] - v[o + 1]) * w; az += (v[j * 3 + 2] - v[o + 2]) * w;
      }
      this.dx[o] = v[o] + c * ax; this.dx[o + 1] = v[o + 1] + c * ay; this.dx[o + 2] = v[o + 2] + c * az;
    }
    const m = this.mass;
    for (let i = 0; i < n; i++) {
      if (!this.alive[i]) continue;
      const o = i * 3;
      v[o] = this.dx[o]; v[o + 1] = this.dx[o + 1]; v[o + 2] = this.dx[o + 2];
      // floor: momentum delivered to the floor (for tile pressure)
      if (p[o + 1] <= r + 0.004) {
        const dv = v[o + 1] - this.vPred[o + 1];
        if (dv > 0 && floorHit) floorHit(p[o], p[o + 2], m * dv);
        if (v[o + 1] < 0) v[o + 1] = 0;
        // wetting / adhesion: slow water sticks to the floor as a film instead of retracting
        const hs = Math.hypot(v[o], v[o + 2]);
        const k = hs < 0.7 ? 0.9 : 0.996;
        v[o] *= k; v[o + 2] *= k;
      }
      // rigid bodies: remove inward relative velocity, give the body the opposite impulse
      for (const b of bodies) {
        const bd = b.bound;
        const ex = p[o] - bd.x, ey = p[o + 1] - bd.y, ez = p[o + 2] - bd.z;
        if (ex * ex + ey * ey + ez * ez > (bd.r + h) ** 2) continue;
        const s = b.sdf(p[o], p[o + 1], p[o + 2]);
        if (s.d > r + 0.006) continue;
        const bv = b.vel(p[o], p[o + 1], p[o + 2]);
        const rvx = v[o] - bv.x, rvy = v[o + 1] - bv.y, rvz = v[o + 2] - bv.z;
        const vn = rvx * s.nx + rvy * s.ny + rvz * s.nz;
        if (vn < 0) {
          v[o] -= vn * s.nx; v[o + 1] -= vn * s.ny; v[o + 2] -= vn * s.nz;
          const J = -vn * m;
          b.impulse(-J * s.nx, -J * s.ny, -J * s.nz, p[o], p[o + 1], p[o + 2]);
        }
        // tangential drag of the flow on the body
        const tx = rvx - vn * s.nx, ty = rvy - vn * s.ny, tz = rvz - vn * s.nz;
        const kf = 0.15;
        b.impulse(tx * m * kf, ty * m * kf, tz * m * kf, p[o], p[o + 1], p[o + 2]);
        v[o] -= tx * kf; v[o + 1] -= ty * kf; v[o + 2] -= tz * kf;
      }
      x[o] = p[o]; x[o + 1] = p[o + 1]; x[o + 2] = p[o + 2];
      if (Math.abs(x[o]) > this.dom - 0.05 || Math.abs(x[o + 2]) > this.dom - 0.05 || x[o + 1] > this.domY) this.alive[i] = 0;
    }
  }

  collide(i, bodies) {
    const p = this.p, o = i * 3, r = this.r;
    if (p[o + 1] < r) p[o + 1] = r;
    for (const b of bodies) {
      const bd = b.bound;
      const ex = p[o] - bd.x, ey = p[o + 1] - bd.y, ez = p[o + 2] - bd.z;
      if (ex * ex + ey * ey + ez * ez > (bd.r + r) ** 2) continue;
      const s = b.sdf(p[o], p[o + 1], p[o + 2]);
      if (s.d < r) { const k = r - s.d; p[o] += s.nx * k; p[o + 1] += s.ny * k; p[o + 2] += s.nz * k; if (p[o + 1] < r) p[o + 1] = r; }
    }
  }
}
