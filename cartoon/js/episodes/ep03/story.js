// MR. DODDLE — Episode 3: "REWIND" (vertical Short, ~56 s, no dialogue).
// Up in the attic Mr. Doddle finds the box of old things, and does every nostalgic thing everybody did: blows into the
// game cartridge, smacks the telly, holds the aerial in a silly pose to get a picture, winds a cassette back with a
// pencil, shakes the instant photo. Then he plugs it all in at once… the fuse blows. In the dark, one light: Muffin,
// scrolling on a tablet.
import { drawDoddle, pose, EXPR, walk, headPos, toTorso, drawMuffin, K, E, clamp, lerp, win, hash, puff, bang, speedLines, shake, wash,
  vignette, iris, camera, tinted, lightTint, glow, oval, stroke } from '../ep02/common.js';
import * as AT from '../../sets/attic.js';
import { drawCart, drawConsole, drawTV, drawCassette, drawPencil, drawBoombox, drawCamera, drawPhoto, drawTablet } from '../../props/retro.js';
import { W, H } from '../../core/film.js';

export const FPS = 30;
export const GRAIN = 0.05;
const F = AT.FLOOR;
const LAMP = { night: 0, dark: 0, dawn: 0.35, day: 0.55 };   // warm bulb light
const DARK = { night: 1, dark: 1, dawn: 0, day: 0 };
const TVX = 1000, CON = [760, F], BOOM = [430, F], BOX = [1450, 1430];

function shot(ctx, cam, st, t, chars, top) {
  const L = st.L || LAMP;
  tinted(ctx, lightTint(L), (c) => camera(c, cam, () => { AT.base(c, st, t); chars && chars(c); }));
  camera(ctx, cam, () => AT.lights(ctx, st, t));
  if (top) camera(ctx, cam, () => top(ctx));
  vignette(ctx, st.vig ?? 0.3);
}
const D = (c, P, t, part) => drawDoddle(c, part ? { ...P, part } : P, t);
// grey dust over his face after the blow-back
function dustFace(c, hp, a) {
  if (a <= 0) return;
  c.save(); c.globalAlpha = a * 0.62; c.fillStyle = '#bdb4a2';
  for (let i = 0; i < 16; i++) { c.beginPath(); c.arc(hp.x - 90 + hash(i) * 180, hp.y - 40 + hash(i + 9) * 150, 22 + hash(i + 4) * 26, 0, 7); c.fill(); }
  c.restore();
}
// a floating music note (drawn, not a font glyph)
function note(c, x, y, k) {
  c.save(); c.translate(x, y); c.rotate(-0.2 + k * 0.2);
  oval(c, 0, 0, 16, 12, '#ffe600', { w: 4, n: 8, rot: -0.4 });
  stroke(c, [[14, -4], [14, -62]], 5); stroke(c, [[14, -62], [34, -48], [36, -30]], 5);
  c.restore();
}
const tvSt = (t, o = {}) => ({ t, screen: 'game', antL: -0.55, antR: 0.5, ...o });

