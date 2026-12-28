import os, sys; os.environ['DUR'] = '35'; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'kit'))
from snd2 import *; from song import Song
def grind(t, d, v=1., p=.7): fx.add(t, F(S('grind', 0, d, p, .06, .25), 2600), .42 * v, 0, .15); fx.add(t, S('rumble', 0, d, 1., .1, .3), .35 * v)
for e in EV:
    t, n, v, p = e['t'], e['n'], e['v'], e['p']
    if n == 'slide': grind(t, max(p, .5), v, .8); fx.add(t, S('scrape', 0, min(1.6, max(p, .4)), .85, .02, .2), .5 * v)
    elif n == 'stones': [fx.add(t + .08 * i, S('clay', 0, .25, R.uniform(.7, 1.1)), .3 * v, R.uniform(-.5, .3), .2) for i in range(6)]; fx.add(t, S('rubble', 0, 1.2, 1.1, .02, .6), .3 * v)
    elif n == 'strainh': fx.add(t, S('strain', 0, 1.5, .9), .3 * v)
    elif n == 'roar': fx.add(t, S('crowdroar', .3, .3 + p, .85, .3, .5), .34 * v); [fx.add(t + q, S('step%d' % (1 + i % 4), pitch=.75), .12, R.uniform(-.6, .6), .2) for i, q in enumerate(np.arange(0, p, .16))]
    elif n == 'laugh': fx.add(t, S('crowdlaugh', 0, 1.6, .92, .1, .5), .3 * v)
    elif n == 'kneeh': fx.add(t, S('thud2', pitch=.85), .85); fx.add(t, S('grunt', 0, .7, .88), .45); mu.add(t, drum(150, 36, .9), .8)
    elif n == 'heart': [(mu.add(t + a, drum(62, 40, .3), .6), mu.add(t + a + .22, drum(56, 38, .3), .42)) for a in (0, .85, 1.7, 2.45)]
    elif n == 'eyeo': fx.add(t, S('gasp', pitch=.85), .3); fx.add(t + .1, S('ignite', 0, .5, .8, .02, .3), .25)
    elif n == 'sitd': fx.add(t, S('thud', pitch=R.uniform(.95, 1.2)), .4 * v, R.uniform(-.5, .5)); fx.add(t + .05, S('grunt', 0, .5, R.uniform(.9, 1.15)), .16 * v, R.uniform(-.5, .5))
    elif n == 'stepw': fx.add(t, S('step1', pitch=.7), .7 * v); fx.add(t, S('slam', pitch=.6), .5 * v, 0, .2); grind(t, .5, v); mu.add(t, drum(150, 36, .9), .75 * v)
    elif n == 'grindw': grind(t, p, v)
    elif n == 'topple': fx.add(t, S('creaks', 0, 1.1, .6, .02, .2), .6); fx.add(t + .5, S('whoosh', pitch=.5), .5); fx.add(t + .1, S('gale', 0, .95, .9, .3, .05), .3)
    elif n == 'slamb': fx.add(t, S('slam', pitch=.6), 1., 0, .3); fx.add(t, S('boomfar', pitch=.75), 1.); fx.add(t + .02, wide(S('crash', pitch=.7)), .6); [fx.add(t + .3 + .13 * i, S('clay', 0, .25, R.uniform(.7, 1.1)), .2, R.uniform(-.6, .6), .3) for i in range(8)]; mu.add(t, drum(150, 32, 1.1), .9)
    elif n == 'cheerr': fx.add(t, S('crowdroar', .2, 5., 1., .8, 1.4), .2, 0, .3); fx.add(t + .3, S('crowdclap', .3, 4.4, 1., .6, 1.2), .15)
    elif n == 'glowon': [mu.add(t + .1 * i, piano([74, 78, 81, 86, 90][i % 5], .9), .06, (-1) ** i * .3, .5) for i in range(5)]
    else: std(t, n, v, p)
bed('fire', 0, 16, .05, 700, 1.); bed('rumble', 0, 25, .04, 260, 1.)
s = Song(100, 41)  # f minor
s.hit(.02, 0, 116); s.drums(0, 1, 'epic', 104); s.low(0, [0], 'cello', 106, 0, 1); s.ost(0, [0], 'str', 94, 1, 4, (0, 7, 4, 7, 2, 7, 4, 7))
s.hit(2.4, 5, 110); s.pads(2.4, [5], 'choir', 78, 1, 2.6); s.tune(2.5, [(0, 1.5, 4), (1.5, 2.5, 7)], 'horn', 96, 1); s.low(2.4, [5], 'cello', 104, 0, 2); s.roll(3.6, 4.9, 30, 90)
s.ost(5., [0, 5], 'str', 88, 1, 4, (0, 7, 4, 7, 2, 7, 4, 7)); s.drums(7.4, 1, 'epic', 102); s.low(5., [0, 5], 'cello', 100, 0, 2); s.hit(6.0, 0, 96); s.tune(7.4, [(0, 1, 4), (1, 1, 3), (2, 1.8, 2)], 'horn', 92, 0)
s.hit(10.38, 0, 124); s.swell(10.5, 12.5, 0, 'trem', 1); s.n('bass', 10.4, 2.2, 29, 90)
s.pads(12.6, [3], 'choir', 52, 1, 3.); s.tune(12.7, [(0, 1.5, 7), (1.5, 1.5, 5), (3, 2, 4)], 'cello', 84, 1)
s.ost(16., [5], 'pizz', 84, 1, 2, (0, 4, 7, 9, 7, 4, 2, 4)); s.arp(16., [5], 'bell', 44, 1, (0, 4, 7, 9)); s.low(16., [5], 'cello', 88, 0, 2); s.roll(17.8, 19.5, 26, 110)
s.hit(19.6, 0, 120); s.hit(20.3, 2, 124); s.ost(20.3, [6], 'str', 92, 1, 4, (0, 4, 2, 4, 7, 4, 2, 4)); s.low(20.3, [6], 'cello', 100, 0, 2); s.roll(21.0, 22.18, 36, 122)
s.full(22.2, [5, 2, 6], [(0, 1.5, 4), (1.5, .5, 5), (2, 2, 7), (4, 1.5, 9), (5.5, .5, 8), (6, 2.6, 6)], .95); s.swell(26.6, 28.5, 4, 'trem', 1); s.roll(27.3, 28.5, 40, 124)
s.hit(28.55, 5, 126); s.full(28.55, [5, 2, 6], [(0, 2, 7), (2, 2, 9), (4, 1.5, 11), (5.5, .5, 9), (6, 2, 8), (8, 2.6, 9)], .95); s.pads(34.4, [2], 'choir', 86, 1, .6)
mu.add(0, s.render(sys.argv[2] + '.song.wav'), 2.0, 0, .05); finish(.6, 1.0, 1.)
