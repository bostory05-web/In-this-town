# 71: They Cut His Rope
import os, sys; os.environ['DUR'] = '29.1'; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'kit'))
from riser import *
effects(EV)
bed('wind', 0, 29.1, .3, 1100, .9); bed('gale', 9.0, 14.8, .3, 1400, 1.)
s = Rise(136, 43); start(s)
s.climb([1.95, 4.4, 6.7], 9.14, 12.3, 14.8, 25.4, MEL2, prog=(0, 5, 2, 6), full=(0, 5, 2, 6), pat=(0, 4, 7, 4, 0, 4, 7, 4))
fx.add(12.6, riser(2.15, 110, 6000, (98, 466)), 1.35)
s.pads(25.5, [3], 'slow', 74, 0); s.sec(25.5, 27.4, lambda n: s.ost(25.5, [3, 3], 'str', 74, 1, 2)); s.loop(29.1)
end(s, song=2.6, rise=1.9)
