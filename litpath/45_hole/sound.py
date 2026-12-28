import os, sys; os.environ['DUR'] = '35'; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'kit'))
from snd2 import *; from song import Song
for e in EV:
    t, n, v, p = e['t'], e['n'], e['v'], e['p']
    if n == 'dig': fx.add(t, S('coal' if p % 2 else 'rubble', 0, .45, R.uniform(.95, 1.15), .004, .2), .4 * v, 0, .12); fx.add(t, S('clay', 0, .3, .8), .4); fx.add(t + .28, S('swish', pitch=.8), .1); fx.add(t + .75, S('rubble', 0, .5, 1.2, .02, .3), .12, .4)
    elif n == 'laugh': fx.add(t, S('crowdlaugh', .1, .1 + p, .95, .08, .4), .36 * v, 0, .1)
    elif n == 'dirt': fx.add(t, S('rubble', 0, 1., 1., .01, .4), .5 * v); fx.add(t - .05, S('swish', pitch=.7), .2); [fx.add(t + .3 + .06 * i, S('clay', 0, .25, R.uniform(.8, 1.2)), .2) for i in range(5)]
    elif n == 'drop': fx.add(t + .5, S('clang' if os.path.exists(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../audio/sfx/clang.flac')) else 'thud', pitch=1.2), .4 * v, 0, .3)
    elif n == 'rainon': fx.add(t, F(S('waterfall' if os.path.exists(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../audio/sfx/waterfall.flac')) else 'wind', 0, p, 1.2, .2, .3), 5000), .1 * v); fx.add(t + .2, S('thunder1', 0, 1.4, 1., .02, .6), .2)
    elif n == 'windon': fx.add(t, S('gale', 0, p, .9, .3, .4), .2 * v)
    elif n == 'ladder': fx.add(t, S('creaks', 0, 1., 1.1, .02, .2), .4); [fx.add(t + .1 + .13 * i, S('thud2', pitch=1.5 + .03 * i), .22, .3) for i in range(9)]
    elif n == 'lampoff': fx.add(t, S('sizzle', 0, .7, 1., .005, .5), .3); fx.add(t, S('click' if os.path.exists(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../audio/sfx/click.flac')) else 'thud2', pitch=1.3), .3)
    elif n == 'getup': fx.add(t, S('grunt', 0, .8, .92), .32); fx.add(t + .1, S('scrape', 0, .5, 1.1, .02, .2), .3)
    elif n == 'strike': fx.add(t, S('crack1'), .7); fx.add(t, S('slam', pitch=.7), .6, 0, .3); fx.add(t + .05, S('rubble', 0, 1.4, .8, .02, .7), .5, 0, .3); [mu.add(t + .06 * i, piano([62, 69, 74, 78, 81][i], .9), .08, 0, .5) for i in range(5)]
    elif n == 'hush': fx.add(t, S('rumble', 0, 1.9, .8, .4, .3), .9); fx.add(t + .3, S('thunder2', 0, 1.6, .85, .05, .6), .5); fx.add(t + .5, S('gasp', pitch=.95), .25)
    elif n == 'waveon': fx.add(t, F(S('gale', 0, p, .7, .3, .2), 2500), .4 * v); fx.add(t, S('rumble', 0, p, .9, .2, .2), .8 * v); fx.add(t + .8, S('crash', pitch=.6), .35 * v, -.4); fx.add(t + 1.2, S('splash', pitch=.6), .45 * v, -.3)
    elif n == 'panic': fx.add(t, S('crowdroar', .3, .3 + p, 1.15, .1, .4), .28 * v); [fx.add(t + q, S('step%d' % (1 + i % 4), pitch=1.1), .14, R.uniform(-.6, .6)) for i, q in enumerate(np.arange(0, p, .11))]
    elif n == 'lampon': fx.add(t, S('ignite', 0, .5, 1., .01, .3), .5); mu.add(t, piano(74, 1.4), .08, 0, .4)
    elif n == 'lidshut': fx.add(t, S('bigdoor', 0, 1.2, .9, .01, .5), .8); fx.add(t, S('slam', pitch=.8), .8, 0, .2)
    elif n == 'crashw': fx.add(t, S('splash2', pitch=.5), .9); fx.add(t, S('boomfar', pitch=.8), 1.); fx.add(t, F(S('gale', 0, 1.2, .7, .01, .4), 3000), .5)
    elif n == 'under': fx.add(t, F(S('rumble', 0, 2.4, .7, .05, .8), 200), 1.1); fx.add(t + .2, S('creaks', 0, 1., .6, .1, .3), .3, 0, .4); [fx.add(t + .3 + .4 * i, S('splash', 0, .3, 2.2, .005, .2), .1, R.uniform(-.5, .5), .4) for i in range(4)]; fx.add(t + .5, S('gasp', pitch=1.1), .15, .4)
    elif n == 'glowup': [mu.add(t + .12 * i, piano([62, 66, 69, 74, 78, 81, 86][i], 1.2), .06, (-1) ** i * .3, .5) for i in range(7)]
    elif n == 'cheerr': fx.add(t, S('crowdroar', .2, 4.4, 1., .5, 1.4), .3, 0, .35); fx.add(t + .3, S('crowdclap', .3, 4., 1., .5, 1.2), .2, 0, .3)
    else: std(t, n, v, p)
bed('wind', 0, 18, .035, 800, 1.)
s = Song(96, 38)  # d minor
s.hit(.02, 0, 104); s.ost(0, [0, 5], 'pizz', 92, 1, 2, (0, 4, 7, 4, 2, 4, 7, 9)); s.low(0, [0, 5], 'cello', 86, 0, 2)
s.ost(5., [0, 5], 'str', 74, 1, 4, (0, 4, 7, 4, 2, 4, 7, 4)); s.drums(5., 2, 'epic', 88); s.low(5., [0, 5], 'cello', 98, 0, 2); s.tune(5., [(0, 1.5, 4), (1.5, .5, 3), (2, 2, 2), (4, 1.5, 4), (5.5, .5, 5), (6, 2, 7)], 'horn', 84, 0)
s.pads(10., [3], 'choir', 56, 1, 2.6); s.tune(10.2, [(0, 1.5, 7), (1.5, 2, 5)], 'cello', 84, 1)
s.tune(12.7, [(0, 1, 4), (1, 1, 2), (2, 1.4, 0)], 'cello', 78, 0); s.hit(14.82, 5, 112); s.pads(14.82, [5], 'choir', 66, 1, .6)
s.ost(15.4, [0], 'pizz', 84, 1, 2, (0, 4, 7, 4)); s.swell(16.2, 17.8, 0, 'trem', 1); s.roll(16.6, 17.8, 26, 116)
s.hit(17.8, 0, 122); s.ost(17.8, [0, 1], 'str', 100, 1, 4, (0, 7, 4, 7, 2, 7, 4, 7)); s.drums(17.8, 2, 'epic', 112); s.low(17.8, [0, 1], 'cello', 108, 0, 1)
s.pads(20.2, [5], 'choir', 84, 1, 2.4); s.tune(20.7, [(0, 1.5, 4), (1.5, 1.6, 7)], 'horn', 100, 1)
s.ost(22.8, [3], 'str', 104, 1, 4, (0, 7, 4, 7, 2, 7, 4, 7)); s.roll(23.4, 24.6, 34, 124); s.hit(24.65, 4, 124); s.hit(24.92, 0, 126)
s.pads(26.4, [5], 'strpad' if 'strpad' in getattr(s, 'P', {}) else 'choir', 58, 1, 1.5); s.arp(26.4, [5], 'bell', 46, 1, (0, 4, 7, 9))
s.swell(27.0, 28.2, 5, 'trem', 1); s.full(28.2, [5, 2, 6], [(0, 2, 7), (2, 2, 9), (4, 1.5, 11), (5.5, .5, 9), (6, 2, 8), (8, 2.6, 9)], .95); s.pads(34.2, [2], 'choir', 86, 1, .8)
mu.add(0, s.render(sys.argv[2] + '.song.wav'), 2.0, 0, .05); finish(.6, 1.0, 1.)
