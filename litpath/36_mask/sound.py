#!/usr/bin/env python3
"""Sound of "Everyone Wore The Same Mask Into 2027": a press, a thousand feet in step, one lamp that is always broken. The march is the music until he takes the mask off; then it stops."""
import os, sys; os.environ['DUR'] = '38.0'; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'kit'))
from snd2 import *
C = dict(shop=0, road=3.0, l1=6.4, l2=9.2, crack=11.9, l3=14.3, rip=16.9, up=19.0, push=23.2, rise=26.6, climb=28.4, high=30.4, top=32.2, fall=34.2, end=36.2)
def boom(t, g): fx.add(t, S('boomfar', pitch=.72), 1.0 * g, 0, .45); fx.add(t, S('slam', pitch=.62), .8 * g, 0, .4); mu.add(t, drum(150, 28, 1.2), 1. * g)
def horn(t, d, g): [mu.add(t, strings(m, d, .03, .35), g, 0, .45) for m in (53, 56, 59, 65)]; mu.add(t, bass(41, d), g * 1.6, 0, .1)
def march(t, d, g):
    """many feet, one step: heavy left, lighter right, with the row behind a little late"""
    for k, q in enumerate(np.arange(0, d - .05, .5)):
        a = 1. if k % 2 == 0 else .72
        for j in range(5): fx.add(t + q + .012 * j + R.uniform(0, .012), S(f'step{(k + j) % 4 + 1}', pitch=R.uniform(.72, .9)), .17 * g * a, R.uniform(-.7, .7), .35)
        fx.add(t + q, S('boots', .1 * (k % 3), .1 * (k % 3) + .3, .8, .005, .15), .22 * g * a, 0, .3); mu.add(t + q, drum(95, 38, .35), .42 * g * a, 0, .15)
def lamp(t, i):
    """the broken lamp: the same three clicks and one bent note every time"""
    [fx.add(t + q, S('clash3', 0, .12, 1.25, .002, .08), .15, -.3, .3) for q in (0, .11, .3)]; mu.add(t, piano(80, 2.2), .15 + .04 * i, -.3, .6); mu.add(t + .01, piano(74, 2.2), .11 + .03 * i, -.3, .6)
