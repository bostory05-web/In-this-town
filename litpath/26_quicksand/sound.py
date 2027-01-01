#!/usr/bin/env python3
"""Sound of "Who gets out of the quicksand?": wet sand and a fast beat for the one who kicks, a shovel that never stops, and one soft note on every beat for the one who takes a centimetre at a time. His notes climb while the others go down."""
import os, sys; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'kit'))
from snd2 import *
UP = (62, 65, 69, 72, 74, 77, 81, 84); cm = [0]
def wet(t, g=1., p=1., pan=0.): fx.add(t, S('squelch', 0, .3, p), .3 * g, pan, .12); fx.add(t, S('splat2', 0, .3, p * 1.05), .22 * g, pan, .12)
for e in EV:
    t, n, v, p = e['t'], e['n'], e['v'], e['p']; i = int(p)
    if n == 'plop': [wet(t + .035 * k, 1.1, .85 + .1 * k, pan) for k, pan in enumerate((-.4, 0, .4))]; fx.add(t, S('thud', pitch=.85), .5 * v); fx.add(t, S('splash', 0, .9, .8), .22 * v, 0, .2); mu.add(t, drum(130, 40, .6), .5); continue
    if n == 'mush': wet(t, .55 * v, .85 + .08 * (i % 4), -.2 + .2 * (i % 3)); continue
    if n == 'flap': [fx.add(t + .115 * k, S('flap', 0, .16, .95 + .05 * (k % 2)), .26 * v * (.7 + .3 * (k % 2)), .3, .15) for k in range(i)]; continue
    if n == 'perch': fx.add(t, S('woodhit', 0, .12, 1.5), .26 * v, .3, .15); fx.add(t + .06, S('step3', pitch=1.5), .16 * v, .3, .15); continue
    if n == 'kick': wet(t, .8 * v, 1.0 + .12 * (i % 3), .3); fx.add(t + .06, S('grasswalk', .1 + .2 * (i % 4), .3 + .2 * (i % 4), 1.2, .02, .08), .2 * v, .3, .15); continue
    if n == 'dig': fx.add(t, S('coal', 0, .32, .92 + .05 * (i % 3), .004, .1), .42 * v, 0 if t < 28 else .1, .12); fx.add(t + .02, S('scrape', 0, .22, 1.1, .01, .08), .2 * v); continue
    if n == 'toss': fx.add(t, S('grasswalk', .1 + .25 * (i % 5), .5 + .25 * (i % 5), 1.05, .05, .2), .24 * v, -.3, .15); continue
    if n == 'sink': fx.add(t, S('slurp', 0, .6, .8, .02, .2), .34 * v, -.4, .15); fx.add(t + .15, S('mattress', pitch=.8), .3 * v, -.4); continue
    if n == 'giggle': fx.add(t, S('crowdlaugh', .4, 1.2, 1.15, .05, .35), .18 * v, .3, .2); continue
    if n == 'reach': fx.add(t, S('strain', 0, .75, 1., .02, .2), .16, .2, .2); mu.add(t, strings(74, .78, .7, .05), .09, .1, .4); mu.add(t, strings(81, .78, .7, .05), .07, .1, .4); continue
    if n == 'bat': mu.add(t, bell((64, 71, 76, 83)[i], .6), .2 * v, .2, .3); continue
    if n == 'dead': [mu.add(t + .16 * k, piano(m, 1.2), .24, .1, .4) for k, m in enumerate((57, 53, 50, 45))]; fx.add(t, S('cork', pitch=.6), .3, .2, .2); continue
    if n == 'slide': fx.add(t, S('slurp', 0, 1.1, .75, .03, .3), .42 * v, .2, .15); wet(t + .25, .5, .7, .2); wet(t + .75, .4, .65, .2); continue
    if n == 'cm': fx.add(t, S('squelch', 0, .16, 1.35 + .1 * (i % 2)), .11 * v, -.3, .1); m = UP[cm[0] % 8] if t < 21 else (69, 72, 74, 77, 81, 84, 86, 89)[cm[0] % 8]; cm[0] += 1; mu.add(t, gtr(m, .9, 3000), .15 * v, -.15, .3); mu.add(t, bell(m + 12, .7), .05 * v, -.15, .4); continue
    if n == 'blub': fx.add(t, S('slurp', 0, .7, .9, .02, .2), .45 * v, 0, .2); [fx.add(t + .3 + .13 * k, S(f'drip{k % 3 + 1}', pitch=.7 + .1 * k), .2, 0, .35) for k in range(4)]; continue
    if n == 'bump': fx.add(t, S('thump', pitch=1.15), .6 * v, 0, .15); mu.add(t, bell(81, 1.2), .15, 0, .4); mu.add(t + .08, bell(86, 1.2), .12, 0, .4); continue
    if n == 'under': fx.add(t, F(S('coal', 0, .3, .8), 900), .5 * v, .1, .4); continue
    if n == 'grab': wet(t, 1.1, .8, .2); fx.add(t, S('clay', 0, .2, .8), .4, .2, .15); fx.add(t + .05, S('grunt', 0, .5, 1.1), .2, .2, .2); mu.add(t, piano(38, 2.), .3, 0, .4); mu.add(t, drum(140, 38, .6), .5); continue
    if n == 'still': [mu.add(t + .125 * k, bell(m, 1.6), .13 * v, 0, .5) for k, m in enumerate((69, 74, 77))]; continue
    if n == 'out': k = i - 1; [mu.add(t + .09 * q, bell(m, 1.8), .16 * v, 0, .45) for q, m in enumerate(((74, 78, 81), (78, 81, 86), (81, 86, 90))[k])]; mu.add(t, gtr((62, 66, 69)[k], 1.4, 3200), .16, 0, .3); continue
    if n == 'haul': fx.add(t, S('strain', 0, .8, .95, .03, .2), .15, .2, .2); fx.add(t + .1, S('slurp', 0, .6, .85, .03, .2), .36, -.1, .15); fx.add(t, S('scrape2', 0, .7, .9, .04, .2), .26, .1, .2); continue
    if n == 'polar': bed('gale', t, 3.05, .13, 1500, .85); fx.add(t, S('whoosh2', 0, .7, .8, .01, .4), .25, 0, .4); continue
    if n == 'icecrack': fx.add(t, S('cracks', 0, .4, 1.1, .003, .1), .5, -.2, .3); continue
    if n == 'ice': fx.add(t, S('crash', 0, 1.2, 1.15, .002, .5), .5, -.2, .3); fx.add(t, S('debris1', 0, 1.4, 1.2, .003, .5), .5, -.2, .3); fx.add(t, S('boomfar'), .6, 0, .3); mu.add(t, drum(150, 36, .7), .55); fx.add(t + .12, S('gull', 0, .5, .8, .01, .15), .24, .3, .35); continue
    if n == 'stare': fx.add(t + .02, S('clocktick', 0, .3, .8), .2, 0, .4); fx.add(t + .5, S('clocktick', 0, .3, .75), .2, 0, .4); continue
    if n == 'snatch': fx.add(t, S('swish', pitch=1.1), .4, 0, .25); fx.add(t + .05, S('gull', 0, .4, .9, .01, .1), .3, .1, .3); fx.add(t + .18, S('cork', pitch=.8), .45, 0, .25); continue
    if n == 'rumble': fx.add(t - .1, S('rumble', 0, .7, 1., .2, .1), .7, 0, .2); [mu.add(t + .0625 * k, drum(120 + 8 * k, 50, .2), .16 + .03 * k) for k in range(7)]; continue
    if n == 'boom': fx.add(t, S('boomfar'), .9, 0, .3); fx.add(t, S('thud', pitch=.8), .7); fx.add(t, S('debris2', 0, 1.8, 1., .003, .6), .6, 0, .2); fx.add(t + .08, S('rubble', 0, 1.2, 1.1, .01, .5), .4, .2, .2); mu.add(t, drum(150, 34, .9), .7); fx.add(t + .2, S('gull', .1, .6, .95, .02, .15), .22, 0, .3); continue
    if n == 'crackle': fx.add(t, S('cracks2', 0, .5, 1., .003, .15), .4 * v, 0, .2); continue
    if n == 'collapse': fx.add(t, S('rubble', 0, 1.0, .9, .003, .3), .7, 0, .2); fx.add(t, S('boomfar', pitch=.9), .7, 0, .3); fx.add(t, S('debris1', 0, .95, .9, .003, .3), .5, 0, .2); mu.add(t, drum(150, 34, .8), .6); continue
    if n == 'fall': fx.add(t, wide(S('whoosh', 0, .8, .9, .05, .25)), .5 * v, 0, .2); continue
    std(t, n, v, p)
