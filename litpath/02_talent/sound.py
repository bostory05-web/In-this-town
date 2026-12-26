#!/usr/bin/env python3
"""Sound of "Talent vs Hard Work", all made here with numpy: a crowd of 60 voices that cheers and laughs, running feet, a score that changes with every age. python sound.py <events.json> <out.wav>"""
import json, sys, subprocess, numpy as np
from scipy import signal
import scipy.io.wavfile as wf
SR = 48000; DUR = 36.0; N = int(DUR * SR); R = np.random.default_rng(5); EV = json.load(open(sys.argv[1]))
T = lambda d: np.arange(int(d * SR)) / SR
hz = lambda m: 440 * 2 ** ((np.asarray(m) - 69) / 12)
def F(x, f, k='low', o=2): return signal.sosfilt(signal.butter(o, f, k, fs=SR, output='sos'), x, axis=0)
noise = lambda d: R.standard_normal(int(d * SR))
ex = lambda d, k: np.exp(-T(d) * k)
def edge(x, a=.003, r=.03): n = len(x); t = np.arange(n) / SR; e = np.clip(t / a, 0, 1) * np.clip((n / SR - t) / r, 0, 1); return x * (e if x.ndim == 1 else e[:, None])
class Bus:
    def __init__(s): s.d = np.zeros((N + 6 * SR, 2)); s.w = np.zeros((N + 6 * SR, 2))
    def add(s, t, x, g=1., pan=0., wet=.12):
        if x.ndim == 1: a = (np.clip(pan, -1, 1) + 1) * np.pi / 4; x = np.stack([x * np.cos(a), x * np.sin(a)], 1) * 1.2
        i = int(t * SR); x = x[max(0, -i):]; i = max(i, 0); x = x[:max(0, len(s.d) - i)]; s.d[i:i + len(x)] += x * g; s.w[i:i + len(x)] += x * g * wet
fx, mu, cr = Bus(), Bus(), Bus()
# ---- the crowd: single voices through mouth shapes
VOW = {'a': (800, 1250, 2600), 'e': (520, 1850, 2500), 'o': (480, 860, 2450)}
def voice(d, f, v='a', br=.25):
    t = T(d); p = np.cumsum(f * np.ones(len(t))) / SR; s = 2 * (p % 1) - 1 + br * R.standard_normal(len(t)); o = 0
    for c, g in zip(VOW[v], (1, .6, .25)): c *= R.uniform(.93, 1.12); o = o + F(s, [c * .86, c * 1.16], 'band', 1) * g
    return o
def cheer(d, n=26, up=1.):
    o = np.zeros((int(d * SR), 2))
    for i in range(n):
        L = d * R.uniform(.45, .95); t0 = R.uniform(0, .18) * d if i % 3 else R.uniform(0, d - L); t = T(L); f0 = R.uniform(170, 420) if i % 2 else R.uniform(110, 210); f = f0 * (1 + .22 * up * np.sin(np.pi * np.clip(t / L, 0, 1)) + .012 * np.sin(2 * np.pi * R.uniform(4, 7) * t)); x = voice(L, f, 'aeo'[i % 3]) * np.sin(np.pi * t / L) ** .6; a = R.uniform(0, np.pi / 2); j = int(t0 * SR); x = x[:len(o) - j]; o[j:j + len(x), 0] += x * np.cos(a); o[j:j + len(x), 1] += x * np.sin(a)
    return o / np.sqrt(n) + np.stack([F(noise(d), [900, 3800], 'band', 1), F(noise(d), [900, 3800], 'band', 1)], 1)[:len(o)] * (np.sin(np.pi * T(d) / d) ** .7)[:, None] * .22
def laugh(d, n=12):
    o = np.zeros((int(d * SR), 2))
    for i in range(n):
        t = T(d); r = R.uniform(4.6, 6.2); ph = R.random(); k = (t * r + ph) % 1; f = R.uniform(230, 460) * (1.12 - .22 * t / d) * (1 + .10 * (1 - k)); x = voice(d, f, 'a' if i % 3 else 'e', .5) * np.exp(-k * 4.5) * np.clip(k / .06, 0, 1) * np.clip(t / R.uniform(.05, .4), 0, 1) * np.clip((d - t) / .5, 0, 1); a = R.uniform(0, np.pi / 2); o[:, 0] += x * np.cos(a); o[:, 1] += x * np.sin(a)
    return o / np.sqrt(n)
