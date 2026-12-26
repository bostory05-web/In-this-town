#!/usr/bin/env python3
"""Sound of "They pulled him down". One pit, one rope: drums that climb with him, silence when he sits, wide strings outside."""
import os, sys; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'kit'))
from snd import *
for e in EV:
    t, n, v, p = e['t'], e['n'], e['v'], e['p']
    if n == 'pit': w = F(S('wind', 0, None, .7, .1, .5), 600); [am.add(q, wide(w[:int(6.5 * SR)] * np.hanning(int(6.5 * SR))[:len(w[:int(6.5 * SR)])]), .10) for q in np.arange(-3, 34, 3.2) if len(w) > SR]; [fx.add(q, S(f'drip{i % 3 + 1}'), .13, (-1) ** i * .5, .6) for i, q in enumerate((3.4, 5.1, 11.2, 15.3))]
    elif n == 'strain': fx.add(t, S('strain', 0, 1.6, 1.), .16, .1)
    elif n == 'tug': fx.add(t, S('twang', 0, .5, .8), .30 * v, .3, .2); fx.add(t, S('thump', pitch=.8), .75 * v, 0, .2); fx.add(t - .05, S('grunt', 0, .5, .95), .20 * v, -.2)
    elif n == 'kick': fx.add(t - .12, S('swish'), .35 * v); fx.add(t, S('punch'), .85 * v, 0, .2); mu.add(t, drum(150, 40, .6), .5 * v)
    elif n == 'thud': fx.add(t, S('mattress', pitch=.9), .6, -.5, .2)
    elif n == 'grip': fx.add(t, S('boots', .05 + .2 * p, .22 + .2 * p, 1.3, .005, .08), .30 * v, .2, .25); fx.add(t + .02, S('scrape2', .1 * p, .1 * p + .12, 1.6, .02, .05), .13 * v, .2, .2)
    elif n == 'warm': am.add(t, wide(S('fire', 0, p, 1, .8, .8)), .07); am.add(t + .3, wide(S('crickets', 0, p - .4, .8, .8, .8)), .02)
    elif n == 'land': fx.add(t, S('step1', pitch=.85), .7 * v); fx.add(t, S('thud2', pitch=1.1), .5 * v)
    elif n == 'sit': fx.add(t, S('mattress', pitch=1.15), .42, .2)
    elif n == 'web': [fx.add(t + q, S('paper', .1 * (i % 5), .1 * (i % 5) + .08, 1.8, .01, .04), .10, .3 * (-1) ** i, .3) for i, q in enumerate(np.arange(0, p, .14))]; [fx.add(t - .1 + q, S('clocktick', 0, .2, .9), .28, .4, .3) for q in (0, .5, 1.)]
    elif n == 'see': mu.add(t, wide(F(S('boomfar', 0, 1.2, .9), 900)), .8); mu.add(t, piano(40, 1.5), .3, 0, .5); mu.add(t, piano(41, 1.5), .22, 0, .5)
    elif n == 'rip': fx.add(t, S('flap', 0, .4, 1.1), .5); fx.add(t + .03, S('paper', .1, .5, 1.4), .4)
    elif n == 'catch': fx.add(t, S('thump', pitch=1.05), .75 * v, .2, .2); fx.add(t, S('twang', 0, .4, 1.05), .16 * v, .2, .2); fx.add(t + .01, S('clay', 0, .15, .8), .22 * v)
    elif n == 'leap': fx.add(t, wide(S('whoosh2', pitch=.9)), .42)
    elif n == 'stones': [fx.add(t + .3 + .09 * i, S(f'piece{i % 4 + 1}', 0, .3, R.uniform(1.1, 1.5)), .16 * v * .8 ** i, R.uniform(-.2, .5), .4) for i in range(5)]
    elif n == 'throw': fx.add(t, S('swish', pitch=.9), .45, -.2); fx.add(t + .02, S('punch', pitch=1.1), .55); fx.add(t + .12, F(S('moan', 0, 1.1, 1.25, .02, .5), 1800), .20, -.4, .7); fx.add(t + 1.35, F(S('thud', pitch=.8), 700), .5, -.3, .8)
    elif n == 'tower': am.add(t, wide(F(S('rumble', 0, p + .4, 1, .5, .4), 900)), .5 * v); [fx.add(t + q, S(f'step{i % 4 + 1}', pitch=R.uniform(.7, .95)), .24 * v, R.uniform(-.5, .1), .4) for i, q in enumerate(np.arange(0, p, .13))]
    elif n == 'fray': [fx.add(t + .1 + .11 * i, S('crack1' if i % 2 else 'crack2', 0, .12, 1.7), .22, .3, .2) for i in range(4)]
    elif n == 'snap': fx.add(t, S('crack2', 0, .5, 1.), .8, .2, .2); fx.add(t, S('twang', 0, .7, .65), .5, .2, .3); mu.add(t, drum(160, 34, .9), .75)
    elif n == 'collapse': [fx.add(t + .5 + .13 * i, F(S(('thud', 'thud2', 'mattress', 'thump')[i % 4], pitch=R.uniform(.75, 1.)), 1100), .42 * .93 ** i, R.uniform(-.5, .2), .8) for i in range(9)]; fx.add(t, F(S('crowdaww', 0, 1.6, .9, .1, .6), 1800), .28, -.2, .7)
    elif n == 'scramble': [fx.add(t + q, F(S('scrape2', .05 + q * .1, .25 + q * .1, 1.2, .03, .08), 3500), .24 * v, .2) for q in np.arange(0, p, .27)]; fx.add(t + .1, S('strain', .2, 1.1, 1.05), .13 * v)
    elif n == 'out': am.add(t - .6, wide(F(S('wind', 1, 7, 1.15, 1., 2.), 2500)), .12); am.add(t + 5, wide(F(S('wind', 1, 7, 1.15, 1., 2.), 2500)), .08)
    elif n == 'step': fx.add(t, S(f'step{p % 4 + 1}', pitch=1.05), .42 * v)
    elif n == 'wait': fx.add(t, F(S('moan', 0, .7, 1.05, .05, .4), 1400), .24, -.6, .9); mu.add(t, piano(52, 2.4), .24, 0, .6)
    elif n == 'clasp': fx.add(t, S('splat', 0, .2, 1.1), .55 * v, 0, .2); fx.add(t, S('thump'), .7 * v, 0, .2); mu.add(t, drum(140, 38, .8), .75 * v)
