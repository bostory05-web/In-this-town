#!/usr/bin/env python3
"""The Town That Forgets: Adam up front, real CC0 sounds on the actions (audio/sfx), a quiet music box that forgets its tune. Writes build/epforgets/aud/mix.wav."""
import json, subprocess, numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt, fftconvolve
SR = 48000; B = 'build/epforgets/aud/'; J = json.load(open(B + 'timing.json')); T = J['T']; WT = J['WT']; D = J['D']; N = int(D * SR) + 1; r = np.random.default_rng(3)
at = lambda i: T[i][0]; end = lambda i: T[i][0] + T[i][1]; w = lambda i, n: WT[i][n][1]; hz = lambda n: 440 * 2 ** ((n - 69) / 12); db = lambda x: 10 ** (x / 20)
SH = {l.split('\t')[3].strip(): (float(l.split('\t')[0]), float(l.split('\t')[1])) for l in open('build/epforgets/shots.txt') if l[:1].isdigit()}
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
# the rule
amb('crickets', 0, s0('man_wave') - 0.1, 0.05, 0.3); orb(0.05, 0.05, 2.0); orb(s0('night_bed') + 0.05, 0.05, 1.8); boom(w('rule1', 7) - 0.05, 0.28, 44, 2.0)
amb('wind', s0('man_wave'), s1('man_wait'), 0.02, 0.3, hi=900); fx.add(X('cork', 1.6, dur=0.25), s0('man_wave') + 0.35, 0.2); fx.add(X('thud', 1.2, dur=0.35), s0('man_knee') + 0.42, 0.2); fx.add(X('lid', 1.6, dur=0.25), s0('man_ask') + 0.02, 0.18); shine(s0('man_ask') + 0.1, 0.022, (84, 88, 91)); fx.add(X('swish', 1.4), s0('man_wait') + 0.1, 0.12)
# the system
scrib(s0('sys_write') + 0.05, 1.35, 0.12)
for n in ('sys_teach', 'sys_mail', 'sys_good', 'sys_bad'): tick(s0(n) + 0.12); fx.add(X('swish', 1.5), s0(n) - 0.05, 0.10)
fx.add(X('thunder2', 1.0, dur=1.6, fade=0.7), s0('sys_bad') + 0.02, 0.28); q = np.arange(int(1.05 * SR)) / SR; fx.add(filt(((q * 310 * (1 + 0.12 * np.sin(q * 5))) % 1) * 2 - 1, 500, 3500) * env(len(q), [(0, 0), (0.08, 1), (0.95, 1), (1.05, 0)]), s0('sys_bad') + 0.15, 0.035)
[tick(s0('sys_walls') + 0.15 + 0.17 * i, 0.05, 1.3 + 0.1 * (i % 4)) for i in range(7)]
# the strange woman
feet(s0('mom_enter') + 0.05, s1('mom_enter'), 0.36, 0.09); sizz(s0('mom_woman'), s0('mom_who'), 0.05); sizz(s0('mom_who'), s1('mom_new'), 0.02); t = s0('mom_flip'); fx.add(X('swish', 1.1), t + 0.24, 0.25); slide(t + 0.32, 0.62, 520, 980, 0.012); fx.add(X('splat', 1.5, dur=0.3), t + 1.13, 0.18)
fx.add(X('cork', 1.5, dur=0.25), w('mom3', 2) - 0.05, 0.22); fx.add(X('swish', 1.2), s0('mom_smile'), 0.1); fx.add(X('clay2', 1.3, dur=0.4), s0('mom_new') + 0.05, 0.14)
feet(s0('kn_stair') + 0.1, s1('kn_stair'), 0.42, 0.13); creak(s0('kn_creak') + 0.12, 0.5)
for i in range(6): pop(s0('kn_berry') + 0.86 + 0.035 * i, 0.06, 1.9 + 0.12 * i)
fx.add(X('cork', 1.7, dur=0.25), w('cl3', 2), 0.2); boom(s0('kn_shock') + 0.02, 0.4); fx.add(X('gasp', 1.5, dur=0.5), s0('kn_shock') + 0.08, 0.09)
# upstairs
feet(s0('up_run') + 0.02, s1('up_run'), 0.15, 0.2); feet(s0('up_check'), s1('up_check'), 0.2, 0.12); [tick(s0('up_check') + 0.1 + 0.26 * i, 0.10) for i in range(5)]
boom(s0('up_none') + 0.02, 0.3, 40, 1.4); fx.add(X('grind', 1.2, dur=1.15, fade=0.25, hi=2400), s0('up_pull') + 0.25, 0.22); fx.add(X('scrape', 0.8, dur=1.0, fade=0.2), s0('up_pull') + 0.3, 0.16); fx.add(X('gasp', 1.4, dur=0.6), s0('up_line') + 0.1, 0.08); boom(w('up5', 4) - 0.02, 0.45, 42, 2.2)
fx.add(X('swish', 0.9), s0('fo_two') - 0.02, 0.08); [tick(s0('fo_wall') + 0.02 + 0.075 * i, 0.16 * (1 - i / 30), 1.0 + 0.5 * r.random()) for i in range(22)]; fx.add(X('flap', 1.0, dur=0.9, fade=0.4), s0('fo_wall'), 0.2); boom(s0('fo_wall') + 0.02, 0.55, 40, 2.4)
for n in ('fo_m1', 'fo_m2', 'fo_m3', 'fo_m4'): fx.add(X('swish', 1.3), s0(n) - 0.06, 0.12)
# Mom?
[creak(s0('dn_go') + 0.12, 0.12)]; feet(s0('dn_go') + 0.1, s1('dn_go'), 0.34, 0.12); t = s0('dn_pan'); fx.add(X('clash2', 0.75, dur=1.2, fade=0.5, hi=4500), t + 0.0, 0.30); fx.add(X('thud2', 1.1), t, 0.3); fx.add(X('clash4', 0.9, dur=0.5, fade=0.3, hi=4000), t + 0.27, 0.09); fx.add(X('splat', 1.3, dur=0.3), t + 0.45, 0.16)
fx.add(X('mattress', 1.4, dur=0.35), s0('dn_used') + 0.02, 0.10); fx.add(X('clay2', 1.2, dur=0.4), s0('dn_just') + 0.05, 0.12)
amb('crickets', s0('wh_orb'), s1('wh_town'), 0.05, 0.2); orb(s0('wh_orb') + 0.02, 0.06, 2.4)
# the arm
fx.add(X('paper', 0.7, dur=0.6, hi=2200), s0('ar_roll') + 0.25, 0.14); fx.add(X('swish', 1.0), s0('ar_dawn') - 0.05, 0.08); fx.add(X('swish', 1.0), s0('ar_cook') - 0.03, 0.16); fx.add(X('clash4', 1.5, dur=0.4, fade=0.3, hi=5000), s0('ar_cook') + 0.5, 0.08)
amb('crickets', s0('en_night'), s1('en_write'), 0.05, 0.3); scrib(s0('en_write') + 0.05, 1.0, 0.11)
feet(s0('en_enter') + 0.05, s1('en_enter'), 0.36, 0.09); sizz(s0('en_woman'), s1('en_woman'), 0.045); fx.add(X('clay2', 1.3, dur=0.4), s0('en_new') + 0.05, 0.12); fx.add(X('paper', 0.8, dur=0.4, hi=2500), s0('en_look') + 0.08, 0.13); fx.add(X('mattress', 1.3, dur=0.4), s0('en_hug') + 0.05, 0.1)
# ---- music: one tune; the town keeps taking notes out of it, and gives them back at the end ----
theme(0.0, s0('man_wave') - 0.1, 0.42, 0.040); sneak(s0('man_wave'), s0('man_ask'), 0.2, 0.06); pad(s0('man_ask'), s0('man_think') + 0.1, (41, 57, 60, 65), 0.02, att=0.3); sneak(s0('man_think'), s0('sys_room') - 0.1, 0.24, 0.055, 5)
theme(s0('sys_room'), s0('sys_bad'), 0.21, 0.050, start=0); [mu.add(brass(hz(n), 0.3), s0('sys_bad') + 0.05 + 0.22 * k, 0.07) for k, n in enumerate((48, 47, 46, 45))]; theme(s0('sys_walls'), s0('mom_enter') - 0.15, 0.25, 0.050)
pad(s0('mom_enter'), s0('mom_flip') + 0.2, (45, 57, 60, 64), 0.020); sneak(s0('mom_flip'), s0('mom_smile'), 0.26, 0.055, -3); theme(s0('mom_smile'), s0('kn_stair') - 0.1, 0.38, 0.042)
sneak(s0('kn_stair'), s0('kn_shock'), 0.19, 0.06, -3); pad(s0('kn_shock'), s0('up_run') + 0.1, (45, 51, 57, 60), 0.026, att=0.1); sneak(s0('up_run'), s0('up_none'), 0.12, 0.065, 0); sneak(s0('up_pull'), s0('up_line') - 0.1, 0.2, 0.045, -5)
pad(s0('up_line'), s0('up_mom') + 0.2, (45, 52, 57), 0.018); pad(s0('up_mom'), s0('fo_wall') + 0.1, (41, 53, 57, 60, 64), 0.022); [mu.add(box(hz(n), 2.6), t, 0.045) for t, n in ((w('up5', 4), 76), (w('up5', 4) + 0.4, 79), (w('fo1', 4), 76), (w('fo1', 4) + 0.35, 79), (w('fo2', 4), 76), (w('fo2', 4) + 0.35, 79), (w('fo2', 4) + 0.7, 84))]
pad(s0('fo_wall'), s0('fo_m1') + 0.2, (36, 48, 55, 60, 64, 67), 0.042, att=0.15); [mu.add(box(hz(n), 2.6), s0('fo_wall') + 0.05 + 0.08 * i, 0.05) for i, n in enumerate((60, 64, 67, 72, 76, 79, 84, 88))]; theme(s0('fo_m1'), s0('fo_sam'), 0.25, 0.048); pad(s0('fo_sam'), s0('dn_mom') + 0.4, (45, 57, 60, 64), 0.022)
[mu.add(box(hz(n), 2.8), w('dn1', 6) + 0.42 * k, 0.04) for k, n in enumerate((76, 74))]  # then silence for the pan
pad(s0('dn_why') + 0.3, s0('dn_cry') + 0.2, (41, 53, 57, 60, 64), 0.022); pad(s0('dn_cry'), s0('dn_just') + 0.2, (45, 52, 57, 60), 0.022); theme(s0('dn_just'), s0('wh_ask') - 0.1, 0.40, 0.044)
pad(s0('wh_ask'), s0('wh_say') + 0.2, (43, 55, 59, 62), 0.020); pad(s0('wh_say'), s0('st_stop') + 0.1, (41, 53, 57, 60, 64, 69), 0.030); [mu.add(box(hz(n), 2.8), s0('wh_orb') + 0.1 + 0.42 * k, 0.045) for k, n in enumerate((76, 79, 84, 83, 79))]
pad(s0('st_ask') + 0.4, s0('ar_roll') + 0.3, (45, 52, 57, 60), 0.018); pad(s0('ar_roll'), s0('ar_boy') + 0.2, (41, 53, 57, 60), 0.024)
pad(s0('ar_boy'), s0('ar_yours') + 0.2, (45, 57, 60, 64, 69), 0.030, att=0.4); pad(s0('ar_yours'), s0('ar_likes') + 0.2, (43, 55, 62, 67, 71), 0.034, att=0.3); pad(s0('ar_likes'), s0('en_night') + 0.1, (36, 48, 55, 60, 64, 67, 72), 0.040, att=0.2); [mu.add(box(hz(n), 2.6), t, 0.05) for t, n in ((s0('ar_boy') + 0.1, 72), (s0('ar_boy') + 0.6, 76), (s0('ar_yours') + 0.15, 79), (s0('ar_yours') + 0.6, 83), (s0('ar_likes') + 0.15, 84), (s0('ar_likes') + 0.5, 88), (s0('ar_cook') + 0.3, 84), (s0('ar_cook') + 0.7, 79))]
theme(s0('en_night'), s1('en_write') - 0.2, 0.42, 0.034); pad(s0('en_enter'), s0('en_new') + 0.2, (45, 57, 60, 64), 0.018); theme(s0('en_new'), s0('en_look') - 0.05, 0.38, 0.036)
boom(s0('en_arm') + 0.02, 0.3, 44, 1.8); pad(s0('en_arm'), s0('en_mom') + 0.1, (43, 55, 59, 62, 67), 0.030, att=0.3); [mu.add(box(hz(n), 2.6), s0('en_arm') + 0.05 + 0.3 * k, 0.048) for k, n in enumerate((72, 76, 79))]
t = w('en5', 4); pad(t - 0.1, D, (36, 48, 55, 60, 64, 67, 72), 0.040, att=0.25, rel=0.35); [mu.add(box(hz(n), 3), t + 0.05 + 0.14 * k, 0.055) for k, n in enumerate((76, 79, 84, 88, 91))]
ir = r.normal(size=int(1.6 * SR)) * np.exp(-np.arange(int(1.6 * SR)) / SR * 4.2); ir /= np.sqrt((ir ** 2).sum()); mu.x = mu.x + 0.28 * fftconvolve(filt(mu.x, 200, 5000), ir)[:N]
# ---- mix: the voice leads, everything else steps back a little under it ----
v, _ = sf.read(B + 'voice.wav'); v = np.pad(v, (0, max(0, N - len(v))))[:N]; v = filt(v, 70); sf.write(B + 'v.wav', v, SR)
def lufs(x):
    sf.write(B + 'tmp.wav', x, SR); o = subprocess.run(['ffmpeg', '-i', B + 'tmp.wav', '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True).stderr; q = o[o.rindex('Summary'):]; return float(q.split('I:')[1].split()[0]), float(q.split('Peak:')[1].split()[0])
v *= db(-17 - lufs(v)[0]); e = np.sqrt(np.convolve(v ** 2, np.ones(4800) / 4800, 'same')); duck = 1 - 0.42 * np.clip(e / 0.05, 0, 1); k = 7200; duck = np.convolve(duck, np.ones(k) / k, 'same')
out = v + 1.0 * fx.x * (0.35 + 0.65 * duck) + 1.15 * bedb.x * duck + 0.85 * mu.x * duck
for n, q in (('voice', v), ('effects', fx.x), ('air', bedb.x * .75), ('music', mu.x * .85)): print(n, lufs(q))
f = int(0.3 * SR); out[-f:] *= np.linspace(1, 0, f); out *= db(-16 - lufs(out)[0]); pk = 0.84; h = np.abs(out) > 0.6; out[h] = np.sign(out[h]) * (0.6 + (pk - 0.6) * np.tanh((np.abs(out[h]) - 0.6) / (pk - 0.6))); print('mix', lufs(out), 'limited', h.mean()); sf.write(B + 'mix.wav', out, SR, subtype='PCM_24')
