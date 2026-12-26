#!/usr/bin/env python3
"""Sound of "He hired Fear": his tune starts at every door and Fear cuts it off; only at the end it may finish."""
import os, sys; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'kit'))
from snd import *
def boom(t, g=1.): fx.add(t, F(S('boomfar', pitch=.9), 700), .7 * g, 0, .3); mu.add(t, piano(38, 2.), .36 * g, 0, .4); mu.add(t, piano(26, 2.), .30 * g, 0, .3); mu.add(t, piano(41, 2.), .16 * g, 0, .4)
for e in EV:
    t, n, v, p = e['t'], e['n'], e['v'], e['p']
    if n in ('street', 'street2'): am.add(t, wide(F(S('wind', 1, 1 + min(p, 5), 1, .03, .1), 1500)), .05); am.add(t, wide(S('crickets', 1, 1 + min(p, 5), 1, .03, .1)), .02)
    elif n == 'slam': fx.add(t - .12, S('whoosh', pitch=.9), .35, .3); fx.add(t, S('slam', 0, .7, .85), .9, 0, .2); fx.add(t, F(S('punch', pitch=.6), 600), .7); fx.add(t, S('woodhit', pitch=.7), .5)
    elif n == 'sigh': fx.add(t, F(S('gasp', pitch=.62), 1800), .28 * v, -.3, .2)
    elif n == 'low': boom(t, .8 * v)
    elif n == 'park': am.add(t, wide(S('crickets', 4, 4 + p, 1, .02, .05)), .05); am.add(t, wide(F(S('wind', 3, 3 + p, 1, .02, .05), 1200)), .04)
    elif n == 'pling': mu.add(t, piano(88, 1.6), .20 * v, .2, .5); mu.add(t + .07, piano(93, 1.6), .16 * v, .3, .5)
    elif n == 'whoosh': fx.add(t - .1, wide(S('whoosh', pitch=.8)), .45 * v)
    elif n == 'thud': fx.add(t, S('thud', pitch=.7), .95 * v); fx.add(t, F(S('slam', 0, .6, .7), 1500), .5 * v, 0, .2); fx.add(t, F(S('boomfar'), 700), .6 * v, 0, .2)
    elif n == 'walk': steps(t, p, v * 1.7, .24)
    elif n == 'run': steps(t, p, 1.2, .14)
    elif n == 'busidle': fx.add(t, wide(F(S('rumble', 1, 1 + p, 1.1, .05, .2), 500)), .30, 0, .02)
    elif n == 'grab': fx.add(t, S('flutter', 0, .4, .9), .45, -.2); fx.add(t, S('strain', 0, .5) , .20, -.2); fx.add(t + .05, S('grunt', pitch=1.2), .22, .1)
    elif n == 'busdoor': fx.add(t, F(S('poof', pitch=1.3), 5000, 'low'), .45, .4); fx.add(t + .16, S('doorshut', 0, .4, 1.1), .5, .4)
    elif n == 'busgo': fx.add(t, wide(F(S('rumble', 1, 2.0, 1.35, .15, .4), 700)), .55, 0, .05); fx.add(t + .1, wide(F(S('wind', 5, 6., 1.3, .3, .4), 2500)), .28)
    elif n == 'flip': fx.add(t, S('swish'), .35, .2); fx.add(t + .18, S('desk1', pitch=1.2), .5, .1); fx.add(t + .32, S('desk1', pitch=1.35), .25, .1)
    elif n == 'wall': i = int(p); fx.add(t, S('scrape', 0, .4, .7, .01, .05), .4, (-1) ** i * .4); fx.add(t + .16, S('bigdoor', 0, .7, 1. - .05 * i, .002, .3) if i % 2 else S('slam', 0, .6, .7), .6, 0, .2); [fx.add(t + .3 + .12 * k, S('woodhit', pitch=1.1 + .1 * k), .35, -.4) for k in range(3)]; boom(t + .16, .45 + .1 * i)
    elif n == 'punch': fx.add(t - .06, S('swish'), .25); fx.add(t, S('punch', pitch=.9), .55 * v); fx.add(t, S('mattress', pitch=.9), .55 * v)
    elif n == 'swing': fx.add(t - .05, S('whoosh2', pitch=.8), .5 * v)
    elif n == 'crash': fx.add(t, wide(S('crack1')), .8); fx.add(t, S('woodhit', pitch=.8), .7); [fx.add(t + d, S(f'plank{i % 2 + 1}', 0, .3, 1.3), g, R.uniform(-.5, .5)) for i, (d, g) in enumerate(((.28, .30), (.4, .22), (.55, .16), (.7, .08)))]
    elif n == 'fall': fx.add(t, S('thud', pitch=.85), .8, -.3); fx.add(t + .02, S('grunt'), .30, -.3)
    elif n == 'draw': fx.add(t, F(S('pencil', 0, .45, .9, .02, .06), 5000), .35, .1); mu.add(t, piano(76, 1.6), .18, 0, .5)
    elif n == 'cloth': fx.add(t, S('flutter', 0, .4, .8), .30 * v)
    elif n == 'soft': mu.add(t, piano(69, 1.8), .18 * v, 0, .5); mu.add(t + .25, piano(72, 1.8), .15 * v, 0, .5)
    elif n == 'coat': fx.add(t, wide(S('flutter', 0, 1.2, .7, .005, .5)), .75 * v); fx.add(t, wide(S('whoosh', pitch=.7)), .45 * v); fx.add(t + .4, F(S('mattress', pitch=.7), 1500), .5 * v)
    elif n == 'hatdrop': fx.add(t, S('desk1', pitch=.9), .30, .4); fx.add(t + .12, S('desk1', pitch=1.05), .14, .4)
    elif n == 'mem': fx.add(t - .15, wide(F(S('whoosh', pitch=.5), 1800)), .4)
    elif n == 'laugh': am.add(t, wide(S('crowdlaugh', 0, p + .4, 1.12, .03, .5)), .80); am.add(t + .15, wide(F(S('crowdlaugh', .4, 2., .9, .1, .5), 2500)), .35)
    elif n == 'hug': fx.add(t, F(S('mattress', pitch=.9), 1200), .45); fx.add(t + .05, S('flutter', 0, .3, .8), .2)
    elif n == 'open': fx.add(t - .05, F(S('olddoor', 0, .9, 1., .02, .2), 3000), .34, .1, .2); fx.add(t, S('lid'), .25)
    elif n == 'roar': am.add(t, wide(S('crowdclap', 0, 1.9, 1, .3, .3)), .40); am.add(t, wide(S('goalcrowd', .2, 2.3, 1, .4, .35)), .32)
