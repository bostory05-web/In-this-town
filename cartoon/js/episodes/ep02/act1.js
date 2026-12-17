// ACT 1 — "ONE SHEEP, TWO SHEEP". Mr. Doddle can't sleep. He counts sheep in his head… then real ones start
// leaping in through the window, over his bed, and out the other side. It works! Until one lands on him and stays.
import {
  drawDoddle, pose, EXPR, headPos, toTorso, drawMuffin, drawSheep, BR, K, S, E, clamp, lerp, autoBlink, win, hash,
  NIGHT, breathe, bedroomShot, bedDoddle, drawBed, num, nums, zzz, puff, bang, feathers, bulb, bubble, dream, trip, flock, flockNums,
  SILL, LAND, tick, shake, stroke, blob, oval,
} from './common.js';

const CU = { x: 1000, y: 1300, z: 2.0 }, MED = { x: 1000, y: 1330, z: 1.35 }, WIDE = { x: 1000, y: 1290, z: 0.95 };
const ticks = (t0, t1, g = 0.5, step = 0.5) => { const c = []; for (let t = t0, i = 0; t < t1; t += step, i++) c.push([t, i % 2 ? 'tock' : 'tick', { gain: g }]); return c; };
const sitY = (sit) => 1652 - sit * 150;

// ---------------------------------------------------------------------------------------------------
// 1. CU: wide awake. TICK… TOCK… his eyes dart with every tick. He squeezes them shut. One pops open. Sigh.
const a01 = {
  name: 'A01 tick tock', dur: 6.5,
  cues: [...ticks(0.1, 6.4, 0.75), [2.4, 'rustle', { gain: 0.4 }], [4.2, 'blink', { gain: 0.9 }], [5.3, 'sigh', { gain: 0.8 }]],
  draw(ctx, t) {
    const shut = t > 2.4 && t < 4.2;
    const F = shut ? { ...EXPR.determined, blink: 1, mouth: 'grit', squint: 0.6, browL: -0.9, browR: -0.9 }
      : { ...EXPR.annoyed, eye: t < 2.4 ? 1.2 : 1.1, mouth: t > 5.2 ? 'frown' : 'flat', lookX: t < 2.4 ? tick(t) * 0.55 : 0, lookY: -0.25,
          blinkR: t > 4.2 && t < 4.6 ? 1 : 0, browL: t > 4.2 && t < 4.6 ? 0.8 : -0.3, tash: win(t, 5.3, 5.8, 0.1) * 0.8 };
    const P = bedDoddle({ chest: breathe(t, 0.15), head: { y: breathe(t, 2), tilt: t < 2.4 ? tick(t) * 0.02 : 0 }, face: F });
    const cam = { ...CU, z: K(t, [[0, 2.0], [6.5, 2.12]]) };
    bedroomShot(ctx, cam, { L: NIGHT, clockRing: 0 }, t, (c) => drawBed(c, P, t, 'noarms'), (c) => drawBed(c, P, t, 'arms'), 0.5);
  },
};

// 2. WIDE: he tosses and turns. Muffin sleeps like a stone at his feet.
const a02 = {
  name: 'A02 tossing and turning', dur: 6.5,
  cues: [...ticks(0.1, 6.4, 0.35), [0.5, 'rustle', { gain: 0.6 }], [1.9, 'rustle', { gain: 0.6 }], [3.3, 'rustle', { gain: 0.5 }], [4.0, 'thud', { gain: 0.35 }], [4.8, 'sigh', { gain: 0.7 }], [1.2, 'snore', { gain: 0.35 }], [3.6, 'snore', { gain: 0.35 }]],
  draw(ctx, t) {
    const roll = K(t, [[0.4, 0], [0.8, -1, 'back'], [1.9, -1], [2.3, 1, 'back'], [3.3, 1], [3.7, 0, 'out']]);
    const flop = K(t, [[3.8, 0], [4.05, 1, 'out']]);
    const P = bedDoddle({ x: 1000 + roll * 85, rot: roll * 0.2, chest: breathe(t, 0.15),
      head: { turn: roll * -0.5, tilt: roll * 0.1 }, face: { ...EXPR.grumpy, blink: t > 4.8 ? 0.4 : 0, lookY: -0.3, mouth: t > 4.8 ? 'frown' : 'flat', tash: win(t, 4.8, 5.4, 0.1) * 0.7 },
      armL: flop ? { to: [-58 - flop * 120, -78 + flop * 40], hand: 'open' } : { to: [-58, -78], hand: 'mitt' }, armR: flop ? { to: [58 + flop * 120, -78 + flop * 40], hand: 'open' } : { to: [58, -78], hand: 'mitt' } });
    const cam = { ...WIDE, z: K(t, [[0, 0.95], [6.5, 1.0]]) };
    const mz = { x: 1010 + roll * 30, y: 1745, s: 0.6, mode: 'curl', breathe: 1.4 };
    bedroomShot(ctx, cam, { L: NIGHT, lumpX: roll * 50, top: (c) => zzz(c, 1060, 1650, t, 0.9, 0.8) }, t, (c) => drawBed(c, P, t, 'noarms'), (c) => { drawBed(c, P, t, 'arms'); drawMuffin(c, mz, t); });
  },
};

