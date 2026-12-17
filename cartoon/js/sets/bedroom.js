// Mr. Doddle's bedroom, seen from the foot of the bed: wallpaper, window (left), bed with headboard (centre),
// nightstand (right). World is 1600 × 2600. Draw order: base() → characters → quilt() → [tint] → lights().
// st = { L: {night, dark, dawn}, lumpX, lumpRot, curtain: 0..1 (pulled shut), rail: bool, pail: bool, leak: 0..1,
//        beam: {x, y, a, sun}, clockRing }
import { blob, oval, stroke, tube, rrect, glow, paint, spline, boil, lw, INK } from '../core/ink.js';
import { drawSky, drawStars, drawMoon, drawSun, drawHills, skyCols } from './sky.js';
import { hash, lerp, clamp, rgb } from '../core/util.js';
import { drawPail } from '../props/props.js';

export const WIN = { x0: 150, y0: 760, x1: 590, y1: 1300 };
export const BED = { cx: 1000, pillowY: 1330, quiltY: 1440 };

function wallpaper(ctx) {
  ctx.fillStyle = '#6d6cb8'; ctx.fillRect(-600, -400, 4000, 2120);
  // soft vertical stripes + little fleur motifs, like an old cottage paper
  ctx.fillStyle = 'rgba(80,78,160,0.55)';
  for (let x = -600; x < 3400; x += 120) ctx.fillRect(x + 50, -400, 20, 2120);
  for (let y = -350, r = 0; y < 1700; y += 130, r++) for (let x = -600 + (r % 2) * 60; x < 3400; x += 120) {
    ctx.save(); ctx.translate(x, y); ctx.fillStyle = 'rgba(70,66,150,0.85)';
    ctx.beginPath(); ctx.moveTo(0, -18); ctx.quadraticCurveTo(10, -6, 0, 10); ctx.quadraticCurveTo(-10, -6, 0, -18); ctx.fill();
    ctx.beginPath(); ctx.ellipse(-11, 2, 8, 5, -0.5, 0, 7); ctx.ellipse(11, 2, 8, 5, 0.5, 0, 7); ctx.fill();
    ctx.fillRect(-2, 8, 4, 10);
    ctx.restore();
  }
  // skirting + floor
  rrect(ctx, -620, 1690, 4040, 50, 6, '#e9dcc0', { w: 5, shade: '#c8b897', sh: [0, -10] });
  ctx.fillStyle = '#9c6b45'; ctx.fillRect(-600, 1740, 4000, 1100);
  ctx.strokeStyle = 'rgba(60,36,20,0.55)';
  for (let i = -3; i < 18; i++) { // planks converge toward the wall
    const x = i * 200 - 0;
    ctx.beginPath(); ctx.moveTo(800 + (x - 800) * 0.8, 1740); ctx.lineTo(800 + (x - 800) * 1.9, 2640); lw(ctx, 4); ctx.stroke();
  }
  for (const y of [1860, 2040, 2300]) { ctx.beginPath(); ctx.moveTo(-600, y); ctx.lineTo(3400, y); lw(ctx, 3); ctx.stroke(); }
}

