#!/usr/bin/env python3
"""Sound of "He gives all his work to Tomorrow"."""
import os, sys; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'kit'))
from snd import *
LAND = (('clay', 'clay2', 'piece1'), ('mattress', 'thud2', None), ('page', 'paper', None), ('desk1', 'clay2', None), ('thud2', 'page', None))
for e in EV:
    t, n, v, p = e['t'], e['n'], e['v'], e['p']
    if n == 'home': am.add(t, wide(S('crickets', 2, 2 + min(p, 5), 1, .05, .1)), .035); [fx.add(t + q, S('clocktick', 0, .25, .9), .09, -.5, .2) for q in np.arange(.5, p, 1.)]
    elif n == 'throw': fx.add(t - .06, S('whoosh2', pitch=1.15 - .05 * (p % 5)), .42 * v, -.1); fx.add(t - .08, S('grunt', 0, .25, 1.35), .10 * v, -.2)
    elif n == 'land': [fx.add(t + .06 * i, S(x, 0, .5, R.uniform(.9, 1.1)), (.5, .32, .25)[i] * v, .35, .35) for i, x in enumerate(LAND[int(p) % 5]) if x]; fx.add(t + .02, S('rubble', .2, .7, 1.4, .01, .3), .10 * v, .35, .35)
    elif n == 'knock':
        ks = (0, .18) if p == 2 else (0,)
        for k in ks: fx.add(t + k, S('doorknock', 0, .22, .95), .75 * v, .3, .25); fx.add(t + k, F(S('woodhit', pitch=.8), 900), .4 * v, .3, .25)
    elif n == 'shut': fx.add(t, S('doorshut', 0, .8), .6, .3, .2)
    elif n == 'couch': fx.add(t, S('mattress', 0, .6, .9), .5 * v, -.2)
    elif n == 'chew': fx.add(t, S('chew2', 0, .5), .25, -.3)
    elif n == 'bang': fx.add(t, S('bigdoor', 0, .7, 1.), .52, .2, .25); fx.add(t, F(S('boomfar', pitch=1.2), 900), .38, 0, .2); fx.add(t + .02, S('creaks', .2, .6, 1.1, .01, .2), .14, .3); fx.add(t + .05, S('piece2', 0, .3, 1.2), .15, .4)
    elif n == 'strain': fx.add(t, S('strain', 0, .8), .22, 0)
    elif n == 'tick': fx.add(t, S('clocktick', 0, .3, .9), .55, 0, .25); mu.add(t, piano(81, .4), .08, 0, .4)
    elif n == 'dong': fx.add(t, S('bell', 0, 2.4, .8, .002, 1.4), .75, 0, .35); fx.add(t, F(S('boomfar', pitch=.8), 700), .9, 0, .3); [mu.add(t, piano(m, 2.6), .22, 0, .4) for m in (33, 45, 52, 57)]
    elif n == 'open': fx.add(t, S('slam', 0, .9), .75 * v, .3, .25); fx.add(t, S('olddoor', .1, .6, 1.3, .01, .2), .16 * v, .3)
    elif n == 'suck': am.add(t, wide(S('gale', 1, 1 + p, 1.1, .15, .15)), .62); fx.add(t + .3, wide(F(S('wind', 1, 1 + p - .3, 1.4, .3, .1), 1500, 'high')), .16); [fx.add(t + .2 + .15 * i, S(('piece1', 'clay2', 'page', 'piece3')[i % 4], 0, .3, 1.2), .22, R.uniform(-.5, .6)) for i in range(8)]
    elif n == 'slip': fx.add(t, S('scrape2', 0, .3, 1.3), .4); fx.add(t + .05, wide(S('whoosh', pitch=.75)), .7); fx.add(t + .05, S('moan', 0, .5, 1.5), .16)
    elif n == 'cold': am.add(t, wide(F(S('wind', 3, 3 + p, .8, .1, .2), 500)), .10); [fx.add(t + q, S(f'drip{i % 3 + 1}', pitch=.95), .14, (-.4, .5, .1)[i % 3], .55) for i, q in enumerate(np.arange(.9, p, .8))]
    elif n == 'thud': fx.add(t, S('thud', pitch=.8), .85, -.3, .3); fx.add(t + .03, S('rubble', 0, .8, 1.2, .01, .4), .28, -.3, .3); fx.add(t + .02, S('grunt', pitch=1.1), .2, -.3)
    elif n == 'water': fx.add(t, S('splash2', 0, min(.7, p), 1.2, .05, .2), .22, .2, .15); [fx.add(t + q, S('squelch', 0, .16, R.uniform(1.4, 1.8)), .15, .2) for q in np.arange(.1, p, .21)]
    elif n == 'reveal': [mu.add(t + .1 * i, piano(m, 2.6), .2, 0, .5) for i, m in enumerate((45, 60, 64, 69))]; fx.add(t, F(S('boomfar', pitch=.7), 500), .5, 0, .3)
    elif n == 'ding': [mu.add(t + .07 * i, piano(m + (0, 2, 4, 7)[p], 1.6), .19 * v, .1, .5) for i, m in enumerate((76, 81, 84))]
    elif n == 'ring': [fx.add(t + q, S('bell', 0, .12, 2.6, .002, .05), .10, -.1) for q in (0, .07, .14)]
    elif n == 'stamp': fx.add(t, S('desk2', pitch=.9), .85); fx.add(t, S('thud', pitch=1.2), .5)
    elif n == 'run':
        for i, q in enumerate(np.arange(0, p, .15)): fx.add(t + q, S(f'step{i % 4 + 1}', pitch=R.uniform(.9, 1.1)), .32, .15 * (-1) ** i)
    elif n == 'warm': am.add(t, wide(S('fire', 0, p, 1, .3, .5)), .05); am.add(t, wide(S('gull', 0, 1.2, 2., .1, .4)), .025)
    elif n == 'cloth': fx.add(t, S('flutter', 0, .5, .8), .30, .1)
    elif n == 'handle': fx.add(t, S('coin', 0, .2, .7), .22, .2); fx.add(t + .05, S('lid', 0, .3, 1.2), .18, .2)
    elif n == 'wipe': [fx.add(t + q, S('scrape', .1, .22, 1.8, .02, .05), .22, -.1) for q in np.arange(0, p, .11)]
    elif n == 'flip': fx.add(t, S('flap', 0, .3, 1.2), .4, .3); fx.add(t + .1, S('plank1', 0, .2, 1.3), .5, .3)
    elif n == 'popup': fx.add(t, S('piece3', 0, .4), .3, .3); fx.add(t, S('page', 0, .3), .3, .3); fx.add(t + .1, S('gasp', 0, .5, 1.1), .25, .3, .3)
