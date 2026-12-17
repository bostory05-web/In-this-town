// ACT 2 — "THE SHEEP WHO WOULDN'T JUMP". The sheep on his tummy won't budge: not for pointing, pushing or lifting
// (it weighs nothing and floats back). So Mr. Doddle builds a hurdle and shows it how to jump… twice. The flock pours
// through. And the very last little lamb steals his nightcap and runs off with it.
import {
  drawDoddle, pose, EXPR, walk, headPos, toTorso, drawMuffin, drawSheep, sheepMouth, BR, K, S, E, clamp, lerp, autoBlink, win, hash,
  NIGHT, breathe, bedroomShot, bedDoddle, drawBed, num, zzz, puff, bang, dizzy, feathers, bulb, speedLines, trip, flock, flockNums,
  SILL, LAND, shake, stroke, blob, oval, stool, stroll, land, drawCap,
} from './common.js';

const FY = 1900;                                         // the floor line in front of the bed and the wardrobe
const FLOOR = { x: 2100, y: 1450, z: 0.95 };
const WINCU = { x: 400, y: 1090, z: 1.55 };
const ROOM = { x: 1250, y: 1300, z: 0.86 };
const ST = (o = {}) => ({ L: NIGHT, winOpen: 1, bedEmpty: true, ...o });

// Mr. Doddle standing on the floor (he's out of bed now)
function standing(x, o = {}, ...more) { return pose({ x, y: FY, s: 1, face: { ...EXPR.calm }, ...o }, ...more); }
// an empty bed: draw the quilt flat (no Doddle) — bedroomShot draws BR.quilt itself
function room(ctx, cam, st, t, chars, vig = 0.4) { bedroomShot(ctx, cam, st, t, null, chars, vig); }

// ---------------------------------------------------------------------------------------------------
// 1. TWO-SHOT: he points the way out. It looks. It looks back. It chews. He points HARDER. It yawns and lies down.
const b01 = {
  name: 'B01 that way please', dur: 7.0,
  cues: [[0.4, 'chew', { gain: 0.6 }], [1.4, 'zip', { gain: 0.5 }], [2.2, 'blink', { gain: 0.4 }], [3.0, 'chew', { gain: 0.6 }], [3.8, 'zip', { gain: 0.7 }], [3.85, 'spring', { gain: 0.4 }],
    [4.9, 'baa_yawn', { gain: 0.6 }], [5.8, 'thud', { gain: 0.3 }], [6.3, 'huff', { gain: 0.7 }]],
};
b01.draw = function (ctx, t) {
  const pt = K(t, [[1.3, 0], [1.55, 1, 'back']]) * (t < 6.0 ? 1 : K(t, [[6.0, 1], [6.3, 0]]));
  const hard = K(t, [[3.75, 0], [3.95, 1, 'back'], [5.6, 1], [5.9, 0]]);
  const F = t < 3.7 ? { ...EXPR.annoyed, lookX: 0.4, lookY: 0.5, mouth: 'flat' } : t < 6.0 ? { ...EXPR.grumpy, lookX: 0.4, lookY: 0.5, mouth: 'grit', browL: -0.9, browR: -0.9 } : { ...EXPR.sad, lookX: 0.3, lookY: 0.6, tash: win(t, 6.3, 6.8, 0.1) };
  const P = bedDoddle({ chest: breathe(t, 0.15), head: { tilt: 0.06, turn: 0.15 }, face: F,
    armR: pt ? { to: [lerp(58, 260 + hard * 120, pt), lerp(-78, -230, pt)], hand: 'point', stretch: 1 + hard * 0.7, ha: 0 } : { to: [58, -78], hand: 'mitt' } });
  const lie = t > 5.8, look = t > 2.0 && t < 2.9;
  const sheep = { x: 1150, y: 1540, s: 0.95, flip: -1, mode: lie ? 'lie' : 'sit', eyes: lie ? K(t, [[5.8, 0.5], [6.4, 0]]) : t > 4.8 && t < 5.6 ? 0.05 : 0.5,
    mouth: t > 4.8 && t < 5.6 ? 'baa' : lie ? 'smile' : 'chew', look: [look ? -1 : 0.1, look ? 0 : -0.6], head: { tilt: look ? 0.1 : -0.3, y: -10 }, brow: 0.3, seed: 5, shadow: false };
  const cam = { x: 1090, y: 1360, z: 1.75 }; const sh = shake(t, 4 * win(t, 3.8, 4.1, 0.05)); cam.sx = sh[0]; cam.sy = sh[1];
  bedroomShot(ctx, cam, { L: NIGHT, winOpen: 1 }, t, (c) => drawBed(c, P, t, 'noarms'), (c) => { drawBed(c, P, t, 'arms'); drawSheep(c, sheep, t); }, 0.5);
};

// 2. THE WINDOW: the queue. Heads pop up over the sill one after another, bleating crossly. Then a lamb on top.
const Q = [[0.3, 220, 0], [0.9, 360, 1], [1.5, 500, 2], [2.4, 300, 3]];
function queue(c, t, o = {}) {
  for (const [t0, x, i] of Q) {
    const k = E.back(clamp((t - t0) / 0.35));
    if (k <= 0) continue;
    const y = 1300 + 330 - k * (i === 3 ? 300 : 270) + (o.drop && i === 1 ? K(t, [[o.drop, 0], [o.drop + 0.5, 400, 'in']]) : 0);
    const hop = o.clap ? Math.abs(Math.sin(t * 9 + i)) * 14 : 0;
    drawSheep(c, { x, y: y - hop, s: i === 3 ? 1.1 : 1.0, lamb: i === 3, flip: i % 2 ? -1 : 1, mode: 'stand', eyes: o.clap ? 0.05 : 1, brow: o.clap ? 0 : 0.8,
      mouth: o.clap ? 'grin' : (Math.floor(t * 1.6 + i) % 3 === 0 ? 'baa' : 'flat'), look: [i % 2 ? -0.6 : 0.6, 0.2], seed: 20 + i }, t);
  }
}
const b02 = {
  name: 'B02 the queue at the window', dur: 6.0,
  cues: [[0.35, 'baa', { gain: 0.6, pan: -0.4 }], [0.95, 'baa_low', { gain: 0.6, pan: -0.2 }], [1.55, 'baa', { gain: 0.6, pan: 0.1 }], [2.45, 'baa_lamb', { gain: 0.6 }], [3.4, 'baa', { gain: 0.5 }], [3.6, 'baa_low', { gain: 0.5 }], [4.6, 'tap', { gain: 0.6 }], [4.9, 'tap', { gain: 0.6 }], [5.2, 'tap', { gain: 0.6 }]],
  draw(ctx, t) {
    room(ctx, { ...WINCU, z: K(t, [[0, 1.55], [6, 1.62]]) }, ST({ outside: (c) => queue(c, t) }), t, (c) => {
      // the front sheep taps the sill with a hoof, impatiently
      if (t > 4.4) { const tp = Math.abs(Math.sin((t - 4.4) * 10)) * 18; stroke(c, [[505, 1300], [520, 1316 - tp]], 13, { color: '#5a4652' }); }
    }, 0.45);
  },
};

