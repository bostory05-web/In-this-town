// LOST LEGENDS — Ep13 SPEED ABOARD: the beats (when things happen on screen), the sound effects on them and the name
// cards. No three.js here: shots.js reads the beats, the audio mix reads SFX and the captions read LABELS
// (node -e "import('./film/js/ep13/events.js').then(m => console.log(JSON.stringify({SFX: m.SFX, LABELS: m.LABELS})))").
// Sound: calm. No wave beds, few swooshes; real sounds where you see them (the landing thump, the bucket, the bell, the
// gull, the reel, the lead's splash, the breakers in the fog, the barks and their echoes, the wheel).
// 'bark' is Speed's own "Woof! Woof! Woof!" take (d3, the cold open's o3 take), 'echo' the same take far away (quieter, darker, a little later).
import { T, WT, WHO, DURATION } from './timing.js';

export const S_ = (id, o = 0) => T[id][0] + o;
export const END = (id, o = 0) => T[id][0] + T[id][1] + o;
const norm = (w) => w.toLowerCase().replace(/[^a-z0-9']/g, '');
export function W_(id, w, n = 0, o = 0) { const ws = WT[id].filter(([x]) => norm(x).startsWith(norm(w))); const q = ws[Math.min(n, ws.length - 1)]; return (q ? q[1] : T[id][0]) + o; }
export function W1(id, w, n = 0, o = 0) { const ws = WT[id].filter(([x]) => norm(x).startsWith(norm(w))); const q = ws[Math.min(n, ws.length - 1)]; return (q ? q[2] : END(id)) + o; }
export { T, WT, WHO, DURATION };

// ---------------------------------------------------------------- beats
export const B = {
  run0: S_('a2', 0.0),                                // somebody running down the dock
  jump: W_('a3', 'jumped', 0, -0.15),                 // he jumps the gap ...
  land: W_('a3', 'landed', 0, -0.05),                 // ... and lands on the deck
  swab: W_('a11', 'speed', 0, -0.2),                  // he swabs the whole deck in fifteen seconds
  splashH: W_('a12', 'haldor', 0, 0.2),               // Haldor steps into the water ...
  slip: S_('a13', -0.1),                              // ... and slips
  nap: W_('a15', 'lay', 0, -0.2),                     // Haldor lies down on the coil
  bell: W_('a18', 'rang', 0, 0.1),                    // eight bells, eight more, eight more
  bell2: W_('a18', 'then', 0, 0.35), bell3: W_('a18', 'then', 1, 0.35),
  wake: S_('a19', -0.15),                             // Haldor wakes
  gull: W_('a21', 'seagull', 0, -0.4),                // the gull lands on the rail
  grab: W_('a21', 'took', 0, -0.1),                   // ... and takes the biscuit
  drop: W_('a23', 'dropped', 0, -0.1),                // it drops the biscuit and flies
  throw: W_('b4', 'throw', 0, 0),                     // the log goes over the stern
  glass: W_('b5', 'turns', 0, -0.1),                  // the glass is turned
  reel: S_('b7', 0.0),                                // the reel spins
  stop: S_('b8', 0.0),                                // Stop!
  run: W_('b13', 'ran', 0, -0.1),                     // Speed runs the deck with the line
  celeb: W_('b16', 'jump', 0, -0.25),                 // the celebration: jump, spin, land arms out
  lie: W_('b20', 'lay', 0, -0.3),                     // he lies down flat
  sip: S_('b25', -0.1),                               // the first sip
  go: W_('b33', 'go', 0, -0.05),                      // the mast race starts
  fog: S_('c1', 0.0),                                 // the fog bank rolls in
  lead1: W_('c8', 'threw', 0, -0.1),                  // the lead goes in
  lead2: W_('c12', 'threw', 0, 0),
  surf: W_('c16', 'waves', 0, -0.4),                  // breakers somewhere close
  echo1: END('d4', 0.35),                             // the first echo, out of the fog
  echo2: S_('d10', 2.0),                              // two seconds: the cliffs on the left
  echo3: S_('d13', 1.0),                              // one second: rocks ahead
  bark4: S_('d17', -1.5),                             // to the right: nothing comes back
  wheel: W_('d16', 'spun', 0, -0.2),                  // Captain Crane spins the wheel
  dawn: S_('d19', -0.3),                              // the fog lifts
  hop: W_('e5', 'jumped', 0, -0.15),                  // Speed jumps back onto the dock
  tie: W_('e7', 'tied', 0, -0.2),                     // Haldor ties up the bell rope
};

// ---------------------------------------------------------------- sound effects [time, name, gain dB]
const dings = (t0, n = 8, dt = 0.24) => Array.from({ length: n }, (_, i) => [t0 + i * dt + (i % 2 ? 0 : 0.05), 'bell', -14 - (i % 2) * 2]);
export const SFX = [
  [B.jump, 'whoosh', -20], [B.land, 'thump', -8],
  [S_('a11', 0.6), 'bucket', -12], [W_('a11', 'fifteen', 0, 0), 'splash_s', -18], [S_('a12', 0.2), 'splash_s', -16], [S_('a12', 1.0), 'splash_s', -18],
  [B.slip, 'thump', -10],
  ...dings(B.bell), ...dings(B.bell2), ...dings(B.bell3),
  [B.gull, 'gull', -14], [B.grab, 'gull', -16], [B.drop, 'flap', -14], [B.drop + 0.3, 'gull', -18],
  [B.throw + 0.5, 'splash_s', -18], [B.reel, 'reel', -12],
  [B.celeb + 0.55, 'thump', -12],
  [B.lie + 0.4, 'thump', -14],
  [B.fog, 'wind', -20],
  [B.lead1 + 0.9, 'plop', -12], [B.lead2 + 0.7, 'plop', -12],
  [B.surf, 'breakers', -14], [S_('c17', 0.3), 'breakers', -16], [S_('d1', 0.2), 'breakers', -20],
  [B.echo1, 'echo', -10], [B.echo2, 'echo', -12], [B.echo3, 'echo', -9],
  [B.bark4, 'bark', 0],
  [B.wheel, 'wheel', -12],
  [B.hop, 'whoosh', -20], [B.hop + 0.5, 'thump', -10],
  [B.tie, 'bell', -22],
];

// ---------------------------------------------------------------- name cards (top left) [from, to, text]
// only where the picture has no title of its own (a card on top of a picture's title reads as a mess)
export const LABELS = [
  [W_('o4', 'cartoon', 0, -0.3), END('o4', -2.6), 'ISHOWSPEED · A FAN CARTOON'],
  [S_('a1', 0.3), S_('a1', 3.0), 'FINN, 12'],
  [S_('a5', 0.1), S_('a5', 2.6), 'BOSUN HALDOR'],
  [W_('a7', 'captain', 0, 0), W_('a7', 'then', 0, 0), 'CAPTAIN CRANE'],
];
