import os, sys; os.environ['DUR'] = '35'; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'kit'))
from snd2 import *; from song import Song
def metal(t, v=1., p=1.): fx.add(t, F(S('clash%d' % (1 + int(t * 7) % 5), 0, .5, .6 * p, .002, .3), 2600), .30 * v, 0, .3); fx.add(t, S('slam', pitch=.85 * p), .5 * v, 0, .3)
for e in EV:
    t, n, v, p = e['t'], e['n'], e['v'], e['p']
    if n == 'glassfist': fx.add(t, S('thump', pitch=R.uniform(.95, 1.1)), .75 * v, 0, .2); fx.add(t, S('punch', 0, .25, 1.2), .35 * v); fx.add(t, F(S('jarroll', .1, .3, .7, .002, .12), 5000), .25 * v)
    elif n == 'crackle': fx.add(t, S('crack2', 0, .4, 1.6), .5 * v, 0, .2); fx.add(t + .02, S('jarbreak', 0, .35, 1.3, .002, .25), .22 * v)
    elif n == 'smash': fx.add(t, S('jarbreak', pitch=1.), .5 * v, .2, .2); fx.add(t, S('crash', pitch=1.2), .35 * v); fx.add(t + .5, S('piece1'), .3)
    elif n == 'arm': fx.add(t, F(S('grind', 0, .6, 1.3, .02, .1), 3000), .22, .2); metal(t + .42, .5, 1.4)
    elif n == 'gas': fx.add(t, S('sizzle', 0, p, .6, .3, .8), .16, 0, .3)
    elif n == 'drop': metal(t, v); fx.add(t + .03, wide(S('whoosh', pitch=.7)), .5 * v); fx.add(t + .9, F(S('boomfar', pitch=.8), 700), .9 * v, .2, .5); mu.add(t, drum(150, 36, .6), .5 * v)
    elif n == 'clamp': metal(t, 1.1 * v); fx.add(t + .02, S('whoosh2', pitch=.8), .5 * v)
    elif n == 'jerk': metal(t, 1.2, .8); fx.add(t, S('chaindrop', 0, 1.2, .9, .002, .4), .5, 0, .3); mu.add(t, drum(150, 36, .8), .8); fx.add(t + .4, S('creaks', 0, 2.2, .8, .05, .5), .3, 0, .3); fx.add(t + .05, S('gasp'), .25)
    elif n == 'lever': fx.add(t, S('woodhit', pitch=.7), .5 * v); metal(t + .12, .8 * v, 1.3)
    elif n == 'door': fx.add(t, S('sizzle', 0, .7, .8, .01, .4), .3 * v); fx.add(t, S('bigdoor', 0, .9, 1.4, .01, .4), .5 * v, 0, .3)
    elif n == 'grab': fx.add(t, S('thump', pitch=.95), .9); fx.add(t, S('grunt', 0, .5), .22); fx.add(t + 1.0, S('strain', 0, 1.1), .12)
    elif n == 'run': [fx.add(t + .15 * i, S('step%d' % (1 + i % 3), pitch=.9), .4, 0, .25) for i in range(4)]
    elif n == 'knock': [fx.add(t + .2 * i, S('thump', pitch=1.15), .6, -.1, .2) for i in range(4)]
    elif n == 'gold': fx.add(t, S('bell', 0, 2.4, 1., .002, 1.2), .3, 0, .5)
    elif n == 'wave': [fx.add(t + .5 * i ** .72, F(S('bigdoor', 0, .5, R.uniform(1.4, 1.9), .005, .3), 3000), .20, R.uniform(-.7, .7), .5) for i in range(16)]
    elif n == 'alarm': mu.add(t, piano(76, .5), .07 * v, .3, .5); mu.add(t + .18, piano(72, .5), .06 * v, .3, .5)
    elif n == 'cheerr': fx.add(t, S('crowdroar', .2, 4.2, 1., .8, 1.2), .20, 0, .3)
    else: std(t, n, v, p)
bed('rumble', 0, 29.6, .05, 300, .6)
s = Song(120, 38)  # d minor
s.hit(.1, 0); s.ost(0, [0, 0], 'str', 88, 1, 4, (0, 0, 7, 0, 4, 0, 2, 0)); s.low(0, [0, 0, 5], 'cello', 98, 0, 2); s.drums(0, 3, 'epic', 92); s.ost(4, [5], 'str', 84, 1, 4, (0, 0, 7, 0, 4, 0, 2, 0))
s.pads(5.4, [0], 'choir', 48, 1, 3); s.arp(5.6, [0], 'bell', 46, 1, (7, 4, 2, 0)); s.n('bass', 5.4, 3, 26, 74)
s.hit(9.85, 5, 100); s.ost(8.6, [3, 0], 'str', 86, 1, 4, (0, 0, 7, 0, 4, 0, 2, 0)); s.low(8.6, [3, 0, 5], 'cello', 98, 0, 2); s.drums(9.85, 2, 'epic', 96); s.tune(9.9, [(0, 3, 5), (3, 1, 4), (4, 4, 7)], 'horn', 92, 1)
s.ost(12.6, [5, 4], 'str', 92, 1, 4, (0, 7, 4, 7, 2, 7, 4, 7)); s.pads(12.6, [5, 4], 'slow', 78, 1); s.drums(13.85, 1, 'epic', 104); s.roll(14.6, 17.2, 40, 120); s.swell(14.6, 17.2, 4, 'trem', 1)
s.hit(17.75, 0, 122); s.n('bass', 17.75, 3, 26, 84); s.tune(18.4, [(0, 1.5, 4), (1.5, 1.5, 2), (3, 2.5, 1)], 'cello', 84, 1)
s.tune(20.2, [(0, .5, 0), (.5, .5, 2), (1, .5, 4), (1.5, 1.5, 7)], 'bell', 70, 1); s.swell(20.4, 21.5, 0, 'trem', 1); s.hit(21.5, 5, 96)
s.drums(22.5, 1, 'pulse', 100); s.ost(22.5, [5, 2], 'str', 90, 1, 4, (0, 4, 2, 4, 7, 4, 2, 4)); s.low(22.5, [5, 2, 6], 'cello', 98, 0, 1); s.pads(22.5, [5, 2, 6], 'slow', 72, 1); s.tune(22.6, [(0, 2, 4), (2, 2, 7), (4, 3, 8), (7, 1, 7)], 'horn', 88, 1); s.ost(26.5, [6], 'pizz', 80, 1, 2, (0, 4, 2, 4, 7, 4, 2, 4))
s.tune(28.4, [(0, .5, 4), (.5, .5, 6), (1, 1, 9)], 'bell', 74, 1); s.swell(28.2, 29.95, 4, 'trem', 1); s.roll(28.6, 29.95, 40, 122)
s.full(30.0, [5, 2, 6], [(0, 1.5, 4), (1.5, .5, 5), (2, 2, 7), (4, 1.5, 9), (5.5, .5, 8), (6, 2, 6), (8, 2, 9)], 1.); s.hit(30.0, 5, 120)
mu.add(0, s.render(sys.argv[2] + '.song.wav'), 2.0, 0, .05); finish(.6, 1.0, 1.)
