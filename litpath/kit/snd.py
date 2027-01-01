#!/usr/bin/env python3
"""Sound kit of The Lit Path. A film does "from snd import *", adds its effects (fx), places (am) and music (mu), then calls finish(). Every effect is a real recording from audio/sfx (CC0). python sound.py <events.json> <out.wav>"""
import json, sys, os, subprocess, numpy as np
from scipy import signal
import scipy.io.wavfile as wf
SR = 48000; DUR = float(os.environ.get('DUR', 36)); N = int(DUR * SR); R = np.random.default_rng(5); EV = json.load(open(sys.argv[1])); PI2 = 2 * np.pi; A = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'audio', 'sfx')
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
    def __init__(s): s.d = np.zeros((N + 8 * SR, 2), 'f4' if DUR > 120 else float); s.w = s.d.copy()  # a long film in 32 bit: half the memory
    def add(s, t, x, g=1., pan=0., wet=.12):
        if x.ndim == 1: a = (np.clip(pan, -1, 1) + 1) * np.pi / 4; x = np.stack([x * np.cos(a), x * np.sin(a)], 1) * 1.2
        i = int(t * SR); x = x[max(0, -i):]; i = max(i, 0); x = x[:len(s.d) - i]; s.d[i:i + len(x)] += x * g; s.w[i:i + len(x)] += x * g * wet
fx, mu, am = Bus(), Bus(), Bus()
edge = lambda x, a=.003, r=.04: x * (np.clip(np.arange(len(x)) / SR / a, 0, 1) * np.clip((len(x) - np.arange(len(x))) / SR / r, 0, 1)).reshape((-1,) + (1,) * (x.ndim - 1))
def steps(t, d, v, gap=.33):
    for i, q in enumerate(np.arange(0, d, gap)): fx.add(t + q, S(f'step{i % 4 + 1}', pitch=R.uniform(.9, 1.05)), .30 * v)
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
def gtr(m, d=1.6, bright=3200, damp=.996):
    """a plucked steel string (Karplus-Strong)"""
    n = SR / hz(m); k = int(n - .2); fr = min(n - k, .95); x = np.zeros(int(d * SR)); b = F(R.uniform(-1, 1, k), bright); x[:k] = b - b.mean(); a = np.zeros(k + 2); a[0] = 1; a[k] = -damp * (1 - fr); a[k + 1] = -damp * fr; y = signal.lfilter([1.], a, x); y = y / (np.abs(y).max() + 1e-9); return edge(y, .002, .12)
def strum(t, ms, g=.2, up=0, d=1.2, pan=.15, gap=.011): [mu.add(t + i * gap, gtr(m, d), g * (.85 + .15 * R.random()), pan, .22) for i, m in enumerate(ms[::-1] if up else ms)]
Lr = int(1.5 * SR); ir = np.stack([R.standard_normal(Lr), R.standard_normal(Lr)], 1) * np.exp(-np.arange(Lr) / SR * 4.5)[:, None]; ir = F(F(ir, 4500, o=1), 250, 'high', 1); ir[:int(.012 * SR)] = 0; ir /= np.sqrt((ir ** 2).sum(0))
room = lambda b: (b.d + np.stack([signal.fftconvolve(b.w[:, i], ir[:, i])[:len(b.d)] for i in (0, 1)], 1))[:N]
def finish(gm=.40, gf=1.0, ga=1.1):
    m, f, a = room(mu), room(fx), room(am); db = lambda x: 20 * np.log10(np.sqrt((x ** 2).mean()) + 1e-9); print('music %.1f effects %.1f places %.1f' % (db(m), db(f), db(a)))
    __import__('os').environ.get('STEM') and np.save(__import__('os').environ['STEM'], (f * gf + a * ga).astype(np.float32))
    a = F(a, 90, 'high'); air = wide(S('wind', 0, 6, .5))[:N]; air = np.tile(air, (N // len(air) + 1, 1))[:N] * .006
    y = F(m * gm + f * gf + a * ga + air, 32, 'high'); y += .4 * F(y, 2500, 'high', 1); t = np.arange(N) / SR; y *= np.clip((DUR - t) / .04, 0, 1)[:, None]; 
    # a smooth limiter with a look ahead of 4 ms: small hits keep their point, big ones stay bigger
    from scipy.ndimage import maximum_filter1d, uniform_filter1d
    y /= np.percentile(np.abs(y), 99.0); env = maximum_filter1d(np.abs(y).max(1), int(.012 * SR)); gain = np.where(env > 1, np.maximum(env, 1) ** -.72, 1.); y *= uniform_filter1d(gain, int(.008 * SR))[:, None]; y *= .8 / np.abs(y).max()
    wf.write(sys.argv[2] + '.raw.wav', SR, y.astype(np.float32)); subprocess.run(['ffmpeg', '-nostdin', '-y', '-v', 'error', '-i', sys.argv[2] + '.raw.wav', '-af', 'volume=-0.1dB', '-ac', '2', '-c:a', 'pcm_s24le', sys.argv[2]], check=True); print('ok')
