// The Second Envelope: anime characters, drawn on a 2D canvas every frame.
// Cel-shaded (clean ink line, a base colour and one shadow tone, light from the upper left), big glossy eyes, hair
// built from layered tapered locks over a full skull cap (no scalp ever shows), full bodies in a front or side view.
// Units: the face is 1 wide; y grows downwards; a character stands with its feet at y = 0.
//
//   drawChar(g, 'kaito', { x, y, s, view: 'front'|'side', dir: 1|-1, armR: { a, b } | { reach: [dx, dy] }, ... })
// pose keys: lean, bob, tilt, turn (-1..1 head turn, front view), look (eyes -1..1), lookY, mouth (0..1), blink (0..1),
//   brows ('calm'|'angry'|'sad'|'happy'|'shock'|'cold'|'worried'), eyes ('normal'|'wide'|'happy'|'closed'|'narrow'),
//   smile (-1..1), tears, sweat, blush, gloom, armL/armR, legL/legR, sit, hold: { R: 'envelope', L: ... }, alpha, shade
export const INK = '#1c1418';
const TAU = Math.PI * 2;

const BUILD = {
  adult: { eye: -8.75, head: 1, neck: -8.05, sh: -7.55, shW: 1.0, waist: -5.55, waistW: 0.72, hip: -4.75, hipW: 0.8, thigh: 2.3, shin: 2.2, upper: 1.72, fore: 1.55, armW: 0.2, legW: 0.3, hand: 0.24, foot: 0.62 },
  big: { eye: -8.65, head: 1.02, neck: -7.95, sh: -7.45, shW: 1.18, waist: -5.45, waistW: 0.98, hip: -4.7, hipW: 1.0, thigh: 2.25, shin: 2.2, upper: 1.7, fore: 1.55, armW: 0.23, legW: 0.34, hand: 0.26, foot: 0.65 },
  kid: { eye: -5.75, head: 0.94, neck: -5.1, sh: -4.75, shW: 0.78, waist: -3.6, waistW: 0.6, hip: -3.05, hipW: 0.66, thigh: 1.45, shin: 1.45, upper: 1.1, fore: 1.0, armW: 0.15, legW: 0.21, hand: 0.18, foot: 0.45 },
};

// hair locks: [rootX, rootY, tipX, tipY, width, bend]; 'back' are drawn behind the face, 'front' over it
const HAIR = {
  kaito: {
    cap: [0, -0.42, 0.6, 0.52],
    back: [[-0.42, -0.55, -0.88, -0.2, 0.36, 0.05], [-0.46, -0.3, -0.74, 0.25, 0.3, -0.04], [-0.25, -0.8, -0.62, -1.12, 0.38, 0.06], [0.02, -0.88, -0.05, -1.22, 0.36, 0.06],
      [0.26, -0.82, 0.5, -1.13, 0.36, -0.05], [0.44, -0.55, 0.9, -0.28, 0.36, -0.05], [0.46, -0.3, 0.76, 0.22, 0.3, 0.04]],
    crown: true,
    front: [[-0.48, -0.62, -0.6, 0.08, 0.3, -0.05], [-0.32, -0.74, -0.4, -0.02, 0.32, 0.04], [-0.14, -0.8, -0.2, 0.04, 0.32, 0.05], [0.04, -0.82, 0.0, -0.06, 0.3, -0.04],
      [0.2, -0.79, 0.27, 0.06, 0.32, -0.05], [0.36, -0.72, 0.46, -0.03, 0.3, -0.05], [0.49, -0.6, 0.6, 0.1, 0.28, -0.05]],
    side: { cap: [-0.08, -0.42, 0.56, 0.5],
      back: [[-0.15, -0.72, -0.78, -0.62, 0.42, 0.05], [-0.3, -0.5, -0.88, -0.2, 0.4, 0.0], [-0.34, -0.28, -0.74, 0.18, 0.34, -0.04], [0.0, -0.86, -0.42, -1.16, 0.4, 0.06], [0.22, -0.82, 0.12, -1.16, 0.36, 0.05]],
      front: [[0.1, -0.78, 0.52, -0.12, 0.32, -0.05], [0.26, -0.7, 0.56, 0.04, 0.26, -0.05], [-0.04, -0.6, 0.12, 0.12, 0.28, -0.04]] },
  },
  daichi: { // a big swept-up mane, spikes up and back to his right, long side bangs and one cowlick
    cap: [0, -0.44, 0.62, 0.55],
    back: [[-0.3, -0.7, -0.82, -1.28, 0.48, 0.12], [-0.02, -0.8, -0.2, -1.5, 0.48, 0.1], [0.24, -0.76, 0.48, -1.42, 0.48, -0.04], [0.44, -0.6, 1.02, -1.06, 0.46, -0.1],
      [0.5, -0.38, 1.12, -0.46, 0.4, -0.06], [-0.48, -0.46, -1.0, -0.76, 0.42, 0.1], [-0.5, -0.2, -0.88, 0.1, 0.32, 0.06], [0.52, -0.16, 0.88, 0.18, 0.32, -0.06]],
    crown: true,
    front: [[-0.5, -0.56, -0.64, 0.4, 0.27, -0.07], [-0.36, -0.72, -0.22, -0.04, 0.32, 0.09], [-0.15, -0.8, 0.08, -0.12, 0.34, 0.08], [0.06, -0.82, 0.33, -0.1, 0.34, 0.07],
      [0.27, -0.76, 0.52, -0.16, 0.3, 0.05], [0.48, -0.56, 0.62, 0.32, 0.25, 0.05], [0.02, -0.84, 0.3, -1.38, 0.13, 0.17]],
    side: { cap: [-0.08, -0.44, 0.58, 0.52],
      back: [[-0.1, -0.8, -0.52, -1.46, 0.48, 0.1], [0.16, -0.82, 0.12, -1.5, 0.44, 0.07], [-0.3, -0.64, -1.0, -1.02, 0.48, 0.07], [-0.4, -0.4, -1.06, -0.42, 0.42, 0.03],
        [-0.36, -0.2, -0.84, 0.12, 0.32, 0.0], [0.3, -0.72, 0.66, -1.0, 0.36, -0.07]],
      front: [[0.14, -0.72, 0.58, -0.12, 0.32, -0.07], [-0.02, -0.56, 0.1, 0.3, 0.25, -0.04], [0.05, -0.86, 0.32, -1.36, 0.12, 0.15]] },
  },
  slick: { // the boss: combed straight back
    cap: [0, -0.46, 0.58, 0.52], slick: true,
    back: [[-0.5, -0.3, -0.62, 0.1, 0.24, 0.0], [0.5, -0.3, 0.62, 0.1, 0.24, 0.0]],
    front: [],
    side: { cap: [-0.12, -0.44, 0.5, 0.46], slick: true, back: [], front: [] },
  },
  buzz: { cap: [0, -0.44, 0.58, 0.5], back: [], front: [], crown: true, side: { cap: [-0.1, -0.44, 0.56, 0.48], back: [], front: [] } },
  oily: { // the man in the red tie: black hair, a side parting
    cap: [0, -0.44, 0.58, 0.52], back: [[-0.5, -0.3, -0.64, 0.1, 0.24, 0], [0.5, -0.3, 0.64, 0.1, 0.24, 0]], crown: true,
    front: [[-0.1, -0.78, -0.56, -0.2, 0.42, 0.1], [0.05, -0.8, 0.56, -0.3, 0.46, -0.14]],
    side: { cap: [-0.1, -0.44, 0.56, 0.5], back: [[0.2, -0.7, -0.6, -0.5, 0.36, -0.08]], front: [[0.0, -0.8, 0.5, -0.4, 0.3, -0.05]] },
  },
};