// 3. ROOM: he gets out of bed; the sheep hops down and plonks itself in the middle of the rug, in everybody's way.
const b03 = {
  name: 'B03 out of bed', dur: 8.0,
  cues: [[0.3, 'rustle', { gain: 0.6 }], [0.8, 'spring', { gain: 0.5 }], [1.25, 'thud', { gain: 0.5 }], [2.2, 'hop', { gain: 0.6 }], [2.9, 'thud', { gain: 0.7 }], [3.3, 'hop', { gain: 0.5 }], [3.8, 'thud', { gain: 0.6 }],
    [4.6, 'step', { gain: 0.4 }], [5.0, 'step', { gain: 0.4 }], [5.4, 'step', { gain: 0.4 }], [5.8, 'step', { gain: 0.4 }], [6.6, 'huff', { gain: 0.6 }]],
  draw(ctx, t) {
    // Doddle: clambers out over the right side of the bed (pops up behind the nightstand), lands on the floor at 1700
    const ex = K(t, [[0.3, 0], [1.2, 1, 'inOut']]);
    const out = t > 1.2;
    const wk = stroll(t, [[4.4, 1700], [6.1, 1980]], 26, 2.2);
    const D = out ? standing(wk.x, { ...(wk.moving ? wk.w : {}), turn: 0.3, face: { ...EXPR.annoyed, lookX: 0.6, lookY: 0.3, blink: autoBlink(t, 3) }, squash: land(t, 1.25, 0.15),
      armL: t > 6.3 ? { a: 0.7, b: -2.1, hand: 'fist' } : undefined, armR: t > 6.3 ? { a: 0.7, b: -2.1, hand: 'fist' } : undefined })
      : pose({ x: lerp(1000, 1700, ex), y: lerp(1652, FY, ex) - Math.sin(ex * Math.PI) * 220, s: 1, rot: ex * 0.3, crouch: 30, face: { ...EXPR.determined }, armL: { a: 2.0, b: -0.5 }, armR: { a: 2.0, b: -0.5 } });
    // the sheep: from his tummy, hop down onto the nightstand side, then onto the rug, and lie down
    const p = t < 2.2 ? { x: 1150, y: 1540, mode: 'sit', flip: -1 } : t < 2.9 ? { x: lerp(1150, 1800, (t - 2.2) / 0.7), y: lerp(1540, FY, (t - 2.2) / 0.7) - Math.sin((t - 2.2) / 0.7 * Math.PI) * 260, mode: 'jump', tuck: 1, flip: 1 }
      : t < 3.3 ? { x: 1800, y: FY, mode: 'stand', flip: 1 } : t < 3.8 ? { x: lerp(1800, 2250, (t - 3.3) / 0.5), y: FY - Math.sin((t - 3.3) / 0.5 * Math.PI) * 140, mode: 'jump', tuck: 1, flip: 1 } : { x: 2250, y: FY, mode: 'lie', flip: -1 };
    const sheep = { ...p, s: 1.3, eyes: 0.5, mouth: t > 4 ? 'chew' : 'smile', look: [0.5, 0], brow: 0.3, seed: 5, squash: land(t, 3.8, 0.3) };
    const cam = { x: K(t, [[0, 1300], [4, 1500, 'inOut']]), y: 1320, z: 0.86 };
    bedroomShot(ctx, cam, ST(), t, (c) => { if (!out && ex < 0.15) drawBed(c, bedDoddle({}), t, 'noarms'); }, (c) => {
      if (!out && ex < 0.15) drawBed(c, bedDoddle({}), t, 'arms');
      if (out || ex >= 0.15) drawDoddle(c, D, t);
      drawSheep(c, sheep, t);
    });
  },
};

