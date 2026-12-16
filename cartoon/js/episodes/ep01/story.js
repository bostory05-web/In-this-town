// MR. DODDLE — Episode 1: "TOO BRIGHT TO SLEEP"
// The full moon shines on Mr. Doddle's pillow. He hides, shuts the (tiny) curtains, climbs onto the roof with a
// butterfly net, tries to blow it out, and finally traps its reflection in his watering pail. Perfect darkness,
// perfect sleep… until the sun comes up.
//
// Each shot: { name, dur, cues: [[localTime, sound, {gain, pan}]], draw(ctx, lt) }.  Times are seconds at 30 fps.
import { drawDoddle, pose, EXPR, walk, headPos, toTorso } from '../../characters/doddle.js';
import { drawMuffin } from '../../characters/muffin.js';
import { drawPail, drawLid, drawNet, drawTub, drawVeil } from '../../props/props.js';
import * as BR from '../../sets/bedroom.js';
import * as EX from '../../sets/exterior.js';
import * as RF from '../../sets/rooftop.js';
import { lightTint, drawMoon, drawStars, drawSky, drawCloud } from '../../sets/sky.js';
import { camera, tinted, vignette, iris, flash, shake, wash, W, H } from '../../core/film.js';
import { K, S, E, clamp, lerp, autoBlink, noise, win, hash } from '../../core/util.js';
import { oval, stroke, blob, glow } from '../../core/ink.js';

export const FPS = 30;
const NIGHT = { night: 1, dark: 0, dawn: 0 };

// ---------- shared helpers ----------
const breathe = (t, a = 1) => Math.sin(t * 2.1) * a;
function bedroomShot(ctx, cam, st, t, chars, over) {
  tinted(ctx, lightTint(st.L), (c) => camera(c, cam, () => {
    BR.base(c, st, t);
    chars && chars(c);
    BR.quilt(c, st, t);
    over && over(c);
  }));
  camera(ctx, cam, () => BR.lights(ctx, st, t));
}
// Mr. Doddle lying in bed (seen from the foot of the bed): body under the quilt, hands resting on top.
function bedDoddle(o) {
  return pose({ x: 1000, y: 1652, s: 1, legsHidden: true, shadow: false,
    armL: { to: [-58, -78], hand: 'mitt', ha: 0.4 }, armR: { to: [58, -78], hand: 'mitt', ha: 0.4 } }, o);
}
function drawBedDoddle(c, P, t, which) { drawDoddle(c, { ...P, part: which }, t); }
function twitchAt(t, times) { let v = 0; for (const a of times) { const d = t - a; if (d >= 0 && d < 0.18) v = Math.max(v, Math.sin(d / 0.18 * Math.PI * 3) > 0 ? 0.55 : 0.1); } return v; }

// ===================================================================================================
// SHOT 1 — BED, close. The moonbeam slides across the dark room onto his sleeping face… eyes SNAP open.
// ===================================================================================================
const s1 = {
  name: '01 moonbeam wakes him', dur: 3.6,
  cues: [[0.15, 'shimmer', { gain: 0.6 }], [0.98, 'pop_eyes', { gain: 0.9 }], [1.02, 'hit', { gain: 0.7 }], [2.55, 'huff', { gain: 0.7 }]],
  draw(ctx, lt) {
    const t = lt;
    const beamX = K(t, [[0, 640], [0.95, 1000, 'out3']]);
    const snap = t >= 1.0;
    const F = snap
      ? { ...EXPR.shock, mouth: t < 1.6 ? 'o' : 'frown', open: K(t, [[1.0, 0.1], [1.15, 0.35], [1.6, 0.0]]),
          eye: K(t, [[1.0, 1.0], [1.08, 1.4, 'back'], [1.6, 1.3], [1.9, 1.0]]), pupil: K(t, [[1.0, 0.9], [1.1, 0.4], [1.6, 0.45], [1.9, 0.9]]) + Math.sin(t * 60) * 0.04 * win(t, 1.1, 1.6),
          browL: K(t, [[1.0, 0], [1.1, 1.3], [1.6, 1.1], [2.0, -0.5]]), browR: K(t, [[1.0, 0], [1.1, 1.3], [1.6, 1.1], [2.0, -0.6]]),
          browAng: K(t, [[1.6, 0], [2.0, 0.7]]), squint: K(t, [[1.6, 0], [2.0, 0.55]]),
          lookX: K(t, [[1.9, 0], [2.4, -0.9]]), lookY: K(t, [[1.9, 0], [2.4, -0.2]]), blink: autoBlink(t + 3, 1) * (t > 2.4 ? 1 : 0),
          tash: win(t, 2.55, 2.9, 0.08) * 0.6 }
      : { ...EXPR.sleep, mouth: t < 0.6 ? 'smile' : 'wavy', browAng: K(t, [[0.55, 0], [0.95, -0.4]]), browL: K(t, [[0.55, -0.2], [0.95, 0.3]]), browR: K(t, [[0.55, -0.2], [0.95, 0.3]]) };
    const P = bedDoddle({ chest: breathe(t, 0.15) + 0.1, head: { tilt: K(t, [[1.9, 0.05], [2.4, -0.12]]), turn: K(t, [[1.9, 0], [2.4, -0.45]]),
      y: snap ? K(t, [[1.0, 0], [1.07, -18, 'out'], [1.4, -6]]) : breathe(t, 2) }, face: F,
      cap: { swing: snap ? K(t, [[1.0, 0], [1.1, 0.6], [1.5, -0.1, 'elastic'], [2, 0]]) : 0 } });
    const st = { L: NIGHT, beam: { x: beamX, y: 1240, a: 1, w: 330, h: 270 } };
    const cam = { x: 1000, y: K(t, [[0, 1360], [3.6, 1335]]), z: K(t, [[0, 1.82], [1.0, 1.9, 'inOut'], [1.06, 2.02, 'out'], [3.6, 2.08]]) };
    bedroomShot(ctx, cam, st, t, (c) => drawBedDoddle(c, P, t, 'noarms'), (c) => {
      drawBedDoddle(c, P, t, 'arms');
      drawMuffin(c, { x: 1010, y: 1720, s: 0.6, mode: 'curl', breathe: 1 }, t);
    });
    vignette(ctx, 0.45);
  },
};