export const LOOKS = {
  kaito: { build: 'adult', skin: '#f4d9c6', skinSh: '#d9ab95', hair: 'kaito', hc: ['#262a3a', '#14151f', '#56618a'], iris: ['#5b7da6', '#1d2a44'], eyeH: 0.12, eyeW: 0.27, jaw: 0.5, brow: 'calm',
    top: { kind: 'jacket', c: '#25262f', sh: '#15161c', inner: '#eef0f2', innerSh: '#c3c7cf', collar: true }, pants: ['#2e3344', '#1d2130'], shoes: '#111114', scarPalm: 'L' },
  daichi: { build: 'adult', skin: '#f6dcc6', skinSh: '#dfae94', hair: 'daichi', hc: ['#c4662a', '#86391a', '#f2a464'], iris: ['#e09a2e', '#6b3a10'], eyeH: 0.19, eyeW: 0.27, jaw: 0.47, brow: 'happy', blush: true,
    top: { kind: 'jacket', c: '#3f6b46', sh: '#2a4a30', inner: '#f3ead8', innerSh: '#d4c8b0' }, scarf: ['#ef7c22', '#c25812'], pants: ['#6e4c32', '#4c3220'], shoes: '#3a2418', scarPalm: 'R' },
  boss: { build: 'big', skin: '#ecd0bb', skinSh: '#c99f88', hair: 'slick', hc: ['#b8bcc3', '#868b94', '#eceef2'], iris: ['#4a3426', '#120c0a'], eyeH: 0.085, eyeW: 0.25, jaw: 0.56, brow: 'cold', wrinkles: true, goatee: '#a5a9b0',
    top: { kind: 'suit', c: '#ecebe6', sh: '#c4c2b9', inner: '#1c1a1e', innerSh: '#0e0d10', tie: ['#b3242a', '#7a1218'] }, pants: ['#e4e2da', '#bdbab0'], shoes: '#2a1a12' },
  guard: { build: 'big', skin: '#e9c9ae', skinSh: '#c79c80', hair: 'buzz', hc: ['#1a1a1e', '#0c0c10', '#3a3a44'], iris: ['#333', '#111'], eyeH: 0.08, eyeW: 0.25, jaw: 0.58, brow: 'angry', shades: true,
    top: { kind: 'suit', c: '#1d1e24', sh: '#0f1014', inner: '#e9eaee', innerSh: '#c1c3c9', tie: ['#222228', '#101014'] }, pants: ['#1d1e24', '#0f1014'], shoes: '#08080a' },
  target: { build: 'adult', skin: '#efcfb6', skinSh: '#cc9f86', hair: 'oily', hc: ['#18161a', '#0a090c', '#4a4652'], iris: ['#4b3a2a', '#141010'], eyeH: 0.1, eyeW: 0.26, jaw: 0.54, brow: 'cold', scarCheek: true,
    top: { kind: 'suit', c: '#2b2b33', sh: '#18181e', inner: '#f0eee8', innerSh: '#c8c5bd', tie: ['#d8282c', '#9a1418'] }, pants: ['#2b2b33', '#18181e'], shoes: '#0a0a0c' },
  detective: { build: 'adult', skin: '#e8c6a8', skinSh: '#c49a7c', hair: 'buzz', hc: ['#4a3a2c', '#2e231a', '#6e5a48'], iris: ['#3d5a40', '#162418'], eyeH: 0.11, eyeW: 0.26, jaw: 0.54, brow: 'calm', hat: ['#5a4a3a', '#3a2e24'], stubble: true,
    top: { kind: 'coat', c: '#b49a74', sh: '#8a7354', inner: '#ece6da', innerSh: '#c8c0b0', tie: ['#3c4a6a', '#26304a'] }, pants: ['#4a4038', '#2e2822'], shoes: '#2a1e16' },
  kaitoKid: { build: 'kid', skin: '#f4d9c6', skinSh: '#d9ab95', hair: 'kaito', hc: ['#262a3a', '#14151f', '#56618a'], iris: ['#5b7da6', '#1d2a44'], eyeH: 0.17, eyeW: 0.28, jaw: 0.44, brow: 'calm',
    top: { kind: 'tee', c: '#3a5a8c', sh: '#283f66' }, pants: ['#c9b48a', '#a08c66'], shorts: true, shoes: '#2a2a30', scarPalm: 'L' },
  daichiKid: { build: 'kid', skin: '#f6dcc6', skinSh: '#dfae94', hair: 'daichi', hc: ['#c4662a', '#86391a', '#f2a464'], iris: ['#e09a2e', '#6b3a10'], eyeH: 0.22, eyeW: 0.28, jaw: 0.43, brow: 'happy', blush: true,
    top: { kind: 'tee', c: '#ef7c22', sh: '#c25812' }, pants: ['#5a6e8a', '#3e4e66'], shorts: true, shoes: '#3a2418', scarPalm: 'R' },
};

// ------------------------------------------------------------------ small drawing helpers
function line(g, w, c = INK) { g.lineWidth = w; g.strokeStyle = c; g.lineJoin = 'round'; g.lineCap = 'round'; g.stroke(); }
function fl(g, c, w = 0.03) { g.fillStyle = c; g.fill(); line(g, w); }
function poly(g, p) { g.beginPath(); g.moveTo(p[0][0], p[0][1]); for (let i = 1; i < p.length; i++) g.lineTo(p[i][0], p[i][1]); g.closePath(); }
function smooth(g, p) { // closed Catmull-Rom
  const n = p.length; g.beginPath(); g.moveTo(p[0][0], p[0][1]);
  for (let i = 0; i < n; i++) {
    const a = p[(i - 1 + n) % n], b = p[i], c = p[(i + 1) % n], d = p[(i + 2) % n];
    g.bezierCurveTo(b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (d[0] - b[0]) / 6, c[1] - (d[1] - b[1]) / 6, c[0], c[1]);
  }
  g.closePath();
}
function lockPath(g, l, wk = 1) {
  const [rx, ry, tx, ty, w0, bend] = l, w = w0 * wk; const dx = tx - rx, dy = ty - ry, L = Math.hypot(dx, dy) || 1;
  const nx = -dy / L, ny = dx / L, mx = rx + dx * 0.5 + nx * bend * L, my = ry + dy * 0.5 + ny * bend * L;
  g.beginPath(); g.moveTo(rx + nx * w / 2, ry + ny * w / 2);
  g.quadraticCurveTo(mx + nx * w * 0.38, my + ny * w * 0.38, tx, ty);
  g.quadraticCurveTo(mx - nx * w * 0.38, my - ny * w * 0.38, rx - nx * w / 2, ry - ny * w / 2); g.closePath();
}
function drawLocks(g, locks, hc, lw) {
  for (const l of locks) {
    lockPath(g, l); g.fillStyle = hc[1]; g.fill(); line(g, lw);
    // the lit half: a slimmer lock nudged towards the light (upper left)
    g.save(); lockPath(g, l); g.clip(); g.translate(-l[4] * 0.16, -l[4] * 0.1); lockPath(g, l, 0.62); g.fillStyle = hc[0]; g.fill(); g.restore();
  }
}

// ------------------------------------------------------------------ faces
function facePath(g, j, turn) {
  const c = turn * 0.07;
  g.beginPath(); g.moveTo(-0.5, -0.45); g.lineTo(-0.5, 0.12);
  g.bezierCurveTo(-0.48, 0.32, -0.4 + c, 0.42, -0.24 + c, j + 0.1); g.quadraticCurveTo(-0.08 + c, j + 0.22, c, j + 0.24);
  g.quadraticCurveTo(0.08 + c, j + 0.22, 0.24 + c, j + 0.1); g.bezierCurveTo(0.4 + c, 0.42, 0.48, 0.32, 0.5, 0.12); g.lineTo(0.5, -0.45);
  g.bezierCurveTo(0.45, -0.88, -0.45, -0.88, -0.5, -0.45); g.closePath();
}

function eye(g, L, P, cx, side, wk) {
  const mode = P.eyes || 'normal', cy = 0.02, w = L.eyeW * wk;
  let h = L.eyeH * (mode === 'wide' ? 1.35 : mode === 'narrow' ? 0.5 : 1) * (1 - (P.blink || 0) * 0.96);
  if (mode === 'happy' || mode === 'closed' || h < 0.012) { // ^ ^ or a closed lid
    g.beginPath();
    if (mode === 'happy') { g.moveTo(cx - w * 0.45, cy + 0.03); g.quadraticCurveTo(cx, cy - 0.11, cx + w * 0.45, cy + 0.03); }
    else { g.moveTo(cx - w * 0.45, cy); g.quadraticCurveTo(cx, cy + 0.05, cx + w * 0.5, cy - 0.01); }
    line(g, 0.024); return;
  }
  const inner = [cx - side * w * 0.42, cy + 0.02], outer = [cx + side * w * 0.55, cy - 0.025];
  const shape = () => {
    g.beginPath(); g.moveTo(...inner);
    g.bezierCurveTo(inner[0] + side * w * 0.2, cy - h * 0.95, outer[0] - side * w * 0.25, cy - h * 1.05, ...outer);
    g.bezierCurveTo(outer[0] - side * w * 0.2, cy + h * 0.55, inner[0] + side * w * 0.25, cy + h * 0.75, ...inner); g.closePath();
  };
  g.save(); shape(); g.fillStyle = '#fbfaf7'; g.fill(); g.clip();
  const ix = cx + side * 0.008 + (P.look || 0) * 0.04 * wk, iy = cy - h * 0.05 + (P.lookY || 0) * 0.03;
  const ir = Math.max(0.058, L.eyeH * 0.47) * (mode === 'wide' ? 0.62 : 1) * wk, iry = Math.max(h * 0.62, ir * 1.1) * (mode === 'wide' ? 0.62 : 1);
  const gr = g.createLinearGradient(0, iy - iry, 0, iy + iry); gr.addColorStop(0, L.iris[1]); gr.addColorStop(0.55, L.iris[0]); gr.addColorStop(1, '#fff2d2');
  g.beginPath(); g.ellipse(ix, iy, ir, iry, 0, 0, TAU); g.fillStyle = gr; g.fill(); line(g, 0.008, L.iris[1]);
  g.beginPath(); g.ellipse(ix, iy - iry * 0.05, ir * 0.42, iry * 0.48, 0, 0, TAU); g.fillStyle = '#0d0a0c'; g.fill();
  if (mode !== 'wide') { g.fillStyle = 'rgba(40,40,70,0.28)'; g.fillRect(cx - w, cy - h * 1.2, w * 2, h * 0.5); }
  g.fillStyle = '#fff'; g.beginPath(); g.ellipse(ix - ir * 0.38, iy - iry * 0.42, ir * 0.3, iry * 0.22, -0.4, 0, TAU); g.fill();
  g.beginPath(); g.arc(ix + ir * 0.35, iy + iry * 0.4, ir * 0.12, 0, TAU); g.fill();
  if (P.tears) { g.fillStyle = 'rgba(180,220,255,0.55)'; g.fillRect(cx - w, cy + h * 0.1, w * 2, h); }
  g.restore();
  g.beginPath(); g.moveTo(inner[0], inner[1] - 0.005);
  g.bezierCurveTo(inner[0] + side * w * 0.2, cy - h * 1.0, outer[0] - side * w * 0.25, cy - h * 1.1, outer[0] + side * 0.02, outer[1] - 0.01);
  g.lineTo(outer[0] + side * 0.035, outer[1] + 0.012); line(g, 0.026);
  g.beginPath(); g.moveTo(cx - side * w * 0.05, cy + h * 0.66); g.quadraticCurveTo(cx + side * w * 0.3, cy + h * 0.55, outer[0] - side * 0.01, outer[1] + 0.02); line(g, 0.009);
}

