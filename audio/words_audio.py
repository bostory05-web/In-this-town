#!/usr/bin/env python3
"""The Last Words: Adam up front, real CC0 sounds on the actions (audio/sfx), a quiet music box. Writes build/epwords/aud/mix.wav."""
import json, subprocess, numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt, fftconvolve
SR = 48000; B = 'build/epwords/aud/'; J = json.load(open(B + 'timing.json')); T = J['T']; WT = J['WT']; D = J['D']; N = int(D * SR) + 1; r = np.random.default_rng(3)
at = lambda i: T[i][0]; end = lambda i: T[i][0] + T[i][1]; w = lambda i, n: WT[i][n][1]; hz = lambda n: 440 * 2 ** ((n - 69) / 12); db = lambda x: 10 ** (x / 20)
SH = {l.split('\t')[3].strip(): (float(l.split('\t')[0]), float(l.split('\t')[1])) for l in open('build/epwords/shots.txt') if l[:1].isdigit()}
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
# the rule
mur(0.05, s1('rule_badge') - 0.1, 0.10); words(0.1, 12, 0.2, 0.03); fx.add(X('cork', 1.7, dur=0.2), s0('rule_badge'), 0.12)
t = s0('rule_stop'); words(t, 3, 0.36, 0.05); fx.add(X('cork2', 0.7, dur=0.4), t + 0.76, 0.4); boom(t + 0.76, 0.4)
for i in range(3): fx.add(X('cork', 0.75, dur=0.15, hi=900), s0('rule_mute') + 0.12 + 0.62 * i, 0.22)
feet(s0('soup_order'), s0('soup_order') + 1.2, 0.3, 0.12); fx.add(X('clay', 1.2, dur=0.4), s0('soup_order') + 1.3, 0.15); t = w('rule3', 6) - 0.1; word(t, 0.10); fx.add(X('cork', 0.9), t, 0.3); boom(t, 0.35)
for i in range(2): fx.add(X('cork', 0.75, dur=0.15, hi=900), s0('soup_love') + 0.1 + 0.62 * i, 0.22)
feet(s0('soup_gone') + 0.05, s1('soup_gone'), 0.34, 0.17); fx.add(X('scrape', 1.2, dur=0.35, fade=0.1), s0('soup_gone') - 0.05, 0.10)
# grandma and me
words(s0('us_word') + 0.05, 5, 0.15, 0.03); words(s0('us_morn') + 0.1, 5, 0.18, 0.03); fx.add(X('mattress', 1.3, dur=0.4), s0('us_morn'), 0.12); amb('crickets', s0('us_night'), s1('us_night'), 0.05); fx.add(X('paper', 0.9, dur=0.35, hi=3000), s0('us_cheek') + 0.45, 0.08); amb('fire', s0('us_love'), s1('us_love'), 0.05); fx.add(X('clay', 1.4, dur=0.3), s0('us_love') + 0.8, 0.10); fx.add(X('swish', 1.3), s0('us_plan') + 0.3, 0.3)
# the parrot
feet(s0('par_buy'), s1('par_buy'), 0.22, 0.15); fx.add(X('flap', 1.6, dur=0.5, fade=0.2), s0('par_buy') + 0.1, 0.2)
def sq(t, g=0.05, k=1.0):
    n = int(0.17 * SR); q = np.arange(n) / SR; f = (1500 + 650 * np.sin(q * 34)) * k; z = np.sin(2 * np.pi * np.cumsum(f) / SR + 2.2 * np.sin(2 * np.pi * 95 * q)); fx.add(filt(z, 600, 5000) * np.sin(np.pi * q / q[-1]) ** 0.6, t, g)
