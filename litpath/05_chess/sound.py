#!/usr/bin/env python3
"""Sound of "Smart vs Consistent". Every effect is a real recording from audio/sfx (CC0); only the music (piano, soft strings, drums) is made here. python sound.py <events.json> <out.wav>"""
import json, sys, os, subprocess, numpy as np
from scipy import signal
import scipy.io.wavfile as wf
SR = 48000; DUR = 36.0; N = int(DUR * SR); R = np.random.default_rng(5); EV = json.load(open(sys.argv[1])); PI2 = 2 * np.pi; A = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'audio', 'sfx')
T = lambda d: np.arange(int(d * SR)) / SR
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
F = lambda x, f, k='low', o=2: signal.sosfilt(signal.butter(o, f, k, fs=SR, output='sos'), x, axis=0)
C = {}
def S(n, a=0., b=None, pitch=1., fi=.003, fo=.05):
    """a piece a..b of a recording, loudest point at 1; pitch < 1 = lower and slower"""
    if n not in C: C[n] = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f'{A}/{n}.flac', '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32).astype(float)
    x = C[n][int(a * SR):None if b is None else int(b * SR)]; x = x / (np.abs(x).max() + 1e-9)
    if pitch != 1: x = np.interp(np.arange(0, len(x) - 1, pitch), np.arange(len(x)), x)
    t = np.arange(len(x)) / SR; return x * np.clip(t / fi, 0, 1) * np.clip((len(x) / SR - t) / fo, 0, 1)
def wide(x, d=.017): y = np.concatenate([np.zeros(int(d * SR)), x])[:len(x)]; return np.stack([x * .8 + y * .35, x * .35 + y * .8], 1)
class Bus:
    def __init__(s): s.d = np.zeros((N + 8 * SR, 2)); s.w = s.d.copy()
    def add(s, t, x, g=1., pan=0., wet=.12):
        if x.ndim == 1: a = (np.clip(pan, -1, 1) + 1) * np.pi / 4; x = np.stack([x * np.cos(a), x * np.sin(a)], 1) * 1.2
        i = int(t * SR); x = x[max(0, -i):]; i = max(i, 0); x = x[:len(s.d) - i]; s.d[i:i + len(x)] += x * g; s.w[i:i + len(x)] += x * g * wet
fx, mu, am = Bus(), Bus(), Bus()
edge = lambda x, a=.003, r=.04: x * (np.clip(np.arange(len(x)) / SR / a, 0, 1) * np.clip((len(x) - np.arange(len(x))) / SR / r, 0, 1)).reshape((-1,) + (1,) * (x.ndim - 1))
def steps(t, d, v, gap=.33):
    for i, q in enumerate(np.arange(0, d, gap)): fx.add(t + q, S(f'step{i % 4 + 1}', pitch=R.uniform(.9, 1.05)), .30 * v)
pi = 0
def piece(t, v, pitch=1.):
    """a wooden piece set down on a board"""
    global pi; fx.add(t, S(f'piece{pi % 4 + 1}', pitch=.82 * pitch), .42 * v); fx.add(t, S('desk1', pitch=1.15 * pitch), .26 * v); pi += 1
