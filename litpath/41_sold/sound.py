import os, sys; os.environ['DUR'] = '35'; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'kit'))
from snd2 import *; from song import Song
def metal(t, v=1., p=1.): fx.add(t, F(S('clash%d' % (1 + int(t * 7) % 5), 0, .5, .6 * p, .002, .3), 2600), .30 * v, 0, .3); fx.add(t, S('slam', pitch=.85 * p), .5 * v, 0, .3)
for e in EV:
    t, n, v, p = e['t'], e['n'], e['v'], e['p']
    if n == 'servo': fx.add(t, F(S('grind', 0, .7, 1.5, .03, .2), 3500), .22 * v, .2, .2); fx.add(t, S('chain', 0, .6, 1.2, .02, .2), .16 * v, .3, .2)
    elif n == 'rip': fx.add(t, S('whoosh2', pitch=1.1), .6); fx.add(t, S('paper', .1, .5, .8), .35); fx.add(t + .02, S('gasp'), .35, -.2, .2)
    elif n == 'chomp': metal(t, 1.1, .8); fx.add(t, S('chew2', 0, .4, .55), .55); fx.add(t + .02, S('jarbreak', 0, .5, 1.4, .002, .3), .22); mu.add(t, drum(150, 36, .8), .6)
    elif n == 'phone': fx.add(t, S('thump', pitch=1.4), .35); mu.add(t + .03, piano(88, .6), .10, .2, .4); mu.add(t + .13, piano(93, .8), .09, .2, .4)
    elif n == 'crowd': [fx.add(t + q, S('step%d' % (1 + i % 3), pitch=R.uniform(.7, .85)), .07, R.uniform(-.6, .6), .4) for i, q in enumerate(np.arange(0, p, .19))]
    elif n == 'next': fx.add(t, S('bell', 0, 1.2, 1.5, .002, .8), .35, .2, .3); metal(t, .4, 1.3)
    elif n == 'shove': fx.add(t, S('thud2', pitch=1.1), .5); fx.add(t, S('swish'), .3)
    elif n == 'clamp': metal(t, 1.2); fx.add(t, S('chaindrop', 0, .7, 1., .002, .3), .3); mu.add(t, drum(150, 40, .7), .5)
    elif n == 'drain': fx.add(t, S('wind', 0, 2., .7, .6, .6), .22); fx.add(t, S('sizzle', 0, 1.8, .7, .4, .6), .08)
    elif n == 'pull': fx.add(t, S('strain', 0, 1.3), .2 * v); fx.add(t, S('creaks', 0, 1.0, .9, .02, .3), .28 * v); fx.add(t, S('grunt', 0, .5), .22 * v)
    elif n == 'slide': fx.add(t, S('scrape', 0, .8, .9, .03, .3), .4 * v)
    elif n == 'slip': fx.add(t, S('swish', pitch=1.1), .4); fx.add(t + .02, S('gasp'), .3)
    elif n == 'jump': fx.add(t, S('whoosh', pitch=1.), .6); fx.add(t, S('grunt', 0, .5, 1.05), .25); metal(t, .4, 1.4)
    elif n == 'pane': fx.add(t, S('thump', pitch=1.), .85); fx.add(t, S('punch', 0, .25, 1.1), .4); fx.add(t + .01, S('crack2', 0, .4, 1.5), .45, 0, .2)
    elif n == 'break': fx.add(t, S('jarbreak', pitch=.8), .9, 0, .3); fx.add(t + .02, wide(S('crash', pitch=1.1)), .6); fx.add(t, S('boomfar', pitch=.9), .7); mu.add(t, drum(150, 36, .8), .7)
    elif n == 'shake': fx.add(t, S('grind', 0, 1.35, .8, .2, .02), .4); fx.add(t, S('rumble', 0, 1.4, 1., .3, .02), .5); [metal(t + .1 + .17 * i, .25 + .04 * i, 1.1) for i in range(7)]
    elif n == 'explode': fx.add(t, wide(S('thunder1', 0, 2.6, .9, .002, 1.5)), .6); fx.add(t, S('boomfar', pitch=.8), 1.); fx.add(t + .02, S('crash', pitch=.8), .7, 0, .3); mu.add(t, drum(150, 34, 1.), .9); [fx.add(t + .8 + .16 * i, S('debris%d' % (1 + i % 2), 0, .8, R.uniform(.9, 1.2)), .25, R.uniform(-.5, .5), .3) for i in range(6)]
    elif n == 'sparkle': [mu.add(t + .11 * i, piano([76, 79, 83, 88, 91][i % 5] + 12 * (i // 10), .8), .045, R.uniform(-.5, .5), .5) for i in range(18)]
    elif n == 'drop': fx.add(t, S('clay', 0, .2, 1.3), .2, R.uniform(-.5, .5), .2); fx.add(t + .03, S('crack2', 0, .2, 2.), .12, R.uniform(-.5, .5))
    elif n == 'cheerr': fx.add(t, S('crowdroar', .2, 4., 1., .8, 1.2), .24, 0, .3); fx.add(t + .3, S('crowdclap', .3, 3.8, 1., .6, 1.), .16)
    else: std(t, n, v, p)
bed('rumble', 0, 21.8, .05, 300, .6)
s = Song(100, 43)  # g minor
s.hit(.72, 0, 110); s.low(0, [0, 0], 'cello', 96, 0, 2); s.ost(0, [0, 0], 'pizz', 90, 1, 2, (0, 7, 4, 7, 2, 7, 4, 1)); s.drums(.72, 2, 'trap', 88); s.hit(1.25, 0, 100)
s.ost(5.6, [0, 5], 'pizz', 92, 1, 2, (0, 7, 4, 7, 2, 7, 4, 1)); s.low(4.8, [0, 5, 3], 'cello', 98, 0, 2); s.drums(5.6, 2, 'trap', 96); s.pads(5.6, [0, 5], 'slow', 60, 1); s.tune(5.7, [(0, 1.5, 4), (1.5, .5, 3), (2, 2, 2), (4, 1.5, 4), (5.5, 2, 1)], 'clean', 66, 1)
s.arp(8.1, [5], 'bell', 50, 1, (0, 4, 7, 9)); s.hit(11.62, 0, 108); s.swell(11.7, 13.8, 0, 'trem', 1); s.n('bass', 11.62, 2, 31, 84); s.tune(11.8, [(0, 1, 7), (1, 1, 6), (2, 1.2, 5)], 'cello', 86, 1)
s.drums(13.9, 1, 'epic', 108); s.ost(13.8, [0, 5], 'str', 94, 1, 4, (0, 7, 4, 7, 2, 7, 4, 7)); s.low(13.8, [0, 5], 'cello', 104, 0, 2); s.tune(13.9, [(0, 2, 4), (2, 2, 7), (4, 2, 8)], 'horn', 94, 1); s.roll(16.2, 17.4, 40, 110)
s.pads(17.4, [3], 'choir', 62, 1, 2.6); s.tune(17.5, [(0, 1, 7), (1, 1, 5), (2, 1.8, 4)], 'cello', 84, 1); s.roll(19.2, 20.7, 30, 118); s.swell(18.8, 20.7, 4, 'trem', 1); s.hit(20.75, 5, 112)
s.drums(22.2, 1, 'epic', 100); s.ost(22.2, [5], 'str', 90, 1, 4, (0, 4, 2, 4, 7, 4, 2, 4)); s.low(22.2, [5], 'cello', 100, 0, 2); s.hit(24.75, 2, 116); s.swell(25.2, 27.3, 4, 'trem', 1); s.roll(25.8, 27.32, 40, 124)
s.hit(27.35, 5, 124); s.full(27.35, [5, 2, 6], [(0, 1.5, 4), (1.5, .5, 5), (2, 2, 7), (4, 1.5, 9), (5.5, .5, 8), (6, 2, 6), (8, 2, 9), (10, 1.5, 11)], 1.); s.pads(34.55, [2], 'choir', 90, 1, .5)
mu.add(0, s.render(sys.argv[2] + '.song.wav'), 2.0, 0, .05); finish(.6, 1.0, 1.)
