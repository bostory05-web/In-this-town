#!/usr/bin/env python3
"""Ep20 "We Found Medusa's Island": soundtrack. Every cue sits on the voice timeline (build/ep20b/timeline.json and
film/js/ep20b/timing.js from audio/ep20b_timing.py), the same numbers the picture uses; the beds follow the shot list
(build/ep20b/shots.txt: EP=20 node render/render.mjs shots).

Voices (LOCKED, audio/voices/cast.json): dry and close. Sound stays calm: steady, low beds (no swells, nothing panned or
moving), few soft whooshes. Music: three ideas. ISLE, a quick tune on a small lyre in an old Greek colour (D, E flat, F sharp);
STONE, two low notes a half step apart with a dry crackle, whenever the stone climbs; and the sister's SONG on the double pipes:
sad and alone in the vase and the cave, then in the major when Finn gives her the present, and at the end.
Usage: cbenv python audio/ep20b_timing.py && EP=20 node render/render.mjs shots && python3 audio/ep20b_audio.py"""
import json, os, re, subprocess, sys, wave
os.environ['EP'] = '20'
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

SETBED = {'den': ('cave', 0.15), 'denW': ('cave', 0.12), 'denE': ('cave', 0.12), 'beach': ('lake', 0.15), 'beachE': ('lake', 0.13), 'beachN': ('night', 0.12), 'road': ('wind', 0.12), 'roadA': ('wind', 0.12), 'roadN': ('night', 0.14),
          'mouth': ('wind', 0.12), 'mouthM': ('wind', 0.12), 'mouthE': ('wind', 0.1), 'vase': ('room', 0.08), 'page': ('room', 0.09), 'isle': ('lake', 0.17), 'isleN': ('lake', 0.16), 'isleE': ('lake', 0.15), 'isleX': ('night', 0.12),
          'temple': ('wind', 0.11), 'templeE': ('lake', 0.1), 'templeN': ('night', 0.12), 'house': ('wind', 0.09), 'houseN': ('night', 0.14), 'kiln': ('room', 0.13), 'sicily': ('lake', 0.13), 'cistern': ('cave', 0.18), 'heads': ('cave', 0.18), 'natron': ('wind', 0.13)}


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