for e in EV:
    t, n, v, p = e['t'], e['n'], e['v'], e['p']
    if n == 'slam': piece(t, 1.1 * min(v, 1.2), .8); fx.add(t, S('woodhit', pitch=.72), .62 * v); fx.add(t, F(S('punch', pitch=.75), 700), .45 * v); fx.add(t, F(S('slam', 0, .5), 1500), .28 * v, 0, .2); v > .65 and [fx.add(t + .05 + i * .045, S(f'piece{i % 4 + 1}', pitch=1.25), .10 * v * (1 - i / 6), .4 * (-1) ** i) for i in range(5)]
    elif n == 'click': piece(t, .95 * v)
    elif n == 'take': fx.add(t + .02, S('swish'), .16, .2); fx.add(t + .55, S('piece2', pitch=1.2), .10, .5)
    elif n == 'kingup': fx.add(t, S('whoosh'), .30, -.2)
    elif n == 'bonk': fx.add(t, S('piece3', pitch=1.15), .55, -.3); fx.add(t, S('bonk'), .42, -.3)
    elif n == 'drop': [fx.add(t + d, S(f'piece{i + 1}', pitch=1.1), g, -.5) for i, (d, g) in enumerate(((.0, .24), (.17, .14), (.27, .08)))]
    elif n == 'creak': fx.add(t, S('plank1', 0, .6), .20 * v, .4)
    elif n == 'page': fx.add(t - .05, S('page'), .34 * v, -.3)
    elif n == 'news': fx.add(t, F(S('news', 0, 1.0, 1, .02, .4), 4500), .24, .4)
    elif n == 'write': k = R.uniform(0, 3); fx.add(t, S('pencil', k, k + p, 1.05, .02, .06), .36 * v, -.3, .05)
    elif n == 'tap': fx.add(t, F(S('step2'), 900), .4, .2)
    elif n == 'slide': fx.add(t, F(S('scrape', .2, .36, 1.3, .01, .04), 3000), .22)
    elif n == 'kingfall': fx.add(t, S('piece4', pitch=.95), .40 * v, -.25); fx.add(t + .11, S('piece1', pitch=1.05), .18 * v, -.25); fx.add(t + .18, S('piece2', pitch=1.1), .08 * v, -.25)
    elif n == 'headdesk': fx.add(t, S('desk2', pitch=.7), .75); fx.add(t, S('thump'), .5); [fx.add(t + .06 + i * .05, S(f'piece{i + 1}', pitch=1.3), .10) for i in range(3)]
    elif n == 'rain': am.add(t, wide(S('rain', 1, 1 + p, 1, .1, .3)), .11 * v)
    elif n == 'toss': fx.add(t, S('whoosh2'), .28, .3)
    elif n == 'walk': steps(t, p, v)
    elif n == 'cut': m = int(p); am.add(t, wide(S(('crickets', 'wind', 'rain', 'crickets', 'wind', 'crickets')[m], 2 + m * .3, 2.78 + m * .3 - (.25 if m > 2 else 0), 1, .01, .05)), (.08, .12, .12, .05, .12, .08)[m])
    elif n == 'tick': [fx.add(t + i * 1.0, S('clocktick', 0, 1.0), .22, 0, .2) for i in range(2)]
    elif n == 'crowd': am.add(t, wide(S('maracana', 2, 2 + p, 1, .15, .3)), .30); am.add(t, wide(S('crowdclap', 0, 1.7, 1, .05, .6)), .13)
    elif n == 'trunk': fx.add(t, S('rolling', 1, 1 + p, 1.15, .1, .2), .24, -.4); fx.add(t + p - .1, S('desk2', pitch=.6), .35, -.5)
    elif n == 'hush': am.add(t, wide(F(S('maracana', 9, 9 + p, 1, .3, .2), 600)), .07 * v)
    elif n == 'heart': [fx.add(t + d, np.tanh(1.8 * F(S('thump', pitch=.62), 170, o=4) * g * 2), .30, 0, .05) for d, g in ((0, 1), (.18, .7))]
    elif n == 'pawn': fx.add(t, S('piece1', pitch=.9), 1.0, 0, .5); fx.add(t, S('desk1', pitch=1.2), .40, 0, .4)
    elif n == 'gasp': fx.add(t, S('gasp'), .24, .4); am.add(t + .05, wide(S('crowdaww', 0, .8, 1.25, .05, .4)), .10)
    elif n == 'wobble': [fx.add(t + d, S(f'piece{i % 4 + 1}', pitch=1.3), .10 + .03 * i, .1) for i, d in enumerate((0, .11, .21, .30, .38, .45))]
    elif n == 'kingboom': fx.add(t, S('piece4', pitch=.7), .8); fx.add(t, S('woodhit', pitch=.55), .85); fx.add(t, F(S('boomfar'), 900), .8, 0, .3); fx.add(t, F(S('punch', pitch=.6), 600), .6); [fx.add(t + d, S('piece2', pitch=.9), g) for d, g in ((.14, .22), (.24, .1))]
    elif n == 'roar': g = v > 1; am.add(t, wide(S('goalcrowd', 0, 5.0 if g else 1.5, 1, .04, 2.0 if g else .9)), .72 if g else .22); am.add(t + .05, wide(S('crowdroar', .3, 5.2 if g else 1.8, 1, .1, 2.0 if g else 1.0)), .46 if g else .14); g and am.add(t + .3, wide(S('crowdclap', 0, 3.6, 1, .2, 1.2)), .14)
    elif n == 'crown': fx.add(t, S('coinspin', 0, .9, 1, .002, .4), .30, .5); fx.add(t, S('lid'), .22, .5)
    elif n == 'rattle': [fx.add(t + i * .07, S('desk1', pitch=1.1 + .05 * i), .16 + .05 * i, -.5) for i in range(5)]
    elif n == 'burst': fx.add(t, S('slam', 0, .7), .6, -.4, .2); fx.add(t, S('crack1'), .35, -.4); fx.add(t, S('whoosh', pitch=.8), .4, -.3)
    elif n == 'books':
        fx.add(t - .1, wide(S('flutter', 0, None, 1, .02, .3)), .40); fx.add(t + .8, wide(S('flutter2', 0, None, 1, .05, .4)), .30)
        for i in range(34): q = t + .55 + 1.45 * R.random(); fx.add(q, F(S('desk2' if i % 2 else 'mattress', pitch=R.uniform(.7, 1.1)), 1400), R.uniform(.09, .22), R.uniform(-.8, .8)); i % 3 == 0 and fx.add(q, S('page', 0, .35, R.uniform(.9, 1.2)), .14, R.uniform(-.8, .8))
    elif n == 'word': fx.add(t, F(S('boomfar', pitch=1.2 - .2 * p), 700), .5, 0, .25)
    elif n == 'morning': am.add(t, wide(S('crickets', 0, p, 1, .2, .3)), .03)
