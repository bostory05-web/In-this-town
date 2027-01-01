# 77: He Sold Everything (major key: the family theme, quiet at the pawn shop, big again on the plane)
import os, sys; os.environ['DUR'] = '32'; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'kit'))
from riser import *
from song import MAJ
FT = ['step1', 'step2', 'step3', 'step4']
TAB.update({
 'run': lambda t, v, p: fx.add(t, S(FT[int(p) % 4], pitch=1.1), .42 * v), 'walk': lambda t, v, p: fx.add(t, S(FT[int(p) % 4], pitch=.85), .5 * v),
 'crumple': lambda t, v, p: (fx.add(t, S('paper', 0, .8, 1.05, .003, .2), .9 * v), fx.add(t + .25, S('news', 0, .5, 1.2, .01, .2), .5 * v)),
 'bin': lambda t, v, p: (fx.add(t, S('lid', pitch=1.1), .4 * v), fx.add(t, S('thump', pitch=1.1), .35 * v)),
 'jet': lambda t, v, p: (fx.add(t, S('rumble', 0, 2.4, 1.3, .3, 1.2), .5 * v), fx.add(t, S('wind', 0, 2.2, 1.2, .25, 1.2), .35 * v)),
 'coinin': lambda t, v, p: (fx.add(t, S('coin', pitch=1.05), .6 * v), fx.add(t + .12, S('coinspin', 0, .5, 1.2, .01, .3), .3 * v)),
 'knock': lambda t, v, p: fx.add(t, S('doorknock', 0, .35, 1, .003, .1), .35 * v), 'page': lambda t, v, p: fx.add(t, S('page', 0, .6, 1, .005, .2), .7 * v),
 'stamp': lambda t, v, p: (fx.add(t, S('desk1', pitch=.8), .8 * v), fx.add(t, S('thump', pitch=1.), .5 * v)),
 'case': lambda t, v, p: (fx.add(t, S('thud', pitch=.9), .8 * v), fx.add(t + .01, S('splash2', 0, .5, 1.2, .003, .2), .25 * v)),
 'ding2': lambda t, v, p: (fx.add(t, S('bell', pitch=1.5), .16 * v, 0, .3), fx.add(t + .32, S('bell', pitch=1.2), .16 * v, 0, .3)),
 'throw': lambda t, v, p: (fx.add(t, S('swish', pitch=.9), .6 * v), fx.add(t, S('flutter', 0, .8, 1., .01, .3), .3 * v)) })
effects(EV)
bed('rain', 0, 4.6, .4, 5000, .1); bed('crickets', 4.6, 7.4, .3, 8000, .3); bed('clocktick', 1.95, 4.6, .3, 6000, .1); bed('wind', 11.8, 14.4, .3, 900, .3); bed('wind', 14.4, 17.0, .2, 700, .2); bed('rumble', 17, 20.6, .5, 500, .2)
bed('rain', 20.6, 24.0, .6, 7000, .15); bed('rain', 24.0, 28.0, .3, 3000, .2); bed('clocktick', 21.8, 24.0, .3, 6000, .3); bed('rumble', 28.0, 32.0, .35, 350, .2)
s = Rise(120, 43, MAJ); start(s)
s.climb([1.95, 4.6, 7.4, 9.6, 11.8], 14.4, 15.3, 17.0, 20.6, MEL, prog=(5, 3, 0, 4), full=(0, 4, 5, 3), pat=(0, 2, 4, 2, 7, 4, 2, 4))
fx.add(15.35, riser(1.62, 110, 6000, (98, 523)), 1.2)
# the pawn shop and the empty kitchen: the same tune on a piano, very slowly
for i, (t, d) in enumerate([(21.0, 4), (21.75, 5), (22.0, 7), (23.0, 5), (24.1, 4), (24.85, 2), (25.35, 3), (26.1, 4), (26.6, 5), (27.1, 7), (27.6, 8)]): s.n('piano', t, 1.9, s.deg(d) + 12, 60 + 2 * i)
for t, r in ((21.0, 5), (23.0, 3), (24.1, 0), (25.6, 5), (26.6, 3)): s.n('piano', t, 2.2, s.deg(r) - 12, 54); s.n('cello', t, 1.9, s.deg(r) - 12, 58); s.n('choir', t, 1.9, s.deg(r) + 12, 46)
s.roll(26.9, 27.96, 24, 108, 38); fx.add(26.75, riser(1.22, 140, 5000, (131, 523)), .8)
M = [(0, 1, 7), (1, 1, 8), (2, 2, 9), (4, 1, 8), (5, 1, 7), (6, 2, 11)]
s.hit(28.0, 0, 122); s.dr(28.0, 57, 112); s.sec(28.0, 32.0, lambda n: (s.full(28.0, [0, 4, 5, 3][:n], M, 1.0), s.ost(28.0, [0, 4, 5, 3][:n], 'violin', 82, 2, 4, (7, 4, 2, 4)), s.pads(28.0, [0, 4, 5, 3][:n], 'choir', 78, 1), s.drums(28.0, n, 'trap', 70))); s.loop(32.0)
end(s, song=2.6, rise=1.9)
