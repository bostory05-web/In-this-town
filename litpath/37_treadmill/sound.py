#!/usr/bin/env python3
"""Sound of "They Walked For A Year And Never Moved": a thousand feet on a belt. The belt's hum and the march are the music; when he pulls the lever everything stops for one second."""
import os, sys; os.environ['DUR'] = '32.2'; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'kit'))
from snd2 import *
C = dict(line=1.3, street=3.6, wide=6.2, crack=8.8, off=11.6, rev=14., back=17.6, run=20.8, jump=24.8, stop=26.8, open=29.); BEAT = 1.44 / 2.2 / 2 * 1.0
def boom(t, g): fx.add(t, S('boomfar', pitch=.72), 1.0 * g, 0, .45); fx.add(t, S('slam', pitch=.62), .8 * g, 0, .4); mu.add(t, drum(150, 28, 1.2), 1. * g)
def march(t, d, g):
    k0 = int(np.ceil(t / BEAT - 1e-6))
    for k in range(k0, k0 + int(d / BEAT) + 1):
        q = k * BEAT
        if q > t + d - .05: break
        a = 1. if k % 2 == 0 else .7
        for j in range(4): fx.add(q + .012 * j + R.uniform(0, .012), S(f'step{(k + j) % 4 + 1}', pitch=R.uniform(.72, .9)), .16 * g * a, R.uniform(-.7, .7), .35)
        if k % 2 == 0: mu.add(q, drum(95, 38, .35), .42 * g, 0, .15)
def clack(t, g): fx.add(t, S('bigdoor', 0, .5, 1.25, .003, .3), .3 * g, R.uniform(-.6, .6), .4); fx.add(t, S('clash1', 0, .4, .7, .002, .2), .16 * g, 0, .4); mu.add(t, drum(130, 34, .5), .4 * g, 0, .2)
for e in EV:
    t, n, v, p = e['t'], e['n'], e['v'], e['p']; i = int(p)
    if n == 'swing0': fx.add(0., S('whoosh', .1, .5, 1.1, .004, .1), .5, .3, .1); fx.add(0., S('grind', 0, .22, 1.3, .004, .05), .4, .3); [mu.add(0, strings(m, .3, .02, .1), .16, 0, .3) for m in (50, 53, 56)]; continue
    if n == 'clamp': boom(t, .95); fx.add(t, S('bigdoor', 0, .8, 1.15, .003, .4), .7, 0, .3); fx.add(t, S('clash1', pitch=.6), .4, 0, .3); fx.add(t + .04, S('grunt', 0, .5, .85), .3); continue
    if n == 'release': fx.add(t, S('grind', 0, .45, 1.1, .02, .2), .3, .3, .2); continue
    if n == 'arms': [clack(t + .35 + .625 * k + .1 * j, .75 - .15 * j) for k in range(4) for j in range(3) if .35 + .625 * k + .1 * j < p]; continue
    if n == 'march': march(t, p, .95 * v); continue
    if n == 'gold': [mu.add(t + .5, strings(m, 2.1, .5, .5), .085, 0, .5) for m in (50, 57, 62, 66, 69)]; mu.add(t + .9, piano(78, 2.), .2, .3, .6); continue
    if n == 'crk': fx.add(t, S('crack1' if i else 'crack2', 0, .5, 1.05), .75 * v, 0, .2); fx.add(t, S('clay', 0, .25, .9), .4 * v); (fx.add(t, S('jarbreak', 0, .8, .9, .003, .4), .4, 0, .2) if i else None); mu.add(t, drum(140, 40, .5), .5 * v); mu.add(t, piano(40, 1.8), .24 * v, 0, .5); mu.add(t, piano(41, 1.8), .18 * v, 0, .5); continue
    if n == 'tear': fx.add(t, S('jarbreak', 0, .4, .8, .003, .3), .3, 0, .3); fx.add(t, wide(S('whoosh2', 0, .5, .9, .01, .2)), .35); fx.add(t + .3, S('gasp', 0, .8, .8, .02, .3), .4, 0, .2); mu.add(t, drum(140, 34, .8), .6); continue
    if n == 'maskl': fx.add(t + .05, S('clay2', pitch=.9), .5, 0, .4); fx.add(t + .2, S('clay', 0, .2, 1.1), .2, 0, .4); continue
    if n == 'reveal': fx.add(t, wide(S('whoosh', 0, 2., .5, .3, .9)), .3, 0, .3); [boom(t + q, g) for q, g in ((1.0, .5), (1.9, .85))]; [mu.add(t + 1.9, piano(m, 3.), .28, 0, .55) for m in (26, 38, 45, 51)]; [mu.add(t, strings(m, 2.2, 1.6, .3), .08, 0, .5) for m in (38, 50, 56)]; [fx.add(t + .5 + .4 * k, S('clash2', 0, .3, .6, .003, .2), .13, (-1) ** k * .5, .5) for k in range(7)]; continue
    if n == 'machine': fx.add(t, S('grind', 0, .9, .75, .1, .3), .3, .3, .2); [fx.add(t + .5 * k, S('clash2', 0, .3, .6, .003, .2), .1, .4, .4) for k in range(5)]; continue
    if n == 'grab': fx.add(t, S('thud2', pitch=1.), .5); fx.add(t, S('clay2', pitch=1.), .3); continue
    if n == 'strain': fx.add(t, S('strain', 0, 1.3, .9, .05, .2), .4); fx.add(t + .1, S('creaks', .2, 1.4, .9, .05, .1), .4); rise(t - .1, t + 1.38, .8, 45); continue
    if n == 'smash': boom(t, .9); fx.add(t, S('jarbreak', 0, .9, .8, .003, .5), .6, 0, .3); fx.add(t, S('crack1', 0, .5, .9), .5); fx.add(t + .02, S('grunt', 0, .5, .95), .4); [fx.add(t + .3 + .08 * k, S(f'piece{k % 4 + 1}', 0, .3, 1.2), .25 * .8 ** k, .2, .3) for k in range(6)]; continue
    if n == 'run': [fx.add(t + .235 * k * (1 - .008 * k), S(f'step{k % 4 + 1}', pitch=1.02), .42, 0, .15) for k in range(18)]; march(t, p, .4); fx.add(t, S('gasp', 0, .6, 1.1, .02, .2), .2); continue
    if n == 'duck': fx.add(t - .12, wide(S('whoosh2', 0, .5, 1., .01, .2)), .5, 0, .1); fx.add(t + .12, S('clash1', 0, .4, .8, .002, .2), .25, .3, .3); continue
    if n == 'jump': fx.add(t, S('grunt', 0, .5, 1.05), .4); fx.add(t, wide(S('whoosh2', 0, .8, .7, .02, .4)), .5, 0, .2); [mu.add(t, strings(m, 1.05, .05, .1), .09, 0, .5) for m in (57, 62, 66, 69)]; continue
    if n == 'land': fx.add(t, S('thud', pitch=.85), 1., 0, .3); fx.add(t, S('scrape', 0, .4, 1., .01, .2), .4, 0, .2); mu.add(t, drum(130, 28, 1.2), .9); continue
    if n == 'lever': fx.add(t - .05, S('creaks', .2, .4, 1.2, .01, .05), .4); fx.add(t + .1, S('bigdoor', 0, .6, 1.4, .003, .3), .6, 0, .3); fx.add(t + .1, S('clash1', pitch=.8), .35, 0, .3); continue
    if n == 'halt': boom(t, 1.); fx.add(t, S('grind', 0, .9, .6, .01, .5), .6, 0, .4); fx.add(t + .05, S('scrape2', 0, .7, .7, .01, .4), .4, 0, .4); continue
    if n == 'masks': [fx.add(t + .3 + 1.2 * (k / 30), S(('clay', 'clay2', 'piece1', 'piece3')[k % 4], 0, .25, R.uniform(.85, 1.25)), .26, R.uniform(-.85, .85), .4) for k in range(30)]; continue
    if n == 'doors': fx.add(t + .1, S('bigdoor', 0, 1.2, .8, .01, .6), .5, 0, .5); boom(t + .12, .55); continue
    if n == 'walk': [fx.add(t + .48 * k + .02 * j, S(f'step{(k + j) % 4 + 1}', pitch=1.), .15, R.uniform(-.5, .5), .3) for k in range(6) for j in range(3)]; continue
    std(t, n, v, p)
