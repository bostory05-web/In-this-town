# 74: Talent Left Him In The Storm
import os, sys; os.environ['DUR'] = '28.0'; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'kit'))
from riser import *
effects(EV)
bed('gale', 0, 17.9, .55, 1700, .5); bed('gale', 21.4, 28.0, .3, 1500, .8); bed('rumble', 0, 1.95, .8, 500, .1); bed('rumble', 25.4, 28.0, .8, 500, .6); bed('fire', 19.75, 21.4, .6, 4000, .2)
s = Rise(128, 38); start(s)
s.climb([1.95, 4.4, 6.8, 9.2], 12.1, 14.7, 17.0, 23.8, MEL, prog=(0, 5, 3, 4), full=(0, 5, 2, 6), pat=(0, 2, 4, 7, 4, 2, 4, 2))
fx.add(14.9, riser(2.05, 98, 5800, (73, 392)), 1.35)
s.pads(23.8, [5, 6], 'choir', 76, 1); s.pads(23.8, [5, 6], 'horn', 66, 0); s.sec(24.9, 26.3, lambda n: s.ost(24.9, [6], 'str', 80, 1, 4)); s.loop(28.0)
end(s, song=2.6, rise=1.9)
