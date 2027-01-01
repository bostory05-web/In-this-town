# 76: 0.01 Seconds
import os, sys; os.environ['DUR'] = '28.0'; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'kit'))
from riser import *
effects(EV)
bed('rain', 8.7, 10.6, .5, 6000, .1)
s = Rise(132, 40); start(s)
s.climb([1.95, 4.4, 6.5, 8.7], 14.5, 15.2, 17.0, 23.7, MEL, prog=(0, 5, 3, 4), full=(0, 5, 2, 6), pat=(0, 2, 4, 7, 4, 2, 4, 2))
fx.add(15.05, riser(1.9, 98, 6000, (82, 440)), 1.35)
s.pads(23.7, [2, 6], 'choir', 78, 1); s.pads(23.7, [2, 6], 'horn', 66, 0); s.sec(24.9, 26.2, lambda n: s.ost(24.9, [6], 'str', 80, 1, 4)); s.loop(28.0)
end(s, song=2.6, rise=1.9)