t = s0('par_echo'); word(t + 0.1, 0.08); [sq(t + 0.62 + 0.17 * i, 0.06, 0.9 + 0.25 * r.random()) for i in range(8)]; [sq(s0('par_none') + 0.05 + 0.21 * i, 0.035, 0.85 + 0.3 * r.random()) for i in range(13)]
# the cow
fx.add(X('moo', 1.1, dur=1.4, fade=0.4), s0('cow_push') + 0.05, 0.28); feet(s0('cow_push'), s1('cow_push'), 0.16, 0.13); fx.add(X('splash2', 0.9), s0('cow_reveal'), 0.35); boom(s0('cow_reveal'), 0.35)
for i in range(4): fx.add(X('scrape2', 1.8, dur=0.16, fade=0.06, lo=700), s0('cow_wash') + 0.05 + 0.31 * i, 0.12)
fx.add(X('drip1'), s0('cow_faces') + 0.3, 0.3); fx.add(X('moo', 1.35, dur=0.6, fade=0.25), s0('cow_faces') + 0.5, 0.16); amb('flush', s0('cow_reveal'), s1('cow_faces'), 0.025, rate=0.7, hi=2500)
# the cannon
fx.add(X('ignite', 1.1, dur=0.9, fade=0.3), s0('can_in') + 0.45, 0.14); t = s0('can_boom'); fx.add(X('boomroll'), t, 0.6); fx.add(X('poof', 0.8), t, 0.4); boom(t, 0.85); slide(t + 0.12, 0.9, 520, 1300, 0.035); amb('wind', s0('can_sky'), s1('can_sky') - 0.05, 0.12); slide(s0('can_catch') - 0.12, 0.36, 1300, 420, 0.035)
t = s0('can_catch') + 0.26; fx.add(X('thump'), t, 0.5); fx.add(X('mattress', 0.9, dur=0.4), t, 0.3); boom(t, 0.4); fx.add(X('clay', 1.2, dur=0.4), s0('can_soup') + 0.1, 0.25); fx.add(X('poof', 1.6, dur=0.4), s0('can_soup') + 0.3, 0.08)
def ha(t, f0, n, g, dt=0.15):  # a soft cartoon chuckle
    for i in range(n):
        m = int(0.11 * SR); q = np.arange(m) / SR; f = f0 * (1.12 - 0.03 * i) * (1 - 0.9 * q); z = ((np.cumsum(f) / SR) % 1) * 2 - 1; z = filt(z, 500, 1600) + 0.2 * filt(r.normal(size=m), 1200, 4000); fx.add(z * np.sin(np.pi * q / q[-1]), t + i * dt, g)
