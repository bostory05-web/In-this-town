// LOST LEGENDS — Ep16 BERMUDA TRIANGLE: the beats (when things happen on screen), the lightning strikes, the sound
// effects on them and the name cards. No three.js here: shots.js reads the beats, the audio mix reads SFX and STRIKES,
// the captions read LABELS and PLACES
// (node -e "import('./film/js/ep16/events.js').then(m => console.log(JSON.stringify({SFX: m.SFX, LABELS: m.LABELS})))").
// Sound: calm under the talking, scary in the storm. A steady rain bed under the storm (no rhythmic swells, no left-right
// movement), one thunder clap per strike you see, the buzz of Saint Elmo's fire, the creak and the bell on the ghost
// ship, the compass needle's tick.
import { T, WT, WHO, DURATION } from './timing.js';

export const S_ = (id, o = 0) => T[id][0] + o;
export const END = (id, o = 0) => T[id][0] + T[id][1] + o;
const norm = (w) => w.toLowerCase().replace(/[^a-z0-9']/g, '');
export function W_(id, w, n = 0, o = 0) { const ws = WT[id].filter(([x]) => norm(x).startsWith(norm(w))); const q = ws[Math.min(n, ws.length - 1)]; return (q ? q[1] : T[id][0]) + o; }
export function W1(id, w, n = 0, o = 0) { const ws = WT[id].filter(([x]) => norm(x).startsWith(norm(w))); const q = ws[Math.min(n, ws.length - 1)]; return (q ? q[2] : END(id)) + o; }
export { T, WT, WHO, DURATION };

// ---------------------------------------------------------------- beats
export const B = {
  spin0: W_('o1', 'compass', 0, -0.1),                // the cold open: the needle spinning
  needle: W_('a18', 'moved', 0, -0.15),               // the third night: the needle moves by itself
  turn: W_('a18', 'turned', 0, -0.1),
  candle: W_('a20', 'little', 0, -0.2),               // the little light far out on the water
  tap: W_('b1', 'tapped', 0, 0),                      // Crane taps the glass
  starsOut: W_('b4', 'stars', 0, -0.2),               // the stars go out, one by one
  hit: W_('b5', 'storm', 0, -0.35),                   // the storm hits
  elmo: W_('b9', 'pointed', 0, -0.1),                 // Haldor points up: the blue fire
  wave: W_('b15', 'biggest', 0, -0.4),                // the rogue wave rises
  lift: W_('b19', 'lifted', 0, -0.1),                 // up, and up, and up ...
  drop: W_('b19', 'dropped', 0, -0.1),                // ... and down the other side
  calm: W_('b19', 'gone', 0, -0.1),                   // the storm is gone
  ghost: W_('b20', 'ship', 0, -0.25),                 // the ghost ship in the fog
  wheel: W_('c5', 'wheel', 0, 0),                     // her wheel turns by itself
  clock: W_('c8', 'clock', 0, -0.2),                  // the stopped clock
  book: W_('c8', 'logbook', 0, -0.2),                 // the open logbook
  grab: W_('c9', 'grabbed', 0, -0.1),                 // Haldor grabs your arm
  creak: W_('c15', 'creaked', 0, -0.1),               // something creaks behind you
  bell: W_('c15', 'bell', 0, 0.1),                    // a bell rings, once, below
  ran: W_('c17', 'ran', 0, -0.1),
  jump: W_('c17', 'jumped', 0, -0.1),
  slide: W_('c17', 'slid', 0, -0.2),
  tear: W_('d6', 'tore', 0, -0.2),                    // the fog tears open: the North Star
  swing: W_('d9', 'swung', 0, -0.2),                  // the needle swings back to north
  sun: W_('d10', 'sun', 0, -0.2),                     // sunrise: Bermuda
  open: W_('e8', 'opened', 0, -0.1),                  // you open the logbook, at the last page
  date: W_('e11', 'date', 0, -0.2),                   // the date at the top of the page
};

// ---------------------------------------------------------------- lightning [time, strength 0..1, bolt seed]
// one strike per visible flash; spaced unevenly, so it never becomes a rhythm
export const STRIKES = [
  [W_('o1', 'storm', 0, -0.15), 1.0, 1],
  [W_('o1', 'compass', 0, 0.9), 0.55, 2],
  [S_('o2', 0.1), 0.8, 3],
  [W_('o3', 'never', 0, -0.1), 0.6, 4],
  [W_('b5', 'lightning', 0, 0.05), 1.0, 5],
  [W_('b5', 'crack', 0, 0.0), 0.9, 6],
  [W_('b6', 'five', 0, -0.1), 0.8, 7],
  [W_('b6', 'dozens', 0, 0.1), 0.6, 8],
  [S_('b7', 0.4), 0.7, 9],
  [W_('b8', 'monster', 0, 0.1), 0.85, 10],
  [S_('b10', 0.2), 0.6, 11],
  [W_('b12', 'thunderstorm', 0, 0.0), 0.75, 12],
  [W_('b14', 'storm', 0, 0.0), 0.65, 13],
  [W_('b15', 'wave', 0, 0.2), 1.0, 14],
  [W_('b16', 'nowhere', 0, 0.0), 0.5, 15],
  [W_('b17', 'measured', 0, 0.0), 0.55, 16],
  [S_('b18', 0.1), 0.95, 17],
];
export function flashAt(t) {   // how bright the sky is from the strikes (two quick pulses, then a fade)
  let f = 0;
  for (const [s, k] of STRIKES) { const u = t - s; if (u < 0 || u > 0.9) continue; f = Math.max(f, k * (u < 0.06 ? 1 : u < 0.12 ? 0.35 : u < 0.2 ? 0.85 : Math.exp(-(u - 0.2) * 7))); }
  return f;
}
export function strikeAt(t) { let b = null; for (const s of STRIKES) if (t >= s[0] && t < s[0] + 0.45) b = s; return b; }

// ---------------------------------------------------------------- sound effects [time, name, gain dB]
export const SFX = [
  ...STRIKES.map(([s, k], i) => [s + 0.05 + 0.25 * (1 - k), i % 3 === 1 ? 'thunderFar' : 'thunder', -10 - 8 * (1 - k)]),
  [B.spin0, 'tick', -20],
  [B.needle, 'tick', -20], [B.turn, 'tick', -22],
  [B.tap, 'tap', -18],
  [B.hit - 0.5, 'gust', -14],
  [B.elmo + 0.2, 'buzz', -18],
  [B.wave, 'roar', -12], [B.drop, 'wave', -9],
  [B.wheel, 'creak', -16],
  [B.clock + 0.3, 'tock', -22],
  [B.creak, 'creak', -12],
  [B.bell, 'bell', -12],
  [B.ran, 'steps', -16],
  [B.tear, 'chime', -22],
  [B.swing, 'tick', -20],
  [B.sun + 0.4, 'gulls', -24],
  [B.open, 'page', -18],
  [B.date + 0.4, 'sting', -14],
];

// ---------------------------------------------------------------- captions moved off the pictures' own words
// [from, to, ASS numpad position, margin left, margin bottom/top] for the captions that start in [from, to)
export const PLACES = [
  [S_('a9', -0.1), S_('a12', -0.1), 8, 0, 175],                 // Columbus's log: under the title (the dates sit low)
  [S_('a15', -0.1), W_('a15', 'When', 0, -0.2), 8, 0, 60],      // the Sargasso Sea: top (NO COAST AT ALL sits low)
  [S_('b6', -0.1), S_('b7', -0.1), 8, 0, 60],                   // lightning vs the sun: top (the labels sit low)
  [S_('b8', -0.1), S_('b9', -0.1), 8, 0, 60],                   // warm water, cold wind: top
  [S_('b12', -0.1), S_('b13', -0.1), 7, 80, 40],                // Saint Elmo's fire: top left (the saint's line sits low right)
  [S_('c12', -0.1), S_('c15', -0.1), 8, 0, 175],                // the Cyclops, Flight 19: under the title
  [S_('d5', -0.1), S_('d6', -0.1), 1, 80, 40],                  // the North Star: bottom left, off NORTH POLE
  [S_('d11', -0.1), S_('d12', -0.1), 1, 80, 40],                // pink sand: bottom left, off TINY RED SHELLS
  [S_('e2', -0.1), S_('e3', -0.1), 1, 60, 40],                  // the magazine: bottom left, beside it
  [S_('e3', -0.1), S_('e4', -0.1), 8, 0, 60],                   // the busy sea: top (the banner sits low)
  [S_('e5', -0.1), S_('e6', -0.1), 1, 80, 40],                  // the magnetic pole: bottom left, off the compass
  [S_('e6', -0.1), S_('e7', -0.1), 8, 0, 60],                   // the torch and the campfire: top, in the night sky
  [S_('e9', -0.1), S_('e10', -0.1), 2, 0, 12],                  // the last page: as low as it goes
];

// ---------------------------------------------------------------- name cards (top left) [from, to, text]
export const LABELS = [
  [S_('a1', 0.4), S_('a1', 3.2), 'FINN, 12'],
  [S_('a2', 0.1), S_('a2', 2.6), 'CAPTAIN CRANE'],
  [S_('a4', 0.1), S_('a4', 2.6), 'BOSUN HALDOR'],
];
