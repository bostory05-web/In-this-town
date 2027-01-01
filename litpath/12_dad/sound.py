#!/usr/bin/env python3
"""Sound of "Dad never said he was tired": a light piano climb, then the same tune, slow, when we see who carried it."""
import os, sys; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'kit'))
from snd2 import *
for e in EV:
    t, n, v, p = e['t'], e['n'], e['v'], e['p']
    if std(t, n, v, p): continue
    if n == 'crackfall': fx.add(t, S('crack2', 0, .5), .8, .1, .2); fx.add(t, S('plank2'), .6); [fx.add(t + .3 + .07 * i, S(f'piece{i % 4 + 1}', 0, .3, 1.2), .2, .2, .4) for i in range(5)]
    elif n == 'push': fx.add(t, S('grind', 0, p, 1., .1, .2), .22 * v); fx.add(t + .1, far(S('strain', 0, 1.2, .8), 1200), .16)
    elif n == 'rise': fx.add(t, S('grind', .2, .2 + p, 1.1, .1, .1), .30 * v); fx.add(t + .1, far(S('grunt', 0, .5, .8), 1300), .16)
    elif n == 'scr': fx.add(t + .25, S('scrape2', 0, .35, 1.), .26)
    elif n == 'roll': fx.add(t, S('rolling', 0, p, .9, .3, .02), .5 * v, .5); [fx.add(t + q, S('thud', pitch=.8), .3 + .3 * q / p, .5) for q in (.32, .78, 1.2)]
    elif n == 'groan': fx.add(t, S('creaks', 0, 1.2, .8, .05, .4), .26); fx.add(t + .3, far(S('strain', 0, 1.4, .75), 1000), .2)
    elif n == 'reveal': fx.add(t, far(S('boomfar', pitch=.7), 500), .8, 0, .4); mu.add(t, piano(33, 3.), .36, 0, .5); mu.add(t + .02, piano(45, 3.), .24, 0, .5)
    elif n == 'mem': fx.add(t, far(S('strain', 0, 1., .78 + .05 * p), 1100), .2, 0, .5); mu.add(t, drum(100, 38, .9), .5)
# the climb: a small, bright tune that never thinks about it
TUNE = ((0, 72), (.5, 76), (1., 79), (1.5, 76), (2., 74), (2.5, 77), (3., 81), (3.5, 77))
for a, k, g in ((2.5, 0, .8), (6.5, 0, .9), (13.5, 2, 1.)):
    d = 4. if a < 13 else 2.5
    for q, m in TUNE:
        if q < d: mu.add(a + q, piano(m + k, 1.1), .17 * g, .1, .35)
    for i, q in enumerate(np.arange(0, d, .25)): r = (48, 43, 45, 41)[int(q // 1) % 4] + k; mu.add(a + q, pluck(r + (12, 19, 24, 19)[i % 4], .3), .13 * g, .2 * (-1) ** i, .25); (i % 4 == 0) and (mu.add(a + q, bass(r - 12, .8), .26 * g, 0, .04), kick(a + q, .36 * g))
[mu.add(.9 + d, piano(m, 1.4), .14, 0, .4) for d, m in ((0, 60), (.5, 64), (1., 67))]
for i, t in enumerate(np.arange(10.5, 12.0, .125)): mu.add(t, drum(100 + 5 * i, 50, .2), .22 + .03 * i)
[mu.add(10.5, strings(m, 1.55, 1.2, .04), .12, 0, .4) for m in (38, 45, 50, 53)]
# the top
warm(16., ('C', 'G'), 1.25, 1.1); mel(16., ((0, 84), (.4, 83), (.8, 79), (1.25, 86), (1.7, 83)), .2, 1.6)
# the truth: the same tune, slow and low
pad(20.6, 6.6, (45, 52, 57, 60), .085, 1.5, 1.); mel(21.0, ((0, 60), (.85, 64), (1.7, 67), (2.55, 64), (3.4, 62), (4.25, 65), (5.1, 69), (5.65, 65)), .26, 2.6); [mu.add(21. + .85 * i, bass((33, 33, 29, 29, 26, 26, 28)[i], .8), .26, 0, .05) for i in range(7)]
mel(27.8, ((0, 60), (.75, 64), (1.7, 67), (2.4, 71)), .2, 2.6); pad(27.8, 3.3, (41, 48, 57, 64), .07)
rise(30.3, 31.05, .5, 43)
warm(31.05, ('C', 'G', 'Am', 'F'), 1.25, 1.25); mel(31.05, ((0, 72), (.62, 76), (1.25, 79), (1.87, 76), (2.5, 74), (3.12, 77), (3.75, 81), (4.37, 79)), .27, 2.2)
finish(gm=.36)