// 3. MED: he sits up and punches the pillow into shape — feathers everywhere. One lands on his nose… AH-CHOO!
const a03 = {
  name: 'A03 pillow and sneeze', dur: 8.5,
  cues: [[0.3, 'spring', { gain: 0.5 }], [1.0, 'thud', { gain: 0.7 }], [1.5, 'thud', { gain: 0.75 }], [2.0, 'thud', { gain: 0.85 }], [1.05, 'rustle', { gain: 0.5 }], [2.05, 'rustle', { gain: 0.6 }],
    [2.7, 'rustle', { gain: 0.4 }], [4.6, 'twitch', { gain: 0.6 }], [5.4, 'inhale', { gain: 0.8 }], [6.45, 'sneeze', { gain: 1.0 }], [6.55, 'spring', { gain: 0.5 }], [7.2, 'chuckle', { gain: 0.35 }]],
  draw(ctx, t) {
    const sit = K(t, [[0.2, 0], [0.45, 0.6, 'back'], [2.5, 0.6], [2.95, 0, 'inOut']]);
    const punch = (t0) => win(t, t0 - 0.18, t0 + 0.05, 0.08);
    const pR = Math.max(punch(1.0), punch(2.0)), pL = punch(1.5);
    const ah = K(t, [[5.4, 0], [6.35, 1, 'in']]), choo = t > 6.45 && t < 7.0;
    const F = t < 2.6 ? { ...EXPR.determined, mouth: 'grit', lookX: 0.4, lookY: -0.4 }
      : t < 4.5 ? { ...EXPR.calm, blink: K(t, [[3.0, 0], [3.3, 0.6]]), lookY: K(t, [[3.0, -0.8], [4.4, 0.3]]), lookX: 0, eye: 1.05 }
      : choo ? { ...EXPR.shock, blink: 1, mouth: 'o', open: 0.9, browL: 1, browR: 1, tash: 1 }
      : t < 6.45 ? { ...EXPR.worry, lookX: 0, lookY: 0.9, eye: 1.0 + ah * 0.1, squint: ah * 0.8, mouth: 'o', open: ah * 0.6, twitch: win(t, 4.6, 5.3, 0.05) * Math.sin(t * 40) , browL: ah, browR: ah }
      : { ...EXPR.sly, mouth: 'wavy', lookX: 0.5, blush: 0.6 };
    const jerk = choo ? K(t, [[6.45, 0], [6.52, 1, 'out'], [7.0, 0]]) : 0;
    const P = bedDoddle({ y: sitY(sit), chest: breathe(t, 0.15), lean: -ah * 0.05 + jerk * 0.15,
      head: { turn: t < 2.6 ? 0.45 * sit / 0.6 : 0, tilt: -ah * 0.18 + jerk * 0.25, y: jerk * 18 },
      face: F, cap: { swing: K(t, [[6.45, 0], [6.55, 1.1], [7.4, -0.2, 'elastic'], [8, 0]]) },
      armR: sit > 0.3 ? { a: lerp(1.2, 2.9, pR), b: lerp(-1.6, -0.2, pR), hand: 'fist' } : { to: [58, -78], hand: 'mitt' },
      armL: sit > 0.3 ? { a: lerp(1.2, 2.9, pL), b: lerp(-1.6, -0.2, pL), hand: 'fist' } : t > 7.0 ? { to: [10, -210], hand: 'point', bend: -1 } : { to: [-58, -78], hand: 'mitt' } });
    const hp = headPos(P);
    // the one feather that floats down onto his nose
    const fx = K(t, [[2.6, 1160], [3.4, 1060], [4.0, 1110], [4.6, hp.x + 4]]), fy = K(t, [[2.6, 980], [4.6, hp.y + 22, 'out']]);
    const st = { L: NIGHT, quiltY: BR.BED.quiltY + sit * 60, top: (c) => {
      for (const [t0, sd] of [[1.0, 1], [1.5, -1], [2.0, 1]]) feathers(c, 1000 + sd * 140, 1300, t - t0, 7, t0 * 10);
      if (t > 2.6 && t < 6.45) { c.save(); c.translate(fx, fy); c.rotate(Math.sin(t * 3) * 0.6 * (t < 4.6 ? 1 : 0.1)); blob(c, [[-22, 0], [-6, -8], [22, -3], [6, 7]], '#fffdf6', { w: 3.5, tension: 0.8 }); c.restore(); }
      if (t > 6.45) feathers(c, hp.x, hp.y + 30, t - 6.45, 5, 77);
    } };
    const cam = { ...MED }; const sh = shake(t, 14 * win(t, 6.45, 6.75, 0.05)); cam.sx = sh[0]; cam.sy = sh[1];
    const mJump = K(t, [[6.5, 0], [6.75, -140, 'out'], [7.05, 0, 'in']]);
    bedroomShot(ctx, cam, st, t, (c) => drawBed(c, P, t, 'noarms'), (c) => {
      drawBed(c, P, t, 'arms');
      drawMuffin(c, { x: 1010, y: 1745 + mJump, s: 0.6, mode: mJump < -10 ? 'sit' : 'curl', eyes: mJump < -10 ? 'open' : 'sleep', ear: mJump < -10 ? 1 : 0 }, t);
    });
  },
};

