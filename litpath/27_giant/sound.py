#!/usr/bin/env python3
"""Sound of "2026 Broke Him": heavy stone, rain, and one short tune in minor that is hit out of the air every time he goes down and starts again every time he gets up. The last time it stays, in major."""
import os, sys; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'kit'))
from snd2 import *
def slam(t, v=1., p=1.): fx.add(t, S('boomfar', pitch=.9 * p), .95 * v, 0, .3); fx.add(t, S('thud', pitch=.8 * p), .85 * v); fx.add(t, S('slam', pitch=.75 * p), .5 * v, 0, .2); fx.add(t + .01, S('debris2', 0, 1.6, 1. * p, .003, .7), .55 * v, 0, .2); mu.add(t, drum(150, 33, .9), .75 * v)
def crk(t, v=1., i=0): fx.add(t, S('crack1' if i % 2 else 'crack2', 0, .5, .85), .5 * v, .3, .25); fx.add(t + .03, S('cracks', 0, .5, .9, .003, .2), .4 * v, .3, .25)
UPS = (62, 65, 69, 72, 74, 77)
for e in EV:
    t, n, v, p = e['t'], e['n'], e['v'], e['p']; i = int(p)
    if n == 'slam': slam(t, .85 * v); fx.add(t + .02, S('mattress', pitch=.8), .4 * v); continue
    if n == 'grind': fx.add(t, S('grind', 0, .9, .8, .05, .4), .3 * v, .3, .2); continue
    if n == 'breath': fx.add(t, S('strain', 0, .7, 1.05, .04, .3), .11 * v, -.1, .2); continue
    if n == 'giant': fx.add(t, S('boomfar', pitch=1.05), .55 * v, .3, .3); fx.add(t, S('thud', pitch=.7), .5 * v, .3, .2); fx.add(t + .02, S(f'piece{i % 4 + 1}', 0, .3, .9), .2 * v, .3, .3); mu.add(t, drum(120, 34, .5), .4 * v); continue
    if n == 'huge': fx.add(t, S('boomfar', pitch=.72), .95 * v, .1, .45); fx.add(t, S('thud', pitch=.55), .7 * v, .1, .3); fx.add(t + .05, S('rubble', 0, .9, .8, .02, .5), .3 * v, .1, .4); mu.add(t, drum(110, 28, .9), .7 * v); continue
    if n == 'crackup': crk(t, .8 * v, i); mu.add(t, bell(UPS[i], 1.6), .16 * v, .1, .45); mu.add(t, piano(UPS[i] - 12, 1.8), .16 * v, 0, .4); continue
    if n == 'raise': fx.add(t - .35, S('grind', .1, .8, .7, .1, .2), .26 * v, .3, .2); continue
    if n == 'swoop': fx.add(t - .06, S('whoosh', 0, .6, .8, .08, .2), .55 * v, .1, .2); continue
    if n == 'home': fx.add(t, S('crash', 0, 1.8, .85, .002, .8), .7, -.4, .3); slam(t, .7, 1.05); [fx.add(t + .05 + .12 * k, S('plank1' if k % 2 else 'plank2', pitch=.8 + .05 * k), .4 * .8 ** k, -.4, .2) for k in range(5)]; fx.add(t + .1, S('jarbreak', 0, .8, .9), .3, -.4, .3); continue
    if n == 'letgo': [mu.add(t + .25 * k, piano(m, 2.), .2, 0, .5) for k, m in enumerate((65, 64, 57))]; continue
    if n == 'back': fx.add(t, S('punch', pitch=.72), .95, 0, .2); fx.add(t, S('thud', pitch=.8), .6); fx.add(t + .03, S('grunt', 0, .5, .95), .2, -.1, .2); mu.add(t, drum(150, 36, .6), .6); continue
    if n == 'rainon': bed('rain', 11., 18.2, .11, 6000, 1.); fx.add(t + .1, wide(S('thunder2', 0, 3.2, .9, .05, 1.6)), .34); continue
    if n == 'grab': fx.add(t, S('clay', 0, .3, .6), .5); fx.add(t, S('piece2', 0, .4, .7), .5, 0, .2); continue
    if n == 'lift': fx.add(t, S('grind', 0, .9, .75, .08, .3), .34, .2, .2); fx.add(t + .3, S('strain', 0, 1.0, 1., .04, .3), .15, -.1, .2); continue
    if n == 'squeeze': [fx.add(t + .22 * k, S('scrape2', .1 * k, .1 * k + .25, .7, .02, .1), .2 + .04 * k, 0, .2) for k in range(4)]; fx.add(t + .15, S('strain', .3, 1.3, 1.1, .04, .3), .17, 0, .2); continue
    if n == 'crater': slam(t, 1.3, .85); fx.add(t + .02, S('debris1', 0, 2.2, .85, .003, 1.), .6, 0, .3); fx.add(t + .1, S('rubble', 0, 1.6, .85, .01, .8), .5, 0, .3); fx.add(t, wide(S('thunder1', 0, 3.4, .8, .01, 1.8)), .5); continue
    if n == 'finger': fx.add(t, S('scrape', 0, .25, 1.4, .01, .1), .2 * v, 0, .2); mu.add(t, bell(62, 1.8), .11 * v, 0, .5); continue
    if n == 'turn': fx.add(t, S('grind', .1, .7, .65, .05, .2), .4 * v, .4, .3); continue
    if n == 'cracking': [crk(t + .1 * k, .55 * v * (.8 + .06 * k), k) for k in range(5)]; continue
    if n == 'bell': [fx.add(t + 1.5 * k, S('bell', 0, 3.0, .62, .002, 1.4), .62 * .72 ** k, -.2, .5) for k in range(3)]; continue
    if n == 'crumble': fx.add(t, S('rubble', 0, 2.4, .75, .01, 1.), .8, .2, .3); fx.add(t + .15, S('debris1', 0, 2.4, .8, .01, 1.), .7, .2, .3); fx.add(t + .45, S('boomfar', pitch=.8), .9, .2, .3); fx.add(t + .5, S('crash', 0, 1.6, .7, .003, .8), .5, .2, .3); fx.add(t + .8, S('debris2', 0, 1.8, .8, .003, .9), .6, 0, .3); mu.add(t + .45, drum(140, 30, 1.), .7); continue
    if n == 'fists': fx.add(t, S('clay', 0, .2, .75), .3 * v, 0, .2); continue
    if n == 'catchit': slam(t, 1.15, .92); fx.add(t, S('clash2', 0, .6, .55, .002, .4), .16, 0, .4); fx.add(t + .02, S('grunt', 0, .6, .85), .22, 0, .2); continue
    std(t, n, v, p)