function windowFrame(ctx, st, t) {
  const { x0, y0, x1, y1 } = WIN;
  // outside: sky + hills + moon/sun, clipped to the glass
  rrect(ctx, x0 - 28, y0 - 28, x1 - x0 + 56, y1 - y0 + 56, 14, '#efe6cf', { w: 6, shade: '#cbbd9c', sh: [-8, -8] });
  ctx.save(); ctx.beginPath(); ctx.rect(x0, y0, x1 - x0, y1 - y0); ctx.clip();
  drawSky(ctx, x0, y0, x1 - x0, y1 - y0, st.L, 0.95);
  drawStars(ctx, x0, y0, x1 - x0, y1 - y0 - 150, st.L, t, 26, 11);
  drawHills(ctx, x0 - 40, x1 + 40, y1 - 40, 90, rgb(lerp3([40, 60, 110], [96, 170, 96], st.L.dawn)), 'rgba(0,0,0,0.25)', 4, 3, st.L.dawn > 0.5 ? '#3e8a4e' : '#23345e');
  if (st.outside) st.outside(ctx); // things seen through the window (sheep waiting on the lawn)
  ctx.restore();
  const op = clamp(st.winOpen || 0);
  const mx = (x0 + x1) / 2, my = (y0 + y1) / 2 - 20;
  if (op < 0.02) {
    // glass sheen
    ctx.save(); ctx.globalAlpha = 0.14; ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.moveTo(x0 + 30, y1); ctx.lineTo(x0 + 140, y0); ctx.lineTo(x0 + 200, y0); ctx.lineTo(x0 + 90, y1); ctx.fill(); ctx.restore();
    // muntins
    rrect(ctx, mx - 11, y0 - 4, 22, y1 - y0 + 8, 4, '#efe6cf', { w: 5 });
    rrect(ctx, x0 - 4, my - 11, x1 - x0 + 8, 22, 4, '#efe6cf', { w: 5 });
  }
  paint(ctx, (c) => c.rect(x0, y0, x1 - x0, y1 - y0), null, { w: 6 });
  if (op >= 0.02) {
    // two casements swung open into the room (foreshortened, a little bigger as they come toward us)
    const hw = (x1 - x0) / 2;
    for (const sd of [-1, 1]) {
      const hx = sd < 0 ? x0 : x1, w = hw * Math.cos(op * 1.35) * sd * -1, grow = Math.sin(op * 1.35) * 40;
      const pts = [[hx, y0], [hx + w, y0 - grow], [hx + w, y1 + grow], [hx, y1]];
      blob(ctx, pts, 'rgba(170,200,240,0.35)', { tension: 0, w: 5 });
      stroke(ctx, [[hx + w * 0.5, y0 - grow * 0.5], [hx + w * 0.5, y1 + grow * 0.5]], 9, { color: '#efe6cf' });
      stroke(ctx, [[hx, my], [hx + w, my]], 9, { color: '#efe6cf' });
      stroke(ctx, pts.concat([pts[0]]), 12, { color: '#efe6cf', tension: 0 });
      stroke(ctx, pts.concat([pts[0]]), 3, { tension: 0 });
    }
  }
  // sill
  rrect(ctx, x0 - 50, y1 + 22, x1 - x0 + 100, 34, 8, '#f3ebd6', { w: 6, shade: '#cbbd9c', sh: [0, -8] });
  // a little potted cactus on the sill (character detail)
  rrect(ctx, x1 - 30, y1 - 22, 60, 46, 6, '#d47a4c', { w: 5, shade: '#a95a35', sh: [-6, 0] });
  blob(ctx, [[x1 - 16, y1 - 20], [x1 - 18, y1 - 70], [x1, y1 - 86], [x1 + 18, y1 - 70], [x1 + 16, y1 - 20]], '#5ea65a', { w: 5, shade: '#3f7f42', sh: [-6, 0] });
}
const lerp3 = (a, b, t) => a.map((v, i) => lerp(v, b[i], clamp(t)));

function curtains(ctx, st, t) {
  if (st.rail === false) return;
  const { x0, x1 } = WIN;
  const y = 720;
  tube(ctx, [[x0 - 70, y], [x1 + 70, y]], 16, '#b88a52', { w: 5, cap: 'round' });
  oval(ctx, x0 - 78, y, 16, 16, '#d6a868', { w: 5, n: 10 }); oval(ctx, x1 + 78, y, 16, 16, '#d6a868', { w: 5, n: 10 });
  const pull = clamp(st.curtain || 0);
  // two comically short curtains (they only reach halfway down the window)
  for (const s of [-1, 1]) {
    const outer = s < 0 ? x0 - 54 : x1 + 54;
    const inner = s < 0 ? lerp(x0 + 50, (x0 + x1) / 2 - 70, pull) : lerp(x1 - 50, (x0 + x1) / 2 + 70, pull);
    const bot = 1060 + (1 - pull) * 30;
    const sway = Math.sin(t * 1.4 + s) * 4 + (st.curtainWave || 0) * Math.sin(t * 22 + s) * 8;
    const pts = [[outer, y + 4], [inner, y + 4], [inner + sway, (y + bot) / 2], [inner + sway * 1.5 + s * 6, bot], [(inner + outer) / 2, bot + 18], [outer, bot]];
    blob(ctx, pts, '#e0596a', { w: 5.5, tension: 0.7, shade: '#b03b52', sh: [s * 14, 0] });
    // folds
    const n = 3;
    for (let i = 1; i <= n; i++) { const fx = lerp(outer, inner, i / (n + 1)); stroke(ctx, [[fx, y + 20], [fx + sway * 0.5, bot - 6]], 3, { alpha: 0.45 }); }
    // little white polka dots
    ctx.save(); ctx.fillStyle = 'rgba(255,240,240,0.75)';
    for (let i = 0; i < 10; i++) { const fx = lerp(outer, inner, hash(i * 3 + s) * 0.9 + 0.05), fy = lerp(y + 30, bot - 20, hash(i * 7 + s * 5)); ctx.beginPath(); ctx.arc(fx, fy, 6, 0, 7); ctx.fill(); }
    ctx.restore();
    for (let i = 0; i < 4; i++) oval(ctx, lerp(outer, inner, i / 3), y, 13, 13, '#d6a868', { w: 4, n: 8 });
  }
}

