#!/usr/bin/env python3
"""Sound of "Who Is Green?": heavy gloves, bodies on a wooden ring, a hall that reacts, a bell for every count, and one heart that goes on."""
import os, sys; os.environ['DUR'] = '34.5'; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'kit'))
from snd2 import *
def crowd(t, a, b, g, n='crowdroar', p=1., fi=.1, fo=.8): am.add(t, wide(S(n, a, b, p, fi, fo)), g, 0, .2)
for e in EV:
    t, n, v, p = e['t'], e['n'], e['v'], e['p']; i = int(p)
    if n == 'blow': fx.add(t, S('punch', pitch=.72), 1. * v, 0, .25); fx.add(t, S('boomfar', pitch=.95), .85 * v, 0, .35); fx.add(t, S('thump', pitch=.75), .7 * v, 0, .2); fx.add(t + .02, S('grunt', 0, .5, .95), .32, -.2, .2); fx.add(t + .02, wide(S('whoosh', 0, .8, 1.05, .02, .4)), .4 * v); mu.add(t, drum(160, 32, 1.), .95 * v); crowd(t + .08, 0, 1.6, .42 * v, 'crowdaww', .95, .05, .7); continue
    if n == 'body': fx.add(t, S('thud', pitch=.8), .9 * v, -.2, .3); fx.add(t, S('mattress', pitch=.85), .55 * v, -.2, .2); fx.add(t, S('plank1', pitch=.6), .35 * v, -.2, .3); mu.add(t, drum(130, 34, .7), .55 * v); continue
    if n == 'getup': fx.add(t, S('strain', 0, .8, .95, .04, .3), .26, -.1, .2); fx.add(t + .35, S('scrape2', 0, .4, .8, .04, .2), .16); fx.add(t + .7, S('step1', pitch=.8), .55, 0, .2); mu.add(t + .7, drum(120, 38, .5), .5); continue
    if n == 'count':
        fx.add(t, S('bell', 0, 1.1, (1. if i < 9 else 1.12 if i == 9 else .84), .002, .6), .28 if i < 10 else .40, 0, .3); fx.add(t, S('woodhit', pitch=.8), .5, 0, .25); mu.add(t, drum(140, 42, .4), .5); continue
    if n == 'out': fx.add(t + .05, S('bell', 0, 1., .84, .002, .6), .24, 0, .3); continue
    if n == 'wind': fx.add(t, S('strain', 0, .5, .55, .05, .15), .34, .2, .25); fx.add(t + .1, wide(S('whoosh2', 0, .5, .65, .2, .05)), .32); continue
    if n == 'miss': fx.add(t - .1, wide(S('whoosh', 0, .8, .8, .05, .3)), .75, 0, .2); crowd(t + .1, .5, 1.6, .22, 'crowdroar', 1.08, .15, .6); continue
    if n == 'jab': fx.add(t, S('punch', pitch=R.uniform(1.05, 1.2)), .55 * v, .1, .15); fx.add(t, S('thump', pitch=1.1), .35 * v, .1, .1); continue
    if n == 'hammer': fx.add(t, S('slam', pitch=.6), 1., 0, .45); fx.add(t, S('boomfar', pitch=.72), 1.05, 0, .45); fx.add(t + .02, S('crash', 0, 1., .7, .003, .5), .35, 0, .3); fx.add(t + .05, S('grunt', 0, .5, .9), .3, 0, .2); mu.add(t, drum(140, 26, 1.4), 1.1); crowd(t + .1, 0, 1.8, .5, 'crowdaww', .9, .05, .7); continue
    if n == 'rush': [fx.add(t + .13 * k, S(f'step{k % 4 + 1}', pitch=1.05), .45, 0, .2) for k in range(5)]; continue
    if n == 'back': fx.add(t, S('gasp', pitch=.6), .5, .3, .3); fx.add(t + .3, S('step1', pitch=.6), .6, .3, .3); continue
    if n == 'upper': fx.add(t, S('punch', pitch=.68), 1.15, 0, .3); fx.add(t, S('boomfar', pitch=.9), 1.05, 0, .4); fx.add(t, S('slam', pitch=.8), .6, 0, .4); fx.add(t + .04, S('grunt', 0, .6, .5), .6, .3, .4); fx.add(t + .05, wide(S('whoosh', 0, 1.2, .6, .05, .5)), .55); mu.add(t, drum(160, 30, 1.2), 1.1); crowd(t + .2, 1., 5.6, .50, 'crowdroar', 1., .5, 1.6); continue
    if n == 'giant': fx.add(t, S('slam', pitch=.5), 1.1, .2, .5); fx.add(t, S('boomfar', pitch=.66), 1.1, .2, .5); fx.add(t + .02, S('rubble', 0, 1.1, .7, .01, .6), .3, .2, .3); mu.add(t, drum(140, 25, 1.5), 1.1); crowd(t + .15, 0, 4.4, .62, 'goalcrowd', 1., .1, 1.8); continue
    if n == 'title': [mu.add(t + .09 * k, piano(m, 2.6), .17, 0, .5) for k, m in enumerate((65, 69, 72, 77))]; continue
    if n == 'raise': fx.add(t, S('swish', pitch=.85), .3, 0, .2); continue
    if n == 'punchcam': fx.add(t - .1, wide(S('whoosh2', 0, .5, 1., .02, .05)), .7); mu.add(t, drum(150, 32, .6), .9); continue
    std(t, n, v, p)
