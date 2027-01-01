#!/usr/bin/env python3
"""Sound of "Every day he races who he was yesterday"."""
import os, sys; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'kit'))
from snd import *
def runs(t, p, v, gap=.31):
    for i, q in enumerate(np.arange(0, p, gap)): a = .29 + R.uniform(0, 9); fx.add(t + q, S('grassrun', a % 1.7, a % 1.7 + .16, R.uniform(.9, 1.05), .004, .05), .34 * v, .1 * (-1) ** i); fx.add(t + q, F(S(f'step{i % 4 + 1}', pitch=R.uniform(.75, .9)), 1200), .26 * v, .1 * (-1) ** i)
for e in EV:
    t, n, v, p = e['t'], e['n'], e['v'], e['p']
    if n == 'field': am.add(t, wide(F(S('maracana', 9, 9 + min(p, 5.8), 1, .08, .12), 1800)), .10); am.add(t, wide(F(S('wind', 1, 1 + min(p, 5.8), 1, .08, .1), 1200)), .04)
    elif n == 'field2': am.add(t, wide(F(S('maracana', 9, 9 + p, 1, .05, .1), 1200)), .05); am.add(t, wide(S('crickets', 2, 2 + p, 1, .05, .1)), .03)
    elif n == 'go': fx.add(t, S('crack2', 0, .4, 1.2), .75, 0, .5); fx.add(t, S('plank1', 0, .2, 1.6), .5, 0, .5); am.add(t + .05, wide(S('crowdroar', .3, 2.8, 1, .1, 1.6)), .30)
    elif n == 'run': runs(t, p, v)
    elif n == 'walk': runs(t, p, v * .8, .4)
    elif n == 'trip': fx.add(t, S('woodhit', pitch=.8), .75 * v, .2); fx.add(t + .32, S('thud', pitch=.9), .8 * v, .3); fx.add(t + .34, S('grassrun', 0, .6, .8, .01, .3), .4, .3); am.add(t + .3, wide(S('crowdaww', 0, 1.2, 1.1, .05, .6)), .30 * v)
    elif n == 'ding': mu.add(t, piano(84 if not p else 88, 1.6), .24 * v, 0, .5); mu.add(t + .08, piano(91, 1.6), .18 * v, .1, .5)
    elif n == 'jump': fx.add(t, S('whoosh2'), .4); fx.add(t + .27, S('desk2', pitch=1.1), .5, .3); fx.add(t + .3, S('grunt', pitch=1.15), .20)
    elif n == 'slip': fx.add(t, S('scrape2', 0, .45, 1.2, .01, .1), .34 * v, .2)
    elif n == 'fall': fx.add(t, S('thud', pitch=.9), .8, -.1); fx.add(t + .02, S('mattress'), .3)
    elif n == 'whoosh': fx.add(t, wide(S('whoosh')), .42)
    elif n == 'shine': [mu.add(t + i * .07, piano(m, 1.2), .12, .4, .5) for i, m in enumerate((88, 92, 95, 100))]
    elif n == 'low': mu.add(t, piano(33, 2.6), .42, 0, .4); mu.add(t, piano(45, 2.6), .22, 0, .4); fx.add(t, F(S('boomfar', pitch=.8), 500), .6, 0, .3)
    elif n == 'rain': am.add(t, wide(S('rain', 1, 1 + p, 1, .05, .9)), .20)
    elif n == 'tick': fx.add(t, S('clocktick', .0, .3), .20 * v, .2, .2)
    elif n == 'soft': mu.add(t, piano(69, 2.), .20 * v, 0, .5); mu.add(t + .25, piano(76, 2.), .15 * v, 0, .5)
    elif n == 'cloth': fx.add(t, S('flutter', 0, .5, .8), .26 * v); fx.add(t + .1, S('grunt', pitch=.95), .16 * v)
    elif n == 'up': fx.add(t, F(S('boomfar', pitch=1.1), 900), .8, 0, .3); fx.add(t - .02, S('step2', pitch=.8), .5); [mu.add(t, piano(m, 3.), .24, 0, .5) for m in (48, 60, 64, 67, 72)]
    elif n == 'cut': fx.add(t - .06, wide(S('whoosh', 0, .5, 1.1 + .1 * p)), .22)
    elif n == 'pull': fx.add(t, S('strain', 0, .7), .30); fx.add(t + .2, S('scrape2', 0, .3, .9, .01, .1), .2)
    elif n == 'top': fx.add(t, S('step1', pitch=.8), .6); fx.add(t, F(S('boomfar'), 800), .5, 0, .3); [mu.add(t + .03 * i, piano(m, 2.6), .22, 0, .5) for i, m in enumerate((60, 67, 72, 76, 84))]
    elif n == 'win': fx.add(t, S('flutter', 0, .5, 1.1), .5); fx.add(t, F(S('boomfar', pitch=1.1), 900), .9, 0, .3); fx.add(t, S('zip'), .25)
    elif n == 'roar': am.add(t - .05, wide(S('goalcrowd', 0, 5.1, 1, .03, 1.5)), .62); am.add(t, wide(S('crowdroar', .3, 5.2, 1, .06, 1.5)), .44); am.add(t + .3, wide(S('crowdclap', 0, 3.5, 1, .2, 1.)), .30)
    elif n == 'light': fx.add(t - .1, wide(S('whoosh', pitch=.7)), .3); fx.add(t + .1, S('desk1', pitch=.7), .45); [mu.add(t + .1, piano(m, 3), .22, 0, .5) for m in (53, 65, 69, 72, 76)]
    elif n == 'split': fx.add(t, wide(S('whoosh', pitch=.8)), .4); [mu.add(t + .08 * i, piano(m, 1.6), .16, -.3 + .2 * i, .5) for i, m in enumerate((76, 81, 84, 88))]
