#!/usr/bin/env python3
"""Sound of "2027 is a trap": steel that snaps shut on the first beat, a lift that falls through the years, a march without end, and one hammer on the beat, louder every day."""
import os, sys; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'kit'))
from snd2 import *
for e in EV:
    t, n, v, p = e['t'], e['n'], e['v'], e['p']
    if n == 'snap':
        fx.add(t, S('slam', pitch=.95), .6 * v, 0, .25); fx.add(t, S('clash1', 0, .9, .62, .002, .4), .38 * v, 0, .35); fx.add(t + .012, S('chaindrop', 0, .7, .9, .003, .3), .3 * v, .1, .25); fx.add(t, S('boomfar', pitch=1.05), .4 * v, 0, .3); mu.add(t, drum(150, 36, .8), .6 * v); continue
    if n == 'lift': fx.add(t, far(S('rolling', 0, p, .8, .15, min(.6, p / 2)), 1400), .34 * v, .25, .25); fx.add(t, far(S('chain', 0, min(1.6, p), .8, .05, .3), 2600), .22 * v, .3, .3); continue
    if n == 'floor': fx.add(t, far(S('swish', pitch=.8 + .07 * p), 2600), .34 * v, -.3, .2); fx.add(t, S('thud2', pitch=1.2), .22 * v, -.3, .2); continue
    if n == 'fallthru': fx.add(t, wide(S('whoosh', 0, 1.3, .8, .15, .5)), .4 * v, 0, .3); continue
    if n == 'dong': fx.add(t, S('thud', pitch=.8), .6 * v, 0, .3); fx.add(t, S('bell', 0, 2.2, .8, .002, 1.2), .16 * v, 0, .5); mu.add(t, piano(33, 2.6), .3, 0, .45); continue
    if n == 'oldhey': fx.add(t, S('cork', pitch=1.1), .3, -.1, .2); mu.add(t, bell(81, 1.), .12, 0, .4); mu.add(t + .12, bell(85, 1.2), .12, 0, .4); continue
    if n == 'creak': fx.add(t, S('grind', 0, .55, .9, .03, .15), .26 * v, 0, .3); fx.add(t, far(S('olddoor', 0, .6, .8, .03, .2), 2600), .22 * v, .1, .3); continue
    if n == 'lock': fx.add(t, S('clash3', 0, .3, .7), .28 * v, .1, .25); fx.add(t, S('coal', pitch=.8), .3 * v); continue
    if n == 'march':
        for i, q in enumerate(np.arange(0, p, .25)): fx.add(t + q, far(S('boots', .1 + .31 * (i % 5), .1 + .31 * (i % 5) + .22, .95, .008, .09), 2400), .3 * v * (1 if i % 2 == 0 else .75), -.3, .25)
        continue
    if n == 'shove': fx.add(t, S('thump', pitch=.95), .7 * v, 0, .15); fx.add(t + .02, S('swish', pitch=.9), .3 * v); fx.add(t + .06, S('grunt', 0, .45, 1.1), .16 * v); continue
    if n == 'drop': fx.add(t, S('woodhit', pitch=.95), .45 * v, -.2, .15); fx.add(t + .02, S('coal', pitch=.75), .35 * v, -.2, .15); fx.add(t + .13, S('woodhit', pitch=1.2), .2 * v, -.2, .15); continue
    if n == 'grab': fx.add(t, S('splat', 0, .15, 1.2), .3 * v); fx.add(t + .03, S('clay', 0, .15, .8), .3 * v); mu.add(t, gtr(50, 1.2, 2600), .16 * v); continue
    if n == 'hit':
        i = int(p); fx.add(t, S('clash2' if i % 2 else 'clash4', 0, .7, .74 + .012 * i, .002, .4), .42 * v, 0, .3); fx.add(t, S('coal', pitch=.85), .6 * v, 0, .15); fx.add(t, S('thud', pitch=1.05), .5 * v, 0, .15); mu.add(t, drum(150, 40, .5), .5 * v)
        fx.add(t + .05, S(f'piece{i % 4 + 1}', 0, .3, 1.3), .14 * v, .2, .25); fx.add(t + .02, S('cracks', .1 * i, .1 * i + .3, 1.1, .005, .15), .22 * v if i % 2 == 0 or i > 4 else 0, .1, .2); continue
    if n == 'break': fx.add(t, S('plank2', pitch=1.1), .75 * v, 0, .2); fx.add(t, S('crack1', 0, .45, .95), .65 * v, 0, .2); fx.add(t, S('clash5', 0, .5, .7), .3 * v, 0, .3); mu.add(t, piano(33, 3.), .34, 0, .5); mu.add(t, piano(34, 3.), .16, 0, .5); continue
    if n == 'headland': fx.add(t, S('thud', pitch=1.15), .5 * v, -.3, .15); fx.add(t, S('coal', pitch=.6), .4 * v, -.3, .2); continue
    if n == 'stick': fx.add(t, S('woodhit', pitch=1.3), .35 * v); fx.add(t + .12, S('woodhit', pitch=1.45), .18 * v); continue
    if n == 'lid': fx.add(t, S('lid', pitch=.8), .55 * v, -.2, .25); fx.add(t, S('olddoor', 0, .4, 1.2, .02, .15), .18 * v, -.2, .25); mu.add(t + .3, bell(74, 1.4), .12, 0, .45); mu.add(t + .45, bell(81, 1.6), .12, 0, .45); continue
    if n == 'crowd': fx.add(t, far(S('crowdroar', .2, .2 + p, 1.05, .02, .5), 5000), .26 * v, 0, .2); continue
    if n == 'count': fx.add(t, S('clocktick', 0, .3, .8), .5 * v, 0, .3); mu.add(t, drum(110, 46, .5), .55 * v); fx.add(t, far(S('chant', .3 + .5 * p, .75 + .5 * p, 1., .02, .15), 4000), .22 * v, 0, .25); continue
    if n == 'final':
        fx.add(t, S('clash1', 0, 1.6, .55, .002, .9), .6, 0, .4); fx.add(t, S('coal', pitch=.7), .65, 0, .2); fx.add(t, S('thud', pitch=.8), .7, 0, .2); fx.add(t, S('boomfar', pitch=.9), .7, 0, .35); mu.add(t, drum(160, 32, 1.1), .9); continue
    if n == 'shatter': fx.add(t, S('crash', pitch=.95), .62, 0, .25); [fx.add(t + .1 * i, S(('chaindrop', 'clash3', 'debris1', 'clash5', 'debris2', 'rubble', 'clash4', 'debris1')[i], 0, .7, R.uniform(.7, .95), .004, .3), .3 * .92 ** i, R.uniform(-.5, .5), .3) for i in range(8)]; continue
    if n == 'rope': fx.add(t, S('twang', pitch=.8), .3 * v, .2, .2); fx.add(t + .1, S('whoosh2', pitch=.8), .3 * v); continue
    if n == 'crashsign': fx.add(t, S('plank1', pitch=.7), .7, .1, .2); fx.add(t, S('slam', pitch=.8), .6, 0, .25); fx.add(t, S('boomfar', pitch=.8), .6, 0, .3); mu.add(t, drum(150, 34, .9), .7); [fx.add(t + .15 + .07 * i, S('coin', pitch=1 + .08 * i), .1, R.uniform(-.4, .4), .3) for i in range(5)]; continue
    if n == 'pop': fx.add(t, S('cork', pitch=1. + .1 * p), .3 * v, 0, .2); continue
    if n == 'hammers': [fx.add(t + .05 * i + R.uniform(0, .03), S(('woodhit', 'coal', 'swish')[i % 3], pitch=R.uniform(.9, 1.3)), .16 * v * (1 - .02 * i), R.uniform(-.6, .6), .3) for i in range(26)]; continue
    if n == 'text': mu.add(t, piano(50, 2.), .26, 0, .4); mu.add(t, drum(120, 45, .4), .3); continue
    if n == 'text2': mu.add(t, piano(38, 3.), .3, 0, .4); mu.add(t, drum(150, 38, .8), .6); fx.add(t, S('clash2', 0, .9, .62, .002, .5), .28, 0, .4); continue
    std(t, n, v, p)
