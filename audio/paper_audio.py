#!/usr/bin/env python3
"""Tomorrow's Newspaper: Adam up front, real CC0 sounds on every page, step and splash, paper everywhere, a pen for the old man, and a town that goes completely quiet when the pages are empty. Writes build/eppaper/aud/mix.wav."""
import json, subprocess, numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt, fftconvolve
SR = 48000; B = 'build/eppaper/aud/'; J = json.load(open(B + 'timing.json')); T = J['T']; WT = J['WT']; D = J['D']; N = int(D * SR) + 1; r = np.random.default_rng(3)
at = lambda i: T[i][0]; end = lambda i: T[i][0] + T[i][1]; w = lambda i, n: WT[i][n][1]; hz = lambda n: 440 * 2 ** ((n - 69) / 12); db = lambda x: 10 ** (x / 20)
SH = {l.split('\t')[3].strip(): (float(l.split('\t')[0]), float(l.split('\t')[1])) for l in open('build/eppaper/shots.txt') if l[:1].isdigit()}
s0 = lambda n: SH[n][0]; s1 = lambda n: SH[n][1]
def filt(x, lo=None, hi=None):
    if lo: x = sosfilt(butter(2, lo, 'hp', fs=SR, output='sos'), x)
    if hi: x = sosfilt(butter(2, hi, 'lp', fs=SR, output='sos'), x)
    return x
