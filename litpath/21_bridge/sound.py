#!/usr/bin/env python3
"""Sound of "He waited for the right time": a clock that ticks for the one who sits, a beat that every hammer blow pushes forward. When he finally starts, his hammer falls into the same beat."""
import os, sys; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'kit'))
from snd2 import *
for e in EV:
    t, n, v, p = e['t'], e['n'], e['v'], e['p']
    if n == 'creak': fx.add(t, S('creaks', .2, 1.0, 1., .03, .2), .42 * v, 0, .1); continue
    if n == 'fall': fx.add(t, S('whoosh', 0, 1.1, .8, .05, .5), .34 * v, 0, .2); mu.add(t, pluck(64, .2), .001); continue
    if n == 'deep': fx.add(t, far(S('thud', 0, .7, .75), 700), .8 * v, 0, .55); fx.add(t + .02, far(S('debris2', 0, .9, .8), 1200), .2 * v, 0, .5); continue
    if n == 'grab': fx.add(t, S('clay', 0, .2, .9), .4 * v); fx.add(t + .1, S('piece2', 0, .3, 1.2), .22 * v, 0, .3); continue
    if n == 'slide': fx.add(t, S('scrape', 0, .5, 1.1, .04, .15), .3 * v); continue
    if n == 'wstep': i = int(p); fx.add(t, S(f'step{i % 4 + 1}', pitch=1.1), .28 * v, 0, .1); fx.add(t, S(f'plank{i % 2 + 1}', 0, .16, 1.25), .22 * v, 0, .1); continue
    if n == 'snap': fx.add(t, S('crack1', 0, .5, .95), .7 * v, 0, .2); fx.add(t + .03, S('plank2', pitch=.8), .5 * v); mu.add(t, drum(150, 40, .5), .5 * v); continue
    if n == 'crumble': fx.add(t, S('rubble', 0, 1.6, .85, .02, .7), .5 * min(v, 1.4), 0, .25); fx.add(t, far(S('boomroll', 0, 1.8, .9, .02, .8), 500), .45 * min(v, 1.4)); mu.add(t, drum(110, 32, .9), .4 * v); continue
    if n in ('hit', 'hit2'): i = int(p); q = 1. if n == 'hit' else 1.12; fx.add(t, S('woodhit', pitch=(1. + .02 * (i % 4)) * q), .5 * v, -.1 if n == 'hit' else .25, .12); fx.add(t, S('coal', pitch=1.3 * q), .3 * v, .1, .12); mu.add(t, drum(120, 46, .3), .28 * v); continue
    if n == 'drop': fx.add(t, S('coal', pitch=.95), .4 * v); fx.add(t + .05, S('thud2', pitch=1.2), .3 * v); continue
    if n == 'yes': [mu.add(t + .09 * i, bell(m, 1.), .13, .1, .35) for i, m in enumerate((74, 78, 81, 86))]; continue
    if n == 'years':
        q = 0.; d = .3
        while q < p: fx.add(t + q, S('clocktick', 0, .12, 1. + .1 * (int(q * 20) % 2)), .5, 0, .2); q += d; d = max(.075, d * .9)
        fx.add(t, far(S('wind', .5, 3.4, .9, .6, 1.), 1300), .2); continue
    if n == 'break': fx.add(t, S('crash', 0, .8, 1.1), .5); fx.add(t, S('plank1', pitch=.9), .6); fx.add(t + .06, S('crack2'), .5); fx.add(t + .1, S('mattress'), .4); mu.add(t, drum(140, 38, .6), .5); fx.add(t + .3, S('piece3', 0, .3, 1.), .25, .2, .2); continue
    if n == 'one': [mu.add(t + .22 * i, bell(m, 1.9), .14, 0, .5) for i, m in enumerate((69, 74, 78))]; continue
    if n == 'first': fx.add(t, S('plank2', pitch=.85), .7, 0, .2); fx.add(t, S('thud', pitch=.9), .6); mu.add(t, drum(130, 34, 1.), .7, 0, .2); mu.add(t, strings(50, 1.2, .02, .5), .13, 0, .3); continue
    if n == 'hug': fx.add(t, S('mattress', pitch=1.15), .4); fx.add(t, S('thump', pitch=1.1), .4); continue
    std(t, n, v, p)
# the clock of the one who sits
for q in np.arange(1.2, 18.6, .5): fx.add(q, S('clocktick', 0, .1, 1. + .08 * (int(q * 2) % 2)), .2, -.35, .1)
# air over the gap
for i in range(11): fx.add(i * 3.3, far(S('wind', .3 * (i % 3), .3 * (i % 3) + 4.2, .85, .9, .9), 900), .05, .1)
# he waits: two plucked notes, going nowhere
for i, q in enumerate(np.arange(0., 8.5, 1.)): mu.add(q, bass((38, 38, 36, 36)[i % 4], .6), .24, 0, .05); mu.add(q + .5, pluck((62, 65, 60, 64)[i % 4], .35), .14, .2, .2); mu.add(q + .75, pluck((57, 57, 55, 55)[i % 4], .3), .1, -.2, .2)
mel(2.4, ((0, 69), (.5, 65), (1., 62)), .14, 1.); mel(6.3, ((0, 65), (.5, 62), (1., 57)), .13, 1.)
# he builds
drive(8.6, 12.6, .62, (38, 41), (1, 0), 2); mel(8.6, ((0, 74), (1., 77), (1.5, 76), (2., 74), (3., 81), (3.5, 79)), .18, 1.)
rise(12.6, 13.85, .3, 62); pad(13.85, .9, (50, 57, 62), .07, .1, .3)
drive(14.5, 17.4, .66, (43, 38), (0, 0), 2); mel(14.75, ((0, 86), (.5, 83), (1., 81), (1.75, 78)), .17, 1.)
# the years
[mu.add(18.9 + .6 * i, piano(m, 2.6), .13, 0, .55) for i, m in enumerate((69, 65, 64, 62, 57, 53))]; pad(18.8, 3.4, (38, 45, 53), .06, .8, 1.)
[mu.add(q, piano(m, 3.2), .14, 0, .55) for q, m in ((22.6, 57), (23.75, 60), (24.4, 53))]
# he starts
drive(28.6, 31.05, .74, (38, 43), (0, 0), 2, bar=1.4); mel(28.6, ((0, 74), (.35, 78), (.7, 81), (1.4, 83), (1.75, 81), (2.1, 86)), .21, .9); rise(30.2, 31.1, .22, 64)
warm(31.2, ('D', 'A'), 1.9, .9); drive(32.8, 35.1, .7, (43, 45), (0, 0), 2, bar=1.15); mel(31.3, ((0, 86), (.75, 83), (1.5, 81), (2.25, 83), (3., 86), (3.5, 88)), .2, 1.6); warm(35.1, ('D',), .9, .9)
finish(gm=.36)