function picture(ctx) {
  // a framed painting of a sheep on a hill (he likes his sleep)
  rrect(ctx, 880, 650, 240, 200, 8, '#b4824c', { w: 6, shade: '#8a5f33', sh: [-8, -8] });
  ctx.save(); ctx.beginPath(); ctx.rect(900, 670, 200, 160); ctx.clip();
  ctx.fillStyle = '#a6d2ef'; ctx.fillRect(900, 670, 200, 160);
  blob(ctx, [[880, 800], [960, 760], [1060, 772], [1120, 800], [1120, 860], [880, 860]], '#7fc070', { w: 4 });
  oval(ctx, 1000, 768, 30, 20, '#fff', { w: 3.5, n: 10 }); oval(ctx, 1026, 760, 11, 10, '#444', { w: 3, n: 8 });
  ctx.restore();
  paint(ctx, (c) => c.rect(900, 670, 200, 160), null, { w: 4 });
}

function headboard(ctx) {
  const cx = BED.cx;
  for (const s of [-1, 1]) { // posts
    rrect(ctx, cx + s * 320 - 26, 1000, 52, 520, 14, '#b67b4b', { w: 6, shade: '#8d5a32', sh: [-10, 0] });
    oval(ctx, cx + s * 320, 990, 36, 34, '#c98d58', { w: 6, shade: '#8d5a32', sh: [-8, -8], hi: 'rgba(255,230,190,0.6)', hs: [6, 6] });
  }
  blob(ctx, [[cx - 296, 1460], [cx - 296, 1120], [cx - 200, 1060], [cx, 1030], [cx + 200, 1060], [cx + 296, 1120], [cx + 296, 1460]], '#c8895a', { w: 6, shade: '#9c653c', sh: [-12, -8], tension: 0.8 });
  // inset panel with a heart cut-out
  blob(ctx, [[cx - 230, 1400], [cx - 230, 1150], [cx, 1094], [cx + 230, 1150], [cx + 230, 1400]], '#b67b4b', { w: 4.5, tension: 0.8 });
  ctx.save(); ctx.translate(cx, 1170); ctx.scale(1.2, 1.2);
  blob(ctx, [[0, 18], [-22, -2], [-20, -16], [-8, -20], [0, -10], [8, -20], [20, -16], [22, -2]], '#6d6cb8', { w: 4, tension: 0.7 });
  ctx.restore();
}

function nightstand(ctx, st, t) {
  rrect(ctx, 1330, 1500, 240, 300, 10, '#b9824e', { w: 6, shade: '#8d5a32', sh: [-12, -8] });
  rrect(ctx, 1316, 1484, 268, 34, 8, '#cf9661', { w: 6 });
  rrect(ctx, 1360, 1560, 180, 90, 8, '#c58c58', { w: 4.5 });
  oval(ctx, 1450, 1605, 10, 10, '#f0d090', { w: 4, n: 8 });
  // lamp (off)
  rrect(ctx, 1500, 1400, 20, 90, 4, '#dfc49a', { w: 4.5 });
  oval(ctx, 1510, 1488, 38, 10, '#dfc49a', { w: 4.5 });
  blob(ctx, [[1450, 1404], [1474, 1320], [1546, 1320], [1570, 1404]], '#f2d784', { w: 5, tension: 0.4, shade: '#d4b25e', sh: [-10, 0] });
  if (st.pail) {
    drawPail(ctx, 1395, 1486, 0.62, { lid: 1, leak: st.leak || 0, t });
  } else {
    // alarm clock
    const ring = st.clockRing ? Math.sin(t * 70) * 0.12 * st.clockRing : 0;
    ctx.save(); ctx.translate(1400, 1440); ctx.rotate(ring);
    for (const s of [-1, 1]) oval(ctx, s * 30, -40, 17, 13, '#e5c14a', { w: 4.5, n: 8 });
    oval(ctx, 0, 0, 46, 46, '#e26a4f', { w: 5.5, shade: '#b84a36', sh: [-6, -6] });
    oval(ctx, 0, 0, 34, 34, '#fffaf0', { w: 4 });
    stroke(ctx, [[0, 0], [0, -24]], 4); stroke(ctx, [[0, 0], [14, 6]], 4);
    for (const s of [-1, 1]) stroke(ctx, [[s * 24, 38], [s * 34, 52]], 5);
    ctx.restore();
  }
}

