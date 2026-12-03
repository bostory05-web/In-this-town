// Procedural canvas textures: wood, canvas sails, parchment maps, the letter,
// boot prints and the scratched symbol. No image assets are needed.
import * as THREE from 'three';
import { mulberry32, makeNoise2 } from './util.js';

const cache = new Map();
export function cached(key, fn) { if (!cache.has(key)) cache.set(key, fn()); return cache.get(key); }

export function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
export function toTex(c, { srgb = true, repeat = false } = {}) {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; }
  t.anisotropy = 8;
  return t;
}
const rgb = (r, g, b, a = 1) => `rgba(${r | 0},${g | 0},${b | 0},${a})`;

// Per-pixel pass helper.
function pixels(c, fn) {
  const ctx = c.getContext('2d');
  const img = ctx.getImageData(0, 0, c.width, c.height);
  const d = img.data;
  for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) {
    const i = (y * c.width + x) * 4;
    fn(x, y, d, i);
  }
  ctx.putImageData(img, 0, 0);
}

// ---------------------------------------------------------------- wood
export function woodTexture({ seed = 1, base = [92, 62, 38], planks = 8, w = 512, h = 512, dirt = 0.5, vertical = false } = {}) {
  return cached('wood' + seed + base + planks + vertical, () => {
    const c = canvas(w, h), n = makeNoise2(seed), rnd = mulberry32(seed);
    const shades = Array.from({ length: planks }, () => 0.75 + rnd() * 0.45);
    const offs = Array.from({ length: planks }, () => rnd() * 1000);
    const joints = Array.from({ length: planks }, () => rnd());
    pixels(c, (x, y, d, i) => {
      let u = x / w, v = y / h;
      if (vertical) [u, v] = [v, u];
      const p = Math.floor(v * planks), pv = v * planks - p;
      const grain = n.fbm(u * 3 + offs[p], pv * 0.6 + offs[p], 3);
      const fine = Math.sin((u * 40 + grain * 9) * Math.PI) * 0.5 + 0.5;
      let s = shades[p] * (0.82 + 0.25 * grain + 0.06 * fine);
      const seam = Math.min(pv, 1 - pv);
      if (seam < 0.04) s *= 0.35 + seam * 12;
      const ju = (u + joints[p]) % 0.5;
      if (ju < 0.004) s *= 0.45;
      if (Math.abs(ju - 0.012) < 0.004 && Math.abs(pv - 0.5) < 0.12) s *= 0.4; // nails
      const g = n.fbm(u * 6 + 9, v * 6, 4);
      s *= 1 - dirt * Math.max(0, g - 0.45) * 1.6;
      d[i] = base[0] * s; d[i + 1] = base[1] * s; d[i + 2] = base[2] * s; d[i + 3] = 255;
    });
    return toTex(c, { repeat: true });
  });
}

// ---------------------------------------------------------------- hull
export function hullTexture({ band = [120, 30, 22], wood = [70, 46, 30], top = [28, 22, 18], gunports = true } = {}) {
  return cached('hull' + band + wood + gunports, () => {
    const W = 1024, H = 512, c = canvas(W, H), n = makeNoise2(7);
    // v: 0 = port rail, 0.5 = keel, 1 = starboard rail (texture is mirrored)
    pixels(c, (x, y, d, i) => {
      const u = x / W, v = y / H;
      const side = Math.abs(v - 0.5) * 2; // 1 at rail, 0 at keel
      const plankIdx = Math.floor(side * 26);
      const pv = side * 26 - plankIdx;
      const grain = n.fbm(u * 8 + plankIdx * 13.1, pv * 0.5, 3);
      let s = 0.8 + 0.3 * grain;
      if (Math.min(pv, 1 - pv) < 0.06) s *= 0.4;
      let col = wood;
      if (side > 0.86 && side < 0.93) col = band; // painted band
      if (side > 0.93) col = top;
      if (side < 0.55) { // below waterline: dark, green grime
        const g = n.fbm(u * 20, side * 20, 4);
        col = [38 + 20 * g, 44 + 25 * g, 30 + 10 * g];
      }
      // gun ports row
      if (gunports && side > 0.74 && side < 0.82) {
        const gu = (u * 14) % 1;
        if (gu > 0.42 && gu < 0.58 && u > 0.12 && u < 0.9) { col = [12, 10, 8]; if (gu < 0.45 || gu > 0.55) col = [95, 70, 40]; }
      }
      const dirt = n.fbm(u * 5, side * 9 + 3, 4);
      s *= 1 - Math.max(0, dirt - 0.5) * 1.2;
      d[i] = col[0] * s; d[i + 1] = col[1] * s; d[i + 2] = col[2] * s; d[i + 3] = 255;
    });
    return toTex(c);
  });
}

