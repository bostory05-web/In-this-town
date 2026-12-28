#!/usr/bin/env python3
"""Sound of "They All Turned Back": thousands of feet that go the wrong way; they thin out until only his own steps are left, then the march comes back with him in front."""
import os, sys; os.environ['DUR'] = '33.6'; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'kit'))
from snd2 import *
C = dict(wide=2.5, rain=5.3, bridge=9., snow=13.9, alone=18., up=21.9, run=24.4, look=29., loop=32.); BEAT = .5
def boom(t, g): fx.add(t, S('boomfar', pitch=.72), 1. * g, 0, .45); fx.add(t, S('slam', pitch=.62), .7 * g, 0, .4); mu.add(t, drum(150, 28, 1.2), 1. * g)
def march(t, d, g):
    k0 = int(np.ceil(t / BEAT - 1e-6))
    for k in range(k0, k0 + int(d / BEAT) + 1):
        q = k * BEAT
        if q > t + d - .05: break
        for j in range(5): fx.add(q + .02 * j + R.uniform(0, .02), S(f'step{(k + j) % 4 + 1}', pitch=R.uniform(.7, .92)), .27 * g, R.uniform(-.8, .8), .35)
        if k % 2 == 0: mu.add(q, drum(95, 38, .35), .4 * g, 0, .15)
