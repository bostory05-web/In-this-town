#!/usr/bin/env python3
"""Sound of "Who Is Purple?": a full stadium at night, real kicks, tackles and nets, fire that a storm puts out, a giant that makes the ground jump, one held breath, and the goal."""
import os, sys; os.environ['DUR'] = '38.5'; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'kit'))
from snd2 import *
def crowd(t, a, b, g, n='maracana', p=1., fi=.15, fo=.8, wet=.2): am.add(t, wide(S(n, a, b, p, fi, fo)), g, 0, wet)
for e in EV:
    t, n, v, p = e['t'], e['n'], e['v'], e['p']; i = int(p)
    if n == 'step': fx.add(t, S('grassrun', .1 + .24 * (i % 6), .3 + .24 * (i % 6), 1., .01, .08), .30 * v, 0, .1); fx.add(t, S(f'step{i % 4 + 1}', pitch=.8), .20 * v); continue
    if n == 'wet': fx.add(t, S('splash2', 0, .3, R.uniform(1.15, 1.4), .003, .12), .24 * v, 0, .15); fx.add(t, S(f'step{i % 4 + 1}', pitch=.75), .24 * v); continue
    if n == 'touch': fx.add(t, S(f'ball{i % 3 + 1}', pitch=R.uniform(1.05, 1.2)), .26 * v, 0, .1); continue
    if n == 'start': fx.add(t, S('boomfar', pitch=.95), .75, 0, .3); fx.add(t, S('punch', pitch=.85), .5, 0, .2); mu.add(t, drum(150, 36, .8), .75); crowd(0, .2, 3.4, .34, 'crowdroar', 1., .005, 1.6); continue
    if n == 'tackle': fx.add(t - .22, S('scrape2', 0, .45, 1.1, .05, .2), .34 * v, 0, .15); fx.add(t - .1, wide(S('whoosh2', 0, .5, 1.25, .02, .2)), .3 * v); fx.add(t, S('grasswalk', .1, .4, .8, .01, .15), .4 * v); continue
    if n == 'smack': fx.add(t, S('punch', pitch=.85), .9 * v, 0, .25); fx.add(t + .01, S('grunt', 0, .4, .9), .3, .2, .2); fx.add(t + .02, wide(S('whoosh', 0, .7, 1.2, .02, .3)), .3); mu.add(t, drum(150, 38, .6), .7); continue
    if n == 'trip': fx.add(t, S('thump', pitch=.85), .9, 0, .2); fx.add(t, S('punch', pitch=.75), .5, 0, .2); fx.add(t + .02, S('grunt', 0, .45, 1.), .34, 0, .2); crowd(t + .1, 0, 1.6, .5, 'crowdaww', .95, .05, .6); mu.add(t, drum(150, 34, .8), .75); continue
    if n == 'body': fx.add(t, S('thud', pitch=.85), .85 * v, 0, .25); fx.add(t, S('mattress', pitch=.9), .45 * v); (t > 16) and fx.add(t, S('splash', 0, .9, .9, .003, .4), .5 * v, 0, .25); mu.add(t, drum(140, 34, .7), .6 * v); continue
    if n == 'getup': fx.add(t, S('grasswalk', .1, .5, .8, .02, .15), .34 * v, 0, .2); fx.add(t, S('strain', 0, .6, .95, .04, .25), .16, 0, .2); continue
    if n == 'skid': fx.add(t, S('scrape2', 0, .5, 1.2, .01, .2), .3, 0, .15); continue
    if n == 'juggle': fx.add(t, S(f'ball{i % 3 + 1}', pitch=.95 + .08 * i), .62 * v, 0, .2); mu.add(t, pluck((71, 74, 78)[i % 3], .5), .2, 0, .3); continue
    if n == 'flip': fx.add(t - .05, S('swish', pitch=.8), .5, 0, .2); fx.add(t, wide(S('whoosh', 0, 1., .95, .04, .4)), .45, 0, .2); fx.add(t + .3, S('swish', pitch=1.15), .35, 0, .2); [mu.add(t + .1 * k, bell(m, 1.), .10, .1 * k - .2, .4) for k, m in enumerate((71, 74, 78, 83, 86))]; crowd(t + .15, .5, 2.4, .4, 'crowdroar', 1.05, .25, .9); continue
    if n == 'landing': fx.add(t, S('step1', pitch=.75), .7, 0, .15); fx.add(t, S('thud2', pitch=1.), .5 * v, 0, .15); mu.add(t, drum(130, 40, .4), .5); continue
    if n == 'charge': fx.add(t - .05, S('ignite', pitch=.8), .45, 0, .2); fx.add(t, wide(S('whoosh2', 0, .6, .9, .05, .1)), .4); continue
    if n == 'strike': fx.add(t, S('crash', 0, 1.1, .9, .003, .5), .5, 0, .3); fx.add(t, S('boomfar', pitch=1.), .9, 0, .35); fx.add(t, S('punch', pitch=.72), .9, 0, .25); fx.add(t + .03, S('grunt', 0, .5, .85), .3, .2, .3); mu.add(t, drum(160, 34, 1.), .95); crowd(t + .1, 1., 4.4, .42, 'crowdroar', 1., .1, 1.4); continue
    if n == 'bodies': [fx.add(t + .13 * k, S('thud2' if k % 2 else 'mattress', pitch=.85 + .06 * k), .44 * .88 ** k, (-.6, .6, -.4, .5, -.7)[k], .3) for k in range(5)]; continue
    if n == 'crowdup': crowd(t, .2, 2.3, .34, 'crowdclap', 1., .15, .8); fx.add(t + .15, S('crowdlaugh', .4, 1.6, 1.05, .1, .5), .10, .2, .3); continue
    if n == 'sit': fx.add(t, S('mattress', pitch=1.1), .4, .1, .15); continue
    if n == 'ignite': fx.add(t - .04, S('ignite', pitch=.7), .8, 0, .25); fx.add(t, wide(S('whoosh', 0, 1.2, .75, .02, .6)), .55, 0, .3); mu.add(t, drum(150, 34, .9), .85); continue
    if n == 'fire': fx.add(t, wide(S('fire', .5, 4., 1.1, .1, .4)), .42); continue
    if n == 'thunder': fx.add(t, wide(S('thunder1', 0, 3., .95, .005, 1.4)), .8, 0, .3); fx.add(t, S('boomfar', pitch=.8), .7, 0, .4); mu.add(t, drum(120, 28, 1.2), .8); continue
    if n == 'fizz': fx.add(t, S('sizzle', 0, 1.5, 1.15, .01, .7), .62, 0, .2); fx.add(t, S('poof', pitch=.9), .4, 0, .2); mu.add(t, strings(64, .9, .02, .6), .12, 0, .4); mu.add(t + .25, strings(63, 1.1, .05, .7), .12, 0, .4); continue
    if n == 'kneel': fx.add(t, S('splash2', pitch=.85), .4, 0, .2); fx.add(t, S('mattress', pitch=.9), .4); continue
    if n == 'splashy': fx.add(t, S('splash', 0, .8, 1.15, .003, .4), .4, 0, .2); fx.add(t + .15, S('scrape2', 0, .4, .9, .03, .2), .25); continue
    if n == 'waterslide': fx.add(t, wide(S('splash', 0, 1.2, .85, .003, .5)), .55, 0, .2); fx.add(t + .02, S('scrape2', 0, .7, .8, .02, .3), .3); fx.add(t + .22, wide(S('whoosh2', 0, .6, .8, .05, .3)), .4); continue
    if n == 'lift': fx.add(t, far(S('gale', .5, 1.4, .7, .2, .1)), .3, 0, .4); continue
    if n == 'stomp': fx.add(t, S('slam', pitch=.6), .95 * v, 0, .45); fx.add(t, S('boomfar', pitch=.72), 1.05 * v, 0, .45); fx.add(t, S('thud', pitch=.55), .95 * v, 0, .3); fx.add(t + .04, wide(S('whoosh', 0, 1.1, .6, .04, .6)), .55 * v, 0, .3); mu.add(t, drum(140, 26, 1.4), 1.1 * v); (v > .9) and fx.add(t + .06, S('grunt', 0, .5, .95), .34, 0, .3); continue
    if n == 'jump2': fx.add(t - .05, S('swish', pitch=.85), .4, 0, .2); fx.add(t, wide(S('splash', 0, .9, .8, .01, .5)), .34, 0, .2); continue
    if n == 'look': mu.add(t, piano(64, 2.), .24, 0, .5); continue
    if n == 'inhale': fx.add(t, S('gasp', pitch=.95), .34, 0, .25); continue
    if n == 'shot': fx.add(t, S('ball1', pitch=.8), 1. * v, 0, .25); fx.add(t, S('punch', pitch=.9), .6 * v, 0, .25); fx.add(t + .02, wide(S('whoosh', 0, .9, 1.15, .02, .5)), .42 * v, 0, .3); mu.add(t, drum(160, 38, .7), .7 * v); continue
    if n == 'save': fx.add(t, S('slam', pitch=.95), .7, .2, .4); fx.add(t, S('ball2', pitch=.6), .9, .2, .3); fx.add(t, S('boomfar', pitch=.9), .7, .2, .4); mu.add(t, drum(140, 30, 1.), .85); continue
    if n == 'oh': crowd(t, 0, 1.9, .85, 'crowdaww', .9, .05, .7); continue
    if n == 'leap': fx.add(t, S('splash2', pitch=.9), .4, 0, .2); fx.add(t + .02, wide(S('whoosh', 0, 1.2, .5, .1, .6)), .5, 0, .4); continue
    if n == 'heart': fx.add(t, drum(70, 38, .3), .75, 0, .2); fx.add(t + .17, drum(62, 36, .3), .5, 0, .2); continue
    if n == 'goal': fx.add(t, S('net2', pitch=.7), 1., -.3, .3); fx.add(t + .03, S('net1', pitch=.8), .8, -.3, .3); fx.add(t, S('boomfar', pitch=1.), .7, -.2, .4); crowd(t + .05, 0, 4.6, .82, 'goalcrowd', 1., .03, 1.6, .15); crowd(t + .3, .3, 6., .34, 'crowdroar', 1., .3, 3.2); crowd(t + 1.2, 0, 3.5, .3, 'crowdclap', 1., .5, 1.2); mu.add(t, drum(160, 34, 1.), .9); continue
    if n == 'giant': fx.add(t, S('slam', pitch=.5), 1., -.2, .5); fx.add(t, S('boomfar', pitch=.68), 1., -.2, .5); fx.add(t + .02, S('rubble', 0, 1.1, .7, .01, .6), .3, -.2, .3); mu.add(t, drum(140, 26, 1.4), 1.); continue
    if n == 'haul': fx.add(t, S('strain', 0, .6, .95, .03, .25), .18, 0, .2); fx.add(t + .35, S('splash2', pitch=1.1), .22, 0, .15); continue
    if n == 'ask': fx.add(t, S('cork', pitch=1.1), .3, -.1, .2); continue
    if n == 'title': [mu.add(t + .09 * k, piano(m, 2.6), .17, 0, .5) for k, m in enumerate((67, 71, 74, 79))]; continue
    if n == 'raise': fx.add(t, S('swish', pitch=.85), .3, 0, .2); continue
    if n == 'point': fx.add(t, S('boomfar', pitch=.9), .75, 0, .4); mu.add(t, drum(150, 32, 1.), .95); continue
    std(t, n, v, p)