// ---------------------------------------------------------------- sails
export function sailTexture(seed = 1, torn = true) {
  return cached('sail' + seed + torn, () => {
    const W = 256, H = 256, c = canvas(W, H), n = makeNoise2(seed), rnd = mulberry32(seed * 31);
    pixels(c, (x, y, d, i) => {
      const u = x / W, v = y / H;
      let s = 0.86 + 0.14 * n.fbm(u * 6, v * 6, 4);
      if (((u * 7) % 1) < 0.02) s *= 0.8; // seams
      const stain = n.fbm(u * 3 + 5, v * 3, 4);
      const r = 200 * s - Math.max(0, stain - 0.5) * 160;
      d[i] = r; d[i + 1] = r * 0.92; d[i + 2] = r * 0.76; d[i + 3] = 255;
    });
    const ctx = c.getContext('2d');
    // patches
    for (let k = 0; k < 3; k++) {
      ctx.fillStyle = rgb(150 + rnd() * 40, 130 + rnd() * 30, 100, 0.9);
      ctx.fillRect(rnd() * W * 0.7, rnd() * H * 0.7, 20 + rnd() * 40, 20 + rnd() * 40);
    }
    if (torn) {
      ctx.globalCompositeOperation = 'destination-out';
      const blob = (cx, cy, r) => {
        ctx.beginPath();
        for (let a = 0; a <= 24; a++) {
          const ang = (a / 24) * Math.PI * 2, rr = r * (0.5 + rnd() * 0.9);
          ctx.lineTo(cx + Math.cos(ang) * rr, cy + Math.sin(ang) * rr * (0.6 + rnd()));
        }
        ctx.fill();
      };
      for (let k = 0; k < 2 + rnd() * 3; k++) blob(W * (0.15 + rnd() * 0.7), H * (0.15 + rnd() * 0.6), 10 + rnd() * 26);
      // long vertical rip
      ctx.beginPath();
      let x = W * (0.3 + rnd() * 0.4); ctx.moveTo(x, H);
      for (let y = H; y > H * (0.25 + rnd() * 0.3); y -= 8) { x += (rnd() - 0.5) * 10; ctx.lineTo(x + 6 + rnd() * 6, y); }
      for (let y = H * 0.3; y < H; y += 8) { x += (rnd() - 0.5) * 6; ctx.lineTo(x - 4, y); }
      ctx.fill();
      // ragged bottom edge
      ctx.beginPath(); ctx.moveTo(0, H);
      for (let x2 = 0; x2 <= W; x2 += 6) ctx.lineTo(x2, H - 4 - rnd() * 26 * (0.4 + Math.sin(x2 * 0.05) ** 2));
      ctx.lineTo(W, H); ctx.fill();
    }
    return toTex(c);
  });
}

