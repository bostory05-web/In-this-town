#!/usr/bin/env python3
"""Don't Look Up: Adam up front, a sneaky plucked tune for a town that hides, big soft booms and deep chords for the giant, a snore for thunder. Ends on the first notes, so the Short loops. Writes build/epup/aud/mix.wav."""
import json, subprocess, numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt, fftconvolve
SR = 48000; B = 'build/epup/aud/'; J = json.load(open(B + 'timing.json')); T = J['T']; WT = J['WT']; D = J['D']; N = int(D * SR) + 1; r = np.random.default_rng(3)
at = lambda i: T[i][0]; end = lambda i: T[i][0] + T[i][1]; w = lambda i, n: WT[i][n][1]; hz = lambda n: 440 * 2 ** ((n - 69) / 12); db = lambda x: 10 ** (x / 20)
SH = {l.split('\t')[3].strip(): (float(l.split('\t')[0]), float(l.split('\t')[1])) for l in open('build/epup/shots.txt') if l[:1].isdigit()}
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
# ---- the giant: everything she does is low, slow and far away ----
S = S0
def big(t, g=0.4): boom(t, g, 38, 1.8); fx.add(X('thud2', 0.55, dur=1.2, fade=0.6), t, g * 0.7)
def snore(t, g=0.16): fx.add(X('snort1', 0.5, dur=1.0, fade=0.4, hi=1200), t, g); fx.add(X('rumble', 0.9, dur=1.0, fade=0.5, hi=220), t, g * 1.1)
def card(t, g=0.2, rate=0.6, d=1.0): fx.add(X('plank1', rate, dur=d, fade=0.4), t, g); fx.add(X('scrape', 0.7, dur=d, fade=0.4, hi=1800), t, g * 0.5)
def bubs(a, b, n, g=0.05): [blub(a + (b - a) * r.random(), g * (0.5 + 0.7 * r.random()), 300 + 420 * r.random()) for _ in range(n)]
def clickon(t, g=0.3): fx.add(X('lid', 1.6, dur=0.2), t, g); fx.add(X('cork', 1.7, dur=0.12), t, g * 0.7)
def scream(t, d, f, g): n = int(d * SR); q = np.arange(n) / SR; p = f * (1 + 0.25 * np.sin(np.pi * q / d) + 0.02 * np.sin(2 * np.pi * 7 * q)); x = ((np.cumsum(p) / SR) % 1) * 2 - 1; x = filt(x, 500, 3000); fx.add(x * np.minimum(1, np.minimum(q * 25, (d - q) * 8)), t, g)
# hook
birds(0.2, S('bump'), 0.007); big(0.80, 0.10); big(2.42, 0.20); feet(S('walk1'), s1('walk1'), 0.36, 0.09); big(S('walk1') + 0.30, 0.24); big(S('walk2') + 0.35, 0.22); feet(S('shoes') + 0.05, s1('shoes'), 0.21, 0.13); [fx.add(X('swish', 1.2), S('bump') + d, 0.07) for d in (0.1, 0.5)]; feet(S('bump'), s1('bump'), 0.16, 0.10)
fx.add(X('bonk', 1.0, dur=0.4), S('trip') + 0.35, 0.10); fx.add(X('swish', 1.3), S('letgo') + 0.05, 0.12); slide(S('letgo') + 0.12, 0.9, 420, 1250, 0.022); fx.add(X('whoosh', 0.8), S('looked'), 0.06)
fx.add(X('squelch', 0.7, dur=0.4), S('back') - 0.42, 0.06); boom(S('back') + 0.16, 0.38, 40, 2.0); fx.add(X('squelch', 1.0, dur=0.3), S('back') + 0.44, 0.10); blub(S('gulp') + 0.35, 0.16, 170)
# telling
feet(S('tellma'), S('tellma') + 0.5, 0.15, 0.10); [fx.add(X('zip', 0.9, dur=0.35, lo=700), S('curtain') + 0.12, 0.15), fx.add(X('sails', 1.5, dur=0.4), S('curtain') + 0.12, 0.09)]; birds(S('tellmayor'), s1('tellbirds'), 0.007); fx.add(X('swish', 1.0), S('shade1') + 0.35, 0.08); fx.add(X('cork', 0.8, dur=0.3), S('shade1') + 0.75, 0.24); fx.add(X('mattress', 1.7, dur=0.3), S('shade1') + 0.75, 0.12); tock(S('shade2') + 0.3, 0.08, 0.7)
[cluck(S('tellbirds') + d, 0.035, 900, 1, False) for d in (0.75, 1.05)]; [tock(S('birds1') + 0.12 * k, 0.07, 1.1 + 0.2 * (k % 2)) for k in range(int((s1('birds2') - S('birds1')) / 0.12))]; cluck(w('b6', 5) + 0.45, 0.05, 820, 2)
# noticing
[tock(S('corner') + 0.5 + 0.17 * k, 0.12, 0.6) for k in range(3)]; card(S('corner') + 1.05, 0.10, 0.9, 0.4); fx.add(X('olddoor', 1.2, dur=0.5, fade=0.2), S('click') + 0.12, 0.12); feet(S('click') + 0.4, S('click') + 1.0, 0.19, 0.08); clickon(w('c2', 5) - 0.02, 0.40); shine(w('c2', 5) + 0.02, 0.022, (72, 79, 84))
bubs(S('soap1'), s1('soap2'), 26, 0.06); amb('rain', S('soap1'), s1('soap2'), 0.020, 0.15, rate=0.8, lo=900); fx.add(X('splash', 1.4, dur=0.5), S('soap2') + 0.1, 0.08); amb('crickets', S('night1'), s1('snore'), 0.010, 0.2); snore(w('c4', 5) + 0.42, 0.22); snore(S('snore') + 0.15, 0.08)
# the climb
feet(S('in') + 0.05, s1('in'), 0.17, 0.13); [fx.add(X(f'step{1 + k % 4}', 1.25 + 0.015 * k, dur=0.2), S('stairs1') + 0.12 * k, 0.15) for k in range(int((S('top') - S('stairs1')) / 0.12))]; amb('wind', S('top'), S('girl'), 0.030, 0.25, hi=1400); tock(w('d2', 5) + 0.05, 0.14, 0.7); fx.add(X('chaindrop', 1.2, dur=0.5), w('d2', 5) + 0.1, 0.06)
fx.add(X('strain', 1.3, dur=0.5), S('push') + 0.02, 0.025); card(S('push') + 0.62, 0.22, 0.55, 1.3); fx.add(X('grind', 0.7, dur=1.2, fade=0.4, hi=1500), S('push') + 0.4, 0.09)
# the girl
boom(w('e1', 3) + 0.26, 0.46, 36, 2.2); fx.add(X('whoosh', 0.55), S('girl') - 0.05, 0.14); big(w('e2', 6) + 0.1, 0.26); scream(w('e3', 1) + 0.52, 0.55, 640, 0.075); scream(w('e4', 1) + 0.44, 1.0, 300, 0.095); boom(w('e4', 1) + 0.44, 0.22, 44, 1.2); fx.add(X('sails', 0.7, dur=0.8), S('both') + 0.1, 0.08)
fx.add(X('whoosh', 0.7), S('inbox') - 0.05, 0.14); card(S('underbed') + 0.35, 0.20, 0.8, 0.8); fx.add(X('thump', 0.8, dur=0.4), S('underbed') + 1.15, 0.22); clickon(w('f2', 4) - 0.03, 0.34); amb('crickets', S('torch1'), s1('torch1'), 0.008, 0.15); [fx.add(X('scrape2', 0.9 + 0.1 * (k % 2), dur=0.16, fade=0.06, lo=500), S('brush1') + 0.1 + 0.18 * k, 0.09) for k in range(int((s1('brush2') - S('brush1') - 0.2) / 0.18))]; bubs(S('brush1'), s1('brush2'), 22, 0.05); snore(S('nose1') + 0.35, 0.07); snore(w('f4', 6) + 0.40, 0.22)
# her answer; the floor
amb('wind', S('ask'), s1('pets'), 0.016, 0.3, hi=900); cluck(w('g2', 7) + 0.42, 0.05, 820, 1); [big(S('shook') + d, g) for d, g in ((0.66, 0.40), (1.10, 0.40), (1.60, 0.22), (2.12, 0.26), (2.44, 0.22))]; [fx.add(X('jarroll', 1.4, dur=0.3), S('shook') + 0.2 + 0.48 * k, 0.05) for k in range(2)]
[fx.add(X(f'step{1 + k % 4}', 1.35, dur=0.18), S('down') + 0.09 * k, 0.16) for k in range(int((S('yell') - S('down') + 0.6) / 0.09))]; [fx.add(X('swish', 1.2 + 0.2 * k), w('h3', 8) + 0.25 + 0.05 * k, 0.05) for k in range(3)]; mur(S('allup') + 0.2, s1('allup') - 0.5, 0.05); big(S('allup') + 1.0, 0.26)
[tock(S('toys1') + 0.35 + 0.07 * k, 0.10, 0.6 + 0.05 * k) for k in range(8)]; [fx.add(X('chain', 2.0, dur=0.10, lo=1500), S('toys2') + 0.12 * k, 0.05) for k in range(6)]; fx.add(X('gasp', 1.0, dur=0.5), S('breath') + 0.45, 0.10); boing(S('itch') + 0.7, 0.035, 260, 0.4); boing(S('itch') + 1.2, 0.035, 300, 0.4)
[tock(S('bird1') + 0.13 * k, 0.09, 1.1 + 0.2 * (k % 2)) for k in range(int((s1('bird2') - S('bird1')) / 0.13))]; cluck(w('h7', 4) + 0.38, 0.06, 820, 2); boom(S('mom1') + 0.05, 0.42, 34, 2.4); [tock(S('mom2') + 0.15 + 0.5 * k, 0.06, 0.5) for k in range(4)]; shine(w('i2', 2) + 0.30, 0.040, (67, 72, 76, 79, 84))
birds(S('cake1'), s1('best'), 0.009); slide(S('cake1') + 0.1, S('cake2') + 0.5 - S('cake1'), 1500, 340, 0.022); fx.add(X('splat', 0.7, dur=0.9, fade=0.4), w('j1', 5) + 0.12, 0.26); boom(w('j1', 5) + 0.12, 0.30, 50, 1.2); [fx.add(X('chew' if k % 2 else 'chew2', 1.2, dur=0.3), S('best') + 0.35 + 0.42 * k, 0.09) for k in range(4)]
mur(S('wave1'), s1('wave2'), 0.09); [fx.add(X('swish', 1.5), w('k1', 7) + 0.1 + 0.2 * k, 0.05) for k in range(4)]; birds(S('wave1'), s1('wave2'), 0.008)
# the last question
amb('wind', S('last1'), s1('stop'), 0.018, 0.3, hi=700); amb('crickets', S('last1'), s1('last2'), 0.008, 0.3); boom(w('k3', 2) + 0.42, 0.20, 40, 2.0); card(S('hershoes') + 0.55, 0.05, 0.4, 0.8); big(S('hershoes') + 0.95, 0.20); big(S('andshe') + 0.02, 0.12)
# ---- music: a plucked tune on tiptoe; deep strings for the sky; it opens up when mom smiles; the last bars are the first bars ----
sneak(0.05, S('trip') - 0.02, 0.19, 0.052); pad(0.0, S('walk1') + 0.2, (36, 48, 55), 0.018, att=0.2); [mu.add(pz(hz(n), 0.5), S('trip') + 0.24 * k, 0.045) for k, n in enumerate((60, 62, 63, 67))]; [mu.add(box(hz(n), 2.0), S('letgo') + 0.1 + 0.16 * k, 0.034) for k, n in enumerate((72, 74, 75, 79, 82, 84, 87))]
pad(S('looked'), S('back') + 0.05, (44, 51, 56, 59), 0.020, att=0.6, rel=0.1); [mu.add(strg(hz(n), 1.6, 0.04, 0.7), S('back'), 0.040) for n in (32, 44, 50, 56)]
sneak(S('tellma'), S('birds1') - 0.02, 0.165, 0.052, 2); theme(S('birds1'), S('corner') - 0.05, 0.17, 0.046, tr=2, low=False); sneak(S('corner'), S('soap1') - 0.02, 0.22, 0.046); lull(S('soap1'), S('night1') - 0.03, 0.20, 0.046, 0.016, 5); pad(S('night1'), S('in') + 0.1, (45, 52, 57, 60), 0.018, att=0.4)
chase(S('in'), S('top') - 0.02, 0.12, 0.056); pad(S('top'), S('push') + 0.1, (41, 48, 57, 60, 64), 0.024, att=0.5); [mu.add(box(hz(n), 2.4), S('sky1') + 0.3 * k, 0.032) for k, n in enumerate((76, 79, 84, 83, 79, 76))]; pad(S('push'), S('girl') + 0.02, (43, 50, 56, 59), 0.026, att=1.3, rel=0.06)
pad(S('girl'), S('scream1') + 0.1, (29, 41, 48, 56, 60, 65), 0.034, att=0.45, rel=0.4); [mu.add(brass(hz(n), 0.5), w('e3', 1) + 0.5, 0.020) for n in (62, 65, 68)]; pad(S('inbox'), S('torch1') + 0.1, (41, 53, 57, 60, 64), 0.026, att=0.3); lull(S('underbed'), S('ask') - 0.05, 0.27, 0.044, 0.016, 0)
pad(S('ask'), S('shook') + 0.05, (45, 52, 57, 60, 64), 0.018, att=0.6, rel=0.1); [mu.add(box(hz(n), 2.6), S('ask') + 0.4 + 0.5 * k, 0.030) for k, n in enumerate((76, 72, 74, 69, 72, 67))]; pad(S('shook'), S('down') + 0.05, (33, 45, 51, 54), 0.028, att=0.3, rel=0.1); chase(S('down'), S('toys1') - 0.05, 0.115, 0.062, 3)
sneak(S('toys1') + 0.3, S('mom1') - 0.05, 0.27, 0.046, -2); [mu.add(strg(hz(n), S('smile') - S('mom1') + 0.3, 0.05, 0.3), S('mom1'), 0.026) for n in (33, 45, 51, 57)]; pad(w('i2', 2) + 0.05, S('okay') + 0.4, (48, 55, 60, 64, 67, 72), 0.034, att=0.25); theme(S('okay'), S('cake1') - 0.05, 0.21, 0.046)
theme(S('cake1'), S('wave1') - 0.02, 0.165, 0.054, tr=5); lull(S('wave1'), S('last1') - 0.1, 0.19, 0.060, 0.026, 0); pad(S('last1'), S('stop') + 0.05, (45, 52, 57, 60, 64), 0.018, att=0.4, rel=0.1); [mu.add(box(hz(n), 2.8), S('last1') + 0.3 + 0.55 * k, 0.028) for k, n in enumerate((76, 72, 74, 69))]
pad(S('stop'), D + 0.3, (36, 44, 51, 56), 0.022, att=0.8, rel=0.3); sneak(S('andshe') + 0.02, D, 0.19, 0.046)
ir = r.normal(size=int(1.6 * SR)) * np.exp(-np.arange(int(1.6 * SR)) / SR * 4.2); ir /= np.sqrt((ir ** 2).sum()); mu.x = mu.x + 0.28 * fftconvolve(filt(mu.x, 200, 5000), ir)[:N]
# ---- mix: the voice leads, everything else steps back a little under it ----
v, _ = sf.read(B + 'voice.wav'); v = np.pad(v, (0, max(0, N - len(v))))[:N]; v = filt(v, 70); sf.write(B + 'v.wav', v, SR)
def lufs(x):
    sf.write(B + 'tmp.wav', x, SR); o = subprocess.run(['ffmpeg', '-i', B + 'tmp.wav', '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True).stderr; q = o[o.rindex('Summary'):]; return float(q.split('I:')[1].split()[0]), float(q.split('Peak:')[1].split()[0])
v *= db(-17 - lufs(v)[0]); e = np.sqrt(np.convolve(v ** 2, np.ones(4800) / 4800, 'same')); duck = 1 - 0.42 * np.clip(e / 0.05, 0, 1); k = 7200; duck = np.convolve(duck, np.ones(k) / k, 'same')
out = v + 0.8 * fx.x * (0.35 + 0.65 * duck) + 1.15 * bedb.x * duck + 0.85 * mu.x * duck
for n, q in (('voice', v), ('effects', fx.x), ('air', bedb.x * .75), ('music', mu.x * .85)): print(n, lufs(q))
f = int(0.10 * SR); out[-f:] *= np.linspace(1, 0, f); out *= db(-16 - lufs(out)[0]); pk = 0.84; h = np.abs(out) > 0.6; out[h] = np.sign(out[h]) * (0.6 + (pk - 0.6) * np.tanh((np.abs(out[h]) - 0.6) / (pk - 0.6))); print('mix', lufs(out), 'limited', h.mean()); sf.write(B + 'mix.wav', out, SR, subtype='PCM_24')