// the rest of the room, to the right of the nightstand (seen in wide 16:9 shots): a wardrobe, a rug, a coat hook
function roomRight(ctx, st) {
  // wardrobe
  rrect(ctx, 2620, 960, 420, 790, 10, '#b9824e', { w: 6, shade: '#8d5a32', sh: [-16, 0] });
  rrect(ctx, 2600, 940, 460, 50, 8, '#cf9661', { w: 6 });
  for (const x of [2640, 2835]) rrect(ctx, x, 1010, 185, 560, 8, '#c58c58', { w: 4.5 });
  for (const x of [2805, 2855]) oval(ctx, x, 1300, 10, 12, '#f0d090', { w: 4, n: 8 });
  rrect(ctx, 2640, 1600, 380, 110, 6, '#c58c58', { w: 4.5 });
  // rug
  ctx.save(); ctx.translate(2150, 1900); ctx.scale(1, 0.28);
  oval(ctx, 0, 0, 520, 300, '#d9a441', { w: 6, n: 18 });
  oval(ctx, 0, 0, 430, 230, '#c0504d', { w: 3.5, n: 18 });
  oval(ctx, 0, 0, 300, 150, '#e8c46a', { w: 3, n: 16 });
  ctx.restore();
}

export function base(ctx, st, t) {
  wallpaper(ctx);
  roomRight(ctx, st);
  windowFrame(ctx, st, t);
  curtains(ctx, st, t);
  picture(ctx);
  headboard(ctx);
  nightstand(ctx, st, t);
  // pillow (character's head lies on it)
  const lx = st.lumpX || 0;
  blob(ctx, [[BED.cx - 250, 1460], [BED.cx - 268, 1300], [BED.cx - 200, 1250], [BED.cx, 1262], [BED.cx + 200, 1250], [BED.cx + 268, 1300], [BED.cx + 250, 1460]],
    '#eef0fb', { w: 6, shade: '#c3c6e4', sh: [-12, -12], tension: 0.9 });
  stroke(ctx, [[BED.cx - 120 + lx * 0.4, 1300], [BED.cx - 40 + lx * 0.4, 1330]], 3, { alpha: 0.35 });
}

// the quilt over the body (draw after the character). lumpX shifts the body bump; covers the torso from quiltY down.
export function quilt(ctx, st, t) {
  const cx = BED.cx, lx = st.lumpX || 0, top = (st.quiltY ?? BED.quiltY), breathe = Math.sin(t * 2.2) * 5;
  const pull = st.quiltOver || 0; // 0..1: quilt pulled up over the head (a head-shaped lump that fidgets)
  const ty = lerp(top, 1350, pull);
  const fid = pull * Math.sin(t * 17) * 8;
  const pts = pull > 0.02
    ? [[cx - 360, 2700], [cx - 350, ty + 40], [cx - 190 + lx * 0.5, ty + 10], [cx - 120 + lx + fid, ty - 40 * pull], [cx - 70 + lx + fid, ty - 190 * pull], [cx + lx + fid, ty - 240 * pull], [cx + 70 + lx + fid, ty - 190 * pull], [cx + 120 + lx + fid, ty - 40 * pull], [cx + 190 + lx * 0.5, ty + 10], [cx + 350, ty + 40], [cx + 460, 2700]]
    : [[cx - 360, 2700], [cx - 350, ty + 40], [cx - 200 + lx * 0.5, ty + 6 - breathe * 0.3], [cx + lx, ty - 10 - breathe], [cx + 200 + lx * 0.5, ty + 6 - breathe * 0.3], [cx + 350, ty + 40], [cx + 460, 2700]];
  const P = boil(ctx, pts);
  const build = (c) => spline(c, P, false, 0.9) || c.closePath();
  paint(ctx, (c) => { spline(c, P, false, 0.9); c.closePath(); }, '#7d96e0', { w: 6.5, shade: '#5b70bf', sh: [-24, -14] });
  // pattern: little flowers, clipped to the quilt
  ctx.save(); ctx.beginPath(); spline(ctx, P, false, 0.9); ctx.closePath(); ctx.clip();
  for (let y = ty + 70, r = 0; y < 2700; y += 110, r++) for (let x = cx - 420 + (r % 2) * 70; x < cx + 480; x += 140) {
    const fx = x + lx * 0.3, fy = y;
    ctx.fillStyle = 'rgba(240,245,255,0.75)';
    for (let k = 0; k < 5; k++) { const a = k * 1.2566; ctx.beginPath(); ctx.ellipse(fx + Math.cos(a) * 11, fy + Math.sin(a) * 11, 8, 8, 0, 0, 7); ctx.fill(); }
    ctx.fillStyle = 'rgba(250,210,110,0.9)'; ctx.beginPath(); ctx.arc(fx, fy, 6, 0, 7); ctx.fill();
  }
  // body bump shading
  ctx.fillStyle = 'rgba(60,70,150,0.18)'; ctx.beginPath(); ctx.ellipse(cx + lx + 140, ty + 520, 130, 420, 0.05, 0, 7); ctx.fill();
  ctx.restore();
  // folded sheet band at the top edge
  const band = pull > 0.02 ? [[cx - 352, ty + 50], [cx - 200 + lx * 0.5, ty + 22], [cx + 200 + lx * 0.5, ty + 22], [cx + 352, ty + 50]] : [[cx - 352, ty + 50], [cx - 200 + lx * 0.5, ty + 16 - breathe * 0.3], [cx + lx, ty - breathe], [cx + 200 + lx * 0.5, ty + 16 - breathe * 0.3], [cx + 352, ty + 50]];
  tube(ctx, band, 40, '#f3f1fb', { w: 6, tension: 1 });
}