bed('wind', 0, 26, .05, 700, .8)
# falling through the years: the tune falls too
drive(.5, 4.4, .62, (38, 36, 34, 33), (1, 0, 0, 0), 2, bar=1.)
[mu.add(2.5 + .125 * i, piano(81 - i, 1.1), .10 + .004 * i, .1, .45) for i in range(15)]
[mu.add(4.4 + q, bell(m, 1.4), .11, 0, .5) for q, m in ((.0, 69), (.25, 72), (.5, 76), (1., 74), (1.25, 72))]
# the march in
drive(6.5, 10.0, .72, (38, 38, 34, 33), (1, 1, 0, 0), 2); pad(6.5, 3.5, (50, 53, 57), .06); mel(7., ((0, 74), (.5, 74), (1., 77), (1.5, 74), (2., 72), (2.5, 69)), .15, .9)
pad(10.9, 1.8, (38, 45, 50), .07); rise(11.9, 12.95, .22, 50)
# day after day, one more voice every day
drive(13., 14.5, .72, (38,), (1,), 1); drive(14.5, 16., .82, (34,), (0,), 2); drive(16., 18., .95, (36, 36), (0, 0), 3)
mel(13., ((0, 74), (1., 77), (1.5, 81), (2., 79), (2.5, 77), (3., 81), (3.5, 82), (4., 84), (4.5, 86)), .17, 1.)
pad(16., 2., (48, 55, 60, 64), .07)
# broken
pad(18.2, 1.6, (38, 41, 45), .07, .3, .6); [mu.add(q, piano(m, 2.4), .15, 0, .5) for q, m in ((18.6, 69), (19.1, 65))]
warm(20.1, ('Dm', 'F', 'C'), .85, .8); [mu.add(q, piano(m, 2.), .14, 0, .5) for q, m in ((20.7, 77), (21.1, 76), (21.6, 72), (22.05, 74))]
# midnight
drive(22.7, 24.8, .85, (34, 36), (0, 0), 2, bar=1.); rise(23.3, 24.82, .4, 50)
# after the fall: quiet, then morning
pad(26.3, 3., (50, 57, 62, 66), .07, 1., .8); [mu.add(q, piano(m, 2.6), .17, 0, .5) for q, m in ((26.9, 62), (27.4, 66), (27.9, 69), (28.4, 74), (28.9, 73))]
warm(29.3, ('G', 'A'), 1.1, .85); rise(30.6, 31.95, .3, 57)
drive(32., 35.6, .82, (38, 43, 45, 38), (0, 0, 0, 0), 2, bar=1.); mel(32., ((0, 86), (.5, 85), (1., 81), (1.5, 78), (2., 83), (2.5, 81), (3., 86)), .2, 1.6); pad(32., 3.8, (62, 66, 69), .07)
finish(gm=.42)