// 1. HOOK, close: the cartridge. A deep breath… FWOOO. The dust blasts straight back into his face. Muffin coughs.
const s01 = {
  name: '01 blow the cartridge', dur: 4.5,
  cues: [[0.15, 'inhale', { gain: 0.8 }], [1.35, 'blow', { gain: 1.0 }], [1.45, 'poof', { gain: 0.9 }], [2.4, 'cough_cat', { gain: 0.8 }], [3.2, 'blink', { gain: 0.9 }], [3.6, 'blink', { gain: 0.9 }]],
  draw(ctx, t) {
    const inh = K(t, [[0.1, 0], [1.3, 1, 'in']]), blow = t > 1.35 && t < 2.0;
    let P = pose({ x: 560, y: F, s: 1, face: blow ? { ...EXPR.blow, puff: 0.4, eye: 1.1 } : t < 1.35 ? { ...EXPR.blow, puff: inh, eye: 1 + inh * 0.15, browL: inh, browR: inh } : { ...EXPR.annoyed, blink: win(t, 3.2, 3.32, 0.02) + win(t, 3.6, 3.72, 0.02), mouth: 'flat', eye: 1.15 },
      lean: -inh * 0.04 + (blow ? 0.05 : 0), chest: inh * 4 });
    const hp = headPos(P), cx = hp.x + 4, cy = hp.y + 150;
    P = pose(P, { armL: { to: toTorso(P, cx - 62, cy + 30), hand: 'fist' }, armR: { to: toTorso(P, cx + 62, cy + 30), hand: 'fist' } });
    const cam = { x: 600, y: K(t, [[0, 1420], [4.5, 1400]]), z: K(t, [[0, 2.05], [4.5, 2.2]]) };
    const sh = shake(t, 10 * win(t, 1.35, 1.7, 0.05)); cam.sx = sh[0]; cam.sy = sh[1];
    shot(ctx, cam, { t }, t, (c) => {
      D(c, P, t, 'noarms'); drawCart(c, cx, cy, Math.PI, 0.85, t < 1.35 ? 1 : 0); D(c, P, t, 'arms');
      dustFace(c, hp, K(t, [[1.4, 0], [1.6, 1]]));
      drawMuffin(c, { x: 820, y: F, s: 0.55, mode: 'sit', eyes: t > 2.3 && t < 2.8 ? 'sleep' : 'half', look: -0.6, ear: t > 1.4 && t < 2.2 ? 1 : 0, paw: win(t, 2.3, 2.9, 0.1) }, t);
    }, (c) => { if (t > 1.35) puff(c, cx, cy - 90, t - 1.35, 1.5, '#d9d0bd'); if (t > 2.35) puff(c, 870, F - 140, t - 2.35, 0.5, '#d9d0bd'); });
  },
};

// 2. WIDE: the box of old things, the old telly. In goes the cartridge: static. Out, blow, in again: it WORKS.
const s02 = {
  name: '02 it works', dur: 6.0,
  cues: [[0.5, 'clunk', { gain: 0.7 }], [0.9, 'tv_on', { gain: 0.6 }], [1.0, 'static', { gain: 0.35 }], [1.9, 'click', { gain: 0.6 }], [2.3, 'blow', { gain: 0.6 }], [2.9, 'clunk', { gain: 0.7 }],
    [3.2, 'chip_start', { gain: 0.6 }], [3.9, 'jump', { gain: 0.5 }], [4.0, 'chuckle', { gain: 0.6 }]],
  draw(ctx, t) {
    const ins = K(t, [[0, 0], [0.5, 1, 'in'], [1.8, 1], [2.0, 0, 'out'], [2.6, 0], [2.9, 1, 'in']]);
    const crouch = t < 3.4 ? 70 : K(t, [[3.4, 70], [3.6, 0]]);
    const hopY = -Math.sin(clamp((t - 3.8) / 0.45) * Math.PI) * 120;
    let P = pose({ x: 600, y: F + hopY, s: 1, crouch, turn: 0.35, face: t < 1.0 ? { ...EXPR.determined, lookX: 0.6, lookY: 0.5 } : t < 3.2 ? { ...EXPR.annoyed, lookX: 0.8, lookY: 0 } : { ...EXPR.happy, lookX: 0.3 } });
    const hold = t < 3.3;
    const cy = CON[1] - 110 * 0.9 - 70 * 0.9 + ins * 63, blowUp = t > 2.0 && t < 2.6;
    const [hx, hy] = blowUp ? [headPos(P).x + 40, headPos(P).y + 130] : [CON[0], cy + 40];
    P = pose(P, hold ? { armR: { to: toTorso(P, hx + 30, hy), hand: 'fist' }, armL: { to: toTorso(P, hx - 30, hy), hand: 'fist' } }
      : { armL: { a: 2.7, b: 0.2, hand: 'fist' }, armR: { a: 2.7, b: 0.2, hand: 'fist' } });
    const screen = t < 1.0 ? 'off' : t < 3.2 ? 'static' : 'game';
    shot(ctx, { x: 820, y: 1380, z: 1.18 }, { t }, t, (c) => {
      drawTV(c, TVX, F, 1, tvSt(t, { screen }));
      drawConsole(c, CON[0], CON[1], 0.9, blowUp ? null : ins, t > 0.5 && !blowUp ? 1 : 0);
      if (blowUp) drawCart(c, hx, hy, 0, 0.72);
      D(c, P, t);
      drawMuffin(c, { x: 340, y: F + 40, s: 0.55, mode: 'loaf', eyes: 'half', look: 0.6 }, t);
    }, (c) => { if (blowUp) puff(c, hx, hy - 60, t - 2.2, 0.5, '#d9d0bd'); if (t > 3.2 && t < 3.6) bang(c, TVX - 40, F - 320, t - 3.2, 0.5); });
  },
};