// 4. FLOOR: he pushes. Shoulder in, feet scrabbling on the boards… he sinks into the wool, and it bounces him off. Bump.
const b04 = {
  name: 'B04 the push', dur: 8.5,
  cues: [[0.6, 'step', { gain: 0.5 }], [1.0, 'strain', { gain: 0.8 }], [1.2, 'scrabble', { gain: 0.8 }], [3.8, 'boing', { gain: 0.9 }], [4.3, 'thud', { gain: 0.8 }], [4.35, 'oof', { gain: 0.6 }], [5.8, 'chew', { gain: 0.6 }], [7.0, 'sigh', { gain: 0.6 }]],
  draw(ctx, t) {
    const sink = K(t, [[1.0, 0], [3.6, 1, 'in']]);
    const fly = clamp((t - 3.8) / 0.5);
    const pushing = t > 0.9 && t < 3.8;
    const x = t < 0.9 ? K(t, [[0, 1900], [0.9, 2050, 'out']]) : t < 3.8 ? 2050 + sink * 60 : lerp(2110, 1820, E.out(fly));
    const sc = pushing ? walk(t * 9, 30, 26) : { feet: {}, bob: 0, lean: 0 };
    const D = t < 3.8 ? standing(x, { ...sc, lean: pushing ? 0.45 : 0, crouch: pushing ? 30 : 0, turn: 0.4, face: pushing ? { ...EXPR.determined, mouth: 'grit', squint: 0.8, blush: sink, sweat: sink } : { ...EXPR.determined },
        armL: pushing ? { to: [150, -150], hand: 'open' } : undefined, armR: pushing ? { to: [170, -110], hand: 'open' } : undefined })
      : standing(x, { y: FY - Math.sin(fly * Math.PI) * 140, crouch: K(t, [[3.8, 0], [4.3, 110, 'out']]), rot: K(t, [[3.8, 0.2], [4.3, -0.15]]), feet: { L: [-70, -20], R: [60, -30] },
        face: t < 4.8 ? { ...EXPR.shock, eye: 1.3 } : { ...EXPR.sad, lookX: 0.6 }, armL: { a: 1.2, b: -0.4, hand: 'open' }, armR: { a: 1.2, b: -0.4, hand: 'open' } });
    // the wool dents where he pushes, then springs back
    const dent = pushing ? sink : t < 4.2 ? K(t, [[3.8, 1], [3.95, -0.4, 'out'], [4.2, 0]]) : 0;
    const sheep = { x: 2250, y: FY, s: 1.3, flip: -1, mode: 'lie', eyes: 0.5, mouth: t > 5 ? 'chew' : 'flat', look: [0.6, 0], brow: 0.3, seed: 5, squash: 1 - dent * 0.08 };
    const cam = { x: 2120, y: 1590, z: K(t, [[0, 1.28], [8.5, 1.36]]) };
    room(ctx, cam, ST({ top: (c) => { bang(c, 2120, 1720, t - 3.8, 1); dizzy(c, headPos(D).x, headPos(D).y - 120, t, win(t, 4.3, 6.5, 0.3), 80); } }), t, (c) => { drawSheep(c, sheep, t); drawDoddle(c, D, t); });
  },
};

// 5. FLOOR: he tries to LIFT it. Big breath, heave… it weighs nothing! He carries it over to the wardrobe, sets it
// down, dusts off his hands — and it floats back through the air like a balloon and settles exactly where it was.
const b05 = {
  name: 'B05 the lift', dur: 9.0,
  cues: [[0.4, 'inhale', { gain: 0.6 }], [1.2, 'strain', { gain: 0.6 }], [1.5, 'whistle_up', { gain: 0.8 }], [2.2, 'step', { gain: 0.4 }], [2.6, 'step', { gain: 0.4 }], [3.0, 'step', { gain: 0.4 }], [3.4, 'step', { gain: 0.4 }],
    [3.9, 'thud', { gain: 0.3 }], [4.4, 'clap', { gain: 0.6 }], [5.0, 'float', { gain: 0.7 }], [6.6, 'thud', { gain: 0.3 }], [7.0, 'pop_eyes', { gain: 0.9 }], [7.1, 'sting_shock', { gain: 0.6 }]],
  draw(ctx, t) {
    const up = K(t, [[1.4, 0], [1.6, 1, 'back']]);
    const carry = t > 1.6 && t < 3.9;
    const wk = stroll(t, [[0, 2120], [1.9, 2120], [3.8, 2560], [5.6, 2560], [6.2, 2480]], 26, 2.2);
    const putDown = t > 3.9;
    const fl = clamp((t - 5.0) / 1.6);
    const sx = putDown ? lerp(2700, 2250, E.inOut(fl)) : wk.x + 60, sy = putDown ? FY - Math.sin(fl * Math.PI) * 220 : carry || up > 0 ? FY - 170 - up * 260 : FY;
    const D = standing(wk.x, { ...(wk.moving ? wk.w : {}), turn: 0.2, crouch: t < 1.4 ? K(t, [[0.4, 0], [1.2, 40]]) : 0,
      face: t < 1.4 ? { ...EXPR.blow, puff: 1, blush: 0.6, squint: 0.6 } : t < 1.9 ? { ...EXPR.shock, eye: 1.3 } : t < 4.6 ? { ...EXPR.happy } : t < 6.9 ? { ...EXPR.sly, lookX: -0.6 } : { ...EXPR.shock, eye: 1.4, lookX: -0.7, mouth: 'o', open: 0.7 },
      head: { turn: t > 6.8 ? -0.5 : 0.2, jaw: t > 7 ? 0.4 : 0 },
      armL: carry || up > 0.1 && t < 3.9 ? { a: 2.75, b: -0.2, hand: 'open' } : t > 4.3 && t < 4.7 ? { to: [-20, -160], hand: 'open' } : undefined,
      armR: carry || up > 0.1 && t < 3.9 ? { a: 2.75, b: -0.2, hand: 'open' } : t > 4.3 && t < 4.7 ? { to: [20, -170], hand: 'open' } : undefined });
    const sheep = { x: carry ? wk.x : sx, y: carry ? FY - 430 : sy, s: 1.3, flip: -1, mode: putDown && fl > 0 && fl < 1 ? 'float' : carry ? 'lie' : 'lie', eyes: 0.5, mouth: fl > 0 && fl < 1 ? 'smile' : 'chew', look: [0.6, 0], brow: 0.3, seed: 5, shadow: !carry };
    if (t < 1.6) { sheep.x = 2250; sheep.y = FY - up * 300; }
    const cam = { x: 2380, y: 1540, z: 1.12 };
    room(ctx, cam, ST(), t, (c) => {
      if (carry || t < 1.6) { drawDoddle(c, D, t); drawSheep(c, sheep, t); } else { drawSheep(c, sheep, t); drawDoddle(c, D, t); }
    });
  },
};