// 4. CU: an idea. A bulb. He smiles, shuts his eyes, lifts one finger… and a thought bubble grows.
const a04 = {
  name: 'A04 counting sheep idea', dur: 5.5,
  cues: [[1.1, 'ding', { gain: 0.8 }], [2.6, 'blink', { gain: 0.4 }], [3.1, 'twinkle', { gain: 0.6 }]],
  draw(ctx, t) {
    const F = t < 1.1 ? { ...EXPR.worry, lookY: -0.8, lookX: 0.3, mouth: 'wavy' } : t < 2.4 ? { ...EXPR.idea, lookY: -0.7 } : { ...EXPR.happy, blink: 1, sleepLids: true, mouth: 'smile' };
    const fing = K(t, [[2.6, 0], [2.95, 1, 'back']]);
    const P = bedDoddle({ chest: breathe(t, 0.15), head: { tilt: t < 2.4 ? -0.06 : 0.04 }, face: F,
      armR: fing ? { to: [lerp(58, 150, fing), lerp(-78, -270, fing)], hand: 'point', ha: -1.4 * fing } : { to: [58, -78], hand: 'mitt' } });
    const hp = headPos(P);
    const ba = K(t, [[3.0, 0], [3.8, 1, 'back']]);
    const st = { L: NIGHT, top: (c) => {
      bulb(c, hp.x + 10, hp.y - 230, t - 1.1, 0.9);
      bubble(c, hp.x + 210, hp.y - 230, 300, 200, ba * 0.9, hp.x + 60, hp.y - 120, (k) => dream(k, 300, 200, t, [[4.0, 'sheep', null]], { nums: false }), t);
    } };
    bedroomShot(ctx, { ...CU, x: 1060, y: 1230, z: K(t, [[0, 1.9], [5.5, 1.75]]) }, st, t, (c) => drawBed(c, P, t, 'noarms'), (c) => drawBed(c, P, t, 'arms'), 0.5);
  },
};

// 5. INSIDE THE BUBBLE: dream sheep jump a little fence. One. Two. The third one doesn't quite make it… Three.
const a05 = {
  name: 'A05 the dream fence', dur: 10.0,
  cues: [[0.75, 'hop', { gain: 0.6 }], [1.2, 'baa_soft', { gain: 0.4 }], [2.55, 'hop', { gain: 0.6 }], [4.6, 'hop', { gain: 0.6 }], [5.0, 'boing', { gain: 0.8 }], [5.4, 'thud', { gain: 0.4 }],
    [5.6, 'baa_soft', { gain: 0.5, pan: 0.3 }], [7.35, 'hop', { gain: 0.6 }], [7.7, 'ding', { gain: 0.25 }], [7.9, 'baa_soft', { gain: 0.35 }]],
  draw(ctx, t) {
    const P = bedDoddle({ chest: breathe(t, 0.15), face: { ...EXPR.happy, blink: 1, sleepLids: true, mouth: t > 5 && t < 6.6 ? 'wavy' : 'smile', browAng: t > 5 && t < 6.6 ? -0.5 : 0 },
      armR: { to: [150, -270], hand: 'point', ha: -1.4 } });
    const wob = 1 + Math.sin(t * 30) * 0.02 * win(t, 5.0, 5.8, 0.1);
    const st = { L: NIGHT, top: (c) => {
      // the dream fills the screen
      const hp = headPos(P);
      bubble(c, 1060, 1180, 1000 * wob, 560 / wob, 1, hp.x + 40, hp.y - 60, (k) => dream(k, 1000, 560, t, [[0.4, 'sheep', 1], [2.2, 'sheep', 2], [4.25, 'stuck', null], [7.0, 'sheep', 3]]), t);
    } };
    bedroomShot(ctx, { x: 1060, y: 1260, z: 1.6 }, st, t, (c) => drawBed(c, P, t, 'noarms'), (c) => drawBed(c, P, t, 'arms'), 0.45);
  },
};

