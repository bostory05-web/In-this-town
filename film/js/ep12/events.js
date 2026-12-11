// LOST LEGENDS — Ep12 DOCTOR DOOM'S SUBMARINE: the beats (when things happen on screen), the sound effects on them and the
// name and fact cards. No three.js here: shots.js reads the beats, the audio mix reads SFX and the captions read LABELS
// (node -e "import('./film/js/ep12/events.js').then(m => console.log(JSON.stringify({SFX: m.SFX, LABELS: m.LABELS})))").
// Sound: calm. No wave beds, few swooshes; real sounds where you see them (bubbles, the hatch squeak and clang, the
// scrape under the ship, drips, the tick, the boom, the splash, fish landing).
import { T, WT, WHO, DURATION } from './timing.js';

export const S_ = (id, o = 0) => T[id][0] + o;
export const END = (id, o = 0) => T[id][0] + T[id][1] + o;
const norm = (w) => w.toLowerCase().replace(/[^a-z0-9']/g, '');
export function W_(id, w, n = 0, o = 0) { const ws = WT[id].filter(([x]) => norm(x).startsWith(norm(w))); const q = ws[Math.min(n, ws.length - 1)]; return (q ? q[1] : T[id][0]) + o; }
export function W1(id, w, n = 0, o = 0) { const ws = WT[id].filter(([x]) => norm(x).startsWith(norm(w))); const q = ws[Math.min(n, ws.length - 1)]; return (q ? q[2] : END(id)) + o; }
export { T, WT, WHO, DURATION };

// ---------------------------------------------------------------- beats
export const B = {
  rise0: W_('o1', 'iron', 0, -0.6),                  // the cold open: the iron monster comes up beside the ship
  open0: W_('o2', 'man', 0, -0.4),                   // ... the dome swings open, the masked man climbs out
  bubbles: W_('a8', 'line', 0, -0.4),                // a line of bubbles coming at the ship
  turn: W_('a11', 'turned', 0, -0.2),                // the glass eye turns
  sink1: W_('a12', 'sank', 0, -0.3),                 // it sinks
  bulge: W_('a19', 'bulge', 0, -0.6),                // the water bulges ...
  rise: W_('a19', 'came', 0, -0.2),                  // ... and the iron monster comes up
  squeak: W_('a21', 'squeak', 0, -0.3),              // the dome begins to open
  slam: W_('b8', 'slammed', 0, -0.2),                // the hatch slams shut
  sink2: W_('b8', 'sank', 0, -0.2),                  // it sinks straight down
  scrape: [W_('b18', 'scrape', 0, -0.05), W_('b18', 'scrape', 1, -0.05), W_('b18', 'scrape', 2, -0.05)],
  creak: W_('c3', 'creaked', 0, -0.2),               // a plank creaks; the leak starts
  drip: W_('c3', 'drip', 0, -0.2),
  shove: W_('c11', 'shoved', 0, -0.1),               // Haldor shoves the ship with his oar ...
  drift: W_('c12', 'haldor', 0, -0.2),               // ... and drifts away
  stop: W_('c18', 'stopped', 0, -0.1),               // the scraping stops
  pop: W_('c20', 'bobbing', 0, -0.3),                // the bomb bobs up
  tick: [W_('c20', 'tick', 0, 0), W_('c20', 'tick', 1, 0), W_('c20', 'tick', 2, 0)],
  dive: W_('d4', 'dived', 0, -0.25),                 // Finn dives in
  push: [W_('d5', 'pushed', 0, -0.2), W_('d6', 'push', 0, -0.15), W_('d6', 'push', 1, -0.15)],
  shove2: W_('d7', 'shove', 0, -0.2),                // Haldor's last shove with the oar
  boom: W_('d9', 'boom', 0, -0.05),                  // BOOM
  fish: W_('d10', 'rained', 0, -0.5),                // it rains fish
  up: W_('d11', 'bubbling', 0, -0.4),                // the iron monster comes back up
  pop2: W_('d11', 'flew', 0, -0.2),                  // the hatch flies open
  away: S_('d14', 0.2),                              // he cranks away
};

// ---------------------------------------------------------------- sound effects [time, name, gain dB]
export const SFX = [
  [B.rise0, 'surface', -10], [B.rise0 + 0.4, 'pour', -14],
  [B.open0, 'squeak', -12],
  [B.bubbles, 'bubble', -16], [B.bubbles + 2.0, 'bubble', -18],
  [B.turn, 'creak', -18],
  [B.sink1, 'bubble', -14],
  [B.bulge, 'rumble', -14], [B.rise, 'surface', -8], [B.rise + 0.5, 'pour', -12],
  [B.squeak, 'squeak', -10],
  [B.slam, 'clang', -8], [B.sink2, 'bubble', -12], [B.sink2 + 0.6, 'bubble', -14],
  ...B.scrape.map((s) => [s, 'scrape', -8]),
  [S_('c1', 0.6), 'scrape', -10], [S_('c2', 1.2), 'scrape', -8], [W_('c2', 'pushing', 0, 0), 'scrape', -9],
  [B.creak, 'creak', -8], [B.drip, 'drips', -10],
  [S_('c8', 0.5), 'scrape', -10], [W_('c8', 'turned', 1, 0), 'scrape', -10], [W_('c8', 'turned', 2, 0), 'scrape', -10],
  [B.shove, 'clunk', -10], [B.drift + 0.3, 'splash_s', -18],
  [B.pop, 'splash_s', -14],
  ...B.tick.map((s) => [s, 'tick', -6]),
  [S_('d2', 0.2), 'tick', -12], [S_('d2', 1.2), 'tick', -12], [S_('d2', 2.2), 'tick', -12], [S_('d2', 3.2), 'tick', -12],
  [B.dive + 0.5, 'splash_big', -6],
  ...B.push.map((s) => [s, 'splash_s', -16]),
  [B.shove2, 'clunk', -10],
  [B.boom, 'boom', -2], [B.boom + 0.6, 'pour', -8],
  [B.fish, 'plop', -12], [B.fish + 0.5, 'plop', -14], [B.fish + 0.8, 'flop', -10], [B.fish + 1.3, 'plop', -14], [B.fish + 1.7, 'flop', -12],
  [B.up, 'surface', -10], [B.pop2, 'clang', -10],
  [B.away, 'crank', -16],
];

// ---------------------------------------------------------------- name and fact cards (top left) [from, to, text]
export const LABELS = [
  [S_('a1', 0.3), S_('a1', 3.0), 'FINN, 12'],
  [W_('a2', 'new', 0, -0.3), END('a2', 0.3), 'NEAR NEW YORK · 1776'],
  [S_('a5', 0.1), S_('a5', 2.6), 'BOSUN HALDOR'],
  [W_('a15', 'cornelis', 0, -0.2), END('a16', 0.3), 'CORNELIS DREBBEL · LONDON · c.1620'],
  [W_('a17', 'david', 0, -0.2), END('a17', 0.3), 'DAVID BUSHNELL · 1775'],
  [S_('b3', 0.1), END('b3', 0.3), 'DOCTOR DOOM'],
  [W_('c15', 'isaac', 0, -0.2), END('c15', 0.3), 'ISAAC NEWTON · 1687'],
  [W_('d15', 'three', 0, -0.2), END('d15', 0.3), 'TOP SPEED: 3 MPH'],
  [W_('d19', 'ezra', 0, -0.2), END('d19', 0.3), 'SERGEANT EZRA LEE'],
  [W_('d20', 'hms', 0, -0.2), END('d20', 0.3), 'HMS EAGLE'],
  [W_('d24', 'george', 0, -0.2), END('d24', 0.3), 'GEORGE WASHINGTON'],
];