const BROWS = { calm: [-0.13, -0.15, -0.14], angry: [-0.06, -0.14, -0.18], sad: [-0.2, -0.15, -0.1], happy: [-0.17, -0.22, -0.16], cold: [-0.06, -0.12, -0.14],
  shock: [-0.24, -0.28, -0.22], worried: [-0.2, -0.16, -0.12] };
function browsDraw(g, L, P, dx, wk) {
  const Y = BROWS[P.brows || L.brow];
  for (const s of [-1, 1]) {
    const k = s < 0 ? wk[0] : wk[1], c = dx + s * 0.215;
    g.beginPath(); g.moveTo(c - s * 0.125 * k, Y[0]); g.quadraticCurveTo(c + s * 0.005 * k, Y[1] - 0.02, c + s * 0.155 * k, Y[2]);
    line(g, L.hair === 'slick' ? 0.034 : 0.026, HAIRC(L)[1]);
  }
}
const HAIRC = (L) => L.hc;

function mouthDraw(g, L, P, dx) {
  const m = P.mouth || 0, smile = P.smile ?? (L.brow === 'happy' ? 0.5 : L.brow === 'cold' ? -0.1 : 0);
  const y = L.jaw - 0.04, w = 0.07 + Math.max(0, smile) * 0.03 + m * 0.02;
  if (m < 0.08) {
    g.beginPath(); g.moveTo(dx - w, y - smile * 0.02); g.quadraticCurveTo(dx, y + smile * 0.04, dx + w, y - smile * 0.02); line(g, 0.012); return;
  }
  const h = 0.02 + m * 0.085;
  g.beginPath(); g.moveTo(dx - w, y - smile * 0.015); g.quadraticCurveTo(dx, y - 0.01, dx + w, y - smile * 0.015);
  g.quadraticCurveTo(dx + w * 0.6, y + h, dx, y + h); g.quadraticCurveTo(dx - w * 0.6, y + h, dx - w, y - smile * 0.015); g.closePath();
  g.fillStyle = '#5a1c22'; g.fill();
  g.save(); g.clip(); g.fillStyle = '#e06a6e'; g.beginPath(); g.ellipse(dx, y + h, w * 0.6, h * 0.45, 0, 0, TAU); g.fill();
  if (smile > 0.3 || P.teeth) { g.fillStyle = '#fff'; g.fillRect(dx - w, y - 0.02, w * 2, 0.024); }
  g.restore(); line(g, 0.012);
}

function headFront(g, L, P) {
  const H = HAIR[L.hair], turn = P.turn || 0, dx = turn * 0.17, hc = L.hc;
  const wk = [1 - Math.max(0, turn) * 0.3, 1 - Math.max(0, -turn) * 0.3]; // the eye on the far side narrows
  // skull cap + the back locks
  g.beginPath(); g.ellipse(H.cap[0] + dx * 0.2, H.cap[1], H.cap[2], H.cap[3], 0, 0, TAU); fl(g, H.slick ? hc[0] : hc[1], 0.03);
  drawLocks(g, H.back, hc, 0.028);
  for (const s of [-1, 1]) if (!(turn * s > 0.45)) { g.beginPath(); g.ellipse(s * 0.5 - dx * 0.3, 0.06, 0.07, 0.12, 0, 0, TAU); fl(g, s > 0 ? L.skinSh : L.skin, 0.022); }
  facePath(g, L.jaw, turn); fl(g, L.skin, 0.03);
  g.save(); facePath(g, L.jaw, turn); g.clip();
  g.beginPath(); g.moveTo(0.36 + dx, -0.6); g.bezierCurveTo(0.3 + dx, 0.0, 0.42 + dx, 0.25, 0.1 + dx, L.jaw + 0.3); g.lineTo(0.7, 0.9); g.lineTo(0.7, -0.6); g.closePath(); g.fillStyle = L.skinSh; g.fill();
  if (H.crown) { g.translate(0.03, 0.07); for (const l of H.front) { lockPath(g, l); g.fillStyle = L.skinSh; g.fill(); } }
  g.restore();
  if (L.stubble) { g.fillStyle = 'rgba(80,60,50,0.25)'; g.beginPath(); g.ellipse(dx, L.jaw + 0.05, 0.25, 0.14, 0, 0, TAU); g.fill(); }
  if (L.blush || P.blush) for (const s of [-1, 1]) { g.fillStyle = `rgba(240,110,110,${P.blush ? 0.5 : 0.28})`; g.beginPath(); g.ellipse(dx + s * 0.25, 0.22, 0.09, 0.04, 0, 0, TAU); g.fill(); }
  if (L.wrinkles) {
    g.beginPath(); for (const s of [-1, 1]) { g.moveTo(dx + s * 0.16, 0.24); g.quadraticCurveTo(dx + s * 0.2, 0.34, dx + s * 0.17, 0.44); g.moveTo(dx + s * 0.36, 0.06); g.lineTo(dx + s * 0.42, 0.1); }
    g.moveTo(-0.14, -0.33); g.lineTo(0.14, -0.33); g.moveTo(-0.1, -0.38); g.lineTo(0.1, -0.38); line(g, 0.009, 'rgba(80,40,30,0.55)');
  }
  if (L.scarCheek) { g.beginPath(); g.moveTo(dx - 0.36, 0.12); g.lineTo(dx - 0.24, 0.3); line(g, 0.014, '#a05a4a'); }
  g.beginPath(); g.moveTo(dx + 0.03, 0.18); g.lineTo(dx + 0.05, 0.27); g.lineTo(dx, 0.285); line(g, 0.011);
  if (L.shades && !P.noShades) {
    for (const s of [-1, 1]) { g.beginPath(); g.ellipse(dx + s * 0.215, 0.02, 0.17, 0.09, 0, 0, TAU); fl(g, '#121216', 0.02); g.fillStyle = 'rgba(255,255,255,0.35)'; g.beginPath(); g.ellipse(dx + s * 0.215 - 0.06, -0.01, 0.05, 0.02, -0.3, 0, TAU); g.fill(); }
    g.beginPath(); g.moveTo(dx - 0.05, 0.0); g.lineTo(dx + 0.05, 0.0); line(g, 0.02);
  } else {
    eye(g, L, P, dx - 0.215, -1, wk[0]); eye(g, L, P, dx + 0.215, 1, wk[1]);
  }
  browsDraw(g, L, P, dx, wk);
  if (L.goatee) {
    for (const s of [-1, 1]) { poly(g, [[dx + s * 0.01, L.jaw - 0.12], [dx + s * 0.1, L.jaw - 0.115], [dx + s * 0.15, L.jaw - 0.07], [dx + s * 0.16, L.jaw], [dx + s * 0.12, L.jaw - 0.06], [dx + s * 0.01, L.jaw - 0.075]]); fl(g, L.goatee, 0.012); }
    smooth(g, [[dx - 0.07, L.jaw + 0.06], [dx + 0.07, L.jaw + 0.06], [dx + 0.05, L.jaw + 0.22], [dx, L.jaw + 0.26], [dx - 0.05, L.jaw + 0.22]]); fl(g, L.goatee, 0.012);
  }
  mouthDraw(g, L, P, dx);
  // the hair over the forehead
  if (H.crown) { g.beginPath(); g.moveTo(-0.55, -0.32); g.bezierCurveTo(-0.6, -0.98, 0.6, -0.98, 0.55, -0.32); g.quadraticCurveTo(0, -0.62, -0.55, -0.32); g.fillStyle = hc[1]; g.fill(); }
  if (H.slick) { // a smooth combed top with comb lines and a sheen
    g.beginPath(); g.moveTo(-0.53, -0.3); g.bezierCurveTo(-0.62, -1.02, 0.62, -1.02, 0.53, -0.3); g.quadraticCurveTo(0, -0.66, -0.53, -0.3); fl(g, hc[0], 0.03);
    g.beginPath(); for (const k of [-3, -1, 1, 3]) { g.moveTo(k * 0.11, -0.6 + Math.abs(k) * 0.02); g.quadraticCurveTo(k * 0.13, -0.8, k * 0.08, -0.95); } line(g, 0.01, hc[1]);
    g.fillStyle = hc[2]; g.beginPath(); g.ellipse(-0.14, -0.84, 0.2, 0.035, -0.2, 0, TAU); g.fill();
  }
  drawLocks(g, H.front, hc, 0.026);
  if (!H.slick && H.front.length) { // the anime shine: thin streaks across the crown
    g.fillStyle = hc[2];
    for (let k = 0; k < 8; k++) {
      const a = Math.PI * (1.15 + 0.7 * k / 7), x = Math.cos(a) * 0.36 - 0.05, y = -0.56 + Math.sin(a) * 0.1, len = 0.06 + 0.03 * (k % 3);
      g.beginPath(); g.moveTo(x + x * 0.12, y - len); g.lineTo(x + 0.02, y); g.lineTo(x - x * 0.05, y + len * 0.7); g.lineTo(x - 0.02, y); g.closePath(); g.fill();
    }
  }
  if (L.hat) { // a brimmed hat
    g.beginPath(); g.ellipse(0, -0.55, 0.85, 0.16, 0, 0, TAU); fl(g, L.hat[1], 0.03);
    g.beginPath(); g.moveTo(-0.5, -0.58); g.bezierCurveTo(-0.55, -1.25, 0.55, -1.25, 0.5, -0.58); g.quadraticCurveTo(0, -0.5, -0.5, -0.58); fl(g, L.hat[0], 0.03);
    g.beginPath(); g.moveTo(-0.5, -0.66); g.quadraticCurveTo(0, -0.56, 0.5, -0.66); line(g, 0.09, '#2a221a');
  }
  fxFace(g, P, dx);
}

