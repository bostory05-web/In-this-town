// Anime-style characters for "The Second Envelope": cel-shaded busts drawn on a 2D canvas (clean ink line, two-tone
// shading with the light from the upper left, big glossy eyes, spiky hair with a highlight band).
// Units: the face is 1 wide, x right, y down, origin between the eyes.
//
//   drawBust(g, 'kaito', { x, y, s, mouth: 0..1, blink: 0..1, brows: 'calm'|'angry'|'sad'|'happy', look: -1..1 })
const INK = '#21161a';

export const LOOKS = {
  kaito: { // the hero: messy black hair, grey-blue eyes, black high-collar jacket over a white tee, scar on the left palm
    skin: '#f4d9c6', skinSh: '#dcb09a', hair: '#1f2230', hairSh: '#12131c', hairHi: '#4a5470', iris: '#4f6f96', irisDk: '#1d2a44',
    eyeH: 0.12, eyeW: 0.27, brow: 'calm', jaw: 0.5, style: 'messy', coat: '#22232b', coatSh: '#15161c', shirt: '#eef0f2', collar: true,
  },
  daichi: { // the best friend: spiky brown hair, warm amber eyes, green jacket, orange scarf, always grinning
    skin: '#f6dcc6', skinSh: '#e2b49b', hair: '#8a4f26', hairSh: '#5e3216', hairHi: '#c98a4e', iris: '#d08a2a', irisDk: '#6b3a10',
    eyeH: 0.19, eyeW: 0.27, brow: 'happy', jaw: 0.47, style: 'spiky', coat: '#3f6b46', coatSh: '#2b4b31', shirt: '#f3ead8', scarf: '#ee7a22', scarfSh: '#c45a14', blush: true,
  },
  boss: { // Mr. Saeki: grey slicked-back hair, narrow eyes, grey moustache and goatee, white suit, black shirt, red tie
    skin: '#ecd0bb', skinSh: '#cfa68f', hair: '#b9bcc2', hairSh: '#8c9098', hairHi: '#e6e8ec', iris: '#3a2a22', irisDk: '#120c0a',
    eyeH: 0.085, eyeW: 0.25, brow: 'cold', jaw: 0.56, style: 'slick', coat: '#ecebe6', coatSh: '#c7c5bd', shirt: '#1c1a1e', tie: '#b3242a', tieSh: '#7f1419',
    wrinkles: true, goatee: '#a9acb2',
  },
};

const P = (g, pts, close = true) => { g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]); if (close) g.closePath(); };
// a smooth closed curve through points (Catmull-Rom); sharp: indices to keep as corners
function smooth(g, pts, sharp = new Set()) {
  const n = pts.length; g.beginPath(); g.moveTo(pts[0][0], pts[0][1]);
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
    const k1 = sharp.has(i) ? 0 : 1 / 6, k2 = sharp.has((i + 1) % n) ? 0 : 1 / 6;
    g.bezierCurveTo(p1[0] + (p2[0] - p0[0]) * k1, p1[1] + (p2[1] - p0[1]) * k1, p2[0] - (p3[0] - p1[0]) * k2, p2[1] - (p3[1] - p1[1]) * k2, p2[0], p2[1]);
  }
  g.closePath();
}
const fillLine = (g, fill, lw = 0.014) => { g.fillStyle = fill; g.fill(); g.lineWidth = lw; g.strokeStyle = INK; g.stroke(); };

function facePath(g, L) {
  const j = L.jaw;
  g.beginPath(); g.moveTo(-0.5, -0.45); g.lineTo(-0.5, 0.12);
  g.bezierCurveTo(-0.48, 0.32, -0.4, 0.42, -0.24, j + 0.1); g.quadraticCurveTo(-0.08, j + 0.22, 0, j + 0.24);
  g.quadraticCurveTo(0.08, j + 0.22, 0.24, j + 0.1); g.bezierCurveTo(0.4, 0.42, 0.48, 0.32, 0.5, 0.12); g.lineTo(0.5, -0.45);
  g.bezierCurveTo(0.45, -0.85, -0.45, -0.85, -0.5, -0.45); g.closePath();
}