# the stadium: one steady crowd, further away when it rains
bed('maracana', 0., 13.6, .20, 5200, 1.); bed('maracana', 13., 17.2, .10, 1500, 1.); bed('rain', 13.35, 18.6, .22, 6500, 1.); bed('maracana', 30.6, 7.9, .22, 5200, 1.)
fx.add(16.9, wide(S('thunder2', 0, 2.6, .9, .05, 1.2)), .34, 0, .4); fx.add(22.0, far(S('thunder3', 0, 2.6, .8, .2, 1.4), 1400), .4, 0, .4)
# --- music: E minor while they fight, G major when he scores
for a, r in ((0., 40), (.5, 40), (1., 36)): mu.add(a, bass(r, .5), .42); kick(a, .65)
mel(0., ((0, 76), (.25, 79), (.5, 83), (.75, 79), (1., 76), (1.25, 72)), .17, 1.)
pad(1.55, 1.3, (52, 59, 64), .06, .2, .3); rise(2.1, 2.95, .5, 52)
drive(3., 5., 1.05, (40, 36), (1, 0), 3, bar=1.); mel(3., ((0, 83), (.25, 79), (.5, 76), (.75, 79), (1., 83)), .15, .8)
drive(5., 7., .9, (43, 38), (0, 0), 2, bar=1.); rise(6.6, 7.16, .55, 52)
drive(7.2, 10.2, 1.1, (40, 36, 43, 38), (1, 0, 0, 0), 3, bar=.75); mel(7.2, ((0, 83), (.25, 86), (.5, 88), (.75, 83), (1.25, 86), (1.5, 91)), .16, .9); mel(8.5, ((0, 86), (.25, 88), (.5, 86), (.75, 83)), .1, .8, .2, bell)
drive(10.4, 13.2, 1.3, (40, 40, 36, 38), (1, 1, 0, 0), 3, step=.2, bar=.8); mel(10.4, ((0, 88), (.4, 91), (.8, 88), (1.2, 86), (1.6, 88), (2., 91), (2.4, 95)), .17, .9)
pad(13.6, 1.9, (52, 55, 59), .07, .4, .4); mel(14.3, ((0, 71), (.35, 67), (.7, 64)), .16, 1.8)
drive(15.6, 19.0, 1.05, (40, 36, 43, 38), (1, 0, 0, 0), 2, bar=1.); mel(16.6, ((0, 76), (.5, 79), (1., 83), (1.5, 81), (2., 79)), .15, 1.1); rise(19.1, 19.9, .8, 52)
for k, q in enumerate(np.arange(20.75, 22.4, .74)): fx.add(q, drum(70, 38, .3), .55, 0, .2); fx.add(q + .2, drum(62, 36, .3), .36, 0, .2)
mu.add(20.6, piano(40, 2.6), .3, 0, .5); mel(21.75, ((0, 64), (.4, 67), (.8, 71), (1.2, 76)), .24, 2.2); pad(21.9, 1.5, (52, 59, 64), .07, 1.1, .05)
drive(23.4, 26.2, 1.4, (40, 36, 43, 38), (1, 0, 0, 0), 3, bar=.7); mel(23.4, ((0, 83), (.25, 86), (.5, 88), (.75, 86), (1., 83), (1.4, 86), (1.65, 88), (1.9, 91), (2.4, 95)), .2, .9)
pad(27.3, 1.6, (52, 59, 64, 67), .09, 1.2, .03); mel(27.7, ((0, 71), (.3, 74), (.6, 76), (.9, 79)), .16, 1.2)
pad(29., 1.03, (62, 67, 71, 74), .10, .85, .02)
drive(30.05, 33.05, 1.35, (43, 38, 40, 36), (0, 0, 1, 0), 3, bar=.75); mel(30.05, ((0, 91), (.25, 95), (.5, 98), (.75, 95), (1., 91), (1.5, 90), (1.75, 91), (2., 95), (2.5, 91)), .25, 1.2)
pad(33.1, 1.6, (55, 62, 67, 71), .07, 1., .1); mel(33.3, ((0, 74), (.4, 79), (.8, 83)), .16, 1.8); rise(34.2, 34.74, .4, 55)
drive(34.75, 36.72, 1.2, (43, 38), (0, 0), 3, bar=1.); warm(34.75, ('G', 'D'), 1., 1.2); mel(34.75, ((0, 86), (.5, 91), (1., 90), (1.5, 86)), .27, 1.4)
drive(36.78, 38.5, 1.4, (40, 36), (1, 0), 3, bar=1.); warm(36.78, ('C', 'D'), .9, 1.1); mel(36.78, ((0, 88), (.25, 91), (.5, 95), (1., 93), (1.35, 95)), .27, 1.3)
finish(gm=.44)
