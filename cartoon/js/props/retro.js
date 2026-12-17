// Old things from the box in the attic (no brands, no words): a game cartridge and console, a CRT television with
// rabbit-ear antenna, a cassette and a pencil, a boombox, an instant camera and its photo, and a modern tablet.
// Each draws centred where noted; s = scale.
import { blob, oval, stroke, tube, rrect, glow } from '../core/ink.js';
import { hash, clamp, lerp } from '../core/util.js';
import { drawMuffin } from '../characters/muffin.js';

// cartridge: (x, y) = centre. Label end up, contacts down.
export function drawCart(ctx, x, y, ang = 0, s = 1, dusty = 0) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang); ctx.scale(s, s);
  rrect(ctx, -62, -72, 124, 144, 10, '#9c9ca6', { w: 5.5, shade: '#7c7c88', sh: [-10, 0] });
  rrect(ctx, -46, -58, 92, 70, 6, '#e8506a', { w: 4 });
  oval(ctx, 0, -24, 22, 18, '#ffd166', { w: 3.5, n: 10 });
  for (let i = 0; i < 5; i++) stroke(ctx, [[-44 + i * 22, 30], [-44 + i * 22, 58]], 3, { alpha: 0.5 });
  rrect(ctx, -40, 64, 80, 14, 3, '#3c3c46', { w: 3.5 });
  if (dusty) { ctx.save(); ctx.globalAlpha = dusty * 0.6; for (let i = 0; i < 12; i++) { ctx.fillStyle = '#d8d2c4'; ctx.beginPath(); ctx.arc(-50 + hash(i) * 100, -60 + hash(i + 7) * 130, 6 + hash(i + 3) * 8, 0, 7); ctx.fill(); } ctx.restore(); }
  ctx.restore();
}

// console: (x, y) = floor under its middle; cart 0..1 = how far the cartridge is pushed in (null = none)
export function drawConsole(ctx, x, y, s = 1, cart = null, led = 0) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  if (cart != null) drawCart(ctx, 0, -110 + cart * 70, 0, 0.8);
  rrect(ctx, -150, -100, 300, 100, 12, '#d9d6cf', { w: 6, shade: '#b8b4aa', sh: [0, -12] });
  rrect(ctx, -60, -104, 120, 18, 4, '#3c3c46', { w: 4 });
  for (const [bx, col] of [[-110, '#e8506a'], [-80, '#7a7a86']]) rrect(ctx, bx - 12, -50, 24, 18, 4, col, { w: 3.5 });
  oval(ctx, 115, -40, 8, 8, led > 0 ? '#ff4040' : '#702020', { w: 3, n: 8 });
  if (led > 0) glow(ctx, 115, -40, 30, 'rgba(255,60,60,0.8)', led);
  ctx.restore();
}

