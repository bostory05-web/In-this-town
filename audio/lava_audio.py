#!/usr/bin/env python3
"""The Floor Is Lava: Adam up front, real CC0 sounds on every throw, step and landing, a big bell, lava that bubbles low, and silence when his feet turn out to be cold. Writes build/eplava/aud/mix.wav."""
import json, subprocess, numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt, fftconvolve
SR = 48000; B = 'build/eplava/aud/'; J = json.load(open(B + 'timing.json')); T = J['T']; WT = J['WT']; D = J['D']; N = int(D * SR) + 1; r = np.random.default_rng(3)
at = lambda i: T[i][0]; end = lambda i: T[i][0] + T[i][1]; w = lambda i, n: WT[i][n][1]; hz = lambda n: 440 * 2 ** ((n - 69) / 12); db = lambda x: 10 ** (x / 20)
SH = {l.split('\t')[3].strip(): (float(l.split('\t')[0]), float(l.split('\t')[1])) for l in open('build/eplava/shots.txt') if l[:1].isdigit()}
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
# the rule
dong(0.0, 0.16); turn(0.2, 0.9); [land(0.36 + 0.03 * k, 0.12, m) for k, m in enumerate(('thud', 'plank1', 'mattress', 'plank2'))]; lava(0.25, s1('day3')); dong(S0('noon') + 0.12, 0.26); land(S0('low') + 0.24, 0.3, 'plank1'); creak(S0('low') + 0.3, 0.12); fx.add(X('gasp', 1.5, dur=0.25), S0('low') + 0.26, 0.03)
tock(S0('minute') + 0.72, 0.10); amb('rain', S0('day2') - 0.02, s1('day2'), 0.20, 0.05); fx.add(X('swish', 1.8), S0('day1'), 0.05); fx.add(X('swish', 1.8), S0('day2'), 0.05); fx.add(X('swish', 1.8), S0('day3'), 0.05); birds(S0('day3'), s1('day3') + 0.1, 0.02); slide(S0('day3') + 0.48, 0.2, 700, 420, 0.03)
# life on the furniture
lava(S0('home1'), s1('dogs2'), 0.9); fx.add(X('creaks', 1.2, dur=0.6, fade=0.2), S0('home1') + 0.05, 0.12); land(S0('home1') + 0.52, 0.22, 'plank2'); [fx.add(X(f'drip{1 + k % 3}', 1.3, dur=0.2), S0('home2') + 0.08 * k, 0.05) for k in range(8)]
[fx.add(X('plank1', 1.5, dur=0.2), S0('stilt1') + 0.05 + 0.27 * k, 0.16) for k in range(3)]; tick(S0('stilt2') + 0.3, 0.16, 1.3); fx.add(X('grunt', 1.8, dur=0.3), S0('dogs1') + 0.25, 0.05); fx.add(X('moan', 2.2, dur=0.5, fade=0.2), S0('dogs2') + 0.2, 0.05); blub(S0('dogs2') + 0.35, 0.1)
birds(S0('wed1'), s1('wed2'), 0.014); pop(S0('wed2') + 0.05, 0.2); t = S0('wed3'); amb('rolling', t, s1('wed3'), 0.12, 0.1, rate=1.2); amb('gale', t, s1('wed3'), 0.05, 0.1); [fx.add(X('clash5', 1.6 + 0.3 * (k % 3), dur=0.12, lo=1500), t + 0.13 * k, 0.035) for k in range(12)]; fx.add(X('whoosh2', 1.2), t + 0.86, 0.24); [mu.add(brass(hz(n), 0.35), t + 0.02, 0.05) for n in (64, 68)]
# me
birds(S0('nine'), s1('nine'), 0.014); lava(S0('hop'), s1('nobody'), 0.8); [(land(S0('hop') + d, 0.24, 'plank1'), pop(S0('hop') + d - 0.3, 0.07, 1.6)) for d in (0.36, 0.76)]; [blub(S0('toe') + d, 0.12, 120) for d in (0.2, 0.5)]; fx.add(X('swish', 1.6), S0('toe') + 0.62, 0.10); fx.add(X('swish', 1.9), S0('nobody') + 0.14, 0.05); fx.add(X('swish', 1.9), S0('nobody') + 0.36, 0.05)
amb('wind', S0('sepia'), s1('sepia'), 0.05, 0.2, hi=1200); giggle(S0('sepia') + 0.55, 4, 820, 0.012)
# the new girl
birds(S0('van1'), s1('told'), 0.014); fx.add(X('doorclose', 1.2, dur=0.4), S0('van1') + 0.02, 0.12); land(S0('van1') + 0.48, 0.24); [fx.add(X('swish', 2.0), S0('told') + d, 0.04) for d in (0.24, 0.64)]; [mu.add(pz(hz(n), 0.35), S0('told') + 0.9 + 0.17 * k, 0.06) for k, n in enumerate((60, 57, 54))]
# one minute to twelve
[tock(S0('clock1') + d, 0.26 if d == 0.36 else 0.14) for d in (0.0, 0.36, 0.72)]; land(S0('clock1') + 0.36, 0.14, 'plank2'); [land(S0('climb1') + d, 0.16, m) for d, m in ((0.5, 'plank1'), (0.65, 'mattress'), (0.77, 'mattress'))]; feet(S0('climb1'), s1('climb1'), 0.09, 0.10); [fx.add(X('plank1', 1.7 + 0.1 * k, dur=0.15), S0('climb2') + 0.11 * k, 0.16) for k in range(6)]; mur(S0('climb1'), s1('climb2'), 0.05)
amb('wind', S0('road1'), s1('road1'), 0.025, 0.15, hi=1500); fx.add(X('chew2', 1.2, dur=0.4), S0('bite') + 0.40, 0.22); fx.add(X('chew', 1.2, dur=0.5), S0('bite') + 0.8, 0.10)
mur(S0('yell1') + 0.2, s1('yell3'), 0.10); fx.add(X('whoosh', 1.4), S0('yell3') - 0.03, 0.08); [fx.add(X('swish', 1.9), S0('wave') + d, 0.05) for d in (0.15, 0.5, 0.85)]
# they throw things
t = w('t1', 2) + 0.02; fx.add(X('grunt', 1.2, dur=0.35), t - 0.15, 0.07); fx.add(X('whoosh2', 1.0), t, 0.24); t = at('t2') - 0.12; slide(t - 0.55, 0.5, 900, 380, 0.028); land(t, 0.4, 'plank2'); fx.add(X('clash4', 1.5, dur=0.4, fade=0.2, hi=5000), t, 0.07); [land(t + d, 0.16, 'plank1') for d in (0.22, 0.40)]
t = w('t3', 2) + 0.1; fx.add(X('grunt', 0.9, dur=0.4), t - 0.15, 0.08); fx.add(X('whoosh', 1.0), t, 0.24); t = S0('lad2') + 0.3; fx.add(X('crash', 1.1, dur=1.0, fade=0.5), t, 0.30); land(t, 0.5, 'slam'); fx.add(X('jarbreak', 1.1, dur=0.7, fade=0.3), t + 0.04, 0.12); [fx.add(X('clay2', 1.6, dur=0.15), t + 0.25 + 0.09 * k, 0.09) for k in range(5)]; land(t + 0.98, 0.26, 'plank1'); land(t + 1.06, 0.16, 'plank2')
fx.add(X('cork2', 0.9, dur=0.3), S0('tee1') + 0.2, 0.3); t = w('t5', 2) + 0.12; fx.add(X('swish', 0.9), t, 0.18); [fx.add(X('cork', 2.3, dur=0.07), S0('tee2') + 0.13 * k, 0.16) for k in range(7)]; amb('gale', S0('tee2'), s1('tee2'), 0.03, 0.1); [land(S0('why1') + d, g, 'clay2') for d, g in ((0.02, 0.25), (0.28, 0.12))]; [fx.add(X('cork', 2.4, dur=0.06), S0('why1') + 0.06 * k, 0.09) for k in range(6)]; [mu.add(pz(hz(n), 0.4), S0('why2') + 0.55 + 0.2 * k, 0.06) for k, n in enumerate((55, 54, 53))]
# the bell
fx.add(X('creaks', 0.8, dur=0.5, fade=0.2), S0('bell1') + 0.05, 0.12); dong(S0('bell1') + 0.5, 0.42); fx.add(X('flap', 1.4, dur=0.7, fade=0.4), S0('bell1') + 0.5, 0.14); [dong(at(k), 0.34) for k in ('b2', 'b3', 'b4')]; [boom(at(k), 0.22, 50, 0.9) for k in ('b2', 'b3', 'b4')]
turn(S0('red1') + 0.05, 1.3); lava(S0('red1'), S0('quiet1'), 1.3); amb('rumble', S0('three') + 0.2, s1('red2'), 0.14, 0.3); fx.add(X('whoosh', 0.8), S0('red2') + 0.05, 0.2); boom(S0('decide') + 0.42, 0.22, 60, 0.6); boom(S0('decide') + 0.72, 0.22, 60, 0.6)
# the jump
feet(S0('leap'), S0('leap') + 0.4, 0.1, 0.18); fx.add(X('whoosh', 0.9), S0('leap') + 0.40, 0.30); amb('gale', S0('slowmo'), s1('slowmo'), 0.12, 0.15, rate=0.7); boom(S0('slowmo') + 0.05, 0.3, 40, 1.4); fx.add(X('flap', 0.6, dur=0.9, fade=0.3), S0('slowmo') + 0.1, 0.10)
land(S0('run1') + 0.12, 0.45, 'thud2'); fx.add(X('splat2', 0.9, dur=0.4), S0('run1') + 0.12, 0.18); t = S0('run1') + 0.2; k = 0
while t < S0('grab') + 0.15: fx.add(X('splat' if k % 2 else 'squelch', 1.3 + 0.2 * r.random(), dur=0.2), t, 0.13); fx.add(X(f'step{1 + k % 4}', 1.1, dur=0.2), t, 0.16); t += 0.15; k += 1
fx.add(X('clay2', 1.3, dur=0.25), S0('grab') + 0.22, 0.2); [boom(S0('eyes') + d, 0.26, 62, 0.5) for d in (0.1, 0.32, 0.85, 1.07)]; fx.add(X('gasp', 1.4, dur=0.4), S0('eyes') + 0.5, 0.05)
# quiet
amb('wind', S0('quiet1'), S0('gone'), 0.018, 0.4, hi=900); [fx.add(X('drip1', 0.9, dur=0.4), S0('quiet2') + d, 0.05) for d in (0.6,)]; [land(S0('cold') + d, 0.10, 'step1') for d in (0.5, 0.95)]
t = S0('gone'); fx.add(X('poof', 0.8), t + 0.02, 0.24); fx.add(X('flush', 1.4, dur=0.9, fade=0.4, lo=300), t + 0.05, 0.07); shine(t + 0.15, 0.040); birds(t + 0.9, S0('vault1') - 0.2, 0.012)
# my shoes, one toe
fx.add(X('swish', 1.4), S0('shoes') + 0.02, 0.06); mur(S0('stare') + 0.05, s1('stare'), 0.04); slide(S0('toe1'), 0.5, 900, 420, 0.022); fx.add(X('cork', 1.3, dur=0.2), S0('toe1') + 0.52, 0.22); fx.add(X('clay2', 1.4, dur=0.2), S0('toe2') + 0.38, 0.26); mur(S0('mjoy'), s1('mjoy'), 0.12); [land(S0('mjoy') + 0.35 * k, 0.12) for k in range(1, 4)]; pop(S0('mjoy') + 0.03, 0.25, 1.0)
# the rule book
fx.add(X('bigdoor', 1.1, dur=1.0, fade=0.4), S0('vault1') - 0.05, 0.16); [fx.add(X(f'stepcave{1 + k % 2}', 1.0, dur=0.5), S0('vault1') + 0.25 + 0.3 * k, 0.16) for k in range(4)]; fx.add(X('swish', 0.7), S0('dust') + 0.3, 0.2); fx.add(X('snort1', 1.5, dur=0.3), S0('dust') + 0.75, 0.06); fx.add(X('lid', 1.0, dur=0.3), S0('gold') + 0.4, 0.2); fx.add(X('olddoor', 1.4, dur=0.6, fade=0.2), S0('gold') + 0.72, 0.14); shine(S0('gold') + 0.85, 0.040, (67, 72, 76, 79, 84, 88))
[tick(S0('crayon') + d, 0.18) for d in (0.05,)]; scrib(S0('rule1') + 0.05, 0.6, 0.08); scrib(S0('rule1b') + 0.1, 0.5, 0.08); fx.add(X('paper', 0.8, dur=0.5), S0('turn') + 0.05, 0.36); scrib(S0('nosis') + 0.02, 0.4, 0.16); [mu.add(pz(hz(n), 0.4), S0('huh') + 0.05 + 0.18 * k, 0.07) for k, n in enumerate((57, 56, 55))]
# Miss Penny
mur(S0('crowd'), S0('crowd') + 0.8, 0.05); giggle(S0('part') - 0.15, 5); giggle(S0('part') + 0.75, 5, 600); giggle(S0('penny1') + 0.02, 3, 580, 0.028); feet(S0('part') + 0.05, S0('part') + 0.6, 0.12, 0.12); [land(S0('old') + d, 0.16) for d in (0.54, 1.0)]; pop(w('p4', 4) + 0.35, 0.10, 1.8); scrib(S0('kids') + 0.05, 0.55, 0.12); creak(S0('kids') + 0.3, 0.12); giggle(S0('kids') + 0.68, 3, 900, 0.022)
# the next day
birds(S0('next1'), s1('stand2'), 0.013); feet(S0('next1') + 0.1, s1('next1'), 0.30, 0.10); feet(S0('next2'), s1('next2'), 0.075, 0.07); fx.add(X('grunt', 2.0, dur=0.2), S0('next2') + 0.5, 0.05); amb('wind', S0('stand1'), s1('clock2'), 0.02, 0.2, hi=1000); [tock(S0('stand2') + 0.36 * k, 0.12) for k in range(3)]; tock(S0('clock2') + 0.5, 0.3); land(S0('clock2') + 0.5, 0.16, 'plank2')
dong(w('e4', 2), 0.42); t = w('e5', 2) - 0.1; fx.add(X('whoosh', 1.0), t, 0.2); mur(t, D - 0.15, 0.14); feet(S0('jumpall') + 0.1, S0('jumpall') + 0.4, 0.08, 0.10)
# ---- music: a heroic little tune, sneaking for the minute before noon, a chase for the jump, nothing at all for the quiet, the tune in full when the lava goes ----
theme(0.0, S0('minute') - 0.05, 0.19, 0.050); chase(S0('minute'), S0('home1') - 0.05, 0.15, 0.045); theme(S0('home1'), S0('wed1') - 0.05, 0.18, 0.050, tr=2); pad(S0('wed1'), S0('wed3'), (48, 55, 60, 64, 67), 0.024, att=0.2); [mu.add(box(hz(n), 1.6), S0('wed1') + d, 0.045) for n, d in ((67, 0.1), (72, 0.4), (72, 0.85), (72, 1.0))]; chase(S0('wed3'), S0('nine') - 0.05, 0.13, 0.06, 3)
theme(S0('nine'), S0('hop') - 0.05, 0.24, 0.046); sneak(S0('hop'), S0('sepia') - 0.05, 0.19, 0.060); pad(S0('sepia'), S0('van1') + 0.1, (45, 52, 57, 60), 0.024, att=0.2); [mu.add(box(hz(n), 2.0), S0('sepia') + 0.3 + 0.4 * k, 0.034) for k, n in enumerate((76, 72, 69))]; theme(S0('van1'), S0('told') - 0.05, 0.2, 0.048); sneak(S0('told'), S0('told') + 0.9, 0.22, 0.05)
sneak(S0('clock1'), S0('climb1'), 0.17, 0.060, -2); chase(S0('climb1'), S0('road1') - 0.05, 0.13, 0.065); pad(S0('road1'), S0('bite') + 0.4, (45, 51, 57), 0.022, att=0.2); theme(S0('bite') + 0.4, S0('yell1') - 0.05, 0.2, 0.034, low=False); chase(S0('yell1'), S0('wave') - 0.05, 0.12, 0.070, 1); theme(S0('wave'), S0('thr1') - 0.05, 0.21, 0.040)
chase(S0('thr1'), S0('why1'), 0.125, 0.066); chase(S0('bell1') + 0.6, S0('red1'), 0.25, 0.05, -5); pad(S0('one'), S0('red1') + 0.2, (45, 51, 57), 0.022, att=1.0); chase(S0('red1'), S0('frozen'), 0.14, 0.065, -2); pad(S0('red1'), S0('leap'), (38, 45, 50, 53), 0.030, att=0.2); pad(S0('decide'), S0('leap') + 0.1, (57, 60, 64), 0.018, att=0.8, rel=0.1)
chase(S0('leap'), S0('slowmo') - 0.02, 0.10, 0.075); pad(S0('slowmo'), S0('run1') + 0.05, (41, 53, 57, 60, 65, 69), 0.034, att=0.1, rel=0.15); chase(S0('run1') + 0.1, S0('grab') + 0.1, 0.095, 0.080, 2); pad(S0('grab'), S0('quiet1') + 0.1, (45, 57, 60), 0.022, att=0.1, rel=0.4)
[mu.add(box(hz(n), 2.6), S0('quiet2') + 0.5 + 0.75 * k, 0.026) for k, n in enumerate((76, 72, 74))]; pad(S0('looks'), S0('just') + 0.3, (45, 57, 60, 64), 0.014, att=0.6); pad(S0('gone') + 0.05, S0('shoes') + 0.3, (36, 48, 55, 60, 64, 67, 72), 0.038, att=0.2); theme(S0('shoes'), S0('toe0') - 0.05, 0.24, 0.040); sneak(S0('toe0'), S0('toe2'), 0.2, 0.055); theme(S0('mjoy') - 0.1, S0('vault1') - 0.05, 0.17, 0.052)
sneak(S0('vault1'), S0('gold') + 0.6, 0.23, 0.050, -3); pad(S0('gold') + 0.75, S0('crayon') + 0.2, (43, 55, 60, 64, 67), 0.030, att=0.15); sneak(S0('crayon'), S0('rule1'), 0.21, 0.044); [mu.add(box(hz(n), 1.6), a, 0.040) for n, a in ((72, S0('rule1')), (76, S0('rule1b')), (74, S0('turn') + 0.4), (67, S0('nosis')))]
sneak(S0('crowd'), S0('part'), 0.23, 0.044); theme(S0('part') + 0.1, S0('bored') - 0.05, 0.2, 0.046); [mu.add(box(hz(n), 2.2), w('p4', 4) + 0.25 * k + 0.1, 0.036) for k, n in enumerate((72, 76, 79))]; theme(S0('kids') + 0.1, S0('next1') - 0.1, 0.26, 0.026, low=False)
theme(S0('next1'), S0('stand1') - 0.05, 0.24, 0.044); sneak(S0('stand1'), S0('clock2') + 0.4, 0.18, 0.050); pad(S0('stand2'), S0('bell2') + 0.2, (45, 51, 57, 60), 0.020, att=1.4); t = w('e5', 2) - 0.1; sneak(S0('glance'), t - 0.1, 0.16, 0.045, 5); pad(t, D, (36, 48, 55, 60, 64, 67, 72), 0.040, att=0.06, rel=0.3); [mu.add(box(hz(n), 1.6), t + 0.09 * k, 0.050) for k, n in enumerate((72, 76, 79, 84, 88))]
hush = np.interp(np.arange(N) / SR, [S0('quiet1') - 0.02, S0('quiet1') + 0.12, S0('gone') - 0.1, S0('gone')], [1, 0.25, 0.25, 1]); bedb.x *= hush
ir = r.normal(size=int(1.6 * SR)) * np.exp(-np.arange(int(1.6 * SR)) / SR * 4.2); ir /= np.sqrt((ir ** 2).sum()); mu.x = mu.x + 0.28 * fftconvolve(filt(mu.x, 200, 5000), ir)[:N]
# ---- mix: the voice leads, everything else steps back a little under it ----
v, _ = sf.read(B + 'voice.wav'); v = np.pad(v, (0, max(0, N - len(v))))[:N]; v = filt(v, 70); sf.write(B + 'v.wav', v, SR)
def lufs(x):
    sf.write(B + 'tmp.wav', x, SR); o = subprocess.run(['ffmpeg', '-i', B + 'tmp.wav', '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True).stderr; q = o[o.rindex('Summary'):]; return float(q.split('I:')[1].split()[0]), float(q.split('Peak:')[1].split()[0])
v *= db(-17 - lufs(v)[0]); e = np.sqrt(np.convolve(v ** 2, np.ones(4800) / 4800, 'same')); duck = 1 - 0.42 * np.clip(e / 0.05, 0, 1); k = 7200; duck = np.convolve(duck, np.ones(k) / k, 'same')
out = v + 0.8 * fx.x * (0.35 + 0.65 * duck) + 1.15 * bedb.x * duck + 0.85 * mu.x * duck
for n, q in (('voice', v), ('effects', fx.x), ('air', bedb.x * .75), ('music', mu.x * .85)): print(n, lufs(q))
f = int(0.3 * SR); out[-f:] *= np.linspace(1, 0, f); out *= db(-16 - lufs(out)[0]); pk = 0.84; h = np.abs(out) > 0.6; out[h] = np.sign(out[h]) * (0.6 + (pk - 0.6) * np.tanh((np.abs(out[h]) - 0.6) / (pk - 0.6))); print('mix', lufs(out), 'limited', h.mean()); sf.write(B + 'mix.wav', out, SR, subtype='PCM_24')
