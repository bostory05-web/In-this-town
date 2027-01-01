#!/usr/bin/env python3
"""Sound of "Leave The Old You In 2026": a stone gate that closes bit by bit, drums that push him on, silence when he is on the floor, and a big warm tune when the gate shuts behind him."""
import os, sys; os.environ['DUR'] = '38.5'; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'kit'))
from snd2 import *
for e in EV:
    t, n, v, p = e['t'], e['n'], e['v'], e['p']; i = int(p)
    if n == 'gate': fx.add(t, wide(S('grind', 0, .6, .7, .01, .25)), .34 * v, 0, .4); fx.add(t + .02, S('boomfar', pitch=.85), .5 * v, 0, .45); fx.add(t + .42, S('slam', pitch=.75), .34 * v, 0, .45); continue
    if n == 'start': fx.add(t, S('boomfar', pitch=.95), .7, 0, .3); mu.add(t, drum(150, 36, .8), .7); fx.add(t, S('gasp', pitch=1.02), .25, 0, .2); continue
    if n == 'grab': fx.add(t - .12, S('swish', pitch=.9), .3 * v, 0, .15); fx.add(t, S('thump', pitch=R.uniform(.9, 1.08)), .75 * v, R.uniform(-.3, .3), .2); fx.add(t + .01, S('clay', 0, .15, .8), .3 * v); fx.add(t + .02, S('grunt', 0, .4, R.uniform(.8, 1.)), .14 * v, 0, .2); continue
    if n == 'fall': fx.add(t, S('thud', pitch=.85), .8 * v, 0, .25); fx.add(t, S('mattress', pitch=.9), .4 * v); fx.add(t + .02, S('grunt', 0, .5, .95), .3 * v, 0, .2); mu.add(t, drum(140, 34, .7), .6 * v); continue
    if n == 'claw': fx.add(t, S('scrape', .1, .5, .9, .02, .15), .32, 0, .25); fx.add(t, S('strain', 0, .5, 1., .03, .2), .2, 0, .2); continue
    if n == 'pull': fx.add(t, S('strain', 0, .8, .92, .04, .3), .26 * v, 0, .2); fx.add(t + .1, S('scrape2', 0, .5, .8, .04, .2), .2 * v, 0, .2); continue
    if n == 'inhale': fx.add(t, S('gasp', pitch=.95), .34, 0, .25); continue
    if n == 'burst': fx.add(t, S('boomfar', pitch=1.), .95, 0, .35); fx.add(t, S('punch', pitch=.8), .7, 0, .3); fx.add(t - .02, wide(S('whoosh', 0, .9, 1.1, .02, .4)), .55, 0, .3); fx.add(t + .03, S('grunt', 0, .5, .85), .35, 0, .3); mu.add(t, drum(160, 34, 1.), .9); continue
    if n == 'bodies': [fx.add(t + .16 * k, S('thud2' if k % 2 else 'mattress', pitch=.9 + .06 * k), .38 * .85 ** k, (-.6, .6, -.4, .5, -.7)[k], .3) for k in range(5)]; continue
    if n == 'fallin': fx.add(t - .25, wide(S('whoosh2', 0, .7, .8, .3, .05)), .5, 0, .2); continue
    if n == 'phone': fx.add(t, S('slam', pitch=.85), .9, 0, .3); fx.add(t, S('thud', pitch=.75), .9, 0, .25); fx.add(t + .01, S('debris1', 0, 1., 1.1, .003, .5), .35, 0, .3); mu.add(t, drum(150, 32, .9), .8); fx.add(t + .45, S('draw', 0, .4, 1.5), .10, .2, .3); continue
    if n == 'skid': fx.add(t, S('scrape', 0, .45, 1.15, .005, .2), .42 * v, 0, .2); continue
    if n == 'swipe': fx.add(t - .03, S('swish', pitch=1.5), .4, .2, .15); fx.add(t + .02, S('paper', .1, .22, 1.6, .005, .06), .22, .2, .15); continue
    if n == 'ping': fx.add(t, S('cork2', pitch=1.35 + .08 * i), .34, (-.4, .4, -.2, .5, 0)[i], .25); mu.add(t, bell((79, 83, 86, 88, 91)[i], 1.), .13, 0, .4); continue
    if n == 'gasp': fx.add(t, S('gasp', pitch=1.02), .42, 0, .25); mu.add(t, strings(62, .7, .02, .4), .12, 0, .4); mu.add(t, strings(63, .7, .02, .4), .1, 0, .4); continue
    if n == 'glass': fx.add(t, S('jarbreak', pitch=.8), .95, 0, .3); fx.add(t + .02, S('crash', pitch=1.1), .75, 0, .3); fx.add(t, S('punch', pitch=.8), .7, 0, .2); fx.add(t + .3, S('coinspin', 0, .9, 1.4, .05, .5), .12, .2, .4); [fx.add(t + .35 + .11 * k, S('jarbreak', .25, .5, 1.5 + .1 * k, .003, .12), .16 * .85 ** k, (-1) ** k * .5, .35) for k in range(5)]; mu.add(t, drum(160, 34, 1.), .9); continue
    if n == 'couch': fx.add(t, S('rolling', 0, .75, .75, .1, .15), .5, 0, .25); fx.add(t, S('scrape2', 0, .7, .65, .1, .15), .35, 0, .2); continue
    if n == 'bump': fx.add(t, S('thump', pitch=.8), .7, 0, .15); fx.add(t, S('woodhit', pitch=.7), .3); continue
    if n == 'sit': fx.add(t, S('mattress', pitch=.85), .8, 0, .15); fx.add(t + .06, S('creaks', 0, .4, 1.1, .02, .2), .16, 0, .2); continue
    if n == 'cloth': fx.add(t, S('flutter', 0, .7, .7, .1, .3), .3, 0, .2); fx.add(t + .1, S('paper', .1, .5, .5, .05, .2), .22, 0, .2); continue
    if n == 'slideback': fx.add(t + .1, S('rolling', 0, 1.5, .6, .4, .5), .2, 0, .25); continue
    if n == 'throw': fx.add(t, S('flutter2', 0, .6, 1., .01, .2), .5, .3, .2); fx.add(t, wide(S('whoosh2', 0, .6, 1.1, .02, .3)), .5); fx.add(t, S('grunt', 0, .4, .95), .3, 0, .2); mu.add(t, drum(150, 38, .6), .6); continue
    if n == 'kick': fx.add(t, S('punch', pitch=.75), .9, 0, .25); fx.add(t, S('woodhit', pitch=.6), .6, -.2, .2); fx.add(t + .02, wide(S('whoosh', 0, .8, .85, .05, .4)), .45); fx.add(t + .5, far(S('crash', 0, 1.2, .8, .01, .6), 1800), .4, -.7, .5); mu.add(t, drum(150, 34, .9), .85); continue
    if n == 'rise': bed('rumble', t, 3.0, .24, 700, .8); fx.add(t, S('boomroll', 0, 2.4, .75, .1, 1.2), .6, 0, .4); mu.add(t, piano(26, 3.), .5, 0, .5); mu.add(t, piano(27, 3.), .22, 0, .5); continue
    if n == 'roar': fx.add(t, wide(S('thunder1', 0, 1.3, .75, .02, .6)), .8, 0, .4); fx.add(t, S('grunt', 0, .5, .35, .01, .5), .8, 0, .5); fx.add(t + .02, S('gale', .5, 1.6, .8, .08, .6), .36, 0, .3); fx.add(t + .1, S('crowdroar', .2, 1.5, .42, .08, .7), .5, 0, .5); mu.add(t, drum(120, 26, 1.4), 1.); continue
    if n == 'breath': fx.add(t, S('strain', 0, .7, 1.05, .05, .3), .16, 0, .25); continue
    if n == 'shrink': fx.add(t, S('step1', pitch=.62), .9, 0, .3); fx.add(t, S('thud', pitch=.8 + .05 * i), .75, 0, .3); fx.add(t + .03, S('grunt', 0, .4, .5 + .17 * i, .01, .2), .3, .2, .35); fx.add(t + .02, S('whoosh2', .1, .5, .8 + .16 * i, .02, .2), .2, .2, .25); mu.add(t, drum(150, 36, .7), .8); [mu.add(t, strings(m + (0, 2, 3, 5, 7, 9)[i], .5, .01, .3), .10, 0, .35) for m in (50, 57, 62)]; continue
    if n == 'flee': [fx.add(t + .075 * k, S(f'step{k % 4 + 1}', pitch=1.75), .3 * .85 ** k, .2 + .1 * k, .3) for k in range(8)]; fx.add(t, S('gasp', pitch=1.9), .2, .2, .3); continue
    if n == 'slap': fx.add(t, S('swish', pitch=1.1), .4, 0, .15); fx.add(t + .02, S('splat', 0, .15, 1.2), .5, 0, .2); continue
    if n == 'catch': fx.add(t - .06, S('swish', pitch=1.2), .4, 0, .1); fx.add(t, S('splat', 0, .2, .95), .75 * v, 0, .2); fx.add(t, S('thump', pitch=.9), .9 * v, 0, .2); mu.add(t, drum(130, 40, .4), .5); continue
    if n == 'hit': fx.add(t, S('punch', pitch=.72), 1., 0, .3); fx.add(t, S('boomfar', pitch=.9), .9, 0, .35); fx.add(t + .03, S('grunt', 0, .5, .9), .45, 0, .3); fx.add(t + .02, wide(S('whoosh', 0, .7, 1., .02, .3)), .4); mu.add(t, drum(160, 32, 1.1), 1.); continue
    if n == 'slide': fx.add(t, S('scrape2', 0, .7, .8, .01, .4), .4, 0, .3); continue
    if n == 'fist': fx.add(t, S('clay', 0, .3, .6, .01, .1), .22, 0, .3); continue
    if n == 'up': fx.add(t, S('grasswalk', .1, .5, .7, .02, .15), .25 * v, 0, .2); fx.add(t + .3, S('step1', pitch=.75), .55 * v, 0, .3); mu.add(t + .3, drum(120, 36, .6), .55 * v); continue
    if n == 'knot': fx.add(t - .08, S('zip', 0, .15, .8, .004, .05), .3, 0, .2); fx.add(t, S('flap', 0, .3, 1.3, .003, .1), .6, 0, .2); mu.add(t, drum(140, 38, .5), .6); continue
    if n == 'slowmo': fx.add(t - .3, wide(S('whoosh', 0, 1.2, .55, .3, .5)), .45, 0, .4); continue
    if n == 'grind': fx.add(t, S('scrape', 0, .9, .9, .05, .2), .5, 0, .3); fx.add(t, wide(S('grind', 0, .9, .75, .1, .05)), .5, 0, .4); fx.add(t + .1, S('sizzle', 0, .7, 1.2, .05, .2), .18, 0, .2); continue
    if n == 'swing': fx.add(t, S('swish', pitch=.65), .55, -.2, .25); continue
    if n == 'slam': fx.add(t, S('slam', pitch=.8), 1., 0, .5); fx.add(t, S('bigdoor', pitch=.85), .9, 0, .5); fx.add(t, S('boomfar', pitch=.75), 1., 0, .5); mu.add(t, drum(150, 28, 1.5), 1.1); continue
    if n == 'pound': fx.add(t, far(S('thump', pitch=.7), 700), 1.1 * v, 0, .5); fx.add(t, far(S('doorknock', 0, .3, .55), 500), .7 * v, 0, .5); continue
    if n == 'title': [mu.add(t + .09 * k, piano(m, 2.6), .17, 0, .5) for k, m in enumerate((62, 69, 74, 78))]; continue
    std(t, n, v, p)