// CRT on a cabinet: (x, y) = floor under its middle. o = { screen: 'off'|'static'|'game'|'fuzzy', jump, antL, antR (angles),
// t, onA (0..1 picture), sheepT (game time) }. Returns the antenna tips in world space.
export function drawTV(ctx, x, y, s = 1, o = {}) {
  const t = o.t || 0;
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  // cabinet
  rrect(ctx, -230, -160, 460, 160, 10, '#8c5a34', { w: 6, shade: '#6e4226', sh: [0, -14] });
  for (const lx of [-200, 170]) rrect(ctx, lx, -30, 30, 30, 4, '#5a3a22', { w: 4 });
  rrect(ctx, -190, -136, 380, 90, 8, '#7a4a2a', { w: 4.5 });
  stroke(ctx, [[0, -136], [0, -46]], 4, { alpha: 0.6 });
  ctx.translate(0, -160 - (o.jump || 0));
  // the set
  const tips = [];
  for (const [a, k] of [[o.antL ?? -0.5, -1], [o.antR ?? 0.5, 1]]) {
    const L = 230, tx = Math.sin(a) * L + k * 20, ty = -330 - Math.cos(a) * L;
    tube(ctx, [[k * 20, -320], [tx, ty]], 7, '#c8c8d0', { w: 3.5 });
    oval(ctx, tx, ty, 9, 9, '#c8c8d0', { w: 3.5, n: 8 });
    tips.push([tx, ty]);
  }
  oval(ctx, 0, -320, 46, 26, '#3c3c46', { w: 4.5, n: 12 });
  rrect(ctx, -210, -310, 420, 310, 26, '#6b4a33', { w: 6.5, shade: '#4e3423', sh: [-16, -10] });
  rrect(ctx, -185, -285, 290, 250, 40, '#1d2228', { w: 5 });
  // screen contents (clipped to the glass)
  ctx.save(); ctx.beginPath(); ctx.roundRect(-178, -278, 276, 236, 36); ctx.clip();
  const scr = o.screen || 'off';
  if (scr === 'static' || scr === 'fuzzy') {
    const f = Math.floor(t * 24);
    if (scr === 'fuzzy') drawGame(ctx, o.sheepT ?? t, 0.55);
    ctx.globalAlpha = scr === 'fuzzy' ? 0.55 : 1;
    for (let gy = -278; gy < -40; gy += 9) for (let gx = -178; gx < 100; gx += 9) {
      const v = (hash(gx * 0.37 + gy * 1.91 + f * 13.7) * 200 + 30) | 0; ctx.fillStyle = `rgb(${v},${v},${v})`; ctx.fillRect(gx, gy, 9, 9);
    }
    ctx.globalAlpha = 1;
  } else if (scr === 'game') {
    if (o.flip) { ctx.translate(-40, -160); ctx.scale(1, -1); ctx.translate(40, 160); }
    drawGame(ctx, o.sheepT ?? t, 1);
  }
  if (o.collapse > 0) { // the CRT switching off: the picture squeezes to a line, then a dot, then dark
    const c = o.collapse; ctx.setTransform(ctx.getTransform());
    ctx.fillStyle = '#1d2228'; ctx.fillRect(-178, -278, 276, 236);
    const h = Math.max(3, 236 * (1 - c * 2)), w = c < 0.5 ? 276 : Math.max(0, 276 * (1 - (c - 0.5) * 2.2));
    if (c < 0.95) { ctx.fillStyle = '#f4f8ff'; ctx.fillRect(-40 - w / 2, -160 - h / 2, w, h); glow(ctx, -40, -160, 70, 'rgba(220,235,255,0.9)', 1 - c); }
  }
  // scanlines + glass shine
  ctx.fillStyle = 'rgba(0,0,0,0.12)'; for (let gy = -278; gy < -40; gy += 6) ctx.fillRect(-178, gy, 276, 2);
  ctx.restore();
  stroke(ctx, [[-150, -250], [-110, -268], [-60, -272]], 7, { color: 'rgba(255,255,255,0.35)' });
  // knobs + speaker grille
  for (const ky of [-240, -170]) { oval(ctx, 160, ky, 22, 22, '#c9b48e', { w: 4, n: 10 }); stroke(ctx, [[160, ky], [160, ky - 16]], 3.5); }
  for (let i = 0; i < 5; i++) stroke(ctx, [[130, -120 + i * 16], [190, -120 + i * 16]], 3, { alpha: 0.6 });
  ctx.restore();
  return tips.map(([tx, ty]) => [x + tx * s, y + (ty - 160 - (o.jump || 0)) * s]);
}

