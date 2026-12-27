#!/usr/bin/env python3
"""Sound of "While They Celebrated": a party that runs away to the right, and one pair of feet that runs to the left for a year. His steps are the beat: heavy and uneven in January, light in December."""
import os, sys; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'kit'))
from snd2 import *
for e in EV:
    t, n, v, p = e['t'], e['n'], e['v'], e['p']; i = int(p)
    if n == 'trample': fx.add(t, S('thud', pitch=.95), .8, 0, .15); fx.add(t, S('grunt', 0, .5, 1.), .3); mu.add(t, drum(150, 36, .8), .6); [fx.add(.08 + k * .105 + R.uniform(-.02, .02), S(f'step{k % 4 + 1}', pitch=R.uniform(.8, 1.05)), .5 * (.94 ** k), .5 * np.sin(k), .15) for k in range(26)]; continue
    if n == 'hit': fx.add(t, S('thud', pitch=.85), .85, 0, .15); fx.add(t, S('mattress', pitch=.9), .5); fx.add(t + .03, S('grunt', 0, .5, .95), .28, 0, .2); mu.add(t, drum(150, 36, .7), .6); continue
    if n == 'firework': fx.add(t, far(S('boomfar', pitch=1.15 + .07 * (i % 5)), 1500), .5 * v, .5 * np.sin(i * 2.), .5); fx.add(t + .16, far(S('sizzle', .1, 1.1, 1.3, .05, .8), 5000), .12 * v, .5 * np.sin(i * 2.), .5); continue
    if n == 'laugh1': fx.add(t, S('crowdlaugh', .4, 1.7, 1.05, .05, .5), .3, -.4, .2); continue
    if n == 'papfly': fx.add(t, S('flutter', 0, 1.2, 1.1, .1, .3), .26, .4, .2); fx.add(t + .3, wide(S('wind', 0, 1.4, 1.1, .3, .6)), .16); continue
    if n == 'paper': fx.add(t, S('paper', .1, .45, .95, .01, .15), .42 * v, .1, .15); continue
    if n == 'foot':
        se, k = i // 10, i % 4
        if se == 1: fx.add(t, S('grasswalk', .1 + .3 * k, .3 + .3 * k, .85, .02, .08), .44 * v)
        elif se in (2, 6): fx.add(t, S(f'step{k + 1}', pitch=1.), .4 * v, 0, .1); fx.add(t + .01, S('squelch', 0, .16, 1.2), .15 * v)
        else: fx.add(t, S(f'step{k + 1}', pitch=[.84, 1, 1, .96, 1.02, 1.05, 1, 1.1][se] * R.uniform(.98, 1.02)), [.52, 0, 0, .42, .42, .42, 0, .42][se] * v, 0, .1)
        continue
    if n == 'pant': [fx.add(t + .3 * k, S('gasp', 0, .3, .9 + .05 * (k % 2), .04, .12), .17, 0, .15) for k in range(3)]; continue
    if n == 'slide': fx.add(t, S('zip', 0, .3, .7, .004, .1), .3, 0, .15); fx.add(t + .02, S('gasp', pitch=1.05), .22, 0, .2); continue
    if n in ('fall1', 'fall2'): h = n == 'fall2'; fx.add(t, S('thud', pitch=.8 if h else .9), .95 if h else .75, 0, .2); fx.add(t, S('mattress', pitch=.85), .5); fx.add(t + .02, S('splash' if h else 'grasswalk', 0, .6, .8, .004, .3), .3); fx.add(t + .06, S('grunt', 0, .5, .92), .24, 0, .2); mu.add(t, drum(150, 34, 1. if h else .6), .75 if h else .45); continue
    if n == 'month': fx.add(t - .22, wide(S('whoosh2', 0, .6, 1.05, .15, .3)), .32); continue
    if n == 'car': fx.add(t, S('rumble', 0, 1.7, 1.5, .5, .6), .3, .2, .15); continue
    if n == 'soak': fx.add(t, S('splash', 0, 1., .9), .75, .1, .2); fx.add(t + .02, S('splash2', 0, .8, 1.05), .45, -.2, .2); fx.add(t + .2, S('gasp', pitch=1.1), .2, 0, .15); continue
    if n == 'cafe': fx.add(t, S('crowdlaugh', .4, 1.9, .98, .3, .6), .26, -.2, .25); fx.add(t + .25, S('coin', 0, .3, 1.5), .2, -.2, .3); fx.add(t + .33, S('coin', 0, .3, 1.7), .16, .2, .3); continue
    if n == 'water': fx.add(t, S('splash2', 0, .7, 1.2, .01, .3), .34, 0, .15); continue
    if n == 'storm': bed('gale', t - .2, 2.4, .2, 1700, 1.); fx.add(t + .2, S('flutter2', 0, 1., .8, .1, .3), .26, .3, .2); continue
    if n == 'trip': fx.add(t, S('scrape', 0, .3, 1., .003, .1), .4, 0, .15); fx.add(t + .02, S('gasp', pitch=.95), .26, 0, .2); continue
    if n == 'band': fx.add(t, S('flutter', 0, .4, 1.3, .03, .1), .14, -.1, .2); [mu.add(t + .25 * k, piano(m, 2.4), .19, 0, .55) for k, m in enumerate((69, 74, 76, 81))]; continue
    if n == 'crowd': fx.add(t, wide(S('goalcrowd', .2, 6.4, 1., 1.6, 2.)), .3, 0, .2); fx.add(t + .3, S('crowdclap', .3, 5.4, 1., .8, 1.6), .22, 0, .2); continue
    if n == 'tape': fx.add(t, S('paper', .1, .4, 1.2, .003, .1), .4, 0, .2); fx.add(t, S('crowdroar', .2, 3.4, 1., .05, 1.4), .42, 0, .2); mu.add(t, drum(150, 32, 1.), .85); [mu.add(t, bell(m, 2.2), .12, 0, .5) for m in (74, 78, 81)]; continue
    if n == 'toss': fx.add(t, S('swish', pitch=.8), .3, 0, .2); fx.add(t + .05, S('crowdroar', .4, 1.2, 1.08, .06, .5), .3, 0, .2); mu.add(t, drum(140, 38, .6), .6); continue
    if n == 'land': fx.add(t, S('step1', pitch=.95), .5, 0, .15); continue
    if n == 'small': [mu.add(t + .16 * k, bell(m, 2.), .13, .2, .55) for k, m in enumerate((74, 78, 81, 86))]; [fx.add(t + .24 * k, S(f'step{k % 4 + 1}', pitch=1.45), .16, .3, .15) for k in range(9)]; continue
    std(t, n, v, p)
