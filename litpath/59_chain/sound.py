# 59: Obsession Never Let Go
import os, sys; os.environ['DUR'] = '28.0'; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'kit'))
from riser import *
fx.add(0, riser(2.48, 150, 5200, (98, 440)), 1.5)
effects(EV)
bed('fire', 0, 28, .11, 1800, .55); bed('rumble', 0, 28, .10, 400, .7)
s = Song(116, 36)
s.hit(0, 0, 116); s.ost(0, [0], 'str', 78, 1, 2, (0, 0, 2, 0, 4, 2, 1, 0)); s.hit(2.5, 5, 114); s.low(2.5, [0, 5], 'cello', 94, -1, 2, .7); s.ost(2.5, [0, 5], 'str', 78, 1, 2); s.drums(2.5, 2, 'epic', 88)
s.pads(6.7, [3], 'warm', 62, 1); s.arp(6.7, [3], 'music', 62, 2); s.roll(8.8, 9.35, 40, 90); s.swell(9.35, 10.45, 4)
s.hit(10.5, 0, 118); s.low(10.5, [0, 5, 3], 'cello', 98, -1, 2, .7); s.ost(10.5, [0, 5, 3], 'str', 86, 1, 4, (0, 0, 2, 0)); s.pads(10.5, [0, 5, 3], 'choir', 74, 1); s.drums(10.5, 1, 'heart', 96); s.drums(12.75, 2, 'epic', 98); s.roll(15.6, 16.5, 40, 112)
s.hit(16.5, 5, 118); s.full(16.5, [5, 6], [(0, 1.5, 4), (1.5, .5, 5), (2, 2, 7), (4, 1.5, 6), (5.5, 1.5, 8)], .95); s.hit(20.4, 0, 110)
s.pads(21.0, [5], 'slow', 62, 1); s.arp(21.4, [5], 'piano', 60, 1); s.hit(23.75, 3, 108); s.swell(23.8, 28, 4); s.ost(23.9, [3, 4], 'str', 84, 1, 4, (0, 0, 2, 0)); s.drums(23.9, 1, 'epic', 92); s.roll(26.0, 27.95, 36, 122)
end(s, rise=2.46)