// ===================================================================================================
// SHOT 2 — BED, medium. He rolls away: the beam slides after him. Rolls back: it follows again.
// He hides under the quilt… then sits bolt upright and glares at the window.
// ===================================================================================================
const s2 = {
  name: '02 the beam follows him', dur: 5.0,
  cues: [[0.25, 'rustle', { gain: 0.6 }], [0.95, 'zip', { gain: 0.6, pan: 0.2 }], [1.55, 'rustle', { gain: 0.6 }], [2.15, 'zip', { gain: 0.6, pan: -0.2 }],
    [2.65, 'rustle', { gain: 0.8 }], [3.55, 'spring', { gain: 0.8 }], [3.62, 'hit', { gain: 0.5 }], [4.3, 'huff', { gain: 0.8 }]],
  draw(ctx, lt) {
    const t = lt;
    // roll right (0.2-0.6), beam follows (0.9-1.2); roll left (1.5-1.9), beam follows (2.1-2.4); quilt over (2.6-3.0); sit up (3.5)
    const roll = K(t, [[0.2, 0], [0.6, 1, 'back'], [1.5, 1], [1.9, -1, 'back'], [2.6, -1], [2.9, 0]]);
    const lumpX = roll * 85;
    const sit = K(t, [[3.45, 0], [3.62, 1, 'back']]);
    const under = K(t, [[2.6, 0], [2.95, 1, 'out'], [3.45, 1], [3.55, 0, 'out']]);
    const beamX = K(t, [[0, 1000], [0.9, 1000], [1.2, 1085, 'back'], [2.1, 1085], [2.4, 915, 'back'], [3.0, 1000]]);
    const onFace = Math.abs(beamX - (1000 + lumpX)) < 60 && under < 0.5;
    const F = sit > 0.5
      ? { ...EXPR.grumpy, mouth: 'grit', lookX: K(t, [[3.7, 0], [3.9, -0.95]]), lookY: -0.3, browL: -0.8, browR: -0.8, browAng: 0.95, blink: autoBlink(t, 3), tash: win(t, 4.3, 4.6, 0.06) * 0.8 }
      : { ...EXPR.annoyed, squint: onFace ? 0.75 : 0.25, mouth: onFace ? 'frown' : 'flat', lookX: roll > 0.2 ? -0.6 : roll < -0.2 ? 0.6 : 0, lookY: -0.2,
          blink: onFace ? 0 : autoBlink(t, 2) };
    const P = bedDoddle({ x: 1000 + lumpX, y: 1652 - sit * 150, rot: roll * 0.2 * (1 - sit), chest: breathe(t, 0.15), face: F,
      head: { tilt: roll * 0.12 + sit * -0.05, turn: sit > 0.5 ? -0.55 : roll * -0.5, y: sit > 0.5 ? 0 : 0 },
      cap: { swing: K(t, [[3.45, 0], [3.6, 0.8], [4.1, -0.1, 'elastic']]) },
      armL: sit > 0.5 ? { a: 0.5, b: -1.9, hand: 'fist' } : { to: [-58, -78], hand: 'mitt' }, armR: sit > 0.5 ? { a: 0.5, b: -1.9, hand: 'fist' } : { to: [58, -78], hand: 'mitt' } });
    const st = { L: NIGHT, lumpX: lumpX * 0.6, beam: { x: beamX, y: 1260 - sit * 120, a: 1, w: 330, h: 270 }, quiltOver: under * (1 - sit), quiltY: BR.BED.quiltY + sit * 60 };
    const cam = { x: 980, y: 1440, z: K(t, [[0, 1.12], [5, 1.18]]) };
    const sh = shake(t, 6 * win(t, 3.5, 3.7, 0.05));
    cam.sx = sh[0]; cam.sy = sh[1];
    // Muffin rides the belly; when he sits up she slides down the quilt, still asleep
    const mx = 1010 + lumpX * 0.9 + sit * 190, my = 1720 + sit * 260;
    bedroomShot(ctx, cam, st, t, (c) => { if (under < 0.6) drawBedDoddle(c, P, t, 'noarms'); }, (c) => {
      if (under < 0.4 || sit > 0.5) drawBedDoddle(c, P, t, 'arms');
      drawMuffin(c, { x: mx, y: my, s: 0.6, mode: 'curl', flip: 1 }, t);
    });
    vignette(ctx, 0.42);
  },
};

// ===================================================================================================
// SHOT 3 — the WINDOW. He stomps over, jumps, yanks the curtains shut — they're tiny. The rail comes off
// the wall and the whole lot lands on his head.
// ===================================================================================================
const s3 = {
  name: '03 the tiny curtains', dur: 4.2,
  cues: [[0.05, 'step', { gain: 0.6 }], [0.3, 'step', { gain: 0.6 }], [0.55, 'step', { gain: 0.6 }], [0.95, 'jump', { gain: 0.7 }], [1.12, 'swish', { gain: 0.7 }],
    [1.45, 'thud', { gain: 0.6 }], [2.3, 'creak', { gain: 0.8 }], [2.55, 'pop', { gain: 0.8 }], [2.85, 'creak', { gain: 0.5 }], [3.15, 'clang', { gain: 0.9 }]],
  draw(ctx, lt) {
    const t = lt;
    const x = K(t, [[0, -40], [0.7, 380, 'lin']]);
    const ph = t * 1.9;
    const wk = t < 0.7 ? walk(ph, 22, 26) : { feet: {}, bob: 0, lean: 0 };
    const crouch = K(t, [[0.7, 0], [0.9, 28, 'out'], [1.0, -6, 'out'], [1.42, 0], [1.5, 30, 'out'], [1.7, 0, 'back'], [3.15, 0], [3.25, 36, 'out'], [3.6, 0, 'back']]);
    const jumpY = K(t, [[0.9, 0], [1.15, -170, 'out'], [1.42, 0, 'in']]);
    const reach = win(t, 0.85, 1.4, 0.08);
    const pullArms = t > 1.1 && t < 1.45;
    const veil = t > 3.13;
    const F = veil ? { ...EXPR.annoyed, mouth: 'flat', squint: 0.2, browL: -0.2, browR: -0.2, lookX: 0.3, blink: autoBlink(t, 5) }
      : t > 2.4 ? { ...EXPR.worry, lookX: 0.3, lookY: -1, eye: 1.1, browL: 0.8, browR: 0.8 }
      : t > 1.45 ? { ...EXPR.annoyed, mouth: 'flat', lookX: 0.1, lookY: -0.8, blink: K(t, [[1.9, 0], [2.0, 1], [2.1, 0]]), squint: 0.3 }
      : { ...EXPR.determined, lookX: t < 0.7 ? 0.7 : 0, lookY: K(t, [[0.6, 0], [0.9, -1]]) };
    const P = pose({ x, y: 1860 + jumpY, s: 1.05, turn: t < 0.7 ? 0.55 : -0.15, lean: wk.lean || 0, crouch, bob: wk.bob || 0,
      feet: t < 0.7 ? wk.feet : { L: [-44, 0], R: [40, 0], liftL: jumpY < -10 ? 14 : 0, liftR: jumpY < -10 ? 14 : 0 },
      head: { turn: t < 0.7 ? 0.5 : -0.2, tilt: t > 2.4 && !veil ? -0.15 : 0 }, face: F,
      cap: { swing: K(t, [[0.9, 0], [1.15, -0.6], [1.5, 0.5], [1.9, 0, 'elastic']]) },
      armL: reach ? { a: lerp(0.4, 2.75, reach), b: lerp(-0.3, 0.05, reach), stretch: 1 + reach * 0.9, hand: pullArms ? 'fist' : 'open' }
        : veil ? { a: 0.5, b: -0.4, hand: 'mitt' } : (t < 0.7 ? { ...wk.armL, hand: 'fist' } : { a: 0.45, b: -0.5, hand: 'fist' }),
      armR: reach ? { a: lerp(0.4, 2.65, reach), b: lerp(-0.3, 0.1, reach), stretch: 1 + reach * 0.9, hand: pullArms ? 'fist' : 'open' }
        : veil ? { a: 0.5, b: -0.4, hand: 'mitt' } : (t < 0.7 ? { ...wk.armR, hand: 'fist' } : { a: 0.45, b: -0.5, hand: 'fist' }) });
    const pull = K(t, [[1.1, 0], [1.32, 1, 'out']]);
    const railUp = t < 2.5;
    const st = { L: NIGHT, curtain: pull, rail: railUp, curtainWave: win(t, 1.1, 1.8, 0.2),
      beam: { x: 470, y: 1500, a: 0.6, w: 300, h: 360 } };
    const cam = { x: 420, y: 1340, z: 1.2, sx: shake(t, 7 * win(t, 3.13, 3.3, 0.04))[0], sy: shake(t, 7 * win(t, 3.13, 3.3, 0.04))[1] };
    bedroomShot(ctx, cam, st, t, (c) => {
      drawDoddle(c, P, t);
      const hp = headPos(P);
      if (!railUp) {
        // the rail pivots off its right bracket, then falls (with its curtains) onto him
        const fall = K(t, [[2.5, 0], [2.85, 0.35, 'in'], [3.15, 1, 'in']]);
        const y = 720;
        const lx = 80, rx = 660;
        let ax, ay, bx, by;
        if (fall < 0.35) { const a = fall / 0.35 * 0.5; ax = lx; ay = y; bx = lx + Math.cos(a) * (rx - lx); by = y + Math.sin(a) * (rx - lx); }
        else { const k = (fall - 0.35) / 0.65; ax = lerp(lx, hp.x - 260, k); ay = lerp(y, hp.y - 50, k); bx = lerp(lx + Math.cos(0.5) * 580, hp.x + 250, k); by = lerp(y + Math.sin(0.5) * 580, hp.y + 80, k); }
        if (!veil) {
          // curtains hanging off the falling rail
          for (const f of [0.25, 0.75]) {
            const cx = lerp(ax, bx, f), cy = lerp(ay, by, f);
            blob(c, [[cx - 80, cy], [cx + 80, cy], [cx + 90, cy + 300], [cx - 90, cy + 300]], '#e0596a', { w: 5.5, tension: 0.6, shade: '#b03b52', sh: [12, 0] });
          }
        } else {
          drawVeil(c, hp.x, hp.y, 200 * hp.s, t, hp.tilt - 0.05);
        }
        stroke(c, [[ax, ay], [bx, by]], 18, { color: '#21181b' }); stroke(c, [[ax, ay], [bx, by]], 10, { color: '#b88a52', boil: 0 });
      }
    });
    vignette(ctx, 0.42);
  },
};

