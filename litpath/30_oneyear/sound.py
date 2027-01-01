#!/usr/bin/env python3
"""Sound of "One Year From Now": iron on a wooden floor. The whole year is the same bar falling; in October it falls and nothing follows. Two knocks bring him back, and two knocks on the glass give it back."""
import os, sys; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'kit'))
from snd2 import *
for e in EV:
    t, n, v, p = e['t'], e['n'], e['v'], e['p']; i = int(p)
    if n == 'creak': fx.add(t, S('creaks', .1, .8, .8, .004, .3), .4 * v, 0, .15); fx.add(t, S('strain', 0, .7, .95, .01, .25), .34 * v, 0, .15); mu.add(t, drum(130, 36, .6), .55 * v); continue
    if n == 'giveup': fx.add(t, S('gasp', pitch=.9), .3 * v, 0, .2); fx.add(t, wide(S('whoosh', 0, .5, 1.05, .1, .15)), .3 * v); continue
    if n == 'crash':
        if i in (1, 2): fx.add(t, S('thud', pitch=.95), .75, 0, .15); fx.add(t, S('mattress', pitch=.95), .4); fx.add(t + .02, S('grunt', 0, .5, .97), .2, 0, .15); fx.add(t + .12, S('debris1', 0, .7, 1.5, .02, .4), .14, 0, .3); continue
        fx.add(t, S('thud', pitch=.8), .95 * min(1, v), 0, .15); fx.add(t, S('boomfar', pitch=1.), .75 * min(1.2, v), 0, .25); fx.add(t, S(f'clash{i % 5 + 1}', 0, 1.1, .62, .002, .6), .42 * min(1.1, v), 0, .2); fx.add(t + .16, S(f'clash{(i + 2) % 5 + 1}', 0, .6, .75, .002, .4), .2 * min(1.1, v), .1, .2); fx.add(t + .02, S('plank1', pitch=.7), .4, 0, .15); fx.add(t + .14, S('debris2' if v > 1 else 'debris1', 0, 1.2, 1.3, .02, .7), .24 * v, 0, .35); mu.add(t, drum(150, 32, 1.), .75 * min(1.2, v))
        if i == 0: fx.add(t + .05, S('grunt', 0, .5, .92), .3, 0, .15)
        if i == 6: fx.add(t + .06, S('crack1', 0, .8, .7), .5, 0, .3); fx.add(t + .1, S('rubble', 0, 1.3, .95, .005, .7), .36, 0, .3)
        continue
    if n == 'grip': fx.add(t, S('clay', 0, .15, .9), .34); fx.add(t + .02, S('chain', 0, .16, 1.2, .003, .1), .2, 0, .15); continue
    if n == 'pull': fx.add(t, S('strain', 0, .8, .95, .03, .25), .24 * v, 0, .15); fx.add(t + .06, S('chain', .1, .4, .9, .01, .2), .13 * v, 0, .15); continue
    if n == 'buzz': q = np.arange(int(.42 * SR)) / SR; fx.add(t, .5 * np.sin(2 * np.pi * 172 * q) * (.6 + .4 * np.sign(np.sin(2 * np.pi * 26 * q))) * np.minimum(1, np.minimum(q, .42 - q) * 60), .22 * v, -.4, .1); continue  # the one thing that may buzz: a phone
    if n == 'flip': fx.add(t, S('page', 0, .6, 1.05, .004, .2), .42, .2, .2); fx.add(t + .1, S('paper', .1, .4, 1.2, .02, .15), .16, .2, .2); continue
    if n == 'pushup': fx.add(t, S('gasp', 0, .25, .85, .03, .1), .15, 0, .1); fx.add(t, S('step2', pitch=.7), .16); continue
    if n == 'pullup': fx.add(t, S('creaks', .3, .55, 1.1, .02, .1), .2, 0, .15); fx.add(t + .02, S('strain', 0, .3, 1.05, .02, .1), .13, 0, .1); continue
    if n == 'rope': fx.add(t - .1, S('swish', pitch=1.35), .26, 0, .1); fx.add(t + .02, S('step1', pitch=1.05), .42, 0, .12); continue
    if n == 'junk': fx.add(t, S('paper' if i % 3 != 1 else 'piece2', 0, .25, 1., .003, .1), .14, -.5, .2); continue
    if n == 'knockup': fx.add(t, S('woodhit', pitch=.72), .8, -.3, .4); fx.add(t, S('thump', pitch=1.1), .5, -.3, .3); continue
    if n == 'finger': fx.add(t, S('scrape', 0, .2, .9, .01, .1), .16, 0, .3); mu.add(t + .1, piano(62, 2.2), .22, 0, .5); mu.add(t + .35, piano(69, 2.2), .2, 0, .5); continue
    if n == 'lock': fx.add(t, S('clash3', 0, .3, .9, .002, .2), .24, 0, .2); mu.add(t, drum(150, 34, 1.), .85); [mu.add(t, strings(m, 1.25, .04, .25), .11, 0, .4) for m in (50, 57, 62, 66, 69, 74)]; [mu.add(t + .06 * k, piano(m, 1.6), .16, 0, .4) for k, m in enumerate((74, 78, 81, 86))]; continue
    if n == 'cloth': fx.add(t, S('flap', 0, .7, .8, .02, .3), .36, .4, .2); continue
    if n == 'turn': fx.add(t - .1, wide(S('whoosh', 0, 1.4, .6, .3, .5)), .45, 0, .3); fx.add(t + .2, S('grind', 0, .9, .8, .2, .4), .15, 0, .3); mu.add(t, strings(50, 1.4, .8, .3), .12, 0, .4); mu.add(t, strings(57, 1.4, .8, .3), .1, 0, .4); continue
    if n == 'touch': fx.add(t, S('clay2', 0, .12, 1.1), .3, 0, .3); [mu.add(t + .09 * k, bell(m, 2.6), .15, 0, .6) for k, m in enumerate((74, 81, 86))]; mu.add(t, piano(50, 3.), .26, 0, .5); mu.add(t, piano(62, 3.), .2, 0, .5); continue
    if n == 'reveal': fx.add(t, wide(S('whoosh2', 0, .9, .7, .2, .4)), .34, 0, .4); [mu.add(t + .14 * k, piano(m, 2.6), .2, 0, .55) for k, m in enumerate((69, 65, 62, 57))]; mu.add(t + .42, drum(120, 36, .8), .5); continue
    if n == 'sink': fx.add(t, S('strain', 0, .5, .75, .06, .3), .1, -.1, .2); continue
    if n == 'knockglass': fx.add(t, S('lid', 0, .3, 1.1), .5, .3, .35); fx.add(t, S('doorknock', 0, .2, 1.5, .002, .08), .55, .3, .3); continue
    if n == 'newyear': [mu.add(t, bell(m, 3.), g, 0, .6) for m, g in ((62, .22), (74, .18), (81, .1))]; mu.add(t, drum(120, 36, .9), .5); [fx.add(t + .15 + .5 * k, far(S('boomfar', pitch=1.2 + .1 * (k % 3)), 1300), .28, .5 * (-1) ** k, .5) for k in range(6)]; continue
    if n == 'webs': fx.add(t, S('paper', .1, .4, .8, .01, .15), .24, 0, .15); continue
    std(t, n, v, p)