// 3. The picture goes to static. SMACK — back. Static. SMACK — back. Static. The big one: the TV jumps… the picture
// comes back upside down. He tilts his head. Fine.
const SM = [1.0, 2.6, 4.3];
const s03 = {
  name: '03 smack the telly', dur: 6.5,
  cues: [[0.6, 'static', { gain: 0.35 }], [1.0, 'slap', { gain: 0.9 }], [2.2, 'static', { gain: 0.35 }], [2.6, 'slap', { gain: 1.0 }], [3.6, 'static', { gain: 0.35 }], [3.8, 'huff', { gain: 0.7 }],
    [4.3, 'thump', { gain: 1.0 }], [4.35, 'boing', { gain: 0.5 }], [5.3, 'hmm', { gain: 0.6 }]],
  draw(ctx, t) {
    const statics = [[0.6, 1.0], [2.2, 2.6], [3.6, 4.3]];
    const isStatic = statics.some(([a, b]) => t > a && t < b);
    const wind = K(t, [[3.7, 0], [4.15, 1, 'out'], [4.3, -0.3, 'in'], [4.7, 0]]);
    const hit = (t0) => win(t, t0 - 0.15, t0 + 0.1, 0.06);
    const sw = Math.max(hit(SM[0]), hit(SM[1]));
    const jump = SM.reduce((v, t0, i) => v + Math.max(0, Math.sin(clamp((t - t0) / 0.35) * Math.PI)) * (i === 2 ? 70 : 18), 0);
    const P = pose({ x: 560, y: F, s: 1, turn: 0.3, lean: -wind * 0.12,
      head: { tilt: t > 5.0 ? K(t, [[5.0, 0], [5.4, 0.9, 'back']]) : 0 },
      face: t < 3.6 ? { ...EXPR.annoyed, lookX: 0.8 } : t < 4.6 ? { ...EXPR.determined, mouth: 'grit', lookX: 0.8 } : t < 5.0 ? { ...EXPR.shock, lookX: 0.8 } : { ...EXPR.calm, lookX: 0.8, mouth: 'smile' },
      armR: wind > 0.05 || t > 4.1 && t < 4.6 ? { a: lerp(1.6, 2.9, Math.max(0, wind)), b: -0.5, hand: 'open' } : { a: lerp(0.5, 1.6, sw), b: lerp(-0.4, 0.0, sw), hand: 'open', stretch: 1 + sw * 0.6 } });
    const cam = { x: 800, y: 1400, z: 1.45 }; const sh = shake(t, 12 * win(t, 4.3, 4.6, 0.04)); cam.sx = sh[0]; cam.sy = sh[1];
    shot(ctx, cam, { t }, t, (c) => {
      drawTV(c, TVX, F, 1, tvSt(t, { screen: isStatic ? 'static' : 'game', jump, flip: t > 4.3 }));
      drawConsole(c, CON[0] - 40, CON[1], 0.9, 1, 1);
      D(c, P, t);
    }, (c) => { for (const t0 of SM) bang(c, 790, 1380, t - t0, t0 === SM[2] ? 0.8 : 0.45); });
  },
};