// ===================================================================================================
// SHOT 4 — FACE, close, under the curtain. He looks up at the moon. Decision. (eye glint)
// ===================================================================================================
const s4 = {
  name: '04 he decides', dur: 2.2,
  cues: [[0.55, 'blink', { gain: 0.4 }], [1.05, 'sting_determined', { gain: 0.9 }], [1.6, 'glint', { gain: 0.7 }], [1.85, 'swish', { gain: 0.4 }]],
  draw(ctx, lt) {
    const t = lt;
    const F = { ...EXPR.determined, mouth: t < 1.0 ? 'flat' : 'grit', lookX: K(t, [[0.6, 0], [1.0, -0.6]]), lookY: K(t, [[0.6, 0], [1.0, -0.9]]),
      squint: K(t, [[0.9, 0.15], [1.3, 0.5]]), browAng: K(t, [[0.9, 0.2], [1.2, 0.95]]), browL: K(t, [[0.9, 0], [1.2, -0.8]]), browR: K(t, [[0.9, 0], [1.2, -0.75]]),
      blink: K(t, [[0.5, 0], [0.56, 1], [0.66, 0]]) };
    const P = pose({ x: 380, y: 1860, s: 1.05, turn: -0.15, head: { turn: -0.3, tilt: K(t, [[0.6, 0], [1.0, -0.12]]) }, face: F, armL: { a: 0.5, b: -0.4 }, armR: { a: 0.5, b: -0.4 } });
    const hp = headPos(P);
    const off = K(t, [[1.8, 0], [2.2, 1, 'in']]); // he whips the curtain off at the end
    const st = { L: NIGHT, rail: false, beam: { x: hp.x - 20, y: hp.y + 20, a: 0.85, w: 300, h: 360 } };
    const cam = { x: hp.x + 10, y: hp.y + 40, z: K(t, [[0, 3.0], [2.2, 3.35, 'inOut']]) };
    bedroomShot(ctx, cam, st, t, (c) => {
      drawDoddle(c, P, t);
      c.save(); c.translate(off * 260, -off * 220); c.rotate(off * 0.6);
      drawVeil(c, hp.x, hp.y, 200 * hp.s, t, hp.tilt - 0.05);
      c.restore();
    });
    // the glint in his eye
    const g = win(t, 1.55, 1.85, 0.08);
    if (g > 0) camera(ctx, cam, () => {
      const ex = hp.x - 40, ey = hp.y - 20;
      ctx.save(); ctx.globalAlpha = g; ctx.fillStyle = '#fff'; const r = 16 * g;
      ctx.beginPath(); ctx.moveTo(ex, ey - r * 2); ctx.quadraticCurveTo(ex, ey, ex + r * 2, ey); ctx.quadraticCurveTo(ex, ey, ex, ey + r * 2); ctx.quadraticCurveTo(ex, ey, ex - r * 2, ey); ctx.quadraticCurveTo(ex, ey, ex, ey - r * 2); ctx.fill(); ctx.restore();
    });
    vignette(ctx, 0.5);
  },
};

