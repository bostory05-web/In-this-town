# 62: Who Is Blue?
import os, sys; os.environ['DUR'] = '28.0'; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'kit'))
from riser import *
fx.add(0, riser(1.92, 130, 5000, (87, 415)), 1.5)
effects(EV)
bed('wind', 0, 28, .12, 1000, .85); bed('rumble', 5.9, 1.4, .12, 400, .8); bed('rumble', 15.2, 2, .1, 400, .8)
s = Song(126, 36)
s.hit(0, 0, 116); s.ost(0, [0], 'str', 80, 1, 2, (0, 0, 3, 0, 2, 0, 3, 4)); s.hit(1.94, 0, 122); s.pads(2.2, [0], 'cello', 66, 0)
s.arp(4.3, [5, 3], 'pizz', 64, 1); s.hit(6.75, 0, 112); s.pads(7.2, [0], 'warm', 62, 0); s.hit(10.05, 5, 114); s.pads(10.1, [5], 'cello', 70, 0)
s.low(11.3, [0, 5], 'cello', 98, -1, 2, .7); s.ost(11.3, [0, 5], 'str', 88, 1, 4, (0, 0, 2, 0)); s.drums(11.3, 2, 'rock', 98)
s.pads(15.1, [3], 'choir', 62, 1); s.drums(15.1, 1, 'heart', 88); s.hit(17.75, 0, 110); s.pads(18.1, [3], 'warm', 68, 1); s.roll(18.6, 20.4, 34, 116)
s.hit(20.5, 5, 122); s.pads(20.55, [5], 'choir', 74, 1); s.hit(22.5, 5, 124); s.full(22.5, [5], [(0, 1.5, 4), (1.5, .5, 5), (2, 2, 7)], 1.); s.hit(24.85, 0, 100); s.pads(24.9, [0], 'cello', 60, 0); s.roll(26.2, 27.95, 36, 120)
end(s, rise=1.9)
