# 79: She Lied Every Night, second version of 78 (major key; quiet at the window, the drop when he starts to work, the second peak when the camera flies out over the street)
import os, sys; os.environ['DUR'] = '45.3'; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'kit'))
from riser import *
from song import MAJ
FT = ['step1', 'step2', 'step3', 'step4']; CL = ['clash2', 'clash3']
TAB.update({
 'plate': lambda t, v, p: (fx.add(t, S('scrape', 0, 1.0, 1.35, .01, .5), .4 * v), fx.add(t, S('desk2', pitch=1.2), .4 * v)),
 'clink': lambda t, v, p: (fx.add(t, S('coin', 0, .25, .8 + .03 * (p % 9), .002, .15), .3 * v), fx.add(t, S('desk1', 0, .2, 1.4, .002, .1), .4 * v)),
 'walk': lambda t, v, p: fx.add(t, S(FT[int(p) % 4], pitch=.85), .5 * v), 'wet': lambda t, v, p: (fx.add(t, S(FT[int(p) % 4], pitch=.9), .35 * v), fx.add(t, S('splash2', 0, .35, 1.5, .003, .2), .16 * v)),
 'mop': lambda t, v, p: fx.add(t, S('grasswalk', 0, .4, .75 + .08 * (p % 2), .05, .2), .3 * v), 'blow': lambda t, v, p: fx.add(t, S('poof', pitch=1.3), .4 * v),
 'door': lambda t, v, p: fx.add(t, S('doorshut', pitch=1.), .5 * v), 'gust': lambda t, v, p: (fx.add(t, S('wind', 0, 2.2, 1.1, .5, 1.), .12 * v), fx.add(t, S('whoosh', pitch=.6), .22 * v)),
 'scrape': lambda t, v, p: fx.add(t, S('scrape2', 0, .7, 1.2, .02, .3), .4 * v), 'neon': lambda t, v, p: (fx.add(t, S('sizzle', 0, .22, 1.7, .003, .12), .4 * v), fx.add(t, S('clash5', 0, .4, 1.3, .002, .3), .15 * v)),
 'firework': lambda t, v, p: (fx.add(t, S('boomfar', pitch=1.1 + .1 * p), .45 * v), fx.add(t + .12, S('sizzle', 0, .8, 1.3, .05, .6), .2 * v)), 'bell': lambda t, v, p: (fx.add(t, S('bell', pitch=1.9), .2 * v, 0, .3), fx.add(t + .16, S('bell', pitch=1.6), .16 * v, 0, .3)),
 'trip': lambda t, v, p: (fx.add(t, S('bonk', pitch=.9), .6 * v), fx.add(t + .03, S('lid', 0, .9, 1.1, .003, .5), .5 * v), fx.add(t, S('whoosh2', pitch=1.1), .4 * v)),
 'splash': lambda t, v, p: fx.add(t, S('splash2', 0, .9, 1.2, .003, .5), .3 * v), 'body': lambda t, v, p: (fx.add(t, S('thud', pitch=.9), .9 * v), fx.add(t + .05, S('scrape2', 0, .6, .8, .02, .3), .4 * v)),
 'growl': lambda t, v, p: fx.add(t, S('snort2', 0, 1.1, .5, .05, .4), .5 * v), 'whip': lambda t, v, p: (fx.add(t, S('flap', 0, 1.0, .9, .01, .4), .6 * v), fx.add(t, S('whoosh', pitch=.9), .4 * v)),
 'slap': lambda t, v, p: fx.add(t, S('desk1', pitch=1.1), .5 * v) })
effects(EV)
bed('wind', 6.3, 8.5, .1, 900, .6); bed('wind', 8.5, 10.2, .1, 700, .5); bed('rain', 14.3, 17.3, .3, 3500, .15); bed('rain', 17.3, 19.6, .65, 8000, .1); bed('rain', 19.6, 22.2, .45, 4500, .2); bed('rain', 22.2, 24.7, .65, 8000, .1); bed('fire', 26.7, 28.7, .5, 6000, .1); bed('wind', 28.7, 37.6, .1, 900, .3)
s = Rise(120, 41, MAJ); start(s)
s.climb([2.9, 5.2, 8.5, 11.4, 14.3, 17.3], 19.6, 22.5, 24.7, 30.7, MEL, prog=(5, 3, 0, 4), full=(0, 4, 5, 3), pat=(0, 2, 4, 2, 7, 4, 2, 4))
fx.add(22.5, riser(2.16, 90, 6500, (82, 523)), 1.4)
# outside the window: the piano asks, the riser climbs, the cloth falls: second peak on the sign (34.5)
for i, (t, d) in enumerate([(31.0, 4), (31.75, 5), (32.0, 7), (33.0, 8), (33.5, 9), (34.0, 11)]): s.n('piano', t, 1.9, s.deg(d) + 12, 66 + 3 * i)
for i, (t, rr) in enumerate(((30.9, 5), (32.1, 3), (33.3, 4))): s.n('cello', t, 1.3, s.deg(rr) - 12, 66 + 6 * i); s.n('choir', t, 1.3, s.deg(rr) + 12, 54 + 8 * i); s.n('trem', t, 1.2, s.deg(rr) + 12, 54 + 8 * i)
s.roll(33.0, 34.45, 22, 118, 38); fx.add(32.6, riser(1.85, 110, 6500, (110, 523)), 1.3)
M = [(0, 1, 7), (1, 1, 8), (2, 2, 9), (4, 1, 8), (5, 1, 7), (6, 2, 11)]
s.hit(34.5, 0, 126); s.dr(34.5, 57, 120); s.sec(34.5, 37.6, lambda n: (s.full(34.5, [0, 4, 5, 3][:n], M, 1.02), s.ost(34.5, [0, 4, 5, 3][:n], 'violin', 86, 2, 4, (7, 4, 2, 4)), s.pads(34.5, [0, 4, 5, 3][:n], 'choir', 82, 1), s.drums(34.5, n, 'trap', 76)))
s.hit(37.6, 0, 100)
# dinner: warm and quiet; then the steps towards the next fall
for i, (t, d) in enumerate([(37.9, 4), (38.65, 5), (38.9, 7), (39.9, 8), (40.4, 9), (41.1, 8), (41.6, 7), (42.3, 5), (42.8, 7)]): s.n('piano', t, 1.9, s.deg(d) + 12, 66 + i)
for i, (t, rr) in enumerate(((37.8, 0), (39.4, 4), (41.0, 5), (42.4, 3))): s.n('piano', t, 2.2, s.deg(rr) - 12, 56); s.n('cello', t, 1.6, s.deg(rr) - 12, 64); s.n('choir', t, 1.6, s.deg(rr) + 12, 56)
s.loop(45.3); end(s, song=2.6, rise=1.9)
# the long rise: everything before the drop sits lower, so that 24.7 and 34.5 are the two peaks
import subprocess; o = sys.argv[2]; os.replace(o, o + '.b.wav')
E = "if(lt(t,1.9),1,if(lt(t,19.6),0.66+0.06*(t-1.9)/17.7,if(lt(t,24.69),0.72+0.12*(t-19.6)/5.1,if(lt(t,30.7),1,if(lt(t,34.45),0.85,1)))))"
subprocess.run(['ffmpeg', '-nostdin', '-y', '-v', 'error', '-i', o + '.b.wav', '-af', f"volume='{E}':eval=frame", '-c:a', 'pcm_s24le', o], check=True)