// 6. CU: he thinks. Finger on the moustache… a bulb! He looks across the room at the footstool.
const b06 = {
  name: 'B06 the stool idea', dur: 5.5,
  cues: [[0.5, 'hmm', { gain: 0.5 }], [2.2, 'ding', { gain: 0.9 }], [3.4, 'zip', { gain: 0.4 }], [4.2, 'chuckle', { gain: 0.5 }]],
  draw(ctx, t) {
    const D = standing(2480, { turn: -0.2, face: t < 2.2 ? { ...EXPR.worry, lookY: -0.6, lookX: -0.5, mouth: 'wavy' } : t < 3.4 ? { ...EXPR.idea } : { ...EXPR.sly, lookX: 0.8, lookY: 0.4 },
      head: { tilt: t < 2.2 ? -0.08 : 0, turn: t > 3.4 ? 0.4 : -0.2 },
      armR: t < 2.2 ? { to: [40, -250], hand: 'point', stretch: 1.3, ha: -0.6 } : t < 3.4 ? { to: [70, -420], hand: 'point', stretch: 1.5, ha: -1.4 } : undefined, armL: { a: 0.7, b: -2.1, hand: 'fist' } });
    const hp = headPos(D);
    room(ctx, { x: hp.x + 60, y: hp.y + 80, z: 1.9 }, ST({ top: (c) => bulb(c, hp.x, hp.y - 230, t - 2.2, 0.9) }), t, (c) => drawDoddle(c, D, t), 0.5);
  },
};

// 7. FLOOR: he fetches the footstool, carries it over, sets it down in front of the sheep. A hurdle! He dusts his
// hands and points: me — this — jump. The sheep watches, chewing.
const STOOL = [2050, 1880];
const b07 = {
  name: 'B07 the hurdle', dur: 8.0,
  cues: [[0.4, 'step', { gain: 0.4 }], [0.8, 'step', { gain: 0.4 }], [1.2, 'step', { gain: 0.4 }], [1.8, 'scrape', { gain: 0.6 }], [2.4, 'step', { gain: 0.4 }], [2.8, 'step', { gain: 0.4 }], [3.2, 'step', { gain: 0.4 }], [3.6, 'step', { gain: 0.4 }],
    [4.2, 'clunk', { gain: 0.8 }], [4.8, 'clap', { gain: 0.6 }], [5.6, 'zip', { gain: 0.4 }], [6.3, 'zip', { gain: 0.4 }], [7.0, 'zip', { gain: 0.4 }], [7.2, 'chew', { gain: 0.5 }]],
  draw(ctx, t) {
    const wk = stroll(t, [[0, 2300], [1.5, 2700], [2.2, 2700], [4.0, 2150]], 26, 2.4);
    const carrying = t > 1.9 && t < 4.15;
    const D = standing(wk.x, { ...(wk.moving ? wk.w : {}), flip: wk.x < 2690 && t > 2.0 ? -1 : 1, turn: t > 4.4 ? -0.3 : 0.1, crouch: carrying ? 10 : t > 4.0 && t < 4.3 ? 50 : 0,
      face: t < 4.4 ? { ...EXPR.happy, lookX: 0.3 } : { ...EXPR.sly, lookX: -0.6 },
      armL: carrying ? { to: [-100, -110], hand: 'fist' } : t > 4.6 && t < 5.0 ? { to: [-20, -170], hand: 'open' } : t > 5.4 && t < 6.0 ? { to: [-40, -330], hand: 'point', stretch: 1.4 } : undefined,
      armR: carrying ? { to: [100, -110], hand: 'fist' } : t > 4.6 && t < 5.0 ? { to: [20, -170], hand: 'open' } : t > 6.1 && t < 6.7 ? { to: [-200, -60], hand: 'point', stretch: 1.4 } : t > 6.8 ? { to: [-160, -280], hand: 'point', stretch: 1.5, ha: -1 } : undefined });
    const stoolAt = t < 1.9 ? [2850, 1870] : carrying ? [wk.x - (D.flip || 1) * 0, FY - 100] : STOOL;
    const sheep = { x: 2250, y: FY, s: 1.3, flip: -1, mode: 'lie', eyes: 0.5, mouth: 'chew', look: [t > 4.5 ? -0.3 : 0.6, 0], brow: 0.3, seed: 5 };
    // the sheep lies behind the hurdle line: it was at 2250 — move it a bit right so the stool fits between them
    sheep.x = 2420;
    room(ctx, { x: 2330, y: 1590, z: 1.22 }, ST(), t, (c) => {
      drawSheep(c, sheep, t);
      if (!carrying) stool(c, stoolAt[0], stoolAt[1], 1.3);
      drawDoddle(c, D, t);
      if (carrying) stool(c, stoolAt[0], stoolAt[1] + 60, 1.3);
    });
  },
};