// light pass: moon in the window, moonbeam (or sunbeam) projected onto the bed, leak from the pail
export function lights(ctx, st, t) {
  const { x0, y0, x1, y1 } = WIN;
  ctx.save(); ctx.beginPath(); ctx.rect(x0, y0, x1 - x0, y1 - y0); ctx.clip();
  if (st.moon !== false) drawMoon(ctx, 470, 900, 62, 1 - (st.L.dark || 0), t);
  if (st.L.dawn > 0) drawSun(ctx, 300, 1260 - st.L.dawn * 200, 70, st.L.dawn, t);
  ctx.restore();
  const B = st.beam;
  if (B && B.a > 0) {
    const sun = clamp(B.sun || 0);
    const rgbc = sun ? `255,${(222 - sun * 30) | 0},${(150 - sun * 60) | 0}` : '205,222,255';
    const w = B.w || 420, h = B.h || 330, sk = 0.3;
    const q = [[B.x - w / 2 + sk * 60, B.y - h / 2], [B.x + w / 2 + sk * 60, B.y - h / 2], [B.x + w / 2, B.y + h / 2], [B.x - w / 2, B.y + h / 2]];
    const z = ctx.getTransform().a;
    ctx.save(); ctx.globalCompositeOperation = 'screen';
    // the shaft from the glass to the patch: soft, fading toward the bed
    ctx.filter = `blur(${Math.max(4, 22 * z)}px)`;
    const g = ctx.createLinearGradient(x0, y0, B.x, B.y);
    g.addColorStop(0, `rgba(${rgbc},${0.26 * B.a})`); g.addColorStop(1, `rgba(${rgbc},${0.07 * B.a})`);
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y0); ctx.lineTo(q[1][0], q[1][1]); ctx.lineTo(q[2][0], q[2][1]); ctx.lineTo(q[3][0], q[3][1]); ctx.lineTo(x0, y1); ctx.closePath(); ctx.fill();
    // the window-shaped pool of light where it lands, with soft shadows of the window bars
    ctx.filter = `blur(${Math.max(3, 16 * z)}px)`;
    ctx.fillStyle = `rgba(${rgbc},${(sun ? 0.24 : 0.36) * B.a})`;
    ctx.beginPath(); q.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); ctx.fill();
    ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = `rgba(150,150,190,${0.55 * Math.min(1, B.a)})`;
    ctx.filter = `blur(${Math.max(2, 7 * z)}px)`;
    ctx.save(); ctx.beginPath(); q.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); ctx.clip();
    ctx.fillRect(B.x - 9 + sk * 30, B.y - h, 18, h * 2); ctx.fillRect(B.x - w, B.y - 28, w * 2, 16);
    ctx.restore();
    ctx.restore();
  }
  if (st.pail && st.leak > 0) {
    ctx.save(); ctx.globalCompositeOperation = 'screen';
    glow(ctx, 1395, 1440, 260, 'rgba(170,200,255,0.45)', st.leak, 0.05);
    glow(ctx, 1395, 1436, 70, 'rgba(235,242,255,0.9)', st.leak, 0.2);
    ctx.restore();
  }
}