// hair: a mass behind the head and a fringe in front, each a ring of spikes
const HAIR = {
  messy: {
    back: [[-0.62, 0.2], [-0.7, -0.05], [-0.64, -0.4], [-0.8, -0.55], [-0.58, -0.72], [-0.62, -0.98], [-0.3, -0.92], [-0.18, -1.12], [0.06, -0.98],
      [0.3, -1.1], [0.38, -0.9], [0.66, -0.94], [0.62, -0.68], [0.82, -0.52], [0.64, -0.38], [0.72, -0.05], [0.6, 0.2], [0.5, -0.1], [-0.5, -0.1]],
    front: [[-0.56, -0.5], [-0.58, 0.02], [-0.44, -0.22], [-0.4, 0.06], [-0.3, -0.2], [-0.16, 0.0], [-0.1, -0.24], [0.04, -0.06], [0.08, -0.3],
      [0.22, 0.02], [0.24, -0.26], [0.38, -0.04], [0.4, -0.28], [0.58, 0.04], [0.56, -0.5], [0.3, -0.8], [-0.2, -0.82]],
    tips: [1, 3, 5, 7, 9, 11, 13], edge: [0, 14], shineY: -0.5,
  },
  spiky: {
    back: [[-0.6, 0.1], [-0.82, -0.2], [-0.62, -0.42], [-0.96, -0.66], [-0.58, -0.74], [-0.72, -1.1], [-0.3, -0.92], [-0.12, -1.28], [0.08, -0.96],
      [0.4, -1.24], [0.42, -0.9], [0.84, -1.04], [0.64, -0.66], [1.0, -0.6], [0.66, -0.38], [0.86, -0.14], [0.6, 0.1], [0.5, -0.1], [-0.5, -0.1]],
    front: [[-0.56, -0.48], [-0.62, -0.06], [-0.44, -0.24], [-0.34, -0.04], [-0.24, -0.28], [-0.06, -0.1], [0.0, -0.34], [0.18, -0.12],
      [0.26, -0.34], [0.44, -0.06], [0.46, -0.3], [0.62, -0.08], [0.56, -0.48], [0.3, -0.82], [-0.2, -0.84]],
    tips: [1, 3, 5, 7, 9, 11], edge: [0, 12], shineY: -0.52,
  },
  slick: {
    back: [[-0.56, 0.02], [-0.6, -0.4], [-0.5, -0.74], [-0.2, -0.92], [0.2, -0.93], [0.5, -0.76], [0.6, -0.42], [0.56, 0.02], [0.5, -0.2], [-0.5, -0.2]],
    front: [[-0.52, -0.3], [-0.54, -0.5], [-0.38, -0.66], [-0.1, -0.74], [0.2, -0.74], [0.42, -0.64], [0.54, -0.5], [0.52, -0.3], [0.4, -0.52], [0.0, -0.58], [-0.38, -0.52]],
    tips: [0, 7], edge: [7, 11], shineY: -0.6, comb: true,
  },
};

function hairShape(g, pts, tips) {
  const sharp = new Set(tips); smooth(g, pts, sharp);
}
// stroke only part of a closed smooth ring (segments from..to-1), so the fringe has no outline where it meets the back
function ringPart(g, pts, tips, from, to) {
  const n = pts.length, sharp = new Set(tips); g.beginPath(); g.moveTo(pts[from % n][0], pts[from % n][1]);
  for (let j = from; j < to; j++) {
    const i = j % n, p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
    const k1 = sharp.has(i) ? 0 : 1 / 6, k2 = sharp.has((i + 1) % n) ? 0 : 1 / 6;
    g.bezierCurveTo(p1[0] + (p2[0] - p0[0]) * k1, p1[1] + (p2[1] - p0[1]) * k1, p2[0] - (p3[0] - p1[0]) * k2, p2[1] - (p3[1] - p1[1]) * k2, p2[0], p2[1]);
  }
}
// the anime shine: a row of thin tapered streaks across the crown, pointing at the crown's centre
function shine(g, L, cy, rx, ry) {
  g.fillStyle = L.hairHi;
  for (let k = 0; k < 9; k++) {
    const a = Math.PI * (1.12 + 0.76 * k / 8), x = Math.cos(a) * rx - 0.04, y = cy + Math.sin(a) * ry * -1 * -1;
    const len = 0.07 + 0.05 * ((k * 7) % 3) / 2, w = 0.022, dx = x * 0.25, dy = -0.12;
    const d = Math.hypot(dx, dy), ux = dx / d, uy = dy / d;
    g.beginPath(); g.moveTo(x + ux * len, y + uy * len); g.lineTo(x - uy * w, y + ux * w); g.lineTo(x - ux * len * 0.8, y - uy * len * 0.8); g.lineTo(x + uy * w, y - ux * w); g.closePath(); g.fill();
  }
}

