import os, sys; os.environ['DUR'] = '35'; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'kit'))
from snd2 import *; from song import Song
for e in EV:
    t, n, v, p = e['t'], e['n'], e['v'], e['p']
    if n == 'chain': fx.add(t, S('chain', pitch=.95), .35 * v, 0, .15)
    elif n == 'haul': fx.add(t, S('step%d' % (1 + int(p) % 4), pitch=.85), .3 * v); fx.add(t + .05, S('scrape', 0, .5, .8, .04, .2), .16, -.2, .1); fx.add(t + .1, S('chaindrop', 0, .35, 1.1, .01, .15), .13, 0, .1)
    elif n == 'slipd': fx.add(t, S('scrape', 0, .5, 1.1, .01, .2), .5); [fx.add(t + .1 + .1 * i, S('clay', 0, .25, .8 + .1 * i), .28, R.uniform(-.4, .4), .2) for i in range(5)]; fx.add(t, S('grunt', 0, .6, .95), .35)
    elif n == 'windg': fx.add(t, S('gale', 0, 2.6, .9, .5, 1.), .2)
    elif n == 'sip': fx.add(t, S('clay', 0, .15, 1.9), .16); fx.add(t + .5, S('creaks', 0, .7, 1.2, .1, .3), .18)
    elif n == 'yank': fx.add(t, S('chaindrop', 0, .8, .85, .002, .4), .7 * v, 0, .2); fx.add(t + .02, S('thud2', pitch=.9), .6 * v); fx.add(t + .03, S('grunt', 0, .6, .9), .35)
    elif n == 'strainh': fx.add(t, S('strain', 0, 1.5, .95), .28 * v)
    elif n == 'grow': fx.add(t, S('squelch', 0, .4, .6), .3 * v); fx.add(t, S('creaks', 0, .6, .7, .01, .3), .3 * v); mu.add(t, drum(110, 38, .5), .45 * v)
    elif n == 'slidel': fx.add(t, S('scrape', 0, 1.75, .8, .1, .1), .55); fx.add(t + .05, S('rubble', 0, 2., 1., .1, .4), .45); fx.add(t, S('rumble', 0, 2.1, 1., .2, .3), .4); [fx.add(t + .15 * i, S('chaindrop', 0, .3, R.uniform(.9, 1.2)), .2, R.uniform(-.3, .3)) for i in range(12)]
    elif n == 'heart': [(mu.add(t + a, drum(62, 40, .3), .5), mu.add(t + a + .22, drum(56, 38, .3), .35)) for a in (0, .85)]
    elif n == 'cut': fx.add(t, S('clash1', pitch=.9), .6 * v, 0, .3); fx.add(t, S('slam', pitch=1.2), .45, 0, .2); fx.add(t + .02, S('chaindrop', 0, 1., .9), .45); fx.add(t + .1, S('whoosh', pitch=.7), .3); mu.add(t, drum(150, 36, .9), .8 * v)
    elif n == 'whirl': [fx.add(t + .06 + a, S('swish', pitch=.85 + .1 * i), .22 + .05 * i, (-1) ** i * .4) for i, a in enumerate((0, .42, .78))]; fx.add(t, S('chain', 0, 1., 1.2), .2)
    elif n == 'throwc': fx.add(t, S('whoosh', pitch=.95), .6); fx.add(t + .05, S('chain', 0, .8, 1.3), .35, .2, .2)
    elif n == 'hookin': fx.add(t, S('clash2', pitch=1.1), .4, .3, .4); fx.add(t + .02, S('clay', 0, .3, .9), .4, .3, .3)
    elif n == 'gripc': fx.add(t, S('chaindrop', 0, .22, R.uniform(1.1, 1.3), .004, .12), .24, (-1) ** int(p) * .15, .1); fx.add(t, S('step2', pitch=.9), .16)
    elif n == 'topw': fx.add(t, S('wind', 0, 5.2, 1., .8, 1.5), .16)
    else: std(t, n, v, p)
bed('wind', 0, 35, .05, 900, 1.)
s = Song(104, 38)  # d minor
s.low(0, [0, 0], 'cello', 100, 0, 2); s.ost(0, [0, 0], 'str', 88, 1, 4, (0, 7, 4, 7, 2, 7, 4, 7)); s.hit(.85, 0, 116); s.drums(.0, 1, 'epic', 96)
s.hit(2.4, 5, 100); s.pads(2.4, [5], 'choir', 66, 1); s.tune(2.5, [(0, 2, 4), (2, 2.3, 7)], 'horn', 84, 1)
s.drums(5., 2, 'trap', 96); s.ost(5., [0, 5], 'pizz', 90, 1, 2, (0, 7, 4, 7, 2, 7, 4, 1)); s.low(5., [0, 5, 3], 'cello', 98, 0, 2); s.tune(5.1, [(0, 1.5, 4), (1.5, .5, 3), (2, 2, 2)], 'clean', 68, 1); s.hit(8.35, 0, 112)
s.hit(10.55, 0, 90); s.hit(11.15, 2, 100); s.hit(11.75, 4, 110); s.ost(10.2, [5], 'str', 88, 1, 4, (0, 4, 2, 4, 7, 4, 2, 4)); s.swell(12.2, 13.4, 5, 'trem', 1)
s.drums(13.45, 1, 'epic', 112); s.ost(13.4, [0], 'str', 100, 1, 4, (0, 7, 4, 7, 2, 7, 4, 7)); s.low(13.4, [0], 'cello', 108, 0, 2); s.hit(15.35, 0, 122)
s.pads(16.3, [3], 'choir', 58, 1, 2.6); s.tune(16.4, [(0, 1.5, 7), (1.5, 1.5, 5), (3, 1.4, 4)], 'cello', 88, 1); s.roll(19.0, 19.9, 40, 108); s.hit(19.95, 0, 112); s.hit(20.8, 3, 118); s.hit(21.65, 4, 124); s.ost(19.95, [5], 'str', 86, 1, 4, (0, 4, 2, 4, 7, 4, 2, 4))
s.arp(22.6, [2], 'bell', 52, 1, (0, 4, 7, 9)); s.roll(23.0, 23.9, 30, 112); s.swell(24.0, 25.36, 4, 'trem', 1); s.hit(24.67, 4, 96)
s.hit(25.4, 5, 122); s.full(25.4, [5, 2, 6, 0], [(0, 1.5, 4), (1.5, .5, 5), (2, 2, 7), (4, 1.5, 9), (5.5, .5, 8), (6, 1.3, 6), (7.3, .7, 8), (8, 2, 9), (10, 2, 11), (12, 1.5, 12), (13.5, 2.2, 11)], 1.); s.hit(29.6, 2, 124); s.pads(34.6, [2], 'choir', 86, 1, .4)
mu.add(0, s.render(sys.argv[2] + '.song.wav'), 2.0, 0, .05); finish(.6, 1.0, 1.)