export function flagTexture(kind = 'jolly') {
  if (kind === 'ensign') return cached('ensign', () => { // merchant red ensign
    const W = 256, H = 160, c = canvas(W, H), ctx = c.getContext('2d');
    ctx.fillStyle = '#9a1d1a'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#e8e0cc'; ctx.fillRect(0, 0, 110, 72);
    ctx.fillStyle = '#9a1d1a'; ctx.fillRect(46, 0, 18, 72); ctx.fillRect(0, 27, 110, 18);
    return toTex(c);
  });
  return cached('flag', () => {
    const W = 256, H = 160, c = canvas(W, H), ctx = c.getContext('2d'), rnd = mulberry32(99);
    ctx.fillStyle = '#0c0b0b'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#c9c2b0';
    ctx.beginPath(); ctx.arc(110, 62, 26, 0, Math.PI * 2); ctx.fill();
    ctx.fillRect(96, 78, 28, 18);
    ctx.fillStyle = '#0c0b0b';
    ctx.beginPath(); ctx.arc(100, 60, 7, 0, 7); ctx.arc(120, 60, 7, 0, 7); ctx.fill();
    ctx.strokeStyle = '#c9c2b0'; ctx.lineWidth = 9; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(70, 105); ctx.lineTo(150, 140); ctx.moveTo(150, 105); ctx.lineTo(70, 140); ctx.stroke();
    ctx.globalCompositeOperation = 'destination-out';
    ctx.beginPath(); ctx.moveTo(W, 0);
    for (let y = 0; y <= H; y += 5) ctx.lineTo(W - 10 - rnd() * 60, y);
    ctx.lineTo(W, H); ctx.fill();
    for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.arc(40 + rnd() * 160, rnd() * H, 4 + rnd() * 8, 0, 7); ctx.fill(); }
    return toTex(c);
  });
}

// ---------------------------------------------------------------- parchment
export function parchment(c, seed, burn = 1) {
  const n = makeNoise2(seed), W = c.width, H = c.height;
  pixels(c, (x, y, d, i) => {
    const u = x / W, v = y / H;
    const e = Math.min(u, v, 1 - u, 1 - v);
    let s = 0.85 + 0.18 * n.fbm(u * 5, v * 5, 5);
    const stain = n.fbm(u * 2.5 + 3, v * 2.5, 4);
    s -= Math.max(0, stain - 0.55) * 0.9;
    s -= burn * Math.max(0, 0.08 - e + (n(u * 30, v * 30) - 0.5) * 0.05) * 6;
    d[i] = 222 * s; d[i + 1] = 196 * s; d[i + 2] = 148 * s; d[i + 3] = 255;
  });
}

export function mapTexture(seed = 1) {
  return cached('map' + seed, () => {
    const W = 512, H = 384, c = canvas(W, H), ctx = c.getContext('2d'), rnd = mulberry32(seed), n = makeNoise2(seed + 40);
    parchment(c, seed + 3);
    ctx.strokeStyle = 'rgba(60,40,20,0.35)'; ctx.lineWidth = 1;
    // rhumb lines
    const cx = W * (0.3 + rnd() * 0.4), cy = H * (0.3 + rnd() * 0.4);
    for (let a = 0; a < 32; a++) {
      ctx.beginPath(); ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(a / 32 * Math.PI * 2) * 800, cy + Math.sin(a / 32 * Math.PI * 2) * 800); ctx.stroke();
    }
    // coastlines (thresholded noise contour, drawn as filled land)
    const img = ctx.getImageData(0, 0, W, H), d = img.data;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const h = n.fbm(x / 140 + seed, y / 140, 5) + (x / W - 0.6) * 0.5 * (seed % 2 ? 1 : -1);
      const i = (y * W + x) * 4;
      if (h > 0.56) { d[i] *= 0.86; d[i + 1] *= 0.8; d[i + 2] *= 0.62; }
      if (h > 0.545 && h < 0.56) { d[i] = 70; d[i + 1] = 45; d[i + 2] = 25; }
      if (h > 0.5 && h < 0.545 && ((x + y) % 6 === 0)) { d[i] *= 0.7; d[i + 1] *= 0.7; d[i + 2] *= 0.7; }
    }
    ctx.putImageData(img, 0, 0);
    // compass rose
    ctx.save(); ctx.translate(cx, cy);
    ctx.fillStyle = 'rgba(70,35,20,0.85)';
    for (let a = 0; a < 8; a++) {
      const L = a % 2 ? 22 : 44;
      ctx.rotate(Math.PI / 4);
      ctx.beginPath(); ctx.moveTo(0, -L); ctx.lineTo(5, 0); ctx.lineTo(-5, 0); ctx.fill();
    }
    ctx.restore();
    // dotted route ending in a mark
    ctx.strokeStyle = 'rgba(120,20,15,0.85)'; ctx.setLineDash([4, 5]); ctx.lineWidth = 2;
    ctx.beginPath(); let x = 30, y = H * (0.6 + rnd() * 0.3); ctx.moveTo(x, y);
    for (let k = 0; k < 8; k++) { x += 40 + rnd() * 20; y += (rnd() - 0.6) * 40; ctx.lineTo(x, y); }
    ctx.stroke(); ctx.setLineDash([]);
    ctx.strokeStyle = 'rgba(30,60,120,0.8)'; ctx.lineWidth = 2;
    for (let r = 6; r < 24; r += 6) { ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.stroke(); }
    ctx.fillStyle = 'rgba(50,30,15,0.85)';
    ctx.font = 'italic 22px "Fell", serif';
    const names = ['Mare Incognitum', 'Port Royal', 'The Deep Reach', 'Caribbee Isles', 'Islas Perdidas'];
    ctx.fillText(names[seed % names.length], W * 0.08, H * 0.12);
    ctx.font = 'italic 14px "Fell", serif';
    ctx.fillText('Anno 1718', W * 0.75, H * 0.94);
    return toTex(c);
  });
}