// ===================================================================================================
// SHOT 5 — the COTTAGE at night (wide). The dormer bursts open; he climbs out with a butterfly net
// and creeps up the roof to the ridge. Muffin follows.
// ===================================================================================================
function exteriorShot(ctx, cam, st, t, chars) {
  const L = lightTint(st.L);
  camera(ctx, cam, () => EX.sky(ctx, st, t));
  tinted(ctx, L, (c) => camera(c, cam, () => EX.far(c, st, t)));
  camera(ctx, cam, () => EX.farLights(ctx, st, t));
  tinted(ctx, L, (c) => camera(c, cam, () => { EX.near(c, st, t); chars && chars(c); }));
  camera(ctx, cam, () => EX.lights(ctx, st, t));
}
const s5 = {
  name: '05 out onto the roof', dur: 4.0,
  cues: [[0.0, 'owl', { gain: 0.5 }], [0.6, 'window', { gain: 0.8 }], [1.0, 'creak', { gain: 0.4 }], [2.2, 'tile', { gain: 0.35 }], [2.7, 'hop', { gain: 0.4 }], [3.1, 'tile', { gain: 0.3 }]],
  draw(ctx, lt) {
    const t = lt;
    const D = EX.DORMER;
    const open = K(t, [[0.55, 0], [0.68, 1, 'back']]);
    // path: rises out of the window (0.8-1.5), steps onto the slope, tiptoes up to the ridge (1.5-3.4)
    const px = K(t, [[0.8, D.x], [1.5, D.x - 20], [3.4, 600, 'inOut']]);
    const py = K(t, [[0.8, D.y + 110], [1.5, D.y - 10, 'out'], [3.4, EX.RIDGE.y + 4, 'inOut']]);
    const vis = t > 0.75;
    const wk = walk(t * 2.2, 14, 16);
    const P = pose({ x: px, y: py, s: 0.27, turn: 0.15, feet: t > 1.5 && t < 3.4 ? wk.feet : {}, bob: t > 1.5 && t < 3.4 ? wk.bob : 0, crouch: t < 1.5 ? 20 : 0,
      face: { ...EXPR.determined, lookY: -0.8, lookX: -0.3 }, head: { turn: -0.2 },
      armL: { a: 1.6, b: 0.3, hand: 'open' },
      armR: { a: 2.2, b: 0.2, hand: 'fist', hold: (c) => { c.rotate(-2.2); drawNet(c, 330, Math.sin(t * 4) * 0.3, t); } } });
    const st = { L: NIGHT, dormerOpen: open };
    const cam = { x: 700, y: K(t, [[0, 1360], [4, 1400]]), z: K(t, [[0, 1.0], [4, 1.06]]) };
    exteriorShot(ctx, cam, st, t, (c) => {
      if (vis) {
        // hidden below the window sill while climbing out
        c.save();
        if (t < 1.5) { c.beginPath(); c.rect(0, 0, 1400, D.y + D.h / 2 + 18); c.clip(); }
        drawDoddle(c, P, t);
        c.restore();
      }
      if (t > 2.6) {
        const mx = K(t, [[2.6, D.x + 40], [4.0, 700]]), my = K(t, [[2.6, D.y + 30], [3.0, D.y - 30, 'out'], [4.0, EX.RIDGE.y + 30]]);
        drawMuffin(c, { x: mx, y: my, s: 0.17, mode: 'walk', phase: t * 2.5, flip: 1 }, t);
      }
    });
    vignette(ctx, 0.4);
  },
};

// ===================================================================================================
// SHOT 6 — ROOF, medium. Balancing on the ridge he swings the net at the moon: swish, swish, JUMP…
// wobble, windmill, saved. Muffin watches from the chimney.
// ===================================================================================================
function roofShot(ctx, cam, st, t, chars, front) {
  const L = lightTint(st.L);
  camera(ctx, cam, () => RF.sky(ctx, st, t));
  tinted(ctx, L, (c) => camera(c, cam, () => RF.far(c, st, t)));
  camera(ctx, cam, () => RF.farLights(ctx, st, t));
  tinted(ctx, L, (c) => camera(c, cam, () => { RF.near(c, st, t); chars && chars(c); }));
  camera(ctx, cam, () => { RF.lights(ctx, st, t); front && front(ctx); });
}
const s6 = {
  name: '06 the net', dur: 6.0,
  cues: [[0.85, 'swish', { gain: 0.6 }], [1.45, 'swish', { gain: 0.6 }], [2.05, 'jump', { gain: 0.6 }], [2.2, 'swish', { gain: 0.7 }], [2.75, 'thud', { gain: 0.5 }],
    [2.85, 'whistle_down', { gain: 0.6 }], [3.2, 'tile', { gain: 0.6 }], [3.55, 'whistle_up', { gain: 0.6 }], [4.5, 'phew', { gain: 0.7 }], [5.2, 'blink', { gain: 0.4 }]],
  draw(ctx, lt) {
    const t = lt;
    // u: 0 = net cocked back over his right shoulder, 1 = full swing up at the moon
    const u = K(t, [[0, 0.1], [0.8, 0], [1.05, 1, 'out'], [1.35, 0.95], [1.6, 0.55], [1.95, 0.55], [2.05, 0], [2.32, 1, 'out'], [2.75, 0.9]]);
    const jumpY = K(t, [[1.95, 0], [2.05, 20], [2.35, -150, 'out'], [2.72, 0, 'in']]);
    const wob = t > 2.75 && t < 4.4 ? Math.sin((t - 2.75) * 9) * K(t, [[2.75, 0.45], [4.4, 0]]) : 0;
    const windmill = t > 2.75 && t < 4.4 ? (t - 2.75) * 14 : 0;
    const peek = win(t, 1.55, 1.95, 0.08); // he looks up into the (empty) net
    const F = t < 2.75
      ? (peek > 0.5 ? { ...EXPR.sad, mouth: 'flat', lookX: -0.2, lookY: -1 } : { ...EXPR.determined, lookX: -0.7, lookY: -1 })
      : t < 4.4 ? { ...EXPR.shock, open: 0.4 + Math.sin(t * 20) * 0.2, lookX: Math.sin(t * 7) * 0.8, lookY: 0.4 }
      : t < 5.0 ? { ...EXPR.happy, mouth: 'smile', blink: K(t, [[4.45, 0], [4.55, 1], [4.7, 0]]), sweat: 1, browAng: -0.4 }
      : { ...EXPR.grumpy, lookX: -0.7, lookY: -1, blink: autoBlink(t, 8) };
    const flail = t > 2.75 && t < 4.4;
    const armWave = (k) => (flail ? { a: 1.6 + Math.sin(windmill + k) * 0.9, b: Math.sin(windmill * 1.3 + k) * 0.5, hand: 'open' } : null);
    const netTheta = flail ? Math.sin(windmill) * 1.3 : t > 4.4 ? 0.35 : lerp(0.85, -0.8, u);
    const netHold = (c, side, fa) => { c.rotate(-fa + netTheta); drawNet(c, 360, flail ? Math.sin(windmill) : (u - 0.5) * -1.2, t); };
    const P = pose({ x: 560, y: RF.RIDGE_Y - 8 + jumpY, s: 0.95, turn: -0.35, lean: wob - u * 0.06, crouch: K(t, [[1.9, 0], [2.05, 26], [2.25, -4], [2.72, 0], [2.8, 22], [3.0, 0]]),
      feet: { L: [-30, 0], R: [34, 0], liftR: wob > 0.1 ? 40 * wob : 0, liftL: wob < -0.1 ? -40 * wob : 0, tipL: t < 2 ? 1 : 0, tipR: t < 2 ? 1 : 0 },
      head: { turn: t < 2.75 ? -0.45 : 0, tilt: -wob * 0.5 }, face: F,
      cap: { swing: wob * 1.4 + Math.sin(t * 3) * 0.1 - u * 0.2 },
      armL: armWave(0) || (t > 4.4 && t < 5 ? { a: 2.9, b: 1.2, hand: 'open' } : { a: 1.5, b: 0.2, hand: 'open' }),
      armR: { ...(armWave(Math.PI) || (t > 4.4 ? { a: 0.7, b: -0.5 } : { a: lerp(0.9, 2.75, u), b: lerp(-0.7, 0.1, u) })), hand: 'fist', hold: netHold } });
    const st = { L: NIGHT };
    const cam = { x: 690, y: 1360, z: 1.3, sx: 0, sy: 0 };
    roofShot(ctx, cam, st, t, (c) => {
      drawPail(c, RF.PAIL.x, RF.PAIL.y, RF.PAIL.s, { water: false, t });
      drawMuffin(c, { x: 1010, y: RF.CHIM.top - 28, s: 0.5, mode: 'loaf', eyes: 'half', look: K(t, [[0, -0.6], [3, -0.9]]), blink: K(t, [[5.15, 0], [5.3, 1], [5.5, 1], [5.7, 0]]) }, t);
      drawDoddle(c, P, t);
    });
    vignette(ctx, 0.42);
  },
};