def env(n, pts): return np.interp(np.arange(n) / SR, [p[0] for p in pts], [p[1] for p in pts])
C = {}
def X(name, rate=1.0, t0=0.0, dur=None, fade=0.03, lo=None, hi=None):
    if name not in C: x, q = sf.read(f'audio/sfx/{name}.flac'); x = x.mean(1) if x.ndim > 1 else x; C[name] = np.interp(np.arange(int(len(x) * SR / q)) * q / SR, np.arange(len(x)), x); C[name] /= np.abs(C[name]).max() + 1e-9
    x = C[name][int(t0 * SR):]; x = np.interp(np.arange(int(len(x) / rate)) * rate, np.arange(len(x)), x)
    if dur: x = x[:int(dur * SR)]
    x = filt(x, lo, hi).copy(); f = min(int(fade * SR), len(x) // 2); x[-f:] *= np.linspace(1, 0, f); x[:96] *= np.linspace(0, 1, 96); return x
def loop(name, dur, rate=1.0, cross=0.6, **k):
    x = X(name, rate, **k); c = int(cross * SR); L = min(len(x), int(4 * SR)); y = np.zeros(int(dur * SR) + L); p = 0; f = np.sin(np.linspace(0, np.pi / 2, c))
    while p < dur * SR: a = r.integers(0, max(1, len(x) - L)); q = x[a:a + L].copy(); q[:c] *= f; q[-c:] *= f[::-1]; y[p:p + L] += q; p += L - c
    return y[:int(dur * SR)]
class Bus:
    def __init__(s): s.x = np.zeros(N)
    def add(s, x, t, g=1.0):
        i = int(t * SR); j = max(0, -i); i = max(0, i); x = x[j:j + N - i]; s.x[i:i + len(x)] += x * g
# ---- effects ----
fx, bedb, mu = Bus(), Bus(), Bus()
# ---- music: a music box and soft strings in C ----
def box(f, d=1.8): q = np.arange(int(d * SR)) / SR; return (np.sin(2 * np.pi * f * q) * np.exp(-q * 3.0) + 0.35 * np.sin(2 * np.pi * f * 3.0 * q) * np.exp(-q * 7) + 0.12 * np.sin(2 * np.pi * f * 5.4 * q) * np.exp(-q * 14)) * np.minimum(1, q * 500)
def pz(f, d=0.3): q = np.arange(int(d * SR)) / SR; return (np.sin(2 * np.pi * f * q) + 0.5 * np.sin(4 * np.pi * f * q) * np.exp(-q * 12) + 0.2 * np.sin(6 * np.pi * f * q) * np.exp(-q * 20)) * np.exp(-q * 11) * np.minimum(1, q * 400)
def strg(f, d, att=0.8, rel=0.8): q = np.arange(int(d * SR)) / SR; x = sum(((q * f * (1 + e) + p) % 1) * 2 - 1 for e, p in ((0, 0), (0.003, .3), (-0.0035, .7))); return filt(x, 90, 1300) * np.minimum(1, np.minimum(q / att, np.maximum(0, d - q) / rel)) / 3
def brass(f, d=0.2): q = np.arange(int(d * SR)) / SR; return filt(((q * f) % 1) * 2 - 1, None, 1500) * np.minimum(1, np.minimum(q * 60, (d - q) * 25))
def pad(a, b, ch, g, **k): [mu.add(strg(hz(n), b - a, **k), a, g) for n in ch]
MEL = [76, 79, 84, 83, 79, 0, 76, 74, 76, 72, 0, 67, 72, 76, 74, 0]; CH = [(48, 64, 67), (45, 60, 64), (41, 57, 60), (43, 59, 62)]
def theme(a, b, u, g, gp=0.012, tr=0, start=0, low=True):  # the theme of the film: one short tune, slower and barer each time
    t = a; i = start
    while t < b - 0.05:
        n = MEL[i % 16]; n and mu.add(box(hz(n + tr)), t, g); (low and i % 4 == 0 and [mu.add(strg(hz(k + tr), min(4 * u + 0.5, b - t + 0.6), 0.5, 0.6), t, gp) for k in CH[(i // 4) % 4]]); t += u; i += 1
def sneak(a, b, u, g, tr=0):
    N_ = [48, 55, 60, 55, 46, 53, 58, 53]; t = a; i = 0
    while t < b: mu.add(pz(hz(N_[i % 8] + tr)), t, g); (i % 4 == 3 and mu.add(pz(hz(N_[i % 8] + 19 + tr)), t + u / 2, g * 0.6)); t += u; i += 1
def amb(name, a, b, g, f=0.15, **k): x = loop(name, b - a + f, **k); bedb.add(x * env(len(x), [(0, 0), (f, 1), (b - a, 1), (b - a + f, 0)]), a, g)
def boom(t, g=0.5, f=46, d=1.6): n = int(d * SR); q = np.arange(n) / SR; fx.add(np.sin(2 * np.pi * (f * q + 14 * (1 - np.exp(-q * 9)) / 9)) * np.exp(-q * 3.2) * np.minimum(1, q * 300), t, g)
def feet(t0, t1, per, g=0.16, wet=False):
    t = t0; i = 0
    while t < t1: fx.add(X(f'step{1 + i % 4}', 1.05 + 0.1 * r.random(), dur=0.3), t, g); (wet and fx.add(X(f'drip{1 + i % 3}', 1.1, dur=0.3), t + 0.02, g * 0.7)); t += per; i += 1
def slide(t, d, a, b, g=0.05):  # a slide whistle
    n = int(d * SR); q = np.linspace(0, 1, n); f = a * (b / a) ** (q ** 1.2) * (1 + 0.012 * np.sin(2 * np.pi * 7 * q * d)); fx.add((np.sin(2 * np.pi * np.cumsum(f) / SR) + 0.15 * np.sin(4 * np.pi * np.cumsum(f) / SR)) * np.minimum(1, np.minimum(q, 1 - q) * 14), t, g)
def pop(t, g=0.3, rate=1.3): fx.add(X('cork', rate, dur=0.4), t, g)
def word(t, g=0.05, n=None, i=0):  # a golden word leaves: a tiny glass blip, always from the same five notes
    q = np.arange(int(0.22 * SR)) / SR; f = hz((79, 84, 81, 86, 88)[i % 5] if n is None else n); fx.add(np.sin(2 * np.pi * f * q) * np.exp(-q * 22) * np.minimum(1, q * 900), t, g)
def words(t0, n, dt, g=0.035): [word(t0 + i * dt, g * (0.8 + 0.4 * r.random()), None, int(r.integers(5))) for i in range(n)]
def lid(t, g=0.3): fx.add(X('cork', 1.25, dur=0.3), t, g); fx.add(X('lid', 1.2, dur=0.4), t, g * 0.4)
def shine(t, g=0.04, ns=(72, 76, 79, 84, 88)): [mu.add(box(hz(k), 2.2), t + 0.06 * i, g) for i, k in enumerate(ns)]
def mur(a, b, g):  # the town talks: soft, wordless, far away
    n = int((b - a) * SR); x = np.zeros(n)
    for c in range(5):
        f0 = 110 * (1 + c * 0.23); q = np.arange(n) / SR; f = f0 * (1 + 0.08 * np.sin(q * (5 + c) + c) + 0.05 * np.sin(q * 11 + 2 * c)); z = ((np.cumsum(f) / SR) % 1) * 2 - 1; am = np.interp(q, np.arange(0, b - a + 0.3, 0.11), r.random(len(np.arange(0, b - a + 0.3, 0.11))) ** 2); x += filt(z * am, 250, 1100)
    fx.add(x * env(n, [(0, 0), (0.1, 1), (b - a - 0.15, 1), (b - a, 0)]), a, g)
def orb(t, g=0.05, d=1.5, up=1.0):  # a memory leaves: a glassy, rising shimmer
    n = int(d * SR); q = np.arange(n) / SR; x = sum(np.sin(2 * np.pi * np.cumsum(hz(k) * (1 + 0.10 * up * q / d + 0.004 * np.sin(q * (9 + k % 5)))) / SR) / (1 + i) for i, k in enumerate((79, 86, 91, 98))); fx.add(x * np.sin(np.pi * np.clip(q / d, 0, 1)) ** 1.2, t, g)
def tick(t, g=0.18, rate=1.5): fx.add(X('paper', rate, dur=0.22, hi=5000), t, g)
def scrib(t, d, g=0.10):  # a pencil
    for i in range(int(d / 0.115)): fx.add(X('scrape2', 2.6 + 0.5 * r.random(), dur=0.09, fade=0.05, lo=1400), t + 0.115 * i, g * (0.7 + 0.5 * r.random()))
def sizz(a, b, g): amb('rain', a, b, g, 0.12, rate=1.25, lo=1800)  # butter in the pan
def creak(t, g=0.3): fx.add(X('plank1', 0.8, dur=0.6, fade=0.2), t, g); fx.add(X('olddoor', 1.5, dur=0.45, fade=0.15), t + 0.03, g * 0.4)
# ---- the lie: a floor pops out (cork + wood + a rising note), the truth: it pops back in (a falling note) ----
def grow(t, i=0, g=1.0): fx.add(X('cork', 1.0 + 0.07 * i, dur=0.4), t, 0.26 * g); fx.add(X('plank1', 1.1 + 0.05 * i, dur=0.35, fade=0.2), t + 0.02, 0.20 * g); fx.add(X('thud', 1.1, dur=0.35), t + 0.05, 0.22 * g); slide(t, 0.24, 330 * 1.09 ** i, 560 * 1.09 ** i, 0.028 * g)
def shrink(t, i=0, g=1.0): fx.add(X('cork', 1.5 - 0.06 * i, dur=0.3), t + 0.04, 0.24 * g); slide(t, 0.24, 760 / 1.08 ** i, 380 / 1.08 ** i, 0.030 * g); fx.add(X('swish', 1.4), t, 0.10 * g)
def thump(t, g=0.4): fx.add(X('thud2', 0.9), t, g); boom(t, g * 0.8, 44, 1.0)
def birds(a, b, g=0.012):
    t = a + 0.1
    while t < b - 0.2:
        for k in range(int(r.integers(2, 4))): q = np.arange(int(0.09 * SR)) / SR; f = 2600 + 700 * r.random(); fx.add(np.sin(2 * np.pi * (f * q + 2500 * q ** 2 * (1 if k % 2 else -1))) * np.sin(np.pi * q / 0.09), t + 0.13 * k, g)
        t += 0.8 + 0.7 * r.random()
S0 = s0
def chase(a, b, u, g, tr=0):
    N_ = [45, 45, 57, 45, 48, 45, 56, 45]; t = a; i = 0
    while t < b: mu.add(pz(hz(N_[i % 8] + tr), 0.25), t, g); (i % 8 == 0 and mu.add(brass(hz(57 + tr), 0.35), t, g * 0.8)); (i % 8 == 4 and mu.add(brass(hz(60 + tr), 0.25), t, g * 0.7)); t += u; i += 1
def dong(t, g=0.3, f=196, d=2.6):  # the tower bell: inharmonic partials and the real strike on top
    q = np.arange(int(d * SR)) / SR; fx.add(sum(a * np.sin(2 * np.pi * f * m * q) * np.exp(-q * k) for m, a, k in ((0.5, .6, 0.9), (1, 1, 1.3), (1.19, .6, 1.7), (1.5, .4, 2.2), (2, .5, 2.6), (2.74, .25, 4), (3.76, .15, 6))) * np.minimum(1, q * 900) / 3, t, g); fx.add(X('bell', 0.75, dur=1.2, fade=0.6), t, g * 0.35)
def blub(t, g=0.1, f=150): q = np.arange(int(0.16 * SR)) / SR; fx.add(np.sin(2 * np.pi * np.cumsum(f * (1 + 2.2 * (q / 0.16) ** 2)) / SR) * np.sin(np.pi * q / 0.16) ** 1.5, t, g)
def lava(a, b, g=1.0):  # low simmer, soft bubbles, a little fire
    amb('fire', a, b, 0.030 * g, 0.12, rate=0.8, hi=2500); amb('rumble', a, b, 0.045 * g, 0.12, hi=220); t = a + 0.05
    while t < b - 0.1: blub(t, (0.03 + 0.03 * r.random()) * g, 90 + 130 * r.random()); t += 0.12 + 0.24 * r.random()
def turn(t, g=1.0): fx.add(X('ignite', 0.9, dur=1.0, fade=0.5), t, 0.24 * g); boom(t + 0.05, 0.35 * g, 44, 1.5)  # the street catches fire
def land(t, g=0.3, m='thud'): fx.add(X(m, 1.1 + 0.15 * r.random(), dur=0.4), t, g)
def tock(t, g=0.16, rate=1.0): fx.add(X('cork', 2.0 * rate, dur=0.12), t, g); fx.add(X('lid', 2.4 * rate, dur=0.12, lo=1500), t, g * 0.35)
def giggle(t, n=6, f=560, g=0.035):  # an old lady's laugh: short falling voiced puffs
    for k in range(n): q = np.arange(int(0.10 * SR)) / SR; p = f * (1.12 - 0.05 * k) * (1.12 - 1.6 * q); x = ((np.cumsum(p) / SR) % 1) * 2 - 1; fx.add(filt(x, 500, 2400) * np.sin(np.pi * q / 0.10) ** 0.8, t + 0.135 * k, g * (1 - 0.06 * k))
def page(t, g=0.3, rate=1.0): fx.add(X('paper', rate, dur=0.5), t, g)
def flock(a, b, g=0.12): amb('sails', a, b, g * 0.5, 0.15, rate=1.6, lo=500); [fx.add(X('paper', 1.2 + 0.7 * r.random(), dur=0.3), a + (b - a) * r.random(), g * (0.5 + 0.5 * r.random())) for _ in range(int((b - a) * 7))]
def water(a, b, g=0.05): amb('flush', a, b, g, 0.15, rate=1.5, lo=900)
def splash(t, g=0.42): fx.add(X('splash2', 1.0), t, g); fx.add(X('splash', 1.2), t + 0.04, g * 0.5); [fx.add(X(f'drip{1 + k % 3}', 1.1, dur=0.3), t + 0.5 + 0.14 * k, 0.05) for k in range(4)]
def motor(a, b, g=0.12): amb('rumble', a, b, g, 0.2, rate=1.5, hi=420); amb('rolling', a, b, g * 0.7, 0.2, rate=0.9)
def coo(t, g=0.02): n = int(0.5 * SR); q = np.arange(n) / SR; f = 430 * (1 + 0.05 * np.sin(2 * np.pi * 16 * q) + 0.08 * np.sin(np.pi * q / 0.5)); fx.add(np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * q / 0.5) ** 2, t, g)
S = S0
# the rule: the page slides away, the window, the whole square
page(0.36, 0.4, 0.8); fx.add(X('swish', 1.0), 0.42, 0.12); flock(S('burst'), s1('rain'), 0.16); fx.add(X('whoosh', 1.0), S('burst') + 0.02, 0.24); mur(S('rain'), s1('rain'), 0.05); [tick(S('rain') + 0.35 + 0.09 * k, 0.16) for k in range(5)]
page(S('potfall') + 0.1, 0.14); feet(S('potfall') + 0.35, S('potfall') + 0.9, 0.22, 0.14); slide(S('potfall') + 0.68, 0.22, 1100, 500, 0.03); fx.add(X('jarbreak', 1.0, dur=0.9, fade=0.4), S('potfall') + 0.94, 0.34); land(S('potfall') + 0.94, 0.4); [fx.add(X('clay2', 1.7, dur=0.15), S('potfall') + 1.15 + 0.1 * k, 0.07) for k in range(4)]; birds(S('potfall') + 1.2, s1('swimpage'), 0.012)
water(S('swimpage'), s1('fallin') + 0.0, 0.035); page(S('swimpage') + 0.02, 0.2); feet(S('wore'), s1('wore'), 0.27, 0.15); fx.add(X('whoosh2', 1.2), S('fallin') + 0.12, 0.2); splash(S('fallin') + 0.52); pop(S('fallin') + 1.05, 0.1, 1.6)
page(S('cowpage') + 0.02, 0.22); fx.add(X('swish', 1.8), S('thebank') + 0.55, 0.05); water(S('noask'), s1('noask'), 0.016); fx.add(X('creaks', 1.1, dur=0.6, fade=0.2), S('noask') + 1.35, 0.07); fx.add(X('moo', 1.5, dur=0.5, fade=0.2, hi=1500), S('noask') + 1.55, 0.05)
slide(S('cowfly') + 0.02, 0.62, 1000, 380, 0.034); fx.add(X('moo', 1.0, dur=0.7, fade=0.2), S('cowfly') + 0.05, 0.22); fx.add(X('mattress', 0.8), S('cowfly') + 0.68, 0.4); boom(S('cowfly') + 0.68, 0.32, 48, 0.9); [fx.add(X('cork', 2.0 + 0.4 * r.random(), dur=0.07, lo=800), S('clap') + 0.02 + 0.055 * k + 0.02 * r.random(), 0.10) for k in range(15)]; mur(S('clap'), s1('clap'), 0.06)
# the bus stop
page(S('dadread') + 0.02, 0.2); birds(S('dadread'), S('day1'), 0.012); feet(S('dadrun') + 0.1, S('dadrun') + 0.7, 0.13, 0.18); fx.add(X('plank2', 1.3, dur=0.3), s1('dadrun') - 0.12, 0.2)
[tock(S(f'day{k}'), 0.17, 1.0 + 0.05 * k) for k in range(1, 10)]; [amb('rain', S(f'day{k}') - 0.02, s1(f'day{k}'), 0.17, 0.05) for k in (2, 4)]; amb('wind', S('day6'), s1('day6'), 0.05, 0.08); amb('crickets', S('day3'), s1('day3'), 0.03, 0.05); [coo(S(f'day{k}') + 0.05) for k in (7, 8, 9)]; coo(S('tenth') + 0.45, 0.028)
motor(S('mommiss') - 0.5, S('mommiss') + 0.95, 0.20); feet(S('mommiss') + 0.55, S('mommiss') + 1.0, 0.09, 0.18); land(S('mommiss') + 1.02, 0.16); shine(S('glance') + 0.25, 0.045); [boom(S('glance') + d, 0.16, 62, 0.4) for d in (0.35, 0.55, 0.95, 1.15)]; birds(S('glance'), s1('glance'), 0.012)
# me, on the front page
amb('wind', S('wall'), s1('fish'), 0.010, 0.2, hi=700); blub(S('fish') + 0.2, 0.11, 240); blub(S('fish') + 0.38, 0.08, 300); fx.add(X('swish', 1.3), S('slap') - 0.05, 0.14); fx.add(X('paper', 0.9, dur=0.4), S('slap') + 0.02, 0.45); land(S('slap') + 0.02, 0.22); page(S('peel') + 0.05, 0.3); page(S('face') + 0.02, 0.2); fx.add(X('gasp', 1.6, dur=0.3), S('face') + 0.95, 0.05)
[fx.add(X('swish', 1.9), S('stares') + d, 0.05) for d in (0.28, 0.36)]; [page(S('stares') + 0.4 + 0.05 * k, 0.09, 1.3) for k in range(4)]; [boom(at('f3') + d, 0.24, 52, 0.7) for d in (0.0, WT['f3'][1][1] - at('f3'), WT['f3'][2][1] - at('f3'))]; [fx.add(X('thump', 1.0, dur=0.4), WT['f3'][k][1], 0.13) for k in range(3)]; page(S('fromwhat') + 0.95, 0.22, 1.2)
# the hero
fx.add(X('flap', 1.3, dur=0.5), S('ready') + 0.15, 0.22); fx.add(X('swish', 1.1), S('pothead') + 0.30, 0.1); fx.add(X('bonk', 1.0, dur=0.5), S('pothead') + 0.55, 0.32); tock(S('pothead') + 0.82, 0.16, 0.8); tock(S('pothead') + 0.98, 0.14, 0.8); birds(S('catsave'), s1('cathome'), 0.012)
fx.add(X('goat1', 2.2, dur=0.3, fade=0.1), S('catsave') + 0.25, 0.05); land(S('catsave') + 0.3, 0.2); fx.add(X('swish', 1.4), S('cathome') + 0.08, 0.1); [fx.add(X('scrape2', 2.0, dur=0.08), S('cathome') + 0.12 + 0.07 * k, 0.1) for k in range(5)]; land(S('cathome') + 0.5, 0.1, 'plank1')
t = S('drown')
while t < s1('drown') - 0.2: fx.add(X('splash', 1.2 + 0.2 * r.random(), dur=0.45), t, 0.17); t += 0.42
[blub(S('drown') + 0.1 + 0.2 * k, 0.07, 170 + 40 * (k % 3)) for k in range(7)]; [fx.add(X('drip1', 1.0, dur=0.4), S('justbath') + d, 0.10) for d in (0.35, 0.95, 1.4)]; pop(S('justbath') + 1.2, 0.06, 2.2)
fx.add(X('lid', 0.8, dur=0.4), S('alarm') + 0.42, 0.34); t = S('alarm') + 0.5; k = 0
while t < S('oops') + 0.3: fx.add(X('bell', 1.9, dur=0.10, fade=0.04, lo=600), t, 0.10 if t < S('oops') else 0.05); t += 0.075
amb('rain', S('flood') - 0.15, s1('oops'), 0.24, 0.15); fx.add(X('splash2', 0.8), S('flood') + 0.02, 0.3); fx.add(X('flush', 1.0, dur=1.6, fade=0.6), S('flood'), 0.15); mur(S('flood'), s1('flood'), 0.08); blub(S('oops') + 0.4, 0.09)
water(S('sunset'), s1('wetpage'), 0.022); amb('crickets', S('sunset') + 0.2, s1('wetpage'), 0.018, 0.4); fx.add(X('lid', 0.9, dur=0.4), S('sunset') + 0.12, 0.06); [fx.add(X('drip2', 1.0, dur=0.3), S('wetpage') + d, 0.07) for d in (0.5, 1.05)]
fx.add(X('zip', 0.8, dur=0.7), S('blind') + 0.62, 0.20); fx.add(X('plank2', 1.0, dur=0.3), S('blind') + 1.32, 0.26)
# nothing on the pages: the town goes silent, only wind
amb('wind', S('morning'), S('runto') + 0.5, 0.032, 0.6, hi=1100); [page(S('morning') + 0.9 + 0.17 * k, 0.10, 1.2) for k in range(3)]; page(S('b1') + 0.02, 0.26); page(S('b2') + 0.02, 0.26, 1.15); page(S('b3') + 0.02, 0.2, 0.9); coo(S('b3') + 1.0, 0.02); land(S('frozen') + 0.55, 0.10); fx.add(X('paper', 0.8, dur=0.7, fade=0.3), S('frozen') + 0.7, 0.05); tock(S('baker') + 0.6, 0.08, 0.7); fx.add(X('creaks', 0.9, dur=0.5, fade=0.2), S('mayor') + 0.25, 0.05); land(S('shoe') + 0.3, 0.12, 'step1'); [land(S('shoe') + 0.62 + 0.14 * k, 0.05, 'step2') for k in range(3)]
# two hundred stairs
feet(S('runto'), s1('runto'), 0.135, 0.17); fx.add(X('doorshut', 1.0, dur=0.7, fade=0.3), s1('runto') - 0.12, 0.12); [fx.add(X(f'stepcave{1 + k % 2}', 1.2, dur=0.4), S('stairs1') + 0.105 * k, 0.24) for k in range(8)]; fx.add(X('moan', 1.9, dur=0.5, fade=0.2), S('stairs2') + 0.05, 0.05); fx.add(X('squelch', 1.8, dur=0.25), S('stairs2') + 0.35, 0.06); [fx.add(X(f'stepcave{1 + k % 2}', 0.9, dur=0.5), S('stairs3') + 0.26 * k, 0.24) for k in range(3)]; fx.add(X('grunt', 1.9, dur=0.3), S('stairs3') + 0.2, 0.05)
fx.add(X('olddoor', 1.0, dur=0.9, fade=0.3), S('door') + 0.25, 0.30); fx.add(X('flap', 0.8, dur=0.6), S('nomachine') + 0.12, 0.24); fx.add(X('fire', 1.0, dur=0.7, fade=0.3, lo=1500), S('nomachine') + 0.5, 0.05); fx.add(X('lid', 1.3, dur=0.3), S('nomachine') + 0.55, 0.09); blub(S('nomagic') + 0.5, 0.10, 260); blub(S('nomagic') + 0.72, 0.08, 320)
scrib(S('oldman') + 0.02, 0.9, 0.11); amb('fire', S('oldman'), s1('longlook'), 0.010, 0.4, hi=1800); fx.add(X('creaks', 1.0, dur=0.5, fade=0.2), S('hands') + 0.3, 0.12); flock(S('makeup') + 0.15, s1('makeup'), 0.10); fx.add(X('swish', 1.2), w('q3', 2), 0.12); mur(S('window'), s1('window'), 0.016)
# he wrote it, we made it true
page(S('p1') + 0.02, 0.05); fx.add(X('whoosh2', 1.2), S('p1') + 0.52, 0.18); splash(S('p1') + 0.80, 0.34); page(S('p2') + 0.2, 0.12); fx.add(X('swish', 1.8), S('p2') + 0.4, 0.05); motor(S('p3') - 0.2, S('p3') + 0.75, 0.20); fx.add(X('swish', 1.6), S('p3') + 0.8, 0.07); giggle(S('p3') + 0.95, 3, 760, 0.018)
[fx.add(X('strain', 1.0, dur=0.5, fade=0.2), S('p4a') + d, 0.10) for d in (0.0, 0.7, 1.3)]; [fx.add(X('creaks', 0.9, dur=0.5, fade=0.2), S('p4a') + d, 0.16) for d in (0.15, 0.85, 1.6)]; mur(S('p4b'), s1('p4b'), 0.05); fx.add(X('moo', 1.05, dur=0.8, fade=0.2), S('p4c') + 0.1, 0.20); fx.add(X('mattress', 1.0), S('p4c') + 0.72, 0.28)
page(S('holdup') + 0.45, 0.26); creak(S('looks') + 0.35, 0.10); [boom(S('longlook') + d, 0.10, 54, 0.6) for d in (0.4, 1.25)]; feet(S('towers') + 0.1, s1('towers') - 0.1, 0.24, 0.12); creak(S('sitdown') + 0.35, 0.22); fx.add(X('plank2', 1.1, dur=0.3), S('sitdown') + 0.4, 0.16); shine(S('givepen') + 0.25, 0.040, (76, 79, 84, 88))
# the baker will dance
scrib(S('iwrote') + 0.15, 0.55, 0.13); scrib(S('sentence') + 0.03, 1.25, 0.17); fx.add(X('cork', 2.2, dur=0.08), s1('sentence') - 0.28, 0.16); page(S('bakerread') + 0.02, 0.2); fx.add(X('gasp', 1.0, dur=0.3), S('bakerread') + 0.3, 0.05); [land(S('dance1') + 0.02 + 0.27 * k, 0.24, 'plank1' if k % 2 else 'thud') for k in range(11)]; [fx.add(X('cork', 2.0, dur=0.07, lo=800), S('dance1') + 0.155 + 0.27 * k + 0.012 * j, 0.10) for k in range(11) for j in range(3 if k > 3 else 1)]; mur(S('dance2'), s1('dance2'), 0.16); flock(S('dance2'), s1('dance2'), 0.08); fx.add(X('whoosh', 1.2), S('dance2') - 0.02, 0.12)
# every night
amb('crickets', S('thirty') - 0.1, D - 0.1, 0.030, 0.3); amb('fire', S('thirty'), D - 0.1, 0.012, 0.3, hi=1800); fx.add(X('snort2', 0.8, dur=0.7, fade=0.3), S('thirty') + 0.1, 0.05); scrib(S('still') + 0.1, 0.6, 0.07); scrib(S('lastpage') + 0.4, 2.3, 0.15); tock(w('z2', 7) + 0.35, 0.10, 1.2)
# ---- music: a busy little newsroom tune, a waltz for the bus stop, nothing at all for the empty pages, one slow music box for the old man, and the dance at the end ----
def waltz(a, b, u, g, tr=0):
    t = a; i = 0; M = [76, 0, 79, 84, 0, 83, 81, 0, 79, 77, 0, 74]; R_ = [48, 45, 41, 43]
    while t < b - 0.05:
        n = M[i % 12]; n and mu.add(box(hz(n + tr)), t, g); mu.add(pz(hz(R_[(i // 3) % 4] + (0 if i % 3 == 0 else 12 + (4 if i % 3 == 1 else 7)) + tr), 0.3), t, g * (1.0 if i % 3 == 0 else 0.6)); t += u; i += 1
theme(S('burst') - 0.05, S('potfall') - 0.03, 0.17, 0.050); sneak(S('potfall'), S('potfall') + 0.9, 0.16, 0.055); theme(S('swimpage') - 0.05, S('cowpage') - 0.03, 0.18, 0.048, tr=2); sneak(S('cowpage'), S('cowfly') - 0.05, 0.19, 0.055, 2); pad(S('clap'), S('dadread') + 0.1, (48, 55, 60, 64, 67), 0.030, att=0.05); theme(S('clap'), S('dadread') - 0.05, 0.15, 0.045, tr=5, low=False)
waltz(S('dadread'), S('mommiss') - 0.05, 0.2, 0.046); chase(S('mommiss'), S('glance') - 0.05, 0.12, 0.05, 3); pad(S('glance'), S('wall') + 0.2, (41, 53, 57, 60, 64), 0.030, att=0.2); waltz(S('glance') + 0.3, S('wall') - 0.05, 0.24, 0.034, 5)
[mu.add(box(hz(n), 1.8), S('wall') + 0.2 + 0.42 * k, 0.036) for k, n in enumerate((76, 72, 74, 67, 69, 64))]; pad(S('wall'), S('slap') + 0.05, (45, 52, 57, 60), 0.020, att=0.4); sneak(S('peel'), S('face') - 0.05, 0.2, 0.05); pad(S('face'), at('f3') + 0.05, (43, 50, 55, 59, 65), 0.030, att=0.4); [mu.add(brass(hz(n), 0.5), WT['f3'][k][1], 0.050) for k in range(3) for n in ((48, 55, 60), (50, 57, 62), (52, 59, 64, 67))[k]]; sneak(S('fromwhat') + 0.2, S('ready') - 0.05, 0.21, 0.052)
[mu.add(brass(hz(n), 0.22), S('ready') + 0.2 * k, 0.07) for k, n in enumerate((60, 64, 67, 72))]; theme(S('pothead'), S('catsave') - 0.05, 0.17, 0.05); chase(S('catsave'), S('cathome') - 0.02, 0.13, 0.058); [mu.add(pz(hz(n), 0.4), S('cathome') + 0.75 + 0.2 * k, 0.065) for k, n in enumerate((60, 57, 53))]; chase(S('drown'), S('justbath') - 0.02, 0.13, 0.060, 2); [mu.add(pz(hz(n), 0.4), S('justbath') + 0.75 + 0.2 * k, 0.065) for k, n in enumerate((62, 59, 55))]; chase(S('alarm'), S('oops') - 0.02, 0.125, 0.062, 4); [mu.add(pz(hz(n), 0.45), S('oops') + 0.4 + 0.22 * k, 0.06) for k, n in enumerate((64, 61, 57, 52))]
pad(S('sunset'), S('morning') + 0.3, (45, 52, 57, 60, 64), 0.022, att=0.6); [mu.add(box(hz(n), 2.4), S('sunset') + 0.3 + 0.55 * k, 0.034) for k, n in enumerate((76, 74, 72, 69, 71, 67, 64, 62))]; boom(S('blind') + 1.35, 0.3, 42, 1.6); pad(S('shoe') + 0.6, S('runto') + 0.05, (38, 45, 50), 0.016, att=1.0)
chase(S('runto'), S('stairs0'), 0.12, 0.058, -2); chase(S('stairs1'), S('stairs2') - 0.02, 0.10, 0.060); [mu.add(pz(hz(45), 0.4), S('stairs3') + 0.26 * k, 0.05) for k in range(3)]; pad(S('door') + 0.3, S('nomachine') + 0.1, (43, 55, 60, 64, 67), 0.026, att=0.4); sneak(S('nomachine'), S('oldman') - 0.05, 0.26, 0.045, -2)
pad(S('oldman'), S('ask'), (41, 53, 57, 60, 64), 0.018, att=0.6); [mu.add(box(hz(n), 2.4), S('oldman') + 0.2 + 0.6 * k, 0.030) for k, n in enumerate((72, 76, 74, 69, 72))]; sneak(S('ask'), S('idont') - 0.1, 0.25, 0.034); [mu.add(box(hz(n), 1.8), w('q2', 2) + 0.5 + 0.2 * k, 0.034) for k, n in enumerate((67, 72))]; pad(S('makeup') + 0.2, S('p1') + 0.1, (41, 53, 57, 60, 65), 0.024, att=0.8, rel=0.2); theme(S('p1'), S('p4a') - 0.05, 0.15, 0.054, tr=5); pad(S('p4a'), S('holdup') + 0.2, (41, 53, 60, 65, 69, 72), 0.040, att=0.1); theme(S('p4a'), S('holdup') - 0.05, 0.15, 0.048, tr=5, start=8)
pad(S('holdup') + 0.2, S('askhelp') + 0.2, (45, 52, 57, 60), 0.013, att=1.0); [mu.add(box(hz(n), 2.8), S('looks') + 0.1 + 0.65 * k, 0.030) for k, n in enumerate((69, 72, 71, 67))]; pad(w('w4', 6) - 0.05, S('iwrote') + 0.2, (41, 48, 57, 60, 64, 67), 0.030, att=0.5); [mu.add(box(hz(n), 2.6), w('w4', 6) + 0.1 + 0.42 * k, 0.038) for k, n in enumerate((76, 79, 84, 83, 79, 76, 81))]
sneak(S('iwrote') + 0.2, S('bakerread') + 0.7, 0.22, 0.040, 5); theme(S('dance1'), S('thirty') - 0.05, 0.135, 0.062, tr=5); chase(S('dance1'), S('thirty') - 0.05, 0.135, 0.040, 8); pad(S('dance1'), S('thirty') + 0.2, (41, 53, 57, 60, 65, 69), 0.030, att=0.05); pad(S('thirty'), D - 0.3, (36, 48, 55, 60, 64), 0.022, att=0.5, rel=0.5); [mu.add(box(hz(n), 2.6), S('thirty') + 0.15 + 0.5 * k, 0.036) for k, n in enumerate((76, 79, 84, 83, 79, 76, 74, 76, 72, 0, 67))if n]
hush = np.interp(np.arange(N) / SR, [S('longlook'), S('longlook') + 0.3, S('askhelp') - 0.1, S('askhelp')], [1, 0.5, 0.5, 1]); bedb.x *= hush
ir = r.normal(size=int(1.6 * SR)) * np.exp(-np.arange(int(1.6 * SR)) / SR * 4.2); ir /= np.sqrt((ir ** 2).sum()); mu.x = mu.x + 0.28 * fftconvolve(filt(mu.x, 200, 5000), ir)[:N]
# ---- mix: the voice leads, everything else steps back a little under it ----
v, _ = sf.read(B + 'voice.wav'); v = np.pad(v, (0, max(0, N - len(v))))[:N]; v = filt(v, 70); sf.write(B + 'v.wav', v, SR)
def lufs(x):
    sf.write(B + 'tmp.wav', x, SR); o = subprocess.run(['ffmpeg', '-i', B + 'tmp.wav', '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True).stderr; q = o[o.rindex('Summary'):]; return float(q.split('I:')[1].split()[0]), float(q.split('Peak:')[1].split()[0])
v *= db(-17 - lufs(v)[0]); e = np.sqrt(np.convolve(v ** 2, np.ones(4800) / 4800, 'same')); duck = 1 - 0.42 * np.clip(e / 0.05, 0, 1); k = 7200; duck = np.convolve(duck, np.ones(k) / k, 'same')
out = v + 0.8 * fx.x * (0.35 + 0.65 * duck) + 1.15 * bedb.x * duck + 0.85 * mu.x * duck
for n, q in (('voice', v), ('effects', fx.x), ('air', bedb.x * .75), ('music', mu.x * .85)): print(n, lufs(q))
f = int(0.3 * SR); out[-f:] *= np.linspace(1, 0, f); out *= db(-16 - lufs(out)[0]); pk = 0.84; h = np.abs(out) > 0.6; out[h] = np.sign(out[h]) * (0.6 + (pk - 0.6) * np.tanh((np.abs(out[h]) - 0.6) / (pk - 0.6))); print('mix', lufs(out), 'limited', h.mean()); sf.write(B + 'mix.wav', out, SR, subtype='PCM_24')
