#!/usr/bin/env python3
"""Sound of the trading explainer: dry narrator, one effect per event of the picture (build/eptrade/events.json) and a quiet, steady
bed in D minor that lifts to F major once the rules start. The end runs into the start, because the video loops.
Usage: cbenv python audio/eptrade_timing.py && EP=trade PAGE=trade.html node render/render.mjs shots >/dev/null && cbenv python audio/eptrade_audio.py"""
import json, os, subprocess, numpy as np, soundfile as sf
from scipy import signal
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); B = R + '/build/eptrade/'; SR = 48000
TM = json.load(open(R + '/film/js/eptrade/timing.json')); EV = json.load(open(B + 'events.json')); DUR = TM['duration']; N = round(DUR * SR); rng = np.random.default_rng(4)
L = {l['id']: l for l in TM['lines']}
def T(n): return np.arange(int(n * SR)) / SR
def filt(x, f, kind='low', o=2): return signal.sosfilt(signal.butter(o, f, kind, fs=SR, output='sos'), x)
def fx(n, g=1.0, cut=None): x, sr = sf.read(f'{R}/audio/sfx/{n}.flac'); x = x / np.abs(x).max() * g; return x[:int(cut * SR)] * np.r_[np.ones(int(cut * SR) - 960), np.linspace(1, 0, 960)] if cut and len(x) > cut * SR else x
def add(bus, t, x, g=1.0):
    i = int(t * SR)
    if i < 0: x, i = x[-i:], 0
    x = x[:max(0, N - i)]; bus[i:i + len(x)] += x * g
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
def tone(m, d=0.5, dec=9, h=(1, .35, .12)): t = T(d); return sum(a * np.sin(2 * np.pi * hz(m) * (k + 1) * t) * np.exp(-t * dec * (1 + .6 * k)) for k, a in enumerate(h)) * np.minimum(1, t / .003) * np.minimum(1, (d - t) / .02)
def sub(f0=95, f1=38, d=0.55, dec=6): t = T(d); f = f1 + (f0 - f1) * np.exp(-t * 22); return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * dec) * np.minimum(1, t / .002) * np.minimum(1, (d - t) / .03)
def sweep(a, b, d): t = T(d); return np.sin(2 * np.pi * np.cumsum(np.geomspace(a, b, len(t))) / SR) * np.sin(np.pi * t / d) ** .5
def mixs(*xs): n = max(map(len, xs)); o = np.zeros(n); [o.__setitem__(slice(0, len(x)), o[:len(x)] + x) for x in xs]; return o
MN = [62, 65, 69, 72, 74, 77, 81, 84, 86, 89]  # D minor going up
def sound(n, p):
    p = int(p)
    if n == 'tone': return tone(MN[p % 10] + 0, .35, 13) * .28
    if n == 'pop': return mixs(tone(81, .18, 26) * .35, fx('cork', .35, .2))
    if n == 'whoosh': return filt(fx('whoosh', .5), 3500)
    if n == 'drop': return mixs(sweep(520, 70, .55) * .28, sub(120, 34, .9, 4) * .5)
    if n == 'paper': return fx('paper', .55, 1.0)
    if n == 'hit': return mixs(sub(110, 40, .8, 5) * .75, fx('thud2', .5))
    if n == 'soft': return sub(80, 45, .5, 7) * .5
    if n == 'ding': return mixs(tone([77, 81, 84, 89][p % 4], .7, 7) * .3, tone([89, 93, 96, 101][p % 4], .5, 11) * .1)
    if n == 'step': return mixs(tone(MN[p], .28, 14) * .34, fx('step1', .4))
    if n == 'crash': return mixs(sweep(900, 60, .5) * .3, fx('swish', .5))
    if n == 'thud': return mixs(fx('thud', .75), sub(100, 36, .7, 5) * .7)
    if n == 'tick': return tone(93, .05, 90, (1, .2, 0)) * .3
    if n == 'lamp': return mixs(fx('step3', .5), sub(70, 48, .4, 8) * .4)
    if n == 'card': return mixs(fx('swish', .35), fx('step2', .55), tone([65, 69, 74][p], .4, 9) * .25)
    if n == 'gold': return mixs(*[np.r_[np.zeros(int(i * .055 * SR)), tone(m, .7, 7) * .2] for i, m in enumerate((77, 81, 84, 89))])
    if n == 'low': return mixs(tone(57 - min(p, 9), .22, 16) * .4, fx('step4', .25))
    if n == 'fall': return sweep(700, 170, .55) * .22
    if n == 'net': return mixs(fx('mattress', .6), fx('twang', .3, .9), sub(90, 50, .5, 7) * .5)
    if n == 'walk': return filt(fx('boots', .4, 1.8), 2500)
    if n == 'stamp': return mixs(fx('slam', .45, 1.0), sub(110, 40, .6, 6) * .7)
    if n == 'riser': return sweep(150, 520, max(.3, DUR - L['g2']['words'][-1][1])) * .12
    return np.zeros(10)
