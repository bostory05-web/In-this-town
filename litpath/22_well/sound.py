#!/usr/bin/env python3
"""Sound of "Who gets out of the well?": water from the first moment, a beat for those who fight, a soft guitar for the one who waits. When the others lie down too, they join his tune."""
import os, sys; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'kit'))
from snd2 import *
for e in EV:
    t, n, v, p = e['t'], e['n'], e['v'], e['p']
    if n == 'pour': bed('rain', t, p, .15, 3400, .8); bed('flush', t, p, .10, 1500, .9); continue
    if n == 'slap': fx.add(t, S('splat', 0, .25, 1.0), .5, .3, .2); fx.add(t, S('scrape2', 0, .55, 1.0, .02, .2), .3, .3, .2); fx.add(t, S('grunt', 0, .5, 1.), .16, .3); continue
    if n == 'splash': fx.add(t, S('splash' if int(p) % 2 else 'splash2', pitch=1.08 - .1 * v), .42 * v, 0, .28); fx.add(t, S('thud', pitch=.9), .22 * v); mu.add(t, drum(120, 42, .4), .22 * v); continue
    if n == 'slosh': a = R.uniform(0, .5); fx.add(t, F(S('splash2', a, a + .3, R.uniform(1.1, 1.4), .04, .15), 3500), .15 * v, -.4 if p else -.1, .25); continue
    if n == 'grip': fx.add(t, S('clay', 0, .14, .95 + .05 * p), .22 * v, .3, .25); fx.add(t, S(f'stepcave{int(p) % 2 + 1}', pitch=1.15), .2 * v, .3, .3); continue
    if n == 'thump': fx.add(t, S('thump', pitch=1.1), .5 * v, -.3); fx.add(t + .03, S('grunt', 0, .4, 1.2), .15 * v, -.4); continue
    if n == 'fall': fx.add(t, S('whoosh', 0, .8, 1., .03, .3), .3 * v, 0, .25); continue
    if n == 'crownoff': fx.add(t, S('bell', 0, .5, 1.7), .12, -.2, .4); fx.add(t + .05, S('coinspin', 0, .6, 1.1, .01, .3), .2, -.2, .3); continue
    if n == 'crownland': fx.add(t, far(S('coin', pitch=.7), 1500), .4, -.2, .4); continue
    if n == 'reach': fx.add(t, S('splat', 0, .2, 1.2), .3, .3, .2); mu.add(t, bell(81, .8), .1, .2, .4); continue
    if n == 'stone': fx.add(t, S('crack2', 0, .4, 1.), .5, .3, .25); fx.add(t + .05, S('rubble', 0, .6, 1.2, .01, .3), .28, .3, .25); continue
    if n == 'tug': fx.add(t, far(S('scrape', 0, .3, .8, .03, .12), 900), .3 * v, -.3, .4); continue
    if n == 'calm': [mu.add(t + .13 * i, bell(m, 1.4), .12 * v, .1, .45) for i, m in enumerate((74, 78, 81))]; continue
    if n == 'under': fx.add(t, far(S('splash', 0, 1., .7), 900), .3, .3, .4); mu.add(t, piano(38, 2.4), .24, 0, .5); continue
    if n == 'leave': mu.add(t, strings(62, 1.4, .3, .6), .09, 0, .4); fx.add(t, far(S('whoosh', 0, .9, .8, .1, .4), 1200), .3, 0, .3); continue
    if n == 'out': i = int(p); m = (74, 78, 81, 86)[i]; mu.add(t, bell(m, 1.8), .16, 0, .45); mu.add(t, gtr(m - 12, 1.4, 3200), .14, 0, .3); fx.add(t, S('splash2', 0, .4, 1.3, .02, .2), .18 * v, 0, .25); continue
    std(t, n, v, p)
# the dark of the well: drops
for i, q in enumerate(np.arange(.9, 27, 1.7)): am.add(q, S(f'drip{i % 3 + 1}', pitch=R.uniform(.9, 1.1)), .16, (-1) ** i * .5, .6)
# those who fight
drive(0., 9.95, .7, (38, 38, 41, 43), (1, 1, 0, 0), 2); mel(0., ((0, 74), (.5, 74), (1., 77), (1.5, 74), (2.25, 72), (3., 74), (4., 81), (4.5, 79), (5., 77), (5.5, 79), (6., 81)), .15, .9)
rise(8.6, 9.95, .26, 62); mu.add(10.72, piano(38, 3.), .3, 0, .5); mu.add(10.72, piano(26, 3.), .2, 0, .4)
drive(11.3, 12.7, .55, (38,), (1,), 1)
# the one who waits: a lazy guitar, no drums
for a, c in ((14.2, 'D'), (15.2, 'G'), (17.7, 'D'), (18.7, 'A'), (20.4, 'G'), (21.4, 'D')): [mu.add(a + .06 * k, gtr(m + (12 if m < 55 else 0), 1.6, 2700), .13, -.1, .3) for k, m in enumerate(CH[c])]
pad(12.7, 1.5, (50, 57, 65), .06); drive(16.0, 17.5, .5, (41,), (0,), 1); mu.add(18.9, bass(38, 1.), .3); [mu.add(18.9 + .25 * i, drum(120, 50, .2), .16 + .02 * i) for i in range(9)]
pad(21.4, 1.2, (45, 52, 57), .07, .2, .5); warm(22.6, ('G', 'D'), 1., .75)
# he leaves the crown, everybody comes up
[mu.add(q, piano(m, 2.6), .17, 0, .5) for q, m in ((24.25, 59), (24.6, 62), (25.0, 66), (25.4, 69), (25.8, 71), (26.1, 74))]; rise(25.6, 26.95, .24, 57)
drive(26.95, 30.4, .72, (38, 43, 45), (0, 0, 0), 2, bar=1.25); mel(26.95, ((0, 86), (.5, 83), (1., 81), (1.5, 78), (2., 81), (2.5, 83), (3., 86)), .19, 1.2); pad(26.95, 3.4, (62, 66, 69), .06)
mu.add(30.45, gtr(50, 1.6, 2600), .2); mu.add(31.95, bell(81, 1.2), .16, 0, .4); mu.add(31.95, gtr(57, 1.2, 2600), .2)
warm(33.1, ('D', 'G', 'D'), 1., .95); mel(33.1, ((0, 81), (.5, 78), (1., 83), (1.5, 81), (2., 86)), .18, 1.6)
finish(gm=.36)