function fxFace(g, P, dx) {
  if (P.sweat) { g.beginPath(); g.moveTo(dx + 0.52, -0.42); g.quadraticCurveTo(dx + 0.62, -0.25, dx + 0.56, -0.2); g.quadraticCurveTo(dx + 0.48, -0.24, dx + 0.52, -0.42); fl(g, 'rgba(170,215,255,0.9)', 0.016); }
  if (P.gloom) { g.beginPath(); for (let k = 0; k < 6; k++) { g.moveTo(dx - 0.3 + k * 0.12, -0.62); g.lineTo(dx - 0.3 + k * 0.12, -0.3 - (k % 2) * 0.06); } line(g, 0.014, 'rgba(70,90,160,0.75)'); }
  if (P.tears > 0.5) for (const s of [-1, 1]) { g.beginPath(); g.moveTo(dx + s * 0.18, 0.1); g.quadraticCurveTo(dx + s * 0.2, 0.3, dx + s * 0.16, 0.5); line(g, 0.03, 'rgba(160,210,255,0.85)'); }
  if (P.vein) { g.beginPath(); const x = dx + 0.3, y = -0.45; g.moveTo(x - 0.06, y); g.lineTo(x + 0.06, y); g.moveTo(x, y - 0.06); g.lineTo(x, y + 0.06); line(g, 0.03, '#d22'); }
}

function headSide(g, L, P) {
  const H = HAIR[L.hair].side, hc = L.hc, j = L.jaw;
  g.beginPath(); g.ellipse(H.cap[0], H.cap[1], H.cap[2], H.cap[3], 0, 0, TAU); fl(g, H.slick ? hc[0] : hc[1], 0.03);
  drawLocks(g, H.back, hc, 0.028);
  // the profile: forehead, brow, nose, lips, chin, jaw, back to the ear
  const prof = () => {
    g.beginPath(); g.moveTo(-0.2, -0.62); g.quadraticCurveTo(0.3, -0.7, 0.38, -0.3); g.quadraticCurveTo(0.42, -0.08, 0.44, 0.04);
    g.lineTo(0.53, 0.2); g.quadraticCurveTo(0.5, 0.25, 0.43, 0.26); g.lineTo(0.44, 0.33); g.lineTo(0.41, 0.37); g.lineTo(0.42, 0.42);
    g.quadraticCurveTo(0.4, j + 0.12, 0.26, j + 0.2); g.quadraticCurveTo(0.05, j + 0.16, -0.12, 0.42); g.lineTo(-0.3, 0.1); g.quadraticCurveTo(-0.32, -0.4, -0.2, -0.62); g.closePath();
  };
  prof(); fl(g, L.skin, 0.03);
  g.save(); prof(); g.clip(); g.beginPath(); g.moveTo(-0.34, -0.6); g.lineTo(-0.14, -0.6); g.quadraticCurveTo(-0.1, 0.1, 0.0, 0.8); g.lineTo(-0.4, 0.8); g.closePath(); g.fillStyle = L.skinSh; g.fill();
  g.beginPath(); g.moveTo(0.0, 0.45); g.quadraticCurveTo(0.2, 0.62, 0.36, 0.6); g.lineTo(0.36, 0.9); g.lineTo(-0.1, 0.9); g.closePath(); g.fill(); g.restore();
  g.beginPath(); g.ellipse(-0.12, 0.06, 0.06, 0.1, 0, 0, TAU); fl(g, L.skin, 0.02); g.beginPath(); g.arc(-0.12, 0.07, 0.03, -1, 2); line(g, 0.012);
  if (L.blush || P.blush) { g.fillStyle = 'rgba(240,110,110,0.3)'; g.beginPath(); g.ellipse(0.2, 0.22, 0.08, 0.035, 0, 0, TAU); g.fill(); }
  // the eye seen from the side
  const mode = P.eyes || 'normal', h = L.eyeH * (mode === 'wide' ? 1.3 : mode === 'narrow' ? 0.5 : 1) * (1 - (P.blink || 0) * 0.96);
  if (L.shades && !P.noShades) { g.beginPath(); g.moveTo(0.16, -0.06); g.lineTo(0.42, -0.06); g.lineTo(0.38, 0.08); g.lineTo(0.2, 0.08); g.closePath(); fl(g, '#121216', 0.02); g.beginPath(); g.moveTo(0.18, -0.03); g.lineTo(-0.1, -0.01); line(g, 0.02); }
  else if (mode === 'happy' || mode === 'closed' || h < 0.012) { g.beginPath(); g.moveTo(0.2, 0.02); g.quadraticCurveTo(0.28, mode === 'happy' ? -0.06 : 0.05, 0.36, 0.02); line(g, 0.024); }
  else {
    g.save(); g.beginPath(); g.moveTo(0.2, -0.02); g.quadraticCurveTo(0.3, -h * 1.1, 0.38, -0.03); g.quadraticCurveTo(0.34, h * 0.7, 0.22, 0.03); g.closePath(); g.fillStyle = '#fbfaf7'; g.fill(); g.clip();
    g.beginPath(); g.ellipse(0.34, -0.01, 0.045, Math.max(h * 0.62, 0.06), 0, 0, TAU); g.fillStyle = L.iris[0]; g.fill(); g.beginPath(); g.ellipse(0.35, -0.01, 0.02, 0.035, 0, 0, TAU); g.fillStyle = '#0d0a0c'; g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.arc(0.33, -0.035, 0.013, 0, TAU); g.fill(); g.restore();
    g.beginPath(); g.moveTo(0.19, -0.03); g.quadraticCurveTo(0.3, -h * 1.15, 0.4, -0.05); line(g, 0.024);
  }
  const Y = BROWS[P.brows || L.brow]; g.beginPath(); g.moveTo(0.18, Y[2]); g.quadraticCurveTo(0.3, Y[1] - 0.02, 0.4, Y[0]); line(g, 0.026, hc[1]);
  // mouth from the side
  const m = P.mouth || 0;
  if (m > 0.08) { g.beginPath(); g.moveTo(0.42, 0.37); g.lineTo(0.3, 0.37 + m * 0.02); g.lineTo(0.4, 0.37 + m * 0.09); g.closePath(); fl(g, '#5a1c22', 0.012); }
  else { g.beginPath(); g.moveTo(0.42, 0.37); g.lineTo(0.33, 0.37 - (P.smile || 0) * 0.03); line(g, 0.012); }
  if (L.goatee) { smooth(g, [[0.3, 0.42], [0.42, 0.45], [0.36, 0.72], [0.28, 0.62]]); fl(g, L.goatee, 0.012); poly(g, [[0.32, 0.3], [0.48, 0.3], [0.44, 0.36], [0.3, 0.38]]); fl(g, L.goatee, 0.012); }
  if (H.slick) { g.beginPath(); g.moveTo(0.34, -0.48); g.bezierCurveTo(0.22, -1.0, -0.62, -0.95, -0.6, -0.1); g.quadraticCurveTo(-0.45, 0.05, -0.28, 0.02); g.quadraticCurveTo(-0.3, -0.35, 0.0, -0.44); g.quadraticCurveTo(0.2, -0.48, 0.34, -0.48); fl(g, hc[0], 0.03);
    g.beginPath(); for (let k = 0; k < 3; k++) { g.moveTo(0.26 - k * 0.04, -0.58 - k * 0.1); g.quadraticCurveTo(-0.2, -0.75 - k * 0.06, -0.5 + k * 0.03, -0.3 - k * 0.12); } line(g, 0.01, hc[1]);
    g.fillStyle = hc[2]; g.beginPath(); g.ellipse(-0.05, -0.83, 0.2, 0.035, -0.15, 0, TAU); g.fill(); }
  else if (HAIR[L.hair].crown) { g.beginPath(); g.moveTo(0.3, -0.5); g.bezierCurveTo(0.2, -1.0, -0.6, -0.95, -0.62, -0.3); g.quadraticCurveTo(-0.3, -0.45, -0.1, -0.5); g.quadraticCurveTo(0.15, -0.55, 0.3, -0.5); g.fillStyle = hc[1]; g.fill(); }
  drawLocks(g, H.front, hc, 0.026);
  if (L.hat) { g.beginPath(); g.ellipse(0.05, -0.55, 0.82, 0.12, 0, 0, TAU); fl(g, L.hat[1], 0.03); g.beginPath(); g.moveTo(-0.45, -0.58); g.bezierCurveTo(-0.5, -1.2, 0.5, -1.2, 0.45, -0.58); g.closePath(); fl(g, L.hat[0], 0.03); }
  fxFace(g, P, -0.1);
}

