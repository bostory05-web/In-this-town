#!/usr/bin/env python3
"""Ep20 "We Found Medusa's Island", second version: soundtrack. Every cue sits on the voice timeline (build/ep20b/timeline.json and
film/js/ep20b/timing.js from audio/ep20b_timing.py), the same numbers the picture uses; the beds follow the shot list
(build/ep20b/shots.txt: EP=20b node render/render.mjs shots).

Voices (LOCKED, audio/voices/cast.json): dry and close. Sound stays calm: steady, low beds (no swells, nothing panned or
moving), few soft whooshes. Music: three ideas. ISLE, a quick tune on a small lyre in an old Greek colour (D, E flat, F sharp);
STONE, two low notes a half step apart with a dry crackle, whenever the stone climbs; and the sister's SONG on the double pipes:
sad and alone in the vase and the cave, then in the major when Finn gives her the present, and at the end.
Usage: cbenv python audio/ep20b_timing.py && EP=20b node render/render.mjs shots && python3 audio/ep20b_audio.py"""
import json, os, re, subprocess, sys, wave
os.environ['EP'] = '20b'
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from scipy import signal
import build_audio as B
from build_audio import (SR, N, DUR, CFG, BUILD, ROOT, Bus, rng, t_axis, lp, hp, bp, noise, pink, brown, env, norm,
                         strings, bell, celesta, boom, taiko, thump, whoosh, creak, ffmpeg_to_48k)
from ep5_audio import hz, crackle
from ep7_audio import pluck, pluck_bass, knock, splash, CAST
from ep8_audio import stab, tuba, xylo, roll, crash, slide, lay, bone

LINES = {L['id']: L for L in CFG['lines']}
def S(i, f=0.0): return LINES[i]['at'] + f * LINES[i]['dur']
def E(i, o=0.0): return LINES[i]['at'] + LINES[i]['dur'] + o
WT = json.loads(subprocess.run(['node', '-e', "import('./film/js/ep20b/timing.js').then(m => console.log(JSON.stringify(m.WT)))"],
                               cwd=ROOT, capture_output=True, text=True, check=True).stdout)
def w(i, n, o=0.0): x = WT[i]; return x[min(n, len(x) - 1) if n >= 0 else n][1] + o
SHOTS = []  # t0 t1 set name
for q in open(os.path.join(BUILD, 'shots.txt')):
    p = q.split(None, 3)
    if len(p) == 4: SHOTS.append((float(p[0]), float(p[1]), p[2], p[3].strip()))


# ------------------------------------------------------------------ instruments
def flute(f, dur=0.6):  # a wooden flute: a soft round tone, a little breath at the start, a late slow vibrato
    n = int((dur + 0.12) * SR); t = t_axis(n); vib = 1 + 0.006 * np.sin(2 * np.pi * 5.1 * t) * np.clip((t - 0.25) / 0.4, 0, 1)
    ph = 2 * np.pi * np.cumsum(f * vib * (1 - 0.012 * np.exp(-t * 28))) / SR
    e = env(n, [(0, 0), (0.055, 1), (max(0.06, dur - 0.08), 0.8), (dur + 0.12, 0)])
    return (np.sin(ph) + 0.22 * np.sin(2 * ph) + 0.1 * np.sin(3 * ph) + bp(noise(n), f * 0.9, f * 2.6) * (0.05 + 0.16 * np.exp(-t * 16))) * e * 0.6

def chara(f, dur=0.4):  # a small, bright plucked string, two strings a hair apart
    n = int(max(dur, 0.45) * SR); t = t_axis(n)
    x = sum(np.sin(2 * np.pi * f * d * k * t) * 0.62 ** k * np.exp(-t * (3.2 + k * 1.1)) for d in (0.9985, 1.0015) for k in range(1, 7))
    return x * env(n, [(0, 0), (0.003, 1), (n / SR - 0.03, 1), (n / SR, 0)]) * 0.5

def pizz(f, dur=0.35):
    return pluck(f, max(dur, 0.25)) * np.exp(-t_axis(int(max(dur, 0.25) * SR)) * 4)

def glint(notes=(88, 91, 96), step=0.05):
    return lay(*[(celesta(hz(k), 1.1), i * step) for i, k in enumerate(notes)])

def coin(f=2900):  # a coin rings
    t = t_axis(int(0.7 * SR)); return (np.sin(2 * np.pi * f * t) + 0.6 * np.sin(2 * np.pi * f * 1.52 * t) + 0.3 * np.sin(2 * np.pi * f * 2.31 * t)) * np.exp(-t * 9) * 0.5

def plop(f=420, dur=0.16):  # a small thing drops into water
    t = t_axis(int(dur * SR)); return np.sin(2 * np.pi * np.cumsum(f * (0.55 + 1.1 * (t / dur) ** 1.5)) / SR) * np.exp(-t * 16)

def rustle(dur=0.35):
    n = int(dur * SR); t = t_axis(n); return bp(noise(n), 2200, 7500) * (0.4 + 0.6 * np.abs(np.sin(2 * np.pi * 9 * t))) * env(n, [(0, 0), (0.05, 1), (dur, 0)])

def dig():
    n = int(0.28 * SR); t = t_axis(n); return lay(bp(noise(n), 500, 3200) * np.exp(-t * 14) * 0.8, thump(120, 0.14) * 0.6)

def crunch():
    return lay(*[(bp(noise(int(0.05 * SR)), 900, 5200) * np.exp(-t_axis(int(0.05 * SR)) * 70), i * 0.055) for i in range(3)])

def step(f=95): return lay(thump(f, 0.11) * 0.7, bp(noise(int(0.06 * SR)), 400, 2200) * np.exp(-t_axis(int(0.06 * SR)) * 60) * 0.35)

def hissy(dur=0.7):
    n = int(dur * SR); return hp(noise(n), 3500) * env(n, [(0, 0), (0.1, 1), (dur, 0)])

def growl(dur=0.9):
    n = int(dur * SR); t = t_axis(n); x = np.sin(2 * np.pi * np.cumsum(98 + 12 * np.sin(2 * np.pi * 6 * t)) / SR) * (1 + 0.6 * np.sin(2 * np.pi * 27 * t))
    return bp(x, 80, 800) * env(n, [(0, 0), (0.12, 1), (dur - 0.25, 0.7), (dur, 0)])

def croak():
    n = int(0.3 * SR); t = t_axis(n); return bp(np.sign(np.sin(2 * np.pi * 46 * t)) * np.sin(2 * np.pi * 420 * t), 250, 1500) * env(n, [(0, 0), (0.04, 1), (0.2, 0.8), (0.3, 0)])

def aulos(f, dur=0.6):  # the old double pipes: two thin reeds a hair apart, soft at the start, a slow late vibrato
    n = int((dur + 0.14) * SR); t = t_axis(n); x = 0
    for d in (0.997, 1.003):
        ph = 2 * np.pi * np.cumsum(f * d * (1 + 0.005 * np.sin(2 * np.pi * 4.8 * t) * np.clip((t - 0.3) / 0.5, 0, 1))) / SR
        x = x + sum(np.sin(k * ph) * a for k, a in ((1, 1), (2, 0.35), (3, 0.42), (4, 0.12), (5, 0.16)))
    return lp(x, min(5200, f * 6)) * env(n, [(0, 0), (0.07, 1), (max(0.08, dur - 0.1), 0.78), (dur + 0.14, 0)]) * 0.26

def cracks(dur=1.0, n=10, seed=0):  # stone climbing: dry little cracks over a low grind
    m = int((dur + 0.3) * SR); x = lp(pink(m), 420) * env(m, [(0, 0), (0.1, 1), (dur, 0.7), (dur + 0.3, 0)]) * 0.5; r = np.random.default_rng(seed + 5)
    for _ in range(n):
        i = int(r.uniform(0, dur) * SR); L = int(r.uniform(0.012, 0.05) * SR); g = r.uniform(0.35, 1); c = bp(noise(L), 700 + 900 * r.random(), 3200 + 2600 * r.random()) * np.exp(-t_axis(L) * 90) * g; x[i:i + L] += c[:len(x[i:i + L])] * 1.6
        k = thump(120 + 80 * r.random(), 0.09) * 0.35 * g; x[i:i + len(k)] += k[:len(x[i:i + len(k)])]
    return x

def shing(f=2700):  # a blade
    t = t_axis(int(0.6 * SR)); return (np.sin(2 * np.pi * f * t) + 0.5 * np.sin(2 * np.pi * f * 1.48 * t) + 0.35 * np.sin(2 * np.pi * f * 2.09 * t)) * np.exp(-t * 8) * 0.35 + hp(noise(len(t)), 5000) * np.exp(-t * 26) * 0.25