export function letterTexture() {
  return cached('letter', () => {
    const W = 768, H = 1024, c = canvas(W, H), ctx = c.getContext('2d');
    parchment(c, 77, 0.6);
    // faint fold lines
    ctx.strokeStyle = 'rgba(90,60,30,0.25)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, H / 3); ctx.lineTo(W, H / 3); ctx.moveTo(0, 2 * H / 3); ctx.lineTo(W, 2 * H / 3); ctx.stroke();
    ctx.fillStyle = 'rgba(25,16,10,0.92)';
    ctx.font = '62px "Hand", cursive';
    ctx.textAlign = 'center';
    const lines = ['Whatever you do,', "don't follow", 'the lights.'];
    lines.forEach((l, k) => ctx.fillText(l, W / 2 + (k - 1) * 8, 360 + k * 120));
    // ink blots
    ctx.fillStyle = 'rgba(20,12,8,0.8)';
    ctx.beginPath(); ctx.arc(560, 620, 6, 0, 7); ctx.arc(572, 628, 3, 0, 7); ctx.fill();
    return toTex(c);
  });
}

export function compassTexture() {
  return cached('compass', () => {
    const S = 512, c = canvas(S, S), ctx = c.getContext('2d');
    parchment(c, 12, 0);
    ctx.translate(S / 2, S / 2);
    ctx.strokeStyle = '#3a2614'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, 0, 230, 0, 7); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, 200, 0, 7); ctx.stroke();
    for (let a = 0; a < 64; a++) {
      ctx.save(); ctx.rotate(a / 64 * Math.PI * 2);
      ctx.beginPath(); ctx.moveTo(0, -200); ctx.lineTo(0, a % 8 === 0 ? -230 : -215); ctx.stroke(); ctx.restore();
    }
    for (let a = 0; a < 16; a++) {
      ctx.save(); ctx.rotate(a / 16 * Math.PI * 2);
      const L = a % 4 === 0 ? 190 : a % 2 === 0 ? 130 : 90;
      ctx.fillStyle = a % 2 ? '#7a2018' : '#2b1a0e';
      ctx.beginPath(); ctx.moveTo(0, -L); ctx.lineTo(L * 0.12, 0); ctx.lineTo(-L * 0.12, 0); ctx.fill();
      ctx.restore();
    }
    ctx.fillStyle = '#2b1a0e'; ctx.font = 'bold 44px "Fell", serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ['N', 'E', 'S', 'W'].forEach((l, k) => {
      const a = k * Math.PI / 2;
      ctx.fillText(l, Math.sin(a) * 160 * 1.32, -Math.cos(a) * 160 * 1.32);
    });
    return toTex(c);
  });
}