# ---- music: 120 beats a minute, bar = 2 s
MIN = (45, 41, 43, 40)
def climb(a, b, g, lv):
    for i, t in enumerate(np.arange(a, b - .05, .25)):
        r = MIN[int((t - a) // 2) % 4] - (12 if MIN[int((t - a) // 2) % 4] > 42 else 0); up = (0, 12, 7, 12, 15, 12, 7, 12)[i % 8] if r in (33, 28) else (0, 12, 7, 12, 16, 12, 7, 12)[i % 8]
        mu.add(t, bass(r, .22), .34 * g, 0, .03); mu.add(t, pluck(r + 24 + up, .3), .17 * g, .2 * (-1) ** i, .25)
        if i % 4 == 0: kick(t, .62 * g)
        if i % 8 == 4: clap(t, .20 * g)
        if lv > 1 and i % 2 == 1: mu.add(t, S('paper', .1, .16, 2., .002, .04), .07 * g, .3)
        if lv > 1 and i % 8 == 0: [mu.add(t, strings(r + k, 2.1), .07 * g, 0, .4) for k in (24, 31, 36)]
        if lv > 2 and i % 8 in (3, 6): mu.add(t, drum(170, 70, .25), .34 * g, .2)
climb(0, 6., 1., 1)
[mu.add(6.1 + d, piano(m, 2.4), .19, .1, .5) for d, m in ((0, 60), (.5, 64), (1., 67), (1.75, 71), (2.4, 69), (2.9, 65))]; [mu.add(6.1, strings(m, 3.4, .5, .6), .05, 0, .4) for m in (48, 55, 64)]
climb(10., 16., 1.05, 2)
for i, t in enumerate(np.arange(16., 17.8, .125)): mu.add(t, drum(110 + 6 * i, 55, .2), .20 + .02 * i)
[mu.add(16., strings(m, 1.9, 1.5, .1), .13, 0, .4) for m in (40, 47, 52, 56)]
climb(17.85, 20.5, 1.15, 3)
# falling silence, then the edge
[mu.add(21.05 + d, piano(m, 1.6), .24, 0, .5) for d, m in ((0, 45), (.5, 52), (1., 57))]
[mu.add(22.5, strings(m, 3.4, .5, 1.), .10, 0, .5) for m in (53, 60, 65, 69)]; [mu.add(22.5 + d, piano(m, 2.6), .22, 0, .5) for d, m in ((0, 69), (.75, 72), (1.5, 76), (2.25, 74))]; mu.add(22.5, bass(29, 3.), .26)
[mu.add(26.5 + d, piano(m, 2.2), .22, 0, .5) for d, m in ((0, 57), (.75, 60), (1.5, 59))]; [mu.add(26.5, strings(m, 2.4, .5, .5), .06, 0, .5) for m in (45, 52, 57)]
for i, t in enumerate(np.arange(29., 31., .25)): kick(t, .28 + .04 * i); mu.add(t, pluck(57 + (0, 3, 7, 12)[i % 4], .3), .13 + .01 * i, 0, .3)
[mu.add(29., strings(m, 2.1, 1.6, .06), .12, 0, .4) for m in (43, 50, 55, 59, 62)]
for i, c in enumerate(('C', 'G', 'Am')):   # hand in hand: the same drums, now in major
    t = CLT = 31.15 + i * 1.62; r = CH[c]; [mu.add(t, strings(m, 1.75), .10, 0, .45) for m in r[1:] + (r[1] + 12,)]; mu.add(t, bass({'C': 36, 'G': 31, 'Am': 33}[c], 1.5), .34, 0, .05); [mu.add(t + .405 * k, drum(130, 45, .4), .5 if k % 2 == 0 else .25) for k in range(4)]; [mu.add(t + .2025 * k, pluck(r[1 + (k * 2) % 3] + 12, .35), .15, .2 * (-1) ** k, .3) for k in range(8)]
[mu.add(31.15 + d, piano(m, 1.8), .26, .1, .4) for d, m in ((0, 76), (.81, 79), (1.62, 74), (2.43, 71), (3.24, 72), (3.65, 76), (4.05, 81))]
finish(gm=.34)