def clang(f=1500, g=1.0):  # metal falls on rock, and once more
    a = lambda q, d: (np.sin(2 * np.pi * f * q * t_axis(int(0.45 * SR))) + 0.6 * np.sin(2 * np.pi * f * q * 1.83 * t_axis(int(0.45 * SR))) + 0.4 * np.sin(2 * np.pi * f * q * 2.71 * t_axis(int(0.45 * SR)))) * np.exp(-t_axis(int(0.45 * SR)) * d) * 0.4
    return lay(a(1, 11), knock(700) * 0.5, (a(1.12, 15) * 0.5, 0.13), (a(1.05, 18) * 0.25, 0.22))

def baa(dur=0.55):  # a goat
    n = int(dur * SR); t = t_axis(n); f = 430 * (1 + 0.05 * np.sin(2 * np.pi * 11 * t)) * (1 - 0.12 * t / dur); x = signal.sawtooth(2 * np.pi * np.cumsum(f) / SR)
    return (bp(x, 700, 1500) + 0.5 * bp(x, 1900, 2900)) * (0.65 + 0.35 * np.sin(2 * np.pi * 11 * t)) * env(n, [(0, 0), (0.05, 1), (dur - 0.15, 0.7), (dur, 0)])

def drip(f=900): return plop(f, 0.08)

BEDS = {}
def bed(a, t0, t1, kind, gain):  # one steady bed between t0 and t1; neighbours cross over in a third of a second
    t0, t1 = max(0, t0 - 0.16), min(DUR, t1 + 0.16)
    if t1 - t0 < 0.4: return
    n = int((t1 - t0) * SR)
    if kind not in BEDS:
        M = int(75 * SR)
        x = {'river': lambda: lp(pink(M), 900) * 0.6 + bp(pink(M), 1400, 5200) * 0.16, 'falls': lambda: lp(pink(M), 1800) * 0.8 + bp(pink(M), 1800, 7500) * 0.3,
             'jungle': lambda: bp(pink(M), 2600, 7000) * 0.35 + lp(brown(M), 300) * 0.5, 'rain': lambda: bp(pink(M), 1200, 8500) * 0.7 + lp(brown(M), 260) * 0.35,
             'night': lambda: bp(pink(M), 3800, 5200) * 0.22 + lp(brown(M), 260) * 0.6, 'wind': lambda: bp(pink(M), 250, 1300) * 0.7 + lp(brown(M), 200) * 0.4,
             'lake': lambda: lp(pink(M), 620) * 0.45 + bp(pink(M), 2600, 6500) * 0.12, 'under': lambda: lp(brown(M), 330) + bp(pink(M), 300, 700) * 0.12,
             'cave': lambda: lp(brown(M), 260) + bp(pink(M), 900, 2400) * 0.04, 'room': lambda: lp(brown(M), 240) + bp(pink(M), 1200, 4200) * 0.05}[kind]()
        BEDS[kind] = x / (np.sqrt((x ** 2).mean()) + 1e-9) * 0.1
    f = min(0.33, (t1 - t0) / 2.2); src = BEDS[kind]; i = int(rng.integers(0, max(1, len(src) - n)))
    a.add(src[i:i + n] * env(min(n, len(src)), [(0, 0), (f, 1), (t1 - t0 - f, 1), (t1 - t0, 0)]), t0, gain)

SETBED = {'den': ('cave', 0.15), 'beach': ('lake', 0.15), 'vase': ('room', 0.08), 'page': ('room', 0.09), 'natron': ('wind', 0.13), 'temple': ('wind', 0.11), 'kiln': ('room', 0.13), 'cistern': ('cave', 0.18), 'heads': ('cave', 0.18),
          'mouthM': ('wind', 0.12), 'road': ('wind', 0.12), 'i3m': ('wind', 0.11), 'i3a': ('wind', 0.12), 'i3e': ('wind', 0.12), 'i3n': ('night', 0.12), 'hall': ('cave', 0.13), 'tun': ('river', 0.15), 'cave': ('cave', 0.16), 'caveW': ('cave', 0.13), 'caveE': ('cave', 0.13)}


# ------------------------------------------------------------------ music
ISLE = [(62, 1), (63, 1), (66, 1), (67, 1), (69, 2), (67, 1), (66, 1), (67, 1), (69, 1), (70, 1), (69, 1), (66, 2), (63, 2), (62, 1), (63, 1), (66, 1), (67, 1), (69, 1), (74, 1), (72, 1), (70, 1), (69, 1), (67, 1), (66, 1), (63, 1), (62, 4)]   # 32
I_BASS = [38, 45, 38, 45, 43, 38, 39, 46, 38, 45, 38, 45, 43, 39, 38, 38]
SNEAK = [(50, 1), (0, 1), (51, 1), (0, 1), (54, 1), (0, 1), (51, 1), (0, 1), (50, 1), (0, 1), (55, 1), (54, 1), (51, 1), (0, 3)]
SONG = [(69, 2), (70, 1), (69, 1), (67, 1), (65, 1), (64, 2), (65, 1.5), (67, .5), (69, 2), (74, 2), (72, 1), (70, 1), (69, 3), (0, 1), (67, 2), (69, 1), (67, 1), (65, 1), (64, 1), (62, 4), (0, 2)]                            # 32
S_CH = [(50, 57, 62, 65), (48, 55, 60, 64), (50, 57, 62, 65), (46, 53, 58, 62), (50, 57, 62, 65), (43, 55, 58, 62), (45, 52, 57, 61), (50, 57, 62, 65)]
SMAJ = [(69, 2), (71, 1), (69, 1), (67, 1), (66, 1), (64, 2), (66, 1.5), (67, .5), (69, 2), (74, 2), (73, 1), (71, 1), (69, 3), (0, 1), (67, 2), (69, 1), (71, 1), (73, 1), (76, 1), (74, 4), (0, 2)]
S_MAJ = [(50, 57, 62, 66), (45, 57, 61, 64), (50, 57, 62, 66), (43, 55, 59, 62), (47, 54, 59, 62), (43, 55, 59, 62), (45, 52, 57, 61), (50, 57, 62, 66)]

def g_at(t, t0, t1, f): return min(1.0, (t - t0) / f + 0.05, (t1 - t) / f + 0.05)
def tune(m, t0, t1, unit, gain, notes, bass=None, inst=chara, bass_gain=1.5, tr=0, fade=0.7, step_=2, sus=1.3):
    if t1 - t0 < 0.6: return
    t, i = t0, 0
    while t < t1 - 0.05:
        k, l = notes[i % len(notes)]
        if k: m.add(inst(hz(k + tr), l * unit * sus), t, gain * g_at(t, t0, t1, fade))
        t += l * unit; i += 1
    t, j = t0, 0
    while bass and t < t1 - 0.05: m.add(pluck_bass(hz(bass[j % len(bass)] + tr), unit * step_ * 0.95), t, gain * bass_gain * g_at(t, t0, t1, fade)); t += unit * step_; j += 1
def drum(m, t0, t1, unit, gain, pat='x.o.xxo.', fade=0.7):
    t, i = t0, 0
    while t < t1 - 0.05:
        c = pat[i % len(pat)]; g = gain * g_at(t, t0, t1, fade)
        if c == 'x': m.add(thump(88, 0.26), t, g)
        elif c == 'o': m.add(knock(1300), t, g * 0.3)
        elif c == 's': m.add(hp(noise(int(0.05 * SR)), 5000) * np.exp(-t_axis(int(0.05 * SR)) * 70), t, g * 0.18)
        t += unit; i += 1
def pad(m, t0, t1, chord, gain, bright=1100, trem=0.0, att=None):
    d = t1 - t0
    if d < 0.5: return
    a = att or min(2.2, d * 0.3); m.add(strings([hz(k) for k in chord], d, att=a, rel=min(2.2, d * 0.3), bright=bright, trem=trem), t0, gain)
def lament(m, t0, t1, beat, gain, major=False, inst=None, harp=True, lead=True, dr=0, tr=0, trem=0.0):  # the sister's song, slow: chords, a lyre run under the pipes
    inst = inst or aulos; ch = S_MAJ if major else S_CH; L_ = len(ch); t, b = t0, 0
    while t < t1 - 0.4:
        e = min(t1, t + 4 * beat); pad(m, t, min(t1, e + 0.6), [k + tr for k in ch[b % L_]], gain * 0.55, 1300, trem, att=0.6)
        if harp:
            for j in range(8):
                tt = t + j * beat / 2; c = ch[b % L_]
                if tt < t1 - 0.2: m.add(chara(hz(c[(0, 1, 2, 3, 2, 1, 2, 1)[j]] + tr + 12), beat), tt, gain * 0.42 * g_at(tt, t0, t1, 1.0))
        t = e; b += 1
    if lead: tune(m, t0, t1, beat, gain, SMAJ if major else SONG, inst=inst, tr=tr, fade=1.0, sus=1.02)
    if dr: drum(m, t0, t1, beat / 2, dr, 'x...x.o.')