export function nameboardTexture(name = 'THE BLACK REVENANT') {
  return cached('nameboard' + name, () => {
    const W = 1024, H = 160, c = canvas(W, H), ctx = c.getContext('2d');
    const n = makeNoise2(19);
    pixels(c, (x, y, d, i) => { const s = 0.6 + 0.4 * n.fbm(x / 60, y / 8, 4); d[i] = 34 * s; d[i + 1] = 22 * s; d[i + 2] = 14 * s; d[i + 3] = 255; });
    ctx.strokeStyle = '#a8823c'; ctx.lineWidth = 5; ctx.strokeRect(10, 10, W - 20, H - 20);
    const g = ctx.createLinearGradient(0, 30, 0, 130); g.addColorStop(0, '#f0cf7a'); g.addColorStop(0.5, '#b8873a'); g.addColorStop(1, '#7a5422');
    ctx.fillStyle = g; ctx.font = '74px "FellSC", serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.letterSpacing = '6px'; ctx.fillText(name, W / 2, H / 2 + 6); ctx.letterSpacing = '0px';
    return toTex(c);
  });
}

export function handLines(ctx, lines, { x = 60, y = 90, lh = 44, size = 30, color = 'rgba(30,18,10,0.9)', jitter = 0, rnd = Math.random } = {}) {
  ctx.fillStyle = color; ctx.font = `${size}px "Hand", cursive`; ctx.textAlign = 'left';
  lines.forEach((l, k) => { ctx.save(); ctx.translate(x + (rnd() - 0.5) * jitter, y + k * lh); ctx.rotate((rnd() - 0.5) * 0.02 * (1 + jitter)); ctx.fillText(l, 0, 0); ctx.restore(); });
}

// Journal pages: 'early' = ordinary entries, 'late' = the lights
export function journalPageTexture(kind) {
  return cached('jp' + kind, () => {
    const W = 512, H = 700, c = canvas(W, H), ctx = c.getContext('2d'), rnd = mulberry32(kind.length * 31);
    parchment(c, 40 + kind.length, 0.4);
    const pages = {
      early1: ['11th Octr. 1718', 'Fair winds from the', 'south east. 6 knots.', 'Crew in good spirits.', 'Pork & biscuit issued.', '', '12th Octr.', 'Fair. Sighted no sail.', 'Mended the main', 'topsail. Rum ration.'],
      early2: ['13th Octr.', 'Light airs. Making', 'slow way westward.', 'Mr. Hale reports the', 'water casks sound.', '', 'Course W by S.', 'All well aboard.'],
      late1: ['15th Octr.', 'Lights seen beneath', 'the keel at 2 bells.', 'Blue. Very bright.', 'The men say it is', 'only the moon upon', 'the water. There', 'is no moon tonight.'],
      late2: ['16th Octr.', 'They follow us.', 'Changed course twice.', 'The lights were', 'there again, ahead,', 'waiting.', '', 'No wind. Yet we move.'],
    };
    handLines(ctx, pages[kind], { x: 50, y: 80, lh: 56, size: 30, rnd, jitter: kind.startsWith('late') ? 4 : 1 });
    if (kind === 'late2') { // a small sketch of the lights
      ctx.strokeStyle = 'rgba(30,18,10,0.8)'; ctx.lineWidth = 2;
      for (let w = 0; w < 3; w++) { ctx.beginPath(); for (let k = 0; k <= 20; k++) ctx.lineTo(80 + k * 18, 560 + w * 18 + Math.sin(k) * 6); ctx.stroke(); }
      for (let k = 0; k < 5; k++) { ctx.beginPath(); ctx.arc(110 + k * 70, 620 + (k % 2) * 20, 9, 0, 7); ctx.stroke(); }
    }
    return toTex(c);
  });
}

export function repeatedLetterTexture() {
  return cached('repeat', () => {
    const W = 768, H = 1024, c = canvas(W, H), ctx = c.getContext('2d'), rnd = mulberry32(7);
    parchment(c, 88, 0.6);
    ctx.strokeStyle = 'rgba(90,60,30,0.25)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, H / 2); ctx.lineTo(W, H / 2); ctx.stroke();
    for (let k = 0; k < 15; k++) {
      const fr = k / 14;
      ctx.save(); ctx.translate(60 + (rnd() - 0.5) * 20 * fr, 90 + k * 62); ctx.rotate((rnd() - 0.5) * 0.08 * fr);
      ctx.fillStyle = `rgba(${25 + 20 * fr},12,8,${0.85 + 0.1 * fr})`;
      ctx.font = `${44 + fr * 6}px "Hand", cursive`; ctx.fillText('Do not follow the lights.', 0, 0); ctx.restore();
    }
    ctx.fillStyle = 'rgba(20,12,8,0.75)';
    for (let k = 0; k < 6; k++) { ctx.beginPath(); ctx.arc(rnd() * W, 600 + rnd() * 400, 2 + rnd() * 6, 0, 7); ctx.fill(); }
    return toTex(c);
  });
}