# the party that runs past him
fx.add(0., S('crowdroar', .3, 5.2, 1.04, .01, 2.2), .34, .2, .15); fx.add(.1, S('crowdlaugh', .4, 3.0, 1.1, .1, .8), .16, .4, .15)
for a, r in ((0., 38), (.5, 38), (1., 38), (1.5, 38)): mu.add(a, bass(r, .45), .32); mu.add(a + .25, bass(r, .2), .16)
# he is alone, the paper comes
mel(2.3, ((0, 69), (.5, 65), (1., 62), (2.25, 74), (2.5, 72), (3., 69)), .17, 1.6); pad(2.3, 3.2, (50, 57, 62), .055, .8, .5)
# January is heavy: half speed. Then every month more of the tune
drive(5.8, 7.6, .55, (38,), (1,), 1); mu.add(7.9, piano(38, 1.8), .26, 0, .4); drive(8.8, 9.7, .6, (38,), (1,), 1)
drive(11.0, 13.0, .7, (38, 34), (1, 0), 1, bar=1.); drive(13.0, 17.0, .85, (38, 34, 41, 36), (1, 0, 0, 0), 2, bar=1.); drive(17.0, 19.7, .95, (38, 34, 36), (1, 0, 0), 2, bar=1.)
mel(13.0, ((0, 74), (.5, 77), (1., 74), (1.5, 72), (2., 69), (2.5, 72), (3., 74), (3.5, 76), (4., 77), (4.5, 81), (5., 79), (5.5, 77), (6., 81)), .15, 1.)
# the lowest point, rain on a dark street
pad(20.3, 2.3, (50, 57, 65), .055, .8, .6); rise(22.4, 23.9, .35, 50)
warm(23.9, ('D', 'A', 'G', 'D'), 1.0, .95, True); warm(27.9, ('G', 'D'), 1.0, .9, True); mel(24., ((0, 81), (.5, 78), (1., 81), (1.5, 86), (2.4, 90), (3., 86), (3.5, 83), (4., 81), (4.5, 83), (5., 86)), .15, 1.3)
# they look at the sky, he runs again
drive(30.5, 36., .75, (38, 43, 45, 38), (0, 0, 0, 0), 2, bar=1.); mel(31., ((0, 78), (.5, 76), (1., 74), (1.5, 69), (3., 78), (3.5, 81), (4., 83), (4.5, 81)), .15, 1.2)
bed('gale', 8.9, 2.8, .08, 1000, .8); bed('rain', 11.0, 2.4, .2, 6000, 1.); bed('rain', 19.4, 4.4, .24, 6000, 1.); fx.add(19.55, wide(S('thunder3', 0, 2.6, .95, .01, 1.3)), .36)
fx.add(29.6, far(S('crowdroar', .3, 5.4, 1., .4, 2.6), 1500), .22, .5, .3); bed('wind', 0., 36., .05, 900, .8)
finish(gm=.40)