// 6. MED: dozing, the bubble floating above him. Muffin wakes, eyes it… leaps and POPS it with a paw.
const a06 = {
  name: 'A06 Muffin pops the dream', dur: 6.5,
  cues: [[0.7, 'hop', { gain: 0.4 }], [2.6, 'spring', { gain: 0.5 }], [2.9, 'pop', { gain: 1.0 }], [3.2, 'thud', { gain: 0.4 }], [3.5, 'pop_eyes', { gain: 0.6 }], [4.6, 'huff', { gain: 0.8 }]],
  draw(ctx, t) {
    const awake = t > 3.4;
    const F = awake ? { ...EXPR.annoyed, lookX: K(t, [[3.6, 0], [4.0, 0.8]]), lookY: -0.1, mouth: 'flat', tash: win(t, 4.6, 5.1, 0.1) } : { ...EXPR.happy, blink: 1, sleepLids: true };
    const P = bedDoddle({ chest: breathe(t, 0.15), head: { turn: awake ? K(t, [[3.6, 0], [4.0, 0.4]]) : 0 }, face: F,
      armR: awake ? { to: [58, -78], hand: 'mitt' } : { to: [150, -270], hand: 'point', ha: -1.4 } });
    const hp = headPos(P);
    const pop = 2.9, ba = t < pop ? 1 : 0;
    // Muffin: sits on the quilt beside him, watches the bubble, hops, swats
    const hopY = K(t, [[2.55, 0], [2.9, -260, 'out'], [3.25, 0, 'in']]);
    const M = { x: 1290, y: 1560 + hopY, s: 0.62, mode: 'sit', eyes: t > 1.0 ? 'open' : 'half', look: t > 1.0 ? -0.6 : 0, lookY: t > 1.0 && t < 3.3 ? -1 : 0, paw: win(t, 2.6, 3.0, 0.08), ear: win(t, 1.0, 2.6, 0.1), tail: t * 0.8,
      blink: t > 3.6 ? autoBlink(t, 5) : 0 };
    const st = { L: NIGHT, top: (c) => {
      bubble(c, 1260, 1090, 300, 200, ba, hp.x + 60, hp.y - 120, (k) => dream(k, 300, 200, t, [[0.2, 'sheep', 4]], { nums: false }), t);
      puff(c, 1260, 1090, t - pop, 1.2, '#ffffff');
    } };
    bedroomShot(ctx, { x: 1110, y: 1310, z: 1.45 }, st, t, (c) => drawBed(c, P, t, 'noarms'), (c) => { drawBed(c, P, t, 'arms'); drawMuffin(c, M, t); });
  },
};

// 7. TWO-SHOT: he glares at Muffin. Muffin glares back. Muffin wins, curls up. He shuts his eyes and starts again.
const a07 = {
  name: 'A07 staring contest', dur: 6.0,
  cues: [[1.6, 'blink', { gain: 0.5 }], [3.0, 'rustle', { gain: 0.4 }], [3.8, 'huff', { gain: 0.8 }], [5.2, 'twinkle', { gain: 0.4 }]],
  draw(ctx, t) {
    const F = t < 3.8 ? { ...EXPR.grumpy, lookX: 0.85, lookY: 0.1, squint: 0.6, blink: t > 1.55 && t < 1.7 ? 1 : 0 } : t < 4.6 ? { ...EXPR.grumpy, mouth: 'puff', puff: 0.8, lookX: 0 } : { ...EXPR.happy, blink: 1, sleepLids: true };
    const fing = K(t, [[4.8, 0], [5.1, 1, 'back']]);
    const P = bedDoddle({ chest: breathe(t, 0.15), head: { turn: t < 3.8 ? 0.4 : 0, tilt: t < 3.8 ? 0.05 : 0 }, face: F,
      armR: fing ? { to: [lerp(58, 150, fing), lerp(-78, -270, fing)], hand: 'point', ha: -1.4 * fing } : { to: [58, -78], hand: 'mitt' } });
    const hp = headPos(P);
    const curl = t > 3.0;
    const M = curl ? { x: 1290, y: 1560, s: 0.62, mode: 'curl', breathe: 1 } : { x: 1290, y: 1560, s: 0.62, mode: 'sit', eyes: 'half', look: -0.8, blink: 0 };
    const ba = K(t, [[5.1, 0], [5.8, 0.9, 'back']]);
    const st = { L: NIGHT, top: (c) => bubble(c, hp.x + 200, hp.y - 230, 300, 200, ba, hp.x + 60, hp.y - 120, (k) => dream(k, 300, 200, t, [[5.4, 'sheep', null]], { nums: false }), t) };
    bedroomShot(ctx, { x: 1130, y: 1300, z: K(t, [[0, 1.65], [3, 1.75, 'inOut'], [6, 1.6]]) }, st, t, (c) => drawBed(c, P, t, 'noarms'), (c) => { drawBed(c, P, t, 'arms'); drawMuffin(c, M, t); }, 0.5);
  },
};

