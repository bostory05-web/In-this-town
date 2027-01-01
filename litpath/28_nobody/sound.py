#!/usr/bin/env python3
"""Sound of "Nobody Is Coming in 2027": a street full of steps that do not stop, wind on a wall, a winter in three seconds, and one tune that he has to finish himself."""
import os, sys; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'kit'))
from snd2 import *
for e in EV:
    t, n, v, p = e['t'], e['n'], e['v'], e['p']; i = int(p)
    if n == 'slip': fx.add(t, S('scrape', 0, .4, .95 + .05 * i, .003, .15), .5 * v, 0, .2); fx.add(t + .02, S('cracks2', 0, .3, 1.1, .003, .1), .3 * v, 0, .2); [fx.add(t + .12 + .1 * k, S(f'piece{k % 4 + 1}', 0, .25, 1.3), .16 * v * .8 ** k, .2 - .1 * k, .35) for k in range(4)]; mu.add(t, drum(120, 38, .5), .45 * v); continue
    if n == 'grab': fx.add(t, S('thump', pitch=1.1), .6 * v, 0, .15); fx.add(t + .01, S('clay', 0, .15, .8), .3 * v); continue
    if n == 'hope': [mu.add(t - .9 + .3 * k, piano(m, 2.), .18, .1, .5) for k, m in enumerate((69, 74, 77))]; continue
    if n == 'flash': fx.add(t - .05, S('clocktick', 0, .2, 1.5), .5, .3, .2); fx.add(t + .02, S('lid', 0, .3, 1.7), .35, .3, .2); mu.add(t + .1, piano(50, 2.), .2, 0, .5); mu.add(t + .1, piano(51, 2.), .14, 0, .5); continue
    if n == 'heel': fx.add(t, S(f'step{i % 4 + 1}', pitch=1.12), .5 * v, 0, .2); continue
    if n == 'stepon': fx.add(t, S('step1', pitch=.95), .7, 0, .15); fx.add(t + .01, S('clay', 0, .25, .7), .6, 0, .15); fx.add(t + .04, S('grunt', 0, .5, 1.05), .3, 0, .2); mu.add(t, drum(150, 40, .5), .5); continue
    if n == 'fall': fx.add(t - .02, S('gasp', pitch=.95), .3, 0, .3); fx.add(t + .05, wide(S('gale', .5, 1.75, 1.05, .25, .05)), .5); fx.add(t + .1, wide(S('whoosh', 0, 1.0, .7, .3, .3)), .4); mu.add(t, strings(62, 1.28, 1.1, .03), .12, 0, .3); mu.add(t, strings(63, 1.28, 1.1, .03), .10, 0, .3); continue
    if n == 'tear': fx.add(t, S('paper', .1, .45, .7, .003, .1), .6, .3, .25); continue
    if n == 'crash': fx.add(t, S('thud', pitch=.75), 1., 0, .2); fx.add(t, S('boomfar', pitch=.9), .95, 0, .35); fx.add(t, S('mattress', pitch=.75), .6); fx.add(t + .02, S('debris2', 0, 1.4, 1.1, .003, .7), .45, 0, .35); mu.add(t, drum(150, 32, 1.), .8); continue
    if n == 'breath': fx.add(t, S('strain', 0, .7, 1.05, .04, .3), .12 * v, 0, .3); continue
    if n == 'call': [fx.add(t + .33 * k, far(S('gasp', 0, .5, .82 + .04 * i, .03, .2), 1600 - 380 * k), .2 * .5 ** k, 0, .5 + .2 * k) for k in range(3)]; mu.add(t, piano((69, 67, 65)[i], 1.6), .16, 0, .6); continue
    if n == 'winter': bed('gale', t, 4., .10, 1200, .8); continue
    if n == 'dayby': fx.add(t - .1, wide(S('whoosh2', 0, .8, .7, .15, .4)), .2, 0, .4); mu.add(t, bell((62, 65, 69)[i], 2.), .15, 0, .5); mu.add(t, piano((50, 46, 45)[i], 2.), .16, 0, .5); continue
    if n == 'shakeoff': fx.add(t, S('grasswalk', .1, .6, .7, .01, .2), .42, 0, .15); continue
    if n == 'climb': fx.add(t, S('scrape2' if i % 2 else 'scrape', .05 * (i % 4), .05 * (i % 4) + .12, 1.05, .004, .05), .2 * v, .1 * (-1) ** i, .2); fx.add(t + .02, S(f'step{i % 4 + 1}', pitch=1.25), .16 * v, 0, .2); continue
    if n == 'breakoff': fx.add(t, S('crack1', 0, .5, .95), .75, 0, .25); fx.add(t + .03, S('rubble', 0, .7, 1.2, .003, .3), .4, 0, .25); fx.add(t + .1, S('gasp', pitch=1.), .22, 0, .25); mu.add(t, drum(150, 40, .4), .4); continue
    if n == 'land2': fx.add(t, S('thud', pitch=.85), .85, 0, .2); fx.add(t, S('grasswalk', .1, .4, .7, .003, .1), .4); mu.add(t, drum(140, 34, .7), .6); continue
    if n == 'cloth': fx.add(t - .1, S('paper', .1, .5, .62, .02, .1), .5, 0, .15); fx.add(t + .12, S('zip', 0, .15, .8, .004, .05), .14); mu.add(t + .1, drum(120, 40, .4), .45); continue
    if n == 'jump': fx.add(t - .05, S('swish', pitch=.9), .35); fx.add(t + .08, S('thump', pitch=1.), .5, 0, .2); continue
    if n == 'storm': bed('rain', t, 1.6, .2, 6000, 1.); fx.add(t + .1, wide(S('thunder3', 0, 2.2, 1., .01, 1.2)), .4); continue
    if n == 'gust': fx.add(t, wide(S('gale', 1., 2.6, 1., .4, .7)), .3); fx.add(t + .1, S('flutter', 0, 1., .9, .1, .3), .16, .2, .2); continue
    if n == 'strain': fx.add(t, S('strain', 0, .9, .95, .04, .3), .2 * v, 0, .2); continue
    if n == 'finger': fx.add(t, S('scrape', .1 * i, .1 * i + .16, 1.2, .003, .06), .45, 0, .3); fx.add(t + .02, S('coin', 0, .1, .35), .12, 0, .4); mu.add(t, piano(74 + i, 1.2), .14, 0, .5); mu.add(t, drum(90, 40, .3), .4); continue
    if n == 'catchit': fx.add(t, S('splat', 0, .2, .95), .7, 0, .15); fx.add(t, S('thump', pitch=.85), 1.0, 0, .2); fx.add(t, S('punch', pitch=.7), .6, 0, .3); mu.add(t, drum(150, 32, 1.1), .9); [mu.add(t, strings(m, 1.7, .03, .9), .11, 0, .5) for m in (62, 69, 74, 78)]; continue
    if n == 'him': [mu.add(t + .16 * k, piano(m, 2.4), .2, 0, .5) for k, m in enumerate((74, 78, 81, 86))]; continue
    if n == 'haul': fx.add(t, S('strain', 0, 1.1, .92, .04, .3), .2, 0, .2); fx.add(t + .15, S('scrape', 0, .8, .85, .05, .3), .24, 0, .2); continue
    if n == 'merge': fx.add(t - .2, wide(S('whoosh2', 0, .9, .75, .2, .4)), .3, 0, .5); [mu.add(t + .07 * k, bell(m, 2.), .11, 0, .6) for k, m in enumerate((74, 78, 81, 86, 90))]; continue
    if n == 'turn': fx.add(t, S('swish', pitch=1.), .25); continue
    if n == 'reach': fx.add(t - .1, S('clay', 0, .15, .8), .3, 0, .2); continue
    std(t, n, v, p)
