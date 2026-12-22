#!/usr/bin/env python3
"""Ep19 "We Found El Dorado, the City of Gold": soundtrack. Every cue sits on the voice timeline (build/ep19/timeline.json and
film/js/ep19/timing.js from audio/ep19_timing.py), the same numbers the picture uses; the beds follow the shot list
(build/ep19/shots.txt: EP=19 node render/render.mjs shots).

Voices (LOCKED, audio/voices/cast.json): dry and close. Sound stays calm: steady, low beds (no swells, nothing panned or
moving), few soft whooshes. Music: "The Golden One", a new tune for a wooden flute, small plucked strings and a hand drum:
quick and cheeky on the plucks for the race, on a tuba and xylophone for the tavern and Haldor, slow and wide on the flute for the
king at dawn, the gold raft and the sunset.
Usage: cbenv python audio/ep19_timing.py && EP=19 node render/render.mjs shots && python3 audio/ep19_audio.py"""
import json, os, re, subprocess, sys, wave
os.environ['EP'] = '19'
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
WT = json.loads(subprocess.run(['node', '-e', "import('./film/js/ep19/timing.js').then(m => console.log(JSON.stringify(m.WT)))"],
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

SETBED = {'river': ('river', 0.2), 'riverE': ('river', 0.2), 'falls': ('falls', 0.32), 'lip': ('falls', 0.34), 'jungle': ('jungle', 0.17), 'rain': ('rain', 0.17), 'night': ('night', 0.17), 'dawn': ('lake', 0.13),
          'lake': ('lake', 0.15), 'eve': ('night', 0.12), 'low': ('lake', 0.13), 'dark': ('cave', 0.08), 'tavern': ('room', 0.2), 'cave': ('falls', 0.12), 'carve': ('cave', 0.18), 'tomb': ('cave', 0.18), 'tunnel': ('cave', 0.2),
          'high': ('wind', 0.16), 'village': ('wind', 0.12), 'cut': ('river', 0.24), 'mudw': ('wind', 0.12), 'mudd': ('wind', 0.13), 'under': ('under', 0.24), 'port': ('room', 0.15), 'mapdesk': ('room', 0.12), 'sea': ('lake', 0.2),
          'tower': ('room', 0.17), 'museum': ('room', 0.13), 'aerial': ('wind', 0.14)}


# ------------------------------------------------------------------ music: The Golden One (D minor, F major when it opens up)
GOLD = [(62, 1.5), (65, .5), (67, 1), (69, 3), (0, .5), (67, .5), (69, 1), (72, 1.5), (69, .5), (67, 2), (65, 2),
        (62, 1.5), (65, .5), (67, 1), (69, 2), (74, 1.5), (72, .5), (69, 1), (67, 1), (65, 1), (62, 3), (0, 1)]           # 28 beats
G_CH = [(50, 57, 62, 65), (53, 60, 65, 69), (48, 55, 60, 64), (50, 57, 62, 65), (46, 53, 58, 62), (48, 55, 60, 64), (50, 57, 62, 65)]   # four beats each
G_MAJ = [(53, 60, 65, 69), (48, 55, 60, 64), (50, 57, 62, 65), (46, 53, 58, 62), (53, 60, 65, 69), (48, 55, 60, 64), (53, 60, 65, 69)]
RACE = [(62, 1), (62, 1), (65, 1), (67, 1), (69, 2), (67, 1), (65, 1), (67, 1), (67, 1), (69, 1), (72, 1), (69, 4), (62, 1), (62, 1), (65, 1), (67, 1), (69, 2), (74, 1), (72, 1), (69, 1), (67, 1), (65, 1), (64, 1), (62, 4)]
R_BASS = [38, 45, 38, 45, 36, 43, 38, 45, 34, 41, 36, 43, 38, 45, 38, 45]
JIG = [(62, 1), (0, 1), (65, 1), (62, 1), (69, 1), (0, 1), (67, 1), (65, 1), (64, 1), (0, 1), (67, 1), (64, 1), (70, 1), (69, 1), (67, 2), (65, 1), (0, 1), (69, 1), (65, 1), (72, 1), (0, 1), (70, 1), (69, 1), (67, 1), (65, 1), (64, 1), (61, 1), (62, 4)]
J_BASS = [38, 45, 38, 45, 36, 43, 36, 43, 41, 36, 41, 45, 33, 40, 38, 38]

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
def golden(m, t0, t1, beat, gain, major=False, inst=flute, harp=True, lead=True, dr=0, tr=0, trem=0.0):  # the big, slow version: chords, a harp-like run under the flute
    ch = G_MAJ if major else G_CH; t, b = t0, 0
    while t < t1 - 0.4:
        e = min(t1, t + 4 * beat); pad(m, t, min(t1, e + 0.6), [k + tr for k in ch[b % 7]], gain * 0.55, 1300, trem, att=0.6)
        if harp:
            for j in range(8):
                tt = t + j * beat / 2; c = ch[b % 7]
                if tt < t1 - 0.2: m.add(chara(hz(c[(0, 1, 2, 3, 2, 1, 2, 1)[j]] + tr + 12), beat), tt, gain * 0.42 * g_at(tt, t0, t1, 1.0))
        t = e; b += 1
    if lead: tune(m, t0, t1, beat, gain, GOLD, inst=inst, tr=tr + 12, fade=1.0, sus=1.0)
    if dr: drum(m, t0, t1, beat / 2, dr, 'x...x.o.')
def fall(m, t, gain=0.05): # a little tumble down for a joke
    for i, k in enumerate((81, 77, 74, 69, 65)): m.add(xylo(hz(k), 0.5), t + i * 0.075, gain)
def wah(m, t, gain=0.06): m.add(bone(hz(53), 0.28), t, gain); m.add(bone(hz(50), 0.7), t + 0.3, gain)

def score():
    m = Bus()
    # --- opening: the race tune on plucks, faster and higher as the water gets louder; everything stops at the edge
    e0 = E('o3', 0.12)
    tune(m, 1.2, S('o3', 0.3), 0.2, 0.06, RACE, R_BASS); drum(m, 1.2, S('o3', 0.3), 0.2, 0.09)
    tune(m, S('o2') - 0.1, S('o3', 0.3), 0.2, 0.03, RACE, inst=flute, tr=12)
    m.add(tuba(hz(38), 0.5), S('o3') + 0.05, 0.07)
    d = e0 - S('o3', 0.35); m.add(strings([hz(k) for k in (50, 57, 62, 66)], d + 0.2, att=d * 0.8, rel=0.15, bright=1900, trem=0.6), S('o3', 0.35), 0.04); m.add(roll(d, 0.1, 0.8), S('o3', 0.35), 0.05)
    m.add(stab((38, 50, 57, 62), 0.4), e0 + 0.02, 0.08); m.add(slide([(0, hz(86)), (0.8, hz(62))], 0.8), e0 + 0.75, 0.025)
    # the promise: dark, then the gold
    pad(m, S('o4') - 0.1, w('o4', 16), (38, 50, 57, 62), 0.045, 900); tune(m, S('o4') + 0.3, w('o4', 21), 0.55, 0.045, GOLD, inst=flute, tr=12, sus=1.0)
    pad(m, w('o4', 16), w('o4', 24), (38, 45, 53, 60), 0.045, 800)
    pad(m, w('o4', 22) - 0.1, E('o4') + 0.5, (53, 60, 65, 69, 72), 0.05, 2000); m.add(glint((77, 81, 84, 89, 93), 0.07), w('o4', -1) - 0.15, 0.05)
    golden(m, S('o5') - 0.15, S('a1') + 0.3, 0.42, 0.055, major=True, dr=0.1)
    # --- act 1: the tavern jig on tuba, xylophone and plucks
    jx = lambda f, d: lay(xylo(f, max(d, 0.35)) * 0.7, pizz(f, d) * 0.6)
    tune(m, S('a1') + 0.2, S('a2') - 0.15, 0.2, 0.05, JIG, J_BASS, inst=jx, tr=0)
    for i, t in enumerate((w('a2', 0), w('a2', 6), w('a2', 8), w('a2', 10))): m.add(stab([(50, 57, 62, 65), (53, 60, 65, 69), (55, 62, 67, 70), (57, 64, 69, 73)][i], 0.35), t - 0.03, 0.045); m.add(glint((86, 89, 93)), t + 0.25, 0.022)
    pad(m, S('a2'), E('a2') + 0.2, (50, 57, 62, 65), 0.035, 1600, trem=0.3)
    m.add(tuba(hz(45), 0.25), w('a3', 3) - 0.1, 0.06); m.add(tuba(hz(38), 0.5), w('a3', 3) + 0.15, 0.07)
    tune(m, S('a4') + 0.5, S('a5') - 0.1, 0.34, 0.035, [(50, 1), (0, 1), (53, 1), (0, 1), (56, 1), (0, 3)], inst=pizz)
    m.add(bell(hz(74), 2.0), w('a5', 5), 0.03)
    tune(m, S('a6'), w('a6', 17) - 0.1, 0.2, 0.045, JIG, J_BASS, inst=jx, tr=-2); fall(m, w('a6', 19) + 0.15); wah(m, E('a6') - 0.1, 0.045)
    # the race up the river, then the old expedition: low strings and a tired drum
    tune(m, S('a7') + 0.1, w('a7', 14), 0.2, 0.06, RACE, R_BASS); drum(m, S('a7') + 0.1, w('a7', 14), 0.2, 0.09); tune(m, S('a7') + 0.1, w('a7', 14), 0.2, 0.028, RACE, inst=flute, tr=12)
    pad(m, w('a7', 13), S('a7b') + 0.2, (38, 45, 50, 53), 0.045, 800, trem=0.2); tune(m, w('a7', 14), S('a7b') - 0.1, 0.4, 0.035, RACE, inst=pizz, tr=0)
    jq = lambda f, d: lay(tuba(f / 2, max(0.18, d * 0.7)) * 0.7, xylo(f, max(d, 0.35)) * 0.5)
    tune(m, S('a7b'), w('a7b', 12), 0.24, 0.045, JIG, None, inst=jq); m.add(slide([(0, hz(88)), (0.5, hz(62))], 0.5), w('a7b', 15) - 0.4, 0.022); m.add(lay(tuba(hz(33), 0.9), boom(1.4, 46) * 0.6), w('a7b', 15) + 0.16, 0.12); fall(m, w('a7b', 17), 0.035)
    drum(m, S('a8'), S('a9') - 0.1, 0.32, 0.11, 'x.ssx.s.'); pad(m, S('a8'), S('a9'), (38, 45, 53, 57), 0.04, 900); tune(m, S('a8') + 0.2, S('a9') - 0.1, 0.32, 0.035, RACE, inst=lambda f, d: bone(f, max(0.2, d), wah=False) * 0.7, tr=0)
    for i in range(3): m.add(stab((38, 45, 50, 56 + i), 0.3), w('a9', i) - 0.04, 0.05)
    tune(m, w('a9', 3), S('a10') - 0.1, 0.3, 0.045, [(50, 1), (0, 1), (53, 1), (0, 1), (52, 1), (0, 1), (49, 1), (0, 1)], [26 + 12, 33 + 12], inst=lambda f, d: lay(pizz(f, d), tuba(f / 2, 0.16) * 0.6))
    pad(m, S('a10'), E('a10') + 0.4, (38, 45, 50, 53), 0.05, 800); m.add(bell(hz(62), 3.0), w('a10', 9), 0.03); wah(m, E('a11') - 0.15, 0.05)
    pad(m, S('a12'), w('a12', 12), (38, 45, 50, 56), 0.035, 700, trem=0.25)
    for i in range(6): m.add(pizz(hz((50, 53, 56, 59, 62, 65)[i]), 0.25), w('a12', 9) + i * (E('a12') - w('a12', 9)) / 6, 0.04 + i * 0.004)
    m.add(stab((50, 57, 62, 68), 0.45), S('a13') - 0.08, 0.075)
    tune(m, S('a13', 0.4), w('a14', 15), 0.18, 0.055, RACE, R_BASS, tr=2); drum(m, S('a13', 0.4), w('a14', 15), 0.18, 0.09)
    d = S('b1') - w('a14', 17); m.add(strings([hz(k) for k in (45, 52, 57, 61)], d + 0.3, att=d * 0.8, rel=0.2, bright=1500, trem=0.6), w('a14', 17), 0.04); m.add(roll(d, 0.08, 0.7), w('a14', 17), 0.045)
    # --- act 2: over the edge
    m.add(slide([(0, hz(84)), (1.6, hz(50))], 1.6), E('b1') + 0.1, 0.022); pad(m, E('b1') + 0.1, E('b2') + 0.2, (50, 56, 62, 68), 0.045, 2000, trem=0.7, att=0.2)
    jt = lambda f, d: lay(tuba(f / 2, max(0.18, d * 0.7)) * 0.7, xylo(f, max(d, 0.35)) * 0.5)
    tune(m, S('b3') + 0.1, S('b4') - 0.2, 0.24, 0.05, JIG, None, inst=jt)
    pad(m, S('b4'), S('b6'), (38, 50, 57, 62), 0.045, 900); tune(m, S('b4') + 0.4, S('b6') - 0.2, 0.52, 0.045, GOLD, inst=flute, tr=12, sus=1.0); m.add(glint((74, 81, 86)), w('b5', 8), 0.03)
    m.add(tuba(hz(43), 0.3), S('b6') + 0.1, 0.05); m.add(tuba(hz(50), 0.5), w('b6', 7), 0.05)
    tune(m, S('b7'), w('b7', 9), 0.3, 0.04, [(50, 1), (0, 1), (53, 1), (0, 1), (57, 1), (0, 1), (56, 1), (0, 1)], inst=pizz); m.add(glint(), w('b7', 5), 0.04); pad(m, w('b7', 13), S('b8') - 0.1, (36, 43, 48, 54), 0.05, 700, trem=0.5)
    tune(m, S('b8') - 0.1, E('b8') + 1.2, 0.155, 0.065, RACE, R_BASS, tr=3); drum(m, S('b8') - 0.1, E('b8') + 1.2, 0.155, 0.11, 'x.xoxxxo'); tune(m, S('b8') - 0.1, E('b8') + 1.2, 0.155, 0.035, RACE, inst=lambda f, d: bone(f, max(0.14, d), wah=False), tr=3)
    golden(m, S('b9') - 0.3, S('b9b') - 0.1, 0.46, 0.06, major=True, dr=0.08); tune(m, S('b9b'), w('b9b', 25), 0.27, 0.042, JIG, J_BASS, inst=jt, tr=-2); m.add(glint((74, 77, 81)), w('b9b', 12), 0.03); wah(m, E('b9b') - 0.05, 0.045)
    m.add(stab((53, 60, 65, 69, 72), 0.4), w('b10b', 23) - 0.05, 0.05); m.add(glint((81, 84, 89, 93), 0.06), w('b10b', 23), 0.04); tune(m, S('b10'), w('b11', 4), 0.23, 0.05, RACE, [41, 48, 41, 48, 36, 43, 41, 48], tr=3); drum(m, S('b10'), w('b11', 4), 0.23, 0.07); tune(m, w('b11', 9), w('b11', 21), 0.23, 0.05, JIG, J_BASS, inst=chara, tr=3); m.add(glint((81, 84, 88)), w('b11', 21), 0.03); pad(m, w('b11', 21), S('b12'), (50, 57, 62, 65), 0.035, 1200)
    d = w('b12', 6) - S('b12'); m.add(strings([hz(k) for k in (48, 55, 60, 64)], d + 0.1, att=d * 0.8, rel=0.15, bright=1500), S('b12'), 0.045)
    golden(m, w('b12', 6) - 0.1, w('b12', 20) - 0.1, 0.5, 0.06, major=True)
    for i, k in enumerate((20, 22, 24)): m.add(tuba(hz((50, 48, 45)[i]), 0.3), w('b12', k), 0.05)
    wah(m, E('b13') + 0.05, 0.06)
    # --- act 3: the golden one
    tune(m, S('c1') + 0.1, S('c2') - 0.1, 0.25, 0.04, JIG, J_BASS, inst=chara, tr=0)
    pad(m, S('c2'), w('c2', 9), (50, 57, 62, 65), 0.035, 1100)
    for i, k in enumerate((62, 65, 69, 74, 77)): m.add(chara(hz(k + 12), 1.0), w('c2', 9) + i * 0.09, 0.045)
    pad(m, w('c2', 9), S('c3'), (50, 57, 62, 65, 69), 0.045, 1700); m.add(boom(3.0, 46), w('c2', 17) - 0.02, 0.12); m.add(glint((86, 89, 93, 98)), w('c2', 20), 0.045)
    golden(m, S('c3') - 0.1, w('c3', 33), 0.56, 0.06, dr=0.1); m.add(glint((81, 86, 89, 93, 98), 0.09), w('c3', 33), 0.05)
    golden(m, w('c3', 33) - 0.05, w('c4', 24) - 0.1, 0.54, 0.062, major=True, dr=0.1); pad(m, w('c4', 24) - 0.2, S('c5') + 0.1, (53, 60, 65), 0.03, 900)
    m.add(boom(3.5, 44), w('c5', 3), 0.14); m.add(crash(2.6), w('c5', 3), 0.045); golden(m, w('c5', 3), S('c6') - 0.2, 0.6, 0.06, major=True, dr=0)
    for i in range(12): m.add(celesta(hz((89, 86, 84, 81, 77, 74)[i % 6]), 1.4), w('c5', 7) + i * 0.38, 0.022)
    m.add(stab((50, 56, 62, 68), 0.3), S('c6') - 0.05, 0.06); m.add(tuba(hz(38), 0.4), E('c6'), 0.05)
    tune(m, w('c7', 5) - 0.1, E('c7') + 0.85, 0.16, 0.06, RACE, R_BASS, tr=2); drum(m, w('c7', 5) - 0.1, E('c7') + 0.85, 0.16, 0.1); m.add(slide([(0, hz(62)), (0.6, hz(86))], 0.6), E('c7') + 0.85, 0.03)
    tune(m, S('c8') + 0.1, S('c9') - 0.3, 0.3, 0.045, JIG, None, inst=jt)
    drum(m, S('c9') + 0.4, w('c10b', 13), 0.3, 0.1, 'x.o.x.oo'); drum(m, S('c11'), S('c12') - 0.2, 0.3, 0.1, 'x.o.x.oo'); m.add(bell(hz(65), 3.0), w('c5b', 18), 0.05); m.add(stab((53, 60, 65, 69, 77), 0.5), w('c5b', 18), 0.05); tune(m, S('c9') + 0.4, w('c9', 30), 0.3, 0.045, RACE, R_BASS, inst=pizz); m.add(glint((86, 91, 95, 98)), w('c9', 34) - 0.1, 0.045)
    tune(m, S('c10'), w('c10b', 13), 0.3, 0.045, RACE, R_BASS, tr=2, inst=pizz); pad(m, w('c10b', 13), S('c11') + 0.1, (38, 45, 50, 56), 0.05, 800, trem=0.4); tune(m, S('c11'), w('c11', 22), 0.3, 0.045, RACE, R_BASS, tr=3, inst=lambda f, d: lay(pizz(f, d), tuba(f / 2, 0.2) * 0.5)); wah(m, E('c11') - 0.1, 0.05)
    golden(m, S('c12') - 0.1, S('c12b') - 0.1, 0.52, 0.055, major=True); tune(m, S('c12b'), w('c12b', 10) - 0.2, 0.27, 0.042, JIG, J_BASS, inst=jt); m.add(lay(tuba(hz(38), 0.7), boom(1.0, 50) * 0.5), w('c12b', 10) - 0.12, 0.1); wah(m, w('c12b', 15) + 0.1, 0.045); m.add(bell(hz(62), 2.6), w('c13', 8) - 0.05, 0.04); pad(m, w('c13', 8), S('d1') + 0.2, (50, 56, 62), 0.045, 1000, trem=0.4)
    # --- act 4: the true story grows, and so does the band
    G0 = [w('d1', 20), w('d1', 23), w('d1', 26), w('d1', 29)]
    tune(m, S('d1'), S('d2') - 0.1, 0.24, 0.045, JIG, J_BASS, inst=pizz)
    for i, t in enumerate(G0): m.add(stab([(62, 65, 69), (57, 62, 65, 69), (50, 57, 62, 65, 69), (38, 50, 57, 62, 65, 69, 74)][i], 0.35 + i * 0.1), t - 0.05, 0.04 + 0.012 * i)
    m.add(crash(2.0), G0[3], 0.04)
    tune(m, S('d2'), w('d2', 22), 0.3, 0.04, GOLD, [38, 45, 36, 43], inst=pizz, tr=12, step_=4, sus=1.2); m.add(slide([(0, hz(74)), (0.7, hz(57))], 0.7), w('d2', 22) + 0.4, 0.02)
    tune(m, S('d3'), S('d4') - 0.3, 0.24, 0.045, JIG, J_BASS, inst=jt); m.add(stab((50, 57, 62, 66), 0.3), E('d4') + 0.02, 0.05)
    golden(m, S('d5') + 0.1, w('d5', 19), 0.44, 0.05, dr=0.09); pad(m, w('d5', 19), w('d5', 30), (46, 53, 58, 62), 0.045, 900); tune(m, w('d5', 19), w('d5', 30) - 0.1, 0.6, 0.04, [(74, 1.5), (72, .5), (69, 2), (67, 1.5), (65, .5), (62, 4)], inst=flute, sus=1.0)
    m.add(boom(2.0, 42), w('d5', 33) + 0.14, 0.12)
    pad(m, S('d6'), w('d6', 14), (38, 50, 57, 62), 0.04, 900, trem=0.15); tune(m, S('d6') + 0.3, w('d6', 14), 0.5, 0.035, GOLD, inst=flute, tr=12, sus=1.0); m.add(glint((74, 81, 86, 89, 93), 0.08), w('d6', 16), 0.045)
    golden(m, S('d7') - 0.15, S('d9') - 0.2, 0.58, 0.068, major=True, dr=0.09); m.add(boom(3.0, 46), S('d7') - 0.1, 0.12)
    # lasers over the trees: a light, quick pulse
    t, i = S('d9') + 0.2, 0
    while t < S('d10') - 0.4: m.add(celesta(hz((74, 81, 77, 84, 81, 86)[i % 6]), 0.5), t, 0.022 * g_at(t, S('d9') + 0.2, S('d10') - 0.4, 1.5)); t += 0.19; i += 1
    pad(m, S('d9'), w('d9', 21), (50, 57, 62, 65), 0.035, 1500); m.add(boom(3.0, 44), w('d9', 26), 0.1); golden(m, w('d9', 21), S('d10') - 0.1, 0.5, 0.055, major=True, dr=0.1)
    tune(m, S('d10'), S('d11') - 0.4, 0.25, 0.04, JIG, J_BASS, inst=jt); wah(m, E('d10') + 0.02, 0.04)
    golden(m, S('d11'), S('d12') - 0.3, 0.56, 0.05, major=True)
    m.add(tuba(hz(45), 0.35), w('d12', 3) - 0.1, 0.045); m.add(tuba(hz(41), 0.6), w('d12', 5), 0.05); m.add(slide([(0, hz(69)), (0.65, hz(81)), (1.25, hz(65))], 1.25), E('d12') + 0.16, 0.018)
    golden(m, S('d13') - 0.1, S('d13b') - 0.15, 0.54, 0.055, major=True, dr=0.08); tune(m, S('d13b'), w('d13b', 15), 0.27, 0.042, JIG, J_BASS, inst=jt, tr=-2); wah(m, E('d13b') + 0.05, 0.045); golden(m, S('d14') - 0.1, DUR - 0.8, 0.54, 0.055, major=True, dr=0.08); m.add(bell(hz(65), 3.5), DUR - 3.3, 0.04)
    return m.x


# ------------------------------------------------------------------ sound effects (single events, all in the middle)
def fx():
    a = Bus()
    # beds from the shot list; runs of shots with the same bed are one bed
    runs = []
    for t0, t1, st, _ in SHOTS:
        k, g = SETBED.get(st, ('room', 0.1))
        if runs and runs[-1][2] == k and abs(runs[-1][3] - g) < 0.06: runs[-1][1] = t1
        else: runs.append([t0, t1, k, g])
    for r in runs: bed(a, *r)
    e0 = E('o3', 0.12); n = int((e0 - S('o2')) * SR)
    if n > 0: a.add(norm(lp(pink(n), 1500)) * np.linspace(0, 1, n) ** 1.6, S('o2'), 0.16)                                    # the waterfall comes closer
    a.add(creak(0.7), e0 + 0.5, 0.1); a.add(whoosh(0.9, 2600, 300), e0 + 0.9, 0.06)
    def paddles(t0, t1, per=1.3, g=0.05):
        t = t0
        while t < t1: a.add(splash(0.35), t, g); t += per
    def steps(t0, t1, per=0.46, g=0.05, f=95):
        t, i = t0, 0
        while t < t1: a.add(step(f + (i % 2) * 8), t, g); t += per; i += 1
    paddles(w('o1', 7), S('o3'), 1.3); a.add(glint(), w('o4', -1) + 0.1, 0.03)
    steps(S('o4') + 0.2, w('o4', 16), 0.55, 0.05, 80); steps(S('o5'), E('o5') + 0.3)
    # the tavern
    a.add(crackle(S('a7') - S('a1'), 14, 500, 5000), S('a1'), 0.05); a.add(knock(420), S('a1') + 0.7, 0.1); a.add(rustle(), w('a1', 15) - 0.1, 0.07); a.add(coin(), w('a1', 12), 0.03)
    a.add(rustle(0.5), S('a2') + 0.05, 0.07); a.add(lay(thump(62, 0.5), rustle(0.2) * 0.4), w('a3', 3) - 0.05, 0.2)
    for i in range(7): a.add(rustle(0.09), w('a6', 19) + i * 0.09, 0.09)
    # the river, the jungle and the old expedition
    paddles(S('a7') + 0.2, w('a7', 13), 1.0); steps(w('a7', 14), S('a7b'), 0.5, 0.05)
    for i in range(2): a.add(lay(thump(140, 0.12), coin(1500) * 0.3), w('a7b', 6) + 0.26 + i * 0.2, 0.12)
    for i in range(4): a.add(lay(thump(95, 0.16), rustle(0.12) * 0.4), w('a7b', 8) + 0.26 + i * 0.16, 0.12)
    a.add(lay(boom(1.6, 48), thump(60, 0.5), rustle(0.3) * 0.4), w('a7b', 15) + 0.16, 0.34); steps(S('a8') + 0.1, S('a9'), 0.5, 0.06, 78)
    a.add(hissy(), w('a9', 0) + 0.05, 0.05); a.add(growl(0.9), w('a9', 1), 0.12); a.add(plop(300), w('a9', 2) + 0.2, 0.03)
    for k in (9, 14, 20): a.add(crunch(), w('a9', k) + 0.25, 0.08)
    a.add(croak(), w('a9', 12) + 0.1, 0.05); steps(S('a10'), S('a11') - 0.2, 0.62, 0.05, 75)
    a.add(crackle(S('a14') - S('a11'), 16, 500, 5000), S('a11'), 0.05); a.add(rustle(0.5), E('a12') - 0.4, 0.07); a.add(whoosh(0.3, 800, 2500), S('a13') - 0.05, 0.03)
    paddles(S('a14'), w('a14', 9), 0.9)
    for i in range(6): a.add(knock(650 + 60 * (i % 2)), w('a14', 9) + 0.1 + i * 0.3, 0.09)
    paddles(w('a14', 14), S('b1') - 1, 1.2); d = S('b1') - w('a14', 17); a.add(norm(lp(pink(int(d * SR)), 1500)) * np.linspace(0, 1, int(d * SR)) ** 1.4, w('a14', 17), 0.15)
    # over the edge
    a.add(creak(0.8), S('b1') + 0.3, 0.09); a.add(whoosh(1.4, 400, 2600), E('b1') + 0.1, 0.07); sp = E('b2', 0.12); a.add(lay(splash(2.2), boom(1.6, 50) * 0.5), sp + 0.03, 0.4)
    for i in range(3): a.add(plop(260 + i * 70), sp + 1.4 + i * 0.5, 0.05)
    paddles(S('b3') + 0.8, S('b4') - 0.2, 0.9, 0.04)
    for t in np.arange(S('b4') + 0.8, S('b7'), 1.7): a.add(plop(820, 0.09), t, 0.035)
    a.add(crackle(S('b9') - w('b4', 14), 14, 500, 5000), w('b4', 14), 0.04)
    a.add(coin(3200), w('b7', 9), 0.035); a.add(knock(280), w('b7', 13), 0.12); a.add(lp(brown(int(1.6 * SR)), 200) * np.linspace(0, 1, int(1.6 * SR)), S('b8') - 1.6, 0.22)
    d = E('b8') + 1.3 - S('b8'); n = int(d * SR); t = t_axis(n); a.add(lp(brown(n), 240) * (0.75 + 0.25 * np.sin(2 * np.pi * 3.1 * t)) * env(n, [(0, 0.8), (d - 0.4, 1), (d, 0)]), S('b8'), 0.34); steps(S('b8'), E('b8') + 1.0, 0.17, 0.06, 105)
    steps(S('b9'), S('b9b') - 0.1, 0.5, 0.045); paddles(S('b9b') + 0.3, w('b9b', 26), 1.45, 0.045); paddles(S('d13b') + 0.2, E('d13b') + 1.0, 1.08, 0.04); a.add(plop(430, 0.14), w('d13b', 17) + 0.45, 0.045); a.add(plop(520, 0.14), w('b9b', 12), 0.05)
    a.add(lay(dig() * 0.6, plop(200, 0.2)), w('b10b', 10), 0.1); d = w('b10b', 18) - w('b10b', 14); a.add(crackle(max(0.5, d), 40, 500, 5000), w('b10b', 14), 0.08)
    for i in range(5): a.add(plop(700 + 60 * i, 0.08), w('b10b', 14) + 0.3 + i * 0.22, 0.03)
    n = int(1.2 * SR); a.add(hp(noise(n), 3000) * env(n, [(0, 0), (0.2, 1), (0.8, 0.6), (1.2, 0)]), w('b10b', 19), 0.022); a.add(lay(knock(900), knock(520) * 0.8, crunch()), w('b10b', 23) - 0.04, 0.16)
    for i in range(9):
        t = S('b10') + 0.5 + i * 0.62
        if t < S('b10b') - 0.2: a.add(coin(2300 + 90 * (i % 3)) * 0.6, t, 0.03)
    a.add(crackle(S('b11') - S('b10'), 12, 500, 5000), S('b10'), 0.03); a.add(rustle(0.3), w('b11', 15), 0.06); a.add(glint(), w('b11', 18), 0.03); steps(S('b12'), w('b12', 6), 0.6, 0.05)
    # the lake and the king at dawn
    for i in range(6): a.add(plop(900 + 80 * (i % 3), 0.07), S('c1') + 0.6 + i * 0.7, 0.025)
    n = int(1.6 * SR)
    for t in (w('c3', 24), w('c3', 24) + 1.9): a.add(bp(noise(n), 600, 2600) * env(n, [(0, 0), (0.3, 1), (1.1, 0.8), (1.6, 0)]), t, 0.022)
    paddles(S('c4') + 0.4, w('c4', 24), 1.5, 0.05)
    for i in range(16): a.add(plop(380 + 40 * (i % 7), 0.12), w('c5', 3) + 1.05 + i * 0.085, 0.05)
    a.add(splash(0.9), w('c5', 3) + 1.1, 0.12)
    T0 = w('c5b', 2) - 0.1; a.add(whoosh(0.5, 500, 2000), T0, 0.03); a.add(splash(1.4), T0 + 0.86, 0.22)
    for i in range(9): a.add(plop(340 + 60 * (i % 4), 0.12), w('c5b', 6) + 0.2 + i * 0.3, 0.03)
    a.add(splash(0.6), w('c5b', 15) - 0.1, 0.07)
    # Haldor's jump
    JG = E('c7', -0.1); steps(w('c7', 5), JG + 0.9, 0.2, 0.07, 80); a.add(lay(splash(2.0), boom(1.4, 52) * 0.4), JG + 1.58, 0.36); a.add(plop(240, 0.2), S('c8') + 1.0, 0.05)
    # buckets, the cut, mud and sun
    F0 = w('c10b', 19) - 0.25; n = int(2.8 * SR); a.add(lp(brown(n), 260) * env(n, [(0, 0), (0.3, 1), (1.7, 0.9), (2.8, 0)]), F0 - 0.1, 0.36)
    for i in range(14): a.add(lay(thump(70 + 6 * (i % 5), 0.3), knock(240 + 40 * (i % 3)) * 0.5), F0 + 0.9 + i * 0.13, 0.1)
    a.add(coin(2500), S('c10b') + 0.5, 0.03)
    for t in np.arange(S('c9') + 1.0, w('c9', 30), 1.57): a.add(splash(0.3), t, 0.05)
    a.add(coin(2500), w('c9', 34), 0.05)
    for i, t in enumerate(np.arange(S('c10') + 0.5, S('c10b') - 0.1, 0.42)): a.add(dig(), t, 0.05)
    for t in np.arange(S('c11') + 0.2, w('c11', 24), 0.46): a.add(lay(thump(70, 0.18), bp(noise(int(0.16 * SR)), 300, 1800) * np.exp(-t_axis(int(0.16 * SR)) * 18) * 0.5), t, 0.06)
    a.add(plop(170, 0.35), w('c11', 23), 0.1); h0 = w('c11', 28)
    for j in range(-1, 6):
        t = h0 + (j + 0.85) / 1.1
        if w('c11', 25) < t < S('c12') - 0.1: a.add(lay(knock(1900) * 0.6, coin(1700) * 0.5, thump(130, 0.1)), t, 0.13)
    for t in np.arange(S('c12b') + 0.35, w('c12b', 10) - 0.5, 1 / 0.75): a.add(dig(), t, 0.09)
    a.add(lay(boom(1.2, 60) * 0.7, thump(80, 0.4), knock(420)), w('c12b', 10) - 0.12, 0.28); a.add(plop(520, 0.12), w('c12b', 15) + 0.12, 0.045)
    n = int(3.2 * SR); a.add(bp(pink(n), 1200, 8500) * env(n, [(0, 0), (0.3, 1), (2.2, 0.8), (3.2, 0)]) * 0.16, S('c12') - 0.1, 0.2)
    # the true story
    for i, k in enumerate((20, 23, 26, 29)): a.add(plop(500 - 60 * i, 0.14), w('d1', k) - 0.1, 0.06)
    a.add(plop(500, 0.14), w('d1', 8) - 0.1, 0.05)
    for t in np.arange(S('d2') + 0.6, w('d2', 14), 0.27): a.add(rustle(0.16), t, 0.035)
    a.add(croak(), S('d3') + 0.7, 0.05); a.add(croak(), E('d3') + 0.2, 0.05)
    a.add(creak(1.0), S('d5') + 0.8, 0.06); a.add(creak(0.9), w('d5', 19) + 0.3, 0.045)
    n = int(1.4 * SR); a.add(bp(noise(n), 1500, 4000) * (np.sin(2 * np.pi * 11 * t_axis(n)) > 0) * env(n, [(0, 0), (0.1, 1), (1.4, 0)]), w('d5', 28), 0.012)
    a.add(whoosh(0.22, 700, 2600), w('d5', 33) - 0.05, 0.05); a.add(lay(knock(260), thump(90, 0.2)), w('d5', 33) + 0.12, 0.16); a.add(thump(180, 0.1), w('d5', 33) + 0.68, 0.06)
    steps(S('d6') + 0.3, w('d6', 14), 0.7, 0.05, 85); a.add(creak(0.4), S('d6') + 1.4, 0.03)
    for t in np.arange(S('d6') + 0.9, S('d7'), 1.9): a.add(plop(820, 0.09), t, 0.03)
    # the plane and the lasers
    T9 = w('d9', 24) - S('d9'); n = int(T9 * SR); t = t_axis(n); a.add(lp(sum(np.sin(2 * np.pi * 92 * k * t) / k for k in range(1, 7)), 700) * env(n, [(0, 0), (0.8, 1), (T9 - 1.2, 0.8), (T9, 0)]), S('d9'), 0.022)
    d = w('d9', 24) - w('d9', 15); n = int(d * SR); t = t_axis(n); a.add((np.sin(2 * np.pi * 880 * t) + 0.5 * np.sin(2 * np.pi * 1320 * t)) * (0.6 + 0.4 * np.sin(2 * np.pi * 12 * t)) * env(n, [(0, 0), (0.2, 1), (d - 0.4, 0.8), (d, 0)]), w('d9', 15), 0.009)
    # Haldor's coin
    a.add(coin(), S('d12') + 0.1, 0.03); TS = E('d12', 0.1); a.add(whoosh(0.3, 600, 2200), TS, 0.035); a.add(coin(3100), TS + 0.08, 0.05); a.add(lay(plop(520, 0.18), splash(0.25) * 0.4), TS + 1.31, 0.14)
    a.add(plop(300, 0.2), S('d14') + 0.1, 0.05); a.add(coin(2600) * 0.6, S('d14') + 6.05, 0.03); steps(w('d14', 22), E('d14') + 2.5, 0.5, 0.035)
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
    if CFG.get('estimate') and not os.environ.get('PREVIEW'): sys.exit(f"build/ep19/timeline.json has estimated lines ({CFG['estimate']}): run ep19_timing.py on the takes first (PREVIEW=1 to go on)")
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