# he is down: low notes. The tune of the film (D minor), again and again
mu.add(.0, bass(26, 2.4), .4); pad(.1, 3.4, (50, 57, 62), .06, .3, 1.); mel(2.5, ((0, 62), (.5, 65), (1., 69), (1.5, 67), (2., 65)), .19, 1.4); [mu.add(q, bass(26, .4), .26) for q in (2.5, 3., 3.5, 4.)]; rise(4.25, 5.45, .3, 50)
pad(6.1, 3.7, (53, 57, 62), .07, .6, 1.); mel(6.5, ((0, 69), (.5, 67), (1., 65), (1.75, 64), (2.25, 62)), .15, 1.8); mu.add(6.1, bass(34, 1.8), .24); mu.add(8., bass(33, 1.8), .24)
drive(11., 13., .55, (26, 26), (1, 1), 1); drive(13., 16., .8, (26, 34, 36), (1, 0, 0), 2, bar=1.); mel(13.25, ((0, 62), (.25, 65), (.5, 69), (1.75, 65), (2., 69), (2.25, 72)), .15, .8)
rise(17.4, 19.9, .42, 50); pad(17.2, 2.7, (50, 53, 57), .07, .8, .3)
# alone in the rain: a slow heart
[(mu.add(q, drum(80, 40, .3), .3 * g), mu.add(q + .22, drum(74, 38, .3), .2 * g)) for q, g in ((22., .7), (23.05, .9), (24.05, 1.), (25., 1.1), (25.9, 1.2))]
mel(23.75, ((0, 62), (.5, 65), (1.25, 69), (2.25, 62), (2.75, 65), (3.25, 69), (3.75, 72)), .17, 1.8); pad(24.25, 4.2, (50, 57, 62), .06, 2., .2); rise(26.75, 28.45, .5, 50)
pad(28.6, 2.6, (54, 57, 62), .07, .5, 1.); mu.add(30.4, piano(62, 2.), .13, 0, .5)
pad(31., 2.9, (50, 51, 57), .07, .8, .2); rise(32.5, 33.95, .55, 50)
for m, g in ((26, .5), (38, .3)): mu.add(34., bass(m, 1.95), g)
pad(34., 2., (62, 66, 69, 74), .11, .08, .3); mel(34.25, ((0, 74), (.25, 78), (.5, 81), (1., 86)), .22, 1.6); [kick(34. + .5 * k, .6) for k in range(4)]
bed('wind', 0., 36., .05, 700, .8)
finish(gm=.42)
