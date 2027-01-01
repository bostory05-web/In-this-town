#!/usr/bin/env python3
"""Sound of "The Excuse Shop": FILM=06_excuses node kit/render.mjs events ev.json; python 06_excuses/sound.py ev.json mix.wav"""
import os, sys; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'kit'))
from snd import *
glass = lambda t, g, p=1.: (fx.add(t, S('jarroll', 0, .3, p), g * .6), fx.add(t, S('piece1', pitch=.8 * p), g * .5))
am.add(0, wide(F(S('crickets', 0, 3.5, 1, .02, .1), 3000)), .025)
for e in EV:
    t, n, v, p = e['t'], e['n'], e['v'], e['p']
    if n == 'slide': fx.add(t, F(S('scrape', .1, .5, 1.1, .02, .1), 3500), .30, .2); glass(t + .36, .3)
    elif n == 'grab': fx.add(t - .05, S('swish'), .16); glass(t + .02, .32, R.uniform(.9, 1.1))
    elif n == 'pop': fx.add(t, S('cork'), .70); fx.add(t + .02, S('cork2', pitch=.8), .4); [fx.add(t + d, S(f'piece{i + 1}', pitch=1.3), g, .3) for i, (d, g) in enumerate(((.62, .24), (.78, .12), (.86, .06)))]
    elif n == 'magic': fx.add(t, wide(F(S('whoosh', pitch=.6), 2500)), .34); fx.add(t + .1, wide(S('poof', pitch=.7)), .22)
    elif n == 'sigh': fx.add(t, F(S('gasp', pitch=.62), 1800), .30 * v, -.3, .2)
    elif n == 'word': fx.add(t, F(S('boomfar', pitch=1.2), 700), .4 * v, 0, .2); fx.add(t, S('cork2', pitch=1.6), .16 * v)
    elif n == 'tick': [fx.add(t + i, S('clocktick', 0, 1.), .26, .2, .2) for i in range(2)]
    elif n == 'pling': mu.add(t, piano(88, 1.6), .22 * v, -.2, .5); mu.add(t + .06, piano(95, 1.6), .16 * v, .1, .5)
    elif n == 'cut': i = int(p); fx.add(t, S('bell', 0, .7, 1.15 - .05 * i, .001, .3), .22, -.5, .2); am.add(t, wide(S(('crickets', 'wind', 'wind', 'crickets', 'wind', 'wind')[i], 1 + i * .3, 2.3 + i * .3, 1, .02, .05)), (.03, .06, .13, .03, .07, .14)[i])
    elif n == 'run': steps(t, .5, 1.5, .16)
    elif n == 'cloth': fx.add(t, S('flutter', 0, .3), .24); fx.add(t + .02, S('page', 0, .3, .8), .12)
    elif n == 'toss': fx.add(t, S('whoosh2'), .34, .2)
    elif n == 'thump': fx.add(t, S('desk2', pitch=.7), .5 * v, .3); fx.add(t, S('thump'), .4 * v, .3)
    elif n == 'shuffle': [(fx.add(t + i * .3, F(S('scrape', .2, .4, .9, .03, .1), 1800), .16, -.4), fx.add(t + i * .3 + .13, S('woodhit', pitch=1.3), .15, -.3)) for i in range(4)]
    elif n == 'bell': fx.add(t, S('bell', 0, .8, 1.3), .42, .4, .2); fx.add(t - .02, S('drawer', 0, .5, 1.1), .40, .4); fx.add(t + .08, S('coin', 0, .8), .25, .4)
    elif n == 'paper': [fx.add(t + q, S('news', .1 + (i % 5) * .12, .1 + (i % 5) * .12 + .12, 1.2 + .01 * i, .01, .04), .17, .3 - i * .04) for i, q in enumerate(np.arange(0, p, .09))]; fx.add(t + .2, F(wide(S('paper', 0, 1.4, 1, .1, .4)), 5000), .20)
    elif n == 'print': i = int(p); fx.add(t, S('desk1', pitch=1.25), .42); fx.add(t + .02, S('page', 0, .16, 1.4), .22); mu.add(t, piano(57 + (0, 2, 3, 5, 7, 8, 11)[i], 1.2), .22, 0, .3); mu.add(t, piano(45 + (0, 2, 3, 5, 7, 8, 11)[i], 1.2), .16, 0, .3)
    elif n == 'total': fx.add(t, F(S('drawer', 0, .5, .9), 3500), .34); fx.add(t, S('bell', 0, 1., .9), .3); fx.add(t, F(S('boomfar'), 900), .7, 0, .3)
    elif n == 'stamp': fx.add(t, S('slam', 0, .5), .75, 0, .2); fx.add(t, S('thud', pitch=.8), .7); fx.add(t, F(S('punch', pitch=.6), 600), .6)
    elif n == 'low': mu.add(t, piano(33, 2.6), .4, 0, .4); fx.add(t, F(S('boomfar', pitch=.8), 500), .5, 0, .3)
    elif n == 'whoosh': fx.add(t - .1, wide(S('whoosh')), .32 * v)
    elif n == 'heart': [fx.add(t + d, np.tanh(1.8 * F(S('thump', pitch=.62), 170, o=4) * g * 2), .42, 0, .05) for d, g in ((0, 1), (.18, .7))]
    elif n == 'hit': fx.add(t - .06, S('swish', pitch=.8), .4); fx.add(t, S('punch'), .42); glass(t, .55, .9)
    elif n == 'smash': fx.add(t, wide(S('jarbreak')), 1.15, 0, .2); fx.add(t, S('thud'), .6); fx.add(t, F(S('boomfar', pitch=.9), 800), .7, 0, .3); fx.add(t + .1, wide(F(S('poof', pitch=.6), 2500)), .4)
    elif n == 'gasp': fx.add(t, S('gasp', pitch=.95 if t > 20 else .75), .40 * v, .4 if t > 20 else -.3)
    elif n == 'roar': am.add(t, wide(S('goalcrowd', 0, 4.2, 1, .05, 1.2)), .42); am.add(t, wide(S('crowdroar', .3, .3 + p + .4, 1, .1, .6)), .30); am.add(t + 1, wide(S('crowdclap', 0, 3.2, 1, .2, .8)), .22)
    elif n == 'shopb': am.add(t, wide(F(S('crickets', 0, p, 1, .1, .02), 3000)), .025)
    elif n == 'walk': steps(t, p, v * 1.6, .22)
