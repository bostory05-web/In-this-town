#!/usr/bin/env python3
"""Sound of "He Carried 2026 Into 2027": stone that grinds, a chain that never rests - and the silence when he opens his hand."""
import os, sys; os.environ['DUR'] = '30.0'; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'kit'))
from snd2 import *
def boom(t, g, p=.72): fx.add(t, S('boomfar', pitch=p), 1. * g, 0, .45); fx.add(t, S('slam', pitch=.6), .7 * g, 0, .4); mu.add(t, drum(140, 28, 1.3), 1. * g)
def rattle(t, n, g, gap=.045):
    for k in range(n): fx.add(t + gap * k + R.uniform(0, .015), S(('clash1', 'clash2')[k % 2], 0, .16, R.uniform(1.25, 1.7), .002, .08), g * R.uniform(.5, 1.), R.uniform(-.4, .4), .25)
for e in EV:
    t, n, v, p = e['t'], e['n'], e['v'], e['p']; i = int(p)
    if n == 'snap': rattle(t, 5, .32, .03); fx.add(t, S('clash1', 0, .6, .55, .002, .3), .55, 0, .3); fx.add(t, S('grunt', 0, .5, 1.), .5, 0, .1); boom(t, .7); continue
    if n == 'drag':
        k = 0
        while k * .43 < p - .1:
            q = t + k * .43; fx.add(q, S('grind', .1 + .1 * (k % 3), .42, R.uniform(.55, .68), .05, .14), .34 * v, 0, .3); fx.add(q + .05, S(f'step{k % 4 + 1}', pitch=.8), .42 * v, 0, .2); rattle(q + .1, 2, .09 * v, .07); k += 1
        continue
    if n == 'strainy': fx.add(t, S('strain', 0, 1., .95, .05, .25), .3, 0, .2); continue
    if n in ('gatec', 'gateg'): fx.add(t, S('bigdoor', 0, .9, .75, .02, .5), .32 if n == 'gatec' else .5, 0, .55); continue
    if n == 'fallin': fx.add(t, wide(S('whoosh2', 0, .5, 1.05, .15, .08)), .38, 0, .2); continue
    if n == 'thump': boom(t, .72 * v, (.7, .78, .66)[i]); rattle(t, 6, .22 * v, .03); fx.add(t + .03, S('grunt', 0, .5, .95), .42, 0, .15); fx.add(t + .05, S('debris1', 0, .7, .9, .003, .4), .22 * v, 0, .3); continue
    if n == 'knee': fx.add(t + .08, S('thud', pitch=.95), .6, 0, .2); fx.add(t + .25, S('breath', 0, .7, .9, .03, .2) if os.path.exists(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../audio/sfx/breath.flac')) else S('gasp', 0, .6, .8, .03, .2), .25, 0, .1); continue
    if n == 'clang': boom(t, 1.); fx.add(t, S('bigdoor', 0, 1.4, .6, .002, .9), .9, 0, .5); fx.add(t, S('clash1', 0, .8, .45, .002, .5), .6, 0, .5); rattle(t, 8, .28, .03); fx.add(t + .02, S('grunt', 0, .5, 1.05), .5); continue
    if n == 'tug': fx.add(t, S('strain', 0, .7, 1.05, .04, .2), .34, 0, .15); rattle(t + .1, 5, .16); fx.add(t + .1, S('scrape', 0, .4, .9, .02, .2), .3, 0, .2); mu.add(t, drum(90, 34, .6), .6); continue
    if n == 'say': [mu.add(t, piano(m, 3.), g, 0, .6) for m, g in ((40, .24), (47, .18), (55, .18))]; continue
    if n == 'see': [mu.add(t + .32 * k, piano(m, 2.6), .22, 0, .6) for k, m in enumerate((64, 67, 71))]; rattle(t + .2, 3, .07, .16); continue
    if n == 'breathe': fx.add(t, S('gasp', 0, .5, .9, .05, .15), .25, 0, .1); continue
    if n == 'open': mu.add(t, drum(120, 32, 1.4), .9); [mu.add(t + .05 * k, bell(m, 3.), .15, 0, .6) for k, m in enumerate((76, 80, 83, 88))]; fx.add(t, S('gasp', 0, .6, 1.05, .01, .3), .3); continue
    if n == 'whip': rattle(t - .2, 12, .26, .035); fx.add(t - .2, wide(S('whoosh2', 0, .5, .9, .02, .2)), .4, 0, .2); continue
    if n == 'topple': boom(t, .8, .6); fx.add(t, S('crash', pitch=.7), .5, 0, .45); fx.add(t + .06, S('debris1', 0, 1., .8, .003, .6), .3, 0, .4); continue
    if n == 'slam': boom(t, 1.); fx.add(t, S('bigdoor', 0, 1.4, .7, .002, .9), .9, 0, .5); continue
    if n == 'quiet': fx.add(t + .1, S('gasp', 0, .7, .75, .08, .3), .22, 0, .2); continue
    if n == 'steps': [fx.add(t + .42 * k, S(f'step{k % 4 + 1}', pitch=1.), .4, 0, .2) for k in range(3)]; continue
    if n == 'runs': [fx.add(t + .24 * k, S(f'step{k % 4 + 1}', pitch=1.05), .42, 0, .15) for k in range(int(p / .24))]; continue
    if n == 'leap': fx.add(t, wide(S('whoosh2', 0, .8, .8, .02, .4)), .45, 0, .2); [mu.add(t + .06 * k, bell(m, 2.), .13, 0, .6) for k, m in enumerate((76, 80, 83, 88, 92))]; continue
    std(t, n, v, p)
bed('wind', 0., 30., .05, 800, .75); bed('rumble', 0., 24., .07, 400, .6)
# --- a work song: e - e - g - f#, one more voice for every passenger; from the open hand on in major
W_ = ((0, 64), (.43, 64), (.86, 67), (1.29, 66))
drive(0., 2.35, .95, (40, 38), (0, 0), 3, bar=.86); mel(.43, W_, .2, .9); drive(C1 := 2.4, 4.95, 1.05, (40, 43, 38, 40), (0, 1, 1, 0), 3, bar=.86); mel(2.4, [(a, m + 12) for a, m in W_], .19, .9)
drive(5., 5.7, 1., (40,), (0,), 3, bar=.7); pad(6., 1.1, (40, 47, 55), .06, .1, .2); drive(7.1, 8.5, 1.15, (36, 38), (1, 1), 3, bar=.7); mel(7.2, ((0, 76), (.35, 79), (.7, 78), (1.05, 74)), .19, .8)
drive(8.6, 9.4, 1.2, (36,), (1,), 3, bar=.8); pad(9.6, 1.1, (35, 47, 54), .07, .1, .2); drive(10.7, 13.35, 1.35, (40, 41, 43, 38), (0, 1, 1, 1), 3, bar=.66); mel(10.7, ((0, 76), (.44, 76), (.88, 79), (1.32, 78), (1.76, 81), (2.2, 83)), .22, .9)
drive(13.4, 15.95, 1.3, (36, 38, 43, 45), (1, 1, 1, 0), 3, bar=.64); mel(13.4, ((0, 83), (.43, 86), (.86, 88), (1.29, 90), (1.72, 91), (2.15, 93)), .2, .9); rise(15.6, 16.5, .55, 48)
pad(17., 2.3, (40, 47, 52, 55), .07, .3, .3); [mu.add(17.3 + .9 * k, bass(28, .8), .5) for k in range(3)]; pad(19.6, 3., (40, 52), .045, .4, .4)
pad(22.75, 1.2, (40, 52, 56, 59), .08, .05, .3); pad(24.1, 1.2, (45, 52, 57, 61), .06, .3, .3); warm(25.2, ('E', 'A', 'E', 'A') if False else ('F', 'C', 'F', 'C'), 1.2, .9); mel(25.3, ((0, 77), (.6, 81), (1.2, 84), (1.8, 88), (2.4, 89), (3., 91), (3.6, 93), (4.2, 96)), .24, 1.3)
finish(gm=.42)
