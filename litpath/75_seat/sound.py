# 75: He Gave Away His Seat (major key, the biggest part when he runs)
import os, sys; os.environ['DUR'] = '28.4'; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'kit'))
from riser import *
from song import MAJ
effects(EV)
bed('rain', 0, 1.95, .5, 6000, .1); bed('rain', 8.7, 20.5, .45, 6000, .5); bed('rain', 26.7, 28.4, .5, 6000, .1); bed('rumble', 0, 8.6, .5, 400, .3); bed('rumble', 26.7, 28.4, .6, 400, .2)
s = Rise(128, 43, MAJ); start(s)
s.climb([1.95, 4.6, 8.7], 12.1, 14.9, 17.0, 24.1, MEL, prog=(5, 3, 0, 4), full=(0, 4, 5, 3), pat=(0, 2, 4, 2, 7, 4, 2, 4))
fx.add(15.0, riser(1.95, 110, 6000, (98, 523)), 1.3)
s.pads(24.1, [3, 4], 'choir', 78, 1); s.pads(24.1, [3, 4], 'horn', 68, 0); s.sec(25.9, 26.7, lambda n: s.ost(25.9, [4], 'str', 82, 1, 4)); s.loop(28.4)
end(s, song=2.6, rise=1.9)