// 4. Fuzzy picture. He tries the aerial: better… better… PERFECT — but only on tiptoe, one leg up, arm stretched to
// the ceiling. He lets go: fuzz. Back into the pose. He's stuck like that. Muffin strolls past, looks, keeps walking.
const s04 = {
  name: '04 the aerial pose', dur: 7.0,
  cues: [[0.3, 'static', { gain: 0.3 }], [0.9, 'creak', { gain: 0.5 }], [1.7, 'creak', { gain: 0.5 }], [2.4, 'ding', { gain: 0.6 }], [3.2, 'static', { gain: 0.35 }], [3.5, 'gasp', { gain: 0.6 }],
    [3.8, 'ding', { gain: 0.6 }], [4.5, 'patter', { gain: 0.4 }], [5.6, 'meow', { gain: 0.35 }], [6.2, 'sigh', { gain: 0.6 }]],
  draw(ctx, t) {
    const a = K(t, [[0.5, -0.55], [1.4, -0.9, 'inOut'], [2.3, -1.25, 'inOut']]);
    const letGo = t > 3.0 && t < 3.7;
    const clear = t > 2.3 && !letGo;
    const pose1 = clear ? 1 : K(t, [[1.4, 0], [2.3, 1]]);
    const st = tvSt(t, { screen: clear ? 'game' : 'fuzzy', antL: a });
    // draw the TV once (offscreen-free): we need the tip first, so compute it the same way drawTV does
    const tip = [TVX - 20 + Math.sin(a) * 230, F - 160 - 330 - Math.cos(a) * 230];
    let P = pose({ x: 640, y: F - pose1 * 14, s: 1, turn: 0.2, lean: pose1 * -0.12,
      feet: { L: [-38, 0], R: [38 + pose1 * 30, 0], liftR: pose1 * 90, tipL: pose1 * 0.6 },
      face: clear ? { ...EXPR.happy, mouth: 'grit', lookX: 0.6, lookY: 0.2, browL: 0.8, browR: 0.8 } : { ...EXPR.annoyed, lookX: 0.7, lookY: -0.2 },
      armL: { a: 1.8, b: -0.3, hand: 'open' } });
    P = pose(P, { armR: letGo ? { a: 0.6, b: -0.4, hand: 'open' } : { to: toTorso(P, tip[0], tip[1] + 10), hand: 'fist', stretch: 2.4 } });
    const mx = K(t, [[4.4, 300], [6.6, 1150, 'lin']]);
    shot(ctx, { x: 870, y: 1330, z: 1.2 }, { t }, t, (c) => {
      drawTV(c, TVX, F, 1, st);
      drawConsole(c, CON[0] - 40, CON[1], 0.9, 1, 1);
      D(c, P, t);
      if (t > 4.4) drawMuffin(c, { x: mx, y: F + 90, s: 0.55, mode: t > 5.3 && t < 5.9 ? 'sit' : 'walk', phase: t * 3, eyes: 'half', look: t > 5.3 && t < 5.9 ? -0.4 : 0.3 }, t);
    });
  },
};

