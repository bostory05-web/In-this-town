#!/usr/bin/env python3
"""Sound of "Who Outruns The Train?": iron wheels right behind them, a chord like a horn, steps on gravel, a rusty wheel that turns once, twice, three times. Under the tracks it is suddenly quiet."""
import os, sys; os.environ['DUR'] = '31.9'; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'kit'))
from snd2 import *
def horn(t, d, g): [mu.add(t, strings(m, d, .03, .35), g, 0, .45) for m in (53, 56, 59, 65, 68)]; mu.add(t, bass(41, d), g * 1.6, 0, .1); fx.add(t, S('moan', 0, d, .55, .02, .3), g * 1.1, 0, .4)
def boom(t, g): fx.add(t, S('boomfar', pitch=.72), 1.05 * g, 0, .45); fx.add(t, S('slam', pitch=.6), .85 * g, 0, .4); mu.add(t, drum(150, 28, 1.2), 1. * g)
for e in EV:
    t, n, v, p = e['t'], e['n'], e['v'], e['p']; i = int(p)
    if n == 'horn': horn(t, 1.3 if t < 1 else .45, .16 * v); (boom(t, .8) if t < 1 else None); continue
    if n == 'run': fx.add(t, S(f'step{i % 4 + 1}', pitch=R.uniform(.92, 1.1)), .34 * v, R.uniform(-.25, .25), .22); continue
    if n == 'split': [fx.add(t + .12 * k, S('slam', pitch=1.1 - .1 * k), .5, 0, .2) for k in range(2)]; fx.add(t - .05, wide(S('whoosh2', 0, .5, 1., .02, .05)), .5); continue
    if n == 'break': fx.add(t, S('crash', pitch=.95), .8, 0, .2); fx.add(t, S('plank1', pitch=.8), .7); fx.add(t + .03, S('rubble', 0, .9, 1.1, .005, .5), .5); mu.add(t, drum(150, 34, .8), .9); continue
    if n == 'proud': fx.add(t, S('crowdroar', .3, 1.3, 1.1, .1, .6), .10); continue
    if n == 'slide': fx.add(t, S('scrape', 0, .55, 1.05, .02, .2), .5, 0, .2); fx.add(t, wide(S('whoosh', 0, .6, .95, .03, .3)), .45); continue
    if n == 'bonk': fx.add(t, S('bonk', pitch=.8), .85, 0, .3); fx.add(t, S('clash2', pitch=.55), .4, 0, .35); fx.add(t, S('thud', pitch=.8), .8); fx.add(t + .03, S('grunt', 0, .5, .95), .3); mu.add(t, drum(160, 34, .9), .9); continue
    if n == 'body': fx.add(t, S('thud', pitch=.85), .8, 0, .2); fx.add(t, S('mattress', pitch=.85), .4); continue
    if n == 'fizz': fx.add(t, S('sizzle', 0, 1.6, .9, .1, .9), .28); continue
    if n == 'pant': [fx.add(t + .5 * k, S('gasp', 0, .5, .8 - .05 * k, .02, .2), .16) for k in range(3)]; continue
    if n == 'near': rise(t, 8.7, .8, 50); continue
    if n == 'out': fx.add(t, S('poof', pitch=.9), .45, 0, .2); continue
    if n == 'hitm': boom(t, 1.); fx.add(t, wide(S('whoosh', 0, 1.2, .55, .02, .6)), .8); fx.add(t + .03, S('crash', 0, .9, .75, .01, .5), .3, 0, .3); continue
    if n == 'jam': boom(t, 1.); fx.add(t, S('crash', pitch=.7), .8, -.2, .3); fx.add(t, S('rubble', 0, 1.8, .75, .01, .8), .8, -.2, .3); [fx.add(t + .1 * k, S(f'clash{k % 5 + 1}', pitch=.5), .28 * .85 ** k, -.3, .4) for k in range(6)]; continue
    if n == 'relief': continue
    if n == 'wall': boom(t, .9); fx.add(t, S('thud', pitch=.7), .9, 0, .3); fx.add(t + .02, S('grunt', 0, .5, .85), .35); [mu.add(t + .02, piano(m, 2.4), .24, 0, .5) for m in (38, 41, 44, 50)]; continue
    if n == 'eyes': fx.add(t, S('boomroll', 0, 1.6, .8, .3, .6), .45, -.2, .4); continue
    if n == 'stuck': fx.add(t, S('creaks', .2, .55, 1.1, .02, .1), .38, .1, .25); fx.add(t + .05, S('strain', 0, .5, .9, .05, .2), .16); continue
    if n == 'turn': fx.add(t, S('olddoor', .1, .65, 1. + .08 * i, .02, .15), .5, .1, .25); fx.add(t + .3, S('clash1', 0, .3, .8, .002, .2), .3); mu.add(t + .3, piano(57 + 3 * i, 1.6), .24, 0, .4); mu.add(t + .3, drum(120, 45, .4), .5); continue
    if n == 'spin': [fx.add(t + .13 * k, S('coal', pitch=.95 + .05 * k), .28, .1, .2) for k in range(7)]; continue
    if n == 'lid': fx.add(t, S('bigdoor', 0, 1.1, 1.2, .01, .3), .6, 0, .3); fx.add(t + .45, S('clash4', pitch=.5), .45, 0, .4); mu.add(t + .1, piano(77, 2.), .2, 0, .5); mu.add(t + .1, piano(81, 2.), .16, 0, .5); continue
    if n == 'merge': fx.add(t - .05, wide(S('whoosh2', 0, .6, .85, .02, .1)), .7); mu.add(t, drum(150, 32, .9), .9); horn(t, .7, .09); continue
    if n == 'call': fx.add(t, S('cork', pitch=1.2), .4, -.2, .2); continue
    if n == 'pound': fx.add(t, S('punch', pitch=R.uniform(.75, .85)), .36 * v, .2, .3); fx.add(t, S('thud2', pitch=.8), .3 * v, .2, .3); fx.add(t + .02, S(f'piece{i + 1}', 0, .2, 1.2), .10 * v); continue
    if n == 'lurch': fx.add(t, S('grind', 0, .9, .8, .02, .4), .55 * v, -.1, .35); fx.add(t, S('boomfar', pitch=.8), .7 * v, -.1, .4); mu.add(t, drum(100, 32, .8), .8 * v); continue
    if n == 'rush': [fx.add(t + .13 * k, S(f'step{k % 4 + 1}', pitch=1.), .5, 0, .2) for k in range(5)]; continue
    if n == 'grab': fx.add(t, S('thump', pitch=1.), .8, 0, .2); fx.add(t, S('splat', 0, .2, 1.05), .35); continue
    if n == 'shut': fx.add(t, S('bigdoor', 0, .8, 1., .003, .4), .8, 0, .3); fx.add(t, S('slam', pitch=.8), .8, 0, .3); continue
    if n == 'over': fx.add(t, S('rumble', 0, 1.6, .9, .02, .8), 1.); fx.add(t, S('grind', 0, 1., .65, .02, .5), .5); continue
    if n == 'crash': boom(t, 1.25); fx.add(t, S('crash', pitch=.6), .9, 0, .4); fx.add(t, S('rubble', 0, 2.4, .7, .01, 1.2), .7, 0, .4); continue
    if n == 'after': fx.add(t, S('boomfar', pitch=.6), .45, 0, .5); [fx.add(t + .12 * k, S(f'piece{k % 4 + 1}', 0, .3, R.uniform(1., 1.4)), .14 * .9 ** k, R.uniform(-.5, .5), .4) for k in range(9)]; continue
    if n == 'rumble': fx.add(t, S('rumble', 0, 1., .9, .4, .1), .8); [fx.add(t + .1 * k, S(f'piece{k % 4 + 1}', 0, .3, 1.3), .10, 0, .4) for k in range(6)]; continue
    if n == 'title': [mu.add(t + .06 * k, piano(m, 2.4), .16, 0, .5) for k, m in enumerate((62, 65, 69, 74) if t > 5 else (50, 53, 56))]; continue
    std(t, n, v, p)