// ---------------------------------------------------------------- floor marks
export function footprintTexture() {
  return cached('foot', () => {
    const W = 64, H = 128, c = canvas(W, H), ctx = c.getContext('2d'), n = makeNoise2(5);
    ctx.fillStyle = 'rgba(48,34,20,1)';
    ctx.beginPath(); ctx.ellipse(32, 40, 22, 36, 0, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.ellipse(32, 102, 17, 20, 0, 0, 7); ctx.fill();
    pixels(c, (x, y, d, i) => {
      const g = n.fbm(x / 9, y / 9, 3);
      d[i + 3] = d[i + 3] * Math.min(1, Math.max(0, (g - 0.25) * 2.2));
      const tread = (Math.floor(y / 7) % 2) ? 0.75 : 1;
      d[i] *= tread; d[i + 1] *= tread; d[i + 2] *= tread;
    });
    return toTex(c);
  });
}

export function symbolTexture() {
  return cached('symbol', () => {
    const S = 512, c = canvas(S, S), ctx = c.getContext('2d'), rnd = mulberry32(1718);
    const scratch = (pts) => {
      for (let pass = 0; pass < 3; pass++) {
        ctx.beginPath();
        pts.forEach(([x, y], k) => {
          const jx = x + (rnd() - 0.5) * 6, jy = y + (rnd() - 0.5) * 6;
          k ? ctx.lineTo(jx, jy) : ctx.moveTo(jx, jy);
        });
        ctx.strokeStyle = 'rgba(20,12,6,0.9)'; ctx.lineWidth = 11; ctx.stroke();
        ctx.strokeStyle = 'rgba(214,180,130,0.95)'; ctx.lineWidth = 4; ctx.stroke();
      }
    };
    const circle = (cx, cy, r) => Array.from({ length: 40 }, (_, k) => [cx + Math.cos(k / 39 * 6.4) * r, cy + Math.sin(k / 39 * 6.4) * r]);
    scratch(circle(256, 170, 70));
    scratch(circle(256, 170, 18));
    // rays
    for (let a = 0; a < 8; a++) {
      const an = a / 8 * Math.PI * 2;
      scratch([[256 + Math.cos(an) * 90, 170 + Math.sin(an) * 90], [256 + Math.cos(an) * 125, 170 + Math.sin(an) * 125]]);
    }
    // vertical line down into the waves
    scratch([[256, 250], [256, 430]]);
    for (let w = 0; w < 3; w++) {
      const y = 330 + w * 42;
      scratch(Array.from({ length: 20 }, (_, k) => [120 + k * 14.5, y + Math.sin(k * 0.9) * 12]));
    }
    // tally marks — counted crew? (subtle)
    for (let k = 0; k < 7; k++) scratch([[60 + k * 12, 470], [56 + k * 12, 505]]);
    return toTex(c);
  });
}

export function radialGlowTexture() {
  return cached('glow', () => {
    const S = 128, c = canvas(S, S), ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.25, 'rgba(255,255,255,0.45)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, S, S);
    return toTex(c, { srgb: false });
  });
}

export function beamTexture() {
  return cached('beam', () => {
    const W = 64, H = 256, c = canvas(W, H), ctx = c.getContext('2d');
    const g = ctx.createLinearGradient(0, 0, W, 0);
    g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    const v = ctx.createLinearGradient(0, 0, 0, H);
    v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(0.2, 'rgba(0,0,0,1)'); v.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalCompositeOperation = 'destination-in'; ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);
    return toTex(c, { srgb: false });
  });
}
