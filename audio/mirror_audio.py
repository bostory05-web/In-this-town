#!/usr/bin/env python3
"""The Late Mirror: every note of the tune comes back one second later, softer (the late reflection). After the goodbye on the ice the echo is gone; with Dad behind the frame it comes back low and clumsy,
and one single note answers in the last second of the film. Writes build/epmirror/mix.wav. NOMUSIC=1 writes mix_nomusic.wav: voice, effects and air only, no notes and no pitched shimmers."""
import os, json, subprocess, numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt, fftconvolve
SR = 48000; B = 'build/epmirror/'; J = json.load(open(B + 'timing.json')); T = J['T']; WT = J['WT']; D = J['D']; N = int(D * SR) + 1; NOMU = os.environ.get('NOMUSIC') == '1'; r = np.random.default_rng(3)
at = lambda i: T[i][0]; end = lambda i: T[i][0] + T[i][1]; w = lambda i, n: WT[i][n][1]; hz = lambda n: 440 * 2 ** ((n - 69) / 12); db = lambda x: 10 ** (x / 20)
SH = {l.split('\t')[3].strip(): (float(l.split('\t')[0]), float(l.split('\t')[1])) for l in open('build/epmirror/shots.txt') if l[:1].isdigit()}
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
# 1. the mirror
fx.add(X('swish', 1.2), 0.02, 0.05); fx.add(X('swish', 1.3), 0.30, 0.06); fx.add(X('swish', 1.5), 1.26, 0.04); fx.add(X('swish', 1.2), 1.45, 0.06); fx.add(X('swish', 1.4), 2.45, 0.04)
[fx.add(X('swish', 1.6), S('you') + 0.08 + 0.2 * k, 0.05) for k in range(3)]; [fx.add(X('swish', 1.9), S('he') + 0.05 + 0.2 * k, 0.03) for k in range(4)]; [fx.add(X('scrape2', 2.4 + 0.2 * (k % 2), dur=0.12, fade=0.06, lo=1500), S('morn') + 0.1 + 0.16 * k, 0.07) for k in range(8)]
fx.add(X('gasp', 1.25, dur=0.5), S('right') + 0.05, 0.05); boom(S('first') + 0.12, 0.34, 40, 1.8); [mu.add(strg(hz(n), s1('right') - S('first'), 0.03, 0.5), S('first') + 0.1, 0.022) for n in (44, 50, 56, 59)]; [boom(S('right') + 0.1 + 0.42 * k + d, g, 52, 0.4) for k in range(3) for d, g in ((0, 0.08), (0.13, 0.05))]; fx.add(X('chaindrop', 2.2, dur=0.2), S('scared') + 0.78, 0.05)
feet(S('dad'), S('dad') + 0.45, 0.16, 0.10); tock(S('shy1') + 0.5, 0.05, 1.4); boing(S('shy2') + 0.35, 0.025, 240, 0.35)
# 2. he saves me
feet(S('school') + 0.05, s1('school'), 0.21, 0.11); feet(S('duck1'), S('duck1') + 0.6, 0.21, 0.10); birds(S('school'), s1('duck1'), 0.006); amb('wind', S('school'), s1('splat'), 0.012, 0.2, hi=900)
fx.add(X('swish', 1.0), S('duck2') + 0.32, 0.12); fx.add(X('swish', 0.9), S('duck3') + 0.12, 0.14); slide(S('duck3') + 0.1, 0.5, 1300, 500, 0.022); fx.add(X('whoosh', 0.8), S('cake') + 0.15, 0.13); fx.add(X('splat', 0.8, dur=0.8, fade=0.4), S('splat') + 0.3, 0.30); boom(S('splat') + 0.3, 0.25, 55, 0.8)
mur(S('lunch'), s1('noeat'), 0.035); fx.add(X('lid', 1.8, dur=0.2), S('spoon') + 0.05, 0.10); q = np.arange(int(1.2 * SR)) / SR; fx.add(sum(np.sin(2 * np.pi * f * q) * np.exp(-q * 4) for f in (2093, 3520, 5230)) * np.minimum(1, q * 900), S('spoon') + 0.12, 0.018); [fx.add(X('swish', 1.8), S('shook') + 0.1 + 0.19 * k, 0.05) for k in range(5)]; fx.add(X('clay', 1.3, dur=0.4), S('noeat') + 0.5, 0.12)
fx.add(X('slurp', 1.0, dur=0.6, fade=0.2), S('mayor') + 0.22, 0.13); blub(s1('mayor') - 0.12, 0.20, 90); blub(S('wc') + 0.10, 0.16, 75); amb('flush', S('wc') + 0.55, S('wc2') + 0.1, 0.05, 0.2); creak(S('wc2') + 0.08, 0.13); fx.add(X('paper', 1.4, dur=0.3), S('wc2') + 0.52, 0.10)
motor(S('bus'), s1('piano2'), 0.07); fx.add(X('boing' if False else 'chain', 1.6, dur=0.3), S('bus') + 0.05, 0.03); [tock(S('bald') + 0.08 + 0.16 * k, 0.05, 1.5) for k in range(4)]; boing(S('jump1') + 0.16, 0.06, 260, 0.4); boing(S('jump2') + 0.10, 0.045, 170, 0.5); fx.add(X('step2', 0.9, dur=0.3), S('jump2') + 0.80, 0.16)
slide(S('jump2') + 0.45, S('piano') + 0.18 - S('jump2') - 0.45, 1500, 420, 0.020); PI_ = S('piano') + 0.2; piano(PI_, 0.36); fx.add(X('crash', 0.9, dur=1.2, fade=0.5), PI_, 0.17); boom(PI_, 0.24, 42, 1.6); fx.add(X('debris1', 1.1, dur=1.0, fade=0.4), PI_ + 0.15, 0.12); [note(PI_ + 0.5 + 0.13 * k, n, 0.03, 0) for k, n in enumerate((84, 79, 87, 76))]; tock(S('piano2') + 0.42, 0.16, 1.5); note(S('piano2') + 0.44, 88, 0.05, 0)
# 3. the luckiest, and the price
fx.add(X('swish', 0.7), S('luck1') + 0.25, 0.10); fx.add(X('thud2', 0.8, dur=0.6), S('luck1') + 0.45, 0.30); boom(S('luck1') + 0.45, 0.2, 48, 0.9); mur(S('luck2'), s1('luck2'), 0.13); [fx.add(X('thump', 1.3 + 0.1 * k, dur=0.2), S('luck2') + 0.24 * k, 0.07) for k in range(4)]; fx.add(X('swish', 1.1), S('pale1') + 0.70, 0.10); fx.add(X('splat2', 1.3, dur=0.4), S('pale1') + 1.0, 0.13)
orb(S('pale2') + 0.35, 0.028, 1.1, -0.8); amb('crickets', S('wall1'), s1('stop2'), 0.010, 0.25); orb(S('wall2') + 0.05, 0.022, 1.2, -0.5)
# 4. the lake
amb('wind', S('lake1'), s1('late2'), 0.022, 0.4, hi=1100); [fx.add(X(f'step{1 + k % 4}', 1.4, dur=0.2, lo=300), S('lake1') + 0.3 * k, 0.09) for k in range(4)]; fx.add(X('scrape', 1.5, dur=0.4, lo=700), S('lake2') + 0.4, 0.05); crackle(S('lake2') + 1.3, 0.025, 1.9); [fx.add(X(f'step{1 + k % 4}', 1.35, dur=0.2, lo=250), S('ran1') + 0.17 * k, 0.12) for k in range(int((S('ran3') + 0.4 - S('ran1')) / 0.17))]; fx.add(X('scrape', 1.2, dur=0.4, lo=500), S('ran3') + 0.45, 0.08)
[knockice(S('bang1') + 0.05 + 0.26 * k, 0.12) for k in range(int((S('hear1') - S('bang1')) / 0.26))]; [knockice(S('hear1') + 0.1 + 0.3 * k, 0.07) for k in range(int((S('hear2') - S('hear1')) / 0.3))]; [boom(S('hear2') + 0.1 + 0.5 * k + d, g, 50, 0.4) for k in range(int((S('broke2') - S('hear2')) / 0.5)) for d, g in ((0, 0.10), (0.14, 0.06))]
BK = S('broke2') + 0.16; crackle(BK - 0.55, 0.10, 1.4); crackle(BK - 0.28, 0.12, 1.2); fx.add(X('crack1', 0.7, dur=0.8, fade=0.3), BK, 0.24); boom(BK, 0.36, 38, 2.0); splash(BK + 0.24, 0.30); fx.add(X('jarbreak', 0.8, dur=0.8, fade=0.4), BK + 0.3, 0.09)
crystals(S('bye') + 0.75, 18, 2.2, 0.018); orb(S('bye') + 0.9, 0.03, 1.8, 1.0)
# 5. somebody in my mirror
feet(S('empty1'), S('empty1') + 0.5, 0.24, 0.07); fx.add(X('mattress', 1.3, dur=0.4), S('sat') + 0.85, 0.06); amb('wind', S('same2'), s1('same2'), 0.030, 0.2, hi=900); [fx.add(X(f'step{1 + k % 4}', 1.3, dur=0.2), S('look') + 0.24 * k, 0.07) for k in range(5)]
creak(S('itwas') - 0.15, 0.08); [fx.add(X('swish', 1.5), S('itwas') + 0.42 + 0.22 * k, 0.05) for k in range(4)]; boing(S('pj2') + 0.1, 0.025, 200, 0.4); [fx.add(X('scrape2', 2.4 + 0.2 * (k % 2), dur=0.11, fade=0.05, lo=1500), S('pj3') + 0.45 + 0.13 * k, 0.07) for k in range(10)]; tock(S('pj1') + 0.62, 0.06, 0.7)
[fx.add(X('swish', 1.4 - 0.15 * (k % 2)), S('copy1') + 0.05 + 0.36 * k, 0.05) for k in range(6)]; [giggle(S('copy2') + 0.1, 6, 700, 0.026), giggle(S('onel') + 0.1, 5, 720, 0.024)]; fx.add(X('mattress', 1.6, dur=0.3), S('hug') + 0.05, 0.10)
feet(S('t1'), S('t1') + 0.5, 0.25, 0.06); fx.add(X('sails', 1.6, dur=0.3), S('any1') + 0.95, 0.04); [fx.add(X('swish', 1.6), S('any2') + 0.24 * k, 0.04) for k in range(4)]
# ---- music ----
tune(0.02, S('morn') - 0.02, 0.235, 0.052); [note(S('morn') + 0.24 * k, n, 0.04, 0) for k, n in enumerate((72, 71, 70, 68))]; pad(S('scared'), S('dad') + 0.1, (41, 48, 56, 60), 0.022, att=0.1); tune(S('dad'), S('school') - 0.1, 0.27, 0.044, 0.5, 0.013, -3)
sneak(S('school'), S('cake'), 0.17, 0.052); [mu.add(brass(hz(n), 0.45), S('cake') + 0.02, 0.018) for n in (60, 64, 70)]; [note(S('splat') + 0.38 + 0.1 * k, n, 0.04, 0) for k, n in enumerate((79, 84, 88))]; sneak(S('lunch'), S('mayor'), 0.19, 0.050, 2); sneak(S('mayor'), S('bus') - 0.05, 0.22, 0.050, -3); chase(S('bus'), S('piano') + 0.1, 0.135, 0.050, 2)
theme(S('luck1'), S('pale1') - 0.05, 0.15, 0.060, tr=5); tune(S('pale1'), S('wall1') - 0.05, 0.30, 0.046, 0.35, 0.016, -3); pad(S('wall1'), S('lake1') + 0.2, (45, 52, 57, 60), 0.018, att=0.4); [note(S('wall1') + 0.3 + 0.55 * k, n, 0.036, 0.25) for k, n in enumerate((72, 76, 79, 77, 76, 72, 71))]
tune(S('lake1') + 0.1, S('ran3') + 0.3, 0.215, 0.056, 0.45, 0.018, 2); pad(S('ran3') + 0.5, S('broke2') + 0.12, (33, 45, 51, 54), 0.026, att=0.6, rel=0.08); [mu.add(pz(hz(45 + (k % 2)), 0.25), S('bang1') + 0.26 * k, 0.045) for k in range(int((S('broke2') - S('bang1')) / 0.26))]
pad(S('smile') - 0.1, S('late1') + 0.3, (41, 48, 57, 60, 64), 0.030, att=0.5); pad(S('late1'), S('empty1') + 0.2, (45, 52, 57, 60), 0.028, att=0.4); [note(S('smile') + 0.2 + 0.46 * k, n, 0.050, 0 if k > 2 else 0.4, 2.8) for k, n in enumerate((72, 76, 79, 77, 76, 72, 74, 71, 72))]
[note(S('empty1') + 0.3 + 0.8 * k, n, 0.034, 0, 2.8) for k, n in enumerate((72, 76, 79))]; pad(S('sat'), S('look') + 0.1, (41, 48, 57, 60), 0.020, att=0.5); [note(S('sat') + 0.4 + 0.52 * k, n, 0.032, 0, 2.6) for k, n in enumerate((72, 76, 79, 77, 76, 72, 71))]; pad(S('look'), S('itwas') + 0.1, (43, 50, 55, 59, 62), 0.020, att=1.0, rel=0.1)
tune(S('itwas') + 0.34, S('hug'), 0.20, 0.054, 0, 0.020, 5, 0, 0.050); pad(S('hug') - 0.1, S('t1') + 0.4, (48, 55, 64, 67, 72), 0.030, att=0.2); [note(S('t1') + 0.2 + 0.42 * k, n, 0.040, 0, 2.6) for k, n in enumerate((72, 76, 79, 77, 76, 72, 74, 71, 72, 76, 79, 77)) if S('t1') + 0.2 + 0.42 * k < S('end')]; pad(S('t1') + 0.2, S('end') + 0.2, (45, 52, 57, 60, 64), 0.018, att=0.6)
pad(S('end'), D + 0.3, (43, 50, 55, 59, 62), 0.020, att=0.5, rel=0.25); note(w('anyway', 4), 84, 0.050, 0); note(D - 0.42, 96, 0.050, 0)
ir = r.normal(size=int(1.6 * SR)) * np.exp(-np.arange(int(1.6 * SR)) / SR * 4.2); ir /= np.sqrt((ir ** 2).sum()); mu.x = mu.x + 0.28 * fftconvolve(filt(mu.x, 200, 5000), ir)[:N]
if NOMU: mu.x[:] = 0
# ---- mix: the voice leads, everything else steps back a little under it ----
v, _ = sf.read(B + 'voice.wav'); v = np.pad(v, (0, max(0, N - len(v))))[:N]; v = filt(v, 70); sf.write(B + 'v.wav', v, SR)
def lufs(x):
    sf.write(B + 'tmp.wav', x, SR); o = subprocess.run(['ffmpeg', '-i', B + 'tmp.wav', '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True).stderr; q = o[o.rindex('Summary'):]; return float(q.split('I:')[1].split()[0]), float(q.split('Peak:')[1].split()[0])
v *= db(-17 - lufs(v)[0]); e = np.sqrt(np.convolve(v ** 2, np.ones(4800) / 4800, 'same')); duck = 1 - 0.42 * np.clip(e / 0.05, 0, 1); k = 7200; duck = np.convolve(duck, np.ones(k) / k, 'same')
out = v + 0.8 * fx.x * (0.35 + 0.65 * duck) + 1.15 * bedb.x * duck + 1.05 * mu.x * duck
for n, q in (('voice', v), ('effects', fx.x), ('air', bedb.x * .75)) + (() if NOMU else (('music', mu.x * .85),)): print(n, lufs(q))
f = int(0.10 * SR); out[-f:] *= np.linspace(1, 0, f); out *= db(-16 - lufs(out)[0]); pk = 0.84; h = np.abs(out) > 0.6; out[h] = np.sign(out[h]) * (0.6 + (pk - 0.6) * np.tanh((np.abs(out[h]) - 0.6) / (pk - 0.6))); print('mix', lufs(out), 'limited', h.mean()); sf.write(B + ('mix_nomusic.wav' if NOMU else 'mix.wav'), out, SR, subtype='PCM_24')
