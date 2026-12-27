#!/usr/bin/env python3
"""The Last Stop: one tune (MAIN) that belongs to the two brothers. It is played plainly at home, too fast and too sweet in the smiling town, on a toy piano by the children, backwards in yesterday,
upside down in the flying town, note by note in the dark square, and whole only once: on the drive back to Tuesday. Every pull of the cord is the same two-note bell. Writes build/eplaststop/mix.wav; NOMUSIC=1 writes mix_nomusic.wav."""
import os, json, subprocess, numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt, fftconvolve
SR = 48000; B = 'build/eplaststop/'; J = json.load(open(B + 'timing.json')); T = J['T']; WT = J['WT']; D = J['D']; N = int(D * SR) + 1; NOMU = os.environ.get('NOMUSIC') == '1'; r = np.random.default_rng(3)
at = lambda i: T[i][0]; end = lambda i: T[i][0] + T[i][1]; w = lambda i, n: WT[i][n][1]; hz = lambda n: 440 * 2 ** ((n - 69) / 12); db = lambda x: 10 ** (x / 20)
SH = {l.split('\t')[3].strip(): (float(l.split('\t')[0]), float(l.split('\t')[1])) for l in open('build/eplaststop/shots.txt') if l[:1].isdigit()}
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
    if NOMU: return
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

