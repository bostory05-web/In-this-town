#!/usr/bin/env python3
"""Sound of "You vs Your Phone", made here with numpy: a dark ticking score, a phone that buzzes, stretches and pulls. python sound.py <events.json> <out.wav>"""
import json, sys, subprocess, numpy as np
from scipy import signal
import scipy.io.wavfile as wf
SR = 48000; DUR = 36.0; N = int(DUR * SR); R = np.random.default_rng(11); EV = json.load(open(sys.argv[1])); tt = np.arange(N) / SR; PI2 = 2 * np.pi
T = lambda d: np.arange(int(d * SR)) / SR
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
F = lambda x, f, k='low', o=2: signal.sosfilt(signal.butter(o, f, k, fs=SR, output='sos'), x, axis=0)
nz = lambda d: R.standard_normal(int(d * SR)); ex = lambda d, k: np.exp(-T(d) * k)
st = lambda x: np.repeat(x[:, None], 2, 1) if x.ndim == 1 else x
def edge(x, a=.003, r=.04): n = len(x); t = np.arange(n) / SR; e = np.clip(t / a, 0, 1) * np.clip((n / SR - t) / r, 0, 1); return x * (e if x.ndim == 1 else e[:, None])
class Bus:
    def __init__(s): s.d = np.zeros((N + 6 * SR, 2)); s.w = s.d.copy()
    def add(s, t, x, g=1., pan=0., wet=.15):
        if x.ndim == 1: a = (np.clip(pan, -1, 1) + 1) * np.pi / 4; x = np.stack([x * np.cos(a), x * np.sin(a)], 1) * 1.2
        i = int(t * SR); x = x[max(0, -i):]; i = max(i, 0); s.d[i:i + len(x)] += x * g; s.w[i:i + len(x)] += x * g * wet
fx, mu = Bus(), Bus()
sweep = lambda f: np.sin(PI2 * np.cumsum(f) / SR)
def thud(a=120, b=42, d=.45, k=20): t = T(d); return edge(sweep(b + (a - b) * np.exp(-t * k)) * np.exp(-t * 7) + F(nz(d), 1100) * np.exp(-t * 45) * .9)
def wood(f=310): t = T(.22); return edge(sum(np.sin(PI2 * f * r * t) * np.exp(-t * k) * g for r, k, g in ((1, 32, .7), (2.4, 45, .4), (4.1, 70, .3))) + F(nz(.22), [400, 4000], 'band') * np.exp(-t * 60) * .8)
def whoosh(d, lo, hi, pk=.5):
    x = np.stack([nz(d), nz(d)], 1); t = T(d) / d; o = 0
    for i, f in enumerate(np.geomspace(lo, hi, 8)): o = o + F(x, [f * .75, f * 1.3], 'band', 1) * np.exp(-((t * 7 - i) / 1.4) ** 2)[:, None]
    return o * (np.minimum(t / pk, (1 - t) / (1 - pk)).clip(0, 1) ** 1.5)[:, None]
