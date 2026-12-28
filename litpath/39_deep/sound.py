import os, sys; os.environ['DUR'] = '35'; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'kit'))
from snd2 import *; from song import Song
def bubs(t, n, d, g, p0=.7):
    for i in range(n): q = t + d * R.random(); fx.add(q, F(S('drip%d' % (1 + i % 3), 0, .25, p0 * R.uniform(.55, 1.2)), 2500), g * R.uniform(.4, 1), R.uniform(-.4, .4), .4)
for e in EV:
    t, n, v, p = e['t'], e['n'], e['v'], e['p']
    if n == 'chomp': fx.add(t - .5, F(S('whoosh', pitch=.6), 900), .8, 0, .3); fx.add(t, S('chew2', 0, .4, .5), .6); fx.add(t, F(S('slam', pitch=.6), 1200), .9, 0, .3); mu.add(t, drum(150, 36, .8), .6); bubs(t, 26, 1.2, .3)
    elif n == 'deep': fx.add(t, F(S('rumble', 0, 2.4, .6, .02, .8), 500), .5)
    elif n == 'stroke': fx.add(t, F(S('splash2', .05, .6, .55, .08, .25), 700), .28 * v, R.uniform(-.2, .2), .3); bubs(t + .1, 4, .5, .10)
    elif n == 'bubbles': bubs(t, int(50 * v), 1.3, .3 * v); fx.add(t, F(S('gasp', pitch=.8), 900), .3 * v)
    elif n == 'gulp': fx.add(t, F(S('slurp', 0, .5, .8), 1500), .3)
    elif n == 'woodbreak': fx.add(t, F(S('crack1', pitch=.7), 1800), .8, .1, .4); fx.add(t + .1, F(S('creaks', 0, 1.5, .7, .02, .5), 1500), .6, 0, .4); fx.add(t + .15, F(S('boomfar', pitch=.8), 900), .8); bubs(t, 24, 1.3, .22)
    elif n == 'surface': bed('splash2', t, p, .02, 1400, .5); bed('wind', t, p, .05, 900, .7); [fx.add(t + q, F(S('drip%d' % (1 + i % 3), pitch=.8), 3000), .12, R.uniform(-.5, .5), .2) for i, q in enumerate(np.arange(.3, p, .55))]; [fx.add(t + q, S('creaks', .3 * i, .3 * i + .7, .9, .05, .3), .10, .2) for i, q in enumerate(np.arange(.4, p, 1.7))]
    elif n == 'heart': [fx.add(t - 1 + i * .75 + k, S('thud2', pitch=.6), .5 * (1 if k == 0 else .7)) for i in range(4) for k in (0, .22)]
    elif n == 'swellup': fx.add(t, S('boomroll', 0, 1.2, .8, .4, .3), .7, 0, .4)
    elif n == 'glowup': fx.add(t, S('bell', 0, 3, .5, .3, 1.5), .4, 0, .6); fx.add(t + .3, F(S('rumble', 0, 2.4, .8, .5, .8), 700), .5)
    elif n == 'burst': fx.add(t, wide(S('splash')), .9, -.1, .25); fx.add(t + .03, S('splash2', pitch=.8), .7); mu.add(t, drum(150, 36, .8), .6); [fx.add(t + .7 + .09 * i, S('drip%d' % (1 + i % 3), pitch=R.uniform(.8, 1.4)), .2, R.uniform(-.5, .5), .2) for i in range(12)]
    elif n == 'cheerr': fx.add(t, S('crowdroar', .2, 3.2, 1.05, .1, 1.2), .12, .2, .2)
    else: std(t, n, v, p)
bed('rumble', 0, 16.4, .06, 400, .6); bed('rumble', 19.8, 6.6, .07, 350, .6)
s = Song(96, 40)  # e minor
B = s.b * 4
s.pads(0, [0, 0, 5], 'slow', 70, 1); s.ost(0, [0, 0, 5], 'pizz', 86, 1, 2, (0, 4, 2, 4, 7, 4, 2, 4)); s.low(0, [0, 0, 5], 'cello', 92, 0, 1); s.drums(0, 3, 'pulse', 100); s.hit(.62, 0)
s.tune(2.5, [(0, 2, 4), (2, 1, 3), (3, 1, 2), (4, 3, 5), (7, 1, 4)], 'horn', 84, 1)
s.ost(7.5, [3, 0, 4], 'str', 84, 1, 2, (0, 4, 2, 4, 7, 4, 2, 4)); s.pads(7.5, [3, 0, 4], 'slow', 76, 1); s.low(7.5, [3, 0, 4], 'cello', 98, 0, 1); s.drums(7.5, 3, 'pulse', 108); s.tune(7.5, [(0, 3, 5), (3, 1, 6), (4, 2, 7), (6, 2, 4), (8, 4, 6)], 'violin', 92, 1)
s.arp(16.4, [0], 'piano', 66, 1, (0, 4, 7, 9)); s.tune(16.4, [(0, 2, 4), (2, 2, 2), (4, 1.5, 1)], 'cello', 88, 1); s.pads(16.4, [0], 'slow', 44, 0, 3.4)
s.tune(20, [(0, 1.5, 0), (1.5, 1.5, 2), (3, 3, 1)], 'piano', 64, 1); s.n('bass', 20, 4, 28, 60)
s.swell(24.4, 26.35, 0, 'trem', 1); s.roll(25.2, 26.35, 25, 110)
s.tune(26.6, [(0, 2, 4), (2, 1, 6)], 'bell', 60, 1); s.pads(27.3, [2], 'choir', 66, 1, 2.9); s.swell(27.6, 30.3, 4, 'trem', 1); s.roll(28.9, 30.28, 30, 122)
H = [(0, 1.5, 4), (1.5, .5, 5), (2, 2, 6), (4, 1.5, 7), (5.5, .5, 6), (6, 2, 4), (8, 1, 9)]
s.b = 60 / 96; s.full(30.32, [2, 6], H[:6], 1.); s.hit(30.32, 2, 120); 
mu.add(0, s.render(sys.argv[2] + '.song.wav'), 2.2, 0, .05); finish(.6, 1.0, 1.)