def fall(m, t, gain=0.05): # a little tumble down for a joke
    for i, k in enumerate((81, 77, 74, 69, 65)): m.add(xylo(hz(k), 0.5), t + i * 0.075, gain)
def wah(m, t, gain=0.06): m.add(bone(hz(53), 0.28), t, gain); m.add(bone(hz(50), 0.7), t + 0.3, gain)

def stone(m, t, gain=0.09, dur=1.4):  # the stone climbs: two low notes a half step apart
    m.add(lay(tuba(hz(38), 0.5), boom(1.2, 48) * 0.6), t, gain); m.add(lay(tuba(hz(39), 0.8), boom(1.4, 46) * 0.5), t + 0.45, gain * 0.9); pad(m, t, t + dur + 0.6, (38, 45, 51), gain * 0.4, 700, trem=0.4, att=0.3)

def shot(name): return next(q[0] for q in SHOTS if q[3] == name)  # start of the shot with this name
def shot1(name): return next(q[1] for q in SHOTS if q[3] == name)  # and its end

def score():
    m = Bus(); jt = lambda f, d: lay(tuba(f / 2, max(0.18, d * 0.7)) * 0.7, xylo(f, max(d, 0.35)) * 0.5); jx = lambda f, d: lay(xylo(f, max(d, 0.35)) * 0.6, chara(f, d) * 0.8); br = lambda f, d: bone(f, max(0.14, d), wah=False)
    def chase(a_, b_, tr, g=0.06, u=0.125):  # everybody runs
        tune(m, a_, b_, u, g, ISLE, I_BASS, tr=tr, fade=0.12); drum(m, a_, b_, u, g * 2, 'xoxoxxox', fade=0.12); tune(m, a_, b_, u, g * 0.5, ISLE, inst=br, tr=tr, fade=0.12)
    def rise(t0, t1, ch=(50, 57, 63, 66), g=0.045): d = t1 - t0; m.add(strings([hz(k) for k in ch], d, att=d * 0.85, rel=0.1, bright=1900, trem=0.7), t0, g)
    def hit(t, g=0.08, low=True):
        m.add(stab((38, 50, 57, 63), 0.45), t, g)
        if low: m.add(boom(2.2, 43), t, g * 1.6)
    # --- the hook: whispering strings, one note at a time; then they run
    pad(m, 0.0, S('o2') - 0.2, (38, 45, 51, 57), 0.055, 900, trem=0.6, att=0.4); m.add(boom(2.4, 42), 0.05, 0.14)
    for i, n_ in enumerate((3, 7, 9, 10)): m.add(bell(hz((74, 75, 78, 81)[i]), 1.6), w('o1', n_), 0.022)
    rise(w('o1', 8), S('o2') - 0.2, (57, 63, 66, 69), 0.04)
    m.add(stab((38, 50, 57, 63), 0.35), S('o2') - 0.2, 0.09); tune(m, S('o2') - 0.05, S('o3') - 0.35, 0.15, 0.06, ISLE, I_BASS, tr=2); drum(m, S('o2') - 0.05, S('o3') - 0.35, 0.15, 0.11, 'x.oxx.ox')
    m.add(tuba(hz(45), 0.3), S('o3') + 0.05, 0.05); stone(m, w('o3', -2) - 0.05, 0.1); m.add(stab((50, 57, 63, 66), 0.3), S('p4') - 0.27, 0.06)
    pad(m, S('p4') - 0.2, w('p4', 14), (38, 50, 57, 62), 0.05, 900, trem=0.2); tune(m, S('p4') + 0.2, w('p4', 10), 0.34, 0.035, SNEAK, inst=pizz); m.add(lay(tuba(hz(39), 0.5), boom(1.4, 46) * 0.7), w('p4', 13) - 0.02, 0.1)
    tune(m, w('p4', 14), w('p4', 27), 0.24, 0.045, SNEAK, None, inst=jt); stone(m, w('p4', 33), 0.09, 1.2)
    tune(m, S('h1') + 0.2, E('h1'), 0.2, 0.04, SNEAK, inst=lambda f, d: lay(pizz(f, d), pizz(f * 2, d) * 0.5), tr=1); pad(m, S('r1') - 0.2, S('o6') - 0.2, (38, 45, 51, 57), 0.05, 900, trem=0.3); m.add(bell(hz(74), 2.4), w('r1', 4), 0.028); m.add(lay(boom(2.4, 42), tuba(hz(38), 0.7)), w('r1', 8), 0.12)
    tune(m, S('o6') - 0.3, w('o6', 10) - 0.1, 0.2, 0.06, ISLE, I_BASS); drum(m, S('o6') - 0.3, w('o6', 10) - 0.1, 0.2, 0.09); m.add(glint((74, 78, 81, 86)), w('o6', 3), 0.035)
    pad(m, w('o6', 10) - 0.15, S('a1') - 0.1, (50, 57, 62, 65), 0.045, 900); tune(m, w('o6', 10), S('a1') - 0.2, 0.42, 0.045, SONG, inst=aulos)
    # --- act 1: soup, pulling, a hammer; the lake of salt
    tune(m, S('a1') - 0.05, E('a1') + 0.3, 0.2, 0.045, ISLE, I_BASS, inst=jt); tune(m, S('a2') + 0.1, w('a2', 10), 0.2, 0.05, ISLE, I_BASS, inst=jx, tr=2); d = w('a2', 15) - w('a2', 10); m.add(roll(d, 0.05, 0.5), w('a2', 10), 0.04); wah(m, E('a3'), 0.05)
    tune(m, S('h2') + 0.1, E('h2'), 0.3, 0.035, SNEAK, inst=pizz); m.add(stab((50, 56, 62), 0.3), S('n5') - 0.03, 0.045)
    lament(m, S('n5') + 0.7, w('n5', 26) - 0.1, 0.56, 0.04, lead=False); tune(m, S('n5') + 0.8, w('n5', 26) - 0.2, 0.56, 0.036, SONG, inst=flute, tr=12, sus=1.0); stone(m, w('n5', 30) - 0.1, 0.09, 1.0); m.add(tuba(hz(45), 0.25), E('h3') + 0.05, 0.045); m.add(tuba(hz(43), 0.5), E('h3') + 0.33, 0.05)
    # up the mountain
    tune(m, S('s1') - 0.2, S('s2') - 0.25, 0.2, 0.055, ISLE, I_BASS); drum(m, w('s1', 3), S('s2') - 0.25, 0.2, 0.09); m.add(glint((74, 78, 81, 86, 90)), w('s1', 4), 0.045)
    tune(m, S('s2') - 0.1, w('s2', 4), 0.2, 0.055, ISLE, I_BASS, inst=br, tr=2); m.add(stab((50, 57, 62, 66), 0.35), w('s2', 9) - 0.03, 0.055); tune(m, S('s3') - 0.1, E('s3'), 0.24, 0.045, SNEAK, [38, 45, 39, 45], inst=jt)
    tune(m, S('s4') - 0.1, w('s4', 9), 0.23, 0.045, ISLE, I_BASS, inst=lambda f, d: lay(br(f / 2, d) * 0.6, pizz(f, d)), tr=-2); tune(m, w('s4', 9), S('b2') - 0.1, 0.19, 0.05, ISLE, I_BASS, inst=jx, tr=0); tune(m, S('b2') - 0.05, S('s5') - 0.4, 0.15, 0.055, ISLE, I_BASS, inst=jx, tr=3); drum(m, S('b2') - 0.05, S('s5') - 0.4, 0.15, 0.1, 'x.oxx.ox')
    lament(m, S('s5') - 0.35, w('s5', 17) - 0.3, 0.5, 0.055, major=True, inst=flute, dr=0.06)
    P0, P1 = w('s5', 17) - 0.2, w('s5', 25) - 0.1; tune(m, P0, P1, 0.17, 0.06, ISLE, I_BASS); drum(m, P0, P1, 0.17, 0.12, 'x.oxx.oo'); m.add(stab((38, 50, 57, 63), 0.4), w('s5', 25) - 0.05, 0.05); tune(m, w('s5', 25), S('s6') - 0.1, 0.32, 0.04, SNEAK, [38, 45, 39, 45], inst=pizz)
    pad(m, S('s6') - 0.1, w('s6', 9), (38, 45, 51), 0.045, 800, trem=0.4); rise(w('s6', 4), w('s6', 9) - 0.1); hit(w('s6', 9) - 0.04, 0.09); pad(m, w('s6', 9), S('a9') - 0.1, (38, 45, 51, 57), 0.05, 700, trem=0.5, att=0.2); stone(m, w('s6', 15) - 0.1, 0.08, 1.0)
    # --- act 2: the cart runs away
    tune(m, S('a9') + 0.5, E('a9') + 0.2, 0.3, 0.035, SNEAK, inst=pizz); m.add(bell(hz(69), 2.0), w('a9', -1), 0.025)
    lament(m, S('s9') - 0.1, S('s10') - 0.25, 0.44, 0.06, major=True, inst=flute, dr=0.07); m.add(crash(1.4), w('s9', 7), 0.02)
    m.add(tuba(hz(45), 0.25), w('s10', 1) + 0.05, 0.05); m.add(tuba(hz(38), 0.5), E('s10') + 0.02, 0.07); m.add(stab((50, 56, 62, 66), 0.3), E('s10') + 0.35, 0.05); tune(m, S('s11'), w('s11', 6) - 0.1, 0.24, 0.035, SNEAK, inst=pizz)
    chase(w('s11', 6) - 0.1, S('b2c') - 0.1, 0); chase(S('b2c') - 0.1, S('s12') - 0.1, 2); chase(S('s12') - 0.1, S('s13') - 0.1, 3); tune(m, S('s13'), E('s13'), 0.19, 0.045, SNEAK, inst=jt, tr=5); chase(S('s14') - 0.1, w('s14', 8), 5, 0.055); tune(m, w('s14', 8), w('s14', 11), 0.22, 0.04, [(74, 1), (0, 1), (70, 1), (0, 1)], inst=pizz)
    chase(w('s14', 12) - 0.1, w('s14', 18) - 0.05, 7, 0.055); rise(w('s14', 17), w('s14', 21), (57, 63, 66, 69), 0.05); hit(w('s14', 21) + 0.05, 0.08)
    chase(S('s15') - 0.15, w('s15', 7) - 0.05, 5, 0.05); m.add(tuba(hz(50), 0.25), w('s15', 7), 0.055); m.add(tuba(hz(49), 0.25), w('s15', 8), 0.055); m.add(tuba(hz(45), 0.6), w('s15', 9), 0.06); m.add(roll(S('s16') - 0.1 - E('s15'), 0.06, 0.7), E('s15'), 0.045)
    lament(m, S('s16') - 0.1, S('t1') - 0.35, 0.42, 0.06, major=True, inst=flute); m.add(slide([(0, hz(86)), (0.9, hz(57))], 0.9), w('s16', 7) + 0.1, 0.02)
    tune(m, S('t1') - 0.2, w('t1', 7) - 0.15, 0.14, 0.05, ISLE, I_BASS, inst=pizz, tr=3); rise(w('t1', 4), w('t1', 9) - 0.05); hit(w('t1', 9), 0.075); pad(m, w('t1', 10), S('t2') - 0.1, (45, 52, 57, 60), 0.04, 1000, trem=0.2); tune(m, w('t1', 10), E('t1') + 0.2, 0.36, 0.035, SNEAK, inst=flute, tr=12); m.add(tuba(hz(38), 0.4), w('t1', 20), 0.055)
    pad(m, S('t2') - 0.1, S('t4') - 0.2, (62, 69, 75), 0.022, 1600, trem=0.7); m.add(pizz(hz(74), 0.3), E('t2') + 0.05, 0.05); m.add(pizz(hz(75), 0.3), E('t2') + 0.45, 0.05)
    m.add(glint((74, 78, 81)), w('t4', 3), 0.04); rise(w('t4', 6), w('t4', 11)); hit(w('t4', 11) + 0.02, 0.07); hit(w('t5', 1) - 0.03, 0.075); tune(m, w('t5', 2), E('t5'), 0.15, 0.045, SNEAK, [38, 38, 39, 38], inst=jt)
    pad(m, S('t6') - 0.1, S('t7') - 0.2, (38, 50, 57, 62), 0.045, 900); tune(m, S('t6') + 0.2, w('t6', 11), 0.34, 0.032, SNEAK, inst=pizz, tr=12); m.add(bell(hz(74), 2.4), w('t6', 11), 0.025); m.add(bell(hz(69), 2.8), w('t6', 19), 0.03)
    m.add(glint((69, 74, 78, 81), 0.09), w('t7', 3), 0.035); tune(m, S('t7') - 0.1, S('t8') - 0.3, 0.22, 0.05, ISLE, I_BASS); drum(m, w('t7', 7), S('t8') - 0.3, 0.22, 0.09)
    for i, n_ in enumerate((15, 18, 23)): m.add(stab([(50, 57, 62, 66), (54, 62, 66, 69), (57, 62, 66, 69, 74)][i], 0.35), w('t7', n_) - 0.04, 0.05)
    tune(m, S('t8') - 0.1, w('t8', 10) - 0.1, 0.26, 0.042, SNEAK, inst=jt, tr=0); lament(m, w('t8', 10) - 0.1, S('t9') - 0.25, 0.55, 0.05, major=True, inst=flute)
    stone(m, w('t9', 5) - 0.1, 0.09, 1.2); tune(m, w('t9', 10), S('t10') - 0.3, 0.2, 0.045, ISLE, I_BASS, inst=jt, tr=-2)
    # the floor
    tune(m, S('t10') - 0.1, w('t10', 5) - 0.1, 0.3, 0.04, SNEAK, inst=pizz); tune(m, w('t10', 5), w('t10', 17) - 0.1, 0.28, 0.05, [(50, 1), (51, 1), (54, 1), (51, 1)], inst=lambda f, d: tuba(f / 2, 0.22)); pad(m, w('t10', 17) - 0.1, S('t11'), (38, 45, 51, 57), 0.05, 900, trem=0.4); m.add(lay(tuba(hz(39), 0.5), boom(1.4, 46) * 0.7), w('t10', 21), 0.09)
    F0 = shot('the floor falls'); pad(m, S('t11'), F0 - 0.1, (62, 69, 75), 0.025, 1600, trem=0.8); m.add(pizz(hz(74), 0.3), E('t11') + 0.15, 0.05); m.add(pizz(hz(75), 0.3), E('t11') + 0.6, 0.05); m.add(slide([(0, hz(81)), (1.2, hz(50))], 1.2), F0 + 0.1, 0.03); m.add(stab((38, 50, 56, 62, 66), 0.6), F0, 0.09); m.add(crash(1.8), F0, 0.03)
    # --- under the temple
    pad(m, S('t12') - 0.2, w('t12', 13), (38, 50, 57, 62), 0.05, 800); tune(m, S('t12') + 0.3, w('t12', 12), 0.44, 0.035, SNEAK, inst=flute, tr=12, sus=1.0); m.add(boom(3.0, 42), w('t12', 14) - 0.05, 0.15); m.add(bell(hz(63), 3.0), w('t12', 14) - 0.05, 0.04); pad(m, w('t12', 13), S('t13') + 0.4, (38, 45, 51, 57), 0.05, 900, trem=0.5, att=0.2)
    tune(m, S('t13'), S('t14') - 0.2, 0.3, 0.038, SNEAK, [38, 45, 39, 45], inst=pizz); m.add(tuba(hz(45), 0.35), w('t13', 9), 0.05); m.add(slide([(0, hz(62)), (0.6, hz(81))], 0.6), w('t13', 15) - 0.2, 0.018)
    tune(m, S('t14') - 0.1, w('t14', 15) - 0.1, 0.23, 0.045, ISLE, I_BASS); pad(m, w('t14', 15) - 0.1, S('t15') - 0.1, (43, 50, 55, 58), 0.042, 1000, trem=0.2); tune(m, w('t14', 15), S('t15') - 0.2, 0.4, 0.032, SNEAK, inst=flute, tr=12); m.add(tuba(hz(45), 0.25), E('t15') + 0.0, 0.05); m.add(tuba(hz(50), 0.3), E('t15') + 0.25, 0.05)
    pad(m, S('t16') - 0.1, S('t17') - 0.2, (38, 50, 57, 62), 0.045, 900); m.add(lay(tuba(hz(39), 0.6), boom(1.4, 46) * 0.6), w('t16', 8), 0.09); m.add(stab((50, 56, 62, 65), 0.35), w('t16', 11), 0.045); m.add(glint((74, 78, 81, 86, 90)), w('t16', 18), 0.05); lament(m, w('t16', 13) - 0.1, S('t17') - 0.2, 0.5, 0.045, major=True, lead=True, inst=flute)
    tune(m, S('t17') - 0.1, S('t18') - 0.1, 0.22, 0.048, ISLE, I_BASS); lament(m, S('t18'), S('t19') - 0.2, 0.5, 0.045, major=True, harp=True, lead=False)
    pad(m, S('t19') - 0.1, S('t20') - 0.1, (38, 45, 51), 0.05, 800, trem=0.6)
    for i, n_ in enumerate((4, 9)): m.add(lay(tuba(hz(38 + i), 0.5), boom(1.4, 46) * 0.7), w('t19', n_), 0.09)
    rise(w('t19', 10), S('t20') - 0.12); WET = shot('the water spits them out'); chase(S('t20') - 0.12, S('t21') - 0.1, 2); tune(m, S('t21') - 0.1, E('t21'), 0.125, 0.045, ISLE, I_BASS, inst=pizz, tr=4, fade=0.12); drum(m, S('t21') - 0.1, E('t21'), 0.125, 0.09, 'xoxoxxox', fade=0.12); chase(E('t21'), WET, 5)
    # --- act 3: the cave
    m.add(stab((38, 50, 57, 62, 66), 0.6), WET + 0.02, 0.09); m.add(crash(2.0), WET + 0.02, 0.04); m.add(slide([(0, hz(81)), (0.7, hz(57))], 0.7), WET + 0.25, 0.02); pad(m, w('u1', 9), S('b4') - 0.2, (38, 45, 51, 57), 0.05, 900, trem=0.4); m.add(boom(2.6, 42), w('u1', 12), 0.12)
    m.add(tuba(hz(45), 0.25), S('b4') + 0.05, 0.045); m.add(stab((53, 60, 65, 69), 0.4), w('b4', 7), 0.055)
    rkt = lambda f, d: lay(br(f / 2, d * 0.8) * 0.6, pizz(f, d)); tune(m, S('b5') - 0.1, w('b5', 23), 0.23, 0.045, ISLE, I_BASS, inst=rkt, tr=-2); tune(m, w('b5', 23), w('b5', 30), 0.36, 0.045, SMAJ, [50, 57, 45, 52], inst=flute, tr=12, sus=1.0); m.add(glint((78, 81, 86, 90)), w('b5', 28), 0.045)
    tune(m, w('b5', 30), w('b5', 41), 0.23, 0.045, ISLE, I_BASS, inst=rkt, tr=-2); bump = w('b5', 41) + 0.25; m.add(tuba(hz(38), 0.25), bump, 0.07); m.add(stab((38, 50, 57, 63), 0.5), bump + 0.85, 0.08)
    m.add(stab((50, 57, 62), 0.3), S('b6') - 0.05, 0.045); pad(m, w('b6', 4), S('b7') - 0.1, (38, 45, 50, 57), 0.05, 900); m.add(lay(tuba(hz(39), 0.6), boom(1.2, 46) * 0.5), w('b6', 12), 0.09); tune(m, S('b7') - 0.05, E('b7'), 0.2, 0.05, ISLE, I_BASS, inst=br)
    tune(m, S('b11') - 0.1, S('b12') - 0.1, 0.24, 0.05, ISLE, I_BASS); drum(m, S('b11') - 0.1, S('b12') - 0.1, 0.24, 0.1, 'x...x.o.'); m.add(tuba(hz(45), 0.3), w('b12', 4), 0.05); m.add(tuba(hz(43), 0.5), w('b12', 9), 0.05)
    m.add(stab((57, 62, 66, 69, 74), 0.5), w('b12', 12) + 0.1, 0.055); m.add(glint((74, 78, 81, 86, 90)), w('b12', 12) + 0.35, 0.05); tune(m, S('u2') - 0.1, w('u2', 13) - 0.1, 0.24, 0.045, SNEAK, [38, 45, 39, 45], inst=lambda f, d: lay(pizz(f * 2, d), tuba(f / 2, 0.16) * 0.6))
    for i, n_ in enumerate((13, 14, 15, 16)): m.add(lay(pizz(hz(50 + i), 0.3), thump(80, 0.2)), w('u2', n_), 0.07)
    d = w('u2', 24) - w('u2', 17); m.add(strings([hz(k) for k in (50, 56, 62, 65)], d + 1.0, att=d * 0.8, rel=0.8, bright=1700, trem=0.7), w('u2', 17), 0.045); m.add(boom(3.0, 42), w('u2', 22) - 0.08, 0.17); m.add(bell(hz(63), 3.0), w('u2', 22) - 0.08, 0.04)
    # the blind sword fight
    m.add(stab((50, 57, 63, 66), 0.3), S('c1') - 0.06, 0.07); pad(m, w('c1', 2), S('v1'), (38, 45, 51, 57), 0.05, 1200, trem=0.6)
    d = w('v1', 4) - S('v1'); m.add(roll(d, 0.06, 0.7), S('v1'), 0.045); tune(m, w('v1', 4) - 0.05, S('v2') - 0.1, 0.18, 0.055, ISLE, I_BASS, inst=br, tr=2); m.add(stab((40, 52, 59, 65), 0.3), w('v1', 4) - 0.05, 0.06)
    tune(m, S('v2') - 0.1, S('v3') - 0.1, 0.16, 0.05, ISLE, I_BASS, inst=jx, tr=0); drum(m, S('v2') - 0.1, S('v3') - 0.1, 0.16, 0.1, 'x.xox.oo'); chase(S('v3') - 0.1, S('v4') - 0.25, 3, 0.055, 0.14); wah(m, E('v4') + 0.02, 0.05); tune(m, S('v4') + 0.1, E('v4'), 0.3, 0.035, SNEAK, inst=pizz)
    m.add(stab((38, 50, 57, 63), 0.3), S('c3') - 0.1, 0.06); lament(m, w('c3', 2) - 0.1, S('c4') - 0.2, 0.62, 0.042, harp=False)
    lament(m, S('c4') - 0.1, w('c4', 23) - 0.1, 0.5, 0.042, lead=False); tune(m, S('c4') + 0.3, w('c4', 23) - 0.2, 0.5, 0.04, SONG, inst=flute, tr=12, sus=1.0)
    tune(m, w('c4', 23) - 0.05, w('c4', 31), 0.17, 0.045, ISLE, I_BASS); m.add(aulos(hz(81), 1.9), w('c4', 34) - 0.05, 0.05); m.add(aulos(hz(80), 1.1), w('c4', 34) + 1.2, 0.035); lament(m, w('c4', 38) - 0.1, S('c5') + 0.2, 0.5, 0.062, harp=True)
    lament(m, S('c5') + 0.1, w('c5', 19) - 0.1, 0.56, 0.045); pad(m, w('c5', 28), S('v5'), (38, 45, 50, 53), 0.05, 800)
    for i in range(3): m.add(stab([(50, 57, 62), (51, 58, 63), (50, 57, 63, 66)][i], 0.3), w('c5', 20) + 0.5 + i * 0.95, 0.05)
    lament(m, S('v5') - 0.1, w('v5', 15) - 0.1, 0.52, 0.042, harp=True, lead=False); tune(m, S('v5') + 0.2, w('v5', 15) - 0.2, 0.52, 0.036, SONG, inst=flute, tr=12, sus=1.0); m.add(bell(hz(74), 2.6), w('v5', 7), 0.03); pad(m, w('v5', 15) - 0.1, S('c7') + 0.2, (38, 45, 50, 53), 0.05, 800); m.add(boom(2.6, 42), w('v5', 20), 0.1)
    # swords down
    tune(m, w('c7', 6), w('c7', 20) - 0.1, 0.25, 0.05, ISLE, I_BASS, inst=jt); m.add(tuba(hz(38), 0.8), w('c7', 25), 0.07); pad(m, w('c7', 20), S('w1') - 0.1, (38, 45, 50, 56), 0.05, 800, trem=0.35); stone(m, w('c8', 11) - 0.05, 0.09)
    m.add(stab((38, 50, 56, 62), 0.4), w('w1', 4) - 0.03, 0.07); pad(m, w('w1', 5) - 0.1, S('w2'), (43, 50, 55, 58), 0.05, 1200, trem=0.5, att=0.2)
    # --- act 4: against the sun
    pul = [(50, 1), (50, 1), (57, 1), (50, 1), (51, 1), (50, 1), (58, 1), (57, 1)]; tune(m, S('w2') - 0.1, w('w2', 8) - 0.05, 0.17, 0.045, pul, [38, 38, 39, 38], inst=pizz); drum(m, S('w2') - 0.1, w('w2', 8), 0.17, 0.08, 'x...x...'); FALL = S('w4') - 1.02
    chase(w('w2', 8) - 0.05, S('w3') - 0.2, 0, 0.045, 0.14); chase(S('w3') - 0.2, w('w3', 9) - 0.1, 3, 0.055, 0.13); rise(w('w3', 9) - 0.1, FALL + 0.05, (57, 63, 66, 69), 0.05); m.add(slide([(0, hz(84)), (0.6, hz(60))], 0.6), FALL + 0.42, 0.03)
    m.add(stab((43, 50, 55, 59, 62), 0.6), S('w4') - 0.05, 0.075); m.add(boom(2.0, 46), S('w4') - 0.05, 0.12); pad(m, S('w4'), S('w5') - 0.1, (43, 50, 55, 58, 62), 0.05, 1200); m.add(glint((74, 77, 81, 86), 0.08), w('w4', 8), 0.05)
    stone(m, w('w5', 4) - 0.05, 0.09, 1.2); pad(m, S('w5') - 0.1, S('w6') - 0.1, (43, 50, 55, 58), 0.05, 1100); tune(m, S('w5'), S('w6') - 0.2, 0.55, 0.036, SONG, inst=flute, tr=12, sus=1.0)
    rise(S('w6') - 0.1, w('w6', 6), (46, 53, 58, 62), 0.05); m.add(lay(tuba(hz(39), 0.6), boom(1.2, 46) * 0.5), w('w6', 7), 0.08); pad(m, w('w6', 6) - 0.1, S('c11') - 0.5, (46, 53, 58, 62, 65), 0.045, 1000); tune(m, w('w6', 7), S('c11') - 0.8, 0.66, 0.042, SONG, inst=chara, sus=1.6); m.add(lay(boom(3.0, 40), tuba(hz(38), 1.0) * 0.6), S('c11') - 0.22, 0.16)
    m.add(bell(hz(62), 4.0), w('c11', 5), 0.04); m.add(bell(hz(57), 4.0), w('c11', 10), 0.035)                    # then it is very quiet
    # the present
    pad(m, S('w7') - 0.3, w('w7', 14), (50, 57, 62), 0.035, 900); tune(m, w('w7', 4), w('w7', 14) - 0.2, 0.54, 0.035, SONG, inst=aulos)
    lament(m, w('w7', 14) - 0.1, S('c14') - 0.2, 0.54, 0.045, major=True, inst=flute); m.add(tuba(hz(45), 0.3), w('c13', 5), 0.04); m.add(tuba(hz(50), 0.4), w('c13', 7), 0.045)
    lament(m, S('c14') - 0.1, S('w8') - 0.3, 0.56, 0.062, major=True, dr=0.07); m.add(glint((74, 78, 81, 86, 90, 93), 0.08), w('c14', 25), 0.05)
    # the last touch
    pad(m, S('w8') - 0.2, S('w9') - 0.1, (43, 50, 55, 58, 62), 0.045, 1000); m.add(chara(hz(74), 1.2), w('w8', 4), 0.045); m.add(chara(hz(69), 1.2), w('w8', 8), 0.045)
    d = w('w9', 9) + 0.3 - S('w9'); m.add(strings([hz(k) for k in (57, 61, 64, 69)], d, att=d * 0.85, rel=0.5, bright=2000, trem=0.4), S('w9'), 0.05); m.add(chara(hz(62), 1.6), w('w9', 11), 0.05); m.add(chara(hz(61), 1.8), w('w9', 12) + 0.35, 0.045)
    lament(m, S('w10') - 0.1, E('w10') + 0.6, 0.7, 0.045, harp=False, inst=flute); m.add(boom(3.0, 40), S('w10') - 0.1, 0.1); m.add(bell(hz(57), 4.0), S('w11') - 1.0, 0.03)
    ck, bk = w('w11', 6), S('c16') - 0.22; d = bk - ck; m.add(roll(d, 0.05, 1.0), ck, 0.06); m.add(strings([hz(k) for k in (57, 61, 64, 69)], d, att=d * 0.85, rel=0.06, bright=2600, trem=0.7), ck, 0.05)
    m.add(stab((38, 50, 57, 62, 66, 69, 74), 0.8), bk, 0.09); m.add(crash(2.4), bk, 0.05); wah(m, E('c16') - 0.05, 0.035); tune(m, E('c16') + 0.1, S('x1') - 0.3, 0.15, 0.06, SMAJ, [50, 57, 45, 52], inst=jx)
    # --- that night
    lament(m, S('x1') - 0.3, w('x1', 12) - 0.1, 0.5, 0.058, major=True); [m.add(glint([(74, 78, 81), (76, 79, 83), (78, 81, 86), (81, 86, 90), (83, 88, 91)][i], 0.07), S('x1') + 0.1 + i * 0.75, 0.032) for i in range(5)]
    tune(m, w('x1', 12) - 0.05, S('d9') - 0.2, 0.19, 0.05, SMAJ, [50, 57, 45, 52, 50, 57, 43, 50], inst=jx); drum(m, w('x1', 12) - 0.05, S('d9') - 0.2, 0.19, 0.08, 'x.oox.o.'); m.add(glint((78, 81, 86, 90)), w('x1', 21), 0.05)
    tune(m, S('d9') - 0.1, S('d10') - 0.3, 0.23, 0.05, ISLE, I_BASS, inst=rkt, tr=-2); m.add(glint((78, 81, 86, 90)), w('d9', 14) + 0.3, 0.04)
    tune(m, S('d10') - 0.15, S('x2') - 0.3, 0.3, 0.045, SMAJ, [50, 57, 45, 52, 50, 57, 43, 50], inst=chara, sus=1.6); wah(m, E('d10') + 0.05, 0.03)
    tune(m, S('x2') - 0.1, w('x2', 4) - 0.1, 0.24, 0.04, SNEAK, inst=pizz, tr=12); stone(m, w('x2', 4), 0.09, 1.2); m.add(glint((74, 78, 81, 86)), w('x2', 9) + 0.15, 0.04)
    pad(m, S('x3') - 0.2, S('x4'), (38, 45, 51, 57), 0.05, 900, trem=0.4); m.add(bell(hz(63), 3.0), w('x3', 7), 0.04); tune(m, S('x3') + 0.4, S('x4') - 0.1, 0.42, 0.03, SNEAK, inst=flute, tr=12)
    G0 = shot('that ship sank two hundred years ago'); m.add(boom(3.2, 40), G0, 0.17); pad(m, G0 - 0.1, DUR - 0.2, (38, 45, 50, 53, 57), 0.065, 1100, trem=0.3, att=0.3); tune(m, G0 + 0.3, DUR - 0.8, 0.5, 0.06, SONG, inst=aulos); drum(m, G0 + 0.3, DUR - 1.0, 0.25, 0.08, 'x...x.x.'); m.add(stab((38, 50, 57, 62, 65), 0.8), DUR - 1.3, 0.09); m.add(boom(2.6, 40), DUR - 1.3, 0.16)
    return m.x


