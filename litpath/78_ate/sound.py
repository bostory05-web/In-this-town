# 78: I Already Ate (major key; quiet at the window, the drop when he starts to work, the second peak when the camera flies out over the street)
import os, sys; os.environ['DUR'] = '49.5'; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'kit'))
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
 'slap': lambda t, v, p: fx.add(t, S('desk1', pitch=1.1), .5 * v) })
effects(EV)
bed('wind', 5.0, 7.6, .12, 900, .6); bed('wind', 7.6, 9.4, .25, 700, .5); bed('rain', 13.8, 17.0, .3, 3500, .15); bed('rain', 17.0, 19.8, .65, 8000, .1); bed('rain', 19.8, 22.6, .45, 4500, .2); bed('rain', 22.6, 25.2, .65, 8000, .1); bed('fire', 27.3, 29.4, .5, 6000, .1); bed('wind', 29.4, 34.8, .25, 900, .3); bed('wind', 42.6, 46.0, .12, 900, .6)
s = Rise(120, 41, MAJ); start(s)
s.climb([1.95, 5.2, 7.6, 10.8, 13.8, 17.0], 19.8, 23.0, 25.2, 34.8, MEL, prog=(5, 3, 0, 4), full=(0, 4, 5, 3), pat=(0, 2, 4, 2, 7, 4, 2, 4))
fx.add(23.0, riser(2.16, 90, 6500, (82, 523)), 1.4)
# she comes in, sits down: the tune on a piano over warm strings, one more layer with every line, then the second peak
for i, (t, d) in enumerate([(35.0, 4), (35.75, 5), (36.0, 7), (37.0, 5), (38.2, 4), (38.95, 5), (39.25, 7), (40.2, 8), (41.0, 9), (41.5, 8), (42.0, 7)]): s.n('piano', t, 1.9, s.deg(d) + 12, 64 + 2 * i)
for i, (t, r) in enumerate(((34.9, 5), (36.5, 3), (38.2, 0), (39.8, 4), (41.3, 3))): s.n('piano', t, 2.2, s.deg(r) - 12, 56); s.n('cello', t, 1.7, s.deg(r) - 12, 62 + 4 * i); s.n('choir', t, 1.7, s.deg(r) + 12, 50 + 5 * i); i > 1 and s.n('trem', t, 1.6, s.deg(r) + 12, 52 + 6 * i)
s.roll(41.4, 42.96, 20, 118, 38); fx.add(41.35, riser(1.6, 110, 6000, (110, 523)), 1.1)
M = [(0, 1, 7), (1, 1, 8), (2, 2, 9), (4, 1, 8), (5, 1, 7), (6, 2, 11)]
s.hit(43.0, 0, 124); s.dr(43.0, 57, 116); s.sec(43.0, 47.0, lambda n: (s.full(43.0, [0, 4, 5, 3][:n], M, 1.0), s.ost(43.0, [0, 4, 5, 3][:n], 'violin', 84, 2, 4, (7, 4, 2, 4)), s.pads(43.0, [0, 4, 5, 3][:n], 'choir', 80, 1), s.drums(43.0, n, 'trap', 72)))
s.hit(47.0, 0, 110); s.pads(47.0, [0], 'choir', 66, 1); s.loop(49.5)
end(s, song=2.6, rise=1.9)
# the long rise: everything before the drop sits lower, so that 25.2 and 43.0 are the two peaks
import subprocess; o = sys.argv[2]; os.replace(o, o + '.b.wav')
E = "if(lt(t,1.93),1,if(lt(t,19.8),0.56+0.1*(t-1.93)/17.9,if(lt(t,25.19),0.66+0.14*(t-19.8)/5.4,if(lt(t,34.8),1,if(lt(t,42.96),0.8,1)))))"
subprocess.run(['ffmpeg', '-nostdin', '-y', '-v', 'error', '-i', o + '.b.wav', '-af', f"volume='{E}':eval=frame", '-c:a', 'pcm_s24le', o], check=True)
