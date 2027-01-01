#!/usr/bin/env python3
"""Sound of "Why is he carrying a door?": a stubborn walking beat, a small joke tune for the two who laugh, and a knock of wood each time the door does its work. At the wall everything stops. Then it opens."""
import os, sys; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'kit'))
from snd2 import *
for e in EV:
    t, n, v, p = e['t'], e['n'], e['v'], e['p']
    if n == 'gust': fx.add(t, S('gale', .3, 2.0, 1.1, .01, .8), .5, 0, .1); fx.add(t, S('flap', 0, .4, .8), .4, -.2, .15); fx.add(t + .05, S('woodhit', pitch=.8), .5, -.2, .1); fx.add(t + .12, S('grunt', 0, .5, 1.), .17); mu.add(t, drum(150, 38, .6), .5); continue
    if n == 'hail':
        for q in np.arange(0, p, .034): k = min(1, q * 3, (p - q) * 2.5); fx.add(t + q + R.uniform(0, .03), S(f'piece{R.integers(1, 5)}', 0, .12, R.uniform(1.5, 2.1), .001, .05), .085 * k, R.uniform(-.8, .8), .1)
        for q in np.arange(.5, p, .085): fx.add(t + q + R.uniform(0, .05), S('woodhit', 0, .12, R.uniform(1.4, 1.9), .001, .06), .13, R.uniform(-.3, .1), .08)
        bed('rain', t, p, .08, 5200, .5); continue
    if n == 'bonk': fx.add(t, S('bonk', pitch=1.15), .4 * v, .5, .1); fx.add(t + .06, S('grunt', 0, .4, 1.25), .14 * v, .5); continue
    if n == 'doorswing': fx.add(t, S('whoosh2', 0, .5, 1.05), .3 * v, 0, .1); fx.add(t + .1, S('creaks', .2, .5, 1.4, .02, .1), .16 * v); fx.add(t + .3, S('woodhit', pitch=.85), .3 * v, 0, .1); continue
    if n == 'slam': fx.add(t, S('slam', pitch=.95), .7 * v, 0, .25); fx.add(t, S('plank1', pitch=.8), .5 * v); fx.add(t, S('thud'), .5 * v); mu.add(t, drum(150, 36, .7), .6 * v); continue
    if n == 'slip': fx.add(t, S('scrape2', 0, .8, 1.3, .02, .3), .26 * v, .2, .15); fx.add(t + .1, S('gasp', pitch=1.15), .26 * v, .2, .2); continue
    if n == 'sled': bed('scrape2', t, p, .22, 3800, .15); bed('wind', t, p, .2, 1800, .2); fx.add(t, S('whoosh', 0, 1., 1.1, .05, .3), .3); continue
    if n == 'yell': fx.add(t, S('crowdroar', .3, 1.7, 1.35, .05, .4), .2, .2, .1); continue
    if n == 'crash': fx.add(t, S('grasswalk', .1, .9, .6, .002, .4), .7, 0, .2); fx.add(t, S('mattress', pitch=.8), .7, 0, .2); fx.add(t, S('thud', pitch=.9), .7); fx.add(t + .04, S('poof', pitch=.9), .5, 0, .2); mu.add(t, drum(150, 36, .7), .5); continue
    if n == 'stick': fx.add(t, S('twang', pitch=1.2), .32, -.4, .2); fx.add(t, S('woodhit', pitch=.7), .5, -.4, .1); continue
    if n == 'scrape': fx.add(t, S('scrape', 0, .6, .8, .02, .25), .34 * v, -.1, .2); continue
    if n == 'breath': fx.add(t, S('gasp', pitch=.75), .16, 0, .15); continue
    if n == 'hush': fx.add(t, S('page', 0, .3, 1.2), .15, .3, .1); mu.add(t + .1, pluck(62, .4), .16, .2, .3); continue
    if n == 'knock': fx.add(t, S('coal', pitch=1.1), .34, .35, .35); fx.add(t, S('thump', pitch=1.3), .3, .35, .3); continue
    if n == 'open': fx.add(t, S('olddoor', 0, .9, 1.15, .02, .3), .34, 0, .2); fx.add(t + .1, S('bigdoor', 0, 1., 1.2, .05, .4), .16, 0, .3); [mu.add(t + .1 * i, bell(m, 1.8), .13, 0, .5) for i, m in enumerate((74, 78, 81, 86, 90))]; continue
    std(t, n, v, p)
