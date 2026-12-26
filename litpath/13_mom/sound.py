#!/usr/bin/env python3
"""Sound of "She believed in him first": a stubborn low push, a small warm bell for every stone she puts down, and all bells at once when he sees them."""
import os, sys; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'kit'))
from snd2 import *
for e in EV:
    t, n, v, p = e['t'], e['n'], e['v'], e['p']
    if std(t, n, v, p): continue
    if n == 'rollback': fx.add(t, S('rolling', .4, .4 + p, .72, .08, .05), .5 * v, .2); fx.add(t, S('grind', 0, p, .7, .08, .05), .2 * v)
    elif n == 'rollon': fx.add(t, S('rolling', .4, .4 + p, .8, .1, .9), .4, .3)
    elif n == 'push': fx.add(t, S('grind', 0, min(p, 3.), .75, .3, .3), .2 * v); fx.add(t + .3, far(S('strain', 0, 1., .95), 1700), .15)
    elif n == 'stop': fx.add(t, S('thud', pitch=.7), .7 * v); fx.add(t, S('crack2', 0, .3, 1.1), .35 * v); mu.add(t + .16, bell(84, 1.6), .13, 0, .5); mu.add(t + .16, piano(72, 2.), .22, 0, .5); mu.add(t + .16, piano(60, 2.), .15, 0, .4)
    elif n == 'hold': fx.add(t, S('grind', .5, 2.7, .6, .2, .6), .24); fx.add(t + .6, far(S('strain', 0, 1.5, 1.2), 2200), .22); fx.add(t + 2.6, far(S('strain', 0, 1.5, 1.12), 2200), .18); [fx.add(t + q, S('scrape2', 0, .25, .8), .16) for q in (1.1, 2.0, 3.1)]
    elif n == 'ding': mu.add(t, bell((60, 62, 64, 67, 69, 72, 74, 76, 79)[p], 1.4), .13, -.4 + .1 * p, .6); mu.add(t, piano((60, 62, 64, 67, 69, 72, 74, 76, 79)[p], 1.8), .16, -.4 + .1 * p, .5)
# the push: low strings and drums, one step harder each time
def push(a, b, k, g):
    for i, q in enumerate(np.arange(a, b, .25)):
        r = (33, 33, 36, 31)[int((q - a) // 1) % 4] + k; mu.add(q, pluck(r + (12, 12, 24, 12)[i % 4], .22), .17 * g, .15 * (-1) ** i, .1); (i % 4 == 0) and (mu.add(q, bass(r, .8), .3 * g, 0, .04), mu.add(q, drum(72, 40, .35), .5 * g)); (i % 4 == 2) and mu.add(q, drum(180, 90, .16), .2 * g)
    [mu.add(a, strings(m + k, b - a, 1.1, .2), .06 * g, 0, .4) for m in (57, 60, 64)]
push(2.5, 5.4, 0, .8); push(7.5, 10.4, 2, .95); push(12.75, 15.0, 5, 1.1); rise(13.6, 15.05, .5, 43)
# only her
pad(16.4, 3.1, (38, 45, 53, 57), .1, 1.6, 1.); mu.add(16.35, piano(38, 3.), .3, 0, .5); [mu.add(16.8 + .62 * i, piano(m, 2.), .17, 0, .5) for i, m in enumerate((69, 65, 64, 62))]
# he sees the stones
warm(20.45, ('F', 'C'), .85, 1.1); mel(20.5, ((0, 72), (.42, 76), (.85, 79), (1.25, 81)), .25, 2.)
# together
CH = ((41, 'F'), (43, 'G'), (45, 'Am'), (43, 'G'))
drive(22.1, 25.6, 1.1, (41, 43, 45, 43), minor=(0, 0, 1, 0), lv=2); mel(22.1, ((0, 72), (.5, 77), (1., 81), (1.5, 79), (2., 76), (2.5, 77), (3., 79), (3.25, 81)), .24, 1.2); rise(24.6, 25.65, .4, 55)
warm(25.65, ('C', 'G'), 1.25, 1.2); mel(25.65, ((0, 84), (.6, 83), (1.25, 79), (1.85, 83)), .2, 1.8)
# the medal goes to the right one
pad(28.5, 2.0, (45, 52, 57, 60), .07, .4, .4); mel(28.75, ((0, 72), (.55, 74), (1.15, 76)), .23, 2.2)
warm(30.45, ('F', 'C', 'G', 'C'), 1.3, 1.25); mel(30.45, ((0, 81), (.45, 79), (1.3, 76), (1.95, 79), (2.6, 83), (3.25, 86), (3.9, 84)), .28, 2.4)
finish(gm=.36)