// 5. The cassette, tape spilling out. A pencil in the reel and — twirl, twirl, faster, FASTER — wound back in. He gives
// it a blow, too (habit).
const s05 = {
  name: '05 the pencil trick', dur: 7.0,
  cues: [[0.4, 'rustle', { gain: 0.5 }], [1.0, 'click', { gain: 0.5 }], [1.4, 'tape_wind', { gain: 0.8 }], [4.6, 'zip', { gain: 0.7 }], [4.8, 'ding', { gain: 0.5 }], [5.6, 'blow', { gain: 0.5 }], [6.2, 'chuckle', { gain: 0.5 }]],
  draw(ctx, t) {
    // spin angle: speeds up from 1.4 s to a blur at 4 s, stops dead at 4.6
    const ang = t < 1.4 ? 0 : t < 4.6 ? Math.pow(t - 1.4, 2.2) * 5 : Math.pow(3.2, 2.2) * 5;
    const spill = clamp(1 - (t - 1.4) / 3.0);
    const blur = t > 3.0 && t < 4.6;
    let P = pose({ x: 560, y: F, s: 1, turn: 0.15, face: t < 4.6 ? { ...EXPR.determined, mouth: t > 3 ? 'grit' : 'flat', lookX: 0.6, lookY: 0.7 } : t < 5.5 ? { ...EXPR.happy, lookX: 0.6, lookY: 0.6 } : t < 6.0 ? { ...EXPR.blow, puff: 0.5, lookX: 0.5, lookY: 0.6 } : { ...EXPR.sly, lookX: -0.3 } });
    const hp = headPos(P);
    const wob = t > 1.4 && t < 4.6 ? 7 : 0;
    const hx = hp.x + 150 + Math.cos(ang) * wob, hy = hp.y + 140 + Math.sin(ang) * wob;
    P = pose(P, { armR: { to: toTorso(P, hx, hy), hand: 'fist' }, armL: { a: 0.9, b: 1.6, hand: 'mitt' } });
    const piv = [hx + 2, hy + 96], cs = 0.85;
    const a = -ang, cx = piv[0] + (Math.cos(a) * 34 - Math.sin(a) * 11) * cs, cy = piv[1] + (Math.sin(a) * 34 + Math.cos(a) * 11) * cs;
    shot(ctx, { x: 650, y: 1360, z: 2.0 }, { t }, t, (c) => {
      D(c, P, t, 'noarms');
      if (blur) { c.save(); c.globalAlpha = 0.35; for (let k = 1; k < 4; k++) { const b = a + k * 0.5; drawCassette(c, piv[0] + (Math.cos(b) * 34 - Math.sin(b) * 11) * cs, piv[1] + (Math.sin(b) * 34 + Math.cos(b) * 11) * cs, b, cs, 0, 0, t); } c.restore(); }
      drawCassette(c, cx, cy, a, cs, spill, ang * 0.3, t);
      drawPencil(c, hx + 2, hy + 10, 0, 0.8);
      D(c, P, t, 'arms');
    }, (c) => { if (blur) speedLines(c, piv[0], piv[1], t * 7, 0.8, 140); if (t > 5.6 && t < 6.1) puff(c, cx, cy, t - 5.6, 0.35, '#d9d0bd'); });
  },
};

// 6. In it goes, PLAY — the boombox kicks in and he dances (proper steps), Muffin's head bobs along.
const s06 = {
  name: '06 press play', dur: 6.0,
  cues: [[0.4, 'clunk', { gain: 0.6 }], [0.8, 'click', { gain: 0.9 }]],
  draw(ctx, t) {
    const beat = t > 0.9 ? Math.pow(Math.max(0, Math.cos((t - 0.9) * Math.PI * 2 * 1.9)), 6) : 0;
    const crouch = t < 1.0 ? K(t, [[0, 0], [0.4, 70], [1.0, 70]]) : 0;
    const dance = t > 1.2;
    const w = dance ? walk((t - 1.2) * 1.9, 30, 30) : { feet: { L: [-38, 0], R: [38, 0] }, bob: 0, lean: 0 };
    const sway = dance ? Math.sin((t - 1.2) * Math.PI * 1.9) : 0;
    const P = pose({ x: 640 + sway * 20, y: F, s: 1, crouch: crouch + (dance ? beat * 18 : 0), lean: sway * 0.08, feet: w.feet,
      head: { tilt: sway * 0.15, y: beat * 6 }, face: dance ? { ...EXPR.happy, blink: 0.5, sleepLids: false } : { ...EXPR.calm, lookX: -0.6, lookY: 0.8 },
      armL: dance ? { a: 1.4 + sway * 0.5, b: -1.6, hand: 'point' } : { a: 0.6, b: -0.3, hand: 'mitt' },
      armR: dance ? { a: 1.4 - sway * 0.5, b: -1.6, hand: 'point' } : { to: [-40, 60], hand: 'point' } });
    shot(ctx, { x: 620, y: 1420, z: 1.35 }, { t }, t, (c) => {
      drawBoombox(c, BOOM[0], BOOM[1] + 20, 0.75, beat, t < 0.4 ? 1 : 0);
      D(c, P, t);
      drawMuffin(c, { x: 920, y: F + 60, s: 0.55, mode: 'sit', eyes: 'half', look: -0.5, ear: beat }, t);
    }, (c) => { if (dance) for (let k = 0; k < 3; k++) { const a2 = ((t - 1.2) * 0.8 + k / 3) % 1; c.save(); c.globalAlpha = 1 - a2; note(c, BOOM[0] - 60 + k * 60, BOOM[1] - 240 - a2 * 220, k); c.restore(); } });
  },
};