for i in range(11): am.add(i * 3.3, far(S('wind', .3 * (i % 3), .3 * (i % 3) + 4.2, .85, .9, .9), 900), .1, .1)
W0 = lambda a, seq, v=.16, pan=.25: [mu.add(a + .25 * i, pluck(m, .28), v, pan, .2) for i, m in enumerate(seq) if m]
# he walks: a stubborn beat in the low strings; the two have a cheeky plucked tune
drive(0., 4.75, .6, (38, 38, 43), (0, 0, 0), 2); W0(1.25, (74, 78, 81, 78, 74, 0, 81, 81)); mu.add(2.8, gtr(50, 1.4, 2600), .22); W0(3.75, (74, 78, 81, 83))
drive(5.35, 8.35, .42, (38, 41), (1, 0), 1); W0(7.1, (81, 78, 74, 0, 69), .18)
drive(8.7, 9.5, .55, (43,), (0,), 1); mu.add(9.6, piano(45, 1.8), .2, 0, .4); mu.add(9.6, piano(51, 1.8), .12, 0, .4); rise(10.4, 11.4, .24, 62)
drive(11.8, 14.8, .66, (43, 38, 45), (0, 0, 0), 2); W0(12.1, (86, 83, 81, 0, 78, 74), .17)
# the ride
rise(14.9, 15.95, .24, 64); drive(16., 18.55, .86, (38, 43), (0, 0), 3, bar=1.25); mel(16., ((0, 81), (.25, 83), (.5, 86), (1., 88), (1.25, 86), (1.5, 83), (2., 90), (2.25, 88)), .21, .6)
W0(19.25, (81, 78, 76, 74), .18)
# the climb: only his own beat, slower and slower
[mu.add(q, bass(m, .5), .3) for q, m in ((20.3, 38), (20.8, 38), (21.3, 41), (21.8, 41), (22.35, 36))]; [mu.add(q, drum(115, 42, .3), .3) for q in (20.3, 20.8, 21.3, 21.8, 22.35)]; W0(22.2, (81, 81, 74), .14)
[mu.add(q, piano(m, 3.), .15, 0, .55) for q, m in ((23., 53), (23.45, 57), (23.9, 50))]; mu.add(24.1, piano(50, 1.6), .24, 0, .3); mu.add(24.1, drum(130, 40, .5), .4)
drive(24.95, 26.85, .74, (43, 45), (0, 0), 2, bar=1.); rise(25.8, 26.9, .2, 62)
# the wall
mu.add(26.95, piano(38, 2.4), .24, 0, .5); mu.add(26.95, piano(44, 2.4), .12, 0, .5); mu.add(28.5, gtr(50, 1.6, 2800), .24); mu.add(28.5, bell(74, 1.3), .12, 0, .4); rise(29.5, 30.55, .26, 64)
# open
warm(30.6, ('D', 'G', 'A'), 1., 1.); drive(31.0, 33.5, .5, (38, 43, 45), (0, 0, 0), 1, bar=1.); mel(30.7, ((0, 81), (.5, 86), (1., 85), (1.5, 81), (2., 83), (2.5, 86)), .2, 1.4); warm(33.5, ('G', 'D'), 1.1, 1.); mel(33.5, ((0, 83), (.5, 86), (1.1, 90), (1.7, 86)), .19, 1.7)
finish(gm=.36)