# ---- music: lazy and careless, then the clock, then one thing after the other
def lazy(a, b, g=.2, up=0):
    PR = ((48, 64, 67, 72), (45, 60, 64, 69), (41, 60, 65, 69), (43, 59, 62, 67))
    for i, t in enumerate(np.arange(a, b - .05, .25)):
        c = PR[(i // 4) % 4]; sw = .04 * (i % 2)
        if i % 4 == 0: mu.add(t, bass(c[0] + up - 12, .35), .30, 0, .05)
        if i % 4 == 2: [mu.add(t + .01 * k, gtr(m + up, .5, 2600), .10, .2, .2) for k, m in enumerate(c[1:])]
        if i % 2 == 0: fx.add(t, F(S('paper', .1, .15, 2.), 6000, 'high', 1), .035)
    mel = ((0, 76), (.5, 79), (1., 76), (1.25, 74), (1.5, 72), (2., 69), (2.5, 72), (3., 74), (3.5, 71)); [mu.add(a + d + r, piano(m + up, .8), g, -.1, .35) for r in np.arange(0, b - a, 4.) for d, m in mel if a + d + r < b - .1]
lazy(0, 5.95, .18); lazy(5.95, 7.4, .12)
[mu.add(t, strings(m, 1.4), .06, 0, .4) for t, q in ((7.9, (45, 52)), (8.75, (44, 51))) for m in q]
for i, t in enumerate(np.arange(9.6, 11.6, .125)): m = 57 + (0, 7, 3, 7)[i % 4] + (i // 4 % 4); mu.add(t, pluck(m, .25), .16, .2 * (-1) ** i, .2); (i % 4 == 0) and (kick(t, .5), mu.add(t, bass(33 + i // 4 % 4, .25), .3, 0, .05))
[mu.add(t, strings(m, .55), .035 + .012 * i, 0, .3) for i, t in enumerate(np.arange(11.6, 14.1, .5)) for m in (45 + i, 51 + i, 57 + i)]
[mu.add(15.75, strings(m, 1.4), .08, 0, .3) for m in (45, 51, 57, 63)]
[mu.add(t, piano(m, 2.6), .17, 0, .5) for t, m in ((17.9, 52), (18.4, 57), (18.9, 55), (20.35, 53), (20.85, 52))]; [mu.add(17.8, strings(m, 3.4), .055, 0, .4) for m in (45, 48)]
for i, t in enumerate(np.arange(21.4, 25.35, .125)):   # one thing, then the next: it climbs
    j = i // 8; c = (('Am', 0), ('F', 0), ('C', 0), ('G', 0))[min(3, j)][0]; r = CH[c]; mu.add(t, pluck(r[1:][(0, 1, 2, 1)[i % 4]] + 12, .4), .13 + .02 * j, .25 * (-1) ** i, .25)
    if i % 4 == 0: kick(t, .30 + .08 * j); mu.add(t, bass({'C': 36, 'G': 31, 'Am': 33, 'F': 29}[c], .3), .3, 0, .05)
    if i % 8 == 4 and j: clap(t, .10 + .03 * j)
    if i % 8 == 0: [mu.add(t, strings(m, 1.05), .05 + .012 * j, 0, .4) for m in r[1:]]
for i, c in enumerate(('C', 'F', 'C', 'G')): t = 25.45 + i * .95; [mu.add(t, strings(m, 1.1, .2, .4), .07, 0, .45) for m in CH[c]]; [mu.add(t + .16 * k, gtr(m + 12, 1.2, 2800), .19, .2, .35) for k, m in enumerate(CH[c][1:])]
[mu.add(25.45 + d, piano(m, 2.), .25, 0, .5) for d, m in ((0, 79), (.95, 77), (1.4, 76), (1.9, 72), (2.85, 74), (3.35, 71))]
lazy(29.2, 30.15, .12); mu.add(30.2, strings(45, .8), .08, 0, .3); mu.add(30.2, strings(51, .8), .08, 0, .3); [mu.add(31.35, piano(m, 2.), .19, 0, .5) for m in (48, 60, 64, 67, 72)]; kick(31.35, .5)
lazy(32.45, 36., .13)
finish()
