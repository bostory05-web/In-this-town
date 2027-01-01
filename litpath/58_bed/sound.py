# 58: His Bed Is Taking Him Off A Cliff
import os, sys; os.environ['DUR'] = '28.0'; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'kit'))
from riser import *
fx.add(0, riser(1.98), 1.5)
effects(EV)
bed('wind', 0, 28, .1, 1200, .85); bed('scrape', 0, 17.2, .07, 1500, .6)
s = Song(120, 38)
s.hit(0, 0, 112); s.ost(0, [0, 0, 5, 6], 'str', 78, 1, 2, (0, 0, 2, 0, 4, 2, 1, 0)); s.low(2, [0, 5, 6], 'cello', 92, -1, 2, .7); s.drums(2, 3, 'epic', 88)
s.pads(4.6, [3, 4], 'warm', 66, 1, 1.0); s.arp(4.6, [0], 'music', 62, 2)
s.hit(6.7, 0, 104); s.ost(6.7, [2, 3], 'str', 84, 1, 2); s.drums(6.7, 2, 'rock', 86); s.arp(10.6, [0], 'music', 60, 2)
s.hit(12.62, 5, 114); s.ost(12.62, [0, 5], 'str', 84, 1, 4, (0, 0, 2, 0)); s.low(12.62, [0, 5], 'cello', 96, -1, 2, .7); s.drums(12.62, 2, 'epic', 96); s.roll(16.2, 17.2, 40, 108)
s.hit(17.25, 0, 118); s.pads(17.6, [0, 5], 'slow', 66, 1, 1.9); s.drums(17.6, 1, 'heart', 90); s.roll(20.4, 21.3, 36, 104); s.swell(19.8, 21.4, 4)
s.hit(21.4, 0, 112); s.full(21.4, [2, 6], [(0, 1.5, 4), (1.5, .5, 5), (2, 2, 6), (4, 1.5, 8), (5.5, 1.5, 7)], .9); s.hit(25.2, 5, 110); s.ost(25.2, [0], 'str', 88, 1, 4, (0, 0, 2, 0)); s.roll(26.2, 27.95, 40, 118)
end(s)