// 8. FLOOR: demonstration number one. Run-up… jump… his toe catches the stool. Face-plant. Stars. Laughter outside.
const b08 = {
  name: 'B08 demonstration one', dur: 8.0,
  cues: [[0.3, 'step', { gain: 0.4 }], [0.7, 'step', { gain: 0.4 }], [1.1, 'step', { gain: 0.4 }], [1.8, 'patter', { gain: 0.8 }], [2.5, 'jump', { gain: 0.6 }], [2.62, 'clonk', { gain: 0.8 }], [3.05, 'crash', { gain: 1.0 }],
    [3.2, 'clatter', { gain: 0.7 }], [3.6, 'twinkle', { gain: 0.4 }], [4.2, 'baa_laugh', { gain: 0.6, pan: -0.8 }], [5.6, 'baa_laugh', { gain: 0.45, pan: -0.8 }], [6.5, 'groan', { gain: 0.6 }]],
  draw(ctx, t) {
    // back up (0-1.5), run (1.8-2.5), leap (2.5), trip (2.62), dive and land face down at 2950 (3.05)
    const back = K(t, [[0, 1980], [1.4, 1650, 'inOut']]);
    const run = clamp((t - 1.8) / 0.7);
    const dive = clamp((t - 2.5) / 0.55);
    let D;
    if (t < 1.8) D = standing(back, { ...(t < 1.4 ? walk(t * 2.2, 22, 18) : { crouch: K(t, [[1.4, 0], [1.75, 40]]) }), flip: 1, turn: 0.2, face: { ...EXPR.determined } });
    else if (t < 2.5) D = standing(lerp(1650, 1930, E.in(run)), { ...walk(t * 5, 34, 30), lean: 0.25, face: { ...EXPR.determined, mouth: 'grit' }, armL: { a: -0.6 + Math.sin(t * 30) * 0.8, b: -1.2 }, armR: { a: -0.6 - Math.sin(t * 30) * 0.8, b: -1.2 } });
    else if (t < 3.05) D = pose({ x: lerp(1930, 2280, dive), y: FY - Math.sin(dive * Math.PI * 0.8) * 160 - 60 * dive, s: 1, rot: lerp(0.2, 1.45, E.in(dive)), crouch: 20, face: { ...EXPR.shock, eye: 1.4, mouth: 'o', open: 0.6 },
      armL: { a: 2.6, b: 0, hand: 'open' }, armR: { a: 2.6, b: 0, hand: 'open' }, feet: { L: [-40, 0], R: [40, -40] } });
    else D = pose({ x: 2280, y: FY - 70, s: 1, rot: 1.5, squash: land(t, 3.05, 0.2), face: { ...EXPR.sad, blink: 0.7, mouth: 'wavy' }, armL: { a: 2.9, b: 0, hand: 'open' }, armR: { a: 2.9, b: 0, hand: 'open' } });
    const tip = t < 2.62 ? 0 : K(t, [[2.62, 0], [2.9, -1.4, 'out'], [3.15, -1.57, 'bounce']]);
    const sx = t < 2.62 ? 0 : K(t, [[2.62, 0], [3.1, 90, 'out']]);
    const sheep = { x: 2560, y: FY, s: 1.3, flip: -1, mode: 'lie', eyes: t > 3.0 && t < 3.6 ? 1.2 : 0.5, mouth: t > 3.6 ? 'smirk' : 'o', look: [0.7, 0.2], brow: 0.3, seed: 5 };
    const hp = headPos(D);
    const cam = { x: 2150, y: 1600, z: 1.15 }; const sh = shake(t, 9 * win(t, 3.05, 3.3, 0.04)); cam.sx = sh[0]; cam.sy = sh[1];
    room(ctx, cam, ST({ top: (c) => { puff(c, 2350, FY - 30, t - 3.05, 1.3); dizzy(c, hp.x + 10, hp.y - 60, t, win(t, 3.5, 7.5, 0.3), 80); speedLines(c, hp.x, hp.y, 0, win(t, 1.9, 2.6, 0.05) * 0.8); } }), t, (c) => {
      drawSheep(c, sheep, t);
      stool(c, STOOL[0] + sx, STOOL[1], 1.3, tip);
      drawDoddle(c, D, t);
    });
  },
};

// 9. CU: he gets up. Dusts off. Rolls up his sleeves. This time.
const b09 = {
  name: 'B09 this time', dur: 5.0,
  cues: [[0.6, 'rustle', { gain: 0.5 }], [1.5, 'zip', { gain: 0.4 }], [2.0, 'zip', { gain: 0.4 }], [2.8, 'sting_determined', { gain: 0.9 }], [3.4, 'glint', { gain: 0.6 }]],
  draw(ctx, t) {
    const roll = (t0) => win(t, t0, t0 + 0.45, 0.1);
    const D = standing(2250, { turn: -0.15, crouch: K(t, [[0, 60], [0.7, 0, 'out']]), face: t < 2.6 ? { ...EXPR.grumpy, lookX: -0.3 } : { ...EXPR.determined, squint: 0.6 },
      armL: roll(1.4) ? { to: [70 + Math.sin(t * 20) * 20, -150], hand: 'fist' } : t > 2.6 ? { a: 0.8, b: -2.3, hand: 'fist' } : undefined,
      armR: roll(1.9) ? { to: [-70 + Math.sin(t * 20) * 20, -150], hand: 'fist' } : t > 2.6 ? { a: 0.8, b: -2.3, hand: 'fist' } : undefined });
    const hp = headPos(D);
    room(ctx, { x: hp.x, y: hp.y + 140, z: K(t, [[0, 1.6], [2.6, 1.6], [3.0, 2.0, 'out']]) }, ST(), t, (c) => drawDoddle(c, D, t), 0.55);
  },
};

// 10. FLOOR: demonstration two. He revs his legs like a cartoon car… ZOOM… and sails over the stool in glorious slow
// motion. Lands. TA-DA! Applause from the window.
const b10 = {
  name: 'B10 demonstration two', dur: 9.0,
  cues: [[0.2, 'step', { gain: 0.4 }], [0.6, 'step', { gain: 0.4 }], [1.4, 'rev', { gain: 0.9 }], [2.4, 'zoom', { gain: 0.9 }], [2.65, 'jump', { gain: 0.6 }], [2.7, 'choir', { gain: 0.6 }],
    [5.0, 'thud', { gain: 0.7 }], [5.25, 'tada', { gain: 0.9 }], [5.9, 'applause', { gain: 0.9, pan: -0.7 }], [6.2, 'baa', { gain: 0.5, pan: -0.7 }], [6.9, 'baa_lamb', { gain: 0.45, pan: -0.7 }]],
  draw(ctx, t) {
    const rev = win(t, 1.3, 2.4, 0.05);
    const leap = clamp((t - 2.65) / 2.35);
    let D;
    if (t < 1.3) D = standing(K(t, [[0, 1800], [1.0, 1560, 'inOut']]), { ...walk(t * 2.2, 22, 18), flip: -1, face: { ...EXPR.determined } });
    else if (t < 2.4) D = standing(1560, { ...walk(t * 14, 30, 40), lean: 0.3, crouch: 20, face: { ...EXPR.determined, mouth: 'grit', squint: 0.7 }, armL: { a: -0.8, b: -1.4, hand: 'fist' }, armR: { a: -0.8, b: -1.4, hand: 'fist' } });
    else if (t < 2.65) D = standing(lerp(1560, 1840, (t - 2.4) / 0.25), { ...walk(t * 8, 40, 30), lean: 0.35, face: { ...EXPR.determined, mouth: 'grit' } });
    else if (t < 5.0) { const k = E.inOut(leap); D = pose({ x: lerp(1840, 2330, k), y: FY - Math.sin(k * Math.PI) * 330, s: 1, rot: Math.sin(k * Math.PI) * 0.15, crouch: 10, face: { ...EXPR.happy, eye: 1.1 },
      armL: { a: 2.4, b: 0.2, hand: 'open' }, armR: { a: 1.6, b: -0.3, hand: 'open' }, feet: { L: [-90, -30], R: [80, -50], tipL: 0.4 } }); }
    else D = standing(2330, { squash: land(t, 5.0, 0.2), crouch: K(t, [[5.0, 40], [5.25, 0, 'back']]), face: { ...EXPR.happy, blink: t > 5.3 ? 1 : 0, sleepLids: false, mouth: 'grin' },
      armL: { a: 2.6, b: 0.25, hand: 'open' }, armR: { a: 2.6, b: 0.25, hand: 'open' }, feet: { L: [-40, 0], R: [60, -40], liftR: 30 } });
    const hp = headPos(D);
    const sheep = { x: 2620, y: FY, s: 1.3, flip: -1, mode: 'lie', eyes: t > 2.7 && t < 5.2 ? 1.2 : 0.5, mouth: t > 5.2 ? 'o' : 'chew', look: [lerp(0.9, -0.5, leap), -0.3 * Math.sin(leap * Math.PI)], brow: t > 5.2 ? -0.5 : 0.3, seed: 5 };
    const cam = { x: K(t, [[0, 1900], [2.4, 1850], [5.0, 2150, 'inOut']]), y: 1560, z: 1.1 };
    room(ctx, cam, ST({ top: (c) => { speedLines(c, hp.x - 40, hp.y + 160, 0, rev * 0.9, 90); if (t > 1.3 && t < 2.4) puff(c, 1560 - 60, FY - 10, (t - 1.3) % 0.5, 0.6); } }), t, (c) => {
      drawSheep(c, sheep, t); stool(c, STOOL[0], STOOL[1], 1.3); drawDoddle(c, D, t);
    });
  },
};