# ---- the tune that never gets to end
TH = ((0, 64), (.25, 67), (.5, 69), (.75, 72), (1., 71), (1.25, 67), (1.5, 76), (2., 79))
def theme(t0, stop, g=.2, up=0, both=0):
    for d, m in TH:
        if t0 + d < stop: mu.add(t0 + d, piano(m + up, 1.5), g, .1, .4); mu.add(t0 + d, pluck(m + up, .5), g * .7, -.2, .3); both and mu.add(t0 + d, piano(m + 12 + up, 1.2), g * .4, .3, .4)
mu.add(0, piano(60, 1.), .2, 0, .4); mu.add(0, strings(60, .5, .01), .1, 0, .3); theme(0, .5, .24)
def dread(a, b, g=.10, step=.5):
    for i, t in enumerate(np.arange(a, b - .01, step)): mu.add(t, bass((38, 38, 37, 38)[i % 4], .3), .30, 0, .03); mu.add(t + step / 2, pluck((50, 53, 57, 56)[i % 4], .4), g, (-1) ** i * .3, .3)
    for m in (50, 53): mu.add(a, strings(m, b - a, .3, .2), g * .6, 0, .3)
dread(1., 3.5, .13)
theme(3.55, 4.7, .24, 0, 1); [mu.add(3.5, strings(m, 1.2), .07, 0, .4) for m in (60, 64, 67)]; dread(5., 6.5, .13)
theme(6.5, 7.1, .24, 2, 1); dread(7.5, 9, .13); theme(9., 9.75, .24, 4, 1); dread(10., 11, .13); dread(11.0, 15., .15, .375)
for i, t in enumerate(np.arange(15, 17.6, .25)): kick(t, .5 if i % 2 == 0 else .22); mu.add(t, bass((38, 38, 41, 40)[(i // 2) % 4], .22), .3, 0, .03); i % 4 == 2 and clap(t, .16); mu.add(t, pluck((62, 65, 69, 68)[i % 4], .4), .16, (-1) ** i * .4, .3)
[mu.add(18.3, strings(m, 1.8, .6, .3), .07, 0, .5) for m in (57, 60, 64)]; [mu.add(20 + d, piano(m, 1.6), .15, 0, .5) for d, m in ((0, 57), (.5, 60), (1., 62), (1.25, 64))]
[mu.add(t, strings(m, 1.1), .08, 0, .5) for t in (22.1, 23.) for m in ((53, 57, 60) if t < 22.5 else (55, 59, 62))]; [mu.add(t, piano(m, 1.8), .17, 0, .5) for t, m in ((22.25, 72), (22.6, 69), (23.0, 67))]
theme(24.0, 24.68, .20, 0, 1); [mu.add(25.6 + .3 * i, piano(m, 1.8), .17, 0, .5) for i, m in enumerate((69, 68, 65, 64, 60))]; boom(26.9, .6)
for t, c in ((27.5, 'F'), (28.75, 'C'), (29.75, 'G')): chord(t, c, 1.2 if t < 30 else 1.1, .12, .14)
[mu.add(t, piano(m, 2.), .2, .1, .5) for t, m in ((27.75, 69), (28.1, 72), (28.75, 76), (29.25, 74), (29.75, 71), (30.25, 74))]
for i, c in enumerate(('C', 'G', 'Am', 'F', 'C', 'G')): t = 31 + .5 * i; chord(t, c, .48, .11, .1); kick(t, .45 + .02 * i); i > 1 and clap(t + .25, .13)
theme(31., 34, .27, 0, 1); [mu.add(t, piano(m, 1.6), .26, .1, .4) for t, m in ((33.25, 76), (33.5, 79), (33.75, 84))]
boom(34.52, .9); dread(35., 36, .13); mu.add(35.75, piano(60, .8), .12, 0, .4)
finish()
