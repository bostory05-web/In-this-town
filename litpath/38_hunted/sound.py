import os, sys; os.environ['DUR'] = '37'; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'kit'))
from snd2 import *; from song import Song
for e in EV:
    t, n, v, p = e['t'], e['n'], e['v'], e['p']
    if n == 'giant': fx.add(t, S('boomfar', pitch=R.uniform(.8, .95)), .42 * v, -.2, .25); fx.add(t, S('thud', pitch=.7), .4 * v)
    elif n == 'roar': fx.add(t, S('rumble', 0, 2.2, .8, .02, .8), .55 * v, 0, .3); fx.add(t, S('snort1', pitch=.45), .5 * v, 0, .4)
    elif n == 'riser': pass
    elif n == 'carhit': fx.add(t, S('crash', pitch=.8), .6 * v, -.2, .2); fx.add(t, S('chaindrop', 0, .8, .9), .3 * v)
    elif n == 'slide': fx.add(t, S('scrape', 0, .9, 1.1, .02, .3), .45 * v)
    elif n == 'heart': [fx.add(t + i * .8 + k, S('thud2', pitch=.7), .5 * (1 if k == 0 else .7)) for i in range(int(p / .8)) for k in (0, .22)]
    elif n == 'shrink': fx.add(t, S('poof', pitch=.8 + .1 * p), .5 * v, .2, .25); fx.add(t, S('flutter', 0, .9, 1. + .06 * p, .01, .3), .35 * v, .2, .2); fx.add(t, S('thud', pitch=.75 + .08 * p), .6 * v)
    elif n == 'poof': fx.add(t, S('flutter2', 0, 1.4, 1, .01, .5), .5 * v, .2, .3); fx.add(t, S('poof'), .5 * v, 0, .3)
    elif n == 'bigdoor': fx.add(t, S('bigdoor', 0, 2.2, .9, .05, .6), .6 * v, .3, .4)
    elif n == 'bells': fx.add(t, S('bell', 0, 3, 1, .003, 1.2), .35 * v, .2, .5)
    else: std(t, n, v, p)
bed('gale', 0, 31, .05, 1200, .8); bed('flutter', 0, 17, .05, 5000, 1.)
s = Song(120, 45); A = 0
s.ost(0, [0, 0, 5, 5], 'str', 92, 0, 4, (0, 0, 2, 0, 4, 0, 2, 1)); s.low(0, [0, 0, 5, 5], 'cello', 100, -1, 2, .8); s.drums(0, 4, 'epic', 104); s.pads(0, [0, 0, 5, 5], 'horn', 74, 0); s.hit(.42, 0)
s.ost(8, [3, 3, 4], 'str', 98, 1, 4, (0, 0, 2, 0, 4, 0, 2, 1)); s.low(8, [3, 3, 4], 'cello', 104, -1, 2, .8); s.drums(8, 3, 'epic', 112); s.pads(8, [3, 3, 4], 'brass', 78, 0); s.pads(8, [3, 3, 4], 'choir', 84, 1); s.tune(8, [(0, 3, 3), (3, 1, 5), (4, 4, 4), (8, 3, 6), (11, 1, 5)], 'horn', 104, 0); s.hit(14., 0)
s.swell(14.2, 16.75, 0, 'trem', 1); s.roll(15.2, 16.7, 40, 118); s.hit(16.8, 0, 122)
M = [(0, 1, 0), (1, 1, 2), (2, 2, 4), (4, 1, 3), (5, 1, 2), (6, 2, 1)]
s.tune(17.7, [(0, 2, 0), (2, 2, 2), (4, 2.5, 1)], 'piano', 74, 1); s.pads(17.6, [0], 'slow', 46, 0, 2.6); s.tune(20.2, [(0, 1, 0), (1, 1, 2), (2, 1, 4), (3, 1, 6)], 'cello', 96, 0); s.roll(20.9, 22.55, 30, 120); s.swell(20.4, 22.6, 4, 'trem', 1)
H = [(0, 1.5, 0), (1.5, .5, 1), (2, 2, 2), (4, 1.5, 4), (5.5, .5, 3), (6, 2, 2), (8, 1.5, 5), (9.5, .5, 4), (10, 1, 3), (11, 1, 2), (12, 2, 1)]
s.full(22.6, [0, 5, 3, 4], H, .98); s.hit(22.6, 0)
s.ev = [e for e in s.ev if not (30.55 < e[1] < 31)]
G = [2, 6, 0, 5]; s.pads(31, [2, 6, 0], 'choir', 96, 1); s.pads(31, [2, 6, 0], 'str', 88, 1); s.pads(31, [2, 6, 0], 'brass', 72, 0); s.low(31, [2, 6, 0], 'cello', 96, -1, 1); s.low(31, [2, 6, 0], 'bass', 96, -1, 1); s.arp(31, [2, 6, 0], 'harp', 84, 2); s.drums(31, 3, 'epic', 100); s.tune(31, [(0, 3, 4), (3, 1, 5), (4, 3, 6), (7, 1, 5), (8, 4, 7)], 'str', 112, 2); s.tune(31, [(0, 3, 4), (3, 1, 5), (4, 3, 6), (7, 1, 5), (8, 4, 7)], 'trumpet', 84, 1); s.hit(31, 2)
mu.add(0, s.render(sys.argv[2] + '.song.wav'), 2.0, 0, .05); finish(.62, 1.0, 1.)