# one of our three lands: the sentence of the film as a tune
mel(0., ((0, 74), (.5, 77), (1., 81), (1.25, 79), (1.5, 77), (2., 74)), .16, .9); drive(0., 7.45, .72, (38, 38, 34, 36), (1, 1, 0, 0), 2)
mel(2.5, ((0, 81), (.5, 82), (1., 81), (1.5, 77), (2., 79), (2.5, 77), (3., 74), (3.5, 77), (4., 81)), .13, .9)
# a centimetre at a time: only his notes and a low bass
for t, m in ((9.5, 38), (10.5, 34), (11.5, 36), (12.5, 33)): mu.add(t, bass(m, .85), .3); mu.add(t + .5, bass(m + 12, .3), .16)
pad(9.5, 2., (50, 57, 65), .05); pad(11.5, 2., (48, 55, 64), .05)
[mu.add(q, S('paper', .1, .16, 2., .002, .04), .06, .3) for q in np.arange(9.25, 13.6, .5)]
for t, m in ((14.5, 38), (15.5, 34), (16.5, 36)): mu.add(t, bass(m, .85), .32); mu.add(t + .5, bass(m + 12, .3), .18); kick(t, .4); clap(t + .5, .12)
pad(14.5, 3., (50, 57, 65), .06); rise(16.9, 18., .22, 50)
drive(18.05, 20.35, .72, (38, 37), (1, 1), 2)
# he explains it, they climb together
pad(20.45, 1., (50, 57, 62), .07, .1, .4); drive(21., 23.65, .5, (34, 36, 38), (0, 0, 0), 1, bar=1.); rise(22.4, 23.65, .26, 62)
warm(23.75, ('D', 'G'), 1.1, .85); mel(23.95, ((0, 78), (.4, 81), (.8, 86), (1.2, 83), (1.7, 81)), .14, 1.4)
mu.add(26.35, piano(50, 2.2), .24, 0, .5); mu.add(26.35, piano(57, 2.2), .16, 0, .5); mu.add(26.85, piano(49, 2.), .22, 0, .5)
# the other side, then back
mu.add(29.0, piano(62, 1.2), .12, 0, .5); mu.add(29.12, piano(61, 1.2), .12, 0, .5)
drive(31.5, 35., .8, (38, 34, 36, 38), (1, 0, 0, 1), 2, bar=1.); mel(31.5, ((0, 81), (.5, 86), (1., 84), (1.5, 81), (2., 82), (2.5, 81), (3., 77), (3.25, 79)), .17, 1.); pad(31.5, 3.5, (62, 69, 74), .05)
bed('wind', 0., 27.5, .045, 700, .8); bed('wind', 30.5, 5.5, .045, 700, .8)
finish(gm=.36)
