# Common sound of films 58-66: riser, the table of effects, helpers. from riser import *
import os, sys
from snd2 import *; from song import Song
from scipy.signal import butter as _bu, sosfilt as _so
def riser(d, f0=180, f1=5200, tone=(110, 440)):
    """a rise: air that opens up, a tone that climbs, both louder and louder, and a hard stop"""
    n = int(d * SR); t = np.arange(n) / SR; k = t / d; w = R.normal(0, 1, n); out = np.zeros(n); B = 512; z = None; c = np.geomspace(f0, f1, n // B + 1)
    for i in range(n // B + 1):
        a = w[i * B:(i + 1) * B]
        if len(a) == 0: break
        q = _bu(2, [c[i] * .6, min(c[i] * 1.7, 20000)], 'band', fs=SR, output='sos'); z = np.zeros((q.shape[0], 2)) if z is None else z; y, z = _so(q, a, zi=z); out[i * B:i * B + len(y)] = y
    ph = 2 * np.pi * np.cumsum(tone[0] * (tone[1] / tone[0]) ** (k ** 1.3)) / SR; s = sum(np.sin(ph * m) / m for m in (1, 2.005, 3.01)) * .22; trem = .75 + .25 * np.sin(2 * np.pi * np.cumsum(6 + 14 * k) / SR)
    x = (out / (np.abs(out).max() + 1e-9) * .8 + s * trem) * (.06 + .94 * k ** 2.1); x[-240:] *= np.linspace(1, 0, 240); return wide(x)
A2 = lambda t, a, b: a if int(t * 7) % 2 else b
TAB = {
 'smash': lambda t, v, p: (fx.add(t, S('slam', pitch=.55), .85 * v, 0, .25), fx.add(t, S('boomfar', pitch=.75), .8 * v), fx.add(t + .02, S('rubble', 0, 1.1, .9, .005, .6), .5 * v), mu.add(t, drum(150, 32, 1.), .8 * v)),
 'bang': lambda t, v, p: (fx.add(t, S('slam', pitch=.8), .7 * v, 0, .2), fx.add(t, S('thump', pitch=.8), .7 * v), mu.add(t, drum(140, 34, .8), .7 * v)),
 'boom': lambda t, v, p: (mu.add(t, drum(110, 28, 1.6), 1.1 * v), fx.add(t, S('boomfar', pitch=.7), .7 * v)),
 'fall': lambda t, v, p: (fx.add(t, S('thud', pitch=.75), .85 * v), fx.add(t, S('slam', pitch=.85), .35 * v, 0, .2)),
 'thud': lambda t, v, p: fx.add(t, S(A2(t, 'thud', 'thud2'), pitch=.85), .7 * v),
 'snowhit': lambda t, v, p: (fx.add(t, S('thump', pitch=.7), .8 * v), fx.add(t, S('grasswalk', 0, .5, .6, .003, .3), .8 * v), fx.add(t, S('poof', pitch=.6), .5 * v)),
 'land': lambda t, v, p: (fx.add(t, S('boots', 0, .35, .85, .003, .1), .7 * v), fx.add(t, S('thud2', pitch=.8), .5 * v)),
 'leap': lambda t, v, p: (fx.add(t, S('whoosh', pitch=.95), .42 * v), fx.add(t, S('step1', pitch=.8), .5 * v)),
 'swing': lambda t, v, p: fx.add(t, S(A2(t, 'whoosh', 'whoosh2'), pitch=1.15), .5 * v),
 'punch': lambda t, v, p: (fx.add(t, S('punch', pitch=.9), .95 * v), fx.add(t, S('thump', pitch=.8), .6 * v), mu.add(t, drum(150, 36, .7), .6 * v)),
 'grab': lambda t, v, p: (fx.add(t, S('clay', 0, .2, .8), .5 * v), fx.add(t, S('thump', pitch=1.2), .7 * v)),
 'catch': lambda t, v, p: (fx.add(t, S('splat', 0, .2, 1.1), .6 * v), fx.add(t, S('thump', pitch=.95), .95 * v), fx.add(t + .02, S('grunt', 0, .5, .95), .35 * v), mu.add(t, drum(150, 32, 1.1), v)),
 'pop': lambda t, v, p: fx.add(t, S('cork', pitch=1. + .1 * p), .32 * v, 0, .15),
 'flap': lambda t, v, p: fx.add(t, S('flap', 0, .4, .9, .005, .1), .6 * v),
 'cloth': lambda t, v, p: (fx.add(t, S('sails', 0, .7, 1., .02, .3), .45 * v), fx.add(t, S('flap', 0, .4, .8, .005, .1), .5 * v)),
 'fireout': lambda t, v, p: (fx.add(t, S('sizzle', 0, .9, .9, .003, .5), .55 * v), fx.add(t, S('poof', pitch=.7), .6 * v)),
 'fireup': lambda t, v, p: (fx.add(t, S('ignite', pitch=.8), .75 * v), fx.add(t, S('whoosh2', pitch=.75), .4 * v), fx.add(t + .1, S('fire', 0, 1.2, 1.1, .05, .5), .3 * v)),
 'crack': lambda t, v, p: (fx.add(t, S(A2(t, 'crack1', 'crack2'), pitch=.8 + .05 * p), .7 * v), fx.add(t + .03, S(A2(t, 'debris1', 'debris2'), pitch=.9), .35 * v)),
 'wood': lambda t, v, p: (fx.add(t, S('woodhit', pitch=.8), .8 * v), fx.add(t, S(A2(t, 'plank1', 'plank2'), pitch=.8), .8 * v), fx.add(t + .02, S('crack1', pitch=.9), .6 * v)),
 'rubble': lambda t, v, p: fx.add(t, S('rubble', 0, 1.5, .8, .01, .7), .6 * v),
 'gasp': lambda t, v, p: fx.add(t, S('gasp'), .28 * v), 'grunt': lambda t, v, p: fx.add(t, S('grunt', 0, .5, 1.), .32 * v), 'strain': lambda t, v, p: fx.add(t, S('strain', 0, .8, 1., .03, .2), .28 * v),
 'splash': lambda t, v, p: (fx.add(t, S('splash', pitch=.8), .8 * v), fx.add(t, S('thump', pitch=.6), .6 * v)),
 'steel': lambda t, v, p: (fx.add(t, S(A2(t, 'clash1', 'clash4'), pitch=.55), .55 * v, 0, .3), fx.add(t, S('slam', pitch=.6), .8 * v, 0, .3), mu.add(t, drum(130, 30, 1.2), .8 * v)),
 'ding': lambda t, v, p: fx.add(t, S(A2(t, 'clash2', 'clash3'), pitch=1.1), .4 * v, 0, .2), 'coin': lambda t, v, p: fx.add(t, S('coin', pitch=1.), .5 * v),
 'chain': lambda t, v, p: fx.add(t, S('chain', 0, .8, .9, .005, .2), .6 * v), 'snap': lambda t, v, p: (fx.add(t, S('twang', pitch=.8), .7 * v), fx.add(t, S('crack2', pitch=1.2), .6 * v)),
 'bow': lambda t, v, p: (fx.add(t, S('twang', pitch=1.1), .7 * v), fx.add(t + .01, S('swish', pitch=1.1), .6 * v)), 'draw': lambda t, v, p: fx.add(t, S('creaks', 0, .7, 1.4, .03, .1), .5 * v), 'stuck': lambda t, v, p: fx.add(t, S('woodhit', pitch=1.3), .7 * v),
 'thunder': lambda t, v, p: fx.add(t, S(A2(t, 'thunder1', 'thunder2')), .7 * v), 'roar': lambda t, v, p: (fx.add(t, S('moan', pitch=.5), .7 * v, 0, .3), fx.add(t, S('rumble', 0, 1.6, .9, .1, .7), .7 * v)),
 'gold': lambda t, v, p: ([fx.add(t + .05 * i, S('bell', pitch=1.5 + .25 * i), .1 * v, (-1) ** i * .3, .5) for i in range(3)], fx.add(t, S('whoosh', pitch=.7), .5 * v)),
 'slide': lambda t, v, p: fx.add(t, S('scrape', 0, .7, .9, .01, .35), .42 * v), 'zip': lambda t, v, p: fx.add(t, S('zip', 0, .3, .9), .35 * v), 'heart': lambda t, v, p: (mu.add(t, drum(70, 38, .35), .9 * v), mu.add(t + .16, drum(62, 36, .3), .6 * v)) }
def effects(EV, step=None):
    for e in EV:
        t, n, v, p = e['t'], e['n'], e['v'], e['p']
        if n == 'step' and step: fx.add(t, S(step[int(p) % len(step)], 0, .35, .9 + .06 * (int(p) % 3), .002, .1), .34 * v)
        elif n in TAB: TAB[n](t, v, p)
        else: std(t, n, v, p)
def end(s, song=2.4, rise=1.92, vol=3.2, gm=.2):
    """mix the song in; the music under the opening riser is turned down so that the climb is heard"""
    import subprocess; mu.add(0, s.render(sys.argv[2] + '.song.wav'), song, 0, .05); finish(gm, 1.0, 1.); o = sys.argv[2]; os.replace(o, o + '.a.wav')
    env = f"asetnsamples=256,volume='if(lt(t,0.12),1,if(lt(t,0.4),1-0.68*(t-0.12)/0.28,if(lt(t,{rise}),0.32+0.88*pow((t-0.4)/{rise - .4},1.5),if(lt(t,{rise + .38}),1.2-0.2*(t-{rise})/0.38,1))))':eval=frame," if rise else ''
    subprocess.run(['ffmpeg', '-nostdin', '-y', '-v', 'error', '-i', o + '.a.wav', '-af', f'{env}volume={vol}dB,alimiter=limit=0.82:attack=4:release=60:level=0:latency=1', '-ar', str(SR), '-c:a', 'pcm_s24le', o], check=True)
