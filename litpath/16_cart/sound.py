#!/usr/bin/env python3
"""Sound of "He carried everyone": a work song in low strings that gets heavier with every guest, wheels that creak, and the moment they turn without him."""
import os, sys; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'kit'))
from snd2 import *
for e in EV:
    t, n, v, p = e['t'], e['n'], e['v'], e['p']
    if std(t, n, v, p): continue
    if n == 'wheels':
        q = 0
        while q < p - .6: d = min(4.6, p - q); fx.add(t + q, far(S('rolling', .2, .2 + d, .75, .4, .4), 900), .2 * v, 0, .1); q += 4.2
        for i, q in enumerate(np.arange(.5, p - .5, 1.35)): fx.add(t + q, S('creaks', (i * .9) % 4, (i * .9) % 4 + .5, .8, .08, .2), .12 * v, -.1)
    elif n == 'load': fx.add(t, S('plank2', pitch=.8), .6 * v, -.2); fx.add(t, S('thump', pitch=.8), .6 * v, -.2); fx.add(t + .06, S('creaks', .3, 1., .75, .02, .3), .35, -.2); fx.add(t + .1, far(S('strain', 0, .7, .9), 1500), .2, .4)
    elif n == 'fall': fx.add(t, S('squelch', 0, .6, .8), .8, .3, .2); fx.add(t, S('thud', pitch=.75), .8, .3); fx.add(t, S('splash2', pitch=.8), .3, .3)
    elif n == 'ropeoff': fx.add(t, S('flap', 0, .4), .4, .2); fx.add(t + .15, S('thud', pitch=1.3), .2, .2)
    elif n == 'hush': mu.add(t, drum(70, 34, 1.2), .5, 0, .4); mu.add(t + .1, bell(86, 1.8), .1, 0, .6)
# the haul: one more voice for every passenger
RT = (33, 33, 29, 31)
for b in range(30):
    q = b * .5; r = RT[b // 4 % 4]; w = 1 + (q >= 1.7) + (q >= 6.8) + (q >= 10.2)
    (b % 2 == 0) and (mu.add(q, drum(70, 38, .5), .34 + .1 * w, 0, .15), mu.add(q, bass(r, .85), .24 + .04 * w, 0, .04)); (b % 2 == 1) and mu.add(q, S('woodhit', 0, .2, .9), .05 + .03 * w, .2, .2)
    mu.add(q, pluck(r + 24, .3), .14, .15, .15); w > 1 and mu.add(q + .25, pluck(r + 31, .3), .12, -.2, .15); w > 2 and mu.add(q, strings(r + 12, .4, .02, .15), .07, 0, .2); w > 3 and mu.add(q + .25, strings(r + 19, .22, .02, .1), .06, 0, .2)
mel(.5, ((0, 57), (1., 60), (1.5, 59), (2.5, 57), (4., 53), (5., 57), (6., 55), (8., 57), (9., 60), (9.5, 62), (10.5, 64), (12., 65), (13., 64)), .2, 1.6)
# alone in the rain
mu.add(15.5, piano(33, 3.), .34, 0, .5); [mu.add(16.6 + .8 * i, piano(m, 2.), .15, 0, .5) for i, m in enumerate((64, 60, 59, 57, 55, 57))]; pad(18.4, 3.6, (45, 52, 57), .06, 1.2, .8)
# it moves
pad(22.4, 4.4, (53, 57, 60, 64), .08, 1.5, .8); mel(22.9, ((0, 69), (.6, 72), (1.2, 76), (1.8, 74), (2.4, 77), (3., 81), (3.6, 79)), .2, 2.4)
mel(27., ((0, 77), (.55, 76), (1.1, 72), (1.65, 79)), .19, 2.2); pad(27., 1.8, (45, 52, 60), .06, .5, .5)
CH = (41, 36, 43, 45); drive(28.9, 34.9, .8, CH, (0, 0, 0, 1), 2, bar=1.5); mel(28.9, ((0, 81), (.75, 79), (1.5, 76), (2.25, 79), (3., 83), (3.75, 86), (4.5, 84), (5.25, 88), (6., 84)), .25, 1.9); warm(34.9, ('C',), 1.1, 1.)
finish(gm=.36)