for e in EV:
    t, n, v, p = e['t'], e['n'], e['v'], e['p']; i = int(p)
    if n == 'horn0': horn(0., .9, .13); fx.add(0., S('whoosh', .1, .5, 1.1, .004, .1), .5, .3, .1); fx.add(0., S('grind', 0, .22, 1.3, .004, .05), .4, .3); continue
    if n == 'clamp': boom(t, .95); fx.add(t, S('bigdoor', 0, .8, 1.15, .003, .4), .7, 0, .3); fx.add(t, S('clash1', pitch=.6), .45, 0, .3); fx.add(t + .04, S('grunt', 0, .5, .85), .28); [fx.add(t + .16 + .07 * k, S('sizzle', .1 * k, .1 * k + .1, 1.3, .004, .06), .12) for k in range(5)]; continue
    if n == 'release': fx.add(t, S('grind', 0, .45, 1.1, .02, .2), .34, .3, .2); fx.add(t, S('clash2', pitch=.7), .22, .3, .3); continue
    if n == 'ignite': [fx.add(t + q, S('clash3', 0, .1, 1.6, .002, .06), .12) for q in (0, .07, .15)]; [mu.add(t + .15, strings(m, 1.4, .1, .5), .07, 0, .5) for m in (62, 66, 69, 74)]; mu.add(t + .15, piano(74, 2.), .22, 0, .5); mu.add(t + .15, piano(66, 2.), .16, 0, .5); continue
    if n == 'mach': fx.add(t, S('bigdoor', 0, .7, 1.1, .003, .4), .32 * v, -.5, .5); mu.add(t, drum(130, 34, .6), .4 * v, -.3, .3); continue
    if n == 'march': march(t, p, .95 * v); continue
    if n == 'gold': [mu.add(t, strings(m, 3.2, .4, .8), .075, 0, .5) for m in (50, 57, 62, 66, 69)]; boom(t, .4); continue
    if n == 'lampt': lamp(t, i); (mu.add(t, piano(38, 2.), .3, 0, .5) if i == 2 else None); continue
    if n == 'crk': fx.add(t, S('crack1' if i else 'crack2', 0, .5, 1.05), .75 * v, 0, .2); fx.add(t, S('clay', 0, .25, .9), .4 * v); (fx.add(t, S('jarbreak', 0, .8, .9, .003, .4), .4, 0, .2) if i else None); mu.add(t, drum(140, 40, .5), .5 * v); mu.add(t, piano(40, 1.8), .24 * v, 0, .5); mu.add(t, piano(41, 1.8), .18 * v, 0, .5); continue
    if n == 'shardl': [fx.add(t + .07 * k, S(f'piece{k % 4 + 1}', 0, .3, 1.4), .3 * .7 ** k, .2, .3) for k in range(4)]; continue
    if n == 'handl': fx.add(t, S('swish', pitch=.85), .14); fx.add(t + .45, S('gasp', 0, .6, .85, .02, .2), .22); continue
    if n == 'pull': fx.add(t, S('strain', 0, .5, .95, .03, .1), .24); fx.add(t, S('creaks', .2, .68, 1.05, .02, .05), .36); rise(t - .1, t + .46, .6, 50); continue
    if n == 'tear': boom(t, .7); fx.add(t, S('jarbreak', 0, .6, .75, .003, .3), .4, 0, .3); fx.add(t, wide(S('whoosh2', 0, .5, .9, .01, .2)), .4); fx.add(t + .35, S('gasp', 0, .8, .8, .02, .3), .3, 0, .2); continue
    if n == 'maskl': fx.add(t, S('clay2', pitch=.9), .45, 0, .4); fx.add(t + .12, S('clay', 0, .2, 1.1), .2, 0, .4); continue
    if n == 'lift': fx.add(t, wide(S('whoosh', 0, 2., .5, .3, .9)), .34, 0, .3); [mu.add(t, strings(m, 2.2, 1.6, .3), .09, 0, .5) for m in (38, 50, 53, 57)]; continue
    if n == 'circle': boom(t, .85); [mu.add(t, piano(m, 3.4), .26, 0, .55) for m in (26, 38, 45, 53)]; lamp(t + .9, 2); continue
    if n == 'bump': fx.add(t, S('thud2', pitch=.9), .7 * v, .1, .2); fx.add(t, S('punch', pitch=.8), .4 * v, .1, .2); fx.add(t + .02, S('grunt', 0, .45, .95), .22 * v); mu.add(t, drum(150, 36, .7), .6 * v); continue
    if n == 'body': fx.add(t, S('thud', pitch=.8), 1., 0, .3); fx.add(t, S('splash2', 0, .5, 1.1), .24, 0, .3); mu.add(t, drum(130, 28, 1.2), .9); [mu.add(t, piano(m, 3.), .28, 0, .5) for m in (33, 45, 48)]; continue
    if n == 'getup': fx.add(t - .3, S('gasp', 0, .7, .8, .03, .2), .22, 0, .2); fx.add(t, S('step1', pitch=.8), .5, 0, .2); [mu.add(t, strings(m, 1.4, .5, .3), .09, 0, .5) for m in (50, 57, 62, 65)]; continue
    if n == 'step': fx.add(t, S(f'step{i % 4 + 1}', pitch=.88), .5 * v, 0, .12); fx.add(t + .02, S(f'piece{i % 4 + 1}', 0, .2, 1.2), .14 * v); continue
    if n == 'slipd': fx.add(t, S('scrape', 0, .5, 1., .01, .2), .6, 0, .2); [fx.add(t + .1 + .09 * k, S(f'piece{k % 4 + 1}', 0, .3, R.uniform(.8, 1.2)), .3 * .85 ** k, R.uniform(-.4, .4), .35) for k in range(8)]; fx.add(t + .04, S('grunt', 0, .5, .9), .26); mu.add(t, drum(140, 34, .7), .7); continue
    if n == 'dawn': boom(t, .6); [mu.add(t, strings(m, 2.3, .15, .7), .10, 0, .5) for m in (41, 53, 60, 65, 69, 72)]; continue
    if n == 'mask1': fx.add(t, S('clay2', pitch=1.), .3, 0, .2); fx.add(t + .5, S('clay', 0, .3, .9), .6, 0, .35); fx.add(t + .5, S('jarbreak', 0, .5, 1., .003, .3), .25, 0, .3); continue
    if n == 'masks': [fx.add(t + 1.35 * (k / 34) ** .7, S(('clay', 'clay2', 'piece1', 'piece3')[k % 4], 0, .25, R.uniform(.85, 1.25)), .24, R.uniform(-.85, .85), .4) for k in range(34)]; continue
    if n == 'home': [fx.add(t + .27 * k, S(f'step{k % 4 + 1}', pitch=1.), .16, R.uniform(-.5, .5), .3) for k in range(6)]; continue
    std(t, n, v, p)