// the pixel game on the TV: blue sky, green ground, a pixel fence and a pixel sheep jumping it, coins
function drawGame(ctx, t, a) {
  ctx.save(); ctx.globalAlpha *= a;
  const P = 10; // pixel size
  ctx.fillStyle = '#5c94fc'; ctx.fillRect(-178, -278, 276, 236);
  ctx.fillStyle = '#ffffff'; for (const [cx, cy] of [[-140, -240], [-130, -250], [-120, -240], [20, -220], [30, -230], [40, -220]]) ctx.fillRect(cx, cy, 30, 20);
  ctx.fillStyle = '#3cb043'; ctx.fillRect(-178, -100, 276, 60);
  ctx.fillStyle = '#c84c0c'; for (let gx = -178; gx < 100; gx += 20) ctx.fillRect(gx, -100, 18, 8);
  // fence
  ctx.fillStyle = '#c87c30'; ctx.fillRect(-50, -150, P, 50); ctx.fillRect(-10, -150, P, 50); ctx.fillRect(-60, -140, 80, P); ctx.fillRect(-60, -120, 80, P);
  // the sheep: runs left→right every 2 s, hops over the fence
  const u = (t % 2) / 2, sx = -190 + u * 300, hop = Math.max(0, Math.sin(clamp((u - 0.3) / 0.4) * Math.PI)) * 70;
  const sy = -130 - hop;
  ctx.fillStyle = '#ffffff'; ctx.fillRect(sx, sy, 40, 24); ctx.fillRect(sx + 4, sy - 6, 32, 6);
  ctx.fillStyle = '#f1b9a0'; ctx.fillRect(sx + 36, sy - 4, 16, 16);
  ctx.fillStyle = '#000000'; ctx.fillRect(sx + 44, sy, 4, 4); ctx.fillRect(sx + 6, sy + 24, 6, 8); ctx.fillRect(sx + 28, sy + 24, 6, 8);
  // coins blinking
  ctx.fillStyle = Math.floor(t * 4) % 2 ? '#ffd700' : '#ffb000'; for (const cx of [-140, 50, 80]) ctx.fillRect(cx, -200, 12, 16);
  ctx.restore();
}

// cassette: (x, y) = centre; spill = 0..1 length of loose tape hanging out; reel = spin angle
export function drawCassette(ctx, x, y, ang = 0, s = 1, spill = 0, reel = 0, t = 0) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang); ctx.scale(s, s);
  if (spill > 0.01) {
    const L = spill * 260;
    stroke(ctx, [[-30, 50], [-50 - L * 0.2, 60 + L * 0.5], [10 + Math.sin(t * 3) * 20, 60 + L * 0.9], [50 + L * 0.2, 70 + L * 0.6], [36, 50]], 5, { color: '#5a3020', tension: 0.9 });
  }
  rrect(ctx, -100, -62, 200, 124, 10, '#2e2e36', { w: 5.5 });
  rrect(ctx, -84, -50, 168, 56, 6, '#f2e6c8', { w: 4 });
  stroke(ctx, [[-70, -38], [70, -38]], 3, { color: '#e8506a' });
  rrect(ctx, -60, -26, 120, 30, 8, '#5a5a66', { w: 3.5 });
  for (const rx of [-34, 34]) {
    oval(ctx, rx, -11, 13, 13, '#f4f4f4', { w: 3.5, n: 10 });
    for (let k = 0; k < 6; k++) { const a = reel + k * Math.PI / 3; stroke(ctx, [[rx, -11], [rx + Math.cos(a) * 10, -11 + Math.sin(a) * 10]], 2.5); }
  }
  blob(ctx, [[-70, 62], [-56, 30], [56, 30], [70, 62]], '#3c3c46', { tension: 0.2, w: 4 });
  ctx.restore();
}
export function drawPencil(ctx, x, y, ang = 0, s = 1) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang); ctx.scale(s, s);
  tube(ctx, [[0, -110], [0, 80]], 16, '#ffcc33', { w: 4, cap: 'butt' });
  blob(ctx, [[-8, 80], [8, 80], [0, 112]], '#f2d2a0', { tension: 0, w: 4 });
  oval(ctx, 0, 108, 3, 4, '#333', { line: false });
  rrect(ctx, -9, -132, 18, 24, 4, '#f08aa0', { w: 4 });
  ctx.restore();
}