// ===================================================================================================
// SHOT 7 — the BIG BLOW: a huge breath, cheeks like balloons… he blows at the moon like a birthday candle.
// SHOT 7b — the moon: a wisp of cloud drifts by. Nothing else happens. A star twinkles.
// ===================================================================================================
const s7 = {
  name: '07 blow it out', dur: 2.4,
  cues: [[0.05, 'inhale', { gain: 0.8 }], [1.05, 'blow', { gain: 0.9 }]],
  draw(ctx, lt) {
    const t = lt;
    const inh = K(t, [[0, 0], [0.95, 1, 'out']]);
    const blowing = t > 1.0;
    const F = blowing ? { ...EXPR.blow, puff: K(t, [[1.0, 1.1], [2.2, 0.55]]), tash: 1, eye: 1.1, lookX: -0.6, lookY: -0.8, browL: 0.8, browR: 0.8 }
      : { ...EXPR.idea, mouth: 'puff', puff: inh * 0.9, eye: 1 + inh * 0.25, browL: inh, browR: inh, lookX: -0.6, lookY: -0.9 };
    const P = pose({ x: 560, y: RF.RIDGE_Y - 8, s: 0.95, turn: -0.3, chest: inh * (blowing ? K(t, [[1.0, 1], [2.2, 0.1]]) : 1) * 1.2,
      head: { turn: -0.45, tilt: K(t, [[0, 0], [0.95, -0.15], [1.05, 0.08], [2.2, 0.05]]), y: -inh * 10 },
      lean: K(t, [[0, 0], [0.95, 0.12], [1.05, -0.18], [2.4, -0.1]]), face: F,
      cap: { swing: blowing ? -0.6 + Math.sin(t * 30) * 0.08 : 0 },
      armL: { a: K(t, [[0, 1.0], [0.95, 1.6]]), b: K(t, [[0, -0.6], [0.95, -1.4]]), hand: 'fist' }, armR: { a: K(t, [[0, 1.0], [0.95, 1.6]]), b: K(t, [[0, -0.6], [0.95, -1.4]]), hand: 'fist' } });
    const st = { L: NIGHT };
    const hp = headPos(P);
    const cam = { x: hp.x - 40, y: hp.y + 70, z: K(t, [[0, 2.2], [1.0, 2.45, 'inOut'], [1.06, 2.3, 'out'], [2.4, 2.28]]) };
    const sh = shake(t, 3 * win(t, 1.05, 2.2, 0.1), 12); cam.sx = sh[0]; cam.sy = sh[1];
    roofShot(ctx, cam, st, t, (c) => drawDoddle(c, P, t), (c) => {
      if (blowing) { // breath streaks toward the moon
        c.save(); c.globalAlpha = 0.6 * K(t, [[1.0, 0], [1.15, 1], [2.2, 0.3]]);
        for (let i = 0; i < 5; i++) {
          const ph = ((t - 1) * 2.2 + i / 5) % 1;
          const sx = hp.x - 50 - ph * 360, sy = hp.y + 60 - ph * 260 + (i - 2) * 26;
          stroke(c, [[sx, sy], [sx - 70, sy - 46]], 7, { color: '#eef3ff' });
        }
        c.restore();
      }
    });
    vignette(ctx, 0.5);
  },
};
const s7b = {
  name: '07b the moon does not care', dur: 1.6,
  cues: [[0.1, 'wind_soft', { gain: 0.35 }], [1.05, 'twinkle', { gain: 0.6 }]],
  draw(ctx, lt) {
    const t = lt;
    const st = { L: NIGHT };
    const cam = { x: RF.MOON.x + 20, y: RF.MOON.y + 40, z: 2.1 };
    camera(ctx, cam, () => {
      RF.sky(ctx, st, t + 10);
      drawCloud(ctx, K(t, [[0, 60], [1.6, 600]]), RF.MOON.y + 150 - t * 40, 0.9, '#d4dcf8', K(t, [[0, 0.9], [1.4, 0.0]]));
      ctx.save(); ctx.globalCompositeOperation = 'screen'; glow(ctx, RF.MOON.x, RF.MOON.y, RF.MOON.r * 3, 'rgba(120,150,255,0.3)', 1, 0.3); ctx.restore();
      const g = win(t, 1.0, 1.4, 0.1);
      if (g) { ctx.save(); ctx.globalAlpha = g; ctx.fillStyle = '#fff6d0'; const x = RF.MOON.x + 230, y = RF.MOON.y - 170, r = 14;
        ctx.beginPath(); ctx.moveTo(x, y - r * 2); ctx.quadraticCurveTo(x, y, x + r * 2, y); ctx.quadraticCurveTo(x, y, x, y + r * 2); ctx.quadraticCurveTo(x, y, x - r * 2, y); ctx.quadraticCurveTo(x, y, x, y - r * 2); ctx.fill(); ctx.restore(); }
    });
    vignette(ctx, 0.45);
  },
};

