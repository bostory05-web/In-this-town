#!/usr/bin/env python3
"""Sound of "He gave everything away": a friendly little tune that loses one voice with every gift, until only the wind is left. It comes back with one glove."""
import os, sys; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'kit'))
from snd2 import *
i_ = 0
for e in EV:
    t, n, v, p = e['t'], e['n'], e['v'], e['p']
    if n == 'snowstep': i_ += 1; q = .3 + (i_ * .37) % 1.6; fx.add(t, S('grasswalk', q, q + .16, .72, .02, .08), .32 * v, 0, .05); continue
    if n == 'windy': 
        q = 0.
        while q < 35.5: fx.add(q, far(S('wind', (q * .7) % 3, (q * .7) % 3 + 4.4, .85, 1., 1.), 1100), .07 * (1.8 if 10 < q < 21 else 1.), .1); q += 3.4
        continue
    if std(t, n, v, p): continue
    if n == 'yay': [mu.add(t + .09 * i, bell(m, .9), .1 * v, -.1, .3) for i, m in enumerate((79, 84, 88))]
    elif n == 'pull': fx.add(t, S('flap', 0, .4, 1.1), .5 * v, 0, .08); fx.add(t + .04, S('whoosh2', 0, .4, 1.5), .16 * v)
    elif n == 'give': fx.add(t, S('flap', 0, .35, .85), .35 * v)
    elif n == 'umb': fx.add(t, S('poof', 0, .4, .9), .5); fx.add(t, S('sails', .1, .5, 1.2, .01, .1), .4)
    elif n == 'gust': fx.add(t, far(S('gale', .4, 3.6, .9, 1.2, 1.4), 1500), .3, 0, .1)
    elif n == 'brush': fx.add(t, S('grasswalk', .6, .95, 1.1, .03, .12), .4 * v); fx.add(t, S('swish', pitch=.8), .2 * v)
    elif n == 'glove': fx.add(t, S('flap', 0, .25, 1.3), .3); [mu.add(t + .16 * i, bell(m, 1.6), .13, 0, .5) for i, m in enumerate((72, 76, 79))]
    elif n == 'no': mu.add(t, drum(78, 38, .5), .7, 0, .2); mu.add(t, strings(43, .5, .01, .2), .12, 0, .2); fx.add(t, S('thud', pitch=1.), .4)
RT = (45, 41, 48, 43)
# five voices, one leaves with every gift
def band(a, b, k):
    n = int(round((b - a) / .25))
    for i in range(n):
        q = a + i * .25; r = RT[int(q // 2) % 4]; e8 = int(round(q * 4)) % 8
        if e8 in (0, 4): mu.add(q, bass(r, .45), .27, 0, .05)
        if k > 3 and e8 in (0, 3, 6): mu.add(q, pluck(r + 31, .22), .13, .25, .15)
        if k > 2 and e8 % 2 == 0: mu.add(q, pluck(r + 24 + (0, 7, 4, 7)[e8 // 2], .24), .14, -.2, .15)
        if k > 1 and e8 == 4: mu.add(q, S('crowdclap', .4, .45, .9, .002, .05), .1, .1, .1)
        if k > 0 and e8 == 0: mu.add(q, drum(68, 40, .35), .32, 0, .1)
band(0, 2.05, 5); band(2.25, 5., 4); band(5.0, 7.2, 3); band(7.5, 10., 2); band(10.5, 11.5, 1)
mel(.0, ((0, 76), (.25, 79), (.5, 81), (1., 84), (1.5, 81), (2.25, 79), (2.75, 76), (3.25, 77), (4., 76), (5.0, 72), (5.5, 74), (6., 72), (7.5, 69), (8.25, 67), (9., 64)), .17, .9)
[mu.add(12. + 1.1 * i, piano(m, 3.), .14 - .01 * i, 0, .55) for i, m in enumerate((64, 62, 60, 57, 55))]
# one glove
mel(21.4, ((0, 72), (.55, 76), (1., 79), (1.6, 81), (2.1, 84), (2.7, 83)), .17, 1.8); pad(21.4, 3.4, (41, 48, 57, 60), .06, 1., .6)
band(24.5, 26.5, 3); drive(27.25, 29., .6, (43,), (0,), 1, bar=1.75); mel(28.45, ((0, 79), (.3, 84)), .18, .8)
drive(29.0, 35., .72, (41, 48, 43, 45), (0, 0, 0, 1), 2, bar=1.5); mel(29.0, ((0, 81), (.75, 84), (1.5, 88), (2.25, 86), (3., 84), (3.75, 83), (4.5, 84), (5.25, 88)), .24, 1.7); warm(35.1, ('F',), .9, .9)
finish(gm=.36)