// 8. WIDE: he counts with his eyes shut. A breeze. The window creaks open… and a REAL sheep looks in.
const a08 = {
  name: 'A08 a real sheep at the window', dur: 7.5,
  cues: [[0.9, 'wind_soft', { gain: 0.6, pan: -0.5 }], [1.3, 'creak', { gain: 0.8, pan: -0.5 }], [1.8, 'window', { gain: 0.5, pan: -0.5 }], [3.3, 'baa_soft', { gain: 0.45, pan: -0.5 }],
    [4.2, 'hop', { gain: 0.6, pan: -0.5 }], [4.35, 'thud', { gain: 0.3, pan: -0.5 }], [6.2, 'blink', { gain: 0.4, pan: -0.5 }]],
  draw(ctx, t) {
    const P = bedDoddle({ chest: breathe(t, 0.15), face: { ...EXPR.happy, blink: 1, sleepLids: true }, armR: { to: [150, -270], hand: 'point', ha: -1.4 } });
    const hp = headPos(P);
    const open = K(t, [[1.25, 0], [1.85, 1, 'back']]);
    const rise = E.out(clamp((t - 2.6) / 0.6)), hop = clamp((t - 4.1) / 0.3);
    const sheepOut = { x: SILL[0] - 30, y: 1300 + 260 * (1 - rise), s: 0.8, mode: 'stand', eyes: 1, look: [K(t, [[3.2, -0.6], [3.7, 0.6]]), 0], mouth: 'flat', blink: autoBlink(t, 9) };
    const onSill = { x: lerp(SILL[0] - 30, SILL[0], hop), y: lerp(1340, SILL[1], hop) - Math.sin(hop * Math.PI) * 60, s: 0.8, mode: hop < 1 ? 'jump' : 'stand', tuck: 0.6,
      eyes: t > 5.0 ? 1.2 : 1, look: [t > 5.0 ? 0.7 : -0.3, t > 5.0 ? 0.2 : 0], mouth: t > 5.6 ? 'grin' : 'smile', squash: t > 6.0 ? K(t, [[6.0, 1], [6.6, 0.82, 'out']]) : land(t, 4.4), ear: t > 5 ? 0 : 0.4 };
    const st = { L: NIGHT, winOpen: open, curtainWave: win(t, 0.9, 2.6, 0.3), outside: t < 4.1 ? (c) => drawSheep(c, sheepOut, t) : null,
      top: (c) => bubble(c, hp.x + 200, hp.y - 230, 300, 200, 0.9, hp.x + 60, hp.y - 120, (k) => dream(k, 300, 200, t, [[0.3, 'sheep', null], [2.6, 'sheep', null]], { nums: false }), t) };
    bedroomShot(ctx, { ...WIDE, x: K(t, [[0, 1000], [7.5, 900]]), z: K(t, [[0, 0.95], [7.5, 1.05]]) }, st, t, (c) => drawBed(c, P, t, 'noarms'), (c) => {
      drawBed(c, P, t, 'arms');
      drawMuffin(c, { x: 1290, y: 1560, s: 0.62, mode: 'curl' }, t);
      if (t >= 4.1) drawSheep(c, onSill, t);
    });
  },
};
function land(t, tl, amt = 0.25) { return 1 - amt * Math.sin(clamp((t - tl) / 0.22) * Math.PI) * (t > tl ? 1 : 0); }

// 9. WIDE, slow motion: the sheep LEAPS. Over the bed, over his nose… FOUR. It lands, and trots off. He never sees it.
const a09 = {
  name: 'A09 the first leap', dur: 7.0,
  cues: [[0.5, 'jump', { gain: 0.6, pan: -0.5 }], [0.7, 'choir', { gain: 0.5 }], [2.1, 'ding', { gain: 0.4 }], [3.65, 'thud', { gain: 0.6, pan: 0.6 }], [3.7, 'hop', { gain: 0.3, pan: 0.6 }],
    [4.1, 'step_hoof', { gain: 0.4, pan: 0.7 }], [4.4, 'step_hoof', { gain: 0.4, pan: 0.75 }], [4.7, 'step_hoof', { gain: 0.35, pan: 0.8 }], [5.0, 'step_hoof', { gain: 0.3, pan: 0.85 }]],
  draw(ctx, t) {
    const P = bedDoddle({ chest: breathe(t, 0.15), face: { ...EXPR.happy, blink: t > 6.2 ? K(t, [[6.2, 1], [6.5, 0.3]]) : 1, sleepLids: t < 6.2, blinkR: t > 6.2 ? 1 : 0 }, armR: { to: [150, -270], hand: 'point', ha: -1.4 } });
    const hp = headPos(P);
    const S1 = { t0: 0.5, leap: 3.1, slow: true, h: 500, n: 4, mouth: 'grin', exitX: 2400 };
    const st = { L: NIGHT, winOpen: 1, top: (c) => { flockNums(c, t, [S1], 4); } };
    bedroomShot(ctx, { ...WIDE, x: 900, z: 1.05 }, st, t, (c) => drawBed(c, P, t, 'noarms'), (c) => {
      drawBed(c, P, t, 'arms');
      drawMuffin(c, { x: 1290, y: 1560, s: 0.62, mode: 'curl' }, t);
      flock(c, t, [S1], 'in');
    });
  },
};