// ------------------------------------------------------------------ props held in a hand (drawn at the hand, along the forearm)
export function prop(g, kind, s = 1) {
  g.save(); g.scale(s, s);
  if (kind === 'envelope' || kind === 'envelope2') { g.rotate(-0.2); poly(g, [[-0.45, -0.3], [0.45, -0.3], [0.45, 0.3], [-0.45, 0.3]]); fl(g, '#f6f2e6', 0.025); g.beginPath(); g.moveTo(-0.45, -0.3); g.lineTo(0, 0.05); g.lineTo(0.45, -0.3); line(g, 0.02); if (kind === 'envelope2') { g.beginPath(); g.arc(0, 0.05, 0.07, 0, TAU); fl(g, '#a8161c', 0.015); } }
  else if (kind === 'thick') { g.rotate(-0.2); poly(g, [[-0.5, -0.32], [0.5, -0.32], [0.5, 0.32], [-0.5, 0.32]]); fl(g, '#c9a66a', 0.025); g.beginPath(); g.moveTo(-0.5, 0.0); g.lineTo(0.5, 0.0); line(g, 0.06, '#7a3a1a'); }
  else if (kind === 'photo') { g.rotate(-0.1); poly(g, [[-0.4, -0.5], [0.4, -0.5], [0.4, 0.5], [-0.4, 0.5]]); fl(g, '#fbfbf6', 0.025); poly(g, [[-0.32, -0.42], [0.32, -0.42], [0.32, 0.3], [-0.32, 0.3]]); fl(g, '#8aa0b8', 0.012); }
  else if (kind === 'tickets') { for (const o of [0, 0.12]) { g.save(); g.translate(o, -o); g.rotate(-0.25 + o); poly(g, [[-0.5, -0.2], [0.5, -0.2], [0.5, 0.2], [-0.5, 0.2]]); fl(g, '#f2d98a', 0.022); g.beginPath(); g.moveTo(0.25, -0.2); g.lineTo(0.25, 0.2); g.setLineDash([0.04, 0.04]); line(g, 0.015); g.setLineDash([]); g.restore(); } }
  else if (kind === 'blade') { // a short throwing knife: ring pommel, wrapped grip, dark steel
    g.rotate(Math.PI / 2); g.beginPath(); g.arc(0, 0.62, 0.11, 0, TAU); line(g, 0.05, '#2a2a30');
    poly(g, [[-0.06, 0.5], [0.06, 0.5], [0.06, 0.05], [-0.06, 0.05]]); fl(g, '#2e2a2a', 0.02);
    for (let k = 0; k < 4; k++) { g.beginPath(); g.moveTo(-0.06, 0.12 + k * 0.1); g.lineTo(0.06, 0.06 + k * 0.1); line(g, 0.015, '#77706a'); }
    poly(g, [[-0.13, 0.04], [0.13, 0.04], [0, -0.85]]); fl(g, '#6f7782', 0.02); poly(g, [[0, 0.04], [0.13, 0.04], [0, -0.85]]); g.fillStyle = '#a9b2bc'; g.fill();
  }
  else if (kind === 'bowl') { g.beginPath(); g.moveTo(-0.55, -0.1); g.quadraticCurveTo(-0.5, 0.45, 0, 0.45); g.quadraticCurveTo(0.5, 0.45, 0.55, -0.1); g.closePath(); fl(g, '#c8332a', 0.025);
    g.beginPath(); g.ellipse(0, -0.1, 0.55, 0.13, 0, 0, TAU); fl(g, '#f0d79a', 0.02); g.beginPath(); g.ellipse(0.18, -0.12, 0.12, 0.05, 0, 0, TAU); g.fillStyle = '#f7f2e2'; g.fill(); g.beginPath(); g.ellipse(-0.15, -0.11, 0.1, 0.04, 0, 0, TAU); g.fillStyle = '#5e8a3a'; g.fill();
    g.beginPath(); g.moveTo(0.3, -0.5); g.lineTo(0.05, 0.0); g.moveTo(0.4, -0.48); g.lineTo(0.12, 0.0); line(g, 0.03, '#b98a52'); }
  else if (kind === 'teacup') { g.beginPath(); g.moveTo(-0.22, -0.18); g.lineTo(-0.17, 0.18); g.lineTo(0.17, 0.18); g.lineTo(0.22, -0.18); g.closePath(); fl(g, '#e9e2cf', 0.02); g.beginPath(); g.ellipse(0, -0.18, 0.22, 0.05, 0, 0, TAU); fl(g, '#6d8a3a', 0.015); }
  else if (kind === 'fish') { g.beginPath(); g.ellipse(0, 0, 0.42, 0.14, 0, 0, TAU); fl(g, '#9fb4c4', 0.02); poly(g, [[0.38, 0], [0.6, -0.14], [0.6, 0.14]]); fl(g, '#8aa0b2', 0.02); g.beginPath(); g.arc(-0.28, -0.03, 0.025, 0, TAU); g.fillStyle = INK; g.fill(); }
  else if (kind === 'ladle') { g.beginPath(); g.moveTo(0, 0.2); g.lineTo(0, -0.8); line(g, 0.06, '#8a6a42'); g.beginPath(); g.ellipse(0, 0.3, 0.18, 0.12, 0, 0, TAU); fl(g, '#9aa0a8', 0.02); }
  else if (kind === 'paper') { g.rotate(-0.1); poly(g, [[-0.7, -0.5], [0.7, -0.5], [0.7, 0.5], [-0.7, 0.5]]); fl(g, '#ece6d4', 0.025); g.beginPath(); for (let k = 0; k < 5; k++) { g.moveTo(-0.6, -0.3 + k * 0.17); g.lineTo(k % 2 ? 0.1 : 0.6, -0.3 + k * 0.17); } line(g, 0.04, '#8a8478'); }
  else if (kind === 'dango') { g.beginPath(); g.moveTo(0, 0.3); g.lineTo(0, -1.0); line(g, 0.04, '#c8a060'); for (const [y, c] of [[-0.25, '#9ac86a'], [-0.5, '#f6f0e0'], [-0.75, '#f4a0b8']]) { g.beginPath(); g.arc(0, y, 0.14, 0, TAU); fl(g, c, 0.02); } }
  else if (kind === 'fan') { g.beginPath(); g.moveTo(0, 0.2); g.arc(0, 0.2, 0.9, -2.4, -0.7); g.closePath(); fl(g, '#e8dcc0', 0.03); g.beginPath(); for (let k = 0; k < 7; k++) { const a = -2.4 + k * 0.283; g.moveTo(0, 0.2); g.lineTo(Math.cos(a) * 0.9, 0.2 + Math.sin(a) * 0.9); } line(g, 0.015, '#6a4a32'); }
  else if (kind === 'stick') { g.beginPath(); g.moveTo(0, 0.5); g.lineTo(0, -2.4); line(g, 0.16, INK); g.beginPath(); g.moveTo(0, 0.5); g.lineTo(0, -2.4); line(g, 0.1, '#b07a44'); for (const y of [0.25, 0.05]) { g.beginPath(); g.moveTo(-0.06, y); g.lineTo(0.06, y - 0.04); line(g, 0.03, '#5a3a20'); } }
  else if (kind === 'chopsticks') { for (const o of [-0.05, 0.05]) { g.beginPath(); g.moveTo(o, 0.25); g.lineTo(o * 2.4, -0.95); line(g, 0.05, INK); g.beginPath(); g.moveTo(o, 0.25); g.lineTo(o * 2.4, -0.95); line(g, 0.028, '#c8955a'); } }
  else if (kind === 'knife') { poly(g, [[-0.05, 0.35], [0.05, 0.35], [0.05, 0.0], [-0.05, 0.0]]); fl(g, '#3a2a22', 0.02); poly(g, [[-0.07, 0.0], [0.1, 0.0], [0.12, -0.75], [-0.07, -0.6]]); fl(g, '#c9d0d8', 0.02); }
  else if (kind === 'umbrella') { g.beginPath(); g.moveTo(0, 0.4); g.lineTo(0, -2.2); line(g, 0.05, '#4a3a2a'); g.beginPath(); g.moveTo(-1.5, -1.6); g.quadraticCurveTo(0, -3.0, 1.5, -1.6); g.closePath(); fl(g, '#b5332c', 0.03); }
  g.restore();
}