# the street: many steps, far and near, while we are up there
for a, b, g0 in ((0., 6.3, 1.), (22.6, 31., .8), (31., 36., .9)):
    for k, q in enumerate(np.arange(a, b, .137)): fx.add(q + R.uniform(-.03, .03), S(f'step{k % 4 + 1}', pitch=R.uniform(.9, 1.15)), g0 * R.uniform(.05, .13), R.uniform(-.8, .8), .25)
bed('crowdroar', 0., 6.2, .02, 700, .7)
# he cannot hold on
for a, r in ((0., 38), (1., 38), (2., 34), (3., 33), (4., 38), (5., 38)): mu.add(a, bass(r, .5), .3); mu.add(a + .5, bass(r, .4), .22)
mel(.25, ((0, 74), (.5, 72), (1., 69), (1.5, 70), (2., 69)), .15, 1.1); pad(0., 2.9, (50, 57, 62), .06, .1, .5); rise(4.75, 5.95, .3, 50)
pad(7.9, 2.9, (50, 57, 65), .06, 1.2, .8); pad(11.2, 3.1, (46, 53, 62), .06, 1., .8)
# he looks at his hands
mu.add(14.95, piano(50, 2.), .24, 0, .5); mu.add(15.2, piano(57, 2.), .18, 0, .5); mu.add(15.45, piano(62, 2.), .18, 0, .5)
drive(15.7, 17., .6, (38,), (1,), 1)
drive(19.05, 21.0, .85, (38, 34), (1, 0), 2, bar=1.); mu.add(21.02, bass(26, .5), .4); drive(21.55, 23.55, .95, (36, 38), (0, 1), 2, bar=1.)
mel(19.3, ((0, 74), (.25, 77), (.5, 81), (1., 79), (1.5, 77), (2.25, 74), (2.5, 77), (2.75, 81), (3.25, 84), (3.75, 86)), .16, .9); rise(22.6, 23.6, .35, 62)
pad(23.7, 1.95, (50, 51, 57), .06, .4, .05); rise(24.7, 25.65, .3, 50)
warm(27.35, ('D', 'G', 'D'), 1.0, .9, True); mel(27.6, ((0, 81), (.5, 86), (1., 85), (1.25, 81), (1.75, 79), (2.25, 78)), .15, 1.4)
pad(30.4, 1.4, (62, 66, 69), .06, .3, .5)
pad(32.1, 3.9, (50, 57, 62), .06, .5, .1); mel(33.75, ((0, 74), (.5, 77), (1., 81), (1.5, 79), (1.9, 77)), .15, 1.2); [mu.add(33.75 + .5 * k, bass((38, 38, 34, 34, 33)[k], .45), .28) for k in range(5)]
bed('wind', 0., 36., .07, 900, .8); bed('wind', 7.3, 16., .06, 700, .7)
finish(gm=.40)