bed('rolling', 0., C['stop'] + .75, .09, 700, .6); bed('rumble', C['rev'], 3.6, .12, 500, .8)
drive(1.4, C['street'], .8, (38,), (1,), 1, bar=2.2); drive(C['street'], C['wide'], 1., (38, 34), (1, 0), 2, bar=2.2); mel(C['street'] + .2, ((0, 74), (.65, 77), (1.31, 76), (1.96, 69), (2.4, 74)), .17, 1.3)
drive(C['wide'], C['crack'], 1.1, (34, 36), (0, 0), 2, bar=1.3); pad(C['crack'], 2.7, (38, 50, 53), .07, .4, .4); mel(C['off'] + 1.5, ((0, 69), (.5, 65)), .15, 2.)
pad(C['back'], 1., (38, 45, 51), .07, .2, .3); drive(C['run'], C['jump'], 1.3, (38, 34, 41, 36), (1, 0, 0, 0), 3, bar=1.0); mel(C['run'] + .1, ((0, 74), (.5, 77), (1., 79), (1.5, 81), (2., 82), (2.5, 84), (3., 86), (3.5, 88)), .18, 1.); rise(C['jump'] - .8, C['jump'], .8, 53)
mel(C['stop'] + 1.6, ((0, 65), (.35, 69)), .16, 2.)
drive(C['open'] + .12, 32.2 - .1, 1.15, (41, 36, 38, 34), (0, 0, 1, 0), 3, bar=.77); warm(C['open'] + .12, ('F', 'C', 'Dm', 'F'), .77, .8); mel(C['open'] + .2, ((0, 77), (.38, 81), (.77, 84), (1.15, 86), (1.54, 89), (2.3, 88), (2.6, 89)), .2, 1.6)
finish(gm=.44)