// ------------------------------------------------------------------ limbs
function limb(g, pts, w, c, lw) { // a whole limb as one inked polyline (no seams at the joint)
  g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (const p of pts.slice(1)) g.lineTo(p[0], p[1]);
  g.lineWidth = w * 2 + lw * 2; g.strokeStyle = INK; g.stroke(); g.lineWidth = w * 2; g.strokeStyle = c; g.stroke();
}
function seg(g, x0, y0, x1, y1, w0, w1, c, lw) { // a limb piece: an inked outline, then the fill (round ends, slightly tapered)
  const wm = (w0 + w1) / 2;
  g.lineCap = 'round'; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.lineWidth = wm * 2 + lw * 2; g.strokeStyle = INK; g.stroke();
  g.lineWidth = wm * 2; g.strokeStyle = c; g.stroke();
}
// angles: 0 points straight down; positive turns the limb towards +x (screen right); returns the joint and end
function chain(x, y, a1, l1, a2, l2) { const ex = x + Math.sin(a1) * l1, ey = y + Math.cos(a1) * l1; return [ex, ey, ex + Math.sin(a2) * l2, ey + Math.cos(a2) * l2]; }
function ik(l1, l2, dx, dy, bendSign) { // two-bone reach to (dx,dy) from the shoulder; returns screen angles
  const d = Math.min(Math.hypot(dx, dy), (l1 + l2) * 0.999), base = Math.atan2(dx, dy);
  const c = Math.acos(Math.max(-1, Math.min(1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d))));
  const a1 = base + bendSign * c; const ex = Math.sin(a1) * l1, ey = Math.cos(a1) * l1; return [a1, Math.atan2(dx - ex, dy - ey)];
}

function hand(g, x, y, r, L, palm, a = 0, mir = 1, lw = 0.03, open = false) {
  // local frame: +y runs from the wrist to the fingertips, +x towards the thumb (mir flips it)
  g.save(); g.translate(x, y); g.rotate(-a); g.scale(mir, 1);
  const w = r * 0.62, len = open ? r * 2.1 : r * 1.75;
  // thumb (behind the palm edge)
  g.beginPath(); g.ellipse(w * 0.95, r * 0.62, r * 0.2, r * 0.46, -0.45, 0, TAU); fl(g, L.skin, lw * 0.8);
  // palm + fingers as one rounded mitten
  g.beginPath(); g.moveTo(-w * 0.85, -r * 0.05); g.lineTo(-w, r * 0.9);
  if (open) { for (let k = 0; k < 4; k++) { const x0 = -w + k * w * 0.5; g.lineTo(x0, len - r * 0.25); g.quadraticCurveTo(x0 + w * 0.25, len + r * 0.08, x0 + w * 0.5, len - r * 0.25); } }
  else g.bezierCurveTo(-w * 1.02, len, w * 1.02, len, w, r * 0.9);
  g.lineTo(w * 0.85, -r * 0.05); g.closePath(); g.fillStyle = L.skin; g.fill(); line(g, lw);
  // finger gaps (closed) and a knuckle shade
  if (!open) for (const fx of [-0.33, 0.05, 0.42]) { g.beginPath(); g.moveTo(w * fx, len * 0.97 - r * 0.02); g.lineTo(w * fx, len * 0.97 - r * 0.42); line(g, lw * 0.6); }
  g.beginPath(); g.moveTo(-w * 0.95, r * 0.95); g.bezierCurveTo(-w, len * 0.98, -w * 0.3, len * 1.02, -w * 0.1, len * 0.98); g.lineTo(-w * 0.55, r * 0.9); g.closePath(); g.fillStyle = 'rgba(120,60,50,0.16)'; g.fill();
  if (palm) { g.beginPath(); g.moveTo(-w * 0.6, r * 0.35); g.lineTo(w * 0.55, r * 0.95); line(g, lw * 1.1, '#b0564a'); }
  g.restore();
}

// ------------------------------------------------------------------ the whole figure
export function drawChar(g, id, P = {}) {
  const L = LOOKS[id], B = BUILD[L.build], view = P.view || 'front', dir = P.dir || 1, T = L.top;
  g.save(); g.translate(P.x || 0, P.y || 0); const s = P.s || 40; g.scale(s, s); if (P.alpha !== undefined) g.globalAlpha = P.alpha;
  if (P.shadow !== false) { g.fillStyle = 'rgba(0,0,0,0.22)'; g.beginPath(); g.ellipse(0, 0, B.shW * 1.2, 0.28, 0, 0, TAU); g.fill(); }
  const lw = 0.045 / Math.max(0.6, s / 40) * 1.0 + 0.0; // line weight in units (roughly constant on screen)
  const LW = Math.max(0.03, Math.min(0.08, 2.2 / s));
  g.translate(0, -(P.bob || 0) + (P.kneel ? -B.hip - 2.6 * B.legW : P.sit ? (view === 'side' ? B.thigh * 0.85 : B.thigh - 0.5) : 0) + (P.crouch || 0));
  if (view === 'side') sideBody(g, L, B, P, dir, LW); else frontBody(g, L, B, P, LW);
  if (P.mark) { // an anime reaction mark over the head: '!', '?', '...', or 'vein'
    g.save(); g.translate(view === 'side' ? 0.75 * dir : 0.85, B.eye - 1.55); g.rotate(0.12); g.font = 'bold 1px sans-serif'; g.textAlign = 'center'; g.lineJoin = 'round';
    const txt = P.mark === '...' ? '...' : P.mark; g.lineWidth = 0.12; g.strokeStyle = INK; g.fillStyle = P.mark === '!' ? '#ffe14a' : '#ffffff';
    g.strokeText(txt, 0, 0); g.fillText(txt, 0, 0); g.restore();
  }
  g.restore();
}

function armAngles(B, spec, side, view, dir, P = {}) {
  if (!spec) spec = P.kneel ? { reach: view === 'side' ? [dir * 1.25, B.hip - B.sh + 0.15] : [-side * 0.42, B.hip - B.sh + 0.05] } : {};
  if (spec.reach) {
    if (view === 'side') return ik(B.upper, B.fore, spec.reach[0], spec.reach[1], -dir);
    // front view: of the two elbow solutions take the one whose elbow sits further out from the body (flip: the other)
    const A = ik(B.upper, B.fore, spec.reach[0], spec.reach[1], 1), Bb = ik(B.upper, B.fore, spec.reach[0], spec.reach[1], -1);
    const outA = Math.sin(A[0]) * side, outB = Math.sin(Bb[0]) * side;
    return (outA >= outB) !== !!spec.flip ? A : Bb;
  }
  const a = spec.a ?? 0.07, b = spec.b ?? 0.12;
  if (view === 'side') return [dir * a, dir * (a + b)];
  return [side * a, side * (a - b)];
}
function legAngles(B, spec, side, view, dir, P) {
  if (!spec) spec = {};
  if (P.kneel && view === 'side') return [dir * 1.42, -dir * 1.62];
  if (P.sit && view === 'side') return [dir * (spec.a ?? 1.45), dir * ((spec.a ?? 1.45) - (spec.b ?? 1.5))];
  const a = spec.a ?? 0.05, b = spec.b ?? 0;
  if (view === 'side') return [dir * a, dir * (a - b)];
  return [side * a, side * (a + b * 0.15)];
}

function drawArm(g, L, B, x, y, ang, LW, holdKind, palmScar, sleeve, mir = 1, openHand = false, capC = null) {
  const [ex, ey, hx, hy] = chain(x, y, ang[0], B.upper, ang[1], B.fore);
  // ink, then fill; then a fill-only patch over the root, so the arm has no outline where it meets the shoulder and
  // grows out of the body (its two side lines run into the torso like a sleeve seam)
  g.lineCap = 'round'; g.lineJoin = 'round';
  g.beginPath(); g.moveTo(x, y); g.lineTo(ex, ey); g.lineTo(hx, hy); g.lineWidth = B.armW * 2 + LW * 2; g.strokeStyle = INK; g.stroke();
  g.beginPath(); g.moveTo(x, y); g.lineTo(ex, ey); g.lineTo(hx, hy); g.lineWidth = B.armW * 2; g.strokeStyle = sleeve; g.stroke();
  g.beginPath(); g.arc(x, y, B.armW + LW * 1.1, 0, TAU); g.fillStyle = capC || sleeve; g.fill();
  // elbow crease and the cuff
  const ux = Math.sin(ang[1]), uy = Math.cos(ang[1]), nx = uy, ny = -ux, cw = B.armW * 1.05;
  g.beginPath(); g.moveTo(hx - ux * B.armW * 0.5 + nx * cw, hy - uy * B.armW * 0.5 + ny * cw); g.lineTo(hx - ux * B.armW * 0.5 - nx * cw, hy - uy * B.armW * 0.5 - ny * cw); line(g, LW * 0.8);
  const wx = hx - ux * B.armW * 0.2, wy = hy - uy * B.armW * 0.2;
  hand(g, wx, wy, B.hand, L, palmScar, ang[1], mir, LW, openHand);
  if (holdKind) { g.save(); g.translate(wx + ux * B.hand * 1.1, wy + uy * B.hand * 1.1); g.rotate(holdKind.rot ?? -ang[1] * 0.3); prop(g, holdKind.kind || holdKind, holdKind.s || (L.build === 'kid' ? 0.75 : 1)); g.restore(); }
  return [hx, hy];
}
function drawLeg(g, L, B, x, y, ang, LW, dir, side) {
  const [kx, ky, ax, ay] = chain(x, y, ang[0], B.thigh, ang[1], B.shin);
  const shortLeg = L.shorts;
  if (shortLeg) { limb(g, [[x, y], [kx, ky], [ax, ay]], B.legW * 0.68, L.skin, LW); const mx = x + (kx - x) * 0.6, my = y + (ky - y) * 0.6; limb(g, [[x, y], [mx, my]], B.legW * 1.05, L.pants[0], LW); }
  else limb(g, [[x, y], [kx, ky], [ax, ay]], B.legW, L.pants[0], LW);
  // the shoe
  g.beginPath(); const fdx = dir === 0 ? side * 0.08 : dir * B.foot * 0.55;
  g.ellipse(ax + fdx, ay + 0.06, dir === 0 ? B.legW * 1.1 : B.foot * 0.75, B.legW * 0.62, 0, 0, TAU); fl(g, L.shoes, LW);
}

