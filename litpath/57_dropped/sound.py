import os, sys; os.environ['DUR'] = '30'; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'kit'))
from snd2 import *; from song import Song
def riser(d, f0=180, f1=5200, tone=(110, 440)):
    """a rise: air that opens up, a tone that climbs, both louder and louder, and a hard stop"""
    n = int(d * SR); t = np.arange(n) / SR; k = t / d; w = R.normal(0, 1, n); out = np.zeros(n); B = 512
    from scipy.signal import butter, sosfilt
    z = None; c = np.geomspace(f0, f1, n // B + 1)
    for i in range(n // B + 1):
        a = w[i * B:(i + 1) * B]
        if len(a) == 0: break
        q = butter(2, [c[i] * .6, min(c[i] * 1.7, 20000)], 'band', fs=SR, output='sos'); z = np.zeros((q.shape[0], 2)) if z is None else z; y, z = sosfilt(q, a, zi=z); out[i * B:i * B + len(y)] = y
    ph = 2 * np.pi * np.cumsum(tone[0] * (tone[1] / tone[0]) ** (k ** 1.3)) / SR; s = sum(np.sin(ph * m) / m for m in (1, 2.005, 3.01)) * .22; trem = .75 + .25 * np.sin(2 * np.pi * np.cumsum(6 + 14 * k) / SR)
    x = (out / (np.abs(out).max() + 1e-9) * .8 + s * trem) * (.06 + .94 * k ** 2.1); x[-240:] *= np.linspace(1, 0, 240); return wide(x)
for e in EV:
    t, n, v, p = e['t'], e['n'], e['v'], e['p']
    if n == 'smash0': fx.add(t, S('slam', pitch=.6), .9 * v, 0, .25); fx.add(t, S('crash', pitch=.8), .55); fx.add(t, S('rubble', 0, 1.6, .85, .003, .7), .6); mu.add(t, drum(150, 32, 1.), .9)
    elif n == 'crumb': fx.add(t, S('crack1' if int(t * 3) % 2 else 'crack2', pitch=.75), .5 * v); fx.add(t, S('thud', pitch=.7), .5 * v); fx.add(t + .04, S('debris1' if int(t * 5) % 2 else 'debris2', pitch=.9), .35 * v)
    elif n == 'out': fx.add(t, S('sizzle', 0, .9, .9, .003, .5), .55 * v); fx.add(t, S('poof', pitch=.7), .6 * v); mu.add(t, drum(110, 28, 1.6), 1.1 * v)
    elif n == 'fall': fx.add(t, S('thud', pitch=.75), .85 * v); fx.add(t, S('slam', pitch=.85), .4 * v, 0, .2)
    elif n == 'slide': fx.add(t, S('scrape', 0, .7, .9, .01, .35), .42 * v)
    elif n == 'handon': fx.add(t, S('thump', pitch=1.2), .85 * v); fx.add(t, S('clay', 0, .2, .8), .4 * v); fx.add(t + .03, S('grunt', 0, .5, 1.), .3 * v); [fx.add(t + .08 * i, S(f'piece{i + 1}', 0, .3, 1.1), .2) for i in range(4)]
    elif n == 'pop': fx.add(t, S('cork', pitch=1. + .1 * p), .32 * v, 0, .15)
    elif n == 'slip': fx.add(t, S('scrape2', 0, .3, 1.1, .005, .1), .55 * v); fx.add(t + .02, S('gasp'), .28 * v); [fx.add(t + .1 * i, S(f'piece{i + 1}', 0, .3, 1.1), .25) for i in range(4)]
    elif n == 'boot': fx.add(t, S('boots', 0, .35, .85, .003, .1), .7 * v); fx.add(t, S('thud2', pitch=.8), .5 * v)
    elif n == 'pull': fx.add(t, S('strain', 0, .7, 1., .03, .2), .28 * v); fx.add(t + .5, S('step2'), .4)
    elif n == 'smash': fx.add(t, S('slam', pitch=.55), .85 * v, 0, .25); fx.add(t, S('boomfar', pitch=.75), .8 * v); fx.add(t + .02, S('rubble', 0, 1.1, .9, .005, .6), .5 * v); mu.add(t, drum(150, 32, 1.), .8 * v)
    elif n == 'crumble': fx.add(t, S('crack1', pitch=.7), .6 * v); fx.add(t, S('rubble', 0, 1.5, .8, .01, .7), .6 * v); fx.add(t + .12, S('crack2', pitch=.6), .5 * v)
    elif n == 'leap': fx.add(t, S('whoosh', pitch=.95), .42 * v); fx.add(t, S('step1', pitch=.8), .5 * v)
    elif n == 'throw': fx.add(t, S('whoosh', pitch=.8), .6 * v); fx.add(t - .05, S('grunt', 0, .5, .9), .32); fx.add(t, S('thump', pitch=.8), .6)
    elif n == 'fireup': fx.add(t, S('ignite', pitch=.8), .75 * v); fx.add(t, S('whoosh2', pitch=.75), .4 * v); fx.add(t + .1, S('fire', 0, 1.2, 1.1, .05, .5), .3 * v)
    elif n == 'tie': fx.add(t, S('flap', 0, .3, 1., .005, .1), .6); fx.add(t + .04, S('zip', 0, .2, .8), .25); mu.add(t, drum(130, 36, .8), .8)
    elif n == 'catch': fx.add(t, S('splat', 0, .2, 1.1), .6 * v); fx.add(t, S('thump', pitch=.95), .95 * v); fx.add(t + .02, S('grunt', 0, .5, .95), .35); mu.add(t, drum(150, 32, 1.1), 1.)
    elif n == 'gold': [fx.add(t + .05 * i, S('bell', pitch=1.5 + .25 * i), .1, (-1) ** i * .3, .5) for i in range(3)]; fx.add(t, S('whoosh', pitch=.7), .5)
    else: std(t, n, v, p)
bed('rumble', 0, 2.0, .16, 700, 1.); bed('fire', 0, 1.9, .10, 9000, 1.); bed('wind', 2.1, 27.9, .05, 1000, 1.); bed('rumble', 9.6, 8.6, .08, 700, 1.); bed('rumble', 25.2, 4.8, .10, 700, 1.); bed('fire', 13., 1.6, .08, 9000, 1.); bed('fire', 26.2, 3.8, .08, 9000, 1.)
mu.add(0, riser(1.95), 1.5, 0, .1); mu.add(21.6, riser(2.2, 150, 3000, (98, 294)), .3, 0, .1); mu.add(26.5, riser(1.95, 220, 6000, (147, 587)), .42, 0, .1); mu.add(16.0, riser(1.3, 180, 2600, (98, 247)), .26, 0, .1)
B = 2.0; s = Song(120, 38); R8 = (0, 7, 4, 7, 2, 7, 4, 7)  # d minor; one bar = 2 s
s.hit(.01, 0, 118); s.ost(.0, [0], 'str', 100, 1, 4, R8); s.roll(.0, 1.9, 50, 122); s.ev = [e for e in s.ev if e[1] < 1.92]
s.tune(2.9, [(0, 2.6, 4), (2.6, 2.4, 2)], 'cello', 72, 1); s.pads(3.5, [0], 'slow', 40, 0, 2.4); s.drums(5.9, 1, 'heart', 104); s.low(5.95, [5], 'cello', 88, 0, 1); s.pads(5.95, [5], 'choir', 40, 1, 2.3)
s.ost(8.0, [0, 5, 3, 0], 'str', 90, 1, 4, R8); s.drums(8., 1, 'pulse', 104); s.drums(10., 3, 'epic', 106); s.low(8., [0, 5, 3, 0], 'cello', 100, 0, 2); s.tune(10., [(0, 2, 7), (2, 2, 9), (4, 2, 11), (6, 3, 9)], 'horn', 90, 0)
s.ost(16., [5], 'str', 104, 1, 4, R8); s.drums(16., 1, 'epic', 112); s.low(16., [5], 'cello', 106, 0, 1); s.ev = [e for e in s.ev if e[1] < 17.9 or e[1] > 30]
s.tune(18.5, [(0, 2.4, 9), (2.4, 2.4, 7)], 'violin', 70, 1); s.pads(18.4, [5], 'slow', 46, 0, 2.6); s.tune(19.7, [(0, 1, 0), (1, 1, 2), (2, 1, 4)], 'piano', 74, 1)
s.drums(21.42, 1, 'heart', 112); s.swell(21.5, 23.75, 0, 'trem', 1); s.low(21.42, [4], 'cello', 92, 0, 1); s.hit(23.8, 0, 118); s.pads(23.9, [3], 'choir', 52, 1, 1.4); s.ost(25.2, [4], 'str', 98, 1, 4, R8); s.ev = [e for e in s.ev if not 26.14 < e[1] < 26.15 and (e[1] < 26.13 or e[1] > 30)]
s.full(26.15, [0, 5], [(0, 1, 4), (1, 1, 7), (2, 2, 9), (4, 1, 11), (5, 1.5, 14)], .95); s.ev = [e for e in s.ev if e[1] < 28.5 or e[1] > 40]; s.sc = [0, 2, 4, 5, 7, 9, 11]; s.hit(28.55, 0, 120); s.pads(28.55, [0], 'choir', 62, 1, 1.4); s.pads(28.55, [0], 'brass', 60, 0, 1.3)
mu.add(0, s.render(sys.argv[2] + '.song.wav'), 2.4, 0, .05); finish(.2, 1.0, 1.)
o = sys.argv[2]; os.replace(o, o + '.a.wav'); subprocess.run(['ffmpeg', '-nostdin', '-y', '-v', 'error', '-i', o + '.a.wav', '-af', "asetnsamples=256,volume='if(lt(t,0.12),1,if(lt(t,0.4),1-0.68*(t-0.12)/0.28,if(lt(t,1.92),0.32+0.88*pow((t-0.4)/1.52,1.5),if(lt(t,2.3),1.2-0.2*(t-1.92)/0.38,1))))':eval=frame,volume=3.2dB,alimiter=limit=0.82:attack=4:release=60:level=0:latency=1", '-ar', str(SR), '-c:a', 'pcm_s24le', o], check=True)