def score():
    m = Bus(); jt = lambda f, d: lay(tuba(f / 2, max(0.18, d * 0.7)) * 0.7, xylo(f, max(d, 0.35)) * 0.5); jx = lambda f, d: lay(xylo(f, max(d, 0.35)) * 0.6, chara(f, d) * 0.8)
    # --- the hook: whispering strings, one note at a time; then they run
    d = S('o2') - 0.2; pad(m, 0.0, d, (38, 45, 51, 57), 0.055, 900, trem=0.6, att=0.4); m.add(boom(2.4, 42), 0.05, 0.14)
    for i, n_ in enumerate((3, 7, 9, 10)): m.add(bell(hz((74, 75, 78, 81)[i]), 1.6), w('o1', n_), 0.022)
    d = S('o2') - 0.25 - w('o1', 8); m.add(strings([hz(k) for k in (57, 63, 66, 69)], d + 0.1, att=d * 0.85, rel=0.1, bright=2200, trem=0.8), w('o1', 8), 0.04)
    m.add(stab((38, 50, 57, 63), 0.35), S('o2') - 0.2, 0.09); tune(m, S('o2') - 0.05, S('o3') - 0.35, 0.15, 0.06, ISLE, I_BASS, tr=2); drum(m, S('o2') - 0.05, S('o3') - 0.35, 0.15, 0.11, 'x.oxx.ox')
    m.add(tuba(hz(45), 0.3), S('o3') + 0.05, 0.05); stone(m, w('o3', -2) - 0.05, 0.1); m.add(stab((50, 57, 63, 66), 0.3), S('o4') - 0.27, 0.06)
    # every statue used to be a person
    pad(m, S('o4') - 0.2, w('o4', 10), (38, 50, 57, 62), 0.05, 900, trem=0.2); tune(m, S('o4') + 0.2, w('o4', 13), 0.34, 0.035, SNEAK, inst=pizz); m.add(lay(tuba(hz(39), 0.5), boom(1.4, 46) * 0.7), w('o4', 13) - 0.02, 0.1)
    tune(m, w('o4', 14), w('o4', 33), 0.24, 0.045, SNEAK, None, inst=jt); stone(m, w('o4', 33), 0.09, 1.2)
    for i, (n_, k) in enumerate(((0, 50), (3, 51), (6, 54))): m.add(lay(tuba(hz(k - 12), 0.4), pizz(hz(k), 0.3)), w('o5', n_), 0.075); m.add(strings([hz(k), hz(k + 7)], 1.6, att=0.4, rel=0.4, bright=900), w('o5', n_), 0.03)
    d = w('o5', 17) - w('o5', 11); m.add(strings([hz(k) for k in (50, 57, 63, 66)], d, att=d * 0.8, rel=0.12, bright=1700, trem=0.6), w('o5', 11), 0.045); m.add(lay(boom(1.6, 44), tuba(hz(38), 0.8)), w('o5', 17), 0.12); pad(m, w('o5', 19), S('o6'), (38, 45, 50, 53), 0.05, 900)
    # the promise
    tune(m, S('o6') - 0.3, w('o6', 10) - 0.1, 0.2, 0.06, ISLE, I_BASS, tr=0); drum(m, S('o6') - 0.3, w('o6', 10) - 0.1, 0.2, 0.09); m.add(glint((74, 78, 81, 86)), w('o6', 3), 0.035)
    pad(m, w('o6', 10) - 0.15, S('a1') - 0.1, (50, 57, 62, 65), 0.045, 900); tune(m, w('o6', 10), S('a1') - 0.2, 0.42, 0.045, SONG, inst=aulos)
    # --- act 1: soup, pulling, a hammer
    tune(m, S('a1') - 0.05, E('a1') + 0.3, 0.2, 0.045, ISLE, I_BASS, inst=jt); tune(m, S('a2') + 0.1, w('a2', 10), 0.2, 0.05, ISLE, I_BASS, inst=jx, tr=2); d = w('a2', 15) - w('a2', 10); m.add(roll(d, 0.05, 0.5), w('a2', 10), 0.04); wah(m, E('a3') + 0.0, 0.05)
    # Serifos and the king's party
    tune(m, S('a4') - 0.1, w('a4', 19) - 0.5, 0.42, 0.045, SONG, inst=flute, tr=12, sus=1.0); pad(m, S('a4') - 0.1, w('a4', 19) - 0.4, (50, 57, 62, 66), 0.04, 1300)
    tune(m, w('a4', 19) - 0.35, w('a4', -3) - 0.1, 0.17, 0.06, ISLE, I_BASS, inst=chara); drum(m, w('a4', 19) - 0.35, w('a4', -3) - 0.1, 0.17, 0.12, 'x.oxx.oo'); tune(m, w('a4', 28), w('a4', -3) - 0.1, 0.17, 0.028, ISLE, inst=aulos)
    m.add(stab((38, 50, 57, 63), 0.6), w('a4', -3) - 0.04, 0.09); m.add(boom(2.6, 42), w('a4', -3) - 0.04, 0.16); pad(m, w('a4', -3), S('a5') + 0.2, (38, 45, 51), 0.05, 700, trem=0.5, att=0.2)
    tune(m, S('a5'), w('a5', 7), 0.3, 0.04, SNEAK, inst=pizz); m.add(lay(tuba(hz(38), 0.6), boom(1.0, 50) * 0.5), w('a5', 10) - 0.02, 0.1); m.add(stab((62, 66, 69), 0.25), E('a5') + 0.2, 0.03)
    pad(m, S('a6') - 0.1, w('a6', 14), (38, 50, 57, 63), 0.045, 1000, trem=0.4); m.add(stab((50, 57, 63, 66), 0.4), w('a6', 5), 0.06)
    tune(m, w('a6', 14), w('a6', 34), 0.24, 0.045, ISLE, I_BASS, inst=jt, tr=-2); tune(m, w('a6', 34), S('a7') - 0.2, 0.24, 0.035, SNEAK, inst=lambda f, d: lay(pizz(f, d), tuba(f / 2, 0.16) * 0.6)); m.add(bone(hz(50), 0.6), E('a6') + 0.0, 0.04)
    # the gifts: each one gets its own little sparkle
    tune(m, S('a7') - 0.1, w('a7', 24) - 0.1, 0.22, 0.05, ISLE, I_BASS, inst=chara, tr=0); drum(m, w('a7', 5), w('a7', 24) - 0.1, 0.22, 0.08)
    for i, n_ in enumerate((8, 11, 18)): m.add(glint([(74, 78, 81), (78, 81, 86), (81, 86, 90)][i]), w('a7', n_), 0.045)
    tune(m, w('a7', 24), S('a8') - 0.3, 0.26, 0.045, SNEAK, inst=pizz); pad(m, w('a7', 24), S('a8') - 0.25, (38, 45, 51, 57), 0.045, 1100, trem=0.6)
    m.add(stab((38, 50, 57, 62, 66), 0.5), w('a8', 1) + 0.02, 0.08); m.add(crash(1.6), w('a8', 1) + 0.02, 0.035)
    tune(m, w('a8', 3), w('a8', 16) - 0.1, 0.19, 0.055, SMAJ, [50, 57, 45, 52, 50, 57, 43, 50], inst=flute, tr=12, step_=2, sus=1.0); drum(m, w('a8', 3), w('a8', 16) - 0.1, 0.19, 0.1, 'x.xx.xx.'); m.add(tuba(hz(50), 0.25), w('a8', 21), 0.05); m.add(tuba(hz(49), 0.25), w('a8', 22), 0.05); m.add(tuba(hz(45), 0.5), w('a8', 23), 0.055)
    tune(m, S('a8b') - 0.1, w('a8b', 14) - 0.1, 0.17, 0.055, ISLE, I_BASS, inst=chara, tr=2); drum(m, S('a8b') - 0.1, w('a8b', 14) - 0.1, 0.17, 0.1); tune(m, w('a8b', 14), w('a8b', 19), 0.22, 0.045, ISLE, None, inst=jt, tr=-2)
    f0 = E('a8b', -0.15); d = f0 - w('a8b', 19); m.add(strings([hz(k) for k in (50, 57, 63, 66)], d, att=d * 0.85, rel=0.1, bright=1900, trem=0.6), w('a8b', 19), 0.045); m.add(stab((38, 50, 57, 63), 0.6), f0 + 0.04, 0.09); m.add(boom(2.4, 42), f0 + 0.04, 0.16)
    tune(m, S('a9') + 0.6, E('a9') + 0.2, 0.3, 0.035, SNEAK, inst=pizz); m.add(stab((50, 56, 62, 66), 0.35), w('a9', -1) + 0.35, 0.045)
    pad(m, S('a10') - 0.1, S('b1') - 0.4, (38, 45, 51, 57), 0.05, 800, trem=0.3); m.add(bell(hz(62), 2.6), w('a10', 11), 0.035); m.add(aulos(hz(69), 1.0), w('a10', 11) + 0.4, 0.03); m.add(aulos(hz(70), 1.4), w('a10', 11) + 1.3, 0.026)
    # --- act 2: on wheels
    stone(m, w('b1', 2), 0.085); m.add(slide([(0, hz(74)), (0.55, hz(50))], 0.55), w('b1', 10) + 0.1, 0.022); m.add(lay(tuba(hz(38), 0.5), thump(60, 0.4)), w('b1', 11) + 0.12, 0.07)
    tune(m, w('b1', 13), S('b2b') - 0.1, 0.19, 0.055, ISLE, I_BASS, inst=jx); drum(m, w('b1', 13), S('b2b') - 0.1, 0.19, 0.09, 'x.o.x.oo'); tune(m, S('b2b'), w('b2b', 12), 0.26, 0.042, ISLE, I_BASS, inst=chara, tr=2)
    d = w('b2b', 19) - w('b2b', 13); tune(m, w('b2b', 13), w('b2b', 19) - 0.1, 0.24, 0.035, SNEAK, inst=pizz)
    for a_, b_, tr in ((w('b2b', 19), S('b2c') - 0.1, 0), (S('b2c') - 0.1, S('b2d') - 0.1, 2), (S('b2d') - 0.1, w('b2d', 7), 4), (w('b2d', 12), w('b2d', 15) + 0.1, 5)): tune(m, a_, b_, 0.125, 0.06, ISLE, I_BASS, tr=tr, fade=0.12); drum(m, a_, b_, 0.125, 0.12, 'xoxoxxox', fade=0.12); tune(m, a_, b_, 0.125, 0.03, ISLE, inst=lambda f, d: bone(f, max(0.13, d), wah=False), tr=tr, fade=0.12)
    tune(m, w('b2d', 7), w('b2d', 10) - 0.1, 0.22, 0.04, [(74, 1), (0, 1), (70, 1), (0, 1)], inst=pizz); wah(m, w('b2d', 19), 0.055)
    pad(m, S('b3') - 0.1, S('b4') - 0.2, (38, 45, 50, 57), 0.05, 900, trem=0.2); tune(m, S('b3') + 0.3, w('b3', 14), 0.4, 0.035, SNEAK, inst=flute, tr=12)
    for i, n_ in enumerate((15, 16, 17)): m.add(stab([(50, 57, 62), (51, 58, 63), (54, 62, 66)][i], 0.35), w('b3', n_) - 0.04, 0.055)
    tune(m, w('b3', 18), S('b4') - 0.1, 0.2, 0.045, ISLE, I_BASS, inst=jt, tr=3); m.add(tuba(hz(45), 0.25), S('b4') + 0.05, 0.045); m.add(stab((53, 60, 65, 69), 0.4), w('b4', 7), 0.055)
    rkt = lambda f, d: lay(bone(f / 2, max(0.18, d * 0.8), wah=False) * 0.6, pizz(f, d)); tune(m, S('b5') - 0.1, w('b5', 23), 0.23, 0.045, ISLE, I_BASS, inst=rkt, tr=-2); tune(m, w('b5', 23), w('b5', 30), 0.36, 0.045, SMAJ, [50, 57, 45, 52], inst=flute, tr=12, sus=1.0); m.add(glint((78, 81, 86, 90)), w('b5', 28), 0.045)
    tune(m, w('b5', 30), w('b5', 41), 0.23, 0.045, ISLE, I_BASS, inst=rkt, tr=-2); bump = w('b5', 41) + 0.25; m.add(tuba(hz(38), 0.25), bump, 0.07); m.add(stab((38, 50, 57, 63), 0.5), bump + 0.85, 0.08)
    # the swords: the most important thing
    m.add(stab((50, 57, 62), 0.3), S('b6') - 0.05, 0.045); pad(m, w('b6', 4), S('b7') - 0.1, (38, 45, 50, 57), 0.05, 900); m.add(lay(tuba(hz(39), 0.6), boom(1.2, 46) * 0.5), w('b6', 12), 0.09); tune(m, S('b7') - 0.05, E('b7'), 0.2, 0.05, ISLE, I_BASS, inst=lambda f, d: bone(f, max(0.16, d), wah=False), tr=0)
    pad(m, S('b8') - 0.1, S('b9') - 0.2, (38, 50, 57, 62), 0.045, 1000); m.add(bell(hz(74), 2.4), w('b8', 6), 0.03); m.add(glint((69, 74, 78, 81), 0.09), w('b8', 9), 0.03); stone(m, S('b9') - 0.1, 0.09, 1.8)
    d = w('b9', 8) + 0.3 - S('b9'); m.add(strings([hz(k) for k in (50, 57, 63)], d, att=d * 0.8, rel=0.2, bright=1500, trem=0.5), S('b9'), 0.04); tune(m, w('b9', 9), S('b10') - 0.4, 0.27, 0.05, ISLE, I_BASS, inst=jt, tr=-5)
    pad(m, S('b10') - 0.2, w('b10', 16), (38, 45, 51, 57), 0.055, 800, trem=0.4); m.add(boom(2.6, 42), w('b10', 6), 0.13); tune(m, w('b10', 16), S('b11') - 0.2, 0.17, 0.035, [(74, 1), (75, 1)], inst=pizz)
    tune(m, S('b11') - 0.1, S('b12') - 0.1, 0.24, 0.05, ISLE, I_BASS); drum(m, S('b11') - 0.1, S('b12') - 0.1, 0.24, 0.1, 'x...x.o.'); m.add(tuba(hz(45), 0.3), w('b12', 4), 0.05); m.add(tuba(hz(43), 0.5), w('b12', 9), 0.05)
    m.add(stab((57, 62, 66, 69, 74), 0.5), w('b12', 12) + 0.1, 0.055); m.add(glint((74, 78, 81, 86, 90)), w('b12', 12) + 0.35, 0.05); tune(m, S('b13') - 0.1, w('b13', 16) - 0.1, 0.24, 0.045, SNEAK, [38, 45, 39, 45], inst=lambda f, d: lay(pizz(f * 2, d), tuba(f / 2, 0.16) * 0.6))
    for n_ in (16, 17, 18, 19): m.add(lay(pizz(hz(50 + (n_ - 16)), 0.3), thump(80, 0.2)), w('b13', n_), 0.07)
    d = w('b13', 26) - w('b13', 20); m.add(strings([hz(k) for k in (50, 56, 62, 65)], d + 1.2, att=d * 0.8, rel=0.8, bright=1700, trem=0.7), w('b13', 20), 0.045); m.add(boom(3.0, 42), w('b13', 24) - 0.08, 0.17); m.add(bell(hz(63), 3.0), w('b13', 24) - 0.08, 0.04)
    # --- act 3: she is crying
    m.add(stab((50, 57, 63, 66), 0.3), S('c1') - 0.06, 0.07); d = S('c2') - w('c1', 2); pad(m, w('c1', 2), S('c2'), (38, 45, 51, 57), 0.05, 1200, trem=0.6)
    d = S('c3') - S('c2') - 0.15; m.add(roll(d, 0.08, 0.8), S('c2'), 0.045); tune(m, S('c2'), S('c3') - 0.2, 0.22, 0.045, [(50, 1), (50, 1), (51, 1), (50, 1)], inst=lambda f, d: tuba(f / 2, 0.2)); m.add(stab((38, 50, 57, 63), 0.3), w('c2', 11), 0.06); m.add(stab((39, 51, 58, 64), 0.3), w('c2', 12), 0.07)
    lament(m, w('c3', 2) - 0.1, S('c4') - 0.2, 0.62, 0.042, harp=False)
    lament(m, S('c4') - 0.1, w('c4', 23) - 0.1, 0.5, 0.042, lead=False); tune(m, S('c4') + 0.3, w('c4', 23) - 0.2, 0.5, 0.04, SONG, inst=flute, tr=12, sus=1.0)
    tune(m, w('c4', 23) - 0.05, w('c4', 31), 0.17, 0.045, ISLE, I_BASS); m.add(aulos(hz(81), 1.9), w('c4', 34) - 0.05, 0.05); m.add(aulos(hz(80), 1.1), w('c4', 34) + 1.2, 0.035); lament(m, w('c4', 38) - 0.1, S('c5') + 0.2, 0.5, 0.062, harp=True)
    lament(m, S('c5') + 0.1, w('c5', 19) - 0.1, 0.56, 0.045)
    for i in range(3): m.add(stab([(50, 57, 62), (51, 58, 63), (50, 57, 63, 66)][i], 0.3), w('c5', 20) + 0.5 + i * 0.95, 0.05)
    pad(m, w('c5', 28), S('c6'), (38, 45, 50, 53), 0.05, 800); lament(m, S('c6'), S('c7') - 0.2, 0.55, 0.036, harp=False)
    # swords down
    tune(m, w('c7', 6), w('c7', 20) - 0.1, 0.25, 0.05, ISLE, I_BASS, inst=jt, tr=0); m.add(tuba(hz(38), 0.8), w('c7', 25), 0.07); pad(m, w('c7', 20), S('c9') - 0.2, (38, 45, 50, 56), 0.05, 800, trem=0.35); stone(m, w('c8', 11) - 0.05, 0.09)
    pad(m, S('c9') - 0.2, w('c9', 7), (43, 50, 55, 58), 0.05, 1200); tune(m, S('c9'), w('c9', 7), 0.5, 0.045, SONG, inst=flute, tr=12, sus=1.0)
    for i, n_ in enumerate((7, 12, 17)): stone(m, w('c9', n_), 0.085, 1.0)
    pad(m, w('c9', 18) - 0.1, S('c11') - 0.5, (46, 53, 58, 62, 65), 0.045, 1000); tune(m, w('c9', 18), S('c11') - 0.8, 0.66, 0.042, SONG, inst=chara, tr=0, sus=1.6); m.add(lay(boom(3.0, 40), tuba(hz(38), 1.0) * 0.6), S('c11') - 0.22, 0.16)
    m.add(bell(hz(62), 4.0), w('c11', 5), 0.04)                                                          # then it is very quiet
    m.add(bell(hz(57), 4.0), w('c11', 10), 0.035); pad(m, w('c12', 5) - 0.1, w('c12', 16), (50, 57, 62), 0.035, 900)
    lament(m, w('c12', 16) - 0.1, S('c14') - 0.2, 0.54, 0.045, major=True, inst=lambda f, d: flute(f, d), lead=True, tr=0); m.add(tuba(hz(45), 0.3), w('c13', 5), 0.04); m.add(tuba(hz(50), 0.4), w('c13', 7), 0.045)
    lament(m, S('c14') - 0.1, S('c15') - 0.2, 0.56, 0.062, major=True, dr=0.07); m.add(glint((74, 78, 81, 86, 90, 93), 0.08), w('c14', 25), 0.05)
    pad(m, S('c15') - 0.1, w('c15', 10), (50, 57, 62, 66), 0.045, 1100); m.add(chara(hz(74), 1.2), w('c15', 9), 0.05); d = S('c16') - 0.22 - w('c15', 13); m.add(roll(d, 0.05, 1.0), w('c15', 13), 0.06); m.add(strings([hz(k) for k in (57, 61, 64, 69)], d, att=d * 0.85, rel=0.06, bright=2600, trem=0.7), w('c15', 13), 0.05)
    bk = S('c16') - 0.22; m.add(stab((38, 50, 57, 62, 66, 69, 74), 0.8), bk, 0.09); m.add(crash(2.4), bk, 0.05); wah(m, E('c16') - 0.05, 0.035); tune(m, E('c16') + 0.15, S('d1') - 0.5, 0.15, 0.06, SMAJ, [50, 57, 45, 52], inst=jx, tr=0)
    # --- act 4: the true story
    tune(m, S('d1') - 0.4, S('d2') - 0.2, 0.22, 0.05, ISLE, I_BASS); drum(m, w('d1', 11), w('d1', 35) - 0.1, 0.22, 0.09)
    for i, n_ in enumerate((13, 16, 19, 29)): m.add(stab([(50, 57, 62, 66), (51, 58, 63, 67), (54, 62, 66, 69), (57, 62, 66, 69, 74)][i], 0.35), w('d1', n_) - 0.04, 0.045)
    tune(m, S('d2') - 0.1, w('d2', 13), 0.24, 0.045, ISLE, I_BASS, inst=jt, tr=-2); m.add(tuba(hz(38), 0.4), w('d2', 13), 0.06); tune(m, w('d2', 14) - 0.1, w('d2', 18) - 0.2, 0.2, 0.05, SNEAK, inst=pizz, tr=12); m.add(stab((50, 56, 62, 66), 0.35), w('d2', 18) - 0.08, 0.075)
    tune(m, w('d2', 18) + 0.35, w('d2', 23) - 0.1, 0.12, 0.05, ISLE, I_BASS, inst=jx, tr=4, fade=0.2); lament(m, w('d2', 23) - 0.1, S('d2b') - 0.2, 0.5, 0.05, major=True, inst=flute)
    tune(m, S('d2b') - 0.15, S('d3') - 0.3, 0.2, 0.055, SMAJ, [50, 57, 45, 52, 50, 57, 43, 50], inst=chara, tr=0); drum(m, S('d2b') - 0.15, S('d3') - 0.3, 0.2, 0.09, 'x.oox.o.')
    lament(m, S('d3') - 0.2, w('d3', 19) - 0.1, 0.55, 0.042, major=True, inst=flute); pad(m, w('d3', 19) - 0.1, w('d3', 23), (38, 45, 51, 56), 0.06, 700, trem=0.5, att=0.6); m.add(boom(3.0, 40), w('d3', 21), 0.12); lament(m, w('d3', 23) - 0.1, S('d4') - 0.3, 0.6, 0.045, harp=False)
    pad(m, S('d4') - 0.2, w('d4', 26), (38, 50, 57, 62), 0.045, 800); tune(m, S('d4') + 0.2, w('d4', 14), 0.44, 0.035, SNEAK, inst=flute, tr=12, sus=1.0); m.add(boom(3.0, 42), w('d4', 18), 0.12); m.add(bell(hz(62), 3.4), w('d4', 20), 0.04)
    m.add(tuba(hz(45), 0.4), w('d4', 32), 0.05); m.add(slide([(0, hz(62)), (0.6, hz(81))], 0.6), w('d4', 38) - 0.2, 0.02); m.add(tuba(hz(50), 0.25), w('d4', 39), 0.05); tune(m, w('d4', 40) - 0.1, S('d5') - 0.2, 0.26, 0.04, SNEAK, inst=jt)
    tune(m, S('d5') - 0.1, w('d5', 7), 0.26, 0.045, SNEAK, inst=pizz, tr=12); m.add(stab((50, 57, 63), 0.35), w('d5', 8) - 0.03, 0.06); pad(m, w('d5', 9) - 0.1, S('d6') - 0.1, (43, 50, 55, 58, 62), 0.045, 1100); tune(m, w('d5', 9), w('d5', 34), 0.5, 0.036, SONG, inst=flute, tr=12, sus=1.0); m.add(tuba(hz(39), 0.6), w('d5', 38), 0.06)
    tune(m, S('d6') - 0.1, S('d7') - 0.3, 0.17, 0.05, SMAJ, [50, 57, 45, 52, 50, 57, 43, 50], inst=jx, tr=5); drum(m, S('d6') - 0.1, S('d7') - 0.3, 0.17, 0.08, 'x.o.xxo.')
    tune(m, S('d7') - 0.15, S('d8') - 0.4, 0.22, 0.05, ISLE, I_BASS); drum(m, w('d7', 8), S('d8') - 0.4, 0.22, 0.07); wah(m, E('d7') - 0.1, 0.035)
    lament(m, S('d8') - 0.25, S('d9') - 0.2, 0.52, 0.062, major=True); m.add(glint((78, 81, 86, 90)), w('d8b', 21) + 0.1, 0.05); [m.add(glint([(74, 78, 81), (76, 79, 83), (78, 81, 86), (81, 86, 90)][i], 0.07), t, 0.035) for i, t in enumerate((w('d8', 1) + 0.1, w('d8', 3), w('d8', 6), w('d8', 10)))]
    tune(m, S('d9') - 0.1, S('d10') - 0.3, 0.23, 0.05, ISLE, I_BASS, inst=lambda f, d: lay(bone(f / 2, max(0.18, d * 0.8), wah=False) * 0.6, pizz(f, d)), tr=-2); m.add(glint((78, 81, 86, 90)), w('d9', 14) + 0.3, 0.04)
    tune(m, S('d10') - 0.15, S('d11') - 0.3, 0.3, 0.045, SMAJ, [50, 57, 45, 52, 50, 57, 43, 50], inst=chara, sus=1.6); wah(m, E('d10') + 0.05, 0.03)
    tune(m, S('d11') - 0.1, w('d11', 5), 0.24, 0.045, ISLE, I_BASS); pad(m, w('d11', 5) - 0.1, w('d11', 25), (50, 57, 62, 65), 0.042, 900, trem=0.2); tune(m, w('d11', 5), w('d11', 25) - 0.2, 0.36, 0.032, SNEAK, inst=pizz, tr=12)
    tune(m, w('d11', 25) - 0.1, w('d11', 30) + 0.1, 0.16, 0.055, SMAJ, [50, 57, 45, 52], inst=jx); lament(m, w('d11', 30) - 0.1, DUR - 0.9, 0.56, 0.062, major=True, dr=0.06); m.add(bell(hz(74), 3.5), DUR - 3.2, 0.03)
    return m.x