// 11. THE WINDOW: the queue cheers, clapping their hooves. One swoons and drops out of sight.
const b11 = {
  name: 'B11 the crowd goes wild', dur: 5.5,
  cues: [[0.1, 'applause', { gain: 0.7 }], [0.6, 'baa', { gain: 0.5 }], [1.1, 'baa_lamb', { gain: 0.5 }], [2.4, 'swoon', { gain: 0.7 }], [2.7, 'whistle_down', { gain: 0.7 }], [3.3, 'thud', { gain: 0.3 }]],
  draw(ctx, t) {
    room(ctx, { ...WINCU, z: 1.55 }, ST({ outside: (c) => queue(c, t + 3, { clap: true, drop: 2.4 + 3 }) }), t, null, 0.45);
  },
};

// 12. FLOOR: the sheep gets up… walks AROUND the stool… and sits down on the other side. Facepalm. Then it smirks,
// trots back, and jumps it — perfectly. TWENTY.
const b12 = {
  name: 'B12 the sheep jumps', dur: 10.0,
  cues: [[0.4, 'creak', { gain: 0.3 }], [1.0, 'step_hoof', { gain: 0.4 }], [1.3, 'step_hoof', { gain: 0.4 }], [1.6, 'step_hoof', { gain: 0.4 }], [1.9, 'step_hoof', { gain: 0.4 }], [2.2, 'step_hoof', { gain: 0.4 }], [2.6, 'thud', { gain: 0.3 }],
    [3.2, 'slap', { gain: 0.8 }], [3.4, 'groan', { gain: 0.5 }], [4.8, 'chuckle_sheep', { gain: 0.5 }], [5.4, 'step_hoof', { gain: 0.4 }], [5.7, 'step_hoof', { gain: 0.4 }], [6.4, 'jump', { gain: 0.6 }], [6.5, 'choir', { gain: 0.45 }],
    [7.5, 'thud', { gain: 0.5 }], [7.6, 'tada', { gain: 0.7 }], [8.4, 'pop_eyes', { gain: 0.6 }], [8.9, 'clap', { gain: 0.6 }], [9.2, 'clap', { gain: 0.6 }]],
  draw(ctx, t) {
    // sheep: stand up at 2620, walk left in FRONT of the stool to 1780, sit; smirk; walk right to 1700→ back to 1650, leap over to 2350
    let p;
    if (t < 0.8) p = { x: 2620, y: FY, mode: t < 0.4 ? 'lie' : 'stand', flip: -1 };
    else if (t < 2.6) { const k = (t - 0.8) / 1.8; p = { x: lerp(2620, 1760, k), y: FY + Math.sin(k * Math.PI) * 90, mode: 'walk', phase: t * 2.6, flip: -1 }; }
    else if (t < 5.3) p = { x: 1760, y: FY, mode: 'sit', flip: t > 4.6 ? 1 : -1 };
    else if (t < 6.4) p = { x: K(t, [[5.3, 1760], [6.4, 1840]]), y: FY, mode: 'walk', phase: t * 3, flip: 1 };
    else if (t < 7.5) { const k = (t - 6.4) / 1.1; p = { x: lerp(1840, 2350, k), y: FY - Math.sin(k * Math.PI) * 300, mode: 'jump', tuck: clamp(Math.sin(k * Math.PI) * 1.8), rot: (k - 0.5) * 0.4, flip: 1 }; }
    else p = { x: 2350, y: FY, mode: 'sit', flip: 1, squash: land(t, 7.5, 0.3), head: { tilt: -0.25 } };
    const sheep = { ...p, s: 1.3, eyes: t > 4.6 && t < 6.4 ? 0.6 : t > 7.5 ? 0.05 : 0.5, mouth: t > 4.6 ? (t > 7.5 ? 'grin' : 'smirk') : 'chew', look: [t > 4.6 ? -0.8 : 0.4, 0], brow: t > 4.6 && t < 6.4 ? 0.6 : 0.2, seed: 5 };
    const palm = win(t, 3.1, 4.6, 0.15);
    const D = standing(2600, { flip: -1, turn: 0.1, face: t < 3.1 ? { ...EXPR.happy, lookX: 0.6 } : t < 4.6 ? { ...EXPR.sad, blink: 1 } : t < 8.3 ? { ...EXPR.annoyed, lookX: K(t, [[6.4, 0.8], [7.5, -0.5]]) } : { ...EXPR.shock, eye: 1.3, mouth: t > 8.8 ? 'grin' : 'o', open: 0.5 },
      head: { tilt: palm * 0.15 }, armR: palm ? { to: [30, -330], hand: 'open', stretch: 1.3, ha: -1.6 } : t > 8.8 ? { to: [-10 + Math.sin(t * 20) * 12, -170], hand: 'open' } : undefined,
      armL: t > 8.8 ? { to: [10 - Math.sin(t * 20) * 12, -170], hand: 'open' } : undefined });
    room(ctx, { x: 2200, y: 1580, z: 1.12 }, ST({ top: (c) => num(c, 20, 2100, 1330, t - 7.0, 140) }), t, (c) => {
      const front = t > 0.8 && t < 2.6; // walking round: in front of the stool
      if (!front) drawSheep(c, sheep, t);
      stool(c, STOOL[0], STOOL[1], 1.3);
      if (front) drawSheep(c, sheep, t);
      drawDoddle(c, D, t);
    });
  },
};

