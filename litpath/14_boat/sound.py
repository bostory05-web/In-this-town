#!/usr/bin/env python3
"""Sound of "They laughed at his boat": a hammer that keeps the beat under the laughter, one drop, and a very quiet crowd."""
import os, sys; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'kit'))
from snd2 import *
for e in EV:
    t, n, v, p = e['t'], e['n'], e['v'], e['p']
    if n == 'nail': fx.add(t, S('woodhit', 0, .3, 1.15 + .05 * (p % 3)), .6 * v, .25, .2); continue
    if std(t, n, v, p): continue
    if n == 'mock': fx.add(t, S('crowdlaugh', 0, min(p, 3.), 1.0, .1, .5), .40 * v, -.4, .25); fx.add(t + .15, S('crowdlaugh', .3, .3 + min(p, 2.5), .86, .1, .5), .24 * v, -.2, .3)
    elif n == 'splat': fx.add(t, S('splat', 0, .5), .8, .2, .2); fx.add(t, S('squelch', 0, .3, 1.1), .4, .2, .2)
    elif n == 'hush': mu.add(t, drum(70, 34, 1.2), .6, 0, .4)
    elif n == 'drop': fx.add(t, S('drip1'), .95, 0, .6)
    elif n == 'flood': am.add(t, far(S('rumble', 0, 4., .8, .8, 2.), 500), .5, 0, .2); fx.add(t + .3, S('splash2', pitch=.6), .4, -.2, .4); fx.add(t + 1.4, S('splash2', pitch=.7), .3, .3, .4)
    elif n == 'float': fx.add(t, S('creaks', .2, 2.2, .8, .1, .5), .5, .3, .4); fx.add(t, far(S('boomfar', pitch=.8), 400), .6)
    elif n == 'creak': fx.add(t, S('creaks', (p * .37) % 1.5, (p * .37) % 1.5 + .9, .85, .15, .3), .15, .3, .4)
    elif n == 'ladder': fx.add(t, S('plank2', pitch=1.1), .5, -.3, .2); [fx.add(t + .08 * i, S('plank2', 0, .12, 1.4), .24, -.3, .2) for i in range(1, 5)]
    elif n == 'climb': fx.add(t, S('splash', 0, .8, 1.1), .3, -.4, .2); fx.add(t + .25, S('plank2', 0, .2, 1.1), .3, -.3)
    elif n == 'sea': bed('rain', t, p, .05, 700); [fx.add(t + q, far(S('splash', 0, 1.2, .6), 1200), .12, (-1) ** i * .3, .4) for i, q in enumerate((1.3, 4.2, 7.4))]
# he works: plucked, light on its feet, not sad
for a, b, k, g in ((0.48, 5.4, 0, .9), (9.3, 11.6, 2, 1.1)):
    for i, q in enumerate(np.arange(a, b, .25)):
        r = (45, 45, 41, 43)[int((q - a) // 1) % 4] + k; mu.add(q, pluck(r + (0, 12, 7, 12)[i % 4], .35), .22 * g, .2 * (-1) ** i, .15); (i % 4 == 0) and (mu.add(q, bass(r - 12, .8), .28 * g, 0, .04), kick(q, .4 * g))
mel(.48, ((0, 69), (.5, 72), (1., 76), (2., 74), (2.5, 72), (3., 71), (4., 72)), .15, 1.); mel(9.3, ((0, 71), (.5, 74), (1., 78), (1.5, 83), (2., 86)), .2, 1.1)
mel(6.9, ((0, 69), (.45, 72), (.9, 76), (1.45, 81)), .2, 2.4); pad(6.8, 2.3, (53, 57, 60), .06, .5, .8); warm(11.7, ('D',), 1.2, .7)
# the rain
pad(14.0, 3.6, (38, 45, 50), .10, 2., .6); rise(15.6, 17.7, .7, 38); mu.add(14.0, piano(38, 3.), .25, 0, .5)
drive(17.7, 21.0, .95, (38, 34, 36, 33), (1, 0, 0, 0), 2, bar=1.)
mu.add(21.2, piano(50, 3.), .3, 0, .5); [mu.add(21.35 + .4 * i, piano(m, 1.4), .15, 0, .5) for i, m in enumerate((62, 65, 69, 68))]
drive(22.95, 26.0, .9, (41, 43, 45, 43), (0, 0, 1, 0), 2, bar=1.); mel(22.95, ((0, 72), (.5, 77), (1., 79), (1.5, 81), (2., 76), (2.5, 79)), .2, 1.2)
mel(27.35, ((0, 69), (.55, 72), (1.1, 76), (1.65, 74)), .2, 2.2)
# one boat for everybody
warm(26.1, ('C', 'G'), 1.2, .8); pad(28.4, 1.2, (45, 52, 57, 60), .06, .4, .4)
warm(29.65, ('F', 'C', 'G', 'C'), 1.35, 1.2); mel(29.65, ((0, 81), (.7, 79), (1.35, 76), (2.05, 79), (2.75, 83), (3.4, 86), (4.05, 84)), .27, 2.3)
finish(gm=.36)