# ------------------------------------------------------------------ sound effects (single events, all in the middle)
def fx():
    a = Bus(); runs = []
    for t0, t1, st, _ in SHOTS:  # beds from the shot list; runs of shots with the same bed are one bed
        k, g = SETBED.get(st, ('room', 0.1))
        if runs and runs[-1][2] == k and abs(runs[-1][3] - g) < 0.06: runs[-1][1] = t1
        else: runs.append([t0, t1, k, g])
    for r in runs: bed(a, *r)
    def shot(name):  # start of the shot with this name
        return next(q[0] for q in SHOTS if q[3] == name)
    def steps(t0, t1, per=0.46, g=0.05, f=95):
        t, i = t0, 0
        while t < t1: a.add(step(f + (i % 2) * 8), t, g); t += per; i += 1
    def hiss(t, d=0.8, g=0.035): a.add(hissy(d), t, g)
    def roll_cart(t0, t1, per0, per1, g=0.07):  # wooden wheels on a stony road
        n = int((t1 - t0) * SR); a.add(lp(brown(n), 300) * env(n, [(0, 0), (0.15, 1), ((t1 - t0) - 0.1, 1), (t1 - t0, 0)]), t0, g * 1.6); t = t0
        while t < t1: q = (t - t0) / (t1 - t0); a.add(lay(knock(300), thump(85, 0.1)), t, g); t += per0 + (per1 - per0) * q
    # the hook
    hiss(0.25, 1.4, 0.05); hiss(w('o1', 7), 0.9, 0.04)
    for t in (0.9, 2.3, 3.9): a.add(drip(900 + 90 * (t % 1)), t, 0.03)
    steps(shot('I looked! Everybody runs'), shot('what is happening to your boots'), 0.15, 0.08, 105)
    a.add(cracks(1.2, 14, 1), shot('the boots turn to stone') + 0.1, 0.28); a.add(cracks(0.9, 9, 2), w('o4', 26), 0.2); hiss(w('o4', 24), 0.5, 0.02)
    a.add(rustle(0.4), S('o5') - 0.15, 0.05)
    for i, (n_, d) in enumerate(((3, 0.5), (9, 0.6), (15, 0.6), (18, 0.6))): a.add(cracks(d, 8 + 2 * i, 10 + i), w('o5', n_) - 0.05, 0.2)
    a.add(plop(420, 0.14), w('o5', 23) + 0.5, 0.03); hiss(w('o6', 17), 0.7, 0.025); a.add(drip(), w('o6', 13), 0.03)
    # soup, pulling, a hammer
    p = w('a2', 4); n = int(1.0 * SR); a.add(lp(pink(n), 2400) * env(n, [(0, 0), (0.25, 1), (0.8, 0.8), (1.0, 0)]), p, 0.08); a.add(hp(noise(n), 3500) * env(n, [(0, 0), (0.3, 1), (1.0, 0)]), p + 0.25, 0.018)
    a.add(creak(0.7), w('a2', 7), 0.08); a.add(creak(0.6), w('a2', 8) + 0.4, 0.07)
    for t in (w('a2', 15) - 0.05, S('a3') - 0.12): a.add(lay(clang(1900) * 0.6, knock(700), thump(110, 0.2)), t, 0.2)
    # the king's party, and the head in the bag
    t0, t1 = shot('the king gave a party'), w('a4', -3)
    for t in np.arange(t0 + 0.3, t1 - 0.3, 0.83): a.add(lay(coin(1700) * 0.4, knock(1500) * 0.3), t, 0.03)
    a.add(cracks(0.9, 18, 3), t1 - 0.02, 0.3); hiss(w('a5', -3), 0.8, 0.045); a.add(rustle(0.3), w('a5', 8), 0.05); hiss(S('a6'), 0.9, 0.035)
    for i in range(2): a.add(cracks(0.35, 6, 20 + i), w('a6', 9) + 0.25 + i * 0.25, 0.2)
    a.add(shing(), w('a6', 5) - 0.2, 0.05); a.add(splash(0.8), w('a6', 30), 0.05); a.add(creak(0.8), w('a6', 34), 0.05)
    a.add(rustle(0.4), w('a7', 8), 0.05); a.add(knock(500), w('a7', 11) + 0.25, 0.06); a.add(clang(1300) * 0.6, w('a7', 18) + 0.2, 0.05)
    for t in np.arange(w('a7', 24), S('a8') - 0.4, 0.52): a.add(rustle(0.14), t, 0.03)
    a.add(whoosh(0.3, 700, 3200), w('a8', 1) - 0.1, 0.06); a.add(shing(3000), w('a8', 1) + 0.03, 0.09); a.add(whoosh(0.5, 400, 1800), w('a8', 3) - 0.05, 0.03)
    for i in range(6): a.add(lay(thump(100, 0.12), knock(600) * 0.4), w('a8', 7) + i * 0.17, 0.07)
    for t in np.arange(S('a8b') - 0.1, w('a8b', 11), 0.24): a.add(rustle(0.12), t, 0.03)
    hiss(w('a8b', 25) + 0.2, 0.9, 0.05); a.add(cracks(0.9, 18, 4), E('a8b', -0.12), 0.3); hiss(w('a10', 7), 0.9, 0.03); a.add(drip(), w('a10', 8), 0.035); a.add(drip(760), w('a10', 11) + 0.9, 0.03)
    # wheels
    a.add(cracks(1.0, 10, 5), S('b1') - 0.1, 0.18); a.add(lay(thump(60, 0.4), knock(300)), w('b1', 11) + 0.12, 0.14)
    a.add(whoosh(0.4, 900, 300), w('b1', 10) + 0.1, 0.02); roll_cart(shot('they put him on wheels'), S('b2b') - 0.4, 0.33, 0.27, 0.05); steps(shot('they put him on wheels'), S('b2b') - 0.4, 0.48, 0.045)
    roll_cart(w('b2b', 7), shot('they learned something'), 0.5, 0.22, 0.05); roll_cart(shot('half a statue rolls very fast'), shot('a very surprised goat'), 0.13, 0.085, 0.085)
    G = w('b2d', 10) - 0.15; roll_cart(G - 0.35, G + 0.6, 0.09, 0.09, 0.07); a.add(baa(), G + 0.08, 0.09); a.add(thump(110, 0.12), G + 0.45, 0.06)
    H = w('b2d', 14) + 0.1; roll_cart(H - 0.55, H, 0.085, 0.085, 0.09); a.add(lay(boom(1.0, 60) * 0.7, knock(260), clang(900) * 0.5, cracks(0.4, 8, 6) * 0.6), H, 0.34); a.add(plop(300, 0.12), H + 0.9, 0.02)
    for i in range(5): a.add(knock(380 - 30 * i), H + 0.18 + i * 0.13, 0.05)
    steps(shot('Rook got here first') + 0.1, shot('he brought a mirror'), 0.5, 0.05); a.add(coin(2300) * 0.6, w('b5', 11), 0.035); steps(w('b5', 30), w('b5', 41) + 0.2, 0.5, 0.045)
    bump = w('b5', 41) + 0.25; a.add(thump(85, 0.2), bump, 0.12); hiss(bump + 0.2, 0.7, 0.05); a.add(cracks(0.4, 14, 7), bump + 0.85, 0.3)
    a.add(shing(2600), w('b6', 12), 0.05); a.add(shing(2900), w('b8', 6), 0.045); a.add(cracks(1.7, 18, 8), S('b9') - 0.05, 0.26)
    for i in range(4): a.add(lay(knock(240), thump(120, 0.1)), w('b9', 17) + i * 0.45, 0.06)
    # the hundred kettles
    d = S('b11') - 0.3 - w('b10', 13); n = int(d * SR); t = t_axis(n); a.add((hp(noise(n), 3200) * 0.5 + bp(noise(n), 1800, 3000) * 0.5) * env(n, [(0, 0), (0.8, 0.6), (d * 0.75, 1), (d, 0)]), w('b10', 13), 0.05)
    a.add(clang(1200), w('b12', 12) + 0.3, 0.09); a.add(creak(0.5), S('b13'), 0.05); steps(S('b13') - 0.2, w('b13', 15), 0.62, 0.05, 80)
    for n_ in (16, 17, 18, 19): a.add(step(84), w('b13', n_) + 0.02, 0.09)
    a.add(drip(), w('b13', 20) + 0.2, 0.04); hiss(w('b13', 24), 1.3, 0.05)
    # she cries; the visitors; the pile of swords
    a.add(clang(1100), S('c1') + 0.35, 0.05); a.add(shing(), w('c2', 0) - 0.15, 0.06); a.add(whoosh(0.2, 800, 2200), w('c2', 8) + 0.1, 0.03); a.add(shing(2900), w('c2', 11) - 0.1, 0.05); a.add(shing(3100), w('c2', 12) - 0.1, 0.055)
    a.add(plop(980, 0.08), w('c3', 5) + 0.4, 0.035); a.add(plop(880, 0.08), w('c3', 5) + 1.1, 0.03); a.add(whoosh(0.5, 500, 1500), w('c4', 26), 0.02)
    n = int(1.0 * SR); a.add(lp(pink(n), 2400) * env(n, [(0, 0), (0.2, 1), (0.8, 0.7), (1.0, 0)]), w('c5', 10), 0.035)
    for i in range(3): a.add(lay(knock(1500) * 0.4, crunch() * 0.6), w('c5', 15) + 0.1 + i * 0.35, 0.05)
    for i in range(3): T = w('c5', 20) - 0.35 + i * 0.95; steps(T, T + 0.7, 0.2, 0.06); a.add(shing(2600 + 200 * i), T + 0.1, 0.035); a.add(cracks(0.3, 9, 30 + i), T + 0.85, 0.24)
    for i, (t, f, g) in enumerate(((w('c7', 2) + 0.35, 1100, 0.16), (w('c7', 7) + 0.25, 1350, 0.13), (w('c7', 13) - 0.05, 1900, 0.1), (w('c7', 16) - 0.05, 2050, 0.1), (w('c7', 19) - 0.05, 2700, 0.08))): a.add(clang(f), t + 0.24, g)
    a.add(cracks(1.2, 10, 9), w('c8', 6), 0.2)
    for i, n_ in enumerate((8, 13, 17)): a.add(cracks(0.9, 12 + 3 * i, 40 + i), w('c9', n_) - 0.05, 0.24)
    a.add(cracks(0.5, 10, 45), E('c10', 0.0), 0.22); a.add(lay(cracks(0.6, 26, 46), boom(1.2, 50) * 0.4), S('c11') - 0.28, 0.36)
    for t in (w('c11', 5) + 0.5, w('c12', 4) + 0.35): a.add(drip(820), t, 0.045)
    W0, W1 = w('c12', 16) - 0.2, w('c12', 26) + 0.1; steps(W0 + 0.4, W1 - 0.2, 0.5, 0.05, 110); hiss(W0 + 0.8, 0.8, 0.025); a.add(rustle(0.25), w('c12', 28), 0.05); a.add(rustle(0.2), w('c14', 5), 0.05); a.add(rustle(0.2), w('c14', 9), 0.05)
    bk = S('c16') - 0.22; a.add(knock(900), w('c15', 13) - 0.04, 0.22); a.add(cracks(max(0.5, bk - w('c15', 13)), 24, 50), w('c15', 13), 0.34); a.add(lay(boom(1.8, 48), cracks(0.9, 40, 51), crunch()), bk, 0.5)
    for i in range(10): a.add(lay(knock(420 + 60 * (i % 4)), thump(130, 0.08)), bk + 0.5 + i * 0.09 + 0.02 * (i % 3), 0.07)
    # the true story
    for i in range(3): a.add(clang(900 + 120 * i) * 0.6, w('d1', 14) + i * 0.3, 0.05)
    a.add(crackle(max(1.0, w('d1', 35) - w('d1', 26)), 16, 500, 5000), w('d1', 26), 0.05); a.add(knock(420), w('d2', 6) - 0.05, 0.08); a.add(growl(0.8), w('d2', 13) - 0.1, 0.12)
    see = w('d2', 18) - 0.1; steps(w('d2', 14) - 0.1, see - 0.2, 0.42, 0.045, 80); a.add(lay(thump(62, 0.4), rustle(0.3) * 0.5), see + 0.25, 0.14); steps(see + 0.5, see + 2.0, 0.13, 0.06, 105); a.add(knock(300), w('d2', 29) + 0.2, 0.05)
    for t in np.arange(S('d2b') - 0.1, S('d3') - 0.4, 0.75): a.add(lp(rustle(0.4), 2600), t, 0.05)
    n = int(3.0 * SR); a.add(lp(pink(n), 800) * env(n, [(0, 0), (1.6, 1), (3.0, 0)]), w('d3', 19) - 0.2, 0.12)
    for i, t in enumerate(np.arange(S('d4') + 0.4, S('d5') - 0.5, 1.35)): a.add(drip((880, 760, 990, 820)[i % 4]), t, 0.045)
    for t in np.arange(S('d4') + 0.2, w('d4', 14), 1.5): a.add(splash(0.3), t, 0.03)
    a.add(knock(900), w('d5', 34) + 0.35, 0.09); a.add(knock(980), w('d5', 34) + 0.6, 0.08)
    for i, t in enumerate(np.arange(S('d6') + 0.2, S('d7') - 0.4, 0.62)): a.add(bp(signal.sawtooth(2 * np.pi * (250 + 20 * (i % 3)) * t_axis(int(0.16 * SR))), 500, 1600) * env(int(0.16 * SR), [(0, 0), (0.03, 1), (0.16, 0)]), t, 0.02)
    a.add(splash(0.5), S('d7') + 0.5, 0.04)
    for i, t in enumerate((w('d8', 1) + 0.1, w('d8', 3), w('d8', 6), w('d8', 10))): a.add(cracks(0.8, 14, 60 + i), t, 0.24)
    for i in range(4): a.add(clang(1000 + 170 * i), E('d8', -0.15) + i * 0.07, 0.07)
    steps(S('d8b') - 0.2, w('d8b', 8) - 0.2, 0.31, 0.045, 95); steps(w('d8b', 12), w('d8b', 18) + 0.2, 0.24, 0.05, 105); hiss(w('d8b', 12) + 0.05, 0.6, 0.02); [a.add(knock(620 + 90 * i), w('d8b', 21) + 0.1 * i, 0.035) for i in range(3)]
    steps(S('d9') - 0.1, E('d9'), 0.5, 0.035); a.add(crackle(S('d11') - 0.3 - S('d10'), 18, 500, 5000), S('d10') - 0.1, 0.07); a.add(knock(700), w('d10', 3), 0.035)
    hiss(w('d11', 12), 0.9, 0.025); a.add(rustle(0.3), w('d11', 25) - 0.1, 0.04); a.add(creak(1.0), w('d11', 34), 0.04); a.add(creak(0.9), E('d11') + 3.2, 0.03)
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