// 13. ROOM: the floodgates. Through the window, over the bed, over the hurdle, out. 21, 22, 23… Doddle conducts.
const B13 = Array.from({ length: 9 }, (_, i) => ({ t0: 0.4 + i * 0.85, leap: 1.15, h: 440, lamb: i === 5, spin: i === 7, seed: 40 + i }));
function trip2(t, o) {
  // trip() to the landing, then trot to the stool, hop it, trot off
  const L = LAND, u = t - o.t0 - o.leap;
  if (u < 0.25) return trip(t, o.t0, o);
  const s = 0.92, base = { s, seed: o.seed, lamb: o.lamb, eyes: 1, mouth: 'grin' };
  const a = 0.25, b = a + 0.3, c = b + 0.55;
  if (u < b) return { ...base, where: 'in', x: lerp(L[0], 1860, (u - a) / 0.3), y: L[1], mode: 'walk', phase: u * 3 };
  if (u < c) { const k = (u - b) / 0.55; return { ...base, where: 'in', x: lerp(1860, 2260, k), y: L[1] - Math.sin(k * Math.PI) * 190, mode: 'jump', tuck: 1, rot: (k - 0.5) * 0.4 }; }
  const x = 2260 + (u - c) * 600; if (x > 2700) return null;
  return { ...base, where: 'in', x, y: L[1], mode: 'walk', phase: u * 3 };
}
const b13 = {
  name: 'B13 the floodgates', dur: 9.5,
  cues: [...B13.flatMap((o, i) => [[o.t0, 'jump', { gain: 0.3, pan: -0.5 }], [o.t0 + o.leap + 0.55, 'hop', { gain: 0.3, pan: 0.5 }], ...(i % 3 === 0 ? [[o.t0 + 0.5, 'baa', { gain: 0.3 }]] : [])]),
    [1.0, 'chuckle', { gain: 0.5 }]],
  draw(ctx, t) {
    const D = standing(2260, { y: 2000, s: 1.08, flip: -1, turn: 0.1, face: { ...EXPR.happy, lookX: -0.4 + Math.sin(t * 2.4) * 0.3, lookY: -0.3 },
      armR: { to: [-100 + Math.sin(t * 7.4) * 60, -280 + Math.cos(t * 7.4) * 40], hand: 'point', stretch: 1.3, ha: -0.8 }, armL: { a: 0.6, b: -2.2, hand: 'fist' }, bob: Math.abs(Math.sin(t * 3.7)) * -6 });
    room(ctx, { x: 1330, y: 1310, z: 0.86 }, ST({ outside: (c) => { for (const o of B13) { const p = trip(t, o.t0, o); if (p && p.where === 'out') drawSheep(c, p, t); } },
      top: (c) => B13.forEach((o, i) => num(c, 21 + i, 1080, 1020, t - o.t0 - o.leap * 0.45, 120)) }), t, (c) => {
      stool(c, 2060, 1795, 0.92);
      for (const o of B13) { const p = trip2(t, o); if (p && p.where === 'in') drawSheep(c, p, t); }
      drawDoddle(c, D, t);
    });
  },
};

// 14. FLOOR: the last one — a tiny lamb. It hops the stool, lands at his feet and gazes up at him. He melts and bends
// down to pat it… and it SNATCHES HIS NIGHTCAP and runs. He feels his bald head. Oh no.
const b14 = {
  name: 'B14 the lamb steals the cap', dur: 8.5,
  cues: [[0.3, 'hop', { gain: 0.5 }], [0.9, 'thud', { gain: 0.3 }], [1.4, 'baa_lamb', { gain: 0.6 }], [1.8, 'aww', { gain: 0.6 }], [3.6, 'snatch', { gain: 1.0 }], [3.7, 'whistle_up', { gain: 0.5 }],
    [4.0, 'patter', { gain: 0.6 }], [5.2, 'pat_head', { gain: 0.6 }], [5.6, 'pop_eyes', { gain: 1.0 }], [5.7, 'sting_uhoh', { gain: 1.0 }]],
  draw(ctx, t) {
    const lean = K(t, [[2.0, 0], [3.3, 1, 'inOut'], [3.6, 1], [3.9, 0, 'out']]);
    const capped = t < 3.6;
    const feel = win(t, 4.8, 8.5, 0.2);
    const D = standing(2250, { turn: 0.2, lean: lean * 0.35, crouch: lean * 40, cap: { on: capped },
      face: t < 1.6 ? { ...EXPR.calm, lookX: 0.5, lookY: 0.5 } : t < 3.6 ? { ...EXPR.happy, lookX: 0.5, lookY: 0.7, blush: 0.8 } : t < 5.6 ? { ...EXPR.shock, lookX: -0.8, eye: 1.2 } : { ...EXPR.shock, eye: 1.45, pupil: 0.5, mouth: 'o', open: 0.7, lookY: -0.6, sweat: 1 },
      armR: lean > 0.2 ? { to: [150 + lean * 40, -60 + lean * 40], hand: 'open', stretch: 1.3 } : undefined,
      armL: feel ? { to: [-10, -430], hand: 'open', stretch: 1.55, ha: -1.4 } : undefined });
    // lamb: hops the stool from the left, lands at his feet, looks up; leaps to grab the cap; runs off left
    let p;
    if (t < 0.9) { const k = t / 0.9; p = { x: lerp(1760, 2420, k), y: FY - Math.sin(k * Math.PI) * 240, mode: 'jump', tuck: 1, flip: 1 }; }
    else if (t < 3.4) p = { x: 2420, y: FY, mode: 'stand', flip: -1, squash: land(t, 0.9) };
    else if (t < 3.85) { const k = (t - 3.4) / 0.45; p = { x: lerp(2420, 2330, k), y: FY - Math.sin(k * Math.PI) * 260, mode: 'jump', tuck: 0.7, flip: -1 }; }
    else p = { x: 2330 - (t - 3.85) * 900, y: FY, mode: 'walk', phase: t * 5, flip: -1 };
    const lamb = { ...p, s: 1.3, lamb: true, eyes: t < 3.3 ? 1.3 : 1, blush: t < 3.3 ? 1 : 0, mouth: t < 3.3 ? 'smile' : 'grin', look: t < 3.3 ? [-0.3, -0.8] : [-1, 0], head: { tilt: t < 3.3 ? 0.35 : 0 }, seed: 66 };
    const hp = headPos(D);
    room(ctx, { x: K(t, [[0, 2280], [4.5, 2280], [5.2, hp.x, 'inOut']]), y: K(t, [[4.5, 1600], [5.2, 1560, 'inOut']]), z: K(t, [[0, 1.3], [4.5, 1.3], [5.2, 1.75, 'out']]) }, ST(), t, (c) => {
      stool(c, STOOL[0], STOOL[1], 1.3);
      drawDoddle(c, D, t);
      if (p.x > 1000) {
        drawSheep(c, lamb, t);
        if (!capped) { const [mx, my] = sheepMouth(lamb); drawCap(c, mx, my, -0.3, 0.55, t, 0.8); }
      }
    });
  },
};