bed('maracana', 0., 23.3, .15, 2600, .9); bed('maracana', 23.3, 5., .05, 900, .9); bed('maracana', 28.4, 6.1, .20, 4200, 1.)
for k, q in enumerate(np.arange(1.05, 1.9, .4)): fx.add(q, drum(70, 38, .3), .4, 0, .2)
for k, q in enumerate(np.arange(24.0, 26.5, .68)): fx.add(q, drum(70, 38, .3), .62, 0, .2); fx.add(q + .19, drum(62, 36, .3), .42, 0, .2)
# --- music: D minor, F major when he wins
pad(1., 1.7, (50, 57, 62), .06, .5, .3); rise(2.1, 2.72, .5, 50)
drive(2.75, 5.95, 1.05, (38, 34), (1, 0), 2, bar=1.6); mel(2.75, ((0, 74), (.4, 77), (.8, 81), (1.6, 79), (2.0, 77), (2.4, 74)), .16, 1.1); rise(5.95, 6.55, .6, 50)
pad(6.65, 1.7, (50, 57, 62), .06, .3, .3); mel(7.4, ((0, 62), (.35, 65), (.7, 69)), .18, 1.6)
drive(8.6, 11.0, 1.2, (38, 34, 41), (1, 0, 0), 3, bar=.8); mel(8.6, ((0, 81), (.2, 84), (.4, 86), (.8, 84), (1.2, 81), (1.6, 86), (2., 89)), .17, .8)
pad(11.7, 1.7, (50, 57, 62), .06, .3, .3); mel(12.6, ((0, 62), (.35, 65), (.7, 69)), .18, 1.6)
drive(13.6, 16.5, 1.15, (41, 36, 38, 34), (0, 0, 1, 0), 3, bar=.73); mel(13.6, ((0, 84), (.36, 86), (.73, 89), (1.1, 86), (1.46, 84), (1.83, 89), (2.1, 91), (2.4, 93)), .16, .9)
pad(17.1, 2., (50, 57, 62), .06, .3, .3); mel(18.05, ((0, 62), (.4, 65), (.8, 69), (1.1, 74)), .2, 1.6)
drive(19.3, 23.1, 1.25, (38, 36, 34, 36), (1, 0, 0, 0), 3, bar=.95); mel(20.5, ((0, 74), (.35, 77), (.7, 81)), .18, 1.); mel(22.2, ((0, 77), (.3, 81), (.6, 86)), .2, 1.)
mu.add(23.9, piano(38, 2.6), .3, 0, .5); mel(25.2, ((0, 62), (.45, 65), (.9, 69), (1.3, 74), (1.65, 77)), .26, 2.2); pad(25.2, 1.7, (50, 57, 62), .07, 1.3, .05)
drive(26.9, 28.1, 1.2, (38, 34), (1, 0), 3, bar=.6); rise(27.4, 28.38, .9, 50)
pad(28.45, .95, (53, 60, 65, 69), .10, .7, .03)
drive(29.42, 34.2, 1.3, (41, 36, 38, 34), (0, 0, 1, 0), 3, bar=.84); mel(29.42, ((0, 89), (.42, 93), (.84, 96), (1.26, 93), (1.68, 91), (2.1, 93), (2.52, 89), (2.94, 91), (3.36, 93), (3.78, 96), (4.2, 93)), .25, 1.3); warm(29.42, ('F', 'C', 'Dm', 'F', 'C'), .84, 1.)
finish(gm=.44)
