# 69: Mom Sold Her Ring For His Shoes (major key: warm, then triumphant)
import os, sys; os.environ['DUR'] = '30.0'; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'kit'))
from riser import *
from song import MAJ
effects(EV)
bed('rain', 7.2, 9.4, .5, 6000, 1.); bed('crowdroar', 9.4, 11.6, .25, 3000, 1.) if os.path.exists(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'audio', 'sfx', 'crowdroar.flac')) else None
s = Rise(128, 41, MAJ); start(s)
P1 = [5, 3]; s.arp(1.95, [5, 3, 0], 'piano', 74, 1); s.pads(1.95, [5, 3, 0], 'slow', 60, 0)
s.climb([4.6, 7.2, 9.4], 12.0, 15.9, 18.2, 23.5, MEL, prog=(5, 3, 0, 4), full=(0, 4, 5, 3), pat=(0, 2, 4, 2, 7, 4, 2, 4))
fx.add(16.1, riser(2.0, 120, 6000, (110, 523)), 1.3)
s.arp(23.6, [3, 4, 0], 'piano', 80, 1); s.pads(23.6, [3, 4, 0], 'choir', 78, 1); s.pads(23.6, [3, 4, 0], 'horn', 60, 0); s.loop(30)
end(s, song=2.6, rise=1.9)