def steps(t, d, g, gap=.5): [fx.add(t + gap * k, S(f'step{k % 4 + 1}', pitch=.95), g * R.uniform(.85, 1.), 0, .25) for k in range(int(d / gap) + 1) if gap * k < d]
for e in EV:
    t, n, v, p = e['t'], e['n'], e['v'], e['p']; i = int(p)
    if n == 'ram': boom(t, .85); fx.add(t, S('thud', pitch=.9), .9, 0, .2); fx.add(t, S('thud2', pitch=.8), .6, 0, .2); fx.add(t + .02, S('grunt', 0, .5, .95), .5, 0, .1); continue
    if n == 'title': continue
    if n == 'march': march(t, p, 1. * v); continue
    if n == 'river': fx.add(t, S('crowdroar', .2, 2.4, .7, .4, .7), .22, 0, .4); [mu.add(t, strings(m, 2.6, .3, .4), .08, 0, .5) for m in (45, 52, 57, 60)]; continue
    if n == 'rain': fx.add(t, S('thunder1', 0, 2.2, .9, .02, 1.2) if os.path.exists(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../audio/sfx/thunder1.flac')) else S('boomfar', pitch=.5), .4, 0, .5); continue
    if n == 'grab': fx.add(t, S('thud2', pitch=1.1), .5, 0, .1); fx.add(t, S('gasp', 0, .5, 1., .01, .2), .3); continue
    if n == 'strainy': fx.add(t, S('strain', 0, 1.0, 1., .04, .2), .32, 0, .2); rise(t, t + 1.08, .5, 48); continue
    if n == 'tear': fx.add(t, wide(S('whoosh2', 0, .5, .9, .01, .2)), .5, 0, .2); fx.add(t, S('thud', pitch=1.), .6, 0, .2); fx.add(t, S('grunt', 0, .4, 1.05), .35); mu.add(t, drum(140, 36, .8), .8); continue
    if n == 'fall': fx.add(t, wide(S('whoosh', .1, .6, .8, .01, .2)), .6, 0, .2); fx.add(t + .02, S('gasp', 0, .7, 1.1, .01, .2), .4, 0, .3); continue
    if n == 'hang': fx.add(t, S('thud2', pitch=.8), .9, 0, .3); fx.add(t + .03, S('grunt', 0, .5, 1.), .45, 0, .2); fx.add(t + .1, S('scrape', 0, .4, 1., .01, .2), .35, 0, .3); mu.add(t, drum(120, 30, 1.2), .8); continue
    if n == 'feet': [fx.add(t + .16 * k, S(f'step{k % 4 + 1}', pitch=.8), .3, (-1) ** k * .6, .3) for k in range(7)]; fx.add(t + .3, S('strain', 0, .8, .95, .05, .2), .25, 0, .3); continue
    if n == 'hand': fx.add(t, S('clay2', pitch=1.1), .5, 0, .2); [mu.add(t, piano(m, 2.), .2, 0, .5) for m in (64, 69)]; continue
    if n == 'pull': fx.add(t, S('strain', 0, .7, 1., .03, .2), .35, 0, .2); fx.add(t + .1, S('scrape', 0, .5, .9, .02, .2), .35, 0, .3); continue
    if n == 'landon': fx.add(t, S('thud', pitch=1.), .7, 0, .3); mu.add(t, drum(120, 36, .8), .6); continue
    if n == 'walk': steps(t, p, .4 * v); continue
    if n == 'pop': fx.add(t, S('clay2', pitch=1.5), .22, 0, .2); continue
    if n == 'turn': fx.add(t, S('scrape', 0, .4, 1.1, .02, .2), .3, 0, .3); [mu.add(t, piano(m, 3.), g, 0, .6) for m, g in ((45, .24), (52, .18), (60, .2))]; continue
    if n == 'leave': [fx.add(t + .5 * k, S(f'step{k % 4 + 1}', pitch=.9), .4 * .75 ** k, -.2 * k, .35) for k in range(4)]; continue
    if n == 'knees': fx.add(t, S('thud', pitch=.8), .7, 0, .4); fx.add(t, S('grunt', 0, .5, .85), .28, 0, .3); mu.add(t, drum(100, 28, 1.6), .8); mu.add(t, piano(33, 4.), .3, 0, .6); continue
    if n == 'eyes': boom(t, .5); [fx.add(t + .3 + .5 * k, drum(70, 38, .3), .35, 0, .2) for k in range(2)]; continue
    if n == 'rise': fx.add(t, S('grunt', 0, .5, .9), .3, 0, .2); fx.add(t + .1, S('scrape', 0, .4, .9, .02, .2), .3, 0, .2); mu.add(t, drum(130, 34, 1.), .8); continue
    if n == 'go': boom(t, .8); fx.add(t, wide(S('whoosh2', 0, .7, .7, .01, .4)), .5, 0, .2); continue
    if n == 'runs': [fx.add(t + .235 * k, S(f'step{k % 4 + 1}', pitch=1.02), .42, 0, .15) for k in range(int(p / .235))]; continue
    if n == 'win': boom(t, .9); fx.add(t, S('crowdroar', .2, 1.2, 1.2, .3, .8), .1, 0, .5); [mu.add(t + .1 * k, bell(m, 2.6), .13, 0, .6) for k, m in enumerate((69, 73, 76, 81, 85))]; continue
    if n == 'stop': fx.add(t - .1, S('scrape', 0, .4, 1., .02, .2), .3, 0, .3); continue
    if n == 'see': mu.add(t, piano(76, 2.5), .3, 0, .6); mu.add(t, piano(64, 2.5), .2, 0, .6); fx.add(t + .05, S('gasp', 0, .6, 1., .02, .2), .25, 0, .3); continue
    if n == 'turnall': [fx.add(t + 1.4 * (k / 24) ** .8, S(('scrape', 'step1', 'step3')[k % 3], 0, .3, R.uniform(.9, 1.2), .01, .1), .2, R.uniform(-.8, .8), .4) for k in range(24)]; march(t + .6, 1.1, .8); continue
    std(t, n, v, p)
bed('rumble', 0., 13.5, .08, 500, .6); bed('rain', C['rain'], 3.7, .13, 3000, .5) if os.path.exists(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../audio/sfx/rain.flac')) else bed('wind', C['rain'], 3.7, .1, 2500, .9)
bed('wind', C['bridge'], 4.9, .1, 900, .8); bed('wind', C['snow'], 10.5, .13, 1400, .8); bed('wind', C['run'], 9.2, .04, 800, .8)
# --- the tune: a - c - e - d, asked by the crowd in minor, answered by him in major
A_ = ((0, 69), (.5, 72), (1., 76), (1.5, 74))
drive(.0, 2.45, 1.1, (45, 41), (0, 0), 3, bar=1.); mel(.5, A_, .19, .9); drive(C['wide'], C['rain'] - .05, 1.25, (45, 41, 48, 43), (0, 0, 1, 1), 3, bar=.7); mel(C['wide'], ((0, 81), (.35, 84), (.7, 88), (1.05, 86), (1.4, 84), (1.75, 81), (2.1, 83)), .2, .9)
drive(C['rain'], C['rain'] + 1.05, 1.2, (45, 41), (0, 0), 3, bar=.52); pad(C['rain'] + 1.05, 1.3, (45, 52, 57, 60), .06, .1, .2); drive(C['rain'] + 2.36, C['bridge'] - .05, 1.3, (43, 45), (1, 0), 3, bar=.62); mel(C['rain'] + 2.4, ((0, 83), (.31, 86), (.62, 88), (.93, 91)), .18, .8)
drive(C['bridge'], 10.12, 1.35, (45, 46), (0, 1), 3, bar=.55); pad(10.7, 1.9, (40, 47, 53), .07, .2, .3); rise(11.6, 12.6, .4, 45); pad(12.7, 1.3, (41, 53, 57, 60), .08, .2, .4); mel(12.75, ((0, 72), (.4, 76), (.8, 77)), .16, 1.4)
pad(C['snow'], 2., (45, 52, 57), .05, .5, .3); mel(C['snow'] + .2, ((0, 69), (.6, 72), (1.2, 76)), .15, 1.6); mel(16.9, ((0, 74), (.6, 72)), .15, 2.); mel(18.4, ((0, 69), (.8, 72), (1.6, 68)), .16, 2.6); pad(20.4, 1.5, (33, 45, 51), .06, .5, .3)
rise(22.9, 23.5, .6, 45); drive(23.55, C['look'] - 1.45, 1.4, (45, 41, 48, 43), (0, 0, 1, 1), 3, bar=1.); mel(23.6, ((0, 81), (.5, 84), (1., 88), (1.5, 86), (2., 88), (2.5, 91), (3., 93), (3.5, 95)), .24, 1.2)
pad(27.6, 1.6, (45, 52, 57, 61, 64), .1, .05, .5); mel(27.65, ((0, 93), (.45, 88), (.9, 85)), .2, 1.6)
pad(C['look'], 1.4, (41, 53, 57), .05, .2, .3); warm(C['look'] + 1.3, ('F', 'C'), .85, .9); mel(C['look'] + 1.35, ((0, 81), (.4, 84), (.8, 88), (1.2, 91)), .2, 1.2)
drive(C['loop'], 33.55, 1.1, (45, 41), (0, 0), 3, bar=.78); mel(C['loop'], ((0, 81), (.4, 84), (.8, 88), (1.2, 86)), .18, .9); rise(32.9, 33.6, .5, 50)
finish(gm=.36)
