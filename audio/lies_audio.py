#!/usr/bin/env python3
"""The Town With No Lies: Adam up front, real CC0 sounds on the actions (audio/sfx), a floor pops up with a rising note and back with a falling one. Writes build/eplies/aud/mix.wav."""
import json, subprocess, numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt, fftconvolve
SR = 48000; B = 'build/eplies/aud/'; J = json.load(open(B + 'timing.json')); T = J['T']; WT = J['WT']; D = J['D']; N = int(D * SR) + 1; r = np.random.default_rng(3)
at = lambda i: T[i][0]; end = lambda i: T[i][0] + T[i][1]; w = lambda i, n: WT[i][n][1]; hz = lambda n: 440 * 2 ** ((n - 69) / 12); db = lambda x: 10 ** (x / 20)
SH = {l.split('\t')[3].strip(): (float(l.split('\t')[0]), float(l.split('\t')[1])) for l in open('build/eplies/shots.txt') if l[:1].isdigit()}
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
# the rule
[grow(q, i) for i, q in enumerate((0.22, 0.62, 1.02, 1.42, 1.78))]; fx.add(X('flap', 1.6, dur=0.5, fade=0.3), 0.24, 0.14); [grow(S0('grow2') + 0.24 * i, i + 2, 0.75) for i in range(7)]; birds(0, 0.3)
fx.add(X('slurp', 1.1, dur=0.6, fade=0.2), S0('soup1') + 0.30, 0.16); fx.add(X('gasp', 1.0, dur=0.4), S0('soup2') + 0.05, 0.05); grow(S0('balc') + 0.12, 1, 1.2); fx.add(X('drip1', 0.8, dur=0.3), S0('pour') + 0.35, 0.2); fx.add(X('splat', 1.6, dur=0.3), S0('pour') + 0.42, 0.14); slide(S0('pour') + 0.45, 0.3, 700, 330, 0.02)
[grow(S0('mayor1') + d, i, 0.6) for i, d in enumerate((0.1, 0.4, 0.66))]; [grow(S0('mayor2') + d, i + 3, 0.8) for i, d in enumerate((0.02, 0.24, 0.46, 0.7))]; fx.add(X('flap', 1.0, dur=0.7, fade=0.4), S0('mayor2') + 0.5, 0.12)
# us
birds(S0('us1'), s1('honest2')); feet(S0('us1') + 0.05, S0('us1') + 0.45, 0.17, 0.13); shine(S0('us2') + 0.35, 0.02, (84, 88, 91)); fx.add(X('swish', 1.3), S0('honest1') + 0.5, 0.08)
fx.add(X('swish', 1.2), S0('up1') + 0.72, 0.08); boom(S0('up2') + 0.02, 0.32, 46, 1.4); fx.add(X('clay2', 1.8, dur=0.25), S0('up2') + 0.80, 0.18); [fx.add(X('swish', 1.6), S0('who1') + d, 0.05) for d in (0.25, 0.8)]; [fx.add(X('cork', 1.9, dur=0.2), S0('who2') + d, 0.12) for d in (0.02, 0.32, 0.62)]
feet(S0('lens') + 0.02, S0('lens') + 0.5, 0.17, 0.12); fx.add(X('cork', 0.9, dur=0.3), S0('lens') + 0.6, 0.2)
t = S0('nan1'); [fx.add(X('creaks', 1.3, t0=0.3 * k, dur=0.4, fade=0.2), t + 0.98 * k, 0.05) for k in range(3)]; [fx.add(X('clash5', 2.2, dur=0.08, lo=2500), t + 0.24 * k, 0.018) for k in range(10)]
grow(S0('chim') + 0.38, 3, 1.3); fx.add(X('grind', 1.4, dur=0.45, fade=0.2), S0('chim') + 0.36, 0.12); fx.add(X('flap', 1.3, dur=0.9, fade=0.4), S0('chim') + 0.42, 0.2)
fx.add(X('chew2', 1.2, dur=0.35), S0('cake') + 0.02, 0.12); fx.add(X('cork', 1.7, dur=0.2), S0('cake') + 0.28, 0.14); grow(S0('slide1') + 0.32, 4, 1.2); fx.add(X('zip', 1.0, dur=0.5), S0('slide1') + 0.34, 0.12); slide(S0('slide2'), 0.5, 980, 420, 0.045); fx.add(X('swish', 0.9), S0('slide2') + 0.02, 0.14); fx.add(X('squelch', 1.4, dur=0.3), S0('slide2') + 0.52, 0.12); fx.add(X('mattress', 1.2, dur=0.4), S0('slide2') + 0.52, 0.28)
fx.add(X('grunt', 1.7, dur=0.4), S0('dog1') + 0.6, 0.05); grow(S0('dog2') + 0.06, 2, 0.8); grow(S0('dog2') + 0.4, 4, 0.8)
# it keeps growing
amb('crickets', S0('night1'), s1('tower'), 0.05, 0.2); [grow(S0('night1') + d, i + 1, 0.8) for i, d in enumerate((0.35, 0.86, 1.32))]; [grow(S0('hall1') + d, i, 0.4) for i, d in enumerate((0.05, 0.2, 0.34, 0.48, 0.6))]; [grow(S0('tower') + d, i + 3, 0.8) for i, d in enumerate((0.1, 0.52))]
fx.add(X('doorclose', 1.0, dur=0.6), S0('home1') - 0.02, 0.12); fx.add(X('olddoor', 1.3, dur=0.5, fade=0.2), S0('home1') + 0.02, 0.10); feet(S0('home1') + 0.3, S0('home1') + 1.15, 0.27, 0.14); amb('crickets', S0('thump1'), s1('thump2'), 0.05, 0.2)
t = S0('thump2') + 0.1; thump(t, 0.75); fx.add(X('rumble', 1.0, dur=1.2, fade=0.6), t, 0.2); fx.add(X('rubble', 1.4, dur=0.8, fade=0.5), t + 0.15, 0.10); fx.add(X('creaks', 0.9, dur=0.9, fade=0.4), t + 0.2, 0.10)
# following
birds(S0('follow1'), s1('bench1'), 0.009); feet(S0('follow1') + 0.05, s1('follow1'), 0.33, 0.13); feet(S0('follow2') + 0.02, S0('follow2') + 1.0, 0.33, 0.12); [fx.add(X('paper', 1.8, dur=0.14, hi=4500), S0('follow2') + 0.1 * k, 0.07) for k in range(8)]; feet(S0('office') + 0.02, s1('office'), 0.33, 0.14); feet(S0('park1') + 0.02, S0('park1') + 0.75, 0.33, 0.10)
fx.add(X('plank2', 1.1, dur=0.35), S0('bench1') + 0.3, 0.12); [tick(S0('lapse') + 0.075 * k, 0.045, 2.2) for k in range(10)]; fx.add(X('swish', 0.7), S0('lapse'), 0.08); amb('wind', S0('fired1'), s1('fired2'), 0.02, 0.2, hi=900); thump(S0('fired1') + 0.63, 0.35); fx.add(X('doorshut', 1.0, dur=0.7), S0('fired1') + 0.58, 0.32)
# dinner
[fx.add(X('clash5', 1.8 + 0.2 * (k % 3), dur=0.12, lo=1800), S0('din1') + 0.12 + 0.21 * k, 0.022) for k in range(5)]; fx.add(X('creaks', 0.7, dur=1.6, fade=0.5), S0('din4') + 0.7, 0.07); t = S0('pea'); fx.add(X('jarroll', 1.6, dur=0.55, fade=0.1), t, 0.12); fx.add(X('rumble', 0.9, dur=0.7, fade=0.05), t, 0.22)
# the house jumps
t = S0('jump1'); thump(t + 0.05, 0.9); fx.add(X('clash2', 1.0, dur=0.9, fade=0.4, hi=6000), t + 0.08, 0.20); fx.add(X('clash4', 1.2, dur=0.6, fade=0.3), t + 0.3, 0.12); t = S0('jump2'); slide(t, 0.36, 300, 760, 0.03); thump(t + 0.42, 1.0); fx.add(X('crash', 0.9, dur=1.1, fade=0.5), t + 0.42, 0.26)
t = S0('crack') + 0.12; fx.add(X('cracks', 1.0, dur=0.9, fade=0.3), t, 0.4); fx.add(X('crack1', 0.9), t + 0.25, 0.3); fx.add(X('debris1', 1.1, dur=0.8, fade=0.4), t + 0.2, 0.12); amb('rumble', S0('jump1'), S0('scared'), 0.10, 0.3)
[grow(S0('rise') + 0.16 * i, i + 1, 0.8) for i in range(5)]; fx.add(X('whoosh', 1.0), S0('clouds') - 0.05, 0.28); fx.add(X('poof', 0.8), S0('clouds') + 0.05, 0.3); fx.add(X('flap', 1.1, dur=0.8, fade=0.4), S0('clouds') + 0.4, 0.10); amb('wind', S0('clouds'), s1('clouds'), 0.05, 0.15, hi=1500)
t = S0('fall'); fx.add(X('strain', 0.9, dur=1.5, fade=0.4), t + 0.1, 0.24); slide(t + 0.35, 1.1, 640, 210, 0.030); fx.add(X('creaks', 0.8, dur=1.3, fade=0.3), t + 0.2, 0.16); feet(S0('run') + 0.02, s1('run'), 0.085, 0.13); [fx.add(X('clash5', 1.0 + 0.2 * k, dur=0.5, fade=0.2), S0('run') + 0.2 + 0.27 * k, 0.07) for k in range(3)]; fx.add(X('strain', 0.7, dur=0.9, fade=0.4), S0('hold1') + 0.1, 0.12)
# the truth
shrink(S0('poof') + 0.62, 0, 1.4); fx.add(X('poof', 1.1), S0('poof') + 0.68, 0.26); [shrink(S0('truth2') + d, i + 1, 1.2) for i, d in enumerate((0.35, 0.72))]
shrink(S0('zip1') + 0.02, 2, 1.2); fx.add(X('zip', 1.2, dur=0.35), S0('zip1'), 0.2); shrink(S0('zip2') + 0.05, 3, 1.2); fx.add(X('grind', 1.6, dur=0.25), S0('zip2') + 0.04, 0.10); fx.add(X('thud', 1.3, dur=0.3), S0('yell1') + 0.55, 0.08); t = S0('rip') + 0.2; fx.add(X('paper', 0.55, dur=0.7, fade=0.2), t, 0.5); fx.add(X('scrape', 1.6, dur=0.55, fade=0.2, lo=900), t, 0.22)
fx.add(X('mattress', 1.1, dur=0.4), S0('dad3') + 0.3, 0.10); fx.add(X('mattress', 1.3, dur=0.4), S0('dad4') + 0.85, 0.08)
# down
[(shrink(S0('down1') + d, i, 1.1), fx.add(X('thud', 1.0 - 0.06 * i, dur=0.4), S0('down1') + d + 0.16, 0.24)) for i, d in enumerate((0.15, 0.42, 0.66, 0.88, 1.06))]; [shrink(S0('hall2') + 0.05 + 0.13 * i, i, 0.6) for i in range(8)]; feet(S0('hall2'), s1('hall2'), 0.13, 0.14)
t = S0('down2') + 0.46; shrink(t - 0.22, 5, 1.2); thump(t, 0.7); fx.add(X('debris2', 1.2, dur=0.7, fade=0.4), t + 0.05, 0.10); fx.add(X('mattress', 1.0), S0('sofa1') + 0.12, 0.34); [fx.add(X('mattress', 1.15 + 0.1 * i, dur=0.35), S0('sofa2') + 0.22 + 0.09 * i, 0.30) for i in range(5)]; fx.add(X('mattress', 1.6, dur=0.35), S0('sofa3') + 0.32, 0.3); fx.add(X('grunt', 1.9, dur=0.25), S0('sofa3') + 0.36, 0.05)
fx.add(X('creaks', 1.6, dur=0.4, fade=0.2), S0('foot') + 0.95, 0.07); fx.add(X('creaks', 0.6, dur=0.9, fade=0.4), S0('ceil') + 0.35, 0.05); birds(S0('home') + 0.5, D - 0.1, 0.012)
# ---- music: a bouncy tune for the lies that climbs a step with every floor, bare notes for Dad, the tune in full when everybody tells the truth ----
theme(0.0, S0('soup1') - 0.05, 0.2, 0.050); sneak(S0('soup1'), S0('us1') - 0.1, 0.2, 0.060); theme(S0('us1'), S0('up1') - 0.1, 0.27, 0.046); sneak(S0('up1'), S0('up2'), 0.24, 0.05, -3); pad(S0('up2'), S0('who1') + 0.1, (45, 51, 57, 60), 0.022, att=0.1)
sneak(S0('who1'), S0('nan1'), 0.19, 0.062, 0); sneak(S0('nan1'), S0('cake'), 0.19, 0.060, 2); sneak(S0('cake'), S0('dog1'), 0.18, 0.060, 4); sneak(S0('dog1'), S0('night1') - 0.05, 0.22, 0.055, 0)
theme(S0('night1'), S0('home1') - 0.1, 0.21, 0.042, tr=-3); pad(S0('home1'), S0('home2') + 0.6, (41, 53, 57, 60, 64), 0.020); pad(S0('home2') + 0.55, S0('thump1') + 0.2, (45, 52, 57, 60), 0.018); sneak(S0('thump1'), S0('thump2'), 0.3, 0.035, -5)
sneak(S0('follow1'), S0('office') + 0.6, 0.18, 0.058, -3); pad(S0('office') + 0.5, S0('bench1') + 0.2, (45, 57, 60, 64), 0.020); [mu.add(box(hz(n), 2.8), S0('bench1') + 0.2 + 0.45 * k, 0.040) for k, n in enumerate((76, 72, 74, 69, 72, 67))]; pad(S0('bench1'), S0('fired1') + 0.2, (41, 53, 57, 60), 0.022); pad(S0('fired1'), S0('din1') + 0.2, (45, 52, 57, 60, 64), 0.026, att=0.3)
theme(S0('din1'), S0('din2') - 0.1, 0.4, 0.030); pad(S0('din2'), S0('din4') + 0.3, (45, 52, 57), 0.016); pad(S0('din4'), S0('pea') + 0.5, (45, 51, 56), 0.022, att=0.5, rel=0.1)
def chase(a, b, u, g, tr=0):
    N_ = [45, 45, 57, 45, 48, 45, 56, 45]; t = a; i = 0
    while t < b: mu.add(pz(hz(N_[i % 8] + tr), 0.25), t, g); (i % 8 == 0 and mu.add(brass(hz(57 + tr), 0.35), t, g * 0.8)); (i % 8 == 4 and mu.add(brass(hz(60 + tr), 0.25), t, g * 0.7)); t += u; i += 1
