// "100 Floors. Only One Gets Out." - five wake up at the bottom of a tower. Only one of them has a shadow.
import { play } from '/kit3/core3.js'; import { DUR, drawShot, overShot, setNow, SH } from './kit.js'; import * as A1 from './act1.js';
for (const n of (new URLSearchParams(location.search).get('acts') || '2,3').split(',')) await import(`./act${n}.js`).catch((e) => { if (!/fetch|import/i.test(e.message)) throw e; console.error('act' + n + ' missing'); });
SH.sort((a, b) => a.t0 - b.t0); window.SHOTS = SH.map((h) => [h.id, h.t0]);
play({ dur: DUR, draw(t) { setNow(t); A1.reset10(); drawShot(t); }, over: overShot, cuts: SH.map((h) => h.t0) });