# two men, one room
pad(1.0, 2.2, (50, 53, 57), .055, .8, .6); mel(2.9, ((0, 69), (.5, 65), (1., 62), (1.65, 62), (1.65, 57)), .17, 1.6); pad(3.2, 2.6, (46, 53, 58), .05, .6, .5)
# the year: every month one voice more, until October
drive(6.5, 9.0, .5, (38,), (1,), 1); drive(9.0, 11.25, .65, (38, 34), (1, 0), 1, bar=1.); drive(11.3, 15.3, .8, (38, 34, 41, 36), (1, 0, 0, 0), 2, bar=1.); drive(15.9, 19.4, .95, (38, 34, 36, 38), (1, 0, 0, 1), 2, bar=1.)
mel(9.0, ((0, 74), (.5, 72), (1., 69), (1.5, 72), (2.5, 74), (3., 77), (3.5, 79), (4., 77), (4.5, 74), (5., 77), (5.5, 81), (7., 74), (7.5, 77), (8., 81), (8.5, 84), (9., 86), (9.5, 84), (10., 86)), .14, 1.)
# nothing. Only the house
bed('drip1', 19.9, 2.2, .05, 5000, 1.); mu.add(20.6, piano(38, 2.6), .2, 0, .6); [mu.add(20.15 + .75 * k, drum(70, 38, .3), .3) for k in range(3)]
rise(22.4, 23.75, .4, 50); drive(23.25, 24.2, .8, (38,), (1,), 2)
# face to face
pad(26.9, 2.2, (50, 57, 62), .055, .8, .6); mel(27.5, ((0, 69), (.5, 74), (1., 76)), .16, 1.8)
pad(29.7, 2.1, (46, 53, 57), .055, .6, .5); mel(31.3, ((0, 69), (.3, 74)), .16, 1.4)
# he starts
pad(32., 2.2, (50, 57, 66), .055, .5, .5); drive(33.3, 35.0, .85, (38, 43), (0, 0), 2, bar=1.); mel(32.4, ((0, 74), (.5, 78), (1., 81), (1.5, 83), (2.1, 86)), .16, 1.3); rise(34.9, 36., .5, 50)
bed('wind', 0., 36., .055, 900, .8); bed('rain', 9.0, 2.3, .07, 2500, 1.); bed('wind', 15.9, 3.6, .07, 1200, 1.)
finish(gm=.40)
