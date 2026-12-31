# 73: They Laughed At Day 1
import os, sys; os.environ['DUR'] = '28.4'; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'kit'))
from riser import *
effects(EV)
bed('wind', 0, 28.4, .25, 1100, .9); bed('rain', 9.2, 15.4, .4, 2600, .8)
s = Rise(132, 41, MAJ) if 'MAJ' in globals() else Rise(132, 41); start(s)
s.climb([1.95, 4.4, 6.8, 9.2], 11.8, 14.8, 17.0, 25.7, MEL2, prog=(0, 5, 3, 4), full=(0, 4, 5, 3), pat=(0, 2, 4, 7, 4, 2, 4, 2))
fx.add(15.0, riser(1.95, 110, 6000, (87, 440)), 1.35)
def dong(m, d):
    f = 440 * 2 ** ((m - 69) / 12); q = np.arange(int(d * SR)) / SR
    return (sum(a * np.sin(2 * np.pi * f * k * q + i) * np.exp(-q * r) for i, (k, a, r) in enumerate(((.5, .7, .5), (1, .9, .8), (1.19, .55, 1.2), (1.5, .35, 1.6), (2, .6, 1.4), (2.52, .3, 2.4), (3.01, .25, 3), (4.1, .16, 5), (5.4, .1, 8)))) * np.minimum(1, q / .004) * np.minimum(1, (d - q) / .3)).astype('f4')
# the bell itself: a deep strike every half swing
for i, t in enumerate([17.62 + 1.232 * j for j in range(7)]):
    fx.add(t, dong(53, 4.0), (.5 if i == 0 else .26) * (1 if t < 25.7 else .4))
s.sec(25.7, 27.6, lambda n: s.ost(25.7, [3, 4], 'str', 76, 1, 2)); s.pads(25.7, [3, 4], 'horn', 66, 0); s.loop(28.4)
end(s, song=2.6, rise=1.9)
