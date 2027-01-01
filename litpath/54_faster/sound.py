#!/usr/bin/env python3
"""Sound of "The Old You Is Faster": every bite of OLD YOU has its own cue (suck, growl, deep hit), the hunt runs in E minor and turns to major when he falls to ash."""
import os, sys; os.environ['DUR'] = '32.4'; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'kit'))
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
    if n == 'leap': fx.add(t, wide(S('whoosh2', 0, .6, .95, .05, .3)), .5, 0, .2); fx.add(t, S('grunt', 0, .3, .85), .22, 0, .2); continue
    if n == 'land': fx.add(t, S('thud', pitch=.9), .7, 0, .25); fx.add(t + .02, S('step1', pitch=.8), .5, 0, .2); continue
    if n == 'clasp': fx.add(t, S('splat', 0, .15, .95), .45, 0, .2); fx.add(t, S('thump', pitch=1.), .4, 0, .2); continue
    if n == 'horde': bed('rumble', t, max(p, 2.4), .16 * v, 600, .8); [fx.add(t + q, far(S(f'step{k % 4 + 1}', pitch=R.uniform(.7, 1.)), 1500), R.uniform(.1, .2) * v, R.uniform(-.8, .8), .35) for k, q in enumerate(np.arange(0, max(p, 2.4), .075))]; continue
    if n == 'swarm': [fx.add(t + .11 * k, S('thud2' if k % 2 else 'thump', pitch=.85 + .05 * k), .42 * .9 ** k, (-.5, .5, -.3, .4)[k], .3) for k in range(4)]; fx.add(t + .05, S('grunt', 0, .5, .8), .25, 0, .3); continue
    if n == 'flameout': fx.add(t, S('sizzle', 0, 1., .9, .03, .5), .34, .3, .25); continue
    if n == 'wedge': fx.add(t, S('slam', pitch=.95), .8, 0, .4); fx.add(t, S('thump', pitch=.75), .9, 0, .25); fx.add(t + .05, S('strain', 0, .8, .85, .02, .3), .28, 0, .25); mu.add(t, drum(140, 32, 1.), .8); continue
    if n == 'push': fx.add(t, S('punch', pitch=.85), .7, 0, .25); fx.add(t + .02, wide(S('whoosh', 0, .6, 1.1, .02, .3)), .35); fx.add(t + .05, S('grunt', 0, .4, 1.05), .3, 0, .2); continue
    if n == 'turnred': fx.add(t, wide(S('whoosh', 0, .9, .6, .1, .4)), .45, 0, .4); mu.add(t, drum(130, 34, 1.2), .9); continue
    if n == 'creak': fx.add(t, wide(S('grind', 0, 1.4, .65, .1, .5)), .5, 0, .45); fx.add(t, S('creaks', 0, 1., .7, .05, .3), .25, 0, .4); continue
    if n == 'bigstep': fx.add(t, S('thud', pitch=.62), .55 * v, 0, .3); fx.add(t, S('boomfar', pitch=1.1), .3 * v, 0, .35); mu.add(t, drum(110, 32, .4), .3 * v); continue
    if n == 'strainy': fx.add(t, S('strain', 0, .7, 1., .04, .25), .3 * v, 0, .2); continue
    if n == 'suck': fx.add(t, wide(S('whoosh2', 0, .7, .7, .45, .05)), .55, 0, .3); fx.add(t + .1, S('gale', .5, .6, 1.3, .3, .05), .3, 0, .3); continue
    if n == 'grow': fx.add(t, S('grunt', 0, .6, (.5, .36)[i], .01, .5), .85 * v, 0, .5); fx.add(t, S('boomfar', pitch=.8), .9 * v, 0, .4); fx.add(t + .02, S('crowdroar', .2, 1., (.55, .42)[i], .05, .6), .4 * v, 0, .5); mu.add(t, drum(130, 28, 1.3), 1. * v); continue
    if n == 'growl': fx.add(t, S('grunt', 0, .5, .38, .02, .4), .6, 0, .5); fx.add(t + .5, S('grunt', 0, .5, .34, .02, .4), .5, 0, .5); continue
    if n == 'crush': fx.add(t, S('crash', pitch=.8), .75, 0, .3); fx.add(t, S('woodhit', pitch=.55), .9, 0, .25); fx.add(t + .06, S('debris1', 0, 1., .9, .003, .5), .4, 0, .3); mu.add(t, drum(150, 34, .9), .8); continue
    if n == 'sizz': fx.add(t, S('sizzle', 0, 2.2, .8, .4, .4), .3, 0, .25); fx.add(t + 2., S('sizzle', 0, 2.2, .9, .4, .6), .3, 0, .25); continue
    if n == 'grindg': fx.add(t, wide(S('grind', 0, 1.4, .7, .1, .4)), .3, 0, .4); continue
    if n == 'ash': fx.add(t, wide(S('whoosh', 0, 1.2, 1.2, .05, .8)), .45, 0, .4); fx.add(t, S('sizzle', 0, 1.6, 1.3, .02, 1.), .4, 0, .4); [fx.add(t + .06 * k, S('paper', .1, .2, 1.4 + .05 * k, .005, .06), .12 * .93 ** k, (-1) ** k * .5, .4) for k in range(14)]; mu.add(t, drum(130, 34, 1.2), .8); [mu.add(t + .08 * k, bell(m, 2.4), .12, 0, .6) for k, m in enumerate((76, 80, 83, 88))]; continue
    if n == 'back': fx.add(t, S('grunt', 0, .5, .8, .02, .3), .3, -.5, .4); [fx.add(t + .24 * k, S(f'step{k % 4 + 1}', pitch=.8), .3 + .12 * k, -.4 + .1 * k, .2) for k in range(4)]; continue
    std(t, n, v, p)