// 10. CU: one eye opens. He rubs his eyes, looks at the window (nothing), at the room (nothing). Shrugs. Lies back down.
const a10 = {
  name: 'A10 did I see that', dur: 5.5,
  cues: [[0.3, 'blink', { gain: 0.5 }], [0.9, 'rustle', { gain: 0.4 }], [1.0, 'rub', { gain: 0.6 }], [2.2, 'zip', { gain: 0.3, pan: -0.5 }], [2.9, 'zip', { gain: 0.3, pan: 0.5 }], [3.7, 'huff', { gain: 0.5 }], [4.4, 'rustle', { gain: 0.4 }]],
  draw(ctx, t) {
    const sit = K(t, [[0.8, 0], [1.1, 0.25, 'out'], [4.3, 0.25], [4.7, 0, 'inOut']]);
    const rub = win(t, 0.95, 1.9, 0.1);
    const P0 = bedDoddle({ y: sitY(sit) });
    const hp0 = headPos(P0);
    const wig = Math.sin(t * 22) * 10 * rub;
    const F = rub > 0.5 ? { ...EXPR.sleep, blink: 1, mouth: 'wavy' } : t < 0.8 ? { ...EXPR.calm, blinkR: 1, eye: 1.1 } : { ...EXPR.worry, eye: 1.15, lookX: K(t, [[2.0, 0], [2.2, -0.9], [2.8, -0.9], [2.95, 0.9], [3.5, 0.9], [3.7, 0]]), mouth: t > 3.6 ? 'wavy' : 'flat' };
    const shrug = win(t, 3.6, 4.3, 0.12);
    const P = bedDoddle({ y: sitY(sit), chest: breathe(t, 0.15), head: { turn: K(t, [[2.0, 0], [2.2, -0.5], [2.8, -0.5], [2.95, 0.5], [3.5, 0.5], [3.7, 0]]), tilt: shrug * 0.08 }, face: F,
      armL: rub ? { to: toTorso(P0, hp0.x - 40 + wig, hp0.y + 10), hand: 'fist', bend: 1, stretch: 1.45 } : shrug ? { a: 0.9, b: -1.4, hand: 'open', ha: 0.6 } : { to: [-58, -78], hand: 'mitt' },
      armR: rub ? { to: toTorso(P0, hp0.x + 40 - wig, hp0.y + 10), hand: 'fist', bend: 1, stretch: 1.45 } : shrug ? { a: 0.9, b: -1.4, hand: 'open', ha: 0.6 } : { to: [58, -78], hand: 'mitt' } });
    bedroomShot(ctx, { ...CU, y: 1260, z: 1.85 }, { L: NIGHT, winOpen: 1, quiltY: BR.BED.quiltY + sit * 60 }, t, (c) => drawBed(c, P, t, 'noarms'), (c) => drawBed(c, P, t, 'arms'), 0.5);
  },
};

// 11. WIDE: the next sheep leaps — and this time he SEES it. Eyes pop. Then another, and another: his head follows each one.
const A11 = [{ t0: 0.8, leap: 1.4 }, { t0: 2.7, leap: 1.4 }, { t0: 4.6, leap: 1.4, lamb: true }, { t0: 6.5, leap: 1.4, spin: true }];
const a11 = {
  name: 'A11 he sees them', dur: 9.5,
  cues: [...A11.flatMap((o, i) => [[o.t0 - 0.35, 'hop', { gain: 0.4, pan: -0.5 }], [o.t0, 'jump', { gain: 0.5, pan: -0.4 }], [o.t0 + 0.6, i === 3 ? 'whistle_up' : 'baa', { gain: 0.45 }], [o.t0 + o.leap, 'thud', { gain: 0.4, pan: 0.6 }]]),
    [1.5, 'pop_eyes', { gain: 0.9 }], [1.55, 'spring', { gain: 0.5 }]],
  draw(ctx, t) {
    const sit = K(t, [[1.5, 0], [1.7, 0.45, 'back']]);
    // he tracks the nearest sheep in the air
    let tx = 0;
    for (const o of A11) { const u = (t - o.t0) / o.leap; if (u > -0.3 && u < 1.2) tx = lerp(-0.9, 0.9, clamp(u)); }
    const F = t < 1.5 ? { ...EXPR.sleep } : { ...EXPR.shock, mouth: 'o', open: 0.3, lookX: tx, lookY: -0.2, eye: t < 2.0 ? 1.4 : 1.25, blink: autoBlink(t, 7) };
    const P = bedDoddle({ y: sitY(sit), chest: breathe(t, 0.15), head: { turn: t < 1.5 ? 0 : tx * 0.5, tilt: tx * -0.08, y: t > 1.5 ? K(t, [[1.5, 0], [1.6, -20, 'out'], [1.9, 0]]) : 0 }, face: F,
      cap: { swing: K(t, [[1.5, 0], [1.6, 0.7], [2.4, -0.1, 'elastic']]) },
      armL: sit > 0.2 ? { a: 0.5, b: -1.2, hand: 'open' } : { to: [-58, -78], hand: 'mitt' }, armR: sit > 0.2 ? { a: 0.5, b: -1.2, hand: 'open' } : { to: [58, -78], hand: 'mitt' } });
    const st = { L: NIGHT, winOpen: 1, quiltY: BR.BED.quiltY + sit * 60, outside: (c) => flock(c, t, A11, 'out'), top: (c) => flockNums(c, t, A11, 5) };
    bedroomShot(ctx, { ...WIDE, x: 980, z: 1.0 }, st, t, (c) => drawBed(c, P, t, 'noarms'), (c) => {
      drawBed(c, P, t, 'arms'); drawMuffin(c, { x: 1290, y: 1560, s: 0.62, mode: 'curl' }, t); flock(c, t, A11, 'in');
    });
  },
};