def buzz(d=.34): t = T(d); return edge(np.tanh(3 * np.sin(PI2 * 158 * t) + 1.2 * np.sin(PI2 * 316 * t)) * (.75 + .25 * np.sign(np.sin(PI2 * 31 * t))) * .5 + F(nz(d), [1500, 5000], 'band') * (np.sin(PI2 * 158 * t) > .6) * .5, .006, .03)
def ping(m, d=1.2, k=4.5): t = T(d); f = hz(m); return edge((np.sin(PI2 * f * t) + .35 * np.sin(PI2 * 2.76 * f * t) * np.exp(-t * 8)) * np.exp(-t * k), .002, .1)
def rub(a, b, d): t = T(d) / d; f = a * (b / a) ** t * (1 + .03 * np.sin(PI2 * 17 * t * d)); p = np.cumsum(f) / SR; return edge(F((2 * (p % 1) - 1) + .5 * nz(d), [300, 2600], 'band') * np.sin(np.pi * t) ** .7, .01, .04)
def creak(d=.55): t = T(d); f = 95 + 60 * np.sin(np.pi * t / d) + 18 * np.sin(PI2 * 5 * t); p = np.cumsum(f) / SR; g = (p % 1 < .12) * nz(d); return edge(F(g * 3, [500, 2800], 'band') * np.sin(np.pi * t / d), .01, .05)
def scr(d=.13): t = T(d); return edge(F(nz(d), [2300, 7000], 'band') * np.sin(np.pi * t / d) ** 1.2)
def talk(m, n): return np.concatenate([edge(np.tanh(2 * sweep(hz(m + R.choice([0, 3, 5, 7, -2])) * (1 + .15 * np.linspace(0, 1, int(.075 * SR))))) * .5, .006, .02) for _ in range(n)])
def heart(): x = np.tanh(2.4 * thud(92, 46, .28, 14)) * .7; o = np.zeros(int(.55 * SR)); o[:len(x)] += x; j = int(.19 * SR); o[j:j + len(x)] += x * .7; return o
for e in EV:
    t, n, v, p = e['t'], e['n'], e['v'], e['p']
    if n == 'tug': fx.add(t, rub(130, 230, .42), .40); fx.add(t + .1, thud(90, 60, .2), .35)
    elif n == 'snap': fx.add(t - .02, edge(nz(.05) * ex(.05, 70)), .5); fx.add(t, thud(170, 45, .5), .9, 0, .3); fx.add(t, whoosh(.4, 3000, 500, .2), .5)
    elif n == 'suck': fx.add(t - .12, edge(sweep(np.geomspace(300, 1400, int(.13 * SR))) * np.linspace(0, 1, int(.13 * SR))), .22); fx.add(t, wood(700), .2)
    elif n == 'write':
        q = t
        while q < t + p - .1: d = R.uniform(.09, .2); fx.add(q, scr(d), .075 * R.uniform(.7, 1.2), -.2, .05); q += d + R.uniform(.02, .09)
    elif n == 'buzz': fx.add(t, buzz(), .42 * v, .15, .08); fx.add(t, F(buzz(), 400), .4 * v)
    elif n == 'ding': fx.add(t, ping(88), .17, .2, .3); fx.add(t + .09, ping(93), .17, .2, .3)
    elif n == 'grab': fx.add(t, wood(420), .35); fx.add(t - .12, whoosh(.2, 800, 2500), .2)
    elif n == 'slide': fx.add(t, edge(F(nz(.25), [250, 1800], 'band') * np.sin(np.pi * T(.25) / .25)), .28)
    elif n == 'slam': fx.add(t, wood(190), .9, .1, .25); fx.add(t, thud(150, 50, .5), .9)
    elif n == 'rattle': [fx.add(t + i * .06, wood(R.uniform(230, 330)), .10 + .035 * i, .15) for i in range(int(p / .06))]; [fx.add(t + i * .25, buzz(.18), .16) for i in range(2)]
    elif n == 'burst': fx.add(t, wood(160), 1.0, .1, .4); fx.add(t, thud(190, 38, .9, 12), 1.0, 0, .4); fx.add(t, F(nz(.7), 5000) * ex(.7, 8), .32, 0, .3)
    elif n == 'rise': fx.add(t, whoosh(.75, 200, 1800, .7), .5); fx.add(t, edge(sweep(np.geomspace(70, 260, int(.7 * SR))) * np.linspace(0, 1, int(.7 * SR))), .25)
    elif n == 'stomp': fx.add(t, thud(110, 34, 1.0, 12), 1.2, 0, .35)
    elif n == 'say': fx.add(t, talk(57, 5), .15, .3, .2)
    elif n == 'wait': fx.add(t, ping(75, .8), .15, -.2, .3)
    elif n == 'clasp': fx.add(t, thud(210, 80, .22, 30), .6); fx.add(t, edge(F(nz(.08), 3500) * ex(.08, 45)), .5)
    elif n == 'sit': fx.add(t, F(nz(.4), 700) * ex(.4, 12), .6)
    elif n == 'swipe': fx.add(t, whoosh(.16, 1200, 3800, .4), .17); fx.add(t + .07, edge(np.sin(PI2 * 1400 * T(.03)) * ex(.03, 90)), .08)
    elif n == 'tick': fx.add(t, thud(100 - 7 * p, 38, .8, 12), .5 + .1 * p, 0, .35); fx.add(t, ping(91 - 3 * p, 1.4), .13, 0, .5)
    elif n == 'rush': d = p; q = T(d) / d; fx.add(t, np.stack([F(nz(d), [500, 3500], 'band', 1), F(nz(d), [500, 3500], 'band', 1)], 1) * (q ** 2.4)[:, None], .16); ph = np.cumsum(2 + 16 * q ** 1.7) / SR; [fx.add(t + i / SR, edge(F(nz(.03), 3000, 'high') * ex(.03, 160)), .20, .3 * (-1) ** k) for k, i in enumerate(np.where(np.diff(np.floor(ph)) > 0)[0])]
    elif n == 'stop': fx.add(t, thud(80, 30, 1.6, 10), .9, 0, .5)
    elif n == 'beard': fx.add(t, scr(.3), .06); fx.add(t + .4, scr(.3), .06)
    elif n == 'step': fx.add(t, thud(95, 50, .16), .55 * v); fx.add(t, wood(140), .16 * v)
    elif n == 'shoot': fx.add(t - .05, whoosh(.36, 500, 3400, .7), .5, .3); fx.add(t - .05, rub(110, 340, .33), .26, .2)
    elif n == 'alarm': [fx.add(t + i * .16, edge(np.tanh(2 * np.sin(PI2 * f * T(.13)))), .10, .3, .2) for i, f in enumerate((880, 660, 880, 660))]
    elif n == 'fall': fx.add(t, thud(125, 40, .6), 1.1 * v, 0, .25); fx.add(t + .04, wood(150), .4 * v); fx.add(t + .16, thud(100, 48, .3), .4 * v)
    elif n == 'creak': fx.add(t, creak(), .55, -.3, .15); fx.add(t, edge(F(nz(.35), [200, 900], 'band') * np.sin(np.pi * T(.35) / .35)), .5, -.2)
    elif n == 'slip': fx.add(t, whoosh(.25, 2600, 700), .3); fx.add(t + .4, wood(330), .3)
    elif n == 'pan': fx.add(t, whoosh(2.2, 180, 1400, .8), .28)
    elif n == 'reveal': fx.add(t, thud(75, 28, 2.2, 8), 1.1, 0, .5); [fx.add(t + .02 * i, ping(m, 2.6, 1.6), .10, 0, .6) for i, m in enumerate((60, 66, 73))]
    elif n == 'heart': fx.add(t, heart(), 1.0, 0, .1)
    elif n == 'unplug': fx.add(t, edge(nz(.7) * ex(.7, 11) * (R.random(int(.7 * SR)) > .5), .0005), .42, 0, .4); fx.add(t, thud(200, 30, 1.5, 10), 1.2, 0, .5); [fx.add(t + R.uniform(.03, .5), edge(F(nz(.05), 2500, 'high') * ex(.05, 60)), .22, R.uniform(-.6, .6)) for _ in range(14)]
    elif n == 'down': d = 1.35; q = T(d) / d; pc = np.cumsum(330 * 2 ** (-3.6 * q ** 1.2)) / SR; fx.add(t, edge(F(2 * (pc % 1) - 1, 1800) * (1 - q) ** .4, .02, .1), .24, .2, .35)
    elif n == 'morning': [fx.add(t + a, edge(sweep(f0 * (1 + .22 * np.sin(PI2 * 13 * T(.15)))) * np.sin(np.pi * T(.15) / .15)), .035, pan, .5) for a, f0, pan in ((.9, 3300, .5), (1.12, 3700, .5), (1.32, 3400, .5), (2.0, 4100, -.5), (2.2, 3900, -.5), (3.6, 3500, .4), (3.8, 3800, .4))]
    elif n == 'creep': fx.add(t, rub(120, 300, .4), .42); fx.add(t, thud(85, 30, .5, 10), 1.0)