function torsoShape(g, B, view, lean) {
  if (view === 'side') smooth(g, [[-0.42, B.neck + 0.32], [0.3, B.neck + 0.3], [0.6, B.sh + 0.8], [0.5, B.waist], [0.45, B.hip + 0.2], [-0.45, B.hip + 0.2], [-0.5, B.waist], [-0.62, B.sh + 0.7]]);
  else { g.beginPath(); g.moveTo(-0.35, B.neck + 0.35); g.quadraticCurveTo(-B.shW * 0.8, B.sh - 0.05, -B.shW - 0.05, B.sh + 0.35);
    g.lineTo(-B.waistW, B.waist); g.lineTo(-B.hipW, B.hip + 0.25); g.lineTo(B.hipW, B.hip + 0.25); g.lineTo(B.waistW, B.waist); g.lineTo(B.shW + 0.05, B.sh + 0.35);
    g.quadraticCurveTo(B.shW * 0.8, B.sh - 0.05, 0.35, B.neck + 0.35); g.closePath(); }
}

function frontBody(g, L, B, P, LW) {
  const T = L.top, lean = P.lean || 0;
  // legs (pivot at the hip, the torso leans above them)
  if (P.kneel) { /* the lap is drawn after the torso */ }
  else if (P.sit) { const B2 = { ...B, thigh: 0.5 }; for (const side of [-1, 1]) { const kx = side * B.hipW * 0.55; drawLeg(g, L, B2, kx, B.hip, [side * 0.06, side * 0.03], LW, 0, side); } }
  else for (const side of [-1, 1]) { const sp = side < 0 ? P.legL : P.legR; drawLeg(g, L, B, side * B.hipW * 0.5, B.hip, legAngles(B, sp, side, 'front', 1, P), LW, 0, side); }
  if (P.sit) { /* knees forward: drawn as short thighs above */ }
  g.save(); g.translate(0, B.hip); g.rotate(lean); g.translate(0, -B.hip);
  // coat tails (long coat) behind the legs line
  if (T.kind === 'coat') { poly(g, [[-B.waistW - 0.05, B.waist], [B.waistW + 0.05, B.waist], [B.hipW + 0.35, B.hip + 1.9], [-B.hipW - 0.35, B.hip + 1.9]]); fl(g, T.c, LW); poly(g, [[0.05, B.waist], [B.waistW + 0.05, B.waist], [B.hipW + 0.35, B.hip + 1.9], [0.15, B.hip + 1.9]]); g.fillStyle = T.sh; g.fill(); g.beginPath(); g.moveTo(0, B.waist); g.lineTo(0.15, B.hip + 1.9); line(g, LW); }
  // neck
  seg(g, 0, B.eye + 0.4, 0, B.neck + 0.45, 0.17 * B.head, 0.18 * B.head, L.skin, LW);
  torsoShape(g, B, 'front'); fl(g, T.c, LW);
  g.save(); torsoShape(g, B, 'front'); g.clip(); poly(g, [[B.shW * 0.42, B.sh - 0.6], [B.shW + 1, B.sh - 0.6], [B.shW + 1, B.hip + 1], [B.hipW * 0.55, B.hip + 1]]); g.fillStyle = T.sh; g.fill();
  if (T.kind === 'jacket' || T.kind === 'coat') { poly(g, [[-0.32, B.neck + 0.4], [0.32, B.neck + 0.4], [0.36, B.hip + 0.4], [-0.36, B.hip + 0.4]]); fl(g, T.inner, LW * 0.8); poly(g, [[0.1, B.neck + 0.5], [0.36, B.neck + 0.4], [0.36, B.hip + 0.4], [0.2, B.hip + 0.4]]); g.fillStyle = T.innerSh; g.fill(); }
  if (T.kind === 'suit' || T.kind === 'coat') {
    poly(g, [[-0.34, B.neck + 0.4], [0.34, B.neck + 0.4], [0, B.waist + 0.2]]); fl(g, T.inner, LW * 0.8);
    if (T.tie) { poly(g, [[-0.08, B.neck + 0.5], [0.08, B.neck + 0.5], [0.12, B.waist - 0.2], [0, B.waist + 0.1], [-0.12, B.waist - 0.2]]); fl(g, T.tie[0], LW * 0.7); }
    for (const sd of [-1, 1]) { poly(g, [[sd * 0.34, B.neck + 0.38], [sd * 0.7, B.sh + 0.45], [sd * 0.5, B.sh + 0.9], [sd * 0.62, B.sh + 1.05], [sd * 0.06, B.waist + 0.25]]); fl(g, sd > 0 ? T.sh : T.c, LW * 0.8); }
    g.beginPath(); g.arc(0.12, B.waist + 0.6, 0.06, 0, TAU); g.arc(0.12, B.waist + 1.0, 0.06, 0, TAU); g.fillStyle = INK; g.fill();
  }
  if (T.kind === 'tee') { g.beginPath(); g.moveTo(-0.3, B.neck + 0.38); g.quadraticCurveTo(0, B.neck + 0.75, 0.3, B.neck + 0.38); line(g, LW); }
  if (T.collar) for (const sd of [-1, 1]) { poly(g, [[sd * 0.2, B.neck + 0.05], [sd * 0.55, B.neck + 0.35], [sd * 0.45, B.sh + 0.85], [sd * 0.28, B.neck + 0.45]]); fl(g, sd > 0 ? T.sh : T.c, LW * 0.8); }
  g.restore(); torsoShape(g, B, 'front'); line(g, LW);
  if (T.kind !== 'tee') { g.beginPath(); g.moveTo(-B.hipW, B.hip + 0.25); g.lineTo(B.hipW, B.hip + 0.25); line(g, LW); }
  if (P.sit && !P.kneel) for (const side of [-1, 1]) { g.beginPath(); g.ellipse(side * B.hipW * 0.55, B.hip + 0.42, B.legW * 1.2, B.legW * 0.85, 0, 0, TAU); fl(g, side > 0 ? L.pants[1] : L.pants[0], LW); }
  if (P.kneel) for (const side of [-1, 1]) { g.beginPath(); g.ellipse(side * B.hipW * 0.52, B.hip + 0.36, B.legW * 1.45, B.legW * 1.45, 0, 0, TAU); fl(g, side > 0 ? L.pants[1] : L.pants[0], LW); }
  if (L.scarf) { smooth(g, [[-0.62, B.neck + 0.25], [-0.25, B.neck + 0.05], [0.25, B.neck + 0.05], [0.62, B.neck + 0.25], [0.5, B.neck + 0.62], [0, B.neck + 0.55], [-0.5, B.neck + 0.62]]); fl(g, L.scarf[0], LW);
    const fl2 = P.scarfWave || 0; poly(g, [[0.15, B.neck + 0.5], [0.45, B.neck + 0.52], [0.52 + fl2 * 0.3, B.neck + 1.6], [0.36 + fl2 * 0.3, B.neck + 1.52], [0.24 + fl2 * 0.25, B.neck + 1.66]]); fl(g, L.scarf[1], LW); }
  // arms in front of the body
  const hands = {};
  for (const side of [-1, 1]) {
    const key = side < 0 ? 'L' : 'R', sp = side < 0 ? P.armL : P.armR, ang = armAngles(B, sp, side, 'front', 1, P);
    const hold = P.hold && P.hold[key];
    const rx = side * B.shW * 0.8, sl = T.kind === 'tee' ? L.skin : (side > 0 ? T.sh : T.c);
    hands[key] = drawArm(g, L, B, rx, B.sh + 0.48, ang, LW, hold, P.showPalm === key && L.scarPalm, sl, -side, P.openHand === key || P.openHand === true, T.kind === 'tee' ? T.c : null);
    if (T.kind === 'tee') { const [ex, ey] = chain(rx, B.sh + 0.48, ang[0], B.upper * 0.42, 0, 0); limb(g, [[rx, B.sh + 0.48], [ex, ey]], B.armW * 1.4, T.c, LW); }
  }
  g.save(); g.translate(0, B.eye); g.rotate(P.tilt || 0); g.scale(B.head, B.head); headFront(g, L, P); g.restore();
  g.restore();
  return hands;
}