// 12. CU: shock turns to delight. It WORKS! He snuggles down, tucks in, eyes drifting shut… a sheep sails past. NINE.
const a12 = {
  name: 'A12 it works', dur: 6.0,
  cues: [[0.9, 'chuckle', { gain: 0.7 }], [1.6, 'clap', { gain: 0.8 }], [2.5, 'rustle', { gain: 0.6 }], [3.8, 'swish', { gain: 0.6 }], [4.1, 'baa', { gain: 0.35 }], [5.0, 'yawn', { gain: 0.6 }]],
  draw(ctx, t) {
    const sit = K(t, [[2.3, 0.45], [2.8, 0, 'inOut']]);
    const clap = win(t, 1.45, 1.8, 0.06);
    const F = t < 0.8 ? { ...EXPR.shock, eye: 1.25 } : t < 2.6 ? { ...EXPR.happy, eye: 1.15, browL: 0.8, browR: 0.8 } : { ...EXPR.happy, blink: K(t, [[2.8, 0], [5.2, 0.85]]), mouth: t > 5.0 && t < 5.7 ? 'yawn' : 'smile', open: win(t, 5.0, 5.7, 0.2) };
    const P = bedDoddle({ y: sitY(sit), chest: breathe(t, 0.15), head: { tilt: K(t, [[0.8, 0], [1.2, 0.1], [2.6, 0]]) }, face: F,
      armL: sit > 0.2 ? { to: [-18 + (1 - clap) * -30, -190], hand: 'open', bend: 1 } : { to: [-58, -78], hand: 'mitt' },
      armR: sit > 0.2 ? { to: [18 + (1 - clap) * 30, -190], hand: 'open', bend: 1 } : t > 3.0 ? { to: [150, -270], hand: 'point', ha: -1.4 } : { to: [58, -78], hand: 'mitt' } });
    // a sheep crosses close in front of camera, big
    const u = (t - 3.6) / 1.2;
    const st = { L: NIGHT, winOpen: 1, quiltY: BR.BED.quiltY + sit * 60, top: (c) => num(c, 9, 1180, 1020, t - 4.2, 110) };
    bedroomShot(ctx, { ...CU, z: 1.9 }, st, t, (c) => drawBed(c, P, t, 'noarms'), (c) => {
      drawBed(c, P, t, 'arms');
      if (u > 0 && u < 1) drawSheep(c, { x: lerp(500, 1550, u), y: 1640 - Math.sin(u * Math.PI) * 220, s: 1.05, mode: 'jump', tuck: 1, rot: (u - 0.5) * 0.4, eyes: 1, mouth: 'grin' }, t);
    }, 0.5);
  },
};

// 13. WIDE: the counting machine. A sheep every second, numbers climbing, Doddle nodding off. Zzz.
const A13 = Array.from({ length: 10 }, (_, i) => ({ t0: 0.4 + i * 1.0, leap: 1.25, lamb: i === 6, spin: i === 3, wool: i === 8 ? '#f3e2c6' : undefined, h: 500 + (i % 3) * 30 }));
const a13 = {
  name: 'A13 the counting machine', dur: 11.0,
  cues: [...A13.flatMap((o, i) => [[o.t0, i % 2 ? 'hop' : 'jump', { gain: 0.35, pan: -0.4 }], [o.t0 + o.leap, 'thud', { gain: 0.25, pan: 0.6 }], ...(i % 3 === 1 ? [[o.t0 + 0.6, 'baa', { gain: 0.25 }]] : [])]),
    [5.5, 'snore', { gain: 0.4 }], [8.0, 'snore', { gain: 0.45 }]],
  draw(ctx, t) {
    const dz = K(t, [[1, 0], [6, 1]]);
    const nod = Math.max(0, Math.sin(t * 1.3)) * dz;
    const P = bedDoddle({ chest: breathe(t, 0.18), head: { tilt: nod * 0.12, y: nod * 6 }, face: { ...EXPR.happy, blink: lerp(0.5, 1, dz), sleepLids: dz > 0.9, mouth: dz > 0.9 ? 'o' : 'smile', open: dz > 0.9 ? 0.2 : 0 },
      armR: dz < 0.8 ? { to: [150, -270], hand: 'point', ha: -1.4 } : { to: [58, -78], hand: 'mitt' } });
    const hp = headPos(P);
    const st = { L: NIGHT, winOpen: 1, outside: (c) => flock(c, t, A13, 'out'), top: (c) => { flockNums(c, t, A13, 10); zzz(c, hp.x + 90, hp.y - 60, t, clamp((t - 5) / 1.5), 1); } };
    bedroomShot(ctx, { ...WIDE, x: 980, z: K(t, [[0, 0.98], [11, 1.08]]) }, st, t, (c) => drawBed(c, P, t, 'noarms'), (c) => {
      drawBed(c, P, t, 'arms'); drawMuffin(c, { x: 1290, y: 1560, s: 0.62, mode: 'curl' }, t); flock(c, t, A13, 'in');
    });
  },
};