# ---- music: piano, soft strings built from a few pure tones, drums. No saw waves, nothing that buzzes
def piano(m, d=2.6): t = T(d); return edge(sum(np.sin(PI2 * hz(m) * k * (1 + .0004 * k * k) * t) * np.exp(-t * (1.1 + .8 * k)) * (.8 if k == 1 else .5 / k) for k in range(1, 8)), .004, .3)
def strings(m, d, a=.12, r=.25): t = T(d); return edge(np.stack([sum(np.sin(PI2 * hz(m + dt) * k * t + 3 * k * (1 + dt) + .5 * np.sin(PI2 * 4.6 * t + s)) / k ** 1.9 for k in range(1, 6) for dt in (-.05 * s, .04 * s)) for s in (1, -1.2)], 1) * .3, a, r)
def bass(m, d): t = T(d); return edge(np.sin(PI2 * hz(m) * t) + .35 * np.sin(PI2 * 2 * hz(m) * t) * np.exp(-t * 4), .008, .08)
def drum(a=130, b=45, d=.4): t = T(d); return edge(np.sin(PI2 * np.cumsum(b + (a - b) * np.exp(-t * 28)) / SR) * np.exp(-t * 9))
kick = lambda t, g=.6: mu.add(t, drum(), g, 0, .05)
clap = lambda t, g=.2: (mu.add(t, wide(S('crowdclap', 1.0, 1.12, 1, .001, .09)), g * .5), mu.add(t, S('plank1', 0, .15, 1.4), g))
CH = {'Am': (45, 57, 60, 64), 'F': (41, 57, 60, 65), 'C': (48, 55, 60, 64), 'G': (43, 55, 59, 62), 'Dm': (38, 57, 62, 65), 'E': (40, 56, 59, 64), 'A': (45, 57, 61, 64), 'D': (38, 57, 62, 66)}
def chord(t, c, d, g=.1, p=.12): [mu.add(t, strings(m, d + .15), g, 0, .4) for m in CH[c][1:]]; mu.add(t, bass(CH[c][0] - (12 if CH[c][0] > 42 else 0), d), .2, 0, .02); [mu.add(t + .012 * i, piano(m), p, .2 * i - .3, .4) for i, m in enumerate(CH[c])]
def pluck(m, d=.5): t = T(d); return edge(sum(np.sin(PI2 * hz(m) * k * t) * np.exp(-t * (7 + 3 * k)) / k ** 1.3 for k in range(1, 7)), .003, .1)
# a sneaking tune: he thinks, the genius laughs
TUNE = (57, 0, 64, 63, 0, 60, 57, 0, 53, 0, 60, 59, 0, 57, 56, 0)
def sneak(t0, t1, g=.2, up=0, dens=1):
    for i, t in enumerate(np.arange(t0, t1 - .01, .25)):
        m = TUNE[i % 16]; m and mu.add(t, pluck(m + up), g, .25 * (-1) ** i, .3); m and dens > 1 and mu.add(t, piano(m + 12 + up, .7), g * .4, -.2, .3)
        i % 4 == 0 and mu.add(t, bass((33, 33, 29, 28)[(i // 4) % 4], .3), .26, 0, .03)
sneak(.5, 3.25, .24, 0, 2); [mu.add(t, piano(m, 1.6), .15, .3, .4) for t, m in ((1.75, 76), (2.0, 72))]
sneak(3.5, 5.0, .22); [mu.add(5.4 + i * .27, piano(m, 1.4), .16, 0, .5) for i, m in enumerate((64, 63, 62, 61))]
sneak(6.5, 7.5, .22); mu.add(8.05, piano(45, 2.), .2, 0, .5); [mu.add(t, pluck(m), .2, 0, .3) for t, m in ((8.5, 57), (8.75, 60), (9.0, 63), (9.25, 64))]
P = ('Am', 'F', 'C', 'G')
for i, t in enumerate(np.arange(9.5, 13.5, .5)): chord(t, P[(i // 2) % 4], .48, .05 + .008 * i, .08); kick(t, .38 + .03 * i); i > 2 and clap(t + .25, .10 + .015 * i)
sneak(9.5, 13.4, .16, 0, 2)
[mu.add(t, piano(m, 3), .18, 0, .6) for t, m in ((13.5, 57), (14.0, 60), (14.5, 56), (15.0, 57), (16.0, 60), (16.5, 64))]; mu.add(13.5, strings(45, 3.3, .3, .3), .09, 0, .4); mu.add(15.9, strings(64, 1.05, .7, .1), .09, 0, .4)
for i, t in enumerate(np.arange(17, 22.4, .5)): kick(t, .5 + .02 * i); clap(t + .25, .14 + .008 * i); i % 2 == 0 and chord(t, P[(i // 2) % 4], .95, .10 + .004 * i, .11); i > 5 and kick(t + .25, .4)
for i, t in enumerate(np.arange(19, 22.4, .125)): mu.add(t, piano(CH[P[int((t - 17) / 1) % 4]][1 + i % 3] + 12, .4), .06 + .002 * i, .4 * (-1) ** i, .25)
kick(22.5, .9); mu.add(22.5, strings(45, 1.4, .01, .6), .16); [mu.add(22.95 + i * .25, piano(m, 2.4), .15, 0, .6) for i, m in enumerate((60, 57, 53, 52))]
mu.add(24, strings(45, 2.9, 1.0, .1), .06, 0, .5); [mu.add(t, piano(m, 2.6), .14, 0, .6) for t, m in ((25.5, 57), (25.75, 64), (26.0, 69), (26.5, 72))]
mu.add(27.1, strings(76, 1.36, 1.1, .02), .05, 0, .6); mu.add(27.1, strings(69, 1.36, 1.1, .02), .05, 0, .6)
for t, c in ((28.5, 'F'), (29.5, 'G'), (30.5, 'C'), (31.5, 'F'), (32.25, 'G')): chord(t, c, 1.0 if t < 32 else .7, .16, .17)
for i, t in enumerate(np.arange(28.5, 33, .5)): t != 30 and (kick(t, .7), clap(t + .25, .18))
[mu.add(t, piano(m, 2), .2, .1, .5) for t, m in ((28.5, 81), (29, 77), (29.5, 83), (30.5, 84), (31, 79), (31.5, 81), (31.75, 84), (32.25, 83), (32.5, 86))]
sneak(33.0, 35.9, .24, 0, 2); [mu.add(t, piano(m, 1.2), .14, .3, .4) for t, m in ((34.25, 76), (34.5, 72))]
Lr = int(1.5 * SR); ir = np.stack([R.standard_normal(Lr), R.standard_normal(Lr)], 1) * np.exp(-np.arange(Lr) / SR * 4.5)[:, None]; ir = F(F(ir, 4500, o=1), 250, 'high', 1); ir[:int(.012 * SR)] = 0; ir /= np.sqrt((ir ** 2).sum(0))
room = lambda b: (b.d + np.stack([signal.fftconvolve(b.w[:, i], ir[:, i])[:len(b.d)] for i in (0, 1)], 1))[:N]
m, f, a = room(mu), room(fx), room(am); db = lambda x: 20 * np.log10(np.sqrt((x ** 2).mean()) + 1e-9); print('music %.1f effects %.1f places %.1f' % (db(m), db(f), db(a)))
__import__('os').environ.get('STEM') and np.save(__import__('os').environ['STEM'], (f + a * 1.1).astype(np.float32))
a = F(a, 90, 'high'); air = wide(S('wind', 0, 6, .5))[:N]; air = np.tile(air, (4, 1))[:N] * .006
y = F(m * .40 + f * 1.0 + a * 1.1 + air, 32, 'high'); y += .4 * F(y, 2500, 'high', 1); t = np.arange(N) / SR; y *= np.clip((DUR - t) / .04, 0, 1)[:, None]; 
# a smooth limiter with a look ahead of 4 ms: small hits keep their point, big ones stay bigger
from scipy.ndimage import maximum_filter1d, uniform_filter1d
y /= np.percentile(np.abs(y), 99.0); env = maximum_filter1d(np.abs(y).max(1), int(.012 * SR)); gain = np.where(env > 1, np.maximum(env, 1) ** -.72, 1.); y *= uniform_filter1d(gain, int(.008 * SR))[:, None]; y *= .8 / np.abs(y).max()
wf.write(sys.argv[2] + '.raw.wav', SR, y.astype(np.float32)); subprocess.run(['ffmpeg', '-nostdin', '-y', '-v', 'error', '-i', sys.argv[2] + '.raw.wav', '-af', 'volume=-0.1dB', '-ac', '2', '-c:a', 'pcm_s24le', sys.argv[2]], check=True); print('ok')
