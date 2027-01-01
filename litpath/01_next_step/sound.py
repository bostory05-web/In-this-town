#!/usr/bin/env python3
"""All sound of "The next step", made from nothing but numpy: score, effects, room. python3 sound.py <events.json> <out.wav>
120 beats a minute. Fear in D minor, silence in the leap, D major from the first step on; every slab that lights plays the next note of the tune."""
import json, sys, subprocess, numpy as np
from scipy import signal
import scipy.io.wavfile as wf
SR = 48000; DUR = 37.5; N = int(DUR * SR); R = np.random.default_rng(11); EV = json.load(open(sys.argv[1]))
T = lambda d: np.arange(int(d * SR)) / SR
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
def F(x, f, k='low', o=2): return signal.sosfilt(signal.butter(o, f, k, fs=SR, output='sos'), x, axis=0)
def env(d, a, r): t = T(d); return np.clip(t / a, 0, 1) * np.clip((d - t) / r, 0, 1)
def noise(d): return R.standard_normal(int(d * SR))
class Bus:
    def __init__(s): s.d = np.zeros((N + SR * 6, 2)); s.w = np.zeros((N + SR * 6, 2))
    def add(s, t, x, g=1., pan=0., wet=.25):
        if x.ndim == 1: a = (pan + 1) * np.pi / 4; x = np.stack([x * np.cos(a), x * np.sin(a)], 1) * 1.2
        i = int(t * SR)
        if i < 0: x = x[-i:]; i = 0
        x = x[:max(0, len(s.d) - i)]; s.d[i:i + len(x)] += x * g; s.w[i:i + len(x)] += x * g * wet
fx, mu = Bus(), Bus()
# ---- instruments
def bell(m, d=2.2, b=1.): t = T(d); f = hz(m); return sum(a * np.sin(2 * np.pi * f * r * t + b * .6 * np.sin(2 * np.pi * f * 3.01 * t) * np.exp(-t * 9)) * np.exp(-t * k) for r, a, k in ((1, 1, 2.4), (2.0, .45, 3.6), (2.99, .22, 6), (4.02, .12, 9), (5.4, .06, 14))) * np.clip(t / .002, 0, 1) * np.clip((d - t) / .1, 0, 1)
def pluck(m, d=1.2, br=.5): t = T(d); f = hz(m); return sum(np.sin(2 * np.pi * f * k * t) * np.exp(-t * (3 + 2.4 * k)) * br ** (k - 1) for k in range(1, 7)) * np.clip(t / .003, 0, 1) * np.clip((d - t) / .05, 0, 1)
def saws(m, d, a, r, cut, n=5, det=.10):
    t = T(d); o = np.zeros((len(t), 2))
    for i in range(n):
        f = hz(m + det * (i - (n - 1) / 2)) * (1 + .0016 * np.sin(2 * np.pi * 5.1 * t + i)); p = np.cumsum(f) / SR + R.random(); s = 2 * (p % 1) - 1; pan = (i / (n - 1) - .5) * 1.4; o[:, 0] += s * (1 - pan) / 2; o[:, 1] += s * (1 + pan) / 2
    return F(o / n, cut, o=2) * env(d, a, r)[:, None]
def choir(m, d, a=.5, r=.9):
    x = saws(m, d, a, r, 6000, 7, .16); return sum(F(x, [f * .86, f * 1.16], 'band', 1) * g for f, g in ((620, 1), (1050, .65), (2700, .16))) * 1.7
def sub(f0, f1, d, k): t = T(d); f = f1 + (f0 - f1) * np.exp(-t * k); return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 3.2 / d) * np.clip(t / .002, 0, 1) * np.clip((d - t) / .04, 0, 1)
def thump(): x = sub(75, 42, .3, 20); return x + .8 * sub(190, 95, .3, 24) + np.tanh(3 * sub(150, 84, .3, 20)) * .30 + F(noise(.3), 500) * np.exp(-T(.3) * 45) * .8
def tom(m=43, d=.7): return .7 * np.tanh(2.2 * sub(hz(m + 12) * 1.8, hz(m + 12), d, 26)) * np.exp(-T(d) * 5) + sub(hz(m) * 2.1, hz(m), d, 26) + F(noise(d), 900) * np.exp(-T(d) * 42) * .5
def swell(d, lo=300, hi=6000):
    x = np.stack([noise(d), noise(d)], 1); t = T(d) / d; y = np.zeros_like(x)
    for i, f in enumerate(np.geomspace(lo, hi, 7)): y += F(x, [f * .8, f * 1.25], 'band', 1) * (np.exp(-((t * 6 - i) / 1.4) ** 2))[:, None]
    return y * (t ** 2.2)[:, None] * np.clip((d - T(d)) / .01, 0, 1)[:, None]