bed = cheer(6.0, 44, .15); bed /= np.sqrt((bed ** 2).mean()); L6 = len(bed); fade = int(1.5 * SR); w = np.linspace(0, 1, fade)[:, None]; loop = bed[:L6 - fade].copy(); loop[:fade] = loop[:fade] * np.sqrt(w) + bed[L6 - fade:] * np.sqrt(1 - w); full = np.tile(loop, (int(DUR * SR / len(loop)) + 2, 1))[:N]
tt = np.arange(N) / SR; lvl = np.interp(tt, [0, 2, 3.4, 4, 5.9, 6, 8, 11.35, 11.5, 20.4, 20.5, 25.6, 25.8, 26.65, 26.78, 28, 30.4, 30.55, 33.4, 33.5, 35.4, 36], [.75, .5, .4, .8, .9, .55, 1, .8, 0, 0, 1, 1.2, .25, .2, 1.5, 1, .7, .08, .08, 1.3, 1.1, .5]); cr.d[:N] += full * lvl[:, None] * .042
# ---- effects
def thud(f0=130, f1=45, d=.35, k=22): t = T(d); f = f1 + (f0 - f1) * np.exp(-t * k); return edge(np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 9) + F(noise(d), 1200) * np.exp(-t * 48) * .9)
def whoosh(d, lo, hi, pk=.5):
    x = np.stack([noise(d), noise(d)], 1); t = T(d) / d; o = np.zeros_like(x); fs = np.geomspace(lo, hi, 8)
    for i, f in enumerate(fs): o += F(x, [f * .75, f * 1.3], 'band', 1) * np.exp(-((t * 7 - i) / 1.4) ** 2)[:, None]
    return o * (np.minimum(t / pk, (1 - t) / (1 - pk)).clip(0, 1) ** 1.5)[:, None]