# wheels on iron: close in the chase, far when it is stuck, coming back, gone
bed('rolling', 0., 9.6, .30, 2600, .8); bed('rumble', 0., 9.6, .30, 900, .9); bed('rolling', 13.0, 4.6, .14, 1200, .7); bed('rumble', 13.0, 4.6, .22, 700, .8); bed('rolling', 17.3, 3.9, .30, 2400, .8); bed('rumble', 17.3, 3.9, .34, 900, .9)
for t in np.arange(0, 9.5, .36): [fx.add(t + q, S('clash3', 0, .18, .42, .002, .12), .10, -.2, .2) for q in (0, .1)]
bed('stepcave1', 22., .1, 0.); bed('fire', 21.6, 10.2, .03, 5000, 1.)
for k, q in enumerate(np.arange(21.9, 23.9, .62)): fx.add(q, drum(70, 38, .3), .6, 0, .2); fx.add(q + .17, drum(62, 36, .3), .4, 0, .2)
# --- music: D minor chase, a breath, the same chase tighter, warm F major below
drive(0.02, 1.6, 1.1, (38,), (1,), 2, bar=1.6); drive(1.6, 7.6, 1.15, (38, 34, 36, 33), (1, 0, 0, 0), 3, bar=1.5); mel(2.1, ((0, 74), (.5, 77), (1., 81), (1.75, 79), (2.25, 77), (3., 74), (3.5, 77), (4., 82), (4.75, 81)), .17, 1.); drive(8.7, 10.5, 1.2, (38, 34), (1, 0), 3, bar=.9)
pad(10.4, 1.7, (53, 60, 65), .07, .4, .2); mel(10.5, ((0, 77), (.4, 81), (.8, 84)), .16, 1.4)
pad(12.2, 1.4, (50, 56, 62), .06, .3, .3); drive(13.1, 16.9, 1.1, (38, 38, 34, 33), (1, 1, 0, 0), 2, bar=.95); rise(16., 17.45, .7, 50)
drive(17.5, 20.9, 1.3, (38, 36, 34, 33), (1, 0, 0, 0), 3, bar=.85); mel(17.5, ((0, 81), (.42, 84), (.85, 86), (1.7, 84), (2.1, 86), (2.55, 89), (3., 93)), .18, .9)
mu.add(21.36, piano(38, 3.), .34, 0, .5); pad(22.3, 3.8, (50, 57, 62), .05, .8, .6); mel(24.6, ((0, 69), (.5, 72)), .18, 2.)
pad(26.15, 2.7, (53, 60, 65, 69), .10, .3, .5); mel(26.25, ((0, 77), (.35, 81), (.7, 84), (1.4, 89)), .22, 2.); warm(27.7, ('F', 'C', 'Dm'), 1.1, .9); rise(31.0, 31.88, .8, 50)
finish(gm=.44)