bed('rolling', 0., 3., .10, 900, .6); bed('rain', C['l3'], 6., .13, 6000, 1.); bed('wind', C['l2'], 2.7, .07, 1200, .9); bed('wind', C['climb'], 3.8, .17, 1600, 1.); bed('wind', C['top'], 5.8, .05, 1200, .9)
# --- music: march in D minor that never changes; silence with the mask off; then the climb, and F major at sunrise
drive(.95, 3.0, .7, (38,), (1,), 1, bar=2.05); drive(3.0, 6.4, 1., (38, 34), (1, 0), 2, bar=1.7); mel(3.2, ((0, 74), (.75, 77), (1.5, 76), (2.25, 69)), .16, 1.3)
for a in ('l1', 'l2'): drive(C[a], C[a] + 2.65, .9, (38,), (1,), 2, bar=2.7); mel(C[a] + .1, ((0, 74), (.75, 77)), .15, 1.3)
pad(C['crack'], 2.3, (38, 50, 53), .07, .4, .4); pad(C['l3'], 2.5, (38, 45, 50, 56), .07, .6, .3)
pad(C['up'] + 2.2, 1.9, (38, 45, 53), .07, .2, .5); drive(C['push'], C['push'] + 1.15, 1.2, (38,), (1,), 3, bar=1.2)
pad(C['push'] + 1.9, 1.7, (45, 48, 52), .05, .5, .5); mel(C['push'] + 2.3, ((0, 69), (.55, 72)), .16, 2.)
drive(C['rise'] + .7, C['climb'], 1., (38, 34), (1, 0), 2, bar=.55); drive(C['climb'], C['climb'] + .95, 1.25, (34,), (0,), 3, bar=.95); drive(C['climb'] + 1.4, C['top'] - .1, 1.3, (36, 38, 34, 36), (0, 1, 0, 0), 3, bar=.6); mel(C['climb'] + 1.5, ((0, 74), (.3, 77), (.6, 79), (1., 81), (1.4, 84), (1.8, 86)), .18, 1.); rise(C['high'] + .9, C['top'] - .05, .9, 53)
warm(C['top'], ('F', 'C', 'Dm'), .66, .9); mel(C['top'] + .1, ((0, 77), (.33, 81), (.66, 84), (1.2, 89)), .21, 2.)
pad(C['fall'], .4, (57, 65), .04, .2, .2); drive(C['fall'] + .92, 38 - .12, 1.1, (34, 36, 41, 41), (0, 0, 0, 0), 3, bar=.72); mel(C['fall'] + 1., ((0, 81), (.36, 84), (.72, 86), (1.1, 89), (1.8, 88), (2.2, 86), (2.5, 84)), .18, 1.3)
finish(gm=.44)