bed('wind', 0., 32.4, .05, 800, .75)
for q in np.arange(5.6, 7.5, .62): fx.add(q, drum(70, 38, .3), .3 + .06 * (q - 5.6), 0, .2); fx.add(q + .18, drum(62, 36, .3), .22 + .05 * (q - 5.6), 0, .2)
for q in np.arange(18.3, 21.2, .72): fx.add(q, drum(70, 38, .3), .42, 0, .2); fx.add(q + .2, drum(62, 36, .3), .28, 0, .2)
# --- the hunt: four notes that climb (e - g - b - a), one octave higher every time he has grown
H_ = ((0, 76), (.25, 79), (.5, 83), (.75, 81))
drive(0., 2.15, 1.1, (40, 36), (0, 1), 3, bar=1.1); mel(0., H_, .18, .9); mel(1.1, [(a, m + 3) for a, m in H_], .18, .9)
drive(2.2, 4.65, 1.25, (40, 36, 43, 38), (0, 1, 1, 1), 3, bar=.62); mel(2.2, ((0, 88), (.31, 91), (.62, 95), (.93, 93), (1.24, 91), (1.55, 88), (1.86, 86), (2.17, 83)), .17, .8)
pad(5.1, 2.4, (40, 52, 59), .05, .4, .2); mel(5.8, ((0, 88), (.3, 91), (.6, 88), (.9, 91)), .07, .6); rise(6.6, 7.6, .55, 50)
rise(8.4, 8.75, .5, 50); drive(9.6, 11.6, 1.3, (40, 36, 38), (0, 1, 1), 3, bar=.66); mel(9.6, ((0, 88), (.33, 91), (.66, 95), (.99, 93), (1.32, 96), (1.65, 95)), .17, .8)
pad(11.9, 1.7, (48, 52, 55, 59), .06, .3, .2); mel(12.1, ((0, 76), (.4, 79), (.8, 83), (1.2, 79)), .11, 1.1); rise(13.1, 13.85, .5, 50)
rise(14.65, 15., .5, 50); drive(15.5, 17.5, 1.5, (40, 41, 43, 45), (0, 1, 1, 0), 3, bar=.5); mel(15.5, ((0, 88), (.25, 91), (.5, 89), (.75, 93), (1., 91), (1.25, 95), (1.5, 93), (1.75, 96)), .19, .8)
pad(17.8, 3.4, (40, 47, 52, 55), .07, .4, .2); mel(18.4, ((0, 64), (.6, 67), (1.2, 71), (1.8, 69)), .16, 2.); rise(20.6, 21.32, .55, 45)
drive(21.75, 26.4, 1.35, (40, 36, 43, 38), (0, 1, 1, 1), 3, bar=1.15); mel(21.75, ((0, 76), (.6, 79), (1.2, 83), (1.75, 81), (2.3, 83), (2.85, 86), (3.4, 88), (3.95, 91)), .24, 1.2)
rise(26.6, 27.7, .5, 50); pad(27.75, 2.2, (40, 52, 56, 59, 64), .09, .1, .4); [mu.add(a, bass(28, .8), .5) for a in (27.75, 28.85)]; mel(28.0, ((0, 76), (.4, 80), (.8, 83), (1.2, 88), (1.6, 92)), .26, 2.2)
drive(30., 31.3, 1.2, (40, 45), (1, 1), 3, bar=.65); mel(30., ((0, 88), (.33, 92), (.65, 95), (.98, 92)), .22, 1.); pad(31.3, 1.05, (40, 41, 52), .08, .3, .1); rise(31.4, 32.35, .5, 50)
finish(gm=.44)
