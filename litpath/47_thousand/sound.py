import os, sys; os.environ['DUR'] = '35'; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'kit'))
from snd2 import *; from song import Song
for e in EV:
    t, n, v, p = e['t'], e['n'], e['v'], e['p']
    if n == 'hitb': fx.add(t, S('punch', pitch=.9), .95 * v); fx.add(t, S('thump', pitch=.7), .8 * v); fx.add(t, S('woodhit', pitch=.6), .3 * v, 0, .2); fx.add(t + .04, S('grunt', 0, .5, 1.1), .25 * v); mu.add(t, drum(150, 38, .8), .8 * v)
    elif n == 'fall': fx.add(t, S('thud', pitch=.7), .7 * v); fx.add(t, S('slam', pitch=.8), .35 * v, 0, .2); fx.add(t + .03, S('scrape', 0, .5, .9, .02, .3), .25 * v)
    elif n == 'mark': [fx.add(t + .1 * i, S('scrape2', 0, .18, 1.6, .005, .08), .3 * v) for i in range(1)]
    elif n == 'swishf': fx.add(t, S('swish', pitch=R.uniform(.9, 1.1)), .3 * v); fx.add(t + .16, S('whoosh2', pitch=1.3), .2 * v)
    elif n == 'post': fx.add(t, S('woodhit', pitch=R.uniform(.7, .85)), .6 * v); fx.add(t, S('thump', pitch=1.1), .4 * v); fx.add(t - .1, S('swish', pitch=1.2), .16)
    elif n == 'blockh': fx.add(t, S('woodhit', pitch=R.uniform(.9, 1.1)), .55 * v); fx.add(t, S('punch', pitch=1.25), .45 * v); fx.add(t - .1, S('swish', pitch=1.1), .22 * v); mu.add(t, drum(170, 60, .3), .5 * v)
    elif n == 'clashb': fx.add(t, S('punch', pitch=.75), .9 * v); fx.add(t, S('crack1', pitch=.7), .4 * v); fx.add(t, S('boomfar', pitch=1.1), .6 * v); mu.add(t, drum(150, 36, .9), .8 * v)
    elif n == 'leap': fx.add(t, S('whoosh', pitch=.8), .5); fx.add(t, S('step1', pitch=.8), .5)
    elif n == 'smash': fx.add(t, S('slam', pitch=.5), 1., 0, .35); fx.add(t, S('boomfar', pitch=.65), 1.1); fx.add(t, wide(S('crash', pitch=.65)), .55); fx.add(t, S('punch', pitch=.6), .8); fx.add(t + .05, S('rubble', 0, 1.4, .8, .01, .7), .5); mu.add(t, drum(150, 30, 1.3), 1.)
    elif n == 'scratch': [fx.add(t + .16 * i, S('scrape2', 0, .16, 1.5, .005, .08), .28) for i in range(4)]
    elif n == 'rise_': fx.add(t, S('strain', 0, .9, .9, .05, .3), .22); fx.add(t + .35, S('step2'), .3)
    elif n == 'stopair': fx.add(t - .12, S('whoosh', pitch=1.1), .5); fx.add(t + .02, F(S('gale', 0, 1., 1.1, .01, .7), 3000), .4)
    elif n == 'bow': fx.add(t, S('flap', 0, .4, .7, .02, .2), .2); mu.add(t, piano(62, 2.), .1, 0, .5)
    elif n == 'doorop': fx.add(t, S('creaks', 0, 2., .5, .1, .5), .6, 0, .3); fx.add(t, S('bigdoor', pitch=.6), .8, 0, .3); fx.add(t + .1, S('rumble', 0, 2.2, .9, .3, .6), .8); fx.add(t, S('grind', 0, 2., .6, .2, .5), .3)
    elif n == 'lightup': [mu.add(t + .11 * i, piano([62, 66, 69, 74, 78, 81, 86][i], 1.3), .07, (-1) ** i * .3, .5) for i in range(7)]
    elif n == 'bows': [fx.add(t + .28 * i, S('flap', 0, .35, R.uniform(.6, .9), .02, .2), .14, R.uniform(-.7, .7), .3) for i in range(11)]
    else: std(t, n, v, p)
bed('wind', 0, 35, .03, 900, 1.); bed('rain', 8.6, 11., .06, 5000, 1.); bed('rain', 16.6, 19.2, .06, 5000, 1.)
s = Song(104, 38)  # d minor
s.hit(.02, 0, 118); s.ost(0.1, [0], 'str', 88, 1, 4, (0, 7, 4, 7, 2, 7, 4, 7)); s.low(0, [0], 'cello', 100, 0, 1); s.tune(2.3, [(0, 1.5, 4), (1.5, 1.5, 2)], 'horn', 90, 0)
s.ost(4.4, [0, 5], 'str', 92, 1, 4, (0, 7, 4, 7, 2, 7, 4, 7)); s.drums(4.4, 2, 'epic', 100); s.low(4.4, [0, 5], 'cello', 102, 0, 2)
s.ost(8.6, [3], 'pizz', 90, 1, 2, (0, 4, 7, 4, 2, 4, 7, 9)); s.low(8.6, [3], 'cello', 96, 0, 2); s.roll(10.2, 11., 24, 100)
s.ost(11., [0, 5], 'str', 98, 1, 4, (0, 7, 4, 7, 2, 7, 4, 7)); s.drums(11., 1, 'epic', 106); s.hit(12.72, 4, 118); s.swell(13.5, 14.95, 0, 'trem', 1); s.hit(15.06, 0, 127)
s.pads(16.6, [5], 'choir', 54, 1, 2.6); s.tune(16.7, [(0, 1.5, 4), (1.5, 1, 2), (2.5, 1.8, 0)], 'cello', 84, 1)
s.ost(19.2, [0], 'trem', 78, 1, 2, (0, 7, 3, 7)); s.roll(20.0, 21.4, 28, 122)
s.ost(21.4, [0], 'str', 108, 1, 4, (0, 7, 4, 7, 2, 7, 4, 7)); s.drums(21.4, 1, 'epic', 118); s.low(21.4, [0], 'cello', 110, 0, 1); s.hit(23.8, 4, 122)
s.pads(24.2, [5], 'choir', 46, 1, 1.4); s.pads(25.6, [2], 'choir', 62, 1, 2.4); s.tune(25.7, [(0, 1.5, 4), (1.5, 1, 5), (2.5, 1.6, 7)], 'cello', 86, 1)
s.swell(28.2, 30.5, 4, 'trem', 1); s.roll(29.2, 30.55, 30, 124); s.hit(30.6, 5, 126)
s.full(30.6, [5, 2], [(0, 2, 7), (2, 2, 9), (4, 1.5, 11), (5.5, .5, 9), (6, 2, 8)], .95); s.pads(34.6, [2], 'choir', 84, 1, .5)
mu.add(0, s.render(sys.argv[2] + '.song.wav'), 2.5, 0, .05); finish(.6, 1.0, 1.)
