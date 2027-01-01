#!/usr/bin/env python3
"""Sound of "He stopped one hit too early": the pick is the clock. It counts ten years, stops, and one more hit brings everything back."""
import os, sys; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'kit'))
from snd2 import *
for e in EV:
    t, n, v, p = e['t'], e['n'], e['v'], e['p']
    if n == 'cheer': fx.add(t, S('crowdclap', .3, .3 + p, 1.05, .05, .6), .16 * v, .1, .1); continue
    if n == 'hit': fx.add(t, S('piece%d' % (1 + p % 4), 0, .45, .9), .5 * v, .15, .12); fx.add(t, S('clash%d' % (1 + p % 5), 0, .35, .85), .16 * v, .15, .18); fx.add(t, S('thud', pitch=1.05), .45 * v, .1); fx.add(t + .1, S('debris%d' % (1 + p % 2), .1, .6), .12 * v, .2); continue
    if std(t, n, v, p): continue
    if n == 'found': fx.add(t, S('poof', 0, .4, 1.2), .3); [mu.add(t + .06 * i, bell(m, 1.2), .13, 0, .4) for i, m in enumerate((77, 81, 84, 89))]
    elif n == 'coins': [fx.add(t + .12 * i, S('coin', pitch=1 + .05 * i), .22, .1, .1) for i in range(5)]
    elif n == 'breath': fx.add(t, S('moan', .1, .6, 1.2, .05, .2), .18 * v, 0, .1)
    elif n == 'drop': fx.add(t, S('clash2', 0, .6, .7), .22, .1, .3); fx.add(t, S('woodhit', 0, .4, .85), .5, .1, .2); mu.add(t, drum(60, 30, 1.4), .5, 0, .5)
    elif n == 'secret': mu.add(t, bell(74, 2.2), .12, .1, .6); mu.add(t + .35, bell(73, 2.2), .12, .1, .6); mu.add(t, drum(60, 30, 1.2), .4, 0, .4)
    elif n == 'gone': fx.add(t, S('flutter', 0, .9, .8, .1, .5), .3, -.2, .4); [mu.add(t + .1 * i, bell(m, 1.4), .06, -.2, .6) for i, m in enumerate((88, 86, 83, 81))]
    elif n == 'gold': fx.add(t, S('crash', 0, 1.3, .9), .5, .2, .25); fx.add(t, S('boomfar', 0, 1.6, .8), .55, 0, .3); [fx.add(t + .1 + .055 * i, S('coin', pitch=.9 + .06 * (i * 5 % 7)), .2, .2 - .03 * i, .15) for i in range(20)]; mu.add(t, drum(80, 32, 1.4), .9, 0, .4)
# year after year: his pulse below, a light tune above for the one who got it for free
RT = (45, 45, 41, 43)
for b in range(26):
    q = b * .5; r = RT[b // 4 % 4]; mu.add(q, bass(r - (12 if b > 17 else 0), .4), .26, 0, .04); (b % 2 == 0) and mu.add(q, drum(66, 40, .4), .36, 0, .12); mu.add(q + .25, pluck(r + 24 + (b % 3) * 3, .22), .13, .2, .15); mu.add(q, pluck(r + 31, .22), .1, -.2, .15)
mel(1.15, ((0, 81), (.25, 84), (.5, 88), (.85, 86), (1.1, 84)), .15, .6); mel(3.9, ((0, 72), (.5, 76), (1., 79), (1.5, 76), (2., 81), (2.5, 79)), .13, .8)
mel(7.4, ((0, 69), (.6, 67)), .14, 1.4); pad(9., 4.2, (45, 52, 57, 59), .06, 1.5, .4); mel(10.3, ((0, 76), (.4, 74), (.8, 72), (1.2, 69)), .13, 1.)
# he stops
mel(13.6, ((0, 64), (.6, 62), (1.2, 57)), .17, 2.4); bed('stepcave1', 14.9, .1, 0., 900); [mu.add(15.3 + .75 * i, piano(m, 2.4), .13, 0, .5) for i, m in enumerate((57, 60, 59))]
pad(17., 5.8, (40, 47, 52, 55), .065, 1.2, .6); mel(17.3, ((0, 71), (.7, 67), (1.4, 64)), .13, 1.8)
rise(24.2, 26.2, .42, 45); [mu.add(24.3 + .25 * i, drum(66 + 2 * i, 40, .3), .3 + .05 * i, 0, .1) for i in range(7)]
drive(26.35, 30.1, .85, (41, 43, 45), (0, 0, 1), 2, bar=1.25); mel(26.35, ((0, 81), (.62, 79), (1.25, 83), (1.87, 86), (2.5, 88), (3.1, 84)), .24, 1.5)
drive(30.1, 33., .5, (41, 48, 43), (0, 0, 0), 1, bar=1.); mel(31.7, ((0, 76), (.3, 79), (.6, 84)), .2, 1.6)
pad(33.1, 2.9, (45, 52, 57, 64), .08, .8, .1); mel(33.6, ((0, 69), (.6, 72), (1.2, 76)), .16, 1.8); [mu.add(33.9 + .5 * i, drum(66, 38, .4), .4 + .06 * i, 0, .1) for i in range(4)]
finish(gm=.36)
