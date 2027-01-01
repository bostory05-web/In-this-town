#!/usr/bin/env python3
"""Sound of "Everyone took the easy door": a silly round for the crowd that comes back lower every time, one hammer that never stops, then the open air."""
import os, sys; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'kit'))
from snd2 import *
for e in EV:
    t, n, v, p = e['t'], e['n'], e['v'], e['p']
    if n == 'clang': fx.add(t, S('clash%d' % (1 + p % 5), 0, .5, .62), .34 * v, .35, .25); fx.add(t, S('thud', pitch=.9), .55 * v, .3); fx.add(t, S('piece%d' % (1 + p % 4), 0, .4), .12 * v, .3); continue
    if n == 'cheer': fx.add(t, far(S('crowdroar', .5, .5 + p, 1.05, .1, .8), 2400), .24 * v, -.2, .15); continue
    if std(t, n, v, p): continue
    if n == 'fallin': fx.add(t, S('thump', pitch=.95 + .05 * p), .6 * v, -.1); fx.add(t, S('crowdaww', .1 + .1 * p, .5 + .1 * p, 1.1, .02, .1) * .5, .3 * v, -.1); mu.add(t, bell(72 - 2 * p, .5), .05, -.1, .2)
    elif n == 'ceil': fx.add(t, S('grind', .3, .75, .75, .03, .05), .5, 0, .1); fx.add(t + .3, S('boomroll', 0, 1.2, .8), .55, 0, .3); fx.add(t + .3, S('chain', .2, .7, .8), .2, 0, .2); mu.add(t + .3, drum(74, 30, 1.2), .75, 0, .3)
    elif n == 'gasp': fx.add(t, S('gasp', pitch=1.05), .3, -.2, .15)
    elif n == 'breaks': fx.add(t, S('crash', 0, 1.4, .85), .6, .3, .3); fx.add(t, S('debris1', 0, 1.4), .4, .3, .2); fx.add(t + .45, S('boomfar', 0, 1.6, .8), .5, .5, .3); mu.add(t, drum(80, 32, 1.4), .9, 0, .4)
    elif n == 'lift': fx.add(t, S('strain', 0, .8, .85), .3, .2); fx.add(t, S('grind', .4, 1.1, .6, .05, .1), .4, 0, .1)
CH = (45, 41, 43, 40)
# the crowd's round: the same silly tune, one step lower each time
for q, (a, k, g) in enumerate(((0., 0, 1.), (6.5, -2, .95), (11.5, -5, .9))):
    n = 11 if q == 0 else 9 if q == 1 else 8
    for b in range(n):
        x = a + b * .5; r = CH[b // 2 % 4] + k
        mu.add(x, bass(r, .3), .3 * g, 0, .05); mu.add(x + .25, pluck(r + 24, .2), .16 * g, .2, .1); mu.add(x + .25, pluck(r + 31, .2), .13 * g, -.2, .1); (b % 2 == 0) and mu.add(x, drum(70, 44, .3), .4, 0, .1)
    mel(a, [(i * .5, m + k) for i, m in enumerate((69, 72, 76, 72, 77, 76, 72, 69, 71)[:n])], .17 * g, .5)
# no more round: it presses down
for b in range(13): x = 15.6 + b * .5; mu.add(x, drum(62, 36, .45), .5 + .02 * b, 0, .12); mu.add(x, bass(28, .4), .32, 0, .04); mu.add(x + .25, pluck(52 + b % 2, .2), .12, .2, .15)
pad(15.6, 6.4, (40, 47, 52, 53), .06, 1.5, .2); rise(20.2, 22.1, .3, 40)
pad(22.9, 2.0, (45, 52, 57, 60), .07, .6, .5); mel(23.2, ((0, 64), (.4, 69), (.8, 72)), .18, 1.4)
drive(24.7, 29.7, .72, (41, 43, 45, 48), (0, 0, 1, 0), 2, bar=1.25); mel(24.7, ((0, 77), (.62, 76), (1.25, 79), (1.87, 74), (2.5, 76), (3.12, 81), (3.75, 79), (4.4, 84)), .22, 1.4)
warm(29.8, ('F',), 1.6, .7); mel(30.1, ((0, 69), (.5, 72)), .14, 1.8)
drive(31.5, 35.2, .85, (41, 43, 48), (0, 0, 0), 2, bar=1.25); mel(31.5, ((0, 81), (.62, 79), (1.25, 83), (1.87, 86), (2.5, 88), (3.1, 91)), .24, 1.6); warm(35.2, ('C',), .8, 1.)
finish(gm=.36)
