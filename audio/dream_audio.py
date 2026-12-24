#!/usr/bin/env python3
"""The Shared Dream: Adam up front, a slow music box that belongs to the dream, small real sounds for the real town, a hush for the hospital, and the same tune under the last and the first line, so the Short loops. Writes build/epdream/aud/mix.wav."""
import json, subprocess, numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt, fftconvolve
SR = 48000; B = 'build/epdream/aud/'; J = json.load(open(B + 'timing.json')); T = J['T']; WT = J['WT']; D = J['D']; N = int(D * SR) + 1; r = np.random.default_rng(3)
at = lambda i: T[i][0]; end = lambda i: T[i][0] + T[i][1]; w = lambda i, n: WT[i][n][1]; hz = lambda n: 440 * 2 ** ((n - 69) / 12); db = lambda x: 10 ** (x / 20)
SH = {l.split('\t')[3].strip(): (float(l.split('\t')[0]), float(l.split('\t')[1])) for l in open('build/epdream/shots.txt') if l[:1].isdigit()}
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
def cluck(t, g=0.10, f=520, n=1, last=True):  # a hen: short voiced puffs, the last one jumps up ("buk buk ba-GAWK")
    for k in range(n + (1 if last else 0)):
        big = last and k == n; d = 0.26 if big else 0.075; q = np.arange(int(d * SR)) / SR; u = q / d; p = f * ((1.0 + 0.75 * np.sin(np.pi * u ** 0.6)) if big else (1.15 - 0.35 * u)) * (1 + 0.03 * np.sin(2 * np.pi * 45 * q)); x = ((np.cumsum(p) / SR) % 1) * 2 - 1
        x = filt(x, 600, 3200) + 0.25 * filt(r.normal(size=len(q)), 1500, 4500) * 0.3; fx.add(x * np.sin(np.pi * u ** 0.7) ** 0.8, t + 0.16 * k, g * (1.25 if big else 0.8))
def knock(t, n=3, g=0.4, dt=0.2, rate=1.0): [fx.add(X('thump', 1.5 * rate, dur=0.18, fade=0.1), t + dt * k, g) for k in range(n)]; [fx.add(X('cork', 0.7 * rate, dur=0.12), t + dt * k, g * 0.5) for k in range(n)]
def boing(t, g=0.05, f=170, d=0.45): q = np.arange(int(d * SR)) / SR; fx.add(np.sin(2 * np.pi * np.cumsum(f * (1 + 0.9 * q / d + 0.25 * np.sin(2 * np.pi * 13 * q))) / SR) * np.exp(-q * 6) * np.minimum(1, q * 300), t, g)
def air(a, b, g=0.008):  # the air of the dream: a high soft chord that hardly moves
    pad(a, b, (72, 79, 84), g, att=0.25, rel=0.25); amb('wind', a, b, 0.010, 0.2, hi=900)
def hosp(a, b, g=0.012):  # the ward at night: one soft beep a second and a half, far away
    amb('wind', a, b, 0.007, 0.3, hi=500); t = a + 0.3
    while t < b - 0.2: q = np.arange(int(0.12 * SR)) / SR; fx.add(np.sin(2 * np.pi * 880 * q) * np.sin(np.pi * q / 0.12), t, g); t += 1.5