// ===================================================================================================
// SHOT 8 — ROOF. He slumps onto the ridge, chin in hands, a long sigh. Muffin taps the watering pail:
// clink… ripples… the MOON is in the water. His brows shoot up. IDEA.
// ===================================================================================================
const s8 = {
  name: '08 the moon in the pail', dur: 4.5,
  cues: [[0.15, 'sigh', { gain: 0.8 }], [0.4, 'thud', { gain: 0.35 }], [1.1, 'hop', { gain: 0.5 }], [2.0, 'clink', { gain: 0.8 }], [2.1, 'ripple', { gain: 0.5 }], [3.0, 'ding', { gain: 0.9 }]],
  draw(ctx, lt) {
    const t = lt;
    const sit = K(t, [[0, 0], [0.5, 1, 'out']]);
    const look = K(t, [[2.3, 0], [2.6, 1]]);
    const idea = t > 2.95;
    const F = idea ? { ...EXPR.idea, eye: K(t, [[2.95, 1.0], [3.05, 1.3, 'back'], [4.5, 1.2]]), pupil: 1.3, lookX: 0.9, lookY: 0.5, browL: 1.3, browR: 1.3, mouth: 'grin', open: 0.3 }
      : look > 0.5 ? { ...EXPR.calm, mouth: 'flat', lookX: 0.9, lookY: 0.5, squint: 0.1 }
      : { ...EXPR.sad, lookX: K(t, [[1.6, 0], [2.05, 0.6]]), lookY: 0.4, tash: win(t, 0.15, 1.2, 0.2) * 0.3, blink: autoBlink(t, 6) };
    // sitting: hips come down onto the ridge, knees flop outward, chin in hands
    let P = pose({ x: 600, y: RF.RIDGE_Y - 8 + sit * 104, s: 0.95, turn: 0.15 + look * 0.3, lean: sit * 0.12 * (1 - look),
      feet: { L: [lerp(-38, -96, sit), -sit * 40], R: [lerp(38, 96, sit), -sit * 40] },
      head: { turn: look * 0.5, tilt: K(t, [[0.2, 0], [1.0, 0.16], [2.3, 0.16], [2.6, 0], [3.0, -0.1]]), y: K(t, [[0.2, 0], [1.0, 14], [2.3, 14], [2.6, 0]]) },
      face: F, cap: { swing: idea ? K(t, [[2.95, 0.8], [3.6, 0, 'elastic']]) : 0, droop: 0.3 } });
    const chin = win(t, 0.35, 2.35, 0.3);
    P = pose(P, {
      armL: idea ? { a: 2.6, b: 0.6, hand: 'point' } : chin > 0.01 ? { to: [lerp(-90, -42, chin), lerp(-60, -196, chin)], hand: 'mitt', ha: -1.2 } : { a: 0.45, b: -0.4, hand: 'mitt' },
      armR: idea ? { a: 0.5, b: -0.8, hand: 'fist' } : chin > 0.01 ? { to: [lerp(90, 42, chin), lerp(-60, -196, chin)], hand: 'mitt', ha: -1.2 } : { a: 0.45, b: -0.4, hand: 'mitt' } });
    const mx = K(t, [[0.9, 1010], [1.5, 960, 'out']]), my = K(t, [[0.9, RF.CHIM.top - 28], [1.2, RF.CHIM.top - 160, 'out'], [1.5, RF.RIDGE_Y + 6, 'in']]);
    const st = { L: NIGHT };
    const cam = { x: K(t, [[0, 700], [2.4, 700], [3.2, 740, 'inOut']]), y: K(t, [[0, 1380], [2.4, 1380], [3.2, 1440, 'inOut']]), z: K(t, [[0, 1.3], [2.4, 1.34], [3.2, 1.6, 'inOut'], [4.5, 1.64]]) };
    const ripple = win(t, 2.0, 4.5, 0.05);
    roofShot(ctx, cam, st, t, (c) => {
      drawDoddle(c, P, t);
      drawPail(c, RF.PAIL.x, RF.PAIL.y, RF.PAIL.s, { moon: K(t, [[2.0, 0.25], [2.6, 1]]), ripple: 1 + ripple * 2, t });
      drawMuffin(c, t < 1.5 ? { x: mx, y: my, s: 0.5, mode: 'loaf', eyes: 'half' } : { x: 990, y: RF.RIDGE_Y + 6, s: 0.48, mode: 'sit', flip: -1, paw: K(t, [[1.7, 0], [1.95, 1, 'out'], [2.05, 0.6], [2.4, 0]]), look: -0.4, lookY: 0.6 }, t);
    }, (c) => {
      if (idea) { // a little "idea" spark over his head
        const hp = headPos(P), g = K(t, [[2.95, 0], [3.1, 1, 'back']]);
        c.save(); c.translate(hp.x + 30, hp.y - 250); c.scale(g, g);
        for (let i = 0; i < 8; i++) { c.rotate(Math.PI / 4); stroke(c, [[0, -46], [0, -70]], 7, { color: '#ffe26a' }); }
        oval(c, 0, 0, 30, 30, '#ffe26a', { w: 5 });
        c.restore();
      }
    });
    vignette(ctx, 0.42);
  },
};

// ===================================================================================================
// SHOT 9 — the PAIL, close. Slowly… slowly… his hands bring the lid down over the moon… SLAM!
// ===================================================================================================
const s9 = {
  name: '09 slam the lid', dur: 3.7,
  cues: [[1.62, 'slam', { gain: 1.0 }], [1.66, 'fwomp', { gain: 0.9 }], [2.6, 'chuckle', { gain: 0.5 }]],
  draw(ctx, lt) {
    const t = lt;
    const slam = t >= 1.62;
    const lidUp = slam ? 0 : K(t, [[0, 120], [1.45, 40, 'inOut'], [1.62, 0, 'in3']]);
    const dark = K(t, [[1.62, 0], [1.75, 1, 'out']]);
    const st = { L: { night: 1, dark: dark * 0.65, dawn: 0 } };
    const ps = 0.62, px = RF.PAIL.x, py = RF.RIDGE_Y + 40, top = 1.9;
    const rimY = py - 168 * ps;
    const lidY = rimY - 4 - lidUp;
    // he leans in behind the pail; his face sinks with the lid
    const F = slam ? { ...EXPR.happy, mouth: 'grin', open: K(t, [[1.7, 0], [2.0, 0.5]]), eye: 1.1, lookX: 0, lookY: 0.2, squint: K(t, [[2.0, 0], [2.4, 0.6]]), browL: 0.6, browR: 0.6 }
      : { ...EXPR.worry, mouth: 'wavy', eye: K(t, [[0, 1.05], [1.4, 1.3]]), pupil: 0.8, lookX: 0, lookY: 1, browL: 0.9, browR: 0.9, sweat: t > 0.8 ? 1 : 0 };
    const ds = 0.72;
    const headY = rimY - 125 - lidUp * 0.6 + (slam ? K(t, [[1.62, 0], [1.7, 10], [2.0, 0]]) : 0);
    let P = pose({ x: px + 4, y: headY + 398 * ds, s: ds, shadow: false, legsHidden: true, face: F, head: { tilt: Math.sin(t * 1.5) * 0.03 } });
    P = pose(P, { armL: { to: toTorso(P, px - 70, lidY + 2), hand: 'fist', bend: -1 }, armR: { to: toTorso(P, px + 70, lidY + 2), hand: 'fist', bend: -1 } });
    const cam = { x: px + 4, y: rimY - 150, z: K(t, [[0, 2.45], [1.6, 2.65, 'inOut'], [1.62, 2.65], [1.7, 2.5, 'out'], [3.7, 2.52]]) };
    const sh = shake(t, 10 * win(t, 1.62, 1.85, 0.04)); cam.sx = sh[0]; cam.sy = sh[1];
    const L = lightTint(st.L);
    camera(ctx, cam, () => RF.sky(ctx, st, t));
    tinted(ctx, L, (c) => camera(c, cam, () => {
      RF.far(c, st, t);
      c.save(); c.beginPath(); c.rect(0, 0, 2000, RF.RIDGE_Y - 4); c.clip(); drawDoddle(c, { ...P, part: 'noarms' }, t); c.restore();
      RF.near(c, st, t);
      drawPail(c, px, py, ps, { moon: slam ? 0 : 1, ripple: 1, lid: slam ? 1 : 0, leak: slam ? K(t, [[1.62, 1], [2.4, 0.5]]) : 0, top, t });
      if (!slam) drawLid(c, px, lidY, ps, Math.sin(t * 2.2) * 0.03, top);
      drawDoddle(c, { ...P, part: 'arms' }, t);
    }));
    camera(ctx, cam, () => {
      if (!slam) { ctx.save(); ctx.globalCompositeOperation = 'screen'; glow(ctx, px + 10, rimY, 90, 'rgba(170,200,255,0.5)', 1, 0.1); ctx.restore(); }
      if (slam) { ctx.save(); ctx.globalAlpha = K(t, [[1.62, 1], [1.95, 0]]); for (let i = 0; i < 9; i++) { const a = -Math.PI + i * Math.PI / 8; stroke(ctx, [[px + Math.cos(a) * 80, rimY + Math.sin(a) * 30], [px + Math.cos(a) * 130, rimY + Math.sin(a) * 60]], 5, { color: '#fff' }); } ctx.restore(); }
    });
    if (slam) flash(ctx, '#ffffff', K(t, [[1.62, 0.3], [1.75, 0]]));
    vignette(ctx, 0.5);
  },
};

