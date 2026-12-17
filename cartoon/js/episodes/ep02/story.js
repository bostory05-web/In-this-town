// MR. DODDLE — Episode 2: "COUNTING SHEEP" (16:9 long form, ~7 min, no dialogue).
// Mr. Doddle can't sleep, so he counts sheep… and real ones start leaping through his window. One of them won't jump.
// A chase over the rooftops ends up in the night sky, where the sheep turn out to be clouds. And in the end, the
// sheep get his bed, and count HIM to sleep.
import { ACT1 } from './act1.js';
import { ACT2 } from './act2.js';
import { ACT3 } from './act3.js'; import { ACT4 } from './act4.js';
export const SIZE = [1920, 1080];
export const FPS = 30;
export const GRAIN = 0.05;
export const SHOTS = [...ACT1, ...ACT2, ...ACT3, ...ACT4];
// Score (film seconds). compose.py writes each kind; the silences between them are on purpose (comic timing).
export const MUSIC = [
  { kind: 'grumpy', t0: 7.0, t1: 19.4 },     // A02-A03 tossing, pillow — stops dead on the sneeze
  { kind: 'idea', t0: 22.6, t1: 24.5 },      // A04 the idea
  { kind: 'lullaby', t0: 27.0, t1: 39.9 },   // A05 the dream fence, cut by Muffin's pop
  { kind: 'tense', t0: 50.0, t1: 52.8 },     // A08 the window creaks open…
  { kind: 'sky', t0: 57.0, t1: 64.0 },       // A09 the first leap in slow motion
  { kind: 'sheep', t0: 69.5, t1: 97.3 },     // A11-A13 the counting theme, until one lands on him
  { kind: 'tiptoe', t0: 118.0, t1: 142.5 },  // B03-B05 push, boing, lift
  { kind: 'idea', t0: 145.2, t1: 147.5 },    // B06 the stool idea
  { kind: 'grumpy', t0: 148.5, t1: 156.3 },  // B07 fetching the hurdle
  { kind: 'sad', t0: 163.0, t1: 165.0 },     // B08 after the face-plant
  { kind: 'tense', t0: 167.0, t1: 171.9 },   // B09-B10 the run-up, cut on the zoom
  { kind: 'sheep', t0: 194.0, t1: 203.5 },   // B13 the floodgates
  { kind: 'chase', t0: 212.0, t1: 226.5 },   // B15-C01 after the lamb
  { kind: 'sky', t0: 226.5, t1: 232.0 },     // C02 silhouettes against the moon
  { kind: 'tiptoe', t0: 232.0, t1: 241.0 },  // C03 tiptoe along the ridge
  { kind: 'sad', t0: 245.5, t1: 248.0 },     // C04 in the geraniums
  { kind: 'tense', t0: 258.6, t1: 259.6 },   // C06 the strain
  { kind: 'sky', t0: 259.6, t1: 287.6 },     // C06-C09 floating up among the sleeping flock
  { kind: 'chase', t0: 293.1, t1: 297.5, gain: 0.7 },   // C10 flung home
  { kind: 'lullaby', t0: 344.0, t1: 360.4 }, // D06-D07 on the rug, counting cats
  { kind: 'sky', t0: 362.9, t1: 369.8 },     // D08 the sheep's dream: counting HIM
  { kind: 'lullaby', t0: 376.5, t1: 386.5 }, // D10 everyone asleep
  { kind: 'dawn', t0: 386.5, t1: 406.5 },    // D11-D12 sunrise, the flock goes home
  { kind: 'outro', t0: 412.6, t1: 416.5, gain: 0.55 },   // D13 the wink, ta-DA on the iris
];
// Steady low ambience (no swells, no movement): night crickets, then birds from the sunrise.
export const AMBIENCE = [{ kind: 'crickets', t0: 0, t1: 387.5, gain: 0.05 }, { kind: 'birds', t0: 386.8, t1: 416.5, gain: 0.06 }];
