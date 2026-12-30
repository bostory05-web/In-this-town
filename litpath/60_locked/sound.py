# 60: They Locked Obsession Up
import os, sys; os.environ['DUR'] = '28.0'; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'kit'))
from riser import *
fx.add(0, riser(1.94, 140, 5200, (98, 440)), 1.5)
effects(EV)
bed('rumble', 0, 28, .06, 400, .8); bed('wind', 21.3, 6.7, .12, 1200, .85)
s = Song(124, 38)
s.hit(0, 0, 114); s.ost(0, [0], 'str', 80, 1, 2, (0, 0, 2, 0, 4, 2, 1, 0)); s.hit(1.95, 0, 120)
s.pads(2.4, [0], 'warm', 60, 1); s.arp(4.4, [5], 'pizz', 62, 1)
B = 4 * s.b; s.low(6.7, [0, 0], 'cello', 96, -1, 2, .7); s.ost(6.7, [0, 5], 'str', 80, 1, 4, (0, 0, 2, 0)); s.drums(6.7, 2, 'rock', 92); s.roll(10.6, 11.5, 40, 112)
s.hit(11.55, 5, 118); s.pads(11.7, [5], 'brass', 66, 0); s.hit(13.85, 0, 112); s.ost(13.85, [0, 3], 'str', 88, 1, 4, (0, 0, 2, 0)); s.low(13.85, [0, 3], 'cello', 98, -1, 2, .7); s.drums(13.85, 2, 'epic', 100); s.hit(16.85, 5, 114); s.ost(17.0, [5], 'str', 88, 1, 4, (0, 0, 2, 0)); s.drums(17.0, 1, 'epic', 100)
s.hit(19.0, 3, 116); s.pads(19.1, [3], 'choir', 72, 1); s.drums(19.1, 1, 'heart', 96); s.roll(20.2, 21.15, 36, 118)
s.hit(21.35, 5, 122); s.full(21.35, [5, 6, 0], [(0, 1.5, 4), (1.5, .5, 5), (2, 2, 7), (4, 1.5, 6), (5.5, 1.5, 8), (7.5, 2, 9)], 1.); s.hit(26.0, 0, 114); s.ost(26.0, [0], 'str', 88, 1, 4, (0, 0, 2, 0)); s.roll(26.6, 27.95, 40, 120)
end(s, rise=1.92)
