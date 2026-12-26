#!/usr/bin/env python3
"""Sound of "His neighbor has the perfect life"."""
import os, sys; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'kit'))
from snd import *
SCO = [(0, 57, 1), (.5, 60, 1), (.75, 62, .5), (1., 64, 1), (1.5, 60, 1), (2., 62, .5), (2.25, 60, .5), (2.5, 57, 1), (3., 55, 1), (3.5, 57, .5)]
def island(t, p, g):
    """the party next door: a sunny plucked tune"""
    PR = ((60, 64, 67, 72), (65, 69, 72, 77), (67, 71, 74, 79), (60, 64, 67, 72))
    for i, q in enumerate(np.arange(0, p, .25)):
        c = PR[(i // 4) % 4]
        if i % 4 == 0: mu.add(t + q, bass(c[0] - 24, .3), .30 * g, 0, .05); kick(t + q, .5 * g)
        if i % 2 == 1: [mu.add(t + q + .006 * k, gtr(m, .24, 4600), .10 * g, .2, .2) for k, m in enumerate(c[1:])]
        mu.add(t + q, piano(c[(0, 2, 1, 3, 2, 3, 1, 2)[i % 8]] + 12, .5), .12 * g, -.2, .3)
        if i % 4 == 2: clap(t + q, .14 * g)
for e in EV:
    t, n, v, p = e['t'], e['n'], e['v'], e['p']
    if n == 'room': am.add(t, wide(F(S('wind', 2, 2 + min(p, 5.), 1, .05, .1), 700)), .06); [fx.add(t + q, S('drip1', pitch=1.1), .10, -.5, .4) for q in np.arange(.6, p, 1.3)]
    elif n == 'party': am.add(t, wide(F(S('gull', 0, 1.4, 1, .05, .3), 5000 if v > .9 else 900)), .09 * v); am.add(t, wide(F(S('maracana', 9, 9 + min(p, 5), 1.2, .05, .2), 2500 if v > .9 else 700)), .07 * v)
    elif n == 'zoom': fx.add(t, wide(S('whoosh', pitch=.8)), .5)
    elif n == 'pop': fx.add(t, S('cork', pitch=1.1 + .08 * p), .42 * v, 0, .2); mu.add(t, piano((84, 86, 88, 91)[p], 1.), .16, 0, .4)
    elif n == 'off': fx.add(t, S('desk1', pitch=.8), .35, 0, .2); fx.add(t, S('clocktick', 0, .3), .2)
    elif n == 'bill': fx.add(t, S('paper', .1 + .2 * p, .55 + .2 * p, 1.1, .01, .15), .30 * v, -.4); fx.add(t + .5, S('page', 0, .25, 1.2), .34 * v, -.3)
    elif n == 'low': mu.add(t, piano(33, 2.), .36, 0, .4); mu.add(t, piano(45, 2.), .2, 0, .4)
    elif n == 'cut': [fx.add(t + .06 + q, S('scrape', .1 + q * .5, .3 + q * .5, 1.3, .01, .03), .36, -.3 + .6 * q) for q in np.arange(0, p, .22)]
    elif n == 'brush': [fx.add(t + .05 + q, S('scrape2', .05, .22, 1.7, .03, .06), .24, -.4 + .8 * q) for q in np.arange(0, p, .24)]; fx.add(t, S('squelch', 0, .3, 1.2), .22)
    elif n == 'plate': fx.add(t, S('clay', pitch=1.2 + .08 * p), .55, -.3 + .6 * p, .2); fx.add(t + .02, S('woodhit', pitch=1.2), .35, -.3 + .6 * p)
    elif n == 'tada': [mu.add(t + .03 * i, piano(m, 1.8), .2, 0, .4) for i, m in enumerate((60, 67, 72, 76, 84))]; fx.add(t, S('coinspin', 0, .5, 1.2), .2)
    elif n == 'hearts': [fx.add(t + q, S('cork2', 0, .12, R.uniform(1.5, 2.2)), .14, R.uniform(-.4, .5), .2) for q in np.arange(0, p, .19)]
    elif n == 'drop': fx.add(t - .2, S('whoosh2', pitch=1.2), .22); fx.add(t, S(('clash3', 'plank1', 'woodhit', 'thud2', 'twang')[p], 0, .45, (1.1, 1., .9, 1., 1.)[p]), .55 * v, (-.5, .3, -.4, .4, 0)[p], .15); fx.add(t, S('thud', pitch=.9 - .03 * p), .5)
    elif n == 'slurp': fx.add(t, S('slurp', 0, .6), .32, 0, .1)
    elif n == 'headoff': fx.add(t, S('plank2', 0, .2, 1.3), .5 * v, -.3); fx.add(t + .18, S('bonk'), .5 * v, -.3, .2)
    elif n == 'nail': fx.add(t, S('coal', pitch=1.25), .6, .1, .2); fx.add(t, S('woodhit', pitch=1.1), .6); fx.add(t + .02, S('cracks' if p else 'crack1', 0, .5, 1.), (.16, .34, .6)[p], .3, .2); [fx.add(t + .1 + .05 * i, S(f'debris{i % 2 + 1}', 0, .3, 1.3), .08 * (p + 1), .3) for i in range(2)]
    elif n == 'wall': fx.add(t, S('rubble', 0, 1.9, .95, .01, .9), .95, .1, .2); fx.add(t + .05, S('crash', pitch=.85), .7, 0, .2); fx.add(t + .1, F(S('boomfar', pitch=.9), 900), 1., 0, .3); [fx.add(t + .5 + .13 * i, S(f'piece{i % 4 + 1}', pitch=R.uniform(.7, 1.1)), .26 * .85 ** i, R.uniform(-.5, .5)) for i in range(9)]
    elif n == 'fold': fx.add(t - .2, S('flap', 0, .4, .8), .36 * v, .3); fx.add(t, S('thud2', pitch=1.1), .5 * v, .3); fx.add(t, S('plank1', 0, .2, .8), .3 * v, .3)
    elif n == 'reveal': [mu.add(t + .0 * i, piano(m, 2.2), .17, 0, .5) for i, m in enumerate((41, 53, 57, 60, 64))]
    elif n == 'bub': fx.add(t, S('cork', pitch=1.3 - .15 * p), .34, .4 - .8 * p, .2); fx.add(t + .02, S('grunt', 0, .3, 1.5 - .25 * p), .14, .4 - .8 * p)
    elif n == 'five': fx.add(t, S('splat', 0, .4, 1.1), .6, 0, .2); fx.add(t, S('crack2', 0, .2, .9), .5, 0, .2)
    elif n == 'laugh': fx.add(t, S('crowdlaugh', .4, .4 + p * .5, 1.05, .05, .6), .22, 0, .2)
    elif n == 'laughfar': fx.add(t, F(S('crowdlaugh', .4, 1.9, .95, .05, .8), 900), .22, .7, .3)
    elif n == 'warm': am.add(t, wide(S('fire', 0, p, 1, .2, .4)), .05)
    elif n == 'chew': fx.add(t, S('chew', 0, .5), .22, -.3)
    elif n == 'whip': fx.add(t, wide(S('whoosh', pitch=1.1)), .6)
# ---- music
def sneaky(a, b, g=.2):
    """low plucked steps: a man at a hole in the wall"""
    for i, t in enumerate(np.arange(a, b - .05, .25)): m = (45, None, 52, None, 57, 56, 52, None, 41, None, 48, None, 53, 52, 48, None)[i % 16]; m and mu.add(t, pluck(m + 12, .35), g, .1, .2); (i % 4 == 0) and mu.add(t, bass(33 if i % 16 < 8 else 29, .3), .3 * g / .2 * .6, 0, .05)
sneaky(0, 2.5, .24); mu.add(0, piano(57, 1.2), .18, 0, .4)
island(2.9, 2.9, 1.)
[mu.add(t, piano(m, 2.), .2, 0, .5) for t, m in ((5.95, 57), (6.45, 60), (6.95, 59), (7.45, 52), (7.95, 53), (8.3, 52))]; [mu.add(5.95, strings(m, 2.5), .06, 0, .4) for m in (45, 52)]
for i, t in enumerate(np.arange(8.6, 12.05, .125)):   # building: quick and proud
    m = (57, 60, 64, 69, 64, 60, 64, 72)[i % 8] + (0, 0, 2, 3)[min(3, i // 8)]; mu.add(t, pluck(m, .25), .17, .2 * (-1) ** i, .2)
    if i % 4 == 0: kick(t, .42); mu.add(t, bass(33 + (0, 0, 2, 3)[min(3, i // 8)], .2), .26, 0, .04)
    if i % 8 == 4: clap(t, .16)
island(12.7, 4.9, 1.); [mu.add(q[1], piano(m, .9), .2, 0, .4) for q, m in zip(((0, 15.22), (0, 15.72), (0, 16.22), (0, 16.72), (0, 17.22)), (79, 81, 83, 84, 86))]
[mu.add(t, piano(m, 2.2), .2, 0, .5) for t, m in ((17.75, 53), (18.25, 57), (18.75, 56), (19.75, 52), (20.15, 50))]; [mu.add(17.75, strings(m, 2.6), .06, 0, .4) for m in (41, 48)]
for i, t in enumerate(np.arange(20.4, 22., .125)): mu.add(t, pluck(57 + i, .2), .10 + .010 * i, 0, .2)
[mu.add(24. + d, piano(m, 1.4), .16, 0, .5) for d, m in ((.5, 60), (1., 64), (1.75, 59), (2.25, 62))]
[mu.add(26.45 + d, pluck(m, .5), .18, 0, .3) for d, m in ((0, 60), (.25, 64), (.5, 67), (.75, 64))]; [mu.add(27.5, piano(m, 1.8), .18, 0, .5) for m in (48, 60, 64, 67, 72, 76)]
for i, c in enumerate(('C', 'G', 'Am', 'F', 'C', 'G', 'F', 'G', 'C')):   # the warm end
    t = 28.45 + i * .5; r = CH[c]; [mu.add(t + .012 * k, gtr(m + (12 if m < 55 else 0), 1.1, 2800), .15, .15, .25) for k, m in enumerate(r)]; mu.add(t + .25, gtr(r[-1] + 12, .5, 3000), .09, .3, .3)
    if i % 2 == 0: mu.add(t, bass({'C': 36, 'G': 31, 'Am': 33, 'F': 29}[c], .8), .3, 0, .05); [mu.add(t, strings(m, 1.05), .05, 0, .4) for m in r[1:]]
[mu.add(28.45 + d, piano(m, 1.4), .2, .1, .4) for d, m in ((0, 76), (.75, 79), (1., 77), (1.5, 74), (2., 76), (2.75, 72), (3., 74), (3.5, 71), (4., 72))]
sneaky(33.5, 36, .22)
finish()