def boing(a, b, d): t = T(d); f = a * (b / a) ** (t / d); return edge(np.sin(2 * np.pi * np.cumsum(f * (1 + .05 * np.sin(2 * np.pi * 24 * t))) / SR) * np.exp(-t * 5), .004, .05)
def clank(): t = T(.55); return edge(sum(np.sin(2 * np.pi * f * t) * np.exp(-t * k) * g for f, k, g in ((523, 9, .5), (1187, 13, .5), (1930, 17, .35), (2870, 22, .3), (4120, 30, .2))) + F(noise(.55), [600, 5000], 'band') * np.exp(-t * 34) * 1.1 + thud(150, 60, .55) * .8)
def ping(m, d=1.2): t = T(d); f = hz(m); return edge((np.sin(2 * np.pi * f * t) + .4 * np.sin(2 * np.pi * 2.76 * f * t) * np.exp(-t * 7)) * np.exp(-t * 4.5), .002, .1)
for e in EV:
    t, n, v, p = e['t'], e['n'], e['v'], e['p']
    if n == 'step': fx.add(t, edge(F(noise(.09), 1500 + 500 * R.random()) * ex(.09, 60) * 1.3 + F(noise(.09), [2000, 6000], 'band') * ex(.09, 75) * .22 + np.sin(2 * np.pi * 85 * T(.09)) * ex(.09, 45) * .6), .26 * v, .12 * (2 * p - 1))
    elif n == 'gun': fx.add(0, edge(np.tanh(noise(.5) * ex(.5, 17) * 2.5) * .8 + thud(190, 50, .5), .0005), .85, 0, .5)
    elif n == 'trip': fx.add(t, boing(700, 260, .3), .22); fx.add(t, whoosh(.32, 500, 1800), .35)
    elif n == 'fall': fx.add(t, thud(140, 48, .5), 1.0 * v); fx.add(t + .05, F(noise(.45), [500, 3500], 'band') * ex(.45, 9), .22)
    elif n == 'laugh': cr.add(t, laugh(2.6), .85)
    elif n == 'grit': fx.add(t, edge(F(noise(.35), [250, 900], 'band') * np.sin(np.pi * T(.35) / .35)), .18); fx.add(t, thud(70, 45, .4), .7)
    elif n == 'push': fx.add(t, whoosh(.45, 350, 2200, .3), .45); fx.add(t + .04, F(noise(.25), 2600) * ex(.25, 16), .3)
    elif n == 'jump': fx.add(t - .08, whoosh(.34, 600, 2600, .45), .32)
    elif n == 'land': fx.add(t, thud(120, 55, .25), .5)
    elif n == 'cheer': cr.add(t - .05, cheer(1.7 if v < 1 else 2.6, 24), .30 * v)
    elif n == 'crash': fx.add(t - .05, clank(), .62, .1, .25); [fx.add(t + .14 + .11 * i, clank()[:9000] * ex(9000 / SR, 14), .3 * .6 ** i, .2) for i in range(3)]; cr.add(t + .1, F(cheer(.8, 16, -.9), 1800), .24)
    elif n == 'skid': fx.add(t, edge(F(noise(.45), [1800, 5200], 'band') * np.sin(np.pi * T(.45) / .45)), .20)
    elif n == 'sit': fx.add(t, thud(110, 60, .3), .5); fx.add(t, boing(180, 420, .35), .22)
    elif n == 'ding': [fx.add(t + i * .06, ping(m, 1.4), .16, .3, .3) for i, m in enumerate((88, 95))]
    elif n == 'thunder': d = 3.0; q = T(d); fx.add(t, F(noise(d), 240) * np.exp(-q * 1.3) * (1 + .6 * np.sin(q * 23) * np.exp(-q)), 1.5, -.2, .5); fx.add(t, F(noise(.5), 4000) * ex(.5, 13), .4)
    elif n == 'splash': fx.add(t, thud(120, 45, .5), .9); fx.add(t, F(noise(.8), [700, 7000], 'band') * ex(.8, 6.5), .42, 0, .3); [fx.add(t + .15 + .5 * R.random(), edge(np.sin(2 * np.pi * np.cumsum(np.linspace(700, 1500, 1900) * R.uniform(.7, 1.4)) / SR) * ex(1900 / SR, 60)[:1900]), .14, R.uniform(-.6, .6), .3) for _ in range(9)]
    elif n == 'pass': fx.add(t - .2, whoosh(.45, 1900, 380, .45), .42, 0, .1); mu.add(t, thud(100, 42, .5), .6)
    elif n == 'snore': d = .75; q = T(d); fx.add(t, edge(F((2 * ((q * 62) % 1) - 1), [180, 900], 'band', 1) * np.sin(np.pi * q / d) ** 1.5 * (.6 + .4 * np.sin(2 * np.pi * 21 * q)), .02, .1), .34, -.1); fx.add(t + .78, edge(F(noise(.6), [900, 2600], 'band') * np.sin(np.pi * T(.6) / .6) ** 2), .05)
    elif n == 'whoosh': fx.add(t - .35 * v, whoosh(.8 * v, 350, 2600, .5), .85 * v, 0, .25)
    elif n == 'alarm': [fx.add(t + a, ping(m, .7), .22) for a, m in ((0, 76), (.07, 82), (.14, 88))]; fx.add(t, thud(160, 70, .3), .5)
    elif n == 'hit': fx.add(t, thud(120, 38, .9, 12), .8, 0, .3)
    elif n == 'heart': [fx.add(t + a, edge(np.tanh(2.5 * thud(95, 50, .25, 14)) * .6), g) for a, g in ((0, 1.), (.19, .7))]
    elif n == 'slow': d = .55; q = T(d); fx.add(t, edge(np.sin(2 * np.pi * np.cumsum(420 * np.exp(-q * 4)) / SR) * np.exp(-q * 2)), .35, 0, .4)
    elif n == 'tape': fx.add(t, thud(150, 36, 1.4, 10), 1.1, 0, .3); fx.add(t, F(np.stack([noise(2), noise(2)], 1), 4000, 'high') * ex(2, 2.8)[:, None], .16, 0, .5); fx.add(t, edge(noise(.06) * ex(.06, 50)), .35)
    elif n == 'pop': [fx.add(t + i * .045, ping(m, 1.3), .15, 0, .4) for i, m in enumerate((79, 84, 88, 91))]
    elif n == 'pant': [fx.add(t + i * .29, edge(F(noise(.2), [600, 2600], 'band') * np.sin(np.pi * T(.2) / .2) ** 1.5), .10 * (1 - i * .13), .3 * (-1) ** i) for i in range(6)]
    elif n == 'text': [fx.add(t + i * .07, ping(m, 1.2), .15, 0, .4) for i, m in enumerate((70, 73) if not p else (79, 84, 91))]
    elif n == 'rewind': d = .42; q = T(d) / d; fx.add(t - .2, edge(F(noise(d), [800, 6000], 'band') * (.5 + .5 * np.sign(np.sin(2 * np.pi * 26 * q ** 1.3))) * q), .30); fx.add(t - .2, edge(np.sin(2 * np.pi * np.cumsum(300 * 5 ** q) / SR) * q), .14)
    elif n == 'ping': k = [r[0] for r in ((31,), (31.6,), (32.2,), (32.8,))].index(p); fx.add(t, ping((72, 75, 79, 84)[k], 1.4), .30, 0, .35); fx.add(t, thud(110, 48, .4), .6); fx.add(t - .3, whoosh(.35, 500, 3000, .8), .3)