# ------------------------------------------------------------------ sound effects (single events, all in the middle)
def fx():
    a = Bus(); runs = []
    for t0, t1, st, _ in SHOTS:  # beds from the shot list; runs of shots with the same bed are one bed
        k, g = SETBED.get(st, ('room', 0.1))
        if runs and runs[-1][2] == k and abs(runs[-1][3] - g) < 0.06: runs[-1][1] = t1
        else: runs.append([t0, t1, k, g])
    for r in runs: bed(a, *r)
    def steps(t0, t1, per=0.46, g=0.05, f=95):
        t, i = t0, 0
        while t < t1: a.add(step(f + (i % 2) * 8), t, g); t += per; i += 1
    def hiss(t, d=0.8, g=0.035): a.add(hissy(d), t, g)
    def roll_cart(t0, t1, per0, per1, g=0.07):  # wooden wheels on a stony road
        n = int((t1 - t0) * SR); a.add(lp(brown(n), 300) * env(n, [(0, 0), (0.15, 1), ((t1 - t0) - 0.1, 1), (t1 - t0, 0)]), t0, g * 1.6); t = t0
        while t < t1: q = (t - t0) / (t1 - t0); a.add(lay(knock(300), thump(85, 0.1)), t, g); t += per0 + (per1 - per0) * q
    def water(t, d, g, lo=1800, att=0.1): n = int(d * SR); a.add(lp(pink(n), lo) * env(n, [(0, 0), (att, 1), (d * 0.6, 0.7), (d, 0)]), t, g)
    # the hook
    hiss(0.25, 1.4, 0.05); hiss(w('o1', 7), 0.9, 0.04)
    for t in (0.9, 2.3, 3.9): a.add(drip(900 + 90 * (t % 1)), t, 0.03)
    steps(shot('I looked! Everybody runs'), shot('what is happening to your boots'), 0.15, 0.08, 105)
    a.add(cracks(1.2, 14, 1), shot('the boots turn to stone') + 0.1, 0.28); a.add(cracks(0.9, 9, 2), w('p4', 32), 0.2); hiss(w('p4', 26), 0.5, 0.02); a.add(cracks(0.5, 8, 10), E('h1') + 0.05, 0.16)
    a.add(rustle(0.35), w('r1', 3), 0.05); a.add(rustle(0.25), w('r1', 5), 0.04); hiss(w('o6', 17), 0.7, 0.025); a.add(drip(), w('o6', 13), 0.03)
    # soup, pulling, a hammer
    p = w('a2', 4); n = int(1.0 * SR); a.add(lp(pink(n), 2400) * env(n, [(0, 0), (0.25, 1), (0.8, 0.8), (1.0, 0)]), p, 0.08); a.add(hp(noise(n), 3500) * env(n, [(0, 0), (0.3, 1), (1.0, 0)]), p + 0.25, 0.018)
    a.add(creak(0.7), w('a2', 7), 0.08); a.add(creak(0.6), w('a2', 8) + 0.4, 0.07)
    for t in (w('a2', 15) - 0.05, S('a3') - 0.12): a.add(lay(clang(1900) * 0.6, knock(700), thump(110, 0.2)), t, 0.2)
    a.add(cracks(0.6, 10, 11), w('n5', 25) - 0.1, 0.16); a.add(knock(900), w('n5', 30) + 0.35, 0.07); a.add(knock(960), w('n5', 30) + 0.6, 0.06)
    # up the mountain
    a.add(lay(creak(0.6), thump(80, 0.2)), w('s2', 5) + 0.2, 0.07); a.add(cracks(0.6, 8, 12), w('s3', -1) - 0.3, 0.14); steps(shot('partly a building'), shot('Finn found a cart'), 0.5, 0.05); steps(shot('as far as the first tree') + 0.6, shot('Finn found a cart'), 0.45, 0.04, 80)
    a.add(lay(thump(62, 0.35), knock(300)), w('s4', 8) + 0.25, 0.12); roll_cart(shot('Finn found a cart'), shot('faster, my bottom'), 0.34, 0.26, 0.045); roll_cart(shot('faster, my bottom'), shot('this is Serifos') + 0.8, 0.2, 0.2, 0.055); steps(shot('faster, my bottom'), shot('this is Serifos'), 0.24, 0.045, 105)
    # the king's party, and the head in the bag
    T0, T1 = shot('the king gave a party'), w('s6', 9)
    for t in np.arange(T0 + 0.3, w('s5', 25) - 0.2, 0.83): a.add(lay(coin(1700) * 0.4, knock(1500) * 0.3), t, 0.03)
    a.add(knock(420), w('s5', 30), 0.06); a.add(knock(440), w('s5', 31), 0.06); a.add(rustle(0.4), w('s6', 6), 0.05); hiss(w('s6', 8) - 0.1, 0.8, 0.045); a.add(cracks(0.9, 18, 3), T1 + 0.05, 0.3); a.add(cracks(0.6, 12, 4), w('s6', 14), 0.18)
    # the cart runs away
    G0 = E('s10') + 0.1; a.add(creak(0.5), G0, 0.07); roll_cart(G0 + 0.2, w('s11', 6), 0.5, 0.2, 0.05); roll_cart(w('s11', 6), w('s14', 8), 0.13, 0.09, 0.075); G = shot('a very surprised goat'); a.add(baa(), G + 0.3, 0.09); a.add(baa(0.35), G + 1.0, 0.05); roll_cart(w('s14', 12), w('s14', 21), 0.09, 0.085, 0.08)
    a.add(lay(knock(260), thump(70, 0.2)), w('s14', 21) + 0.1, 0.12); steps(S('s15') - 0.1, w('s15', 7), 0.17, 0.055, 100); a.add(creak(0.6), w('s15', 9), 0.06); a.add(lay(boom(0.9, 60) * 0.6, knock(260), cracks(0.4, 9, 6) * 0.5), shot('Haldor learned to fly') - 0.02, 0.24)
    a.add(whoosh(0.6, 400, 1600), shot('Haldor learned to fly') + 0.15, 0.035)
    a.add(whoosh(0.3, 700, 2400), w('t1', 1), 0.03); a.add(lay(creak(0.5), thump(80, 0.25)), w('t1', 9) - 0.02, 0.13); a.add(creak(0.9), w('t1', 12), 0.05); a.add(creak(0.8), E('t2') + 0.3, 0.05); a.add(knock(520), w('t4', 3) + 0.1, 0.06)
    # the clue, the temple floor, the fall
    a.add(knock(420), w('t6', 19) + 0.2, 0.06); a.add(crackle(1.8, 16, 500, 5000), w('t7', 22), 0.05); a.add(cracks(1.0, 9, 13), w('t9', 6), 0.16); a.add(lay(creak(0.8), thump(60, 0.3)), w('t10', 11), 0.08)
    for i, t in enumerate((w('t10', 21), w('t10', 23) + 0.2, S('t11') - 0.1, E('t11') + 0.1, shot('one more crack') + 0.1)): a.add(cracks(0.45, 8 + i, 70 + i), t, 0.2 + 0.02 * i)
    F0 = shot('the floor falls'); a.add(lay(boom(1.8, 48), cracks(1.0, 34, 80), crunch()), F0 + 0.02, 0.42)
    for i in range(7): a.add(lay(knock(300 + 40 * (i % 4)), thump(100, 0.1)), F0 + 0.25 + 0.11 * i, 0.06)
    a.add(splash(1.2), F0 + 1.35, 0.12); a.add(splash(0.7), F0 + 1.6, 0.07)
    for i, t in enumerate(np.arange(S('t12') + 0.4, S('t19') - 0.3, 1.55)): a.add(drip((880, 760, 990, 820)[i % 4]), t, 0.04)
    a.add(splash(0.4), w('t19', 4), 0.05); a.add(splash(0.6), w('t19', 9), 0.06); hiss(w('t19', 11), 1.0, 0.045); R0, WET = S('t20') - 0.2, shot('the water spits them out')
    for i, t in enumerate(np.arange(R0 + 0.3, WET - 0.2, 0.62)): a.add(splash(0.35), t, 0.05); a.add(knock(280), t + 0.1, 0.03)
    for t in (w('t20', 5), S('t21') + 0.4, E('t21') + 0.3): hiss(t, 0.7, 0.045)
    water(WET - 0.9, 3.0, 0.16, 2600, 0.9); a.add(splash(1.4), WET + 0.02, 0.13)
    for i in range(4): a.add(lay(thump(90, 0.2), splash(0.3) * 0.5), WET + 0.55 + i * 0.22, 0.09)
    a.add(clang(1200) * 0.6, WET + 1.6, 0.05)
    # Rook
    steps(shot('Rook got here first') + 0.1, shot('he brought a mirror'), 0.5, 0.05); a.add(coin(2300) * 0.6, w('b5', 11), 0.035); steps(w('b5', 30), w('b5', 41) + 0.2, 0.5, 0.045)
    bump = w('b5', 41) + 0.25; a.add(thump(85, 0.2), bump, 0.12); hiss(bump + 0.2, 0.7, 0.05); a.add(cracks(0.4, 14, 7), bump + 0.85, 0.3); a.add(shing(2600), w('b6', 12), 0.05)
    a.add(clang(1200), w('b12', 12) + 0.3, 0.09); steps(S('u2') - 0.2, w('u2', 12), 0.62, 0.05, 80)
    for n_ in (13, 14, 15, 16): a.add(step(84), w('u2', n_) + 0.02, 0.09)
    a.add(drip(), w('u2', 17) + 0.2, 0.04); hiss(w('u2', 22), 1.3, 0.05)
    # the blind sword fight
    a.add(clang(1100), S('c1') + 0.35, 0.05); a.add(shing(), w('v1', 4) - 0.1, 0.07); W1, W2, K0, K1, K2 = shot('round and round'), shot('he cuts a rock in half'), shot('clang'), shot("I've got her"), shot('Captain, please stop')
    steps(shot('the wrong way') + 0.2, W1, 0.2, 0.05, 100)
    for t in np.arange(W1 + 0.2, W2 - 0.2, 0.62): a.add(whoosh(0.28, 700, 2600), t, 0.03)
    a.add(lay(shing(3000), cracks(0.4, 14, 90), thump(80, 0.25)), W2 + 0.35, 0.16); a.add(lay(knock(300), thump(75, 0.2)), W2 + 0.8, 0.1); a.add(lay(clang(1500), shing(2500) * 0.5), K0 + 0.2, 0.15); steps(K1, K2 - 0.2, 0.22, 0.05, 95); a.add(clang(1650) * 0.6, w('v3', 4), 0.05)
    a.add(clang(1300) * 0.7, E('v4') + 0.25, 0.07); a.add(plop(980, 0.08), w('c3', 5) + 0.4, 0.035); a.add(plop(880, 0.08), w('c3', 5) + 1.1, 0.03); a.add(whoosh(0.5, 500, 1500), w('c4', 26), 0.02)
    n = int(1.0 * SR); a.add(lp(pink(n), 2400) * env(n, [(0, 0), (0.2, 1), (0.8, 0.7), (1.0, 0)]), w('c5', 10), 0.035)
    for i in range(3): T = w('c5', 20) - 0.35 + i * 0.95; steps(T, T + 0.7, 0.2, 0.06); a.add(shing(2600 + 200 * i), T + 0.1, 0.035); a.add(cracks(0.3, 9, 30 + i), T + 0.85, 0.24)
    for t, f, g in ((w('c7', 2) + 0.35, 1100, 0.16), (w('c7', 7) + 0.25, 1350, 0.13), (w('c7', 13) - 0.05, 1900, 0.1), (w('c7', 16) - 0.05, 2050, 0.1), (w('c7', 19) - 0.05, 2700, 0.08)): a.add(clang(f), t + 0.24, g)
    a.add(cracks(1.2, 10, 9), w('c8', 6), 0.2); steps(w('w1', 6), S('w2') - 0.2, 0.19, 0.055, 110)
    # along the cliff
    RUN, FALL = w('w2', 8) + 0.3, S('w4') - 1.02; steps(RUN, S('w3') - 0.3, 0.21, 0.05, 105); steps(S('w3') - 0.2, FALL, 0.2, 0.065, 105)
    for i in range(6): a.add(knock(520 + 70 * (i % 3)), FALL + 0.1 + i * 0.1, 0.045)
    a.add(whoosh(0.45, 1200, 400), FALL + 0.45, 0.035); a.add(lay(thump(95, 0.2), rustle(0.15) * 0.6), S('w4') - 0.08, 0.16); hiss(w('w4', 6), 0.8, 0.025); a.add(knock(600), S('w4') + 0.8, 0.03)
    # the stone closes
    a.add(cracks(1.3, 15, 41), S('w5') + 0.1, 0.22); a.add(cracks(0.8, 10, 42), w('w5', 7), 0.18); a.add(lay(thump(90, 0.15), rustle(0.2) * 0.5), S('w6') - 0.02, 0.08); a.add(cracks(0.5, 10, 45), E('c10'), 0.22); a.add(lay(cracks(0.6, 26, 46), boom(1.2, 50) * 0.4), S('c11') - 0.28, 0.36); a.add(drip(820), w('c11', 5) + 0.5, 0.045)
    P1, P2 = shot('he walks to her with his eyes shut'), shot('a present'); steps(P1, P2 - 0.3, 0.5, 0.045, 110); hiss(P1 + 0.3, 0.8, 0.025); a.add(rustle(0.25), w('w7', 19), 0.05); a.add(rustle(0.2), w('c14', 5), 0.05); a.add(rustle(0.2), w('c14', 9), 0.05)
    a.add(rustle(0.2), w('w9', 4), 0.03); a.add(drip(760), w('w9', 12) + 0.7, 0.045); a.add(drip(820), S('w11') - 1.3, 0.04)
    ck, bk = w('w11', 6), S('c16') - 0.22; a.add(knock(900), ck - 0.04, 0.22); a.add(cracks(max(0.5, bk - ck), 24, 50), ck, 0.34); a.add(lay(boom(1.8, 48), cracks(0.9, 40, 51), crunch()), bk, 0.5)
    for i in range(10): a.add(lay(knock(420 + 60 * (i % 4)), thump(130, 0.08)), bk + 0.5 + i * 0.09 + 0.02 * (i % 3), 0.07)
    # that night
    for i in range(14): a.add(cracks(0.35, 8, 60 + i), S('x1') + i * 0.24, 0.1)
    steps(w('x1', 15), S('d9') - 0.2, 0.29, 0.045, 95); hiss(shot('she hears somebody coming') + 0.5, 0.6, 0.02); [a.add(knock(620 + 90 * i), w('x1', 21) + 0.1 * i, 0.035) for i in range(3)]
    steps(S('d9') - 0.1, E('d9') - 0.8, 0.5, 0.035); a.add(crackle(S('x2') - 0.3 - S('d10'), 18, 500, 5000), S('d10') - 0.1, 0.07)
    a.add(rustle(0.25), w('x2', 4) - 0.15, 0.05); hiss(w('x2', 4) + 0.1, 0.9, 0.04); a.add(cracks(1.4, 20, 91), w('x2', 4) + 0.2, 0.26); a.add(cracks(0.5, 10, 92), E('x2') + 0.3, 0.14)
    G1 = shot('that ship sank two hundred years ago'); a.add(creak(1.2), G1 + 0.6, 0.07); a.add(creak(1.0), G1 + 2.6, 0.08); a.add(creak(0.9), DUR - 1.7, 0.08); n = int((DUR - G1) * SR); a.add(lp(brown(n), 160) * env(n, [(0, 0), (1.5, 1), (DUR - G1 - 0.8, 1), (DUR - G1, 0)]), G1, 0.12)
    return a.x


