import os, sys; os.environ['DUR'] = '35'; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'kit'))
from snd2 import *; from song import Song
def click(t, v=1., p=1.): fx.add(t, S('desk1', 0, .25, 1.5 * p, .001, .1), .35 * v); fx.add(t + .01, S('thud2', pitch=.8 * p), .4 * v)
for e in EV:
    t, n, v, p = e['t'], e['n'], e['v'], e['p']
    if n == 'swipe': fx.add(t, F(S('whoosh', pitch=.55), 2500), .5 * v); fx.add(t, F(S('gale', 0, 1.2, .6, .2, .5), 900), .3 * v)
    elif n == 'off': click(t, 1.2 * v, .8); mu.add(t, drum(150, 34, .9), .8 * v); fx.add(t, S('slam', pitch=.55), .35 * v, 0, .3)
    elif n == 'offs': [click(t + p * (i / 18) ** 1.0, .55 - .015 * i, 1 - .015 * i) for i in range(18)]; fx.add(t + p, S('boomfar', pitch=.7), .7 * v)
    elif n == 'tick': [fx.add(t + .5 * i, S('clocktick', 0, .4, 1.), .3 * v) for i in range(4)]; [fx.add(t + .16 * i, S('pencil', 0, .2, R.uniform(.9, 1.1)), .16) for i in range(3)]
    elif n == 'wake': fx.add(t, S('gasp', pitch=1.05), .3); fx.add(t, S('desk2'), .4)
    elif n == 'giant': fx.add(t, S('slam', pitch=.45), .9 * v, -.2, .4); fx.add(t, S('boomfar', pitch=.6), 1. * v); mu.add(t, drum(120, 30, 1.2), .9 * v); fx.add(t + .1, S('jarroll', 0, .6, 1.2, .02, .4), .1 * v)
    elif n == 'loom': fx.add(t, F(S('gale', 0, 2.2, .5, .5, .6), 700), .7 * v); fx.add(t, S('rumble', 0, 2.2, .7, .4, .5), .9 * v); fx.add(t + .5, S('creaks', 0, 1.2, .6, .1, .4), .3 * v)
    elif n == 'voice': fx.add(t, F(S('moan', pitch=.5), 900), .55, 0, .3); mu.add(t, drum(90, 30, 1.2), .7)
    elif n == 'tug': fx.add(t, S('strain', 0, 1.1, 1., .01, .2), .3); [fx.add(t + .17 * i, S('desk%d' % (1 + i % 2), pitch=.9), .35) for i in range(6)]; fx.add(t, S('creaks', 0, 1.1, 1.2, .02, .2), .3)
    elif n == 'match': fx.add(t, S('ignite', 0, .5, 1.3, .005, .3), .7); fx.add(t + .1, S('sizzle', 0, .6, 1.3, .02, .4), .15); mu.add(t, piano(74, 1.6), .09, 0, .4)
    elif n == 'spark': fx.add(t, S('sizzle', 0, .5, 1.6, .002, .3), .4); fx.add(t, S('crack2', pitch=1.6), .3); click(t, 1)
    elif n == 'pull': fx.add(t - .15, S('creaks', 0, .3, 1.4, .01, .1), .4); fx.add(t, S('bigdoor', 0, .8, 1.4, .003, .4), .8); click(t, 1.6, .7); mu.add(t, drum(150, 36, 1.), .9); fx.add(t + .02, S('ignite', 0, .5, .7, .005, .3), .6)
    elif n == 'ons': [click(t + p * i / 26, .3 + .015 * i, .9 + .02 * i) for i in range(26)]; [mu.add(t + .1 * i, piano([62, 66, 69, 74, 78, 81, 86, 90][i % 8] , .8), .035, R.uniform(-.6, .6), .5) for i in range(22)]; fx.add(t, S('whoosh2', pitch=.7), .5)
    elif n == 'howl': fx.add(t, F(S('moan', pitch=.42), 1200), .7, 0, .4); fx.add(t, F(S('gale', 0, 2., .6, .1, .6), 1200), .45)
    elif n == 'cracks_': [fx.add(t + p * i / 7, S(['crack1', 'crack2', 'cracks', 'cracks2'][i % 4], pitch=.8 + .04 * i), .5 + .04 * i, R.uniform(-.3, .3), .2) for i in range(7)]
    elif n == 'breaks': fx.add(t, S('jarbreak', pitch=.55), .8, 0, .3); fx.add(t, S('boomfar', pitch=.8), 1.); fx.add(t, wide(S('crash', pitch=.7)), .6); [fx.add(t + .5 + .12 * i, S('debris%d' % (1 + i % 2), pitch=.8), .22, R.uniform(-.6, .6), .3) for i in range(5)]
    elif n == 'cheerr': fx.add(t, S('crowdroar', .2, 3.4, 1.05, .4, 1.4), .24 * v, 0, .4); fx.add(t + .3, S('crowdclap', .3, 3., 1., .5, 1.2), .14 * v, 0, .3)
    elif n == 'number': [click(t + .075 * i, .5, 1 + .02 * i) for i in range(12)]; [mu.add(t + .11 * i, piano([62, 66, 69, 74, 78, 81, 86][i], 1.3), .07, (-1) ** i * .3, .5) for i in range(7)]
    else: std(t, n, v, p)
bed('wind', 0, 22, .03, 700, 1.)
s = Song(92, 36)  # c minor
s.hit(.02, 0, 112); s.low(0, [0], 'cello', 100, 0, 1); s.ost(0, [0], 'trem', 82, 1, 2, (0, 7, 3, 7)); s.pads(2.4, [5], 'choir', 60, 1, 2.6)
s.ost(5., [0], 'pizz', 74, 1, 2, (0, 4, 7, 4)); s.tune(5.1, [(0, 1.5, 4), (1.5, 1.6, 2)], 'cello', 78, 1)
s.low(7.4, [0], 'cello', 112, 0, 1); s.drums(7.4, 1, 'epic', 96); s.tune(7.5, [(0, 1.5, 0), (1.5, 1.5, 1)], 'horn', 90, -1)
s.swell(9.8, 11.6, 0, 'trem', 1); s.ost(12.2, [0], 'str', 90, 1, 4, (0, 7, 4, 7, 2, 7, 4, 7)); s.roll(13.2, 14.36, 26, 118); s.hit(14.38, 0, 124)
s.pads(17., [5], 'choir', 56, 1, 2.6); s.tune(17.1, [(0, 1.5, 4), (1.5, 1, 5), (2.5, 1.4, 7)], 'cello', 84, 1)
s.ost(19.6, [4], 'str', 94, 1, 4, (0, 7, 4, 7, 2, 7, 4, 7)); s.roll(19.9, 21.1, 28, 124); s.hit(21.15, 5, 126)
s.full(22.1, [5, 2], [(0, 1.5, 4), (1.5, .5, 5), (2, 2, 7), (4, 1.5, 9), (5.5, .5, 8), (6, 2, 6)], .92); s.roll(25.4, 26.5, 34, 126); s.hit(26.55, 5, 127)
s.full(27.3, [2, 6, 5], [(0, 2, 7), (2, 2, 9), (4, 1.5, 11), (5.5, .5, 9), (6, 2, 8), (8, 3.5, 9)], .92); s.pads(34.0, [2], 'choir', 84, 1, 1.)
mu.add(0, s.render(sys.argv[2] + '.song.wav'), 2.0, 0, .05); finish(.6, 1.0, 1.)