# ---- the tune of the shop: friendly on top, wrong underneath
TU = (69, 0, 72, 71, 69, 0, 64, 0, 65, 0, 69, 68, 65, 0, 64, 0)
def shop(t0, t1, up=0, g=.2, k0=0):
    for i, t in enumerate(np.arange(t0, t1 - .01, .25)):
        j = i + k0; m = TU[j % 16]; m and mu.add(t, pluck(m + up, .6), g, .25 * (-1) ** i, .3); j % 2 == 0 and mu.add(t, bass((45, 40, 41, 40)[(j // 4) % 4] - 12 * 0 + up - (0 if j % 4 == 0 else 5), .22), .22, 0, .03)
shop(0, 2.2, 0, .22); mu.add(2.35, strings(57, 1.2), .14, 0, .4); mu.add(2.35, strings(60, 1.2), .12, 0, .4)
for i, (t, m) in enumerate(((3.75, 64), (4.25, 60), (4.75, 57), (5.1, 57), (5.5, 52))): mu.add(t, gtr(m, 1.6, 1800), .22, .2, .4)
for i in range(6):
    t0 = 6 + 1.25 * i + .0; shop(t0, t0 + 1.25 if i < 5 else 14, -i, .20, 0); [kick(t0 + d, .30 + .03 * i) for d in ((0, .5, 1.) if i < 5 else (0, .5, 1., 1.5))]; i > 1 and [clap(t0 + d, .06 + .012 * i) for d in (.25, .75)]
[mu.add(14 + .5 * i, bass(33, .3), .24, 0, .03) for i in range(3)]; mu.add(14.7, strings(57, 1.), .1, 0, .4)
[mu.add(15.75 + .25 * i, pluck(57 + i, .5), .12 + .015 * i, (-1) ** i * .3, .3) for i in range(7)]
mu.add(20.4, piano(33, 2.4), .45, 0, .4); mu.add(20.4, piano(45, 2.4), .3, 0, .4); [mu.add(20.4, strings(m, 1.6), .13, 0, .5) for m in (57, 60, 63)]
for t, c in ((22.0, 'Am'), (23.45, 'F'), (24.25, 'E')): chord(t, c, .9 if t > 23.4 else 1.4, .12, .16)
[mu.add(t, piano(m, 1.8), .2, .1, .5) for t, m in ((22.5, 76), (22.9, 74), (23.45, 72), (23.9, 71))]
[mu.add(25.1, strings(m, 2.45, .6, .05), .10, 0, .4) for m in (57, 58)]; [mu.add(26.6 + .25 * i, pluck(68 + i, .3), .10 + .02 * i, 0, .3) for i in range(4)]
mu.add(29.12, gtr(64, 1.6, 4500, .9975), .55, 0, .5)
# he plays
GC = {'C': (48, 52, 55, 60, 64), 'G': (43, 50, 55, 59, 67), 'Am': (45, 52, 57, 60, 64), 'F': (41, 53, 57, 60, 65)}
for i, c in enumerate(('C', 'G', 'Am', 'F', 'C', 'G', 'C')):
    t = 29.5 + .5 * i; chord(t, c, .48, .11, .10); strum(t, GC[c], .22, 0, 1.); strum(t + .25, GC[c][1:], .14, 1, .6); i % 2 and strum(t + .375, GC[c][2:], .10, 0, .5); kick(t, .55); clap(t + .25, .16)
[mu.add(29.5 + d, gtr(m, .9, 5000), .26, -.15, .35) for d, m in ((0, 76), (.25, 79), (.5, 74), (1., 76), (1.25, 72), (1.5, 69), (2., 72), (2.25, 76), (2.5, 79), (3., 84))]
shop(33.0, 36, 0, .18, 4); fx.add(33, S('bell', 0, .8, 1.15), .2, -.4, .2)
finish()