q = tt; rl = np.interp(q, [11.4, 11.55, 15.4, 16.9], [0, 1, 1, 0]); rn = np.stack([F(noise(DUR), [500, 9000], 'band', 1), F(noise(DUR), [500, 9000], 'band', 1)], 1); fx.d[:N] += rn * rl[:, None] * .055
# ---- the score
def saw(m, d, cut, a=.006, r=.06, det=.07, n=3):
    t = T(d); o = np.zeros((len(t), 2))
    for i in range(n): f = hz(m + det * (i - (n - 1) / 2)); s = 2 * ((t * f + R.random()) % 1) - 1; w = i / max(1, n - 1) if n > 1 else .5; o[:, 0] += s * (1 - w * .7); o[:, 1] += s * (.3 + w * .7)
    return edge(F(o / n, cut), a, r)
def brass(m, d, b=1.): t = T(d); x = saw(m, d, 900 + 2400 * b, .02, .07, .05); y = saw(m, d, 5200 * b, .035, .07, .05); return x * .7 + y * (.35 + .4 * np.exp(-t * 6))[:, None]
def pizz(m, d=.4): t = T(d); return edge(sum(np.sin(2 * np.pi * hz(m) * k * t) * np.exp(-t * (9 + 4 * k)) / k for k in range(1, 7)), .002, .05)
def piano(m, d=2.): t = T(d); return edge(sum(np.sin(2 * np.pi * hz(m) * k * (1 + .0004 * k * k) * t) * np.exp(-t * (1.3 + .8 * k)) * (.8 if k == 1 else .55 / k) for k in range(1, 9)), .003, .2)
def tonk(m, d=.9): t = T(d); return edge(np.sin(2 * np.pi * hz(m) * t) * np.exp(-t * 5) + .3 * np.sin(2 * np.pi * hz(m) * 4 * t) * np.exp(-t * 14), .002, .1)
kick = lambda: np.tanh(1.8 * thud(165, 47, .32, 30)) * .8
snare = lambda: edge(F(noise(.2), [900, 8000], 'band') * ex(.2, 20) * .8 + np.sin(2 * np.pi * 190 * T(.2)) * ex(.2, 26) * .6)
def clap():
    o = np.zeros(11200); b = F(noise(.2), [900, 4500], 'band') * ex(.2, 24)
    for a in (0, 576, 1248): o[a:a + len(b)] += b
    return o * .55
hat = lambda d=.05: F(noise(d), 7000, 'high') * ex(d, 65)
def bass(t, m, d, g=.42): mu.add(t, saw(m, d, 420, .005, .05, .04) + np.repeat((np.sin(2 * np.pi * hz(m) * T(d)) * np.clip((d - T(d)) / .05, 0, 1) * .8)[:, None], 2, 1), g, 0, .02)
def drums(a, b, k, s, h=.25, g=1.):
    for i, t in enumerate(np.arange(a, b - .01, .125)):
        if k[i % 16] == 'x': mu.add(t, kick(), .72 * g, 0, .02)
        if s[i % 16] == 'x': mu.add(t, snare(), .30 * g, 0, .15); mu.add(t, clap(), .26 * g, 0, .15)
    for i, t in enumerate(np.arange(a, b - .01, h)): mu.add(t, hat(), (.10 if i % 2 else .16) * g, .25)