function sideBody(g, L, B, P, dir, LW) {
  const T = L.top, lean = P.lean || 0, dark = 'rgba(0,0,0,0.28)';
  const legs = [[P.legL, -1], [P.legR, 1]], arms = [[P.armL, 'L'], [P.armR, 'R']];
  // the far leg and arm first (darker)
  const farLeg = legs[0], nearLeg = legs[1];
  g.save(); drawLeg(g, L, B, -0.05 * dir, B.hip, legAngles(B, farLeg[0], -1, 'side', dir, P), LW, dir, -1); g.restore();
  g.save(); g.translate(0, B.hip); g.rotate(lean * dir); g.translate(0, -B.hip);
  g.save(); g.scale(dir, 1); g.restore();
  const farA = armAngles(B, arms[0][0], -1, 'side', dir, P);
  drawArm(g, L, B, 0.05 * dir, B.sh + 0.3, farA, LW, P.hold && P.hold.L, P.showPalm === 'L' && L.scarPalm, T.kind === 'tee' ? L.skin : T.sh, dir, P.openHand === 'L' || P.openHand === true, T.kind === 'tee' ? T.sh : null);
  g.restore();
  drawLeg(g, L, B, 0.05 * dir, B.hip, legAngles(B, nearLeg[0], 1, 'side', dir, P), LW, dir, 1);
  g.save(); g.translate(0, B.hip); g.rotate(lean * dir); g.translate(0, -B.hip);
  if (T.kind === 'coat') { g.save(); g.scale(dir, 1); poly(g, [[-0.55, B.waist], [0.5, B.waist], [0.7, B.hip + 1.9], [-0.85, B.hip + 1.9]]); fl(g, T.sh, LW); g.restore(); }
  seg(g, 0.05 * dir, B.eye + 0.4, 0.0, B.neck + 0.5, 0.17 * B.head, 0.18 * B.head, L.skin, LW);
  g.save(); g.scale(dir, 1); torsoShape(g, B, 'side'); fl(g, T.c, LW);
  g.save(); torsoShape(g, B, 'side'); g.clip(); poly(g, [[-0.7, B.sh], [-0.15, B.sh], [-0.2, B.hip + 1], [-0.7, B.hip + 1]]); g.fillStyle = T.sh; g.fill();
  if (T.kind !== 'tee') { poly(g, [[0.32, B.neck + 0.45], [0.7, B.neck + 0.45], [0.7, B.hip + 0.4], [0.42, B.hip + 0.4]]); fl(g, T.inner, LW * 0.8); }
  if (T.tie) { poly(g, [[0.5, B.neck + 0.55], [0.62, B.neck + 0.55], [0.66, B.waist - 0.3], [0.56, B.waist]]); fl(g, T.tie[0], LW * 0.7); }
  g.restore(); torsoShape(g, B, 'side'); line(g, LW);
  if (L.scarf) { smooth(g, [[-0.45, B.neck + 0.2], [0.3, B.neck + 0.12], [0.45, B.neck + 0.5], [-0.4, B.neck + 0.6]]); fl(g, L.scarf[0], LW);
    const w = P.scarfWave || 0; poly(g, [[-0.4, B.neck + 0.35], [-0.25, B.neck + 0.5], [-1.2 - w * 0.4, B.neck + 0.9 + w * 0.2], [-1.25 - w * 0.4, B.neck + 0.65]]); fl(g, L.scarf[1], LW); }
  g.restore();
  const nearA = armAngles(B, arms[1][0], 1, 'side', dir, P);
  drawArm(g, L, B, 0.0, B.sh + 0.3, nearA, LW, P.hold && P.hold.R, P.showPalm === 'R' && L.scarPalm, T.kind === 'tee' ? L.skin : T.c, dir, P.openHand === 'R' || P.openHand === true, T.kind === 'tee' ? T.c : null);
  if (T.kind === 'tee') { const [ex, ey] = chain(0, B.sh + 0.3, nearA[0], B.upper * 0.42, 0, 0); limb(g, [[0, B.sh + 0.3], [ex, ey]], B.armW * 1.4, T.c, LW); }
  g.save(); g.translate(0.05 * dir, B.eye); g.rotate((P.tilt || 0) * dir); g.scale(B.head * dir, B.head); headSide(g, L, P); g.restore();
  g.restore();
}

// ------------------------------------------------------------------ motion helpers
// a walk cycle (side view): phase in steps; run = 0 walk .. 1 run
export function walk(ph, run = 0) {
  const s = Math.sin(ph * Math.PI), c = Math.cos(ph * Math.PI), A = 0.42 + run * 0.35;
  return {
    legL: { a: -A * s, b: Math.max(0, c) * (0.5 + run * 0.9) + 0.1 }, legR: { a: A * s, b: Math.max(0, -c) * (0.5 + run * 0.9) + 0.1 },
    armL: { a: A * s * 0.9, b: 0.3 + run * 1.2 }, armR: { a: -A * s * 0.9, b: 0.3 + run * 1.2 },
    bob: Math.abs(s) * (0.12 + run * 0.25), lean: 0.04 + run * 0.18,
  };
}
// a cat (orange tabby): pose 'sit' | 'walk' | 'run', ph = gait phase
export function drawCat(g, P) {
  g.save(); g.translate(P.x, P.y); g.scale(P.s * (P.dir || 1), P.s); const c = '#e8964a', sh = '#b86a2a', LW = 0.05;
  g.fillStyle = 'rgba(0,0,0,0.2)'; g.beginPath(); g.ellipse(0, 0, 1.1, 0.15, 0, 0, TAU); g.fill();
  const ph = P.ph || 0, run = P.pose === 'run', sit = P.pose === 'sit';
  const tail = Math.sin(ph * 2) * 0.3;
  g.beginPath(); g.moveTo(-0.9, sit ? -0.3 : -1.1); g.quadraticCurveTo(-1.6, sit ? -0.2 : -1.6 + tail, -1.5 + tail * 0.5, sit ? -1.0 : -2.0); line(g, 0.22, INK); line(g, 0.15, c);
  if (sit) { smooth(g, [[-0.9, -0.05], [0.5, -0.05], [0.5, -1.3], [0.0, -1.7], [-0.8, -1.2]]); fl(g, c, LW); }
  else {
    for (const [lx, o] of [[-0.6, 0], [0.55, 1]]) { const a = Math.sin(ph * Math.PI + o * Math.PI) * (run ? 0.7 : 0.4); seg(g, lx, -0.8, lx + Math.sin(a) * 0.8, -0.8 + Math.cos(a) * 0.8, 0.14, 0.11, sh, LW); }
    g.beginPath(); g.ellipse(0, -1.05 - (run ? Math.abs(Math.sin(ph * Math.PI)) * 0.2 : 0), 0.95, 0.42, 0, 0, TAU); fl(g, c, LW);
    for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(-0.3 + k * 0.25, -1.45); g.lineTo(-0.35 + k * 0.25, -1.15); line(g, 0.06, sh); }
    for (const [lx, o] of [[-0.45, 1], [0.7, 0]]) { const a = Math.sin(ph * Math.PI + o * Math.PI) * (run ? 0.7 : 0.4); seg(g, lx, -0.85, lx + Math.sin(a) * 0.8, -0.85 + Math.cos(a) * 0.8, 0.15, 0.12, c, LW); }
  }
  const hx = sit ? 0.15 : 1.0, hy = sit ? -1.9 : -1.45;
  g.beginPath(); g.ellipse(hx, hy, 0.5, 0.42, 0, 0, TAU); fl(g, c, LW);
  for (const s of [-1, 1]) { poly(g, [[hx + s * 0.38, hy - 0.2], [hx + s * 0.45, hy - 0.68], [hx + s * 0.1, hy - 0.36]]); fl(g, c, LW); }
  for (const s of [-1, 1]) { g.beginPath(); g.ellipse(hx + s * 0.18 + 0.05, hy - 0.04, 0.07, P.blink ? 0.01 : 0.12, 0, 0, TAU); g.fillStyle = INK; g.fill(); }
  g.beginPath(); g.moveTo(hx + 0.02, hy + 0.12); g.lineTo(hx + 0.1, hy + 0.17); g.lineTo(hx + 0.18, hy + 0.12); line(g, 0.03);
  if (P.fish) { g.save(); g.translate(hx + 0.35, hy + 0.25); g.rotate(0.2); prop(g, 'fish', 0.9); g.restore(); }
  g.restore();
}

// ------------------------------------------------------------------ pose blending (for tweens and talk gestures)
// any arm spec ({a, b} or {reach}) as a hand position from the shoulder, so two poses can be blended smoothly
export function armReach(id, spec, key, view = 'front', dir = 1, P = {}) {
  const B = BUILD[LOOKS[id].build], side = key === 'L' ? -1 : 1;
  if (spec && spec.reach) return spec.reach.slice();
  const [a1, a2] = armAngles(B, spec, side, view, dir, P); const [, , hx, hy] = chain(0, 0, a1, B.upper, a2, B.fore); return [hx, hy];
}
export const armLen = (id) => { const B = BUILD[LOOKS[id].build]; return B.upper + B.fore; };