// 14. Then one sheep lands ON the bed. THUMP. Right on his tummy. It sits. It chews. It stares. It does not leave.
const a14 = {
  name: 'A14 one stays', dur: 8.5,
  cues: [[0.3, 'jump', { gain: 0.5, pan: -0.4 }], [1.3, 'thump', { gain: 1.0 }], [1.32, 'oof', { gain: 0.9 }], [1.4, 'spring', { gain: 0.6 }], [2.6, 'bonk', { gain: 0.5, pan: -0.6 }], [2.75, 'baa', { gain: 0.4, pan: -0.6 }],
    [3.4, 'chew', { gain: 0.7 }], [5.0, 'chew', { gain: 0.7 }], [6.6, 'blink', { gain: 0.8 }], [6.7, 'sting_uhoh', { gain: 0.9 }]],
  draw(ctx, t) {
    const hit = t > 1.3;
    const lift = K(t, [[3.6, 0], [4.2, 1, 'inOut']]);
    const F = !hit ? { ...EXPR.sleep, mouth: 'o', open: 0.2 } : t < 2.2 ? { ...EXPR.shock, mouth: 'puff', puff: 1, eye: 1.4, pupil: 0.5 } : { ...EXPR.worry, eye: 1.2, lookX: 0.35, lookY: 0.6 - lift * 0.3, blink: t > 6.6 && t < 6.75 ? 1 : 0, mouth: 'wavy' };
    const P = bedDoddle({ chest: breathe(t, 0.15), head: { y: hit ? K(t, [[1.3, 0], [1.38, -26, 'out'], [1.7, 0]]) : 0, tilt: 0.04 * lift }, face: F });
    // the stubborn sheep: leap from the sill, land on the quilt and sit
    const u = (t - 0.3) / 1.0;
    const sx = lerp(SILL[0], 1150, E.out(clamp(u))), sy = lerp(SILL[1], 1540, clamp(u)) - Math.sin(clamp(u) * Math.PI) * 380;
    const sheep = u < 1 ? { x: sx, y: sy, s: 0.95, mode: 'jump', tuck: 1, eyes: 1.1, mouth: 'grin', seed: 5 }
      : { x: 1150, y: 1540, s: 0.95, flip: -1, mode: 'sit', squash: land(t, 1.3, 0.3), eyes: 0.5, mouth: t > 3.2 ? 'chew' : 'flat', look: [0.1, -0.6], brow: 0.3, head: { tilt: -0.3, y: -10 }, blink: t > 6.55 && t < 6.85 ? 1 : 0, seed: 5, shadow: false };
    // the next one, too close behind, bonks into the window frame
    const nxt = (t > 2.2) ? { x: SILL[0] - 10, y: SILL[1], s: 0.8, mode: 'stand', squash: land(t, 2.6, 0.3), eyes: t > 2.6 && t < 3.2 ? 0.05 : 1, mouth: 'o', look: [0.5, 0], seed: 9, rot: K(t, [[2.6, 0], [2.7, -0.15], [3.0, 0]]) } : null;
    const st = { L: NIGHT, winOpen: 1, quiltY: BR.BED.quiltY + (hit ? K(t, [[1.3, 0], [1.4, 30, 'out'], [1.8, 10]]) : 0),
      top: (c) => { bang(c, 1150, 1500, t - 1.3, 1.3); if (nxt) bang(c, SILL[0] - 60, SILL[1] - 200, t - 2.6, 0.7); } };
    const cam = { x: K(t, [[0, 900], [3.5, 900], [6.5, 1050, 'inOut']]), y: K(t, [[3.5, 1290], [6.5, 1380, 'inOut']]), z: K(t, [[0, 1.0], [3.5, 1.0], [6.5, 1.7, 'inOut'], [8.5, 1.8]]) };
    const sh = shake(t, 10 * win(t, 1.3, 1.55, 0.05)); cam.sx = sh[0]; cam.sy = sh[1];
    bedroomShot(ctx, cam, st, t, (c) => drawBed(c, P, t, 'noarms'), (c) => {
      drawBed(c, P, t, 'arms');
      drawMuffin(c, { x: 1290 + (hit ? 40 : 0), y: 1560, s: 0.62, mode: hit ? 'sit' : 'curl', eyes: 'half', look: -0.7 }, t);
      if (nxt) drawSheep(c, nxt, t);
      drawSheep(c, sheep, t);
    });
  },
};

export const ACT1 = [a01, a02, a03, a04, a05, a06, a07, a08, a09, a10, a11, a12, a13, a14];