// 15. ROOM: the lamb skips across the bed, bounces off the quilt, up onto the sill — looks back, waggles the cap — and
// out of the window. Doddle charges after it and leans out into the night.
const b15 = {
  name: 'B15 out the window', dur: 7.5,
  cues: [[0.2, 'patter', { gain: 0.6 }], [1.2, 'boing', { gain: 0.8 }], [1.9, 'hop', { gain: 0.6 }], [2.5, 'baa_lamb', { gain: 0.7 }], [3.1, 'jump', { gain: 0.6 }], [3.0, 'patter', { gain: 0.8 }], [3.6, 'whistle_down', { gain: 0.4 }],
    [4.6, 'boing', { gain: 0.6 }], [5.6, 'thud', { gain: 0.6 }]],
  draw(ctx, t) {
    let p;
    if (t < 0.9) p = { x: lerp(1900, 1300, t / 0.9), y: lerp(1830, 1700, t / 0.9), mode: 'walk', phase: t * 5, flip: -1 };
    else if (t < 1.2) { const k = (t - 0.9) / 0.3; p = { x: lerp(1300, 1050, k), y: lerp(1700, 1620, k) - Math.sin(k * Math.PI) * 120, mode: 'jump', tuck: 1, flip: -1 }; }
    else if (t < 1.9) { const k = (t - 1.2) / 0.7; p = { x: lerp(1050, SILL[0] + 20, k), y: lerp(1620, SILL[1], k) - Math.sin(k * Math.PI) * 330, mode: 'jump', tuck: 1, flip: -1 }; }
    else if (t < 3.1) p = { x: SILL[0] + 20, y: SILL[1], mode: 'stand', flip: 1, squash: land(t, 1.9) };
    else if (t < 3.6) { const k = (t - 3.1) / 0.5; p = { x: lerp(SILL[0] + 20, SILL[0] - 120, k), y: SILL[1] - Math.sin(k * Math.PI) * 150 + k * 60, mode: 'jump', tuck: 1, flip: -1 }; }
    const lamb = p && { ...p, s: 1.3, lamb: true, eyes: 1, mouth: 'grin', look: t > 1.9 && t < 3.1 ? [0.8, 0] : [-1, 0], seed: 66 };
    // Doddle: in from the right, across the floor, dives onto the bed (boing) and up to the window
    const run = K(t, [[2.6, 2100], [4.4, 1350, 'in']]);
    let D;
    if (t < 4.4) D = standing(run, { ...walk(t * 5, 34, 28), flip: -1, lean: -0.25, cap: { on: false }, face: { ...EXPR.determined, mouth: 'grit', lookX: -0.8 } });
    else if (t < 5.6) { const k = (t - 4.4) / 1.2; D = pose({ x: lerp(1350, 640, k), y: lerp(FY, 1800, k) - Math.sin(k * Math.PI) * 420, s: 1, flip: -1, rot: -0.25, cap: { on: false }, face: { ...EXPR.determined, mouth: 'grit' }, armL: { a: 2.6, b: 0 }, armR: { a: 2.6, b: 0 } }); }
    else D = pose({ x: 620, y: 1800, s: 1, flip: -1, lean: -0.45, cap: { on: false }, face: { ...EXPR.worry, lookX: -0.9, lookY: -0.3 }, armL: { to: [-150, -240], hand: 'open' }, armR: { to: [-100, -260], hand: 'open' } });
    const flat = K(t, [[1.2, 0], [1.3, 1, 'out'], [1.6, 0, 'elastic']]);
    room(ctx, { x: K(t, [[0, 1350], [3.5, 1050, 'inOut']]), y: 1320, z: 0.9 }, ST({ quiltY: BR.BED.quiltY + flat * 40 }), t, (c) => {
      if (lamb) { drawSheep(c, lamb, t); const [mx, my] = sheepMouth(lamb); drawCap(c, mx, my, -0.3, 0.55, t, 0.8); }
      if (t > 2.6) drawDoddle(c, D, t);
    });
  },
};

export const ACT2 = [b01, b02, b03, b04, b05, b06, b07, b08, b09, b10, b11, b12, b13, b14, b15];