# ---- the late echo: each note once more, one second later ----
def note(t, n, g=0.05, e=0.5, d=2.0, late=1.0): mu.add(box(hz(n), d), t, g); e and mu.add(box(hz(n + 12), d * 0.8), t + late, g * e)
def oom(t, n, g=0.05): q = np.arange(int(0.34 * SR)) / SR; mu.add(filt(((q * hz(n)) % 1) * 2 - 1, None, 700) * np.minimum(1, np.minimum(q * 45, (0.34 - q) * 12)), t, g)  # Dad's echo: a small tuba
TUNE = [72, 76, 79, 77, 76, 72, 74, 0, 71, 74, 77, 76, 74, 71, 72, 0]; BASS = [48, 45, 41, 43]
def tune(a, b, u, g, e=0.5, gp=0.014, tr=0, start=0, dad=0):
    t = a; i = start
    while t < b - 0.05:
        n = TUNE[i % 16]
        if n: note(t, n + tr, g, e); dad and oom(t + 1.0, n + tr - 24, dad)
        gp and i % 4 == 0 and [mu.add(strg(hz(k + tr), min(4 * u + 0.4, b - t + 0.4), 0.3, 0.5), t, gp) for k in (BASS[(i // 4) % 4], BASS[(i // 4) % 4] + 7, BASS[(i // 4) % 4] + 16)]
        t += u; i += 1
def crackle(t, g=0.2, rate=1.3): fx.add(X('cracks2', rate, dur=0.7, fade=0.3), t, g); fx.add(X('crack2', rate, dur=0.3), t, g * 0.7)
def piano(t, g=0.3): [fx.add(sum(np.sin(2 * np.pi * hz(n) * k * (q := np.arange(int(2.4 * SR)) / SR)) * np.exp(-q * (1.6 + k)) / k for k in (1, 2, 3, 4)) * np.minimum(1, q * 900), t + 0.012 * i, g * 0.10) for i, n in enumerate((28, 33, 40, 46, 47, 53, 58, 61, 66, 71, 78))]
def knockice(t, g=0.2): fx.add(X('thump', 0.8, dur=0.3, hi=700), t, g); fx.add(X('thud2', 1.1, dur=0.3, hi=500), t, g)
def crystals(t, n=14, d=1.6, g=0.02): [fx.add(box(3000 + 2600 * r.random(), 0.5), t + d * k / n, g * (1 - 0.6 * k / n)) for k in range(n)]
# ---- this film ----
MAIN = [67, 72, 74, 76, 0, 74, 72, 69, 67, 69, 72, 74, 72, 0, 0, 0, 67, 72, 74, 76, 0, 79, 76, 72, 74, 76, 74, 69, 72, 0, 0, 0]; MC = [(48, 55, 64), (41, 53, 60), (43, 55, 59), (48, 55, 64), (45, 52, 60), (41, 57, 60), (43, 55, 62), (48, 55, 64)]
def toy(f, d=0.5): q = np.arange(int(d * SR)) / SR; return (np.sin(2 * np.pi * f * q) + 0.5 * np.sin(2 * np.pi * f * 2.76 * q) * np.exp(-q * 16) + 0.3 * np.sin(2 * np.pi * f * 5.4 * q) * np.exp(-q * 30)) * np.exp(-q * 9) * np.minimum(1, q * 900)
def soft(f, d=2.6): q = np.arange(int(d * SR)) / SR; return sum(np.sin(2 * np.pi * f * k * q) * np.exp(-q * (1.1 + 0.9 * k)) / k ** 1.6 for k in (1, 2, 3, 4, 5)) * np.minimum(1, q * 160)
def main(a, b, u, g, ins=box, gp=0.014, tr=0, start=0, rev=False, seq=None, bass=False):
    t = a; i = start; sq = (seq or MAIN)[::-1] if rev else (seq or MAIN)
    while t < b - 0.05:
        n = sq[i % len(sq)]
        if n: x = ins(hz(n + tr)); x = x[:int(1.1 * SR)][::-1] * 0.8 if rev else x; mu.add(x, t - (len(x) / SR - 0.05 if rev else 0), g)
        if gp and i % 4 == 0: [mu.add(strg(hz(k + tr), min(4 * u + 0.4, b - t + 0.4), 0.3, 0.5), t, gp) for k in MC[(i // 4) % 8]]
        if bass and i % 2 == 0: mu.add(pz(hz(MC[(i // 4) % 8][0] + tr - 0), 0.35), t, g * 0.9)
        t += u; i += 1
def ding(t, g=0.10): [fx.add(np.sin(2 * np.pi * f * (q := np.arange(int(1.4 * SR)) / SR)) * np.exp(-q * 3.6) * np.minimum(1, q * 900) + 0.3 * np.sin(2 * np.pi * f * 2.76 * q) * np.exp(-q * 9), t + d, g) for f, d in ((1318, 0), (1046, 0.16))]; fx.add(X('bell', 1.5, dur=0.4), t, g * 0.8)  # the cord
def hiss(t, d=0.5, g=0.05): x = filt(r.normal(size=int(d * SR)), 2200, 8000); fx.add(x * env(len(x), [(0, 0), (0.03, 1), (d, 0)]), t, g)
def door(t, g=0.2): hiss(t - 0.06, 0.45, g * 0.16); fx.add(X('doorclose', 1.2, dur=0.7, fade=0.3), t, g)
def ride(a, b, g=0.05): amb('rumble', a, b, g, 0.2, rate=1.5, hi=380); amb('rolling', a, b, g * 0.4, 0.2, rate=0.9, hi=1500)
def horn(t, g=0.05, d=0.5): [fx.add(brass(f, d), t, g) for f in (233, 294)]
def tele(t, g=0.25): fx.add(X('whoosh', 0.7), t, g * 0.7); fx.add(X('swish', 0.6), t + 0.15, g * 0.6); boom(t + 0.1, g, 48, 1.4)
def brakes(t, g=0.03, d=0.5): slide(t, d, 2100, 1500, g * 0.5); hiss(t + d, 0.5, g * 1.2)
def sob(t, n=4, f=380, g=0.03):
    for k in range(n): q = np.arange(int(0.2 * SR)) / SR; p = f * (1.15 - 0.9 * q); x = ((np.cumsum(p) / SR) % 1) * 2 - 1; fx.add(filt(x, 400, 1900) * np.sin(np.pi * q / 0.2), t + 0.27 * k, g)
def ticks(a, b, u=1.0, g=0.05): [tock(a + u * k, g * (1 if k % 2 else 0.7), 0.8 if k % 2 else 1.0) for k in range(int((b - a) / u) + 1)]
def wade(t, n, dt, g=0.05): [fx.add(X('squelch', 1.4 + 0.2 * r.random(), dur=0.25), t + dt * k, g) for k in range(n)]
e1 = s1; BUSIN = lambda a, b, g=0.05: ride(S(a), e1(b), g)
# 1. midnight
amb('crickets', 0, S('max1'), 0.010, 0.2); ride(0.1, S('took'), 0.10); boom(S('back1') + 0.1, 0.18, 44, 1.6); brakes(S('back2') + 1.0, 0.03, 0.7); door(S('took') + 1.1, 0.10); [dong(0.25 + 1.5 * k, 0.045, 196) for k in range(4)]
door(S('name1') + 0.25, 0.22); ride(S('name1'), S('max1'), 0.045); boom(S('name2') + 0.25, 0.12, 46, 1.4)
# home, the fight, the sock
fx.add(X('swish', 1.4), S('max1') + 0.3, 0.05); fx.add(X('mattress', 1.3, dur=0.4), S('max2') + 0.7, 0.07); [fx.add(X('snort2', 2.0, dur=0.2), S('max3') + 0.15 + 0.3 * k, 0.09) for k in range(2)]; boing(S('max3') + 1.0, 0.03, 260, 0.4)
clickon(S('soup1') + 0.55, 0.12); coo(S('soup2') + 0.15, 0.03); coo(S('soup2') + 0.55, 0.025); fx.add(X('sails', 1.7, dur=0.4), S('soup2') + 0.5, 0.05); blub(S('soup3') + 0.4, 0.14, 100); blub(S('soup3') + 0.75, 0.12, 80)
[creak(S('fight1') + 0.15 + 0.4 * k, 0.07) for k in range(4)]; door(S('did2') - 0.2, 0.10); ride(S('did2'), e1('did2'), 0.09); birds(S('sock1'), e1('sock1'), 0.006); amb('wind', S('sock1'), S('candle1'), 0.016, 0.3, hi=900); fx.add(X('ignite', 1.6, dur=0.4, fade=0.2), S('candle1') + 0.4, 0.06); amb('crickets', S('candle1'), S('driver1'), 0.009, 0.3)
scrib(S('ink2') + 0.35, 2.2, 0.07); ride(S('driver1'), S('rules'), 0.040); fx.add(X('paper', 1.4, dur=0.4), S('long2') + 0.2, 0.12); ride(S('rules'), S('tower1'), 0.050); [tock(S(n) + 0.12, 0.10, 1.2) for n in ('r_r1', 'r_r2', 'r_r3')]
fx.add(X('swish', 1.2), S('point') + 0.4, 0.07); tock(S('point') + 0.62, 0.10, 0.8); sob(S('clown1') + 0.3, 4, 420, 0.035); boing(S('clown1') + 1.25, 0.02, 320, 0.3); clickon(S('clown2') + 1.6, 0.09); fx.add(X('paper', 1.6, dur=0.3), S('lady') + 1.2, 0.09)
ride(S('tower1'), S('tower4') + 0.8, 0.12); ticks(S('tower1'), S('tower4'), 0.5, 0.05); fx.add(X('gasp', 1.2, dur=0.5), S('tower3') + 0.3, 0.05); horn(S('tower2') + 0.3, 0.02, 0.5); tele(S('clocks1') - 0.12, 0.30); [tock(S('clocks1') + 0.1 + 0.14 * k, 0.06, 0.8 + 0.1 * (k % 4)) for k in range(11)]; [dong(S('clocks1') + 0.15 + 0.5 * k, 0.05, 196 * 1.12 ** k, 1.6) for k in range(3)]
# 2. the smiling town
tele(S('morning1') - 0.05, 0.16); birds(S('morning1'), S('piano1'), 0.010); water(S('morning1'), e1('morning1'), 0.018); brakes(S('morning2') + 1.2, 0.022, 0.6); door(S('first') + 0.5, 0.16); mur(S('smile1'), e1('smile2'), 0.03); giggle(S('smile4') + 0.1, 4, 900, 0.02); blub(S('smile5') + 0.2, 0.09, 240); blub(S('smile5') + 0.5, 0.08, 300)
creak(S('piano1') + 0.1, 0.08); slide(S('piano1') + 0.35, 0.45, 900, 420, 0.018); PI_ = w('piano', 3) + 0.15; piano(PI_, 0.24); fx.add(X('thud2', 0.9, dur=0.6), PI_, 0.24); boom(PI_, 0.20, 44, 1.2); tock(S('piano2') + 0.4, 0.10, 1.6)
fx.add(X('paper', 1.4, dur=0.3), S('photo1') + 0.3, 0.10); [fx.add(X('swish', 1.7), S('photo2') + 0.2 + 0.24 * k, 0.045) for k in range(5)]; boom(S('r_poster2') + 0.05, 0.22, 42, 1.6); fx.add(X('gasp', 1.1, dur=0.5), S('notme1') + 0.4, 0.06)
[fx.add(X('bell', 2.1 + 0.2 * (k % 2), dur=0.25), S('police1') + 0.1 + 0.19 * k, 0.05) for k in range(8)]; [fx.add(X('squelch', 1.0, dur=0.4), S('police2') + 0.4 + 0.5 * k, 0.12) for k in range(3)]; feet(S('iran1'), S('iran2') + 0.4, 0.17, 0.13); [fx.add(X('bell', 2.2, dur=0.2), S('iran1') + 0.2 + 0.3 * k, 0.035) for k in range(5)]
fx.add(X('mattress', 1.1, dur=0.4), S('cried1') + 0.6, 0.12); sob(S('cried1') + 1.2, 5, 400, 0.030); sob(S('cried2') + 0.1, 8, 430, 0.045); [sob(S('joined1') + 0.3 + 0.41 * k, 4, 300 + 53 * (k * 3 % 7), 0.020) for k in range(7)]; [fx.add(X('thump', 1.3, dur=0.2), S('joined1') + 0.4 + 0.42 * k, 0.07) for k in range(6)]; [sob(S('joined2') + 0.2 * k, 5, 330 + 60 * (k * 2 % 5), 0.018) for k in range(5)]; door(S('need2') + 1.2, 0.10)
# 3. the children's town
ride(S('second1'), S('second2'), 0.06); brakes(S('second1') + 0.4, 0.02, 0.5); birds(S('second2'), S('book1'), 0.005); giggle(S('mayor1') + 0.3, 5, 820, 0.022); horn(S('mayor1') + 0.75, 0.018, 0.3); fx.add(X('zip', 1.5, dur=0.3), S('mayor2') + 1.6, 0.06); feet(S('mayor2') + 0.3, S('mayor2') + 2.6, 0.24, 0.06); chew = lambda t: fx.add(X('chain', 1.3, dur=0.5), t, 0.08)
chew(S('veg') + 0.4); fx.add(X('lid', 0.9, dur=0.4), S('veg') + 1.1, 0.12); fx.add(X('squelch', 1.7, dur=0.2), S('horse1') + 1.4, 0.05); scrib(S('horse2') + 0.2, 0.7, 0.07); fx.add(X('snort1', 1.2, dur=0.5), S('horse2') + 1.3, 0.09); fx.add(X('thump', 1.2, dur=0.2), S('fine2') + 1.7, 0.18); page(S('book1') + 0.5, 0.14, 0.9); fx.add(X('thud', 0.9, dur=0.4), S('book1') + 0.3, 0.14); [page(S('book2') + 0.3 + 0.45 * k, 0.12, 1.1) for k in range(3)]
fx.add(X('swish', 1.2), S('other2') + 0.4, 0.07); boing(S('other2') + 0.8, 0.025, 220, 0.35); clickon(S('case1') + 1.7, 0.12); clickon(S('case1') + 1.95, 0.12); [tock(S('case2') + 0.5 + 0.21 * k, 0.06, 1.5) for k in range(8)]; horn(S('case2') + 1.4, 0.014, 0.25); horn(S('case2') + 1.72, 0.014, 0.35); [tock(S('forty2') + 0.2 + 0.2 * k, 0.05, 1.5) for k in range(8)]; fx.add(X('squelch', 0.8, dur=0.4, hi=2500), S('stay1') + 0.5, 0.05); giggle(S('stay1') + 1.0, 5, 700, 0.02); ride(S('stay2'), e1('stay2'), 0.06)
# 4. yesterday: sounds that run backwards
def back(name, t, g, rate=1.0, dur=0.8, **k): fx.add(X(name, rate, dur=dur, fade=0.02, **k)[::-1], t, g)
back('doorclose', S('third1') + 0.2, 0.14, 1.1); back('bell', S('third2') + 0.2, 0.07, 0.8, 1.2); x = loop('rain', e1('rain') - S('rain') + 0.1, lo=700)[::-1]; bedb.add(x * env(len(x), [(0, 0), (0.15, 1), (len(x) / SR - 0.2, 1), (len(x) / SR, 0)]), S('rain'), 0.045); [back('drip1', S('rain') + 0.2 + 0.2 * k, 0.08, 1.0, 0.3) for k in range(10)]
[fx.add(X('snort2', 1.9, dur=0.2), S('dog1') + 0.2 + 0.35 * k, 0.09) for k in range(2)]; back('swish', S('dog1') + 0.7, 0.12, 1.0); feet(S('dog2') + 0.1, e1('dog2'), 0.19, 0.08); back('thud', S('dog2') + 0.9, 0.12, 1.2, 0.4); ticks(S('always'), S('saw1'), 0.6, 0.04); amb('wind', S('third1'), S('two'), 0.012, 0.5, hi=900); [back('step1', S('saw2') + 0.2 + 0.35 * k, 0.09, 1.1, 0.3) for k in range(5)]
feet(S('after1'), S('touch1') - 0.2, 0.18, 0.11); [back('step2', S('after2') + 0.09 + 0.3 * k, 0.09, 1.1, 0.3) for k in range(12)]; back('whoosh', S('after3') + 0.5, 0.10, 0.9, 1.4); fx.add(X('swish', 1.0), S('touch1') + 0.2, 0.06); [coo(S(n) + d, 0.022) for n, d in (('bench1', 0.4), ('bench2', 0.6), ('bench2', 1.8), ('husb1', 1.2), ('sat2', 0.4))]; fx.add(X('sails', 1.7, dur=0.4), S('sat1') + 0.6, 0.05); fx.add(X('paper', 1.4, dur=0.3), S('tick1') + 0.8, 0.11); fx.add(X('mattress', 1.3, dur=0.3), S('sat1') + 1.0, 0.07)
# 5. the town that falls up
ride(S('two'), S('fourth1') + 0.3, 0.045); fx.add(X('paper', 1.7, dur=0.4), S('half1') + 0.6, 0.07); fx.add(X('clay2', 1.5, dur=0.3), S('half2') + 0.5, 0.06); slide(S('float') + 0.4, 1.2, 380, 900, 0.016); [blub(S('float') + 0.5 + 0.3 * k, 0.05, 300 + 60 * k) for k in range(4)]; tele(S('fourth1') - 0.1, 0.16)
amb('wind', S('fourth1'), S('fell1'), 0.022, 0.3, hi=1300); water(S('fourth1'), e1('fourth2'), 0.014); fx.add(X('moo', 1.15, dur=1.0, fade=0.3), S('cows1') + 1.4, 0.10); fx.add(X('moo', 1.45, dur=0.8, fade=0.3), S('cows2') + 0.5, 0.09); fx.add(X('strain', 1.2, dur=0.6, fade=0.2), S('cows1') + 0.3, 0.06); boing(S('cows2') + 1.2, 0.022, 200, 0.5)
door(S('fell1') + 0.35, 0.24); amb('gale', S('fell1') + 0.4, S('caught1') + 0.5, 0.060, 0.25, hi=2600); fx.add(X('gasp', 1.3, dur=0.5), S('fell1') + 1.0, 0.08); scream(S('fell2') + 0.35, 0.9, 520, 0.030); fx.add(X('whoosh', 0.7), S('fell2') + 0.1, 0.20); fx.add(X('twang', 0.9, dur=0.8, fade=0.4), S('hold2') + 0.3, 0.12); fx.add(X('strain', 0.9, dur=0.8, fade=0.3), S('hold2') + 0.8, 0.10)
fx.add(X('twang', 0.7, dur=0.7, fade=0.3), w('pulled', 2), 0.14); ding(w('pulled', 2) + 0.06, 0.13); ding(S('pulled2') + 0.3, 0.09); brakes(S('caught1') + 0.05, 0.05, 0.4); boom(S('caught1') + 0.55, 0.36, 42, 1.6); fx.add(X('clash2' if False else 'thud2', 0.7, dur=0.8, fade=0.4), S('caught1') + 0.55, 0.26); fx.add(X('thump', 0.9, dur=0.3), S('caught2') + 0.12, 0.34); fx.add(X('swish', 0.9), S('caught2'), 0.12)
amb('wind', S('caught1') + 0.4, S('last1'), 0.020, 0.4, hi=1000); fx.add(X('sails', 1.6, dur=0.3), S('got2') + 0.3, 0.07); [boom(S('green2') + 0.2 + 0.75 * k + d, g, 50, 0.4) for k in range(5) for d, g in ((0, 0.10), (0.15, 0.06))]; ride(S('quiet'), S('last1') + 0.8, 0.04)
# 6. the last stop
brakes(S('last1') + 0.5, 0.022, 0.8); hiss(S('last1') + 1.9, 0.9, 0.02); amb('wind', S('last1') + 0.3, S('turn1'), 0.024, 0.6, hi=700); feet(S('last2'), e1('last2'), 0.42, 0.08); feet(S('fnt1'), e1('fnt1'), 0.40, 0.08); fx.add(X('drip2', 0.8, dur=0.6), S('fnt1') + 0.6, 0.07); fx.add(X('drip1', 0.7, dur=0.6), S('fnt3') + 0.5, 0.06); ticks(S('fnt2'), S('fnt3'), 1.0, 0.07); boom(S('ours') + 0.1, 0.34, 38, 2.2)
[tele(S(n) - 0.04, 0.09) for n in ('every1', 'every2', 'every3')]; [fx.add(X('paper', 0.9 + 0.1 * k, dur=0.5), S('posters1') + 0.3 + 0.8 * k, 0.06) for k in range(3)]; boom(S('r_me1') + 0.1, 0.34, 40, 2.0); fx.add(X('gasp', 1.2, dur=0.5), S('me2') + 0.1, 0.06); fx.add(X('olddoor', 0.8, dur=0.9, fade=0.4), S('win1') + 0.2, 0.05)
ride(S('sixty1'), S('sixty1') + 1.2, 0.05); clickon(S('sixty1') + 1.2, 0.13); hiss(S('sixty1') + 1.3, 0.8, 0.02); fx.add(X('swish', 1.0), S('cap1') + 0.75, 0.08); boing(S('cap2') + 0.35, 0.020, 330, 0.35); sob(S('came1') + 1.3, 3, 230, 0.018); fx.add(X('sails', 1.5, dur=0.4), S('came2') + 1.2, 0.07)
ride(S('sorry1'), S('pedals1'), 0.045); [fx.add(X('swish', 1.3), S('hand2') + 0.5, 0.06)]; fx.add(X('mattress', 1.5, dur=0.3), S('pedals1') + 0.3, 0.06); [boing(S('pedals2') + 0.4 + 0.42 * k, 0.018, 240 + 30 * k, 0.25) for k in range(4)]; ride(S('drove1'), S('drove4'), 0.09); [tele(S(n) - 0.03, 0.08) for n in ('drove2', 'drove3', 'drove5', 'drove6')]; [door(S(n) + 0.25, 0.10) for n in ('drove4', 'drove5', 'drove6')]; ride(S('night1'), e1('night2'), 0.05); amb('crickets', S('night1'), e1('night2'), 0.008, 0.3); amb('wind', S('why'), S('drive1'), 0.018, 0.4, hi=700); boom(S('r_ink4') + 0.1, 0.16, 46, 1.4)
# 7. Tuesday
ride(S('drive1'), S('fast1'), 0.06); clickon(S('drive1') + 0.2, 0.10); fx.add(X('paper', 1.4, dur=0.4), S('rem2') + 0.5, 0.12); ride(S('fast1'), S('street1') + 0.4, 0.15); horn(S('fast1') + 0.2, 0.03, 0.5); tele(S('fast2') - 0.05, 0.28); ticks(S('fast2'), S('thr1'), 0.13, 0.05); [tele(S(n) - 0.04, 0.13) for n in ('thr1', 'thr2', 'thr3', 'thr4')]; fx.add(X('moo', 1.3, dur=0.8, fade=0.3), S('thr1') + 0.7, 0.08); tele(S('street1') - 0.1, 0.22)
ride(S('street1') + 0.3, S('small1') + 0.6, 0.08); brakes(S('small1') - 0.3, 0.035, 0.8); amb('crickets', S('small1'), S('what1'), 0.011, 0.3); ride(S('what1'), S('irun1'), 0.040); ticks(S('what1'), S('pull'), 1.0, 0.045); [boom(S('eight1') + 0.3 + 0.9 * k + d, g, 50, 0.4) for k in range(4) for d, g in ((0, 0.08), (0.15, 0.05))]
PL = w('pull', 2) + 0.05; ding(PL, 0.17); fx.add(X('twang', 0.8, dur=0.6, fade=0.3), PL, 0.10); door(S('irun1') + 0.1, 0.22); feet(S('irun1'), S('grab1') - 0.05, 0.13, 0.16); fx.add(X('whoosh2', 1.0), S('irun3') + 0.4, 0.14); fx.add(X('thump', 0.8, dur=0.4), S('grab1') + 0.18, 0.40); boom(S('grab1') + 0.18, 0.26, 44, 1.4); slide(S('grab2') + 0.05, 0.9, 500, 1100, 0.012); fx.add(X('splat2', 1.6, dur=0.2), S('grab2') + 1.35, 0.08)
amb('crickets', S('grab2'), S('thirty1'), 0.010, 0.4); door(S('empty1') + 0.6, 0.18); ride(S('empty1') + 0.9, S('seat2') + 0.8, 0.06); boom(S('empty2') + 0.5, 0.18, 42, 1.8)
# 8. now
birds(S('thirty1'), S('hear1'), 0.005); blub(S('thirty3') + 0.7, 0.13, 90); boing(S('thirty3') + 1.1, 0.03, 260, 0.35); fx.add(X('paper', 1.4, dur=0.3), S('dream2') + 0.4, 0.09); ride(S('school1'), S('hear1'), 0.07); horn(S('school1') + 0.5, 0.022, 0.3); horn(S('school1') + 0.9, 0.022, 0.35); door(S('school2') + 0.2, 0.12); feet(S('school2') + 0.4, e1('school2') - 0.4, 0.17, 0.09)
amb('crickets', S('hear1'), D, 0.010, 0.4); ride(S('hear1') + 0.3, D, 0.055); brakes(S('hear2') + 1.0, 0.018, 0.7); fx.add(X('sails', 1.9, dur=0.3), S('waves1') + 0.6, 0.03); horn(end('know') + 0.12, 0.022, 0.16); horn(end('know') + 0.44, 0.022, 0.20)
# ---- music ----
main(0.05, S('took'), 0.36, 0.045, tr=-3, gp=0.018); pad(S('took'), S('stop1') + 0.2, (45, 52, 57, 60), 0.022, att=0.3); [mu.add(box(hz(n)), S('took') + 0.4 + 0.5 * k, 0.040) for k, n in enumerate((69, 72, 71, 64))]; sneak(S('stop1'), S('name1'), 0.30, 0.042, -3); pad(S('name1'), S('never') + 0.2, (44, 50, 56, 59), 0.024, att=0.4, rel=0.2); main(S('never') + 0.2, S('max1') - 0.1, 0.42, 0.040, tr=-3, gp=0.014)
main(S('max1'), S('soup1'), 0.19, 0.052, ins=toy, gp=0.013, bass=True); sneak(S('soup1'), S('fight1') - 0.05, 0.17, 0.052); chase(S('fight1'), S('fight2'), 0.17, 0.038); pad(S('fight2'), S('sock1') + 0.3, (41, 53, 56, 60), 0.024, att=0.3); [mu.add(soft(hz(n)), S('fight3') + 0.2 + 0.62 * k, 0.045) for k, n in enumerate((72, 68, 65, 64, 60))]
main(S('sock1') + 0.1, S('ink1'), 0.44, 0.050, ins=soft, gp=0.015); sneak(S('ink1'), S('driver1'), 0.24, 0.044); pad(S('driver1'), S('rules') + 0.2, (38, 45, 53, 57), 0.022, att=0.5); [mu.add(box(hz(n)), S('driver1') + 0.4 + 0.55 * k, 0.034) for k, n in enumerate((69, 74, 76, 77, 0, 76, 74, 71, 69, 0, 67, 72, 74, 76)) if n]; sneak(S('rules'), S('ask'), 0.23, 0.044, -5); main(S('ask'), S('point') + 0.4, 0.34, 0.034, gp=0.010); sneak(S('three'), S('tower1'), 0.20, 0.050)
chase(S('tower1'), S('clocks1'), 0.15, 0.050); pad(S('tower3'), S('clocks1'), (45, 51, 57, 60), 0.022, att=1.2, rel=0.1); [mu.add(box(hz(60 + 4 * k)), S('clocks1') + 0.1 * k, 0.035) for k in range(12)]; [mu.add(strg(hz(n), 1.6, 0.08, 0.9), S('morning1') + 0.05, 0.028) for n in (48, 55, 64, 67, 72)]
main(S('morning1') + 0.2, S('poster1'), 0.155, 0.056, tr=5, gp=0.015, bass=True); [mu.add(box(hz(n)), S('piano2') + 0.45 + 0.09 * k, 0.045) for k, n in enumerate((84, 88, 91))]; pad(S('poster1'), S('police1') + 0.1, (42, 48, 54, 57), 0.026, att=0.5, rel=0.1); chase(S('police1'), S('cried1') - 0.4, 0.125, 0.052, 2); main(S('cried1'), S('need1') + 1.0, 0.40, 0.046, ins=soft, gp=0.022, start=0); main(S('need1') + 0.2, S('second1') - 0.1, 0.24, 0.044, gp=0.018, start=16)
main(S('second1'), S('horse1'), 0.165, 0.056, ins=toy, tr=7, gp=0, bass=True); sneak(S('horse1'), S('book1'), 0.185, 0.054, 2); sneak(S('book1'), S('other1'), 0.22, 0.044, -1); pad(S('other1'), S('mine') + 0.2, (48, 55, 60, 64), 0.016, att=0.4); [mu.add(soft(hz(n)), S('mine') + 0.15 + 0.5 * k, 0.050) for k, n in enumerate((67, 72, 74, 76))]; sneak(S('case1'), S('case2'), 0.24, 0.044, -3); main(S('case2'), S('third1') - 0.1, 0.25, 0.048, ins=toy, gp=0.020)
main(S('third1') + 0.4, S('saw1') - 0.1, 0.30, 0.060, gp=0.016, tr=-2, rev=True); pad(S('saw1') - 0.2, S('after1') + 0.2, (43, 50, 55, 59, 62), 0.028, att=0.8); main(S('saw2'), S('after1'), 0.30, 0.050, gp=0, start=0); chase(S('after1'), S('touch1') - 0.1, 0.15, 0.046); main(S('after2'), S('touch1'), 0.36, 0.055, gp=0.014, rev=True); main(S('touch1') + 0.2, S('bench1'), 0.46, 0.046, ins=soft, gp=0.018, tr=-3)
WZ = [64, 0, 67, 72, 0, 71, 69, 0, 67, 64, 0, 0, 62, 0, 65, 69, 0, 67, 65, 0, 64, 60, 0, 0]
def waltz(a, b, u, g, gp=0.016):  # the old couple
    t = a; i = 0; CHW = [(48, 64, 67), (45, 60, 64), (41, 57, 60), (48, 64, 67), (43, 59, 65), (43, 59, 62), (41, 57, 60), (48, 64, 67)]
    while t < b - 0.05: n = WZ[i % 24]; n and mu.add(soft(hz(n + 5)), t, g); c = CHW[(i // 3) % 8]; i % 3 == 0 and mu.add(strg(hz(c[0]), min(3 * u + 0.3, b - t + 0.3), 0.15, 0.4), t, gp * 1.3); i % 3 and [mu.add(pz(hz(k), 0.35), t, g * 0.35) for k in c[1:]]; t += u; i += 1
waltz(S('bench1'), S('two') + 0.1, 0.34, 0.052)
main(S('two') + 0.2, S('half1'), 0.44, 0.042, gp=0.014, tr=-3); main(S('half1'), S('float') + 0.3, 0.30, 0.046, gp=0.016); INV = [72, 67, 65, 64, 0, 65, 67, 71, 72, 71, 67, 65, 67, 0, 74, 79]; main(S('float') + 0.4, S('fell1'), 0.17, 0.052, ins=toy, tr=7, gp=0.014, seq=INV, bass=True); chase(S('fell1') + 0.35, S('pulled1') + 0.2, 0.12, 0.056, 4); pad(S('hold1'), S('pulled1') + 0.5, (45, 51, 57, 63), 0.026, att=1.2, rel=0.1); pad(S('pulled2'), S('caught1') + 0.4, (43, 50, 57, 62), 0.024, att=0.2, rel=0.1)
pad(S('caught2') + 0.1, S('got2') + 0.2, (48, 55, 64, 67, 72), 0.026, att=0.3); main(S('got1') + 0.2, S('green1'), 0.36, 0.052, ins=soft, gp=0.020); pad(S('green1'), S('quiet') + 0.3, (41, 48, 56, 59), 0.026, att=0.8); [mu.add(box(hz(n)), S('green2') + 0.4 + 0.7 * k, 0.040) for k, n in enumerate((67, 72, 74, 75))]; pad(S('quiet') + 0.1, S('last1') + 0.4, (38, 45, 53, 56), 0.020, att=0.6)
pad(S('last1') + 0.4, S('ours') + 0.1, (33, 45, 52, 59), 0.022, att=1.2, rel=0.2); [mu.add(box(hz(n), 2.6), S('fnt1') + 0.2 + 0.95 * k, 0.034) for k, n in enumerate((67, 72, 74, 76, 74))]; pad(S('ours'), S('posters1') + 0.2, (36, 48, 55, 58, 63), 0.030, att=0.1); main(S('posters1') + 0.2, S('sixty1'), 0.62, 0.046, ins=soft, gp=0.016, tr=-3); pad(S('sixty1'), S('cap1') + 0.2, (38, 45, 53, 57), 0.020, att=0.8)
[mu.add(soft(hz(n)), S('cap1') + 0.5 + 0.62 * k, 0.040) for k, n in enumerate((67, 72, 74, 76))]; pad(S('cap2'), S('leo1') + 0.3, (41, 48, 57, 64), 0.020, att=1.0); pad(S('leo1') + 0.5, S('came2') + 0.3, (43, 50, 59, 62, 67), 0.026, att=1.2); main(S('came2'), S('sorry1') + 0.3, 0.42, 0.058, ins=soft, gp=0.030); main(S('sorry1') + 0.4, S('hand2'), 0.36, 0.036, gp=0.013); main(S('hand2'), S('drove1'), 0.24, 0.042, ins=toy, gp=0.012)
main(S('drove1'), S('night1'), 0.21, 0.050, gp=0.022, bass=True); main(S('night1'), S('why'), 0.42, 0.044, ins=soft, gp=0.018, tr=-3); pad(S('why'), S('ink3') + 0.2, (41, 48, 57, 60), 0.020, att=0.6); [mu.add(soft(hz(n)), S('angry') + 0.3 + 0.7 * k, 0.038) for k, n in enumerate((69, 67, 65, 64))]; pad(S('ink3'), S('drive1') + 0.2, (43, 50, 55, 59), 0.022, att=1.0); [mu.add(box(hz(n)), S('r_ink4') + 0.3 + 0.42 * k, 0.040) for k, n in enumerate((67, 72, 74, 76, 79))]
sneak(S('drive1'), S('used'), 0.24, 0.044); pad(S('used'), S('rem1') + 0.2, (41, 48, 56, 60), 0.022, att=0.3); [mu.add(box(hz(n)), S('rem2') + 0.25 + 0.1 * k, 0.040) for k, n in enumerate((67, 72, 76, 79, 84))]; pad(S('rem1'), S('fast1') + 0.1, (43, 50, 59, 62), 0.024, att=1.5, rel=0.1)
main(S('fast1'), S('street1') + 0.3, 0.17, 0.062, gp=0.030, bass=True); main(S('fast1'), S('street1'), 0.34, 0.034, ins=soft, gp=0, tr=12); [mu.add(brass(hz(n), 0.30), S('fast1') + 0.68 * k, 0.018) for k in range(int((S('street1') - S('fast1')) / 0.68)) for n in (60, 67)]; pad(S('street1') + 0.2, S('small1') + 0.4, (45, 52, 57, 64), 0.026, att=0.5); main(S('small1') + 0.1, S('what1'), 0.44, 0.048, gp=0.016)
pad(S('what1'), S('eight1') + 0.2, (45, 52, 57, 60), 0.020, att=0.8); [mu.add(soft(hz(n)), S('eight1') + 0.5 + 0.75 * k, 0.046) for k, n in enumerate((67, 72, 74, 76, 79))]; pad(S('eight1'), S('pull') + 0.6, (43, 50, 59, 65), 0.024, att=1.6, rel=0.05); chase(PL + 0.35, S('grab1') + 0.1, 0.11, 0.054, 3)
[mu.add(strg(hz(n), 3.4, 0.05, 1.6), S('grab1') + 0.18, 0.040) for n in (48, 55, 64, 67, 72, 76)]; main(S('grab1') + 0.2, S('empty1') + 0.4, 0.36, 0.064, ins=soft, gp=0.030); pad(S('empty1') + 0.3, S('thirty1') + 0.1, (41, 48, 57, 64), 0.026, att=0.8); [mu.add(box(hz(n), 2.6), S('empty2') + 0.6 + 0.8 * k, 0.040) for k, n in enumerate((67, 72, 74, 76, 0, 74, 72)) if n and S('empty2') + 0.6 + 0.8 * k < S('thirty1')]
main(S('thirty1'), S('hear1') - 0.1, 0.24, 0.048, gp=0.016, bass=True); main(S('hear1') + 0.2, S('know1') + 0.2, 0.46, 0.048, gp=0.018); pad(S('know1'), D + 0.3, (45, 52, 57, 64), 0.022, att=0.4, rel=0.3); [mu.add(box(hz(n)), S('know1') + 0.2 + 0.5 * k, 0.045) for k, n in enumerate((67, 72, 74, 76)) if S('know1') + 0.2 + 0.5 * k < D]
ir = r.normal(size=int(1.6 * SR)) * np.exp(-np.arange(int(1.6 * SR)) / SR * 4.2); ir /= np.sqrt((ir ** 2).sum()); mu.x = mu.x + 0.28 * fftconvolve(filt(mu.x, 200, 5000), ir)[:N]
if NOMU: mu.x[:] = 0
# ---- mix: the voice leads, everything else steps back a little under it ----
v, _ = sf.read(B + 'voice.wav'); v = np.pad(v, (0, max(0, N - len(v))))[:N]; v = filt(v, 70); sf.write(B + 'v.wav', v, SR)
def lufs(x):
    sf.write(B + 'tmp.wav', x, SR); o = subprocess.run(['ffmpeg', '-i', B + 'tmp.wav', '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True).stderr; q = o[o.rindex('Summary'):]; return float(q.split('I:')[1].split()[0]), float(q.split('Peak:')[1].split()[0])
v *= db(-17 - lufs(v)[0]); e = np.sqrt(np.convolve(v ** 2, np.ones(4800) / 4800, 'same')); duck = 1 - 0.42 * np.clip(e / 0.05, 0, 1); k = 7200; duck = np.convolve(duck, np.ones(k) / k, 'same')
bed = 1.5 * fx.x * (0.35 + 0.65 * duck) + 1.5 * bedb.x * duck + 1.55 * mu.x * duck
g = np.ones(len(v))  # no effect or note covers a word: under each word the rest stays at least 7 dB below the voice, with soft edges
for ws in json.load(open(B + 'timing.json'))['WT'].values():
    for w_, a_, b_ in ws:
        i_, j_ = int(a_ * SR), int(b_ * SR); q_ = lambda x: np.sqrt((x[i_:j_] ** 2).mean() + 1e-10); w0 = 0.447 * max(q_(v), 0.03) / q_(bed); g[max(0, i_ - 1200):j_ + 1200] = np.minimum(g[max(0, i_ - 1200):j_ + 1200], min(1, w0))
k = 2400; bed *= np.convolve(np.minimum(g, 1), np.ones(k) / k, 'same'); out = v + bed
for n, q in (('voice', v), ('effects', fx.x), ('air', bedb.x * .75)) + (() if NOMU else (('music', mu.x * .85),)): print(n, lufs(q))
f = int(0.10 * SR); out[-f:] *= np.linspace(1, 0, f); out *= db(-16 - lufs(out)[0]); pk = 0.84; h = np.abs(out) > 0.6; out[h] = np.sign(out[h]) * (0.6 + (pk - 0.6) * np.tanh((np.abs(out[h]) - 0.6) / (pk - 0.6))); print('mix', lufs(out), 'limited', h.mean()); sf.write(B + ('mix_nomusic.wav' if NOMU else 'mix.wav'), out, SR, subtype='PCM_24')