// 7. The instant camera: SNAP (flash), Muffin's eyes like saucers. Out slides the photo — grey. He shakes it like mad.
// It develops: Muffin's exact same unimpressed face.
const s07 = {
  name: '07 shake the photo', dur: 6.5,
  cues: [[0.5, 'charge', { gain: 0.5 }], [1.1, 'shutter', { gain: 1.0 }], [1.3, 'pop_eyes', { gain: 0.6 }], [1.7, 'eject', { gain: 0.8 }], [2.6, 'shake_paper', { gain: 0.9 }], [4.6, 'ding', { gain: 0.6 }], [5.3, 'chuckle', { gain: 0.5 }]],
  draw(ctx, t) {
    const flash = win(t, 1.1, 1.3, 0.03);
    const shakeA = t > 2.5 && t < 4.5 ? Math.sin(t * 38) : 0;
    const ej = clamp((t - 1.7) / 0.6);
    let P = pose({ x: 520, y: F, s: 1, turn: 0.3, face: t < 2.4 ? { ...EXPR.sly, lookX: 0.7, squint: 0.5, blinkL: t < 1.3 ? 1 : 0 } : t < 4.5 ? { ...EXPR.determined, mouth: 'grit', lookX: 0.4, lookY: 0.2 } : { ...EXPR.happy, lookX: -0.2 } });
    const hp = headPos(P);
    const cam0 = [hp.x + 100, hp.y + 20];
    P = pose(P, t < 2.4 ? { armL: { to: toTorso(P, cam0[0] - 40, cam0[1] + 50), hand: 'fist' }, armR: { to: toTorso(P, cam0[0] + 40, cam0[1] + 50), hand: 'fist' } }
      : { armL: { a: 0.6, b: -0.3, hand: 'mitt' }, armR: t < 4.5 ? { a: 2.2 + shakeA * 0.35, b: -0.9, hand: 'fist' } : { a: 1.9, b: -0.6, hand: 'fist' } });
    const showP = t > 4.5;
    shot(ctx, { x: 820, y: 1400, z: 1.3 }, { t }, t, (c) => {
      drawMuffin(c, { x: BOX[0] - 120, y: BOX[1], s: 0.6, mode: 'sit', eyes: t > 1.2 && t < 2.6 ? 'open' : 'half', look: -0.6, ear: t > 1.2 && t < 2.6 ? 1 : 0 }, t);
      if (t < 2.4) {
        D(c, P, t, 'noarms'); drawCamera(c, cam0[0], cam0[1], 0, 0.9, flash);
        if (ej > 0) drawPhoto(c, cam0[0] + 10, cam0[1] + 54 + ej * 70, 0, 0.6, 0, t);
        D(c, P, t, 'arms');
      } else {
        const Pp = pose(P, { armR: { ...P.armR, holdFront: (cc, side) => { cc.rotate(-1.2 + shakeA * 0.2); drawPhoto(cc, 40, -20, 0, 0.7, clamp((t - 3.0) / 1.5), t); } } });
        D(c, Pp, t);
        if (!showP) drawCamera(c, hp.x - 20, F - 40, 0, 0.7, 0);
      }
    }, (c) => {
      if (t > 2.5 && t < 4.5) { speedLines(c, hp.x + 160, hp.y - 60, Math.PI * 0.5, 0.9, 90); }
      if (showP) { const k = E.out(clamp((t - 4.5) / 0.4)); drawPhoto(c, lerp(hp.x + 150, 820, k), lerp(hp.y - 40, 1250, k), lerp(-0.4, 0.05, k), lerp(0.7, 2.1, k), 1, t); }
    });
    wash(ctx, '#ffffff', flash * 0.85, 'source-over');
  },
};

