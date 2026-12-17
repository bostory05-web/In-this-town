// LOST LEGENDS — Ep15 SHIP'S CAT: the beats (when things happen on screen), the sound effects on them and the name
// cards. No three.js here: shots.js reads the beats, the audio mix reads SFX and the captions read LABELS
// (node -e "import('./film/js/ep15/events.js').then(m => console.log(JSON.stringify({SFX: m.SFX, LABELS: m.LABELS})))").
// Sound: calm. No wave beds, few swooshes; real sounds where you see them (the cat's meows, purr and hiss, the rats'
// squeaks, the string going tight, the lantern, the pounce, the storm's rain and wind, the big wave, the cat's splash).
import { T, WT, WHO, DURATION } from './timing.js';

export const S_ = (id, o = 0) => T[id][0] + o;
export const END = (id, o = 0) => T[id][0] + T[id][1] + o;
const norm = (w) => w.toLowerCase().replace(/[^a-z0-9']/g, '');
export function W_(id, w, n = 0, o = 0) { const ws = WT[id].filter(([x]) => norm(x).startsWith(norm(w))); const q = ws[Math.min(n, ws.length - 1)]; return (q ? q[1] : T[id][0]) + o; }
export function W1(id, w, n = 0, o = 0) { const ws = WT[id].filter(([x]) => norm(x).startsWith(norm(w))); const q = ws[Math.min(n, ws.length - 1)]; return (q ? q[2] : END(id)) + o; }
export { T, WT, WHO, DURATION };

// ---------------------------------------------------------------- beats
export const B = {
  eyes: W_('o1', 'glowing', 0, -0.2),                 // two green eyes in the dark (cold open)
  tight: W_('a14', 'tight', 0, -0.1),                 // the string goes tight
  eyes2: W_('a14', 'two', 0, -0.15),                  // the eyes, looking right back at you
  lamp: W_('a18', 'held', 0, 0),                      // Haldor holds the lantern up high
  meow1: W_('b1', 'cat', 0, 0.4),                     // the cat, caught in the light (a muffled meow round the fish)
  run1: W_('b5', 'stairs', 0, -0.5),                  // up the ladder ...
  run2: W_('b5', 'across', 0, -0.4),                  // ... across the deck ...
  run3: W_('b5', 'rigging', 0, -0.6),                 // ... up the rigging
  jump: W_('b7', 'jumped', 0, -0.1),                  // the jump from halfway up the mast
  land: W_('b7', 'landed', 0, 0.0),                   // ... and the landing
  freeze: W_('b12', 'froze', 0, -0.1),
  pounce: W_('b12', 'pounced', 0, -0.1),
  rat: W_('b13', 'rat', 0, -0.2),                     // out he comes with a rat
  drop: W_('b13', 'dropped', 0, 0.1),                 // the present at Crane's boots
  rats: W_('b14', 'rats', 0, -0.2),                   // the rats run out of the sacks
  storm: W_('c3', 'black', 0, -0.3),                  // the sky goes black
  wave: W_('c6', 'crashed', 0, -0.5),                 // the big wave over the side
  gone: W_('c6', 'gone', 1, -0.1),                    // ... and the cat is gone
  rope: W_('c9', 'threw', 0, -0.1),                   // the rope goes over
  grab: W_('c10', 'grabbed', 0, -0.1),                // the cat grabs it ...
  climb: W_('c10', 'climbed', 0, 0),                  // ... and climbs
  onDeck: W_('c10', 'deck', 0, 0),                    // ... onto the deck, soaked
  dawn: S_('c14', -0.4),
  land2: W_('c14', 'land', 0, -0.2),                  // land ahead
  stay: W_('d6', 'stay', 0, 0),                       // he can stay (Finn cheers)
  hat: W_('d8', "captain", 0, 0),                     // Captain Crane's hat (gone)
  found: W_('d10', 'curled', 0, -0.3),                // the cat in the hat under the bed
  kits: S_('d11', -0.1),                              // ... and five tiny kittens
};

// ---------------------------------------------------------------- sound effects [time, name, gain dB]
export const SFX = [
  [B.eyes + 0.6, 'purr', -24],
  [B.tight, 'twang', -16],
  [B.lamp - 0.3, 'lantern', -18],
  [B.meow1, 'meowfish', -14],
  [B.run1 + 0.2, 'patter', -20], [B.run3 + 0.3, 'patter', -20],
  [B.land, 'pat', -16], [B.land + 0.5, 'meow', -16],
  [B.pounce, 'thump', -14], [B.pounce + 0.25, 'squeak', -18],
  [B.drop, 'pat', -18], [B.drop + 0.4, 'meow', -14],
  [B.rats, 'squeaks', -16],
  [W_('b18', 'raced', 0, 0), 'patter', -20],
  [B.storm - 0.6, 'gust', -16],
  [B.wave, 'wave', -9],
  [W_('c8', 'swimming', 0, 0), 'meow', -18],
  [B.rope + 0.5, 'splash', -16],
  [B.onDeck + 0.3, 'hiss', -14],
  [W_('c13', 'dry', 0, 0.3), 'meow', -20],
  [W_('d5', 'cat', 1, 0.2), 'meow', -16],
  [B.stay + 0.6, 'purr', -18],
  [W_('d7', 'chair', 0, 0.2), 'purr', -20],
  [B.kits + 0.3, 'mews', -16], [B.kits + 1.6, 'mews', -18],
  [S_('e6', 1.2), 'meow', -16],
];

// ---------------------------------------------------------------- captions moved off the pictures' own words
// [from, to, ASS numpad position, margin left, margin bottom/top] for the captions that start in [from, to)
// (render/captions.py --place; the default is bottom centre, 215 px up)
export const PLACES = [
  [S_('a3', -0.1), W_('a3', 'whole', 0, -0.3), 2, 0, 40],      // the food store: under the morning cards
  [S_('a7', -0.1), S_('a8', -0.1), 8, 0, 170],                  // food for months / no shops: top, in the sky
  [S_('b9', -0.1), S_('b10', -0.15), 8, 0, 170],                // the film strip (labels under it): top, under the title
  [S_('b15', -0.1), W_('b15', 'one', 0, -0.2), 8, 0, 170],      // a ship's worst enemy: above the three cards
  [S_('b16', -0.1), S_('b17', -0.1), 8, 0, 170],                // ship's cats: above the ships (their labels sit low)
  [S_('c1', -0.1), S_('c2', -0.1), 2, 0, 60],                   // the old saying: under "get ready for a storm"
  [S_('c11', -0.1), S_('c12', -0.1), 1, 120, 60],               // Trim in the sea: bottom left, over the water, clear of the cat
  [W_('c12', 'today', 0, -0.25), S_('c13', -0.1), 4, 120, 0],   // Trim's statue: left, beside it (not on the TRIM plaque)
  [W_('d12', 'that', 0, -0.25), S_('d13', -0.1), 8, 0, 300],    // eating for six: above the row of kittens
  [S_('d13', -0.1), S_('d14', -0.15), 1, 120, 215],             // calico: bottom left, beside "almost always a girl"
  [S_('e3', -0.1), S_('e4', -0.1), 8, 0, 170],                  // extra toes / why sailors loved them: top
];

// ---------------------------------------------------------------- name cards (top left) [from, to, text]
// only where the picture has no title of its own
export const LABELS = [
  [S_('a1', 0.3), S_('a1', 3.0), 'FINN, 12'],
  [S_('a5', 0.1), S_('a5', 2.6), 'BOSUN HALDOR'],
  [S_('a6', 0.1), S_('a6', 2.6), 'CAPTAIN CRANE'],
];