# ------------------------------------------------------------------ voices + mix
def voices():
    vo = np.zeros((2, N)); act = np.zeros(N)
    for L in CFG['lines']:
        src = os.path.join(BUILD, 'aud', L['id'] + '.wav'); i = int(round(L['at'] * SR))
        if not os.path.exists(src): continue  # a preview before every take exists
        x = norm(ffmpeg_to_48k(src, CAST['narrator' if L['who'] == 'narrator' else 'dialogue']['fx']), 0.8); m = min(len(x), N - i); vo[:, i:i + m] += x[:m]
        act[i:i + int((L['dur'] + 0.15) * SR)] = 1
    return vo, np.clip(signal.sosfiltfilt(B.sos('lowpass', 3), act), 0, 1)

def write(path, x):
    pcm = (np.clip(x.T, -1, 1) * 32767).astype(np.int16)
    f = wave.open(path, 'wb'); f.setnchannels(2); f.setsampwidth(2); f.setframerate(SR); f.writeframes(pcm.tobytes()); f.close()

if __name__ == '__main__':
    if CFG.get('estimate') and not os.environ.get('PREVIEW'): sys.exit(f"build/ep20b/timeline.json has estimated lines ({CFG['estimate']}): run ep20b_timing.py on the takes first (PREVIEW=1 to go on)")
    from concurrent.futures import ProcessPoolExecutor
    with ProcessPoolExecutor(3) as ex: a, b, c = ex.submit(voices), ex.submit(score), ex.submit(fx); (vo, act), mus, amb = a.result(), b.result(), c.result()  # side by side
    bedx = mus * 0.75 * (1 - 0.25 * act) + amb * 0.9
    sc = B.sidechain(bedx, vo, act, margin_db=10); mix = np.tanh((vo + sc) * 1.1) / 1.1
    f = int(1.2 * SR); mix[:, -f:] *= np.linspace(1, 0, f)
    raw = os.path.join(BUILD, 'soundtrack_raw.wav'); write(raw, mix); final = os.path.join(BUILD, 'soundtrack.wav')
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', raw, '-af', 'loudnorm=I=-14:TP=-1.5:LRA=11', '-ar', str(SR), final], check=True)
    db = lambda s: 20 * np.log10(np.sqrt((s ** 2).mean()) + 1e-9); worst = (99, '')
    for Ln in CFG['lines']:
        i = int(Ln['at'] * SR); j = i + int(min(1.5, Ln['dur']) * SR); worst = min(worst, (db(vo[:, i:j]) - db(sc[:, i:j]), Ln['id'])) if vo[:, i:j].any() else worst
    gap = act < 0.05; print('music alone %.1f dB | effects alone %.1f dB | bed under gaps %.1f dB | voice %.1f dB' % (db(mus), db(amb), db(sc[:, gap]), db(vo[:, act > 0.9])))
    print('wrote', final, f"{mix.shape[1] / SR:.2f}s | worst voice-over-bed margin {worst[0]:.1f} dB ({worst[1]})\nMIX_DONE")