// 8. All of it at once: aerial in one hand, photo in the other, a foot on the boombox, game on, music up… the bulb
// flickers. POP. The TV squeezes to a dot. Darkness.
const s08 = {
  name: '08 the fuse', dur: 6.0,
  cues: [[0.2, 'click', { gain: 0.5 }], [2.4, 'flicker', { gain: 0.7 }], [3.1, 'fuse', { gain: 1.0 }], [3.2, 'power_down', { gain: 0.8 }], [4.4, 'gulp', { gain: 0.8 }]],
  draw(ctx, t) {
    const on = t < 3.1;
    const flick = t > 2.4 && t < 3.1 ? (Math.sin(t * 60) > 0.2 ? 1 : 0.25) : on ? 1 : 0;
    const beat = on ? Math.pow(Math.max(0, Math.cos(t * Math.PI * 2 * 1.9)), 6) : 0;
    const a = -1.25, tip = [TVX - 20 + Math.sin(a) * 230, F - 160 - 330 - Math.cos(a) * 230];
    let P = pose({ x: 640, y: F - 14, s: 1, turn: 0.2, lean: -0.12, crouch: on ? beat * 10 : 0,
      feet: { L: [-38, 0], R: [-110, -40], liftR: 60, tipL: 0.6 },
      face: on ? { ...EXPR.happy, mouth: 'grin', lookX: 0.5 } : t < 3.6 ? { ...EXPR.shock, eye: 1.3 } : { ...EXPR.worry, lookX: -0.5, lookY: -0.6, eye: 1.2 } });
    P = pose(P, { armR: { to: toTorso(P, tip[0], tip[1] + 10), hand: 'fist', stretch: 2.4 },
      armL: { a: 2.3 + (on ? Math.sin(t * 34) * 0.3 : 0), b: -0.8, hand: 'fist', holdFront: (cc) => { cc.rotate(1.2); drawPhoto(cc, -40, -20, 0, 0.6, 1, t); } } });
    const col = clamp((t - 3.1) / 0.8);
    const L = on ? LAMP : DARK;
    shot(ctx, { x: 700, y: 1330, z: 1.12 }, { t, L, power: flick, swing: on ? 0 : Math.sin((t - 3.1) * 4) * Math.exp(-(t - 3.1)) * 0.6 }, t, (c) => {
      drawTV(c, TVX, F, 1, tvSt(t, { screen: on ? 'game' : 'off', antL: a, collapse: on ? 0 : Math.max(0.001, col) }));
      drawConsole(c, CON[0] + 80, CON[1], 0.9, 1, on ? 1 : 0);
      drawBoombox(c, 490, F + 30, 0.6, beat, 0);
      D(c, P, t);
    }, (c) => { if (!on && col < 1) { c.save(); c.globalCompositeOperation = 'screen'; glow(c, TVX - 40, F - 320, 200, 'rgba(200,220,255,0.6)', 1 - col); c.restore(); } if (t > 3.1) bang(c, AT.BULB.x, AT.BULB.y, t - 3.1, 0.6); });
  },
};

