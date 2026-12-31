# 67: Everyone Quit On January 2
import os, sys; os.environ['DUR'] = '30.0'; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'kit'))
from riser import *
effects(EV)
bed('wind', 4.5, 7, .5, 1200, .9); bed('wind', 12.2, 14.8, .45, 1000, .9); bed('rain', 14.8, 20.9, .3, 6000, 1.)
s = Rise(132, 40); start(s)
s.climb([1.95, 4.5, 6.9, 9.3, 12.2], 14.85, 18.4, 20.9, 25.6, MEL)
fx.add(18.6, riser(2.2, 120, 6000, (110, 523)), 1.3)
s.pads(25.7, [5, 6], 'cello', 66, 0); s.arp(25.7, [5, 6], 'pizz', 74, 1); s.loop(30)
end(s, song=2.6, rise=1.9)
