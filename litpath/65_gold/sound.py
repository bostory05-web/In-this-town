# 65: Who Is Gold?
import os, sys; os.environ['DUR'] = '28.0'; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'kit'))
from riser import *
fx.add(0, riser(1.92, 100, 4400, (87, 415)), 1.5)
effects(EV)
bed('wind', 0, 23.4, .2, 1200, .85); bed('wind', 0, 28, .3, 420, .62); bed('rain', 0, 23.4, .2, 3000, .9)
s = Song(126, 41)
s.hit(0, 0, 114); s.ost(0, [0], 'str', 84, 1, 2, (0, 0, 1, 0, 3, 2, 1, 0)); s.hit(1.94, 0, 122)
s.low(2.2, [0, 5], 'cello', 94, -1, 2, .7); s.ost(4.2, [5], 'str', 82, 1, 4, (0, 0, 2, 0)); s.hit(5.75, 5, 118); s.arp(6.2, [0], 'pizz', 70, 1); s.hit(7.36, 3, 118); s.pads(8.4, [5], 'brass', 66, 0); s.hit(9.2, 5, 112)
s.pads(10.4, [0], 'choir', 72, 0); s.roll(10.6, 12.4, 28, 112); s.hit(12.4, 0, 118); s.drums(12.4, 1, 'epic', 100); s.ost(12.4, [0, 3], 'str', 88, 1, 4, (0, 0, 2, 0)); s.pads(14.6, [0], 'cello', 66, 0); s.hit(15.92, 0, 120)
s.roll(16.3, 17.3, 30, 114); s.hit(17.34, 5, 122); s.hit(17.95, 0, 118); s.pads(18.2, [5], 'cello', 62, 0); s.arp(19.2, [5], 'pizz', 70, 1); s.hit(20.35, 6, 112)
s.drums(21.4, 1, 'epic', 108); s.full(21.4, [5, 6, 0], [(0, 1.5, 4), (1.5, .5, 5), (2, 2, 7), (4, 1.5, 6), (5.5, 1.5, 8), (8, 2, 9)], .9)
s.hit(25.2, 0, 104); s.hit(26.0, 0, 112); s.ost(26.0, [0], 'str', 88, 1, 4, (0, 0, 1, 0)); s.roll(26.5, 27.95, 36, 120)
end(s, rise=1.9)
