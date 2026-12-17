// Ep2 thumbnail (16:9): Mr. Doddle wide-eyed in bed, squeezed between grinning sheep. Two big words + a hook line.
// Render: EP=ep02thumb SCALE=1 node cartoon/render.mjs stills 0.5  → scaled to 1280x720 by the build step.
import { drawSheep, bedroomShot, bedDoddle, drawBed, EXPR, vignette } from '../ep02/common.js';

export const SIZE = [1920, 1080];
export const FPS = 30;
export const GRAIN = 0.0;

function head(c, hx, hy, s, flip, seed, o, t) {
  const up = -170, y = hy + (164 - up) * s;
  c.save(); c.beginPath(); c.rect(hx - 260, -2000, 520, hy + 62 * s + 2000); c.clip();
  drawSheep(c, { mode: 'stand', shadow: false, x: hx - 96 * s * flip, y, s, flip, seed, head: { y: up, tilt: o.tilt || 0 }, eyes: 1.2, mouth: 'grin', ...o }, t);
  c.restore();
}

function words(ctx) {
  ctx.save(); ctx.setTransform(ctx.__base);
  ctx.textBaseline = 'alphabetic'; ctx.lineJoin = 'round';
  const big = (txt, x, y, size, col) => {
    ctx.font = `${size}px Lucky`;
    ctx.lineWidth = size * 0.2; ctx.strokeStyle = '#1b1418'; ctx.strokeText(txt, x, y);
    ctx.fillStyle = col; ctx.fillText(txt, x, y);
  };
  ctx.save(); ctx.rotate(-0.04);
  big('NO', 60, 250, 230, '#FFE600');
  big('SLEEP!', 50, 470, 230, '#FFE600');
  ctx.restore();
  big('THE SHEEP', 64, 600, 96, '#ffffff');
  big('MOVED IN', 64, 700, 96, '#ffffff');
  ctx.restore();
}

const thumb = {
  name: 'T01 thumbnail', dur: 1.0, cues: [],
  draw(ctx, t) {
    const P = bedDoddle({ head: { tilt: 0.05 }, face: { ...EXPR.shock, eye: 1.4, pupil: 0.45, open: 0.9, browL: 1.2, browR: 1.2, lookX: 0.1, lookY: 0.05, tash: 0.6, blush: 0.4 },
      armL: { to: [-90, -60], hand: 'mitt' }, armR: { to: [90, -60], hand: 'mitt' } });
    const L = { night: 0.4, dark: 0, dawn: 0, day: 0.62 };
    const cam = { x: 790, y: 1290, z: 1.9 };
    bedroomShot(ctx, cam, { L, winOpen: 1, top: (c) => {} }, t, (c) => {
      drawBed(c, P, t, 'noarms');
      head(c, 735, 1385, 1.0, 1, 11, { look: [0.6, 0.1], tilt: 0.12, mouth: 'smile' }, t);
      head(c, 855, 1372, 1.05, 1, 12, { look: [0.4, 0.2], tilt: 0.06 }, t);
      head(c, 1150, 1372, 1.05, -1, 13, { look: [-0.4, 0.2], tilt: -0.08 }, t);
      head(c, 1275, 1390, 1.0, -1, 14, { look: [-0.2, 0.3], mouth: 'smile', eyes: 1 }, t);
    }, (c) => drawBed(c, P, t, 'arms'), 0.2);
    words(ctx);
  },
};
export const SHOTS = [thumb];