function eye(g, L, side, o) {
  const cx = side * 0.215, cy = 0.02, w = L.eyeW, h = L.eyeH * (1 - (o.blink || 0) * 0.95);
  const lk = (o.look || 0) * 0.035;
  const inner = [cx - side * w * 0.42, cy + 0.02], outer = [cx + side * w * 0.55, cy - 0.025];
  // the eye white (almond), then the iris clipped to it
  g.save();
  g.beginPath(); g.moveTo(...inner);
  g.bezierCurveTo(inner[0] + side * w * 0.2, cy - h * 0.95, outer[0] - side * w * 0.25, cy - h * 1.05, ...outer);
  g.bezierCurveTo(outer[0] - side * w * 0.2, cy + h * 0.55, inner[0] + side * w * 0.25, cy + h * 0.75, ...inner);
  g.closePath(); g.fillStyle = '#fbfaf7'; g.fill();
  if (h > 0.01) {
    g.clip();
    const ix = cx + side * 0.01 + lk, iy = cy - h * 0.05, ir = Math.max(0.062, L.eyeH * 0.48), iry = Math.max(h * 0.62, ir * 1.1);
    const gr = g.createLinearGradient(0, iy - iry, 0, iy + iry); gr.addColorStop(0, L.irisDk); gr.addColorStop(0.55, L.iris); gr.addColorStop(1, '#fff3d6');
    g.beginPath(); g.ellipse(ix, iy, ir, iry, 0, 0, Math.PI * 2); g.fillStyle = gr; g.fill(); g.lineWidth = 0.008; g.strokeStyle = L.irisDk; g.stroke();
    g.beginPath(); g.ellipse(ix, iy - iry * 0.05, ir * 0.42, iry * 0.48, 0, 0, Math.PI * 2); g.fillStyle = '#0d0a0c'; g.fill();
    // the lid's shadow on the eye, and two catch-lights
    g.fillStyle = 'rgba(40,40,70,0.28)'; g.fillRect(cx - w, cy - h * 1.2, w * 2, h * 0.5);
    g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(ix - ir * 0.38, iy - iry * 0.42, ir * 0.3, iry * 0.22, -0.4, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.arc(ix + ir * 0.35, iy + iry * 0.4, ir * 0.12, 0, Math.PI * 2); g.fill();
  }
  g.restore();
  // the upper lash line: thick, with a flick at the outer corner
  g.beginPath(); g.moveTo(inner[0], inner[1] - 0.005);
  g.bezierCurveTo(inner[0] + side * w * 0.2, cy - h * 1.0, outer[0] - side * w * 0.25, cy - h * 1.1, outer[0] + side * 0.02, outer[1] - 0.01);
  g.lineTo(outer[0] + side * 0.035, outer[1] + 0.012); g.lineWidth = 0.026; g.lineCap = 'round'; g.strokeStyle = INK; g.stroke();
  // the lower lid: a short thin stroke at the outer side
  g.beginPath(); g.moveTo(cx - side * w * 0.05, cy + h * 0.66); g.quadraticCurveTo(cx + side * w * 0.3, cy + h * 0.55, outer[0] - side * 0.01, outer[1] + 0.02);
  g.lineWidth = 0.009; g.stroke();
}

function brows(g, L, o) {
  const kind = o.brows || L.brow;
  const Y = { calm: [-0.13, -0.15, -0.14], angry: [-0.08, -0.15, -0.17], sad: [-0.17, -0.13, -0.1], happy: [-0.17, -0.21, -0.16], cold: [-0.06, -0.12, -0.14] }[kind];
  for (const s of [-1, 1]) {
    g.beginPath(); g.moveTo(s * 0.09, Y[0]); g.quadraticCurveTo(s * 0.22, Y[1] - 0.02, s * 0.37, Y[2]);
    g.lineWidth = L.style === 'slick' ? 0.034 : 0.026; g.lineCap = 'round'; g.strokeStyle = L.style === 'slick' ? L.hairSh : L.hairSh; g.stroke();
  }
}

function mouth(g, L, o) {
  const m = o.mouth || 0, smile = o.smile ?? (L.brow === 'happy' ? 0.6 : L.brow === 'cold' ? -0.1 : 0);
  const y = L.jaw - 0.04, w = 0.07 + smile * 0.03;
  g.lineCap = 'round'; g.strokeStyle = INK;
  if (m < 0.08) {
    g.beginPath(); g.moveTo(-w, y - smile * 0.02); g.quadraticCurveTo(0, y + smile * 0.035, w, y - smile * 0.02); g.lineWidth = 0.011; g.stroke();
    return;
  }
  const h = 0.02 + m * 0.07;
  g.beginPath(); g.moveTo(-w, y - smile * 0.015); g.quadraticCurveTo(0, y - 0.01, w, y - smile * 0.015);
  g.quadraticCurveTo(w * 0.6, y + h, 0, y + h); g.quadraticCurveTo(-w * 0.6, y + h, -w, y - smile * 0.015); g.closePath();
  g.fillStyle = '#5a1c22'; g.fill();
  g.save(); g.clip(); g.fillStyle = '#e06a6e'; g.beginPath(); g.ellipse(0, y + h, w * 0.6, h * 0.45, 0, 0, Math.PI * 2); g.fill();
  if (smile > 0.3) { g.fillStyle = '#ffffff'; g.fillRect(-w, y - 0.02, w * 2, 0.022); }
  g.restore(); g.lineWidth = 0.011; g.stroke();
}

function body(g, L) {
  // neck with the chin's shadow
  g.beginPath(); g.moveTo(-0.16, 0.45); g.lineTo(-0.18, 1.02); g.lineTo(0.18, 1.02); g.lineTo(0.16, 0.45); g.closePath(); fillLine(g, L.skin);
  g.beginPath(); g.moveTo(-0.17, 0.5); g.quadraticCurveTo(0, L.jaw + 0.42, 0.17, 0.5); g.lineTo(0.18, 0.62); g.quadraticCurveTo(0, L.jaw + 0.5, -0.17, 0.62); g.closePath();
  g.fillStyle = L.skinSh; g.fill();
  // shoulders and chest
  g.beginPath(); g.moveTo(-0.2, 0.9); g.bezierCurveTo(-0.6, 0.98, -1.05, 1.04, -1.18, 1.4); g.lineTo(-1.32, 2.4); g.lineTo(1.32, 2.4); g.lineTo(1.18, 1.4);
  g.bezierCurveTo(1.05, 1.04, 0.6, 0.98, 0.2, 0.9); g.closePath(); fillLine(g, L.coat, 0.016);
  // the shaded side (light from the upper left)
  g.save(); g.clip(); g.beginPath(); g.moveTo(0.55, 0.9); g.lineTo(1.4, 1.1); g.lineTo(1.4, 2.5); g.lineTo(0.75, 2.5); g.quadraticCurveTo(0.6, 1.6, 0.55, 0.9); g.fillStyle = L.coatSh; g.fill(); g.restore();
  if (L.tie) { // black shirt in a V, red tie, lapels
    g.beginPath(); g.moveTo(-0.24, 0.92); g.lineTo(0, 1.75); g.lineTo(0.24, 0.92); g.closePath(); fillLine(g, L.shirt);
    g.beginPath(); g.moveTo(-0.06, 0.98); g.lineTo(0.06, 0.98); g.lineTo(0.08, 1.1); g.lineTo(0.05, 1.6); g.lineTo(0, 1.7); g.lineTo(-0.05, 1.6); g.lineTo(-0.08, 1.1); g.closePath(); fillLine(g, L.tie, 0.01);
    g.beginPath(); g.moveTo(0.0, 1.1); g.lineTo(0.05, 1.6); g.lineTo(0, 1.7); g.closePath(); g.fillStyle = L.tieSh; g.fill();
    for (const s of [-1, 1]) { P(g, [[s * 0.24, 0.92], [s * 0.42, 1.0], [s * 0.3, 1.25], [s * 0.38, 1.32], [s * 0.04, 1.85]]); fillLine(g, s > 0 ? L.coatSh : L.coat, 0.012); }
  } else {
    g.beginPath(); g.moveTo(-0.2, 0.95); g.quadraticCurveTo(0, 1.25, 0.2, 0.95); g.lineTo(0.3, 2.4); g.lineTo(-0.3, 2.4); g.closePath(); fillLine(g, L.shirt, 0.012);
    if (L.collar) for (const s of [-1, 1]) { P(g, [[s * 0.16, 0.62], [s * 0.42, 0.86], [s * 0.36, 1.25], [s * 0.2, 1.0]]); fillLine(g, s > 0 ? L.coatSh : L.coat, 0.012); }
    if (L.scarf) {
      smooth(g, [[-0.5, 0.9], [-0.2, 0.78], [0.2, 0.78], [0.5, 0.9], [0.42, 1.12], [0.0, 1.06], [-0.42, 1.12]]); fillLine(g, L.scarf);
      P(g, [[0.12, 1.02], [0.36, 1.04], [0.42, 1.7], [0.3, 1.64], [0.2, 1.74]]); fillLine(g, L.scarfSh, 0.012);
    }
  }
}

export function drawBust(g, id, o = {}) {
  const L = LOOKS[id], H = HAIR[L.style];
  g.save(); g.translate(o.x || 0, o.y || 0); g.scale(o.s || 100, o.s || 100); g.rotate(o.tilt || 0);
  g.lineJoin = 'round';
  body(g, L);
  // the hair's back mass
  hairShape(g, H.back, H.tips.map((i) => i)); fillLine(g, H.comb ? L.hair : L.hairSh, 0.016);
  if (H.comb) { // slicked back: comb lines over the whole crown
    g.save(); hairShape(g, H.back, H.tips); g.clip(); g.strokeStyle = L.hairSh; g.lineWidth = 0.012;
    for (let k = -6; k <= 6; k++) { g.beginPath(); g.moveTo(k * 0.085, -0.62 + Math.abs(k) * 0.03); g.quadraticCurveTo(k * 0.1, -0.85, k * 0.07, -1.0); g.stroke(); }
    g.fillStyle = L.hairHi; g.beginPath(); g.ellipse(-0.12, -0.84, 0.22, 0.04, -0.2, 0, Math.PI * 2); g.fill();
    g.restore();
  }
  // ears
  for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * 0.5, 0.06, 0.07, 0.12, 0, 0, Math.PI * 2); fillLine(g, s > 0 ? L.skinSh : L.skin, 0.012); }
  // the face, with the shaded side
  facePath(g, L); fillLine(g, L.skin, 0.016);
  g.save(); facePath(g, L); g.clip();
  g.beginPath(); g.moveTo(0.36, -0.6); g.bezierCurveTo(0.3, 0.0, 0.42, 0.25, 0.1, L.jaw + 0.3); g.lineTo(0.7, 0.9); g.lineTo(0.7, -0.6); g.closePath(); g.fillStyle = L.skinSh; g.fill();
  // the fringe's shadow on the forehead
  if (!H.comb) { g.translate(0.03, 0.07); hairShape(g, H.front, H.tips); g.fillStyle = L.skinSh; g.fill(); }
  g.restore();
  if (L.blush) for (const s of [-1, 1]) { g.fillStyle = 'rgba(240,110,110,0.32)'; g.beginPath(); g.ellipse(s * 0.25, 0.22, 0.09, 0.04, 0, 0, Math.PI * 2); g.fill(); }
  if (L.wrinkles) {
    g.strokeStyle = 'rgba(80,40,30,0.55)'; g.lineWidth = 0.008;
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * 0.16, 0.24); g.quadraticCurveTo(s * 0.2, 0.34, s * 0.17, 0.44); g.stroke(); g.beginPath(); g.moveTo(s * 0.36, 0.06); g.lineTo(s * 0.42, 0.1); g.stroke(); }
    g.beginPath(); g.moveTo(-0.14, -0.33); g.lineTo(0.14, -0.33); g.moveTo(-0.1, -0.38); g.lineTo(0.1, -0.38); g.stroke();
  }
  // nose
  g.beginPath(); g.moveTo(0.03, 0.18); g.lineTo(0.05, 0.27); g.lineTo(0.0, 0.285); g.strokeStyle = INK; g.lineWidth = 0.01; g.stroke();
  for (const s of [-1, 1]) eye(g, L, s, o);
  brows(g, L, o);
  if (L.goatee) {
    for (const sd of [-1, 1]) { P(g, [[sd * 0.01, L.jaw - 0.12], [sd * 0.1, L.jaw - 0.115], [sd * 0.15, L.jaw - 0.07], [sd * 0.16, L.jaw - 0.0], [sd * 0.12, L.jaw - 0.06], [sd * 0.01, L.jaw - 0.075]]); fillLine(g, L.goatee, 0.008); }
    smooth(g, [[-0.07, L.jaw + 0.06], [0.07, L.jaw + 0.06], [0.05, L.jaw + 0.22], [0, L.jaw + 0.26], [-0.05, L.jaw + 0.22]]); fillLine(g, L.goatee, 0.008);
  }
  mouth(g, L, o);
  // the fringe (outlined only along its lower edge), its shine, and for slicked hair the comb lines
  if (!H.comb) {
  hairShape(g, H.front, H.tips); g.fillStyle = L.hair; g.fill();
  g.save(); hairShape(g, H.front, H.tips); g.clip();
  g.beginPath(); g.moveTo(0.3, -0.9); g.bezierCurveTo(0.52, -0.5, 0.5, -0.2, 0.62, 0.1); g.lineTo(0.8, 0.1); g.lineTo(0.8, -0.9); g.closePath(); g.fillStyle = L.hairSh; g.fill();
  if (!H.comb) shine(g, L, H.shineY, 0.36, 0.1);
  
  g.restore();
  ringPart(g, H.front, H.tips, H.edge[0], H.edge[1]); g.lineWidth = 0.016; g.strokeStyle = INK; g.stroke();
  }
  g.restore();
}