def ball(t, n=4, g=0.16, dt=0.34): [fx.add(X('thud', 1.7, dur=0.2), t + dt * sum(0.78 ** j for j in range(k)), g * 0.72 ** k) for k in range(n)]
LUL = [76, 79, 84, 83, 79, 76, 74, 79, 0, 72, 76, 81, 79, 76, 74, 72, 0, 0]; LC = [(48, 55, 64, 67), (45, 52, 60, 64), (43, 50, 59, 62), (41, 48, 57, 60), (43, 50, 59, 65), (48, 55, 64, 67)]
def lull(a, b, u, g, gp=0.014, tr=0, start=0):  # the tune of the dream: a slow three-four music box
    t = a; i = start
    while t < b - 0.05:
        n = LUL[i % 18]; n and mu.add(box(hz(n + tr), 2.2), t, g); (gp and i % 3 == 0 and [mu.add(strg(hz(k + tr), min(3 * u + 0.6, b - t + 0.35), 0.35, 0.5), t, gp) for k in LC[(i // 3) % 6]]); t += u; i += 1
# ---- the dream ----
S = S0
air(0.0, S('flop')); fx.add(X('whoosh', 0.8), 0.02, 0.14); orb(0.3, 0.020, 2.0); fx.add(X('moan', 0.55, dur=1.2, fade=0.6, hi=700), 1.7, 0.05); ball(S('girl1') + 0.15, 3, 0.10); boom(S('girl2') + 0.05, 0.20, 44, 1.6); fx.add(X('swish', 0.9), S('girl2') - 0.1, 0.08)
feet(S('flop'), S('flop') + 0.3, 0.13, 0.12); fx.add(X('mattress', 1.0), S('flop') + 0.62, 0.30); boing(S('flop') + 0.62, 0.04); [land(S('domino') + 0.10 + 0.085 * k, 0.24, 'thud' if k % 2 else 'thump') for k in range(5)]; slide(S('domino') + 0.02, 0.45, 900, 420, 0.018); [pop(S('pop') + 0.08 + 0.09 * k, 0.16, 1.1 + 0.12 * k) for k in range(6)]; air(S('pop'), S('bf1')); mur(S('pop') + 0.3, s1('pop'), 0.035)
[fx.add(X('step2', 0.9, dur=0.3), S('mayor') + 0.1 + 0.3 * k, 0.12) for k in range(6)]; [fx.add(X('chaindrop', 1.6, dur=0.2, lo=1500), S('mayor') + 0.12 + 0.3 * k, 0.05) for k in range(6)]; giggle(w('a2', 5) + 0.25, 5, 620, 0.022)
[land(S('chick1') + 0.05 + 0.2 * k, 0.32, 'thud2') for k in range(4)]; [boom(S('chick1') + 0.05 + 0.2 * k, 0.16, 50, 0.5) for k in range(4)]; fx.add(X('whoosh', 1.2), S('chick2') - 0.08, 0.16); [land(S('chick2') + 0.12 + 0.21 * k, 0.26, 'thud2') for k in range(8)]; cluck(w('a3', 5) + 0.40, 0.13, 330, 2); [fx.add(X('flap', 1.0, dur=0.35), S('chick2') + d, 0.10) for d in (0.3, 0.9)]
# breakfast: spoons and shame
[fx.add(X('lid', 2.2 + 0.2 * r.random(), dur=0.12, lo=1800), S('bf1') + d, 0.07) for d in (0.25, 0.62, 1.15, 1.45, 1.75, 2.35)]; fx.add(X('slurp', 1.2, dur=0.4, fade=0.15), S('bf1') + 0.85, 0.10); birds(S('bf1'), s1('bf2'), 0.008); fx.add(X('creaks', 1.4, dur=0.3, fade=0.1), S('bf2') + 0.9, 0.05); [fx.add(X('swish', 1.9), S('bf2') + d, 0.05) for d in (0.45, 0.85)]
air(S('alone'), S('wake')); mur(S('alone'), s1('alone'), 0.018); fx.add(X('creaks', 0.8, dur=0.7, fade=0.3), S('door1') + 0.5, 0.06); feet(S('comes') + 0.95, S('comes') + 1.5, 0.2, 0.08); orb(S('ask') + 0.05, 0.022, 1.5, 0.3); tock(S('no') + 0.55, 0.05, 0.8)
slide(S('yank') + 0.02, 0.42, 420, 1500, 0.035); fx.add(X('whoosh2', 1.3), S('yank'), 0.20); fx.add(X('mattress', 1.2), S('wake') + 0.03, 0.26); fx.add(X('gasp', 1.5, dur=0.3), S('wake') + 0.12, 0.07); amb('wind', S('never'), s1('never'), 0.030, 0.2, hi=900); boom(S('never') + 0.5, 0.16, 42, 1.8)
# the real town
birds(S('looked'), s1('henface'), 0.010); feet(S('looked') + 0.05, s1('looked') - 0.1, 0.2, 0.14); page(S('looked') + 0.1, 0.12); [page(S(n) + 0.06, 0.14, 1.2) for n in ('baker', 'driver', 'askhen')]; fx.add(X('bell', 1.7, dur=0.4, fade=0.2, lo=700), S('baker') + 0.02, 0.05); motor(S('driver'), s1('driver'), 0.06); cluck(w('d4', 3) + 0.35, 0.07, 560, 2, False); cluck(w('d5', 3) + 0.38, 0.12, 540, 2); tock(S('henface') + 0.35, 0.05, 1.3)
scrib(S('draw') + 0.02, 0.72, 0.13); feet(S('show') + 0.02, S('show') + 0.5, 0.15, 0.10); page(S('show') + 0.6, 0.16); boom(w('e2', 2) + 0.35, 0.18, 46, 1.4); tock(S('smile') + 0.3, 0.05, 0.6); tock(S('smile') + 0.8, 0.05, 0.6); tock(S('smile') + 1.2, 0.04, 0.6); boom(w('e3', 6) + 0.38, 0.26, 42, 1.8); fx.add(X('swish', 0.8), S('realdoor') - 0.05, 0.05); ball(S('realdoor') + 0.62, 4, 0.12)
feet(S('run'), s1('run'), 0.125, 0.20); knock(S('knock') + 0.30, 3, 0.34, 0.22); fx.add(X('olddoor', 0.9, dur=1.0, fade=0.4), S('opens') + 0.05, 0.22); feet(S('opens') + 0.45, S('opens') + 0.8, 0.22, 0.08)
hosp(S('ward1'), S('real')); amb('wind', S('real'), s1('real'), 0.012, 0.2, hi=700); fx.add(X('swish', 0.8), w('g3', 3), 0.08); air(S('notours'), S('hers')); mur(S('notours'), s1('notours'), 0.04); fx.add(X('whoosh', 0.8), S('hers') - 0.12, 0.12); orb(S('hers') + 0.05, 0.030, 1.8); hosp(S('hers') + 0.4, s1('hers'), 0.008)
birds(S('why'), s1('summer'), 0.008); feet(S('new') + 0.1, S('new') + 0.6, 0.2, 0.08); land(S('new') + 0.8, 0.12); feet(S('play') + 0.95, S('play') + 1.75, 0.11, 0.13); [giggle(S('play') + 1.0 + 0.45 * k, 4, 820 + 90 * k, 0.018) for k in range(2)]; fx.add(X('swish', 1.0), S('summer') + 0.1, 0.06)
amb('wind', S('inside'), s1('inside'), 0.014, 0.4, hi=500); [tock(S('inside') + 0.2 + 0.55 * k, 0.045, 0.6) for k in range(4)]; ball(S('inside') + 1.45, 3, 0.13)
# bang the pot, wake them all
amb('crickets', S('bang') - 0.1, s1('realhen'), 0.016, 0.2); [(fx.add(X('lid', 0.9 + 0.05 * (k % 2), dur=0.35), S('bang') + 0.10 + 0.22 * k, 0.24), fx.add(X('clay', 1.2, dur=0.2), S('bang') + 0.10 + 0.22 * k, 0.12)) for k in range(7)]; [pop(S('bang') + 0.7 + 0.13 * k, 0.07, 1.6) for k in range(5)]; mur(S('bang') + 0.6, s1('runpj2'), 0.05)
for k in range(3): feet(S('runpj') + 0.04 * k, s1('runpj2'), 0.14 + 0.012 * k, 0.12)
feet(S('mayorrun'), s1('mayorrun'), 0.17, 0.16); t = S('mayorrun') + 0.05
while t < s1('mayorrun') - 0.1: fx.add(X('chaindrop', 1.6, dur=0.18, lo=1500), t, 0.07); t += 0.17
cluck(w('j4', 4) + 0.38, 0.13, 560, 3); fx.add(X('flap', 1.5, dur=0.4), S('realhen') + 0.55, 0.12)
# her hand
hosp(S('hand'), S('yes'), 0.011); fx.add(X('creaks', 0.9, dur=0.4, fade=0.2), S('hand') + 0.2, 0.04); [fx.add(X('snort1', 0.55, dur=0.9, fade=0.5, hi=900), S('wait2') + d, 0.04) for d in (0.15, 0.95)]; cluck(S('wait2') + 0.75, 0.025, 480, 1, False); orb(w('k4', 3) - 0.05, 0.030, 1.2); [word(w('k4', 3) + 0.02 + 0.13 * k, 0.030, None, k) for k in range(3)]; birds(S('fingers') + 0.2, S('curtain'), 0.006)
fx.add(X('zip', 0.7, dur=0.7, lo=800), S('curtain') + 0.02, 0.16); fx.add(X('sails', 1.3, dur=0.8, fade=0.4), S('curtain'), 0.10); shine(S('curtain') + 0.10, 0.045, (72, 76, 79, 84, 88, 91)); birds(S('curtain') + 0.1, D, 0.011); fx.add(X('olddoor', 1.3, dur=0.6, fade=0.3), S('through') + 0.08, 0.10); feet(S('through') + 0.35, s1('through'), 0.14, 0.10); fx.add(X('whoosh', 0.9), S('through') + 0.1, 0.16); fx.add(X('mattress', 1.5, dur=0.4), S('hug') + 0.18, 0.12); mur(S('hug'), s1('hug'), 0.12); [fx.add(X('cork', 2.0 + 0.4 * r.random(), dur=0.07, lo=800), S('hug') + 0.1 + 0.055 * k, 0.07) for k in range(13)]
land(S('newboy') + 0.25, 0.14); fx.add(X('creaks', 1.1, dur=0.4, fade=0.2), S('sits') + 0.3, 0.05); knock(w('m2', 3), 3, 0.30, 0.15); [knock(w('m2', 3) + 0.05 + 0.09 * k, 3, 0.10, 0.16, 1.2 + 0.1 * k) for k in range(4)]; mur(S('allface'), s1('allface'), 0.10); cluck(S('allface') + 0.75, 0.10, 560, 1); fx.add(X('swish', 1.4), S('nicoask') + 0.02, 0.05)
# ---- music: the dream has a slow music box; the real town plucks; nothing much in the ward; the dream's tune comes back when she wakes up ----
lull(0.05, S('flop') - 0.05, 0.27, 0.050); [mu.add(strg(hz(n), 1.9, 0.5, 0.6), S('girl2') - 0.05, 0.022) for n in (44, 51, 56)]; sneak(S('flop'), S('pop') - 0.02, 0.15, 0.050); lull(S('pop'), S('mayor') - 0.05, 0.19, 0.055, 0.020, 5); sneak(S('mayor'), S('chick1') - 0.02, 0.17, 0.060, 5); [mu.add(brass(hz(n), 0.18), S('chick1') + 0.17 * k, 0.045) for k, n in enumerate((53, 57, 60, 65))]; chase(S('chick2'), S('bf1') - 0.03, 0.12, 0.060, 8)
sneak(S('bf1') + 0.3, S('bf2') + 0.1, 0.33, 0.040, -3); mu.add(pz(hz(41), 0.6), S('bf2') + 1.1, 0.06)
lull(S('alone') + 0.1, S('ask') - 0.05, 0.33, 0.038, 0.014); pad(S('ask'), S('no') + 0.2, (45, 52, 57, 60, 64), 0.016, att=0.4); [mu.add(box(hz(n), 2.4), S('ask') + 0.9 + 0.3 * k, 0.034) for k, n in enumerate((76, 72))]; mu.add(pz(hz(48), 0.5), w('c1', 3) + 0.1, 0.05); pad(S('never'), S('looked') + 0.15, (41, 48, 56, 60), 0.022, att=0.3); [mu.add(box(hz(n), 2.6), S('never') + 0.75 + 0.36 * k, 0.034) for k, n in enumerate((80, 77, 72))]
theme(S('looked'), S('henface') - 0.03, 0.18, 0.050, tr=0); mu.add(pz(hz(43), 0.7), w('d5', 3) + 0.05, 0.06); mu.add(pz(hz(36), 0.9), w('d5', 3) + 0.95, 0.06); theme(S('draw'), S('smile') + 0.05, 0.18, 0.046, tr=2); pad(S('smile') + 0.15, S('realdoor') + 0.1, (45, 51, 57), 0.022, att=0.4); [mu.add(brass(hz(n), 0.5), w('e3', 6) + 0.36, 0.045) for n in (45, 52, 57)]; pad(S('realdoor'), S('run') + 0.1, (45, 52, 57, 60, 65), 0.020, att=0.5)
chase(S('run'), S('knock') - 0.02, 0.115, 0.062); pad(S('knock') + 0.2, S('holds') + 0.1, (43, 50, 57), 0.018, att=0.4); pad(S('holds'), S('ward1') + 0.2, (41, 53, 57, 60, 64), 0.020, att=0.3); lull(S('photo'), S('ward1') - 0.02, 0.30, 0.036, 0)
pad(S('ward1'), S('real') + 0.1, (45, 52, 57, 60, 64), 0.018, att=0.6); [mu.add(box(hz(n), 2.8), S('ward1') + 0.25 + 0.62 * k, 0.032) for k, n in enumerate((76, 72, 74, 69, 67))]; pad(S('real'), S('notours') + 0.05, (43, 50, 55, 59, 65), 0.024, att=1.4, rel=0.15); [mu.add(pz(hz(n), 0.5), S('real') + 0.35 * k, 0.045) for k, n in enumerate((55, 57, 59, 62, 65, 67))]
lull(S('notours') - 0.02, S('hers') - 0.02, 0.17, 0.052, 0.022); pad(S('hers') - 0.02, S('why') + 0.2, (41, 48, 57, 60, 64, 67), 0.034, att=0.15); [mu.add(box(hz(n), 2.6), w('g5', 2) + 0.05 + 0.24 * k, 0.046) for k, n in enumerate((84, 83, 79, 76, 72))]
pad(S('why'), S('new') + 0.1, (45, 52, 57, 60), 0.014, att=0.5); lull(S('new') - 0.05, S('inside') - 0.05, 0.36, 0.036, 0.014, tr=5); pad(S('inside'), S('bang') + 0.05, (41, 48, 56, 60), 0.020, att=0.5); [mu.add(box(hz(n), 2.8), S('inside') + 0.3 + 0.6 * k, 0.034) for k, n in enumerate((80, 77, 72))]
chase(S('bang') + 0.1, S('realhen') - 0.03, 0.125, 0.060, 3); theme(S('runpj'), S('realhen') - 0.03, 0.125, 0.050, tr=3, low=False); theme(S('realhen'), S('hand') - 0.25, 0.17, 0.048, tr=3)
pad(S('hand'), S('wait1') + 0.2, (45, 52, 57, 60), 0.013, att=0.8); [mu.add(box(hz(n), 3.0), S('hand') + 0.4 + 0.75 * k, 0.026) for k, n in enumerate((76, 72, 69))]; pad(S('wait1'), S('fingers') + 0.2, (41, 48, 57), 0.012, att=0.8); pad(w('k4', 2) - 0.05, S('yes') + 0.2, (43, 50, 59, 62, 67), 0.022, att=0.8); [mu.add(box(hz(n), 2.6), w('k5', 5) + 0.35 + 0.28 * k, 0.034) for k, n in enumerate((76, 79))]
pad(S('yes') - 0.05, w('l1', 5) + 0.15, (43, 50, 59, 62, 65), 0.022, att=0.9, rel=0.2); pad(w('l1', 5), S('newboy') + 0.3, (36, 48, 55, 60, 64, 67, 72), 0.044, att=0.12); lull(w('l1', 5), S('newboy') - 0.05, 0.185, 0.070, 0)
theme(S('newboy'), S('nicoask') - 0.05, 0.19, 0.050, tr=0, start=4); lull(S('nicoask') + 0.05, D, 0.27, 0.046, 0.014, start=8)
ir = r.normal(size=int(1.6 * SR)) * np.exp(-np.arange(int(1.6 * SR)) / SR * 4.2); ir /= np.sqrt((ir ** 2).sum()); mu.x = mu.x + 0.28 * fftconvolve(filt(mu.x, 200, 5000), ir)[:N]
# ---- mix: the voice leads, everything else steps back a little under it ----
v, _ = sf.read(B + 'voice.wav'); v = np.pad(v, (0, max(0, N - len(v))))[:N]; v = filt(v, 70); sf.write(B + 'v.wav', v, SR)
def lufs(x):
    sf.write(B + 'tmp.wav', x, SR); o = subprocess.run(['ffmpeg', '-i', B + 'tmp.wav', '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True).stderr; q = o[o.rindex('Summary'):]; return float(q.split('I:')[1].split()[0]), float(q.split('Peak:')[1].split()[0])
v *= db(-17 - lufs(v)[0]); e = np.sqrt(np.convolve(v ** 2, np.ones(4800) / 4800, 'same')); duck = 1 - 0.42 * np.clip(e / 0.05, 0, 1); k = 7200; duck = np.convolve(duck, np.ones(k) / k, 'same')
out = v + 0.8 * fx.x * (0.35 + 0.65 * duck) + 1.15 * bedb.x * duck + 0.85 * mu.x * duck
for n, q in (('voice', v), ('effects', fx.x), ('air', bedb.x * .75), ('music', mu.x * .85)): print(n, lufs(q))
f = int(0.10 * SR); out[-f:] *= np.linspace(1, 0, f); out *= db(-16 - lufs(out)[0]); pk = 0.84; h = np.abs(out) > 0.6; out[h] = np.sign(out[h]) * (0.6 + (pk - 0.6) * np.tanh((np.abs(out[h]) - 0.6) / (pk - 0.6))); print('mix', lufs(out), 'limited', h.mean()); sf.write(B + 'mix.wav', out, SR, subtype='PCM_24')
