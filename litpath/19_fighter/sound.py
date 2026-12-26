#!/usr/bin/env python3
"""Sound of "The fighter who never won": hits, a floor, a tired drum. The same drum trains, gets faster, and in the last fight both of them have it."""
import os, sys; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'kit'))
from snd2 import *
for e in EV:
    t, n, v, p = e['t'], e['n'], e['v'], e['p']
    if n == 'cheer': fx.add(t, far(S('crowdroar', .5, .5 + p, 1., .25, 1.2), 3200), .26 * v, 0, .2); fx.add(t, S('crowdclap', .3, .3 + p, 1., .3, 1.), .2 * v, 0, .2); continue
    if n == 'punch': fx.add(t, S('punch', pitch=.95), .8 * v, 0, .08); fx.add(t, S('thud', pitch=1.1), .4 * v); mu.add(t, drum(78, 40, .4), .5 * v, 0, .15); continue
    if std(t, n, v, p): continue
    if n == 'land': fx.add(t, S('mattress', 0, .7, .85), .6 * v, -.1, .1); fx.add(t, S('thud', pitch=.75), .75 * v, -.1, .1); fx.add(t + .02, S('ball3', 0, .3, .6), .2, -.1, .2)
    elif n == 'stomp': fx.add(t, S('thud2', pitch=.7), .6 * v, .2, .15); mu.add(t, drum(52, 28, .5), .4 * v, 0, .2)
    elif n == 'low': mu.add(t, strings(28, 1.1, .1, .6), .16 * v, 0, .3); mu.add(t, strings(34, 1.1, .1, .6), .08 * v, 0, .3)
    elif n == 'flop': fx.add(t, S('mattress', 0, 1., .7), .85 * v, 0, .1); fx.add(t, S('boomfar', 0, .8, .9), .3 * v); fx.add(t + .15, S('moan', .1, .8, .8, .05, .2), .2 * v)
    elif n == 'flip': fx.add(t, S('woodhit', 0, .2, 1.3), .4 * v, 0, .15); fx.add(t + .06, S('bell', 0, .5, .8), .07 * v, 0, .3)
    elif n == 'chain': fx.add(t, S('chain', .2, .9), .22 * v, 0, .15)
    elif n == 'bag': fx.add(t, S('punch', pitch=.8), .6 * v, .05, .1); fx.add(t + .02, S('chain', .5, .8, 1.2), .08 * v, .1, .1)
    elif n == 'breath': fx.add(t, S('strain', 0, .4, 1.05, .03, .15), .16 * v, -.1)
    elif n == 'shrink': fx.add(t, S('step%d' % (1 + p)), .5); mu.add(t - .3, bell(70 - 5 * p + 12, .5), .1, .1, .2); mu.add(t - .15, bell(66 - 5 * p + 12, .5), .1, .1, .2); mu.add(t, drum(70, 40, .4), .5, 0, .1)
    elif n == 'pop': fx.add(t, S('cork', 0, .3, 1.1), .5, .1, .1); fx.add(t + .05, S('whoosh2', 0, .5, 1.4), .3, .3)
    elif n == 'gong': fx.add(t, S('bell', 0, 2.2, .5), .3, 0, .4); mu.add(t, drum(60, 30, 1.4), .7, 0, .4)
    elif n == 'clap2': fx.add(t, S('punch', pitch=1.15), .5, 0, .1); fx.add(t, S('punch', pitch=.85), .5, 0, .1); mu.add(t, drum(76, 36, .5), .6, 0, .2)
    elif n == 'gloves': fx.add(t, S('thump', pitch=1.2), .45 * v, -.2, .1); fx.add(t + .04, S('thump', pitch=1.1), .45 * v, .2, .1)
    elif n == 'hand': fx.add(t, S('crowdclap', .4, .46, .7, .002, .05), .5 * v)
    elif n == 'bellw': [fx.add(t + .28 * i, S('bell', 0, 1., 1.), .14, 0, .3) for i in range(3)]
A = (40, 40, 36, 38)
# losing: a slow walk
for b in range(19):
    q = .7 + b * .5
    if 4.2 < q < 4.6 or q > 9.6: continue
    r = A[b // 4 % 4]; (b % 2 == 0) and mu.add(q, drum(64, 38, .4), .4, 0, .12); mu.add(q, bass(r, .35), .26, 0, .05); mu.add(q + .25, pluck(r + 24 + (b % 4 == 3), .2), .13, .2, .12)
mel(4.7, ((0, 67), (.35, 64), (.7, 60), (1.05, 55)), .15, .6)
[mu.add(10. + .7 * i, piano(m, 2.6), .15, 0, .5) for i, m in enumerate((64, 63, 60))]; pad(9.9, 2.4, (40, 47, 52), .05, .8, .6)
# training: the same walk, every bar faster and fuller
for b in range(25):
    q = 12.25 + b * .25; k = b / 24; r = A[b // 8 % 4]
    if q >= 18.4: break
    (b % 2 == 0) and mu.add(q, bass(r, .3), .24 + .06 * k, 0, .04); mu.add(q, pluck(r + 24 + (0, 7, 12, 7)[b % 4], .16), .1 + .06 * k, .25 * (-1) ** b, .1); (b % 4 == 0) and mu.add(q, drum(70, 40, .4), .35 + .2 * k, 0, .1); b > 11 and b % 4 == 2 and fx.add(q, S('crowdclap', .4, .46, .85, .002, .05), .12, .1, .15)
mel(14.7, ((0, 64), (.5, 67), (1., 71), (1.5, 72), (2., 71), (2.5, 74), (3., 76)), .19, 1.)
drive(18.95, 23., .78, (40, 43, 45, 47), (1, 0, 0, 0), 2, bar=1.); mel(18.95, ((0, 76), (.5, 79), (1., 83), (1.5, 81), (2., 79), (2.5, 83), (3., 86)), .21, 1.2)
# the last one
pad(23.1, 3.4, (28, 40, 47, 48), .09, .5, .4); [mu.add(23.5 + .25 * i, drum(60, 38, .3), .22 + .05 * (i % 2), 0, .1) for i in range(12)]
pad(26.7, 4.6, (43, 50, 55, 59), .06, 1.2, .8); mel(27.0, ((0, 71), (.6, 67), (1.3, 74)), .15, 2.); mel(28.7, ((0, 79), (.6, 78), (1.2, 74), (1.8, 71), (2.4, 74)), .16, 1.8)
rise(31.5, 32.7, .3, 43); drive(32.8, 35.2, .9, (43, 48), (0, 0), 2, bar=1.2); mel(32.8, ((0, 83), (.6, 86), (1.2, 88), (1.8, 91)), .26, 1.6); warm(35.2, ('G',), .8, 1.)
finish(gm=.36)
