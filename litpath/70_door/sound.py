# 70: His Best Friend Locked The Door
import os, sys; os.environ['DUR'] = '28.7'; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'kit'))
from riser import *
effects(EV)
bed('rain', 0, 12.2, .45, 2600, 1.); bed('rain', 20.8, 28.7, .35, 2600, 1.); bed('rumble', 12.2, 20.6, .5, 500, 1.)
s = Rise(124, 37); start(s)
s.climb([1.95, 4.4, 6.8, 9.4, 12.0], 14.4, 18.0, 20.7, 25.2, MEL, prog=(0, 5, 6, 4), full=(0, 5, 2, 6), pat=(0, 7, 4, 7, 5, 7, 4, 7))
fx.add(18.3, riser(2.3, 90, 5600, (92, 440)), 1.3)
s.pads(25.3, [5, 6], 'choir', 80, 1); s.pads(25.3, [5, 6], 'horn', 66, 0); s.arp(25.3, [5, 6], 'piano', 76, 1); s.loop(28.7)
end(s, song=2.6, rise=1.9)