# ---- a running tune: it runs when he runs, and stops when he stops
RN = (57, 64, 69, 64, 72, 64, 69, 64); PR = (('Am', 0), ('F', -4), ('C', 3), ('G', -2))
def drive(a, b, g=.2, k0=0, full=1, up=0):
    for i, t in enumerate(np.arange(a, b - .01, .125)):
        j = i + k0; c, d = PR[(j // 16) % 4]
        if j % 2 == 0: m = RN[(j // 2) % 8]; mu.add(t, pluck({'Am': (57, 64, 69, 72), 'F': (53, 60, 65, 69), 'C': (55, 60, 64, 72), 'G': (55, 59, 62, 67)}[c][(0, 1, 2, 1, 3, 1, 2, 1)[(j // 2) % 8]] + 12 + up, .45), g, .25 * (-1) ** (j // 2), .25)
        if j % 4 == 0: kick(t, .5 * full); mu.add(t, bass({'Am': 33, 'F': 29, 'C': 36, 'G': 31}[c] + up, .3), .34 * full, 0, .03)
        if j % 8 == 4: clap(t, .16 * full)
        if j % 4 == 2 and full: fx.add(t, F(S('paper', .1, .15, 2.), 6000, 'high', 1), .05)
        if j % 16 == 0: [mu.add(t, strings(m + up, min(2.1, b - t)), .07 * full, 0, .3) for m in CH[c][1:]]
[mu.add(d, piano(m, .7), .22, 0, .4) for d, m in ((0, 57), (.25, 57), (.5, 57))]; mu.add(0, strings(57, .95), .1, 0, .3); mu.add(0, strings(64, .95), .08, 0, .3)
drive(1., 5.6, .20); drive(5.6, 6.8, .17, 4, .5); [mu.add(7.4 + i * .1, pluck(76 - i * 2, .4), .14, 0, .3) for i in range(4)]; drive(8.6, CT := next(e['t'] for e in EV if e['n'] == 'trip' and e['t'] > 8), .21, 0, 1, 2)
[mu.add(t, strings(m, 2.), .08, 0, .4) for t in (11.3,) for m in (57, 60, 64)]
[mu.add(t, piano(m, 2.4), .19, 0, .5) for t, m in ((13., 57), (13.5, 60), (14., 64), (14.5, 60), (15., 53), (15.5, 57), (16., 60), (16.5, 59), (17., 57), (17.5, 60), (18., 62), (18.5, 64))]; [mu.add(t, strings(m, 2.), .06, 0, .4) for t, q in ((13, (57, 60)), (15, (53, 57)), (17, (55, 59))) for m in q]
drive(20.4, 22., .18, 0, .55); drive(22., 24.1, .22, 13 - 1, 1); [mu.add(24.2 + i * .125, pluck(69 + i, .3), .10 + .012 * i, 0, .3) for i in range(16)]; kick(25.4, .3); kick(25.9, .4)
drive(27.2, 28.4, .22, 0, 1, 2); PR = (('C', 0), ('G', 0), ('Am', 0), ('F', 0))
for i, t in enumerate(np.arange(28.4, 33., .5)): c = ('C', 'G', 'Am', 'F', 'C', 'G', 'F', 'G', 'C', 'C')[i]; chord(t, c, .48, .10, .10); kick(t, .5); clap(t + .25, .15)
[mu.add(28.4 + d, piano(m, 1.6), .24, .1, .4) for d, m in ((0, 79), (.25, 76), (.5, 74), (1., 76), (1.5, 72), (2., 79), (2.25, 81), (2.5, 83), (3., 84), (3.5, 83), (4., 84))]
drive(33.25, 34.5, .16, 0, .5); mu.add(35.25, piano(57, .8), .2, 0, .4); mu.add(35.25, strings(57, .75), .08, 0, .3)
finish()