chase(S0('jump1') + 0.1, S0('fall'), 0.125, 0.075); chase(S0('fall'), S0('hold1'), 0.115, 0.075, 1); pad(S0('hold1'), S0('scared') + 0.3, (45, 57, 60), 0.018); [mu.add(box(hz(n), 2.8), w('tr1', 8) + 0.5 * k, 0.036) for k, n in enumerate((76, 72))]
pad(S0('poof') + 0.66, S0('truth2') + 0.1, (41, 53, 57, 60, 64), 0.026, att=0.15); shine(S0('truth1') + 0.7, 0.034); theme(S0('truth2'), S0('dad1') - 0.1, 0.19, 0.050)
pad(S0('dad1'), S0('dad3') + 0.2, (45, 52, 57, 60), 0.020); [mu.add(box(hz(n), 2.8), w('da2', 2) + 0.55 * k, 0.036) for k, n in enumerate((72, 76, 74, 69))]; pad(S0('dad3'), S0('down1') + 0.2, (41, 53, 57, 60, 64), 0.028, att=0.4)
theme(S0('down1'), S0('sofa1') - 0.05, 0.19, 0.050); sneak(S0('sofa1'), S0('foot'), 0.22, 0.05); theme(S0('foot'), S0('looks') - 0.05, 0.25, 0.044); pad(S0('looks'), S0('fine') + 0.5, (43, 55, 59, 62), 0.022); pad(S0('fine') + 0.35, S0('ceil') + 0.1, (36, 48, 55, 60, 64, 67, 72), 0.036, att=0.2); shine(w('en3', 8) + 0.05, 0.036)
[mu.add(box(hz(n), 1.2), S0('ceil') + 0.35 + 0.36 * k, 0.026) for k, n in enumerate((71, 71, 71))]; t = w('en5', 1); pad(t, D, (36, 48, 55, 60, 64, 67), 0.030, att=0.15, rel=0.3); [mu.add(box(hz(n), 2.0), t + 0.1 * k, 0.045) for k, n in enumerate((79, 84, 88))]
ir = r.normal(size=int(1.6 * SR)) * np.exp(-np.arange(int(1.6 * SR)) / SR * 4.2); ir /= np.sqrt((ir ** 2).sum()); mu.x = mu.x + 0.28 * fftconvolve(filt(mu.x, 200, 5000), ir)[:N]
# ---- mix: the voice leads, everything else steps back a little under it ----
v, _ = sf.read(B + 'voice.wav'); v = np.pad(v, (0, max(0, N - len(v))))[:N]; v = filt(v, 70); sf.write(B + 'v.wav', v, SR)
def lufs(x):
    sf.write(B + 'tmp.wav', x, SR); o = subprocess.run(['ffmpeg', '-i', B + 'tmp.wav', '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True).stderr; q = o[o.rindex('Summary'):]; return float(q.split('I:')[1].split()[0]), float(q.split('Peak:')[1].split()[0])
v *= db(-17 - lufs(v)[0]); e = np.sqrt(np.convolve(v ** 2, np.ones(4800) / 4800, 'same')); duck = 1 - 0.42 * np.clip(e / 0.05, 0, 1); k = 7200; duck = np.convolve(duck, np.ones(k) / k, 'same')
out = v + 0.8 * fx.x * (0.35 + 0.65 * duck) + 1.15 * bedb.x * duck + 0.85 * mu.x * duck
for n, q in (('voice', v), ('effects', fx.x), ('air', bedb.x * .75), ('music', mu.x * .85)): print(n, lufs(q))
f = int(0.3 * SR); out[-f:] *= np.linspace(1, 0, f); out *= db(-16 - lufs(out)[0]); pk = 0.84; h = np.abs(out) > 0.6; out[h] = np.sign(out[h]) * (0.6 + (pk - 0.6) * np.tanh((np.abs(out[h]) - 0.6) / (pk - 0.6))); print('mix', lufs(out), 'limited', h.mean()); sf.write(B + 'mix.wav', out, SR, subtype='PCM_24')
