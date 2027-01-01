# 68: Comfort Is Faster
import os, sys; os.environ['DUR'] = '28.0'; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'kit'))
from riser import *
effects(EV)
bed('wind', 0, 12, .35, 900, .8)
s = Rise(140, 38); start(s)
s.climb([1.95, 4.3, 6.9, 9.6, 12.2], 15.0, 18.35, 20.9, 25.7, MEL2, prog=(0, 3, 5, 4), full=(0, 3, 5, 6), pat=(0, 0, 4, 0, 5, 0, 4, 2))
fx.add(18.6, riser(2.2, 110, 5600, (98, 466)), 1.3)
s.arp(25.8, [0], 'music', 74, 1); s.loop(28)
end(s, song=2.6, rise=1.9)