# ---- effects
def rock(d=1.9, big=1.):
    o = np.zeros(int(d * SR)); n = int(70 * big)
    for i in range(n):
        at = R.random() ** 2.0 * (d - .25); L = .02 + .09 * R.random(); g = np.exp(-at * 1.7) * (.25 + .75 * R.random()); f = 180 * 2 ** (R.random() * 4.0); x = F(noise(L + .06), [f * .7, min(f * 1.6, 20000)], 'band', 1) * np.exp(-T(L + .06) / (L * .28)); j = int(at * SR); o[j:j + len(x)] += x[:len(o) - j] * g
    cr = F(noise(.05), 6000) * np.exp(-T(.05) * 90); o[:len(cr)] += cr * .8; b = sub(120, 38, .9, 14); o[:len(b)] += b * 1.1 * big; return np.tanh((o + F(noise(d), 260) * np.exp(-T(d) * 2.6) * 2.4 * big) * .8)
def step(p=0): return F(noise(.12), 700 + 300 * R.random()) * np.exp(-T(.12) * 55) * 1.6 + sub(120, 60, .12, 40) * .5
def flick(): d = .22; t = T(d); z = np.sign(np.sin(2 * np.pi * 100 * t)) * (R.random(len(t)) > .3); return F(z, [900, 5200], 'band') * np.exp(-t * 14) * .5 + bell(98, d, 2) * .10
def off(): d = .9; t = T(d); f = 90 + 620 * np.exp(-t * 7); return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 5) * .5 + np.r_[F(noise(.03), 3000), np.zeros(len(t) - int(.03 * SR))] * .5 + sub(70, 40, d, 8) * .6
def whoosh(d, f0, f1, sh=.5): x = np.stack([noise(d), noise(d)], 1); t = T(d) / d; o = np.zeros_like(x); fs = np.geomspace(f0, f1, 9); [o.__iadd__(F(x, [f * .75, f * 1.3], 'band', 1) * np.exp(-((t * 8 - i) / 1.5) ** 2)[:, None]) for i, f in enumerate(fs)]; return o * (np.minimum(t / sh, (1 - t) / (1 - sh)).clip(0, 1) ** 1.3)[:, None]
TUNE = [0, 62, 69, 71, 74, 78, 74, 79, 83, 81, 85, 88, 86, 90]  # note of slab 1...13
for e in EV:
    t, n, v, p = e['t'], e['n'], e['v'], e['p']
    if n == 'flick': fx.add(t, flick(), .55 * v, .3 if t < 2 else 0, .2)
    elif n == 'lightoff': fx.add(t, off(), .8 * v, .35 if t < 2 else 0, .35)
    elif n == 'break': fx.add(t, rock(2.1 if p < 3 else 1.5, 1.2 if p == 2 else 1), {1: .62, 2: .7, 3: .36}[p], {1: .3, 2: -.1, 3: -.4}[p], .35)
    elif n == 'gaspfall': fx.add(t + .12, whoosh(1.7, 1500, 170, .25), .55, 0, .5); d = 1.7; q = T(d); fx.add(t + .1, np.sin(2 * np.pi * np.cumsum(620 * np.exp(-q * .95)) / SR) * np.exp(-q * 1.5) * env(d, .05, .3), .11, .3, .9)
    elif n in ('far', 'farq'): x = off()[:int(.7 * SR)] * .5; x = F(np.r_[x, np.zeros(SR // 4)] + np.r_[np.zeros(int(.12 * SR)), rock(.9, .5)[:len(x) + SR // 4 - int(.12 * SR)]] * .8, 1200 + 5000 * v); fx.add(t, x, .30 * v if n == 'far' else .22 * v, (p - .5) * 1.4, .7)
    elif n == 'step': fx.add(t, step(), .55 * v, 0, .15)
    elif n == 'slip': fx.add(t - .05, whoosh(.55, 500, 2600, .5), .5, 0, .2); fx.add(t, F(noise(.22), [1500, 6000], 'band') * np.exp(-T(.22) * 16), .30, .1, .2); [fx.add(8.62 + i * .17, whoosh(.2, 700, 1700), .22, (-1) ** i * .5, .1) for i in range(4)]
    elif n == 'pebble': [fx.add(t + a, F(noise(.05), [1500 + 700 * i % 1900, 7000], 'band') * np.exp(-T(.05) * 110), .5 * .72 ** i, .2, .3 + .22 * i) for i, a in enumerate((0, .08, .19, .42, .74, 1.12))]
    elif n == 'rumble': d = 3.1; q = T(d) / d; fx.add(t, F(noise(d), 130, o=3) * (q ** 1.6) * np.clip((1 - q) * 12, 0, 1), 2.6, 0, .2)
    elif n == 'heart': [fx.add(t + a, thump(), g, 0, .12) for a, g in ((0, 1.1), (.21, .8))]
    elif n == 'breath': fx.add(t, F(noise(.55), [700, 3200], 'band') * np.sin(np.pi * T(.55) / .55) ** 1.5, .10, 0, .15); fx.add(t + .62, F(noise(.4), [400, 1900], 'band') * np.sin(np.pi * T(.4) / .4) ** 1.2, .08, 0, .15)
    elif n == 'crackle': [fx.add(t + .75 * R.random() ** .7, F(noise(.03), [900, 6000], 'band') * np.exp(-T(.03) * 160), .3 + .4 * R.random(), .3 * R.random() - .15, .2) for _ in range(22)]
    elif n == 'leap': fx.add(t - .2, whoosh(1.0, 260, 2400, .35), .9, 0, .4); fx.add(t, sub(100, 40, .6, 16), .8)
    elif n == 'slowair': x = whoosh(2.6, 500, 260, .4); fx.add(t, x, .42, 0, .6)
    elif n == 'suck': fx.add(t - .17, swell(.6, 400, 5000), .40, 0, .05)
    elif n == 'firststep': big = 1 if p < 2 else .6; fx.add(t, sub(150, 34, 2.4, 9), 1.05 * big, 0, .1); fx.add(t, tom(38, .9), .55 * big, 0, .3); fx.add(t, F(np.stack([noise(2.6), noise(2.6)], 1), 3500, 'high') * np.exp(-T(2.6) * 2.6)[:, None], .10 * big, 0, .6); [fx.add(t + i * .028, bell(m, 3.4), .20 * big, (i % 3 - 1) * .5, .6) for i, m in enumerate((62, 69, 74, 78, 81, 86, 90))]
    elif n == 'lightstep': m = TUNE[int(p)]; fx.add(t, bell(m, 1.8), .36, .15 * (-1) ** p, .4); fx.add(t, bell(m + 12, 1.2), .10, -.3, .5); fx.add(t, step(), .5); fx.add(t, sub(130, 55, .28, 24), .45); fx.add(t, F(noise(.35), 5000, 'high') * np.exp(-T(.35) * 13), .07, 0, .5)
    elif n == 'cloth': fx.add(t, whoosh(.45, 500, 1300), .22, -.4, .1)
    elif n == 'clasp': fx.add(t, F(noise(.09), 1700) * np.exp(-T(.09) * 60), .8, 0, .2); [fx.add(t + i * .06, bell(m, 2.4), .16, 0, .6) for i, m in enumerate((74, 78, 83))]
    elif n == 'surge': fx.add(t - 1.0, swell(1.0, 300, 8000), .42, 0, .3); fx.add(t, sub(130, 36, 2.0, 9), .8); fx.add(t, whoosh(3.2, 300, 3500, .5), .30, 0, .5)
    elif n == 'spark': m = [74, 78, 81, 86, 88, 90, 93, 98][(int(p) * 3) % 8]; fx.add(t, bell(m, 1.1), .16 * v, .9 * np.sin(p * 2.1), .7)
    elif n == 'text': [fx.add(t + i * .05, bell(m, 3.0), .15 * v, 0, .7) for i, m in enumerate((74, 81, 86) if not p else (69, 74, 78, 86))]
# ---- score
air = np.stack([F(noise(DUR + 1), [120, 700], 'band', 1), F(noise(DUR + 1), [120, 700], 'band', 1)], 1); q = T(DUR + 1); air *= np.interp(q, [0, .3, 3, 10, 15.8, 16.5, 19.4, 19.9, 20, 36, 37.4], [.8, 1, 1.3, 1, .8, 1.6, 1.6, .2, .6, .6, 0])[:, None]; mu.add(0, air, .030, 0, .1)
def pad(t, d, notes, g, cut=1400, a=.5, r=.8): [mu.add(t, saws(m, d + r, a, r, cut), g, 0, .45) for m in notes]
# 0-10 waiting: a low drone, a lonely tune, a clock
pad(0, 3, (38, 45, 53), .15, 500, .15); pad(3, 3.5, (34, 46, 50, 57), .15, 700); pad(6.5, 3.5, (43, 50, 58), .13, 600); mu.add(0, sub(80, 36.7, 1.8, 10), .7)
for t, m in ((0, 74), (.5, 69), (1.5, 65), (2.5, 64), (3, 74), (3.5, 70), (4, 65), (4.5, 77), (5, 76), (5.5, 74), (6, 69), (6.5, 70), (7.5, 67), (8, 62)): mu.add(t, pluck(m, 1.8, .42), .24, .25 * np.sin(t * 3), .7)
for i in range(20):
    if 8.4 < i * .5 < 9.4: continue
    mu.add(i * .5, F(noise(.03), 4500, 'high') * np.exp(-T(.03) * 190), .10 if i % 2 else .16, .3, .2)
# 10-13 the wave comes: low drums that double, strings that climb
for t in np.r_[np.arange(10, 11.5, .5), np.arange(11.5, 12.5, .25), np.arange(12.5, 13, .125)]: mu.add(t, tom(36 + (t > 12), .6), .30 + .16 * (t - 10), .3 * np.sin(t * 9), .3)
for t, ns in ((10, (38, 50, 53, 57)), (11, (39, 51, 55, 58)), (12, (40, 52, 56, 61))): pad(t, 1, ns, .19, 1100 + 700 * (t - 10), .1, .25)
mu.add(13, sub(90, 30, 2, 8), .9, 0, .3)
# 13-16 almost nothing: one high thread and the heart
mu.add(13, saws(81, 3.0, 1.2, .5, 2600, 3, .05), .055, 0, .7); pad(13, 2.6, (38,), .15, 300, .4, .4)
for t in (13, 13.75): [mu.add(t + a, thump(), g, 0, .12) for a, g in ((0, 1.1), (.21, .8))]
# 16.9-19.5 the leap: a held breath, open fifths, a voice
for m in (50, 57, 64, 69): mu.add(16.9, choir(m, 3.0, .9, .55), .30, 0, .8)
for i, m in enumerate((69, 74, 76, 81, 76, 74, 69, 64)): mu.add(17.2 + i * .28, bell(m, 1.6), .055, .5 * np.sin(i), .9)
# 20 the light
for m in (50, 57, 62, 66, 69): mu.add(20, saws(m, 2.6, .02, 1.1, 2600), .15, 0, .45); mu.add(20, choir(m + 12, 2.6, .05, 1.2), .15, 0, .6)
CH = [(22, 24, 38, (62, 66, 69)), (24, 26, 43, (62, 67, 71)), (26, 27, 45, (61, 64, 69)), (31, 33, 38, (62, 66, 69)), (33, 34, 45, (61, 64, 69)), (34, 35, 47, (62, 66, 71)), (35, 36, 43, (62, 67, 71))]
def kick(): return sub(150, 46, .32, 34) + F(noise(.32), 3000) * np.exp(-T(.32) * 160) * .5
def clap(): return F(noise(.22), [1100, 6000], 'band') * np.exp(-T(.22) * 22)
for a, b, bs, ch in CH:
    big = a >= 31; pad(a, b - a, ch, .13 if not big else .16, 2300 if not big else 3600, .04, .22); [mu.add(a, choir(m + 12, b - a + .4, .15, .45), .11 if not big else .20, 0, .55) for m in ch]
    if big: pad(a, b - a, (ch[2] + 12,), .08, 5000, .05, .3)
    for i, t in enumerate(np.arange(a, b, .25)): x = saws(bs, .26, .006, .08, 520, 3, .06); mu.add(t, x, .52 if i % 2 == 0 else .36, 0, .05)
    for i, t in enumerate(np.arange(a, b, .125)): m = (ch * 2)[(0, 2, 1, 2, 0, 2, 1, 2)[i % 8]] + (12 if i % 4 != 3 else 24); mu.add(t, pluck(m, .5, .45), .085 if i % 2 else .125, .6 * np.sin(i * 1.7), .35)
    for i, t in enumerate(np.arange(a, b, .5)): mu.add(t, kick(), .74, 0, .04); (i % 2) and mu.add(t, clap(), .24 if big else .17, 0, .3); mu.add(t + .25, F(noise(.06), 7000, 'high') * np.exp(-T(.06) * 70), .13, .2, .1)
mu.add(21.0, swell(1.0, 400, 7000), .28, 0, .3)
# 27-31 one hand held out: piano-like and quiet, then the second light
pad(27, 2.5, (47, 54, 62, 66), .10, 900, .3, .5); [mu.add(27 + i * .5, pluck(m, 1.8, .4), .26, 0, .6) for i, m in enumerate((78, 74, 71, 74, 76))]
pad(29.5, 1.5, (43, 50, 62, 67, 71), .13, 2200, .02, .4); [mu.add(29.5, choir(m, 1.7, .1, .5), .15, 0, .6) for m in (74, 79, 83)]
for i, t in enumerate(np.arange(30, 31, .125)): mu.add(t, tom(38 + i // 3, .4), .12 + .035 * i, 0, .3)
TOP = ((31, 78, 1), (32, 81, .5), (32.5, 86, .5), (33, 85, .75), (33.75, 81, .25), (34, 83, .5), (34.5, 86, .5), (35, 88, .5), (35.5, 90, .5), (36, 86, 1.5))
for t, m, d in TOP: mu.add(t, saws(m - 12, d + .25, .03, .2, 3800, 5, .08), .15, 0, .5); mu.add(t, bell(m, 1.6), .12, 0, .5)
for m in (38, 50, 57, 62, 66, 69, 74): mu.add(36, saws(m, 1.45, .02, 1.3, 2400), .13, 0, .6)
mu.add(36, sub(130, 36.7, 1.5, 9), .9, 0, .2)
# ---- the room, the balance, the finish
L = int(2.6 * SR); ir = np.stack([R.standard_normal(L), R.standard_normal(L)], 1) * np.exp(-np.arange(L) / SR * 2.5)[:, None]; ir = F(F(ir, 5200, o=1), 180, 'high', 1); ir[:int(.018 * SR)] = 0; ir /= np.sqrt((ir ** 2).sum(0))
def room(b): return b.d + np.stack([signal.fftconvolve(b.w[:, i], ir[:, i])[:len(b.d)] for i in (0, 1)], 1) * .9
f, m = room(fx)[:N], room(mu)[:N]
tt = np.arange(N) / SR; hush = np.interp(tt, [0, 15.7, 15.95, 16.85, 16.9, 19.35, 19.62, 19.97, 20, DUR], [1, 1, .25, .4, 1, 1, .10, .05, 1, 1]); m *= (hush * np.interp(tt, [0, 9.8, 10, 12.98, 13, 16, 16.9, 26.9, 27, 29.4, 29.5, 30.9, 31, 36, DUR], [1.15, 1.15, 1.35, 1.9, 1, 1, 1.1, 1, 1.35, 1.35, 1.2, 1.3, 1.75, 1.9, 1.7]))[:, None]; f *= np.interp(tt, [0, 19.4, 19.98, 20, DUR], [1, 1, .8, 1, 1])[:, None]
k = np.ones(N); [k.__setitem__(slice(int(t * SR), int(t * SR) + 9600), np.minimum(k[int(t * SR):int(t * SR) + 9600], .55 + .45 * np.linspace(0, 1, 9600))) for a, b, *_ in CH for t in np.arange(a, b, .5)]; m *= k[:, None]
db = lambda x: 20 * np.log10(np.sqrt((x ** 2).mean()) + 1e-9); print('music %.1f  effects %.1f dB' % (db(m), db(f)))
y = F(m * .62 + f * .78, 28, 'high'); y -= .5 * F(y, 75, 'low', 1); y += .75 * F(y, 2200, 'high', 1); y *= np.clip(tt / .004, 0, 1)[:, None] * np.clip((DUR - tt) / .35, 0, 1)[:, None]
pk = np.percentile(np.abs(y), 99.7); y = np.tanh(y / pk * .85) * .85; wf.write(sys.argv[2] + '.raw.wav', SR, y.astype(np.float32))
subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', sys.argv[2] + '.raw.wav', '-af', 'loudnorm=I=-14:TP=-1.5:LRA=14,aresample=48000', '-ac', '2', '-c:a', 'pcm_s24le', sys.argv[2]], check=True)
for a, b, n in ((0, 3, 'fall'), (3, 6.5, 'field'), (6.5, 10, 'edge'), (10, 13, 'wave'), (13, 16, 'heart'), (16, 16.9, 'crouch'), (16.9, 19.5, 'leap'), (19.5, 20, 'hush'), (20, 22, 'light'), (22, 27, 'run'), (27, 29.5, 'hand'), (31, 36, 'paths'), (36, 37.5, 'end')): print('%-7s %.1f dB' % (n, db(y[int(a * SR):int(b * SR)])))