// boombox: (x, y) = floor under its middle; beat 0..1 pumps the speakers; door 0..1 open
export function drawBoombox(ctx, x, y, s = 1, beat = 0, door = 0) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  tube(ctx, [[-130, -230], [-110, -290], [110, -290], [130, -230]], 16, '#3c3c46', { w: 4.5, tension: 0.4 });
  rrect(ctx, -230, -240, 460, 240, 18, '#c8ccd4', { w: 6, shade: '#a2a8b4', sh: [0, -14] });
  for (const sx of [-140, 140]) {
    oval(ctx, sx, -110, 74 + beat * 6, 74 + beat * 6, '#2e2e36', { w: 5, n: 16 });
    oval(ctx, sx, -110, 30 + beat * 8, 30 + beat * 8, '#55555f', { w: 4, n: 12 });
  }
  rrect(ctx, -60, -200, 120, 70 - door * 20, 6, door > 0.5 ? '#3c3c46' : '#7d8594', { w: 4 });
  for (let i = 0; i < 4; i++) rrect(ctx, -56 + i * 30, -110, 22, 16, 3, i === 0 ? '#e8506a' : '#55555f', { w: 3 });
  ctx.restore();
}

// instant camera: (x, y) = centre, facing right (the lens); flash 0..1
export function drawCamera(ctx, x, y, ang = 0, s = 1, flash = 0) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang); ctx.scale(s, s);
  rrect(ctx, -70, -60, 140, 120, 14, '#f4f0e6', { w: 5, shade: '#d4ccbc', sh: [-10, 0] });
  for (const [c, i] of [['#e8506a', 0], ['#ffb000', 1], ['#3cb043', 2], ['#3f7fe0', 3]]) ctx.fillStyle = c, ctx.fillRect(-10 + i * 7, -58, 6, 116);
  oval(ctx, 30, 6, 36, 36, '#2e2e36', { w: 5, n: 14 });
  oval(ctx, 30, 6, 18, 18, '#5c7fb8', { w: 3.5, n: 10 });
  rrect(ctx, 30, -52, 34, 18, 4, flash > 0 ? '#fffbe0' : '#9aa0aa', { w: 3.5 });
  if (flash > 0) { ctx.save(); ctx.globalCompositeOperation = 'screen'; glow(ctx, 47, -43, 160, 'rgba(255,255,240,1)', flash, 0.1); ctx.restore(); }
  ctx.restore();
}
// the photo: white frame, picture develops from dark grey (dev 0) to Muffin's unimpressed face (dev 1)
export function drawPhoto(ctx, x, y, ang = 0, s = 1, dev = 0, t = 0) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang); ctx.scale(s, s);
  rrect(ctx, -70, -82, 140, 164, 4, '#fbfaf5', { w: 4.5 });
  ctx.save(); ctx.beginPath(); ctx.rect(-58, -70, 116, 112); ctx.clip();
  ctx.fillStyle = '#ffd98a'; ctx.fillRect(-58, -70, 116, 112);
  drawMuffin(ctx, { x: 0, y: 60, s: 0.42, mode: 'sit', eyes: 'open', look: 0 }, t);
  ctx.fillStyle = `rgba(40,40,48,${1 - clamp(dev)})`; ctx.fillRect(-58, -70, 116, 112);
  ctx.restore();
  ctx.restore();
}
// a modern tablet: (x, y) = centre; glow 0..1 (screen on)
export function drawTablet(ctx, x, y, ang = 0, s = 1, on = 1, t = 0) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang); ctx.scale(s, s);
  rrect(ctx, -110, -76, 220, 152, 16, '#22252c', { w: 5 });
  ctx.fillStyle = on ? '#bfe3ff' : '#101216'; ctx.beginPath(); ctx.roundRect(-96, -62, 192, 124, 8); ctx.fill();
  if (on) { // scrolling little picture cards
    ctx.save(); ctx.beginPath(); ctx.roundRect(-96, -62, 192, 124, 8); ctx.clip();
    const off = (t * 40) % 70;
    for (let i = -1; i < 3; i++) { ctx.fillStyle = ['#ffd166', '#ff8aa0', '#8fd17e', '#b8a1ff'][(i + 4 + Math.floor(t * 40 / 70)) % 4]; ctx.fillRect(-84, -56 + i * 70 - off + 70, 168, 56); }
    ctx.restore();
  }
  ctx.restore();
}