# the low point: his own heart
for k, q in enumerate(np.arange(24.95, 27.1, .72)): fx.add(q, drum(70, 38, .3), .5, 0, .2); fx.add(q + .2, drum(62, 36, .3), .32, 0, .2)
bed('wind', 0., 31.3, .06, 800, .75)
# --- music in D: minor while he is held, major when the gate is shut
D_ = dict(roots=(38, 34, 41, 36), minor=(1, 0, 0, 0))
for a, r in ((0., 38), (.5, 38), (1., 38), (1.5, 39), (2., 39)): mu.add(a, bass(r, .5), .42); kick(a, .6)
mel(.0, ((0, 74), (.25, 77), (.5, 74), (.75, 69)), .16, 1.1); rise(1.5, 2.68, .55, 50)
drive(3.0, 4.35, 1.0, (38,), (1,), 3, bar=1.5); mel(3.0, ((0, 81), (.25, 77), (.5, 74), (.75, 77), (1., 81)), .15, .8)
# the phone is sweet, the couch is sweeter
pad(4.7, 2.6, (66, 69, 73), .05, .6, .1); mel(4.9, ((0, 85), (.25, 81), (.5, 78), (.75, 81), (1., 85), (1.25, 88)), .09, 1., .2, bell); rise(6.55, 7.5, .5, 50)
drive(7.55, 9.05, 1.05, (38, 34), (1, 0), 3, bar=1.); mel(7.55, ((0, 74), (.25, 77), (.5, 81), (.75, 86), (1., 84)), .16, .9)
pad(9.75, 1.85, (54, 57, 61), .07, .5, .05); mel(9.9, ((0, 78), (.35, 76), (.7, 74), (1.05, 69), (1.4, 66)), .16, 1.8)
rise(11.62, 12.56, .5, 50); drive(12.6, 14.1, 1.05, (38, 34), (1, 0), 3, bar=1.); mel(12.6, ((0, 74), (.25, 77), (.5, 81), (.75, 86), (1., 89)), .16, .9)
pad(14.3, 2.6, (38, 39, 50), .09, .3, .6); pad(16.3, .7, (50, 57, 62), .05, .3, .1)
drive(19.35, 21.6, 1.1, (38, 34, 36), (1, 0, 0), 3, bar=.75); mel(19.35, ((0, 81), (.25, 84), (.5, 86), (.75, 89), (1.25, 86), (1.5, 88), (1.75, 91)), .16, .9)
pad(21.9, 1.2, (50, 57, 58), .06, .3, .3); mu.add(21.95, piano(38, 2.4), .3, 0, .5)
# up again
mel(26.5, ((0, 62), (.5, 65), (1., 69), (1.4, 74)), .24, 2.2); pad(26.9, 1.6, (50, 57, 62), .07, 1.2, .05); rise(27.4, 28.5, .9, 50)
drive(28.5, 30.2, 1.6, (38, 34), (1, 0), 3, bar=1.); mel(28.5, ((0, 86), (.25, 89), (.5, 93), (.75, 89), (1., 86), (1.25, 89), (1.5, 93)), .24, .9)
pad(30.2, 1.08, (62, 69, 74), .08, .8, .03)
# quiet, then morning
pad(33.2, 1.5, (50, 57, 62, 66), .07, 1.2, .1); mel(33.3, ((0, 69), (.4, 74), (.8, 78), (1.15, 81)), .2, 2.2); rise(34.2, 34.74, .4, 54)
drive(34.75, 38.5, 1.45, (38, 43, 47, 45), (0, 0, 1, 0), 3, bar=1.); warm(34.75, ('D', 'G', 'D', 'A'), 1., 1.3); mel(34.75, ((0, 86), (.5, 90), (1., 93), (1.5, 91), (1.75, 90), (2., 86), (2.5, 88), (3., 90), (3.5, 93)), .29, 1.6)
finish(gm=.44)