vo, sx, mu = np.zeros(N), np.zeros(N), np.zeros(N)
for l in TM['lines']:
    p = f"{B}voices/{l['id']}.wav"
    if os.path.exists(p):
        x, sr = sf.read(p); x = signal.resample_poly(x, SR, sr); a = np.abs(x); r = np.sqrt((x[a > .05 * a.max()] ** 2).mean()); add(vo, l['t0'], x * (10 ** (-19 / 20) / r))  # every line equally loud
for e in EV: add(sx, e['t'], sound(e['n'], e['p']) * e['v'])
# the bed: a pulse of eighths at a tempo that fits a whole number of bars into the loop
bars = round(DUR / (4 * 60 / 104)); beat = DUR / bars / 4; rule = L['d0']['t0']; crash = L['a2']['words'][5][1]
DARK, LIFT = [(38, (62, 65, 69)), (34, (62, 65, 70)), (31, (62, 67, 70)), (33, (61, 64, 69))], [(41, (65, 69, 72)), (36, (64, 67, 72)), (38, (65, 69, 74)), (34, (65, 70, 74))]
for b in range(bars):
    t0 = b * 4 * beat; bass, ch = (LIFT if t0 >= rule - .5 else DARK)[b % 4]; t = T(4 * beat + .5); e = np.minimum(1, t / .35) * np.minimum(1, (4 * beat + .5 - t) / .5)
    pad = sum(np.sin(2 * np.pi * hz(m) * d * t + m) + .3 * np.sin(4 * np.pi * hz(m) * d * t) for m in ch for d in (.998, 1.002)) * e; idx = (int(t0 * SR) + np.arange(len(pad))) % N; np.add.at(mu, idx, pad * .016)  # the tail of the last bar lands on the first: a clean loop
    for i in range(8):
        n = tone(ch[(0, 1, 2, 1, 0, 2, 1, 2)[i]] + 12, .3, 15, (1, .25, 0)); add(mu, t0 + i * beat / 2, n, .055 if i % 2 else .075)
        add(mu, t0 + i * beat / 2, filt(tone(bass, .3, 9, (1, .5, .25)), 400), .17 if i % 2 == 0 else .10)
    for i in (0, 2): add(mu, t0 + i * beat, sub(105, 44, .3, 12), .26)
    for i in range(8): h = filt(rng.standard_normal(int(.05 * SR)), 7000, 'high') * np.exp(-T(.05) * 90); add(mu, t0 + (i + .5) * beat / 2 if 0 else t0 + i * beat / 2, h, .022 if i % 2 else .011)
g = np.ones(N); tt = np.arange(N) / SR  # the music stops for a breath where the account breaks
for c in (crash, L['b1']['words'][-1][1] - .08): g *= np.interp(tt, [c - .05, c, c + .55, c + 1.0], [1, .12, .12, 1])
act = filt(np.abs(vo), 6, 'low', 1); duck = 1 - .35 * np.clip(act / .05, 0, 1); mu *= g * duck
def rms(x): m = np.abs(x) > 1e-3; return 20 * np.log10(np.sqrt((x[m] ** 2).mean()))
sx *= .55; mu *= .42; print('voice %.1f  effects %.1f  music %.1f dB' % ((rms(vo), rms(sx), rms(mu)) if vo.any() else (0, rms(sx), rms(mu))))
y = filt(vo, 75, 'high') + sx + mu; f = int(.004 * SR); y[:f] *= np.linspace(0, 1, f); y[-f:] *= np.linspace(1, 0, f)
sf.write(B + 'mix.raw.wav', (y / max(1, np.abs(y).max() / .98)).astype(np.float32), SR, 'FLOAT')
subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', B + 'mix.raw.wav', '-af', 'acompressor=threshold=-16dB:ratio=2:attack=8:release=140,loudnorm=I=-14:TP=-1.2:LRA=9,aresample=48000', '-ac', '2', B + 'mix.wav'], check=True)
