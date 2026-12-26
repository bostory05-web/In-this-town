#!/usr/bin/env python3
"""Sound of "Motivation vs Discipline". Every effect is a real recording from audio/sfx (CC0); only the music (piano, soft strings, drums) is made here. python sound.py <events.json> <out.wav>"""
import json, sys, os, subprocess, numpy as np
from scipy import signal
import scipy.io.wavfile as wf
SR = 48000; DUR = 36.0; N = int(DUR * SR); R = np.random.default_rng(4); EV = json.load(open(sys.argv[1])); PI2 = 2 * np.pi; A = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'audio', 'sfx')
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
def steps(t, d, v, n='grassrun', gap=.17):
    for i, q in enumerate(np.arange(0, d, gap)): k = (.05, .22, .35, .63, .78, 1.06)[i % 6] if n == 'grassrun' else (.35, .8, 1.48, 2.2, 3.6, 4.3)[i % 6]; fx.add(t + q, S(n, k, k + .2, R.uniform(.85, 1.0), .01, .08), .34 * v * R.uniform(.8, 1.1)); fx.add(t + q, F(S('thump', 0, .3), 300), .25 * v)
bi = 0
for e in EV:
    t, n, v, p = e['t'], e['n'], e['v'], e['p']
    if n == 'kick': fx.add(t - .005, S(f'ball{bi % 3 + 1}', pitch=.78), .75 * min(v, 1.3)); fx.add(t, F(S('punch', pitch=.8), 900), .55 * v); fx.add(t, F(S('thud2', pitch=.9), 260), .5 * max(0, v - .6)); fx.add(t + .02, S('swish'), .16 * v, .2); bi += 1
    elif n == 'fire': fx.add(t - .02, S('ignite'), .42 * v, .1, .2); fx.add(t, S('fire', 1, 2.2, 1, .05, .8), .30 * v, .2)
    elif n == 'net': fx.add(t, S('net1'), .5 * v, .35); fx.add(t + .05, S('net2'), .42 * v, .4); fx.add(t, F(S('sails', 0, .6), 500, 'high'), .20 * v, .3); fx.add(t, F(S('ball1', pitch=.6), 500), .4 * v, .2)
    elif n == 'post': fx.add(t, S('clash2', 0, .7, .62, .001, .4), .42 * v, .35, .25); fx.add(t, F(S('slam', 0, .4), 1200), .3 * v, .3); fx.add(t, S('ball2', pitch=.9), .5 * v, .3)
    elif n == 'miss': fx.add(t, S('whoosh2'), .28, .5)
    elif n == 'cheerS': fx.add(t, wide(S('crowdclap', .1, 1.7, 1, .05, .7)), .13 * v)
    elif n == 'laugh': fx.add(t, S('crowdlaugh', 0, 1.1, 1, .03, .5), .36 * v, .15)
    elif n == 'hop': fx.add(t + .03, S('ball3', pitch=1.1), .15); fx.add(t + .3, S('ball2', pitch=1.1), .11, .2)
    elif n == 'bonk': fx.add(t, S('ball3', pitch=1.12), .6); fx.add(t, S('bonk'), .35)
    elif n == 'jump': fx.add(t, S('whoosh'), .3, .1); steps(t - .1, .1, .7)
    elif n == 'fall': fx.add(t, S('thud'), .55 * v); fx.add(t + .02, S('mattress'), .32 * v)
    elif n == 'slip': fx.add(t, S('squelch'), .4); fx.add(t + .05, S('whoosh'), .22)
    elif n == 'splat': fx.add(t, S('splat'), .5); fx.add(t + .03, S('splash2'), .25)
    elif n == 'run': steps(t, p, v)
    elif n == 'walk': steps(t, p, v, 'grasswalk', .3)
    elif n == 'step1': fx.add(t, S('grassrun', .22, .5, .8, .01, .1), .45); fx.add(t, F(S('thump'), 250), .8)
    elif n == 'rain': am.add(t, wide(S('rain', .5, .5 + p, 1, .02, .15)), .15 * v); am.add(t + .3, wide(S('thunder2', 0, None, 1, .01, .8)), .20)
    elif n == 'sizzle': fx.add(t, S('sizzle', .0, 1.7, 1, .02, 1.0), .5 * v, .2)
    elif n == 'cut': m = int(p) % 6; am.add(t, wide(S(('rain', 'wind', 'crickets', 'crickets', 'rain', 'wind')[m] if v == 1 else ('rain', 'wind', 'crickets')[m], 2 + m * .3, 2.78 + m * .3 if v == 1 else 2.25 + m * .3, 1, .01, .05)), (.13, .16, .10, .10, .14, .16)[m] * v)
    elif n == 'crickets': am.add(t, wide(S('crickets', 0, p, 1, .1, .5)), .09)
    elif n == 'pant': fx.add(t, S('gasp', pitch=.95), .20); fx.add(t + .75, S('gasp', pitch=.9), .16)
    elif n == 'stadium': am.add(t, wide(S('maracana', 2, 2 + p, 1, .15, .35)), .30); am.add(t, wide(S('chant', 1, 1 + p, 1, .3, .5)), .10)
    elif n == 'boom': fx.add(t, F(S('boomfar'), 900), .6, 0, .3)
    elif n == 'roar': g = v > 1; am.add(t, wide(S('goalcrowd', 0, 4.6 if g else 2.2, 1, .04, 1.6)), .66 if g else .20); am.add(t + .05, wide(S('crowdroar', .3, 5.0 if g else 2.4, 1, .1, 1.8)), .42 if g else .12); g and am.add(t + .3, wide(S('crowdclap', 0, 3.6, 1, .2, 1.2)), .12)
    elif n == 'shove': fx.add(t, S('punch'), .6); fx.add(t, S('grunt'), .22)
    elif n == 'groan': am.add(t + .1, wide(S('crowdaww', 0, None, .82, .05, .8)), .30); am.add(t + .2, wide(S('moan', pitch=.9, fo=.6)), .07)
    elif n == 'crash': fx.add(t, S('crash', 0, 1.6, 1, .001, .9), .55, .1, .3); fx.add(t + .02, S('jarbreak'), .45, .2, .3); fx.add(t + .35, S('debris2', 0, 1.2, 1, .05, .8), .2, .2)
    elif n == 'hush': am.add(t, wide(F(S('maracana', 9, 9 + p, 1, .3, .1), 500)), .06)
    elif n == 'heart': [fx.add(t + d, np.tanh(1.8 * F(S('thump', pitch=.62), 170, o=4) * g * 2), .30, 0, .05) for d, g in ((0, 1), (.18, .7))]
    elif n == 'air': fx.add(t, S('wind', 3, 3 + p, 1.3, .3, .05), .20, 0, .3); fx.add(t + .9, S('whoosh2'), .3, .3)
    elif n == 'burnup': fx.add(t, S('ignite', pitch=.7), .45, 0, .3); am.add(t, wide(S('fire', 3, 3 + p, 1, .3, .3)), .42)
    elif n == 'word': fx.add(t, F(S('boomfar', pitch=1.2 - .2 * p), 700), .7, 0, .25)
    elif n == 'birds': am.add(t, wide(S('grasswalk', 0, .3)), 0)
    elif n == 'drop': fx.add(t, S('balldrop', 0, None, .95), .3)
