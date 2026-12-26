#!/usr/bin/env python3
"""Sound of "Who lets go first?": a rope that creaks, a low beat that gets thinner with every hand that lets go, a fall without music, one hard twang. Then the friend's warm tune, and the beat comes back with every pull."""
import os, sys; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'kit'))
from snd2 import *
for e in EV:
    t, n, v, p = e['t'], e['n'], e['v'], e['p']
    if n == 'jerk': fx.add(t, S('zip', 0, .35, .8, .01, .12), .3 * v, -.1, .15); fx.add(t + .12, S('scrape2', 0, .5, 1., .02, .2), .34 * v, .1, .2); fx.add(t + .2, S('grunt', 0, .5, .95), .16 * v, .2); fx.add(t + .26, S('thump', pitch=.9), .5 * v); mu.add(t, drum(150, 38, .6), .5 * v); continue
    if n == 'creak': fx.add(t, S('creaks', .2, 1.0, 1.25, .03, .2), .3 * v, -.1, .15); continue
    if n == 'tail': fx.add(t, far(S('scrape', 0, .4, 1.3, .03, .15), 2600), .24 * v, .6, .2); continue
    if n == 'click': fx.add(t, S('clocktick', 0, .1, 1.6), .5, .4, .1); fx.add(t + .06, S('zip', 0, .18, 1.7), .16, .4, .1); continue
    if n == 'alarm': [fx.add(t + .11 * i, S('bell', 0, .12, 1.9, .002, .06), .11, .4, .1) for i in range(3)]; continue
    if n == 'dust': [fx.add(t + .16 * i, S('flap', 0, .12, 1.3), .2, .3, .1) for i in range(2)]; continue
    if n == 'slide': fx.add(t, S('scrape2', .1, .5, 1.1, .03, .15), .34 * v, .1, .2); fx.add(t + .05, S('piece2', 0, .3, 1.3), .12, -.3, .3); continue
    if n == 'low': mu.add(t, strings(50, 1.1, .15, .3), .12, 0, .4); mu.add(t, strings(53, 1.1, .15, .3), .08, 0, .4); continue
    if n == 'drop': fx.add(t, S('zip', 0, .9, .7, .01, .3), .36, 0, .2); fx.add(t + .02, S('whoosh', 0, .95, 1.15, .1, .1), .55, 0, .2); fx.add(t + .05, S('gasp', pitch=1.1), .3, 0, .3); continue
    if n == 'twang': fx.add(t, S('twang', pitch=.75), .5, 0, .35); fx.add(t, S('thud', pitch=.85), .8, 0, .2); fx.add(t + .02, S('crack1', 0, .4, .8), .3, .2, .3); mu.add(t, drum(150, 34, 1.), .8, 0, .25); continue
    if n == 'reveal': [mu.add(t + .16 * i, bell(m, 1.8), .14, .1, .5) for i, m in enumerate((69, 74, 78, 81))]; fx.add(t, S('grasswalk', .1, .5, .9, .05, .2), .14); continue
    if n == 'heave': fx.add(t, S('strain' if int(t * 2) % 2 else 'grunt', 0, .5, 1.), .15, .1, .1); fx.add(t + .05, S('creaks', .3, .8, .95, .03, .2), .3, 0, .15); fx.add(t + .3, S('thump', pitch=1.), .34); mu.add(t, drum(130, 44, .4), .4); continue
    if n == 'hug': fx.add(t, S('mattress', pitch=1.15), .4); fx.add(t, S('thump', pitch=1.1), .4); continue
    std(t, n, v, p)
# air on the edge
for i in range(11): am.add(i * 3.3, far(S('wind', .3 * (i % 3), .3 * (i % 3) + 4.2, .85, .9, .9), 900), .12, .1)
# four hold: a full beat. Every hand that goes takes something of it away
drive(0., 3.4, .74, (38, 38), (1, 1), 2); mel(0., ((0, 74), (.5, 74), (1., 77), (1.5, 74), (2., 81), (2.5, 79), (3., 77)), .16, .9)
mu.add(3.75, piano(50, 2.), .2, 0, .4); mu.add(3.75, piano(56, 2.), .14, 0, .4)
drive(4.75, 7.1, .62, (38, 41), (1, 0), 2); [mu.add(7.35 + .25 * i, pluck(m, .3), .17, .2, .2) for i, m in enumerate((74, 78, 81, 78, 86, 81, 78))]
drive(9.4, 11.4, .5, (36,), (1,), 1); [mu.add(11.6 + .25 * i, pluck(m, .3), .16, .2, .2) for i, m in enumerate((72, 69, 72, 76, 72, 69, 64))]
drive(13.5, 15.6, .42, (38,), (1,), 1); [mu.add(q, bass(38, .4), .26) for q in np.arange(15.6, 18.3, .5)]; [mu.add(q, drum(110, 42, .3), .24 + .03 * i) for i, q in enumerate(np.arange(15.6, 18.3, .5))]; rise(16.4, 18.3, .2, 62)
# over the spikes: almost nothing
[mu.add(q, piano(m, 3.), .13, 0, .55) for q, m in ((21.2, 62), (21.7, 65), (22.2, 69))]; rise(22.3, 23.8, .16, 64)
# the friend at the tree
warm(23.8, ('D', 'G'), 1., .85)
drive(24.95, 28.95, .7, (43, 45, 38), (0, 0, 0), 2, bar=1.35); mel(24.95, ((0, 74), (.5, 78), (1., 81), (1.5, 83), (2., 81), (2.5, 86), (3., 83), (3.5, 88)), .2, 1.); rise(27.6, 28.95, .22, 64)
warm(29., ('G', 'D'), 1.1, .9); mu.add(30.3, piano(57, 1.8), .16, 0, .4); mu.add(31.6, bell(81, 1.4), .15, 0, .4); mu.add(31.6, gtr(50, 1.6, 2700), .2)
warm(33.0, ('G', 'A', 'D'), 1., .95); mel(33.0, ((0, 83), (.5, 86), (1., 85), (1.5, 81), (2., 86)), .19, 1.6)
finish(gm=.36)
