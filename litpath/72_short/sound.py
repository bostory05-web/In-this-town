# 72: Ego Took The Shortcut
import os, sys; os.environ['DUR'] = '28.9'; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'kit'))
from riser import *
effects(EV)
bed('wind', 0, 28.9, .28, 1200, .9)
for a, b, v in ((0, 6.8, .5), (9.1, 10.3, .4), (18.9, 20.0, .5), (27.2, 28.9, .45)): bed('rumble', a, b, v, 900, .3)
s = Rise(142, 40); start(s)
s.climb([1.95, 4.3, 6.8, 9.1], 10.6, 14.3, 16.8, 25.3, MEL, prog=(0, 5, 2, 6), full=(0, 5, 2, 6), pat=(0, 0, 7, 0, 4, 0, 7, 5))
fx.add(14.7, riser(2.05, 110, 6000, (92, 440)), 1.35)
s.sec(25.3, 27.2, lambda n: s.ost(25.3, [0, 6], 'str', 78, 1, 2)); s.pads(25.3, [0, 6], 'horn', 66, 0); s.loop(28.9)
end(s, song=2.6, rise=1.9)