// ===================================================================================================
// SHOT 10 — the COTTAGE, wide: the moon is gone, the sky is dark. Tiny Doddle lifts the pail in triumph.
// ===================================================================================================
const s10 = {
  name: '10 the moon is gone', dur: 2.8,
  cues: [[1.25, 'window', { gain: 0.25, pan: -0.5 }]],
  draw(ctx, lt) {
    const t = lt;
    const st = { L: { night: 1, dark: 1, dawn: 0 }, dormerOpen: 1, litL: K(t, [[1.2, 0], [1.3, 1]]) };
    const up = K(t, [[0.1, 0], [0.4, 1, 'back']]);
    const hop = Math.abs(Math.sin(t * 6)) * 30 * win(t, 0.4, 1.6, 0.1);
    const P = pose({ x: 640, y: EX.RIDGE.y + 4 - hop, s: 0.3, turn: 0, face: { ...EXPR.happy, mouth: 'grin', open: 0.6 },
      armL: { a: lerp(0.5, 2.9, up), b: lerp(-0.4, 0.2, up), hand: 'fist' }, armR: { a: lerp(0.5, 2.9, up), b: lerp(-0.4, 0.2, up), hand: 'fist' } });
    const hp = headPos(P);
    const cam = { x: 690, y: K(t, [[0, 1500], [2.8, 1510]]), z: K(t, [[0, 1.6], [2.8, 1.7]]) };
    exteriorShot(ctx, cam, st, t, (c) => {
      drawPail(c, hp.x, hp.y - 200 * 0.3 * up - 40 * up, 0.22, { lid: 1, leak: 0.8, t });
      drawDoddle(c, P, t);
      drawMuffin(c, { x: 720, y: EX.RIDGE.y + 6, s: 0.16, mode: 'sit', eyes: 'half' }, t);
    });
    camera(ctx, cam, () => { ctx.save(); ctx.globalCompositeOperation = 'screen'; glow(ctx, hp.x, hp.y - 120 * up, 160, 'rgba(180,205,255,0.5)', up, 0.1); ctx.restore(); });
    vignette(ctx, 0.5);
  },
};

// ===================================================================================================
// SHOT 11 — BED, dark and cosy. The pail glows softly on the nightstand. He snuggles down, a big yawn,
// eyes close. Muffin purrs on his tummy. Perfect peace.
// ===================================================================================================
const s11 = {
  name: '11 perfect dark', dur: 5.6,
  cues: [[0.2, 'rustle', { gain: 0.5 }], [1.2, 'yawn', { gain: 0.7 }], [2.6, 'purr', { gain: 0.5, dur: 3.0 }], [3.2, 'snore', { gain: 0.35 }], [4.6, 'snore', { gain: 0.35 }]],
  draw(ctx, lt) {
    const t = lt;
    const yawn = win(t, 1.2, 2.4, 0.3);
    const sleep = K(t, [[2.4, 0], [2.8, 1]]);
    const F = sleep > 0.5 ? { ...EXPR.sleep, mouth: 'smile' }
      : yawn > 0.05 ? { ...EXPR.calm, mouth: 'yawn', open: yawn, blink: yawn * 0.9, sleepLids: false, browL: yawn * 0.6, browR: yawn * 0.6 }
      : { ...EXPR.happy, mouth: 'smile', blink: 0.4, lookX: 0.6, lookY: 0.2 };
    const settle = K(t, [[0, -60], [0.8, 0, 'out']]);
    const P = bedDoddle({ x: 1000 + settle * 0.3, chest: breathe(t * 0.8, 0.2), face: F,
      head: { tilt: K(t, [[0, 0.1], [0.8, 0.0], [2.4, 0.0], [3.0, 0.1]]), turn: K(t, [[0, 0.4], [1.0, 0.2], [2.6, 0]]), y: yawn * -8 },
      armL: yawn > 0.3 ? { a: 2.5, b: 0.6, hand: 'fist' } : { to: [-58, -78], hand: 'mitt' }, armR: { to: [58, -78], hand: 'mitt' } });
    const st = { L: { night: 1, dark: 1, dawn: 0 }, moon: false, pail: true, leak: 0.75 + Math.sin(t * 2) * 0.1, quiltY: BR.BED.quiltY - 30 };
    const cam = { x: K(t, [[0, 1100], [5.6, 1010, 'inOut']]), y: K(t, [[0, 1430], [5.6, 1345, 'inOut']]), z: K(t, [[0, 1.1], [5.6, 1.95, 'inOut']]) };
    bedroomShot(ctx, cam, st, t, (c) => drawBedDoddle(c, P, t, 'noarms'), (c) => {
      drawBedDoddle(c, P, t, 'arms');
      drawMuffin(c, { x: 1010, y: 1700, s: 0.6, mode: 'curl', breathe: 1.5 }, t);
    });
    vignette(ctx, 0.55);
  },
};