# ---- music: piano, soft strings built from a few pure tones, drums. No saw waves, nothing that buzzes
def piano(m, d=2.6): t = T(d); return edge(sum(np.sin(PI2 * hz(m) * k * (1 + .0004 * k * k) * t) * np.exp(-t * (1.1 + .8 * k)) * (.8 if k == 1 else .5 / k) for k in range(1, 8)), .004, .3)
def strings(m, d, a=.12, r=.25): t = T(d); return edge(np.stack([sum(np.sin(PI2 * hz(m + dt) * k * t + 3 * k * (1 + dt) + .5 * np.sin(PI2 * 4.6 * t + s)) / k ** 1.9 for k in range(1, 6) for dt in (-.05 * s, .04 * s)) for s in (1, -1.2)], 1) * .3, a, r)
def bass(m, d): t = T(d); return edge(np.sin(PI2 * hz(m) * t) + .35 * np.sin(PI2 * 2 * hz(m) * t) * np.exp(-t * 4), .008, .08)
def drum(a=130, b=45, d=.4): t = T(d); return edge(np.sin(PI2 * np.cumsum(b + (a - b) * np.exp(-t * 28)) / SR) * np.exp(-t * 9))
kick = lambda t, g=.6: mu.add(t, drum(), g, 0, .05)
clap = lambda t, g=.2: (mu.add(t, wide(S('crowdclap', 1.0, 1.12, 1, .001, .09)), g * .5), mu.add(t, S('plank1', 0, .15, 1.4), g))
CH = {'Am': (45, 57, 60, 64), 'F': (41, 57, 60, 65), 'C': (48, 55, 60, 64), 'G': (43, 55, 59, 62), 'Dm': (38, 57, 62, 65), 'E': (40, 56, 59, 64), 'A': (45, 57, 61, 64), 'D': (38, 57, 62, 66)}
def chord(t, c, d, g=.1, p=.12): [mu.add(t, strings(m, d + .15), g, 0, .4) for m in CH[c][1:]]; mu.add(t, bass(CH[c][0] - (12 if CH[c][0] > 42 else 0), d), .2, 0, .02); [mu.add(t + .012 * i, piano(m), p, .2 * i - .3, .4) for i, m in enumerate(CH[c])]
for t, c in ((0, 'Am'), (1.75, 'F'), (3.5, 'Am'), (5.0, 'F')): chord(t, c, 1.6)
for i, t in enumerate(np.arange(0, 6.5, .5)): t != 3.0 and kick(t, .55); (i % 2) and clap(t, .16)
for i, t in enumerate(np.arange(0, 6.4, .25)): mu.add(t, piano((69, 72, 76, 72)[i % 4] + (0 if t < 1.75 or 3.5 <= t < 5 else -4 if i % 4 == 0 else 0), .9), .10, .3 * (-1) ** i, .3)
chord(6.5, 'Dm', 1.4, .1, .1); chord(8.0, 'E', 1.4, .1, .1); [mu.add(7.6 + i * .3, piano(m, 2), .16, .2, .5) for i, m in enumerate((77, 76, 74, 71, 68))]
P = ('Am', 'F', 'C', 'G')    # the days: the same four chords, a little more every time
for i, t in enumerate(np.arange(9.5, 13.5, .5)): chord(t, P[(i // 2) % 4], .48, .07 + .006 * i, .09); kick(t, .4 + .03 * i); i > 2 and (clap(t + .25, .10 + .015 * i))
for i, t in enumerate(np.arange(9.5, 13.45, .125)): mu.add(t, piano(CH[P[int((t - 9.5) / 1) % 4]][1 + i % 3] + 12, .5), .05 + .0018 * i, .4 * (-1) ** i, .25)
[mu.add(t, piano(m, 3), .20, 0, .6) for t, m in ((13.5, 57), (14.0, 60), (14.5, 64), (15.0, 62), (15.5, 64))]; mu.add(13.5, strings(45, 2.4), .12, 0, .4); mu.add(15.05, strings(64, 1.3, .8, .1), .10, 0, .4); chord(16.36, 'C', .64, .13, .15); kick(16.36, .7)
for i, t in enumerate(np.arange(17, 21, .5)): kick(t, .55 + .03 * i); clap(t + .25, .16); i % 2 == 0 and chord(t, P[(i // 2) % 4], .95, .12, .12); i > 3 and kick(t + .25, .45)
mu.add(21.0, strings(57, .55, .01, .05), .2); kick(21.0, .9); [mu.add(22.6 + i * .28, piano(m, 2.6), .17, 0, .6) for i, m in enumerate((64, 60, 57, 53))]
mu.add(24, strings(45, 3.0, 1.0, .1), .07, 0, .5); [mu.add(t, piano(m, 3), .12, 0, .6) for t, m in ((24.0, 69), (25.0, 72), (26.0, 71))]; mu.add(27.05, strings(76, 1.24, .9, .02), .05, 0, .6); mu.add(27.05, strings(69, 1.24, .9, .02), .05, 0, .6)
for i, (t, c) in enumerate(((28.3, 'F'), (29.0, 'G'), (30.0, 'C'), (31.0, 'F'), (32.0, 'G'))): chord(t, c, 1.0, .16, .17)
for i, t in enumerate((28.3, 29, 29.5, 30, 30.5, 31, 31.5, 32, 32.5)): kick(t, .7); clap(t + .25, .18)
[mu.add(t, piano(m, 2), .2, .1, .5) for t, m in ((28.3, 81), (29, 79), (29.5, 83), (30, 84), (30.5, 79), (31, 81), (31.5, 84), (32, 83), (32.5, 79))]
chord(33, 'C', 1.4, .08, .12); chord(34.5, 'G', 1.4, .08, .12); [mu.add(t, piano(m, 1.6), .15, .1, .5) for t, m in ((33.5, 76), (34, 79), (34.5, 74), (35, 71), (35.5, 68), (35.75, 71))]
Lr = int(1.5 * SR); ir = np.stack([R.standard_normal(Lr), R.standard_normal(Lr)], 1) * np.exp(-np.arange(Lr) / SR * 4.5)[:, None]; ir = F(F(ir, 4500, o=1), 250, 'high', 1); ir[:int(.012 * SR)] = 0; ir /= np.sqrt((ir ** 2).sum(0))
room = lambda b: (b.d + np.stack([signal.fftconvolve(b.w[:, i], ir[:, i])[:len(b.d)] for i in (0, 1)], 1))[:N]
m, f, a = room(mu), room(fx), room(am); db = lambda x: 20 * np.log10(np.sqrt((x ** 2).mean()) + 1e-9); print('music %.1f effects %.1f places %.1f' % (db(m), db(f), db(a)))
__import__('os').environ.get('STEM') and np.save(__import__('os').environ['STEM'], (f + a * 1.1).astype(np.float32))
a = F(a, 90, 'high'); air = wide(S('wind', 0, 6, .5))[:N]; air = np.tile(air, (4, 1))[:N] * .006
y = F(m * .40 + f * 1.0 + a * 1.1 + air, 32, 'high'); y += .4 * F(y, 2500, 'high', 1); t = np.arange(N) / SR; y *= np.clip((DUR - t) / .04, 0, 1)[:, None]; y = np.tanh(y / np.percentile(np.abs(y), 99.6) * .85) * .85
wf.write(sys.argv[2] + '.raw.wav', SR, y.astype(np.float32)); subprocess.run(['ffmpeg', '-nostdin', '-y', '-v', 'error', '-i', sys.argv[2] + '.raw.wav', '-af', 'loudnorm=I=-15:TP=-3:LRA=13,aresample=48000', '-ac', '2', '-c:a', 'pcm_s24le', sys.argv[2]], check=True); print('ok')