// 9. Dark. Then a soft blue glow on the floor: Muffin, lying on a tablet, scrolling. Doddle looks. Sighs. Lies down next
// to her to watch too. Iris out on the two faces in the glow.
const s09 = {
  name: '09 the tablet', dur: 6.5,
  cues: [[0.8, 'tablet_on', { gain: 0.6 }], [1.6, 'tap', { gain: 0.5 }], [2.2, 'tap', { gain: 0.5 }], [3.0, 'sigh', { gain: 0.8 }], [3.6, 'thud', { gain: 0.4 }], [4.2, 'purr', { gain: 0.5 }], [5.6, 'tap', { gain: 0.4 }]],
  draw(ctx, t) {
    const on = t > 0.8;
    const tab = [760, F + 120];
    const lie = K(t, [[3.2, 0], [3.7, 1, 'inOut']]);
    const Pd = pose({ x: lerp(450, 170, lie), y: F + 40 + lie * 30, s: 1, rot: lie * 1.5, turn: 0.4 * (1 - lie), shadow: lie < 0.5,
      face: lie < 0.5 ? { ...EXPR.annoyed, lookX: 0.8, lookY: 0.6, blink: t > 3.0 ? 0.5 : 0 } : { ...EXPR.calm, lookX: 0.6, lookY: 0.7, eye: 1.05 },
      armL: { a: 0.4 + lie * 0.6, b: -0.3, hand: 'mitt' }, armR: { a: 0.4 + lie * 0.8, b: -0.6, hand: 'mitt' } });
    const cam = { x: K(t, [[0, 620], [6.5, 660]]), y: K(t, [[0, 1600], [6.5, 1700]]), z: K(t, [[0, 1.35], [6.5, 1.75]]) };
    tinted(ctx, lightTint(DARK), (c) => camera(c, cam, () => {
      AT.base(c, { power: 0 }, t);
      D(c, Pd, t);
      drawMuffin(c, { x: tab[0] + 10, y: tab[1] - 10, s: 0.75, mode: 'loaf', eyes: 'half', look: 0.2, paw: win(t, 1.5, 1.7, 0.05) + win(t, 2.1, 2.3, 0.05) + win(t, 5.5, 5.7, 0.05) }, t);
    }));
    camera(ctx, cam, () => {
      AT.lights(ctx, { power: 0 }, t);
      if (on) {
        ctx.save(); ctx.globalCompositeOperation = 'screen';
        glow(ctx, tab[0], tab[1] - 40, 520, 'rgba(120,180,255,0.55)', clamp((t - 0.8) / 0.4), 0.05); ctx.restore();
      }
      drawTablet(ctx, tab[0] + 10, tab[1] + 40, 0, 0.9, on ? 1 : 0, t);
    });
    vignette(ctx, 0.5);
    const r = K(t, [[5.2, 1400], [5.9, 260, 'out3'], [6.2, 260], [6.5, 0, 'in']]);
    if (t > 5.2) iris(ctx, (tab[0] - 60 - cam.x) * cam.z + W / 2, (tab[1] - 70 - cam.y) * cam.z + H / 2, r);
  },
};

export const SHOTS = [s01, s02, s03, s04, s05, s06, s07, s08, s09];
export const MUSIC = [
  // the pixel game's tune: it stops every time the picture goes to static
  { kind: 'chip', t0: 8.2, t1: 11.1, gain: 0.8 }, { kind: 'chip', t0: 11.5, t1: 12.7, gain: 0.8 }, { kind: 'chip', t0: 13.1, t1: 14.1, gain: 0.8 },
  { kind: 'chip', t0: 14.9, t1: 17.0, gain: 0.8 },
  { kind: 'tiptoe', t0: 17.4, t1: 19.3 },                       // fiddling with the aerial
  { kind: 'chip', t0: 19.3, t1: 20.0, gain: 0.8 }, { kind: 'chip', t0: 20.7, t1: 24.0, gain: 0.8 },
  { kind: 'groove', t0: 31.8, t1: 37.0 },                       // the boombox
  { kind: 'groove', t0: 43.6, t1: 46.6 },                       // everything at once… cut dead by the fuse
  { kind: 'lullaby', t0: 50.4, t1: 56.0 },                      // the tablet glow
];
export const AMBIENCE = [{ kind: 'crickets', t0: 0, t1: 56.5, gain: 0.03 }];