// ===================================================================================================
// SHOT 12 — the SAME close-up as shot 1. Bliss… a bird tweets… the SUNRISE blasts through the window.
// Eyes snap open. One twitches.
// ===================================================================================================
const s12 = {
  name: '12 sunrise', dur: 4.0,
  cues: [[0.35, 'tweet', { gain: 0.6, pan: -0.4 }], [0.8, 'tweet', { gain: 0.5, pan: -0.5 }], [1.12, 'choir', { gain: 1.0 }], [1.32, 'pop_eyes', { gain: 0.9 }],
    [2.2, 'twitch', { gain: 0.7 }], [2.65, 'twitch', { gain: 0.7 }], [3.1, 'twitch', { gain: 0.8 }]],
  draw(ctx, lt) {
    const t = lt;
    const sun = K(t, [[1.0, 0], [1.2, 1, 'out']]);
    const snap = t >= 1.3;
    const tw = twitchAt(t, [2.2, 2.3, 2.65, 2.75, 3.1, 3.2]);
    const F = snap ? { ...EXPR.shock, mouth: 'flat', open: 0, eye: K(t, [[1.3, 1.0], [1.38, 1.4, 'back'], [2.0, 1.25]]), pupil: K(t, [[1.3, 0.9], [1.4, 0.35], [4, 0.4]]),
        browL: K(t, [[1.3, 0], [1.4, 1.3], [2.0, 0.2]]), browR: K(t, [[1.3, 0], [1.4, 1.3], [2.0, 0.6]]), twitch: tw, lookX: K(t, [[2.8, -0.2], [3.4, 0]]), lookY: 0, squint: K(t, [[1.6, 0], [2.0, 0.15]]) }
      : { ...EXPR.sleep, mouth: 'smile', browL: K(t, [[1.0, -0.2], [1.25, 0.4]]), browR: K(t, [[1.0, -0.2], [1.25, 0.4]]) };
    const P = bedDoddle({ chest: breathe(t, 0.15) + 0.1, face: F, head: { y: snap ? K(t, [[1.3, 0], [1.37, -18, 'out'], [1.7, -6]]) : breathe(t, 2), turn: K(t, [[2.8, -0.15], [3.4, 0]]) },
      cap: { swing: snap ? K(t, [[1.3, 0], [1.4, 0.6], [1.8, -0.1, 'elastic'], [2.2, 0]]) : 0 } });
    const st = { L: { night: 1 - sun, dark: 1 - sun, dawn: sun }, moon: false, pail: true, leak: 0.7 * (1 - sun), beam: { x: 1000, y: 1240, a: sun * 0.7, w: 400, h: 340, sun: 1 } };
    const cam = { x: 1000, y: 1335, z: K(t, [[0, 1.95], [1.3, 2.0], [1.36, 2.12, 'out'], [4, 2.25]]) };
    const sh = shake(t, 6 * win(t, 1.12, 1.35, 0.05)); cam.sx = sh[0]; cam.sy = sh[1];
    bedroomShot(ctx, cam, st, t, (c) => drawBedDoddle(c, P, t, 'noarms'), (c) => {
      drawBedDoddle(c, P, t, 'arms');
      // Muffin simply turns over and keeps sleeping (with a paw over her eyes)
      drawMuffin(c, { x: 1010, y: 1720, s: 0.6, mode: 'curl', flip: t > 1.6 ? -1 : 1 }, t);
    });
    wash(ctx, '#ffcf73', win(t, 1.1, 1.4, 0.06) * 0.3);
    vignette(ctx, 0.35, '60,30,10');
  },
};

// ===================================================================================================
// SHOT 13 — DAWN on the roof. He stands on the ridge with an enormous washtub, staring down the rising sun.
// Muffin is asleep on the chimney. Iris out on his face.
// ===================================================================================================
const s13 = {
  name: '13 round two', dur: 4.4,
  cues: [[0.1, 'sting_determined', { gain: 0.9 }], [2.9, 'blink', { gain: 0.5 }], [3.4, 'iris', { gain: 0.8 }]],
  draw(ctx, lt) {
    const t = lt;
    const st = { L: { night: 0, dark: 0, dawn: 1 }, sunRise: K(t, [[0, 0.3], [4.4, 0.7]]) };
    const tubX = 600, tubY = RF.RIDGE_Y - 235;
    let P = pose({ x: 600, y: RF.RIDGE_Y - 8, s: 0.95, turn: -0.4, feet: { L: [-50, 0], R: [50, 0] },
      head: { turn: -0.55, tilt: Math.sin(t * 2) * 0.02 },
      face: { ...EXPR.determined, lookX: -0.8, lookY: -0.3, squint: K(t, [[2.6, 0.4], [3.0, 0.7]]), browAng: 1, blink: K(t, [[2.85, 0], [2.92, 1], [3.02, 0]]) },
      cap: { swing: Math.sin(t * 1.5) * 0.15 } });
    // hands grip the tub's handles
    const lh = toTorso(P, tubX - 205, tubY + 25), rh = toTorso(P, tubX + 205, tubY + 25);
    P = pose(P, { armL: { to: lh, hand: 'fist', bend: -1 }, armR: { to: rh, hand: 'fist', bend: -1 } });
    const hp = headPos(P);
    const cam = { x: K(t, [[0, 690], [3.2, hp.x + 20, 'inOut']]), y: K(t, [[0, 1330], [3.2, hp.y + 60, 'inOut']]), z: K(t, [[0, 1.0], [3.2, 1.45, 'inOut']]) };
    roofShot(ctx, cam, st, t, (c) => {
      drawMuffin(c, { x: 1100, y: RF.CHIM.top - 28, s: 0.5, mode: 'curl' }, t);
      drawPail(c, RF.PAIL.x + 90, RF.PAIL.y, RF.PAIL.s, { lid: 1, t });
      drawDoddle(c, { ...P, part: 'noarms' }, t);
      drawTub(c, tubX, tubY, 0.82, t);
      drawDoddle(c, { ...P, part: 'arms' }, t);
    });
    wash(ctx, '#ffb070', 0.1);
    vignette(ctx, 0.35, '80,30,40');
    // iris out on his face
    const r = K(t, [[3.4, 1300], [4.1, 150, 'out3'], [4.25, 150], [4.4, 0, 'in']]);
    if (t > 3.4) {
      const sx = (hp.x - cam.x) * cam.z + W / 2, sy = (hp.y - cam.y) * cam.z + H / 2;
      iris(ctx, sx, sy, r);
    }
  },
};

export const SHOTS = [s1, s2, s3, s4, s5, s6, s7, s7b, s8, s9, s10, s11, s12, s13];

// Music plan for the composer (audio/compose.py): section kind + start/end (seconds, film time).
export const MUSIC = [
  // kind, start, end (film seconds). compose.py writes each one; silence between them is on purpose (comic timing).
  { kind: 'night', t0: 0.0, t1: 1.0 },          // music-box lullaby, cut off by the "hit"
  { kind: 'grumpy', t0: 1.4, t1: 11.75 },       // grumpy bassoon march, stops dead on the clang
  { kind: 'resolve', t0: 12.9, t1: 15.0 },      // low strings swell under "he decides"
  { kind: 'tiptoe', t0: 15.0, t1: 21.75 },      // pizzicato sneak up the roof and the first swings
  { kind: 'wobble', t0: 21.75, t1: 23.4 },      // tremolo while he windmills
  { kind: 'swell', t0: 25.0, t1: 26.05 },       // the big inhale: crescendo, cut at the blow
  { kind: 'sad', t0: 29.1, t1: 31.9 },          // sad trombone slump
  { kind: 'idea', t0: 32.0, t1: 33.5 },         // bright pizz arpeggio: the idea
  { kind: 'tense', t0: 33.5, t1: 35.12 },       // tremolo creeping up as the lid comes down
  { kind: 'fanfare', t0: 37.3, t1: 40.0 },      // tiny triumph
  { kind: 'lullaby', t0: 40.0, t1: 46.7 },      // celesta lullaby, perfect peace
  { kind: 'march', t0: 49.6, t1: 54.0 },        // round two: determined timpani + brass, final button on the iris
];