ha(s0('win_laugh') + 0.55, 270, 6, 0.10); [ha(s0('win_town') + 0.04 * i, f, 8, 0.045, 0.145 + 0.012 * i) for i, f in enumerate((270, 380, 150, 170, 340))]
# night, winter, the empty chair
amb('crickets', s0('night_house'), s1('night_alone'), 0.06, 0.3); [fx.add(X(f'plank{1 + i % 2}', 1.1, dur=0.4), s0('night_go') + 0.1 + 0.42 * i, 0.16) for i in range(2)]; fx.add(X('olddoor', 1.1, dur=1.3, fade=0.4), s0('night_go') - 0.3, 0.14); fx.add(X('doorshut', 0.8, hi=1500), s0('night_alone') + 0.55, 0.22)
amb('wind', s0('win_snow'), s1('win_snow') + 0.2, 0.13, 0.5, hi=1500); amb('wind', s1('win_snow'), s1('win_nora'), 0.03, 0.3, hi=700); boom(w('wint2', 5), 0.4, 40, 2.4)
[fx.add(X(f'stepcave{1 + i % 2}', dur=0.5), s0('cel_stairs') + 0.1 + 0.42 * i, 0.22) for i in range(5)]; fx.add(X('drip2', 0.8), s0('cel_dark') + 0.5, 0.2)
# the jars
t = s0('jar_first'); [fx.add(X('lid', 1.5 + 0.12 * i, dur=0.25), t + 0.05 + 0.075 * i, 0.05) for i in range(10)]; [mu.add(box(hz(n), 2.4), t + 0.05 + 0.07 * i, 0.055) for i, n in enumerate((60, 64, 67, 72, 76, 79, 84, 88, 91, 96))]
fx.add(X('gasp', 1.35, dur=0.7), s0('jar_awe') + 0.05, 0.13); fx.add(X('jarroll', 1.1, dur=0.6, fade=0.2), s0('jar_mine'), 0.12); words(s0('save_say'), 15, 0.105, 0.03); lid(s0('save_shelf') + 0.1, 0.2); fx.add(X('clay2', 1.1, dur=0.5), s0('save_shelf') + 1.15, 0.25)
for n in ('re_par', 're_cow', 're_can', 'now_jars'): lid(s0(n) + 0.4); words(s0(n) + 0.45, 10, 0.075, 0.03)
word(w('re2', 2) - 0.1, 0.08); [sq(s0('re_morn') + 0.1 + 0.3 * i, 0.012) for i in range(6)]; fx.add(X('moo', 1.2, dur=0.8, fade=0.3), s0('re_nomore') + 0.15, 0.14); word(w('re4', 2) - 0.1, 0.08); fx.add(X('drip3'), s0('re_nomore') + 1.6, 0.15); fx.add(X('thump', 0.9), s0('re_catch') + 0.75, 0.3); fx.add(X('mattress', 0.9, dur=0.4), s0('re_catch') + 0.75, 0.2)
# the gift
[fx.add(X(f'stepcave{1 + i % 2}', dur=0.45), s0('gift_long') + 0.15 + 0.5 * i, 0.12) for i in range(4)]; t = s0('gift_out') + 0.35; fx.add(X('poof', 1.5, dur=0.5), t, 0.16); boom(t, 0.35, 40, 2.2); lid(s0('gift_more') + 0.8, 0.35); words(s0('gift_more') + 0.86, 30, 0.08, 0.025)
t = s0('gift_all'); [fx.add(X('lid', 1.4 + 0.1 * i, dur=0.25), t + 0.07 * i, 0.05) for i in range(12)]; boom(t, 0.4, 44, 2.4); words(t + 0.3, 18, 0.09, 0.02)
# years later
mur(s0('now_walk'), s1('now_walk'), 0.03); feet(s0('now_walk'), s1('now_walk'), 0.36, 0.13); fx.add(X('jarroll', 1.2, dur=0.4, fade=0.2), s0('now_last'), 0.10); lid(s0('now_open') + 0.22, 0.35); words(s0('now_open') + 0.28, 8, 0.07, 0.03); words(s0('last_say') + 0.02, 36, 0.06, 0.026)
theme(0.0, s0('rule_stop') + 0.7, 0.33, 0.045); sneak(s0('rule_mute'), s0('soup_order'), 0.2, 0.06); theme(s0('soup_order'), w('rule3', 6), 0.33, 0.045); pad(s0('soup_love'), s1('soup_gone') + 0.1, (45, 52, 57, 60), 0.022)
theme(s0('us_house'), s0('us_zero'), 0.36, 0.045); pad(s0('us_morn'), s0('us_love'), (41, 57, 60, 64), 0.018); pad(s0('us_love'), s0('us_plan'), (45, 52, 60, 64), 0.022); [mu.add(box(hz(n), 2.4), s0('us_love') + 0.4 + 0.5 * k, 0.04) for k, n in enumerate((76, 74, 72))]
sneak(s0('us_plan'), s0('par_buy'), 0.18, 0.07); sneak(s0('par_buy'), s0('par_flat'), 0.15, 0.065, 5); sneak(s0('cow_push'), s0('cow_reveal'), 0.15, 0.07, 3); sneak(s0('cow_wash'), s0('cow_faces') + 0.4, 0.2, 0.06, 3); sneak(s0('can_in'), s0('can_boom') - 0.1, 0.12, 0.07, 7); sneak(s0('can_soup') + 0.5, s1('can_soup'), 0.25, 0.05)
theme(s0('win_laugh') + 0.4, s0('night_house') - 0.2, 0.27, 0.055); theme(s0('night_house'), s0('night_alone') + 0.3, 0.45, 0.032); pad(s0('night_alone'), s0('win_snow') + 0.2, (45, 52, 57, 60), 0.018)
pad(s0('win_snow'), s0('win_chair') + 0.2, (43, 55, 58, 62), 0.018); [mu.add(box(hz(n), 2.8), s0('win_chair') + 0.2 + 0.75 * k, 0.035) for k, n in enumerate((76, 72))]; pad(s0('win_nora') - 0.1, s0('jar_first') + 0.1, (45, 52, 57, 60), 0.02)
pad(s0('jar_first'), s0('jar_name') + 0.3, (41, 53, 60, 65, 69), 0.03, att=0.5); pad(s0('jar_name'), s0('save_say') + 0.3, (43, 55, 62, 67, 71), 0.026); theme(s0('save_say'), s1('save_shelf'), 0.42, 0.04)
theme(s0('re_par'), s0('gift_long') - 0.1, 0.36, 0.042); pad(s0('gift_long'), s0('gift_cheek') + 0.3, (45, 57, 60, 64, 72), 0.028); pad(s0('gift_cheek'), s0('gift_cry') + 0.3, (41, 53, 60, 65, 69), 0.034); [mu.add(box(hz(n), 2.6), s0('gift_cheek') + 0.4 + 0.42 * k, 0.045) for k, n in enumerate((76, 79, 84, 83))]
pad(s0('gift_cry'), s0('gift_out') + 0.45, (45, 52, 57, 60), 0.03, rel=0.3)  # then quiet: the candle is out
pad(s0('gift_more') + 0.8, s0('gift_all') + 0.2, (43, 55, 59, 62, 67), 0.026, att=0.9); [mu.add(box(hz(n), 2.6), s0('gift_more') + 0.85 + 0.42 * k, 0.045) for k, n in enumerate((67, 72, 76, 74, 76, 79))]
pad(s0('gift_all'), s0('now_walk') + 0.4, (36, 48, 55, 60, 64, 67, 72), 0.042, att=0.3); [mu.add(box(hz(n), 2.6), s0('gift_all') + 0.09 * i, 0.055) for i, n in enumerate((60, 64, 67, 72, 76, 79, 84, 88))]
theme(s0('now_walk'), s0('now_last'), 0.36, 0.045); [mu.add(box(hz(n), 2.6), s0('now_last') + 0.2 + 0.55 * k, 0.04) for k, n in enumerate((76, 79, 84))]; theme(s0('now_open'), end('now6') - 0.15, 0.33, 0.055)
t = end('now6') - 0.05; [mu.add(box(hz(n), 3), t + 0.05 * k, 0.06) for k, n in enumerate((60, 67, 72, 76, 84))]; pad(t - 0.6, D, (48, 55, 64, 72), 0.022, att=0.4, rel=0.4)
ir = r.normal(size=int(1.6 * SR)) * np.exp(-np.arange(int(1.6 * SR)) / SR * 4.2); ir /= np.sqrt((ir ** 2).sum()); mu.x = mu.x + 0.28 * fftconvolve(filt(mu.x, 200, 5000), ir)[:N]
# ---- mix: the voice leads, everything else steps back a little under it ----
v, _ = sf.read(B + 'voice.wav'); v = np.pad(v, (0, max(0, N - len(v))))[:N]; v = filt(v, 70); sf.write(B + 'v.wav', v, SR)
def lufs(x):
    sf.write(B + 'tmp.wav', x, SR); o = subprocess.run(['ffmpeg', '-i', B + 'tmp.wav', '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True).stderr; q = o[o.rindex('Summary'):]; return float(q.split('I:')[1].split()[0]), float(q.split('Peak:')[1].split()[0])
v *= db(-17 - lufs(v)[0]); e = np.sqrt(np.convolve(v ** 2, np.ones(4800) / 4800, 'same')); duck = 1 - 0.42 * np.clip(e / 0.05, 0, 1); k = 7200; duck = np.convolve(duck, np.ones(k) / k, 'same')
out = v + 0.8 * fx.x * (0.35 + 0.65 * duck) + 1.15 * bedb.x * duck + 0.85 * mu.x * duck
for n, q in (('voice', v), ('effects', fx.x), ('air', bedb.x * .75), ('music', mu.x * .85)): print(n, lufs(q))
f = int(0.3 * SR); out[-f:] *= np.linspace(1, 0, f); out *= db(-16 - lufs(out)[0]); pk = 0.84; h = np.abs(out) > 0.6; out[h] = np.sign(out[h]) * (0.6 + (pk - 0.6) * np.tanh((np.abs(out[h]) - 0.6) / (pk - 0.6))); print('mix', lufs(out), 'limited', h.mean()); sf.write(B + 'mix.wav', out, SR, subtype='PCM_24')