THEME = ((0, 72, .25), (.25, 75, .25), (.5, 79, .5), (1, 77, .25), (1.25, 75, .25), (1.5, 72, .5))
def theme(a, inst, g, sh=0, notes=THEME, maj=0): [mu.add(a + t, inst(m + sh + (1 if maj and (m % 12) == 3 else 0), d * (1 if inst is brass else 2)), g, .15 * np.sin(t * 5), .18) for t, m, d in notes]
# age 8 and 13: a bouncy school race
drums(0, 2, 'x...x...x...x...', '....x.......x...'); [bass(t, m, .2) for t, m in ((0, 36), (.5, 43), (1, 36), (1.5, 43))]; theme(0, pizz, .42); theme(0, pizz, .16, 12)
[mu.add(2 + t, pizz(m, .5), .34) for t, m in ((0, 60), (.5, 59), (1, 58), (1.5, 57))]; [bass(2 + t, m, .3, .3) for t, m in ((0, 36), (.5, 35), (1, 34), (1.5, 33))]
drums(4, 8, 'x...x..xx...x...', '....x.......x...', .125); [bass(4 + i * .25, (36, 36, 43, 36, 39, 39, 46, 39, 41, 41, 48, 41, 43, 43, 50, 43)[i], .18) for i in range(16)]; theme(4, brass, .15, -12); theme(4, pizz, .36); theme(6, brass, .15, -12, ((0, 77, .25), (.25, 80, .25), (.5, 84, .5), (1, 82, .25), (1.25, 79, .25), (1.5, 74, .5))); theme(6, pizz, .30, 0, ((0, 77, .25), (.25, 80, .25), (.5, 84, .5), (1, 82, .25), (1.25, 79, .25), (1.5, 74, .5)))
# age 17: holiday music
for i, t in enumerate(np.arange(8, 11.5, .5)): mu.add(t, kick(), .42 if i % 2 == 0 else 0, 0, .02); [mu.add(t + .25, pizz(m, .22), .19, .3, .15) for m in ((60, 64, 67) if int((t - 8) / 1) % 2 == 0 else (60, 65, 69))]; mu.add(t + .25, hat(), .14); bass(t, 36 if int(t - 8) % 2 == 0 else 41, .3, .34)
[mu.add(8 + t, tonk(m), .20, .2 * (-1) ** i, .25) for i, (t, m) in enumerate(((0, 84), (.25, 88), (.5, 91), (1, 93), (1.25, 91), (1.5, 88), (2, 89), (2.25, 88), (2.5, 84), (3, 91)))]
# age 20: rain, a lonely piano
for t, ms in ((11.5, (36, 48, 55, 60, 63)), (12.5, (44, 56, 60, 63)), (13.5, (41, 53, 56, 60)), (14.25, (43, 55, 59, 62))): [mu.add(t + .012 * i, piano(m, 2.2), .17, 0, .45) for i, m in enumerate(ms)]
[mu.add(11.5 + t, piano(m, 1.8), .26, .15, .45) for t, m in ((0, 79), (.5, 77), (.75, 75), (1.5, 72), (2, 72), (2.5, 74), (2.75, 75), (3, 79))]
for i, t in enumerate(np.r_[np.arange(15, 16, .25), np.arange(16, 17, .125)]): mu.add(t, thud(120, 60, .3), .28 + .03 * i, .2 * (-1) ** i, .2); mu.add(t, snare(), .02 * i, 0, .2)
[mu.add(15 + i * .5, saw(m, .5, 900 + 700 * i, .03, .08), .17, 0, .3) for i in range(4) for m in ((48, 55, 60, 63), (50, 57, 60, 65), (51, 58, 63, 67), (53, 59, 62, 67))[i]]; [bass(15 + i * .25, (36, 36, 38, 38, 39, 39, 43, 43)[i], .2, .4) for i in range(8)]
# age 27: a lullaby, then he is gone
[mu.add(17 + t, tonk(m, 1.2), .22, .2, .5) for t, m in ((0, 84), (.5, 79), (1, 81), (1.25, 79), (1.5, 76))]
mu.add(19.05, brass(59, .5), .14); mu.add(19.05, brass(65, .5), .14); [mu.add(t, snare(), .12 + .06 * i, 0, .2) for i, t in enumerate(np.arange(19.75, 20.5, .125))]
# age 30: the battle
drums(20.5, 25, 'x..xx.x.x..xx.x.', '....x.......x..x', .125, 1.05); PRG = (36, 36, 44, 44, 41, 41, 43, 43, 43)
for i in range(18): bass(20.5 + i * .25, PRG[i // 2] + (12 if i % 4 == 3 else 0), .19, .46)
for i, r in enumerate(PRG): [mu.add(20.5 + i * .5 + a, brass(m, .2, 1.1), .10, 0, .2) for a in (0, .25) for m in {36: (60, 63, 67), 44: (60, 63, 68), 41: (60, 65, 68), 43: (59, 62, 67)}[r]]
theme(20.5, brass, .17); theme(22.5, brass, .19, 0, ((0, 80, .25), (.25, 79, .25), (.5, 77, .5), (1, 79, .25), (1.25, 82, .25), (1.5, 84, .5), (2, 83, .45))); mu.add(25, brass(55, .7, 1.2), .2); mu.add(25, brass(71, .7, 1.2), .16); [mu.add(25 + i * .125, snare(), .12 + .04 * i, 0, .2) for i in range(6)]
[mu.add(25.75, saw(m, .98, 700, .3, .05), .10, 0, .4) for m in (43, 55, 62, 65)]; mu.add(25.75, edge(np.sin(2 * np.pi * np.cumsum(np.geomspace(300, 1500, int(.98 * SR))) / SR) * np.linspace(0, 1, int(.98 * SR)) ** 2, .01, .01), .10, 0, .3); [mu.add(25.75 + a, thud(95, 50, .25, 14), .8) for a in (0, .19, .5, .69)]
# the third one wins: the same tune, now in major
def win(a, b, g=1.):
    drums(a, b, 'x...x...x...x.x.', '....x.......x...', .125, g)
    for i, t in enumerate(np.arange(a, b - .01, .5)): r, ch = (((36, (60, 64, 67)), (43, (59, 62, 67)), (45, (60, 64, 69)), (41, (60, 65, 69))))[i % 4]; bass(t, r, .22, .44 * g); bass(t + .25, r + 12, .18, .34 * g); [mu.add(t, brass(m, .42, 1.1), .10 * g, 0, .25) for m in ch]
win(26.75, 28.75); theme(26.75, brass, .20, 0, maj=1); theme(26.75, pizz, .3, 12, maj=1)
for i, t in enumerate(np.arange(28.75, 30.3, .5)): bass(t, (45, 45, 44, 43)[i], .2, .3); mu.add(t + .25, pizz((69, 69, 68, 67)[i], .3), .22); mu.add(t, hat(), .15)
for i, t in enumerate(np.arange(30.75, 33.2, .25)): mu.add(t, pizz((48, 55, 60, 55)[i % 4] + (0, 0, 3, 3, 7, 7, 8, 8, 11, 11)[i], .4), .28, .2 * (-1) ** i, .3); mu.add(t, hat(), .12)
[mu.add(t, snare(), .1 + .07 * i, 0, .2) for i, t in enumerate(np.arange(33, 33.5, .125))]
win(33.5, 35.5); theme(33.5, brass, .20, 0, maj=1); theme(33.5, pizz, .28, 12, maj=1); [mu.add(35.5, brass(m, .42, 1.2), .15, 0, .4) for m in (48, 60, 64, 67, 72, 76)]; mu.add(35.5, kick(), .8); mu.add(35.5, clap(), .4); bass(35.5, 36, .42)
# ---- room and balance
L = int(1.3 * SR); ir = np.stack([R.standard_normal(L), R.standard_normal(L)], 1) * np.exp(-np.arange(L) / SR * 4.6)[:, None]; ir = F(F(ir, 5500, o=1), 250, 'high', 1); ir[:int(.012 * SR)] = 0; ir /= np.sqrt((ir ** 2).sum(0))
room = lambda b: (b.d + np.stack([signal.fftconvolve(b.w[:, i], ir[:, i])[:len(b.d)] for i in (0, 1)], 1))[:N]
m, f, c = room(mu), room(fx), room(cr); db = lambda x: 20 * np.log10(np.sqrt((x ** 2).mean()) + 1e-9); print('music %.1f effects %.1f crowd %.1f' % (db(m), db(f), db(c)))
__import__('os').environ.get('STEM') and np.save(__import__('os').environ['STEM'], (f + c * 2).astype(np.float32))
y = F(m * .54 + f * 1.0 + c * 2.0, 32, 'high'); y += .5 * F(y, 2500, 'high', 1); y *= np.clip((DUR - tt) / .06, 0, 1)[:, None]
y = np.tanh(y / np.percentile(np.abs(y), 99.6) * .85) * .85; wf.write(sys.argv[2] + '.raw.wav', SR, y.astype(np.float32))
subprocess.run(['ffmpeg', '-nostdin', '-y', '-v', 'error', '-i', sys.argv[2] + '.raw.wav', '-af', 'loudnorm=I=-14:TP=-2:LRA=11,aresample=48000', '-ac', '2', '-c:a', 'pcm_s24le', sys.argv[2]], check=True)