# ---- the score: D minor, a clock that never stops
def saw(m, d, cut, a=.01, r=.08, det=.08, n=4):
    t = T(d); o = np.zeros((len(t), 2))
    for i in range(n): s = 2 * ((t * hz(m + det * (i - (n - 1) / 2)) + R.random()) % 1) - 1; w = i / (n - 1); o[:, 0] += s * (1 - .7 * w); o[:, 1] += s * (.3 + .7 * w)
    return edge(F(o / n, cut), a, r)
def cello(m, d, b=1.): t = T(d); return saw(m, d, 500 + 900 * b, .035, .1, .05) * (1 + .12 * np.sin(PI2 * 5.2 * t))[:, None]
def piano(m, d=2.6): t = T(d); return edge(sum(np.sin(PI2 * hz(m) * k * (1 + .0004 * k * k) * t) * np.exp(-t * (1.1 + .8 * k)) * (.8 if k == 1 else .55 / k) for k in range(1, 9)), .004, .3)
def pulse(t, m, d=.2, g=.3): mu.add(t, saw(m, d, 380, .005, .05, .05) + st(np.sin(PI2 * hz(m) * T(d)) * np.clip((d - T(d)) / .06, 0, 1) * .8), g, 0, .03)
kick = lambda: np.tanh(1.8 * thud(150, 44, .34, 28)) * .8
snare = lambda: edge(F(nz(.22), [700, 7000], 'band') * ex(.22, 18) * .8 + np.sin(PI2 * 180 * T(.22)) * ex(.22, 24) * .6)
tock = lambda hi: edge(np.sin(PI2 * (2300 if hi else 1700) * T(.04)) * ex(.04, 110) + F(nz(.04), 3000, 'high') * ex(.04, 130) * .5)
for i, t in enumerate(np.arange(1.75, 6.5, .5)): mu.add(t, tock(i % 2), .10, .4, .2)
for i in range(12): pulse(i * .125, 38 + (1 if i in (6, 7, 10, 11) else 0), .11, .34)                       # 0-1.5: already a fight
[mu.add(t, kick(), .75, 0, .05) for t in (0, .5, 1, 1.25)]; mu.add(0, cello(62, 1.5), .16); mu.add(0, cello(63, 1.5), .11)
for t, m in ((2, 38), (3, 38), (3.5, 39), (4, 38), (4.5, 41), (5, 39), (5.5, 38), (6, 37)): pulse(t, m, .42, .22)
[mu.add(2 + t, piano(m), .20, .1, .4) for t, m in ((0, 74), (.5, 77), (1, 76), (1.5, 69), (2.5, 74), (3.5, 70))]; mu.add(5.5, saw(50, 1.0, 900, .9, .02), .16); mu.add(5.5, saw(51, 1.0, 900, .9, .02), .13)
[mu.add(6.5, cello(m, 1.3, 2), .13, 0, .4) for m in (38, 50, 56, 63)]; mu.add(7.35, cello(37, 1.6, 1.5), .22, 0, .3); [mu.add(7.9 + i * .25, piano(m, 1.4), .15, .3, .5) for i, m in enumerate((74, 73, 70, 69, 65))]
# the couch: a sweet little loop that speeds up and goes sour
q, i, L = 9.5, 0, (74, 77, 81, 77, 72, 76, 79, 76)
while q < 14.95: k = np.clip((q - 10.6) / 4.4, 0, 1); mu.add(q, ping(L[i % 8] - 12 * (i % 16 > 11) - k * 1.2, .5, 7), .15, .3 * (-1) ** i, .3); i += 1; q += .25 * (1 - .62 * k ** 1.3)
for i, t in enumerate(np.arange(9.5, 15, .5)): mu.add(t, kick(), .35 + .3 * (t > 12), 0, .04); pulse(t, (38, 38, 36, 36, 34, 34, 33, 33, 34, 34, 33)[i], .4, .28)
mu.add(12.4, saw(50, 2.6, 1500, 2.5, .02), .16); mu.add(12.4, saw(57, 2.6, 1500, 2.5, .02), .12); mu.add(12.4, saw(63, 2.6, 1500, 2.5, .02), .10)
for t, m in ((15.5, 62), (16, 65), (16.5, 64), (17, 57)): mu.add(t, piano(m, 3), .24, 0, .6)
[mu.add(t, tock(i % 2), .11, .4, .3) for i, t in enumerate(np.arange(15.5, 17.5, .5))]
# the fight
for i, t in enumerate(np.arange(17.5, 18.25, .25)): pulse(t, 38, .2, .3)
P = (38, 38, 41, 41, 34, 34, 37, 37, 38, 38, 41, 43)
for i, t in enumerate(np.arange(18.3 - .3 + .5, 23.95, .125)): pulse(t, P[int((t - 18.5) / .5) % 12] + (12 if i % 8 in (3, 6) else 0), .11, .32); mu.add(t, tock(0), .07, .3)
for i, t in enumerate(np.arange(18.5, 23.95, .5)): mu.add(t, kick(), .8, 0, .05); (i % 2) and mu.add(t, snare(), .34, 0, .25); (i % 4 == 3) and mu.add(t + .25, kick(), .6)
for t, m, d in ((18.5, 62, .9), (19.5, 65, .9), (20.5, 63, .45), (21, 62, .9), (22, 68, .45), (22.5, 69, .45), (23, 73, .95)): mu.add(t, cello(m, d, 2.2), .20, -.2, .3); mu.add(t, cello(m - 12, d, 1.4), .16, .2, .3)
mu.add(24, cello(26 + 12, 2.6, .3), .22, 0, .5); mu.add(24, saw(74, 2.5, 2400, 2.2, .1), .035, 0, .6); mu.add(26.5, saw(38, 1.98, 500, .5, .02), .2); mu.add(27, saw(62, 1.48, 2600, 1.4, .01), .10); mu.add(27, saw(63, 1.48, 2600, 1.4, .01), .08)
# morning: the same notes, now in D major
for t, ms in ((30.5, (38, 50, 57, 62)), (31.5, (43, 55, 59, 62)), (32.5, (45, 52, 57, 61)), (33.5, (38, 50, 57, 66)), (34.5, (43, 55, 62, 66))): [mu.add(t + .015 * i, piano(m, 2.8), .13, 0, .5) for i, m in enumerate(ms)]; [mu.add(t, cello(m, 1.15 if t < 34 else .6, .9), .085, 0, .5) for m in ms[1:]]
[mu.add(30.5 + t, piano(m, 2.4), .20, .1, .5) for t, m in ((0, 74), (.5, 78), (1, 76), (1.5, 69), (2, 73), (2.5, 74), (3, 81), (3.5, 78), (4, 79))]
for i, t in enumerate(np.arange(33, 35, .5)): mu.add(t, kick(), .4, 0, .05); pulse(t, 38 if t < 34.5 else 43, .4, .22)
mu.add(35.1, cello(38, .9, .8), .26); mu.add(35.1, cello(39, .9, .8), .2)
Lr = int(1.6 * SR); ir = np.stack([R.standard_normal(Lr), R.standard_normal(Lr)], 1) * np.exp(-np.arange(Lr) / SR * 4)[:, None]; ir = F(F(ir, 4800, o=1), 220, 'high', 1); ir[:int(.012 * SR)] = 0; ir /= np.sqrt((ir ** 2).sum(0))
room = lambda b: (b.d + np.stack([signal.fftconvolve(b.w[:, i], ir[:, i])[:len(b.d)] for i in (0, 1)], 1))[:N]
m, f = room(mu), room(fx); db = lambda x: 20 * np.log10(np.sqrt((x ** 2).mean()) + 1e-9); print('music %.1f effects %.1f' % (db(m), db(f)))
rm = F(np.stack([nz(DUR), nz(DUR)], 1), 300) * .012
y = F(m * .8 + f * .95 + rm, 32, 'high'); y += .6 * F(y, 2200, 'high', 1); y *= np.clip((DUR - tt) / .04, 0, 1)[:, None]; y = np.tanh(y / np.percentile(np.abs(y), 99.6) * .85) * .85
wf.write(sys.argv[2] + '.raw.wav', SR, y.astype(np.float32)); subprocess.run(['ffmpeg', '-nostdin', '-y', '-v', 'error', '-i', sys.argv[2] + '.raw.wav', '-af', 'loudnorm=I=-15:TP=-3:LRA=13,aresample=48000', '-ac', '2', '-c:a', 'pcm_s24le', sys.argv[2]], check=True)
