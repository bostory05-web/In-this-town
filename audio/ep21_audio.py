#!/usr/bin/env python3
"""Ep21 "We Got Lost in the Minotaur's Maze": soundtrack. Every cue sits on the voice timeline (build/ep21/timeline.json, film/js/ep21/timing.js)
or on an exact event of the picture (build/ep21/events.json: doors, jumps, hits, roars; written by EP=21 node render/render.mjs shots).

New since Ep20: the effects are REAL recordings (audio/sfx, all CC0, made by audio/sfx_make.py), about 6 dB louder, with the
echo of the place they happen in (stone corridor, painted hall, jar room, staircase ...); the voices stay dry and close. Effects
duck under the voices and hit at full level between the lines. Nothing pans or swells. Music: SNEAK (the maze), RUN (everybody
runs), PALACE (flute and frame drum), and STAR, the lullaby of Asterion, sad in the room of stars, in the major at the end.
Usage: cbenv python audio/ep21_timing.py && EP=21 node render/render.mjs shots 2>/dev/null | grep -P "^\\d" > build/ep21/shots.txt && python3 audio/ep21_audio.py"""
import json, os, re, subprocess, sys, wave
os.environ['EP'] = '21'
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
import soundfile as sf
from scipy import signal
import build_audio as B
from build_audio import (SR, N, DUR, CFG, BUILD, ROOT, Bus, rng, t_axis, lp, hp, bp, noise, pink, brown, env, norm,
                         strings, bell, celesta, boom, thump, ffmpeg_to_48k)
from ep5_audio import hz
from ep7_audio import pluck, pluck_bass, knock, CAST
from ep8_audio import stab, tuba, xylo, roll, slide, lay, bone

LINES = {L['id']: L for L in CFG['lines']}
def S(i, f=0.0): return LINES[i]['at'] + f * LINES[i]['dur']
def E(i, o=0.0): return LINES[i]['at'] + LINES[i]['dur'] + o
WT = json.loads(subprocess.run(['node', '-e', "import('./film/js/ep21/timing.js').then(m => console.log(JSON.stringify(m.WT)))"],
                               cwd=ROOT, capture_output=True, text=True, check=True).stdout)
def w(i, word, n=0, o=0.0):  # when a word of a line starts
    c = 0
    for q in WT[i]:
        k = re.sub(r"[^a-z']", '', q[0].lower().replace('\u2019', "'"))
        if k == word or k == word + "'s":
            if c == n: return q[1] + o
            c += 1
    raise KeyError(f'no word {word} #{n} in {i}')
SHOTS = []  # t0 t1 set name
for q in open(os.path.join(BUILD, 'shots.txt')):
    p = q.split(None, 3)
    if len(p) == 4: SHOTS.append((float(p[0]), float(p[1]), p[2], p[3].strip()))
EV = json.load(open(os.path.join(BUILD, 'events.json')))
def shot(name): return next(q[0] for q in SHOTS if q[3] == name)  # start of the shot with this name
def shot1(name): return next(q[1] for q in SHOTS if q[3] == name)  # and its end
def set_at(t): return next((q[2] for q in SHOTS if q[0] <= t < q[1]), SHOTS[-1][2])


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

def aulos(f, dur=0.6):  # the old double pipes: two thin reeds a hair apart, soft at the start, a slow late vibrato
    n = int((dur + 0.14) * SR); t = t_axis(n); x = 0
    for d in (0.997, 1.003):
        ph = 2 * np.pi * np.cumsum(f * d * (1 + 0.005 * np.sin(2 * np.pi * 4.8 * t) * np.clip((t - 0.3) / 0.5, 0, 1))) / SR
        x = x + sum(np.sin(k * ph) * a for k, a in ((1, 1), (2, 0.35), (3, 0.42), (4, 0.12), (5, 0.16)))
    return lp(x, min(5200, f * 6)) * env(n, [(0, 0), (0.07, 1), (max(0.08, dur - 0.1), 0.78), (dur + 0.14, 0)]) * 0.26


# ------------------------------------------------------------------ music: E minor, dark and quick; STAR ends in G major
RUN = [(64, 1), (67, 1), (71, 1), (67, 1), (72, 1), (71, 1), (69, 1), (67, 1), (66, 1), (69, 1), (72, 1), (69, 1), (71, 2), (59, 1), (63, 1), (64, 1), (67, 1), (71, 1), (76, 1), (74, 1), (72, 1), (71, 1), (69, 1), (67, 1), (66, 1), (67, 1), (69, 1), (64, 2), (64, 1), (63, 1)]
R_BASS = [40, 47, 40, 47, 45, 52, 47, 47, 40, 47, 45, 52, 47, 47, 40, 47]
SNEAK = [(52, 1), (0, 1), (55, 1), (54, 1), (52, 1), (0, 1), (58, 1), (59, 1), (0, 1), (57, 1), (55, 1), (54, 1), (51, 1), (0, 1), (52, 1), (0, 1)]
S_BASS = [40, 47, 40, 46, 45, 40, 47, 40]
PALACE = [(76, 2), (78, 1), (79, 1), (78, 1), (76, 1), (74, 2), (76, 1), (74, 1), (71, 1), (69, 1), (71, 3), (0, 1), (76, 2), (79, 1), (81, 1), (83, 2), (81, 1), (79, 1), (78, 1), (76, 1), (74, 1), (78, 1), (76, 3), (0, 1)]
P_BASS = [40, 47, 45, 47, 40, 47, 40, 47, 40, 47, 45, 47, 50, 47, 40, 47]
SONG = [(71, 1.5), (72, .5), (71, 1), (67, 1), (69, 1.5), (71, .5), (69, 1), (64, 1), (66, 1.5), (67, .5), (69, 1), (74, 1), (71, 4), (76, 1.5), (74, .5), (72, 1), (71, 1), (72, 1.5), (71, .5), (69, 1), (67, 1), (66, 1.5), (67, .5), (69, 1), (63, 1), (64, 3), (0, 1)]
S_CH = [(52, 59, 64, 67), (45, 57, 60, 64), (50, 57, 62, 66), (43, 55, 59, 62), (48, 55, 60, 64), (45, 57, 60, 64), (47, 54, 59, 63), (52, 59, 64, 67)]
SMAJ = [(74, 1.5), (76, .5), (74, 1), (71, 1), (72, 1.5), (74, .5), (72, 1), (67, 1), (69, 1.5), (71, .5), (72, 1), (78, 1), (74, 4), (79, 1.5), (78, .5), (76, 1), (74, 1), (76, 1.5), (74, .5), (72, 1), (71, 1), (69, 1.5), (71, .5), (72, 1), (66, 1), (67, 3), (0, 1)]
S_MAJ = [(43, 55, 59, 62), (48, 55, 60, 64), (50, 57, 60, 66), (43, 55, 59, 62), (52, 55, 59, 64), (45, 57, 60, 64), (50, 57, 60, 66), (43, 55, 59, 62)]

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


def score():
    m = Bus(); jt = lambda f, d: lay(tuba(f / 2, max(0.18, d * 0.7)) * 0.7, xylo(f, max(d, 0.35)) * 0.5); jx = lambda f, d: lay(xylo(f, max(d, 0.35)) * 0.6, chara(f, d) * 0.8); br = lambda f, d: bone(f, max(0.14, d), wah=False); low = lambda f, d: lay(pizz(f, d), pizz(f * 2, d) * 0.4)
    stars_ = lambda f, d: celesta(f, max(0.7, d * 1.4)) * 0.8
    def chase(a_, b_, tr=0, g=0.055, u=0.125): tune(m, a_, b_, u, g, RUN, R_BASS, tr=tr, fade=0.12); drum(m, a_, b_, u, g * 2, 'xoxoxxox', fade=0.12); tune(m, a_, b_, u, g * 0.5, RUN, inst=br, tr=tr, fade=0.12)
    def rise(t0, t1, ch=(52, 59, 63, 66), g=0.045): d = t1 - t0; m.add(strings([hz(k) for k in ch], d, att=d * 0.85, rel=0.1, bright=1900, trem=0.7), t0, g)
    def hit(t, g=0.075, ch=(40, 52, 58, 64)): m.add(stab(ch, 0.45), t, g); m.add(boom(2.2, 41), t, g * 1.5)
    def dread(t0, t1, g=0.05): pad(m, t0, t1, (40, 47, 52, 58), g, 800, trem=0.4, att=0.5)
    def sneak(t0, t1, u=0.28, g=0.042, tr=0, bass=True, inst=None): tune(m, t0, t1, u, g, SNEAK, S_BASS if bass else None, inst=inst or low, tr=tr)
    def button(t, g=0.05): m.add(tuba(hz(47), 0.25), t, g); m.add(tuba(hz(40), 0.5), t + 0.27, g * 1.1)  # the end of a joke
    # --- the hook: almost nothing, then the string pulls
    dread(0.0, S('o2') + 0.2, 0.055); m.add(boom(2.6, 40), 0.03, 0.12)
    for i, q in enumerate(('people', 'maze', 'four', 'standing')): m.add(bell(hz((71, 74, 76, 79)[i]), 1.8), w('o1', q, 1 if q == 'four' else 0), 0.022)
    rise(w('o1', 'here'), E('o2') - 0.5, (59, 64, 66, 70), 0.045); hit(E('o2') - 0.55, 0.06)
    sneak(S('o3') + 0.1, S('o5') - 0.2, 0.3, 0.036); dread(S('o5') - 0.2, EV['yank'], 0.05); rise(E('o5'), EV['yank'] + 0.02, (58, 64, 67, 70), 0.05)
    hit(EV['yank'], 0.085); chase(EV['yank'] + 0.1, S('o7') - 0.1, 0); chase(S('o7') - 0.1, w('o7', 'now') - 0.1, 2, 0.045)
    dread(w('o7', 'now') - 0.1, w('o7', 'and') - 0.1, 0.05); tune(m, w('o7', 'now'), w('o7', 'and') - 0.1, 0.25, 0.045, [(40, 1), (40, 1), (41, 1), (40, 1)], inst=br); chase(w('o7', 'and') - 0.1, S('o8') - 0.1, 3, 0.045); m.add(tuba(hz(41), 0.5), w('o7', 'strong'), 0.07)
    lament(m, S('o8') - 0.1, shot('and this one has horns') - 0.05, 0.42, 0.055, dr=0.08); hit(shot('and this one has horns'), 0.09, (40, 47, 52, 58)); dread(shot('and this one has horns'), S('a1') - 0.3, 0.06)
    # --- act 1
    chase(S('a1') - 0.2, S('a2') - 0.1, 0); tune(m, S('a2') - 0.05, EV['corner'], 0.12, 0.045, RUN, inst=pizz, tr=4, fade=0.12); button(EV['corner'] + 0.12, 0.05)
    tune(m, S('a3') - 0.1, w('a3', 'then') - 0.2, 0.52, 0.04, SONG, inst=flute, sus=1.0); pad(m, S('a3') - 0.2, w('a3', 'then'), (40, 52, 59, 64), 0.045, 900); m.add(glint((76, 79, 83, 88), 0.09), w('a3', 'glowing'), 0.035); sneak(w('a3', 'then') - 0.1, S('a4') - 0.2, 0.26, 0.04)
    tune(m, S('a4') - 0.15, S('a5') - 0.1, 0.15, 0.045, RUN, R_BASS, inst=jt, fade=0.2); tune(m, S('a5') - 0.1, S('a6') - 0.1, 0.17, 0.045, RUN, R_BASS, inst=br, tr=-3, fade=0.2); tune(m, S('a6') - 0.1, S('a7') - 0.15, 0.15, 0.045, RUN, R_BASS, inst=jt, tr=2, fade=0.2)
    rise(S('a7') - 0.1, EV['thud'], (52, 59, 64, 67), 0.05); drum(m, S('a7') - 0.1, EV['thud'], 0.13, 0.09, 'xoxoxxox'); hit(EV['thud'], 0.07, (40, 47, 52, 55)); button(E('a7') + 0.02, 0.045)
    tune(m, S('a8') + 0.4, E('a8') + 0.1, 0.24, 0.04, SMAJ, [43, 50, 48, 50], inst=flute, tr=12, sus=1.0); pad(m, S('a9') - 0.1, EV['snap'], (52, 58, 64), 0.035, 1500, trem=0.7); rise(w('a9', 'if') - 0.1, EV['snap'], (58, 64, 67, 70), 0.055); hit(EV['snap'], 0.06)
    dread(S('a10') - 0.2, S('a11') - 0.1, 0.035); tune(m, S('a11') - 0.1, w('a11', 'and') - 0.2, 0.5, 0.04, SONG, inst=aulos, sus=1.0); pad(m, S('a11'), EV['roar1'] - 0.1, (40, 52, 55, 59), 0.045, 800); m.add(bell(hz(64), 3.0), w('a11', 'gone'), 0.03)
    dread(EV['roar1'] + 0.3, S('a12'), 0.05); sneak(S('a12') + 0.1, E('a13') - 0.4, 0.26, 0.032, bass=False); button(E('a13') + 0.02, 0.05)
    # the legend, on the painted wall
    drum(m, S('a14') - 0.1, S('a17') - 0.4, 0.25, 0.08, 'x..ox.o.'); tune(m, S('a14') + 0.2, S('a15') - 0.2, 0.25, 0.042, PALACE, P_BASS, inst=flute, sus=1.0); tune(m, S('a15') - 0.1, w('a15', 'half') - 0.1, 0.25, 0.05, [(40, 2), (41, 1), (40, 1), (46, 2), (45, 1), (41, 1)], inst=br); m.add(lay(tuba(hz(40), 0.7), boom(1.8, 42)), w('a15', 'minotaur'), 0.09)
    tune(m, w('a15', 'half'), S('a16') - 0.1, 0.25, 0.04, PALACE, P_BASS, inst=aulos, tr=-12); tune(m, S('a16') - 0.1, w('a16', 'they') - 0.2, 0.25, 0.045, PALACE, P_BASS, inst=chara, tr=-12); m.add(bell(hz(52), 3.2), w('a16', 'they') - 0.1, 0.05); dread(w('a16', 'they') - 0.2, S('a17') - 0.1, 0.05)
    tune(m, S('a17') + 0.1, E('a17') + 0.05, 0.22, 0.042, SMAJ, [43, 50, 48, 50], inst=jt, tr=-12); m.add(stab((52, 58, 64), 0.3), S('a18') - 0.08, 0.045); button(E('a18') + 0.02, 0.05)
    tune(m, S('a19') - 0.1, w('a19', 'he') - 0.1, 0.24, 0.045, PALACE, P_BASS, inst=lambda f, d: lay(flute(f, d), chara(f / 2, d) * 0.5), sus=1.0); drum(m, S('a19') - 0.1, S('a20') - 0.3, 0.24, 0.09, 'x..ox.o.'); chase(w('a19', 'he') - 0.1, w('a19', 'monster'), 0, 0.045, 0.14); hit(w('a19', 'killed') + 0.1, 0.05); tune(m, w('a19', 'and') - 0.1, S('a20') - 0.15, 0.22, 0.045, SMAJ, [43, 50, 48, 50], inst=jx)
    tune(m, S('a20') + 0.1, w('a20', 'where') - 0.2, 0.24, 0.036, SMAJ, inst=low, tr=-12); button(E('a20') + 0.05, 0.045); sneak(S('a21') - 0.1, E('a21') + 0.1, 0.24, 0.036)
    # --- act 2: a hand on the wall, somebody's house
    sneak(S('b1') - 0.2, S('b2') - 0.2, 0.27, 0.042); drum(m, S('b1') - 0.2, S('b2') - 0.2, 0.27, 0.06, 'x...x...')
    tune(m, S('b2') - 0.1, E('b2') - 0.6, 0.2, 0.038, RUN, R_BASS, inst=jx, tr=0); m.add(glint((76, 79, 83, 88, 91)), w('b2', 'door'), 0.05); m.add(stab((43, 55, 59, 62, 67), 0.5), w('b2', 'door'), 0.045)
    sneak(S('b3') - 0.1, E('b3') - 0.1, 0.25, 0.034, bass=False); m.add(stab((52, 58, 64), 0.3), w('b3', 'beard'), 0.04); button(E('b4') + 0.02, 0.05)
    pad(m, S('b5') - 0.3, S('b6') - 0.1, (40, 52, 59, 64), 0.05, 1100); m.add(glint((71, 76, 78, 83), 0.1), S('b5') - 0.25, 0.04); tune(m, w('b5', 'this', 1), S('b6') - 0.1, 0.27, 0.042, PALACE, inst=flute, sus=1.0)
    lament(m, S('b6') - 0.1, S('b7') - 0.1, 0.44, 0.055, major=True, inst=flute, dr=0.09); m.add(glint((74, 79, 83, 86, 91), 0.07), w('b6', 'hundreds'), 0.04); sneak(S('b7') - 0.1, S('b8') - 0.3, 0.24, 0.04, inst=jx)
    m.add(stab((52, 59, 64, 67), 0.3), S('b8') - 0.06, 0.04); tune(m, S('b9') - 0.1, S('b10') - 0.2, 0.19, 0.048, PALACE, P_BASS, inst=lambda f, d: lay(flute(f, d), xylo(f / 2, 0.35) * 0.5), sus=1.0); drum(m, S('b9') - 0.1, S('b10') - 0.2, 0.19, 0.11, 'x.oxx.oo'); m.add(slide([(0, hz(71)), (0.5, hz(88)), (1.1, hz(67))], 1.1), w('b9', 'flying') - 0.05, 0.022)
    sneak(S('b10') + 0.1, E('b10') - 1.4, 0.27, 0.036); button(E('b10') + 0.05, 0.05)
    m.add(stab((43, 55, 59, 62, 67), 0.4), S('b11') - 0.05, 0.05); tune(m, S('b11') + 0.1, S('b12') - 0.2, 0.17, 0.045, SMAJ, [43, 50, 48, 50], inst=br, tr=-12); m.add(tuba(hz(47), 0.25), E('b12') + 0.02, 0.055); m.add(tuba(hz(46), 0.25), E('b12') + 0.25, 0.055); m.add(tuba(hz(40), 0.7), E('b12') + 0.5, 0.06)
    tune(m, S('b13') + 0.3, EV['roar2'] - 0.5, 0.24, 0.036, PALACE, P_BASS, inst=pizz); dread(EV['roar2'] + 0.2, S('b15'), 0.055); hit(EV['roar2'], 0.05); rise(S('b15') + 0.6, E('b15') + 0.3, (52, 59, 64, 67), 0.045)
    # --- act 3: jars, horns, five doors
    chase(shot('into a room full of jars') - 0.05, w('d1', 'every') - 0.15, 0, 0.05); sneak(w('d1', 'every') - 0.1, S('d2') - 0.1, 0.24, 0.04, inst=jt); chase(S('d2') - 0.1, shot('mine is full of dust') - 0.1, 3, 0.04, 0.13)
    for i, q in enumerate(('d3', 'd4', 'd5')): m.add(xylo(hz((64, 67, 71)[i]), 0.5), shot(('mine is full of dust', 'mine is full of oil', 'mine is full of honey')[i]) + 0.06, 0.05); tune(m, S(q) + 0.2, E(q) + 0.05, 0.22, 0.032, SNEAK, inst=low, tr=(0, 3, 7)[i], fade=0.2)
    tune(m, w('d5', 'leave') - 0.1, E('d5') + 0.1, 0.3, 0.036, SMAJ, inst=flute, sus=1.0); lament(m, S('d6') - 0.1, S('d7') - 0.4, 0.5, 0.05, major=True, inst=flute); m.add(glint((74, 79, 83, 86, 91), 0.08), w('d6', 'jar') - 0.1, 0.045)
    dread(S('d7') - 0.3, shot('where did everybody go'), 0.055); hit(shot('horns on the wall'), 0.085, (40, 46, 52, 58)); rise(S('d8') - 0.05, E('d8') + 0.3, (58, 64, 67, 70), 0.045)
    sneak(S('d9') - 0.1, S('d10') - 0.1, 0.3, 0.042, inst=lambda f, d: tuba(f / 2, 0.22)); m.add(stab((52, 58, 64, 67), 0.3), S('d10') - 0.05, 0.055); tune(m, S('d10') + 0.1, E('d11'), 0.17, 0.036, SNEAK, inst=pizz, tr=12); m.add(stab((53, 59, 65, 68), 0.3), w('d11', 'it', 1) - 0.04, 0.05); pad(m, S('d12') - 0.1, EV['scream'], (52, 58, 64), 0.035, 1500, trem=0.7)
    m.add(stab((40, 52, 58, 64, 67, 70), 0.8), EV['scream'], 0.09); m.add(slide([(0, hz(64)), (0.7, hz(83))], 0.7), EV['scream'], 0.03)
    C0 = EV['chase0']; gal = lambda f, d: lay(xylo(f, 0.35) * 0.7, tuba(f / 4, 0.14) * 0.5); tune(m, C0, shot('bonk') - 0.05, 0.105, 0.07, RUN, R_BASS, inst=gal, tr=0, fade=0.06); drum(m, C0, shot('bonk') - 0.05, 0.105, 0.13, 'xoxoxoxo', fade=0.06); rise(shot('bonk') - 0.1, EV['bonk'], (59, 64, 67, 71), 0.05); m.add(slide([(0, hz(83)), (0.8, hz(59))], 0.8), EV['bonk'] + 0.1, 0.03)
    tune(m, S('d14') + 0.1, EV['pop'] - 0.5, 0.25, 0.038, SMAJ, [43, 50, 48, 50], inst=jt, tr=-12); rise(EV['pop'] - 0.8, EV['pop'], (55, 59, 62, 67), 0.045); tune(m, w('d14', 'they') - 0.1, S('d15') - 0.3, 0.25, 0.04, PALACE, P_BASS, inst=flute, sus=1.0); drum(m, w('d14', 'they') - 0.1, S('d15') - 0.3, 0.25, 0.07, 'x..ox.o.')
    tune(m, S('d15') + 0.1, EV['roar3'] - 0.3, 0.26, 0.036, SMAJ, inst=low, tr=-12); hit(EV['roar3'], 0.05); dread(EV['roar3'] + 0.2, EV['fall'], 0.05); m.add(pizz(hz(64), 0.3), E('d16') + 0.05, 0.05); m.add(pizz(hz(63), 0.3), E('d16') + 0.22, 0.05); rise(E('d17') - 0.1, EV['hit'], (52, 58, 64, 67), 0.055); hit(EV['hit'], 0.085)
    # --- act 4: lost, the throne, the coin, the middle
    chase(S('e1') - 0.25, shot("we've passed this jar before"), 2); m.add(stab((52, 58, 64), 0.3), S('e2') - 0.1, 0.05); sneak(w('e2', "we've") - 0.05, S('e4') - 0.1, 0.27, 0.036); button(E('e4') + 0.05, 0.05)
    pad(m, S('e5') - 0.4, S('e7'), (40, 52, 59, 64), 0.045, 1100); m.add(glint((71, 76, 78, 83), 0.1), S('e5') - 0.4, 0.035); m.add(stab((43, 55, 59, 62, 67), 0.5), w('e6', 'throne'), 0.045); tune(m, S('e7') - 0.1, S('e8') - 0.2, 0.25, 0.045, PALACE, P_BASS, inst=lambda f, d: lay(flute(f, d), br(f / 2, d) * 0.4), sus=1.0); drum(m, S('e7') - 0.1, S('e8') - 0.2, 0.25, 0.09, 'x..ox.o.')
    m.add(roll(0.4, 0.05, 0.6), S('e8') - 0.45, 0.05); tune(m, S('e8') - 0.05, w('e8', 'somebody') - 0.2, 0.17, 0.05, SMAJ, [43, 50, 48, 50], inst=br, tr=-12); m.add(slide([(0, hz(67)), (0.5, hz(55))], 0.5), w('e8', 'somebody') - 0.15, 0.025)
    m.add(glint((76, 79, 83, 88)), w('e9', 'coin') - 0.1, 0.045); lament(m, S('e10') - 0.1, w('e10', 'but') - 0.1, 0.44, 0.05, inst=flute); tune(m, w('e10', 'but') - 0.1, S('e11') - 0.2, 0.2, 0.042, PALACE, P_BASS, inst=jx, tr=-12); pad(m, w('e10', 'nobody') - 0.2, S('e11') - 0.1, (45, 52, 57, 60), 0.045, 1000)
    dread(S('e11') - 0.1, S('e13') - 0.1, 0.045); m.add(lay(tuba(hz(41), 0.6), boom(1.6, 42) * 0.8), w('e12', 'middle'), 0.08); button(E('e13') + 0.05, 0.05)
    lament(m, S('e14') - 0.2, S('e15') - 0.5, 0.56, 0.055, inst=aulos, dr=0.08); sneak(S('e15') - 0.3, S('e16') - 0.3, 0.27, 0.034, bass=False)
    pad(m, S('e16') - 0.4, S('e17') - 0.1, (40, 47, 52, 59), 0.055, 900, trem=0.2); m.add(boom(3.0, 40), S('e16') - 0.35, 0.12); m.add(bell(hz(71), 3.0), w('e16', 'and'), 0.03); m.add(bell(hz(64), 3.0), w('e16', 'home'), 0.03); sneak(S('e17') + 0.1, S('e18') - 0.3, 0.3, 0.032)
    lament(m, S('e18') - 0.1, S('e19') - 0.1, 0.55, 0.045, lead=False); tune(m, S('e18') + 0.2, S('e19') - 0.2, 0.55, 0.05, SONG, inst=stars_, tr=12, sus=1.4); lament(m, S('e19') - 0.1, S('e20') - 0.1, 0.55, 0.055, inst=flute); [m.add(celesta(hz(k), 1.6), w('e19', 'asterion') + i * 0.16, 0.05) for i, k in enumerate((76, 79, 83, 88, 91))]
    lament(m, S('e20') - 0.1, S('e21') - 0.35, 0.6, 0.06, inst=aulos); pad(m, S('e21') - 0.3, EV['roar4'], (40, 46, 52), 0.05, 800, trem=0.7)
    # --- act 5: down it comes
    hit(EV['roar4'], 0.1, (40, 46, 52, 58, 64)); chase(S('f1') - 0.1, w('f2', 'we') - 0.05, 0, 0.05); m.add(stab((52, 58, 64, 70), 0.3), w('f2', 'we') - 0.05, 0.06); rise(w('f2', 'we'), S('f3') - 0.5, (58, 64, 67, 70), 0.05)
    pad(m, S('f3') - 0.45, S('f4') - 0.05, (43, 55, 59, 62), 0.05, 1200); tune(m, S('f3') - 0.3, S('f4') - 0.1, 0.42, 0.05, SMAJ, inst=stars_, sus=1.4); dread(S('f4') - 0.1, S('f5') - 0.2, 0.05); m.add(bell(hz(70), 2.6), w('f4', 'there'), 0.035); drum(m, S('f5') - 0.2, EV['yank2'], 0.15, 0.1, 'xoxoxxox'); rise(S('f5') - 0.1, EV['yank2'], (55, 59, 62, 67), 0.055)
    # the ride up the great staircase: RUN and SMAJ together, up a step at every shot
    q = [shot(n) for n in ('I like this monster', 'four floors came down', 'the door', 'I am not too big')] + [shot('pop')]
    for i in range(4): chase(q[i], q[i + 1], (0, 2, 4, 5)[i], 0.06); tune(m, q[i], q[i + 1], 0.25, 0.05, SMAJ, inst=br, tr=(-12, -10, -8, -7)[i], fade=0.12)
    m.add(stab((40, 52, 59, 64, 67, 71), 0.6), q[0], 0.08); d = EV['pop2'] - q[4]; m.add(strings([hz(k) for k in (59, 64, 67, 71)], d, att=d * 0.9, rel=0.04, bright=2600, trem=0.7), q[4], 0.06)
    # --- act 6: outside
    m.add(stab((43, 55, 59, 62, 67, 71), 0.7), EV['pop2'], 0.08); m.add(slide([(0, hz(91)), (0.62, hz(67))], 0.62), EV['pop2'], 0.03); button(EV['pop2'] + 0.72, 0.06)
    lament(m, S('g1') - 0.1, w('g2', 'but') - 0.1, 0.46, 0.042, major=True, inst=flute); dread(w('g2', 'but'), S('g3') - 0.1, 0.045); m.add(boom(3.0, 38), S('g3'), 0.12)
    tune(m, w('g3', 'crete') - 0.1, w('g3', 'in') - 0.25, 0.25, 0.038, PALACE, P_BASS, inst=pizz, tr=-12); tune(m, w('g3', 'in') - 0.15, w('g3', 'when') - 0.1, 0.3, 0.042, SMAJ, [43, 50, 48, 50], inst=stars_, sus=1.3); hit(w('g3', 'hit') - 0.1, 0.05); dread(S('g4') - 0.1, w('g4', 'maybe') - 0.1, 0.05); tune(m, w('g4', 'maybe') - 0.1, S('g5') - 0.3, 0.27, 0.045, PALACE, P_BASS, inst=flute, sus=1.0)
    tune(m, S('g5') - 0.05, w('g5', 'then') - 0.2, 0.22, 0.04, SMAJ, [43, 50, 48, 50], inst=jt, tr=-12); rise(w('g5', 'then'), E('g5') + 0.1, (58, 64, 67, 70), 0.04); m.add(tuba(hz(47), 0.25), E('g5') + 0.85, 0.05); m.add(tuba(hz(40), 0.45), E('g5') + 1.08, 0.055)  # a goat
    tune(m, S('g6') + 0.9, E('g6') + 0.1, 0.21, 0.042, RUN, R_BASS, inst=low, tr=0); lament(m, S('g7') - 0.1, S('g8') - 0.25, 0.42, 0.048, major=True, inst=flute); tune(m, S('g8') + 0.5, w('g8', 'how') - 0.2, 0.23, 0.038, SNEAK, S_BASS, inst=jt); dread(w('g8', 'how') - 0.1, S('g9'), 0.045)
    lament(m, S('g9') - 0.1, S('g10') - 0.4, 0.56, 0.05, lead=False); tune(m, w('g9', 'the') - 0.2, S('g10') - 0.5, 0.56, 0.048, SONG, inst=stars_, tr=12, sus=1.4); pad(m, S('g10') - 0.4, S('g11') - 0.3, (45, 52, 57, 60), 0.05, 1000, trem=0.2); m.add(bell(hz(76), 3.0), w('g10', 'string'), 0.035)
    G = shot('the glowing ship is back'); m.add(boom(3.0, 40), G, 0.12); pad(m, G - 0.1, EV['endShot'] + 0.2, (40, 52, 59, 64), 0.055, 1000, trem=0.3); tune(m, G + 0.3, EV['endShot'] - 0.2, 0.46, 0.05, SONG, inst=aulos); m.add(glint((76, 79, 83, 88, 91), 0.09), w('g12', 'ladder') - 0.2, 0.045)
    pad(m, EV['endShot'] - 0.1, DUR - 0.05, (43, 55, 59, 62, 67), 0.06, 1200, att=0.3); tune(m, EV['endShot'] + 0.05, DUR - 0.7, 0.36, 0.06, SMAJ, inst=stars_, sus=1.6); m.add(stab((43, 55, 59, 62, 67, 74), 0.9), DUR - 0.95, 0.05)
    return m.x


# ------------------------------------------------------------------ real sounds (audio/sfx, CC0), each with the echo of its place
_C = {}
def X(name, rate=1.0, t0=0.0, dur=None, fade=0.02, lo=None, hi=None):  # a recording: rate < 1 = slower and lower
    k = (name, rate)
    if k not in _C:
        x, sr = sf.read(os.path.join(ROOT, 'audio/sfx', name + '.flac')); assert sr == SR
        _C[k] = np.interp(np.arange(0, len(x) - 1, rate), np.arange(len(x)), x) if rate != 1 else x
    x = _C[k][int(t0 * SR):]; x = x[:int(dur * SR)] if dur else x; x = x.copy()
    if lo: x = hp(x, lo)
    if hi: x = lp(x, hi)
    f = min(len(x) // 3, int(fade * SR)); x[-f:] *= np.linspace(1, 0, f); return x
def tile(name, dur, rate=1.0, cross=0.5, hi=None):  # a recording made longer: random pieces, crossfaded
    n = int(dur * SR); out = np.zeros(n + SR); src = X(name, rate, hi=hi); c = int(min(cross, len(src) / SR / 3) * SR); L = min(len(src), int(3.5 * SR)); i = 0
    while i < n:
        j = int(rng.integers(0, max(1, len(src) - L))); p = src[j:j + L] * env(L, [(0, 0), (c / SR, 1), ((L - c) / SR, 1), (L / SR, 0)]); m = min(L, len(out) - i); out[i:i + m] += p[:m]; i += L - c
    return out[:n]
def roar(k=1.0, hi=900, dur=3.6, seed=0):  # the voice of the ground: a bull very far down, inside an earthquake
    n = int(dur * SR); x = np.zeros(n)
    for name, r, g, d in (('moan', 0.40, 1.0, 0.05), ('moan', 0.29, 0.8, 0.0), ('moo', 0.36, 0.5, 0.18)):
        y = norm(X(name, r)) * g; i = int(d * SR); m = min(len(y), n - i); x[i:i + m] += y[:m]
    y = norm(X('rumble', 0.8, 0.0, dur / 1.0)) * 1.1; x[:min(n, len(y))] += lp(y, 420)[:n]; y = norm(X('boomroll')); x[:min(n, len(y))] += y[:n] * 0.6
    return norm(lp(x, hi) * env(n, [(0, 0), (0.16, 1), (dur * 0.55, 0.9), (dur, 0)])) * k

ROOMS = {'maze': (1.1, 0.34, 3800), 'mazeG': (1.1, 0.34, 3800), 'coil': (1.7, 0.42, 3600), 'hall': (1.8, 0.38, 5200), 'store': (0.7, 0.3, 3000), 'dolph': (0.7, 0.32, 6000), 'doors': (0.8, 0.26, 5000), 'throne': (0.9, 0.28, 5000),
         'stars': (1.2, 0.32, 4200), 'stairs': (2.2, 0.36, 4600), 'hill': (0.35, 0.05, 3000), 'palace': (0.35, 0.05, 3000), 'bed': (0.35, 0.14, 4000)}
class Fx:  # events go in dry; at the end every room adds its echo (the same left and right level: nothing moves)
    def __init__(self): self.dry = np.zeros(N); self.room = {}
    def add(self, x, t, g=1.0, room=None):
        i = int(round(t * SR)); x = np.asarray(x, dtype=np.float64)
        if i < 0: x = x[-i:]; i = 0
        m = min(len(x), N - i)
        if m <= 0: return
        self.dry[i:i + m] += x[:m] * g; k = room or set_at(t + 0.02)
        if k in ROOMS:
            if k not in self.room: self.room[k] = np.zeros(N)
            self.room[k][i:i + m] += x[:m] * g
    def out(self):
        y = np.vstack([self.dry, self.dry])
        for k, x in self.room.items(): rt, wet, br = ROOMS[k]; y += B.convolve(x, B.reverb_ir(rt, 0.012, br)) * wet
        return y

BEDS = {}
def bed(a, t0, t1, kind, gain):  # one steady bed between t0 and t1; neighbours cross over in a third of a second
    t0, t1 = max(0, t0 - 0.16), min(DUR, t1 + 0.16); n = int((t1 - t0) * SR)
    if t1 - t0 < 0.4: return
    if kind not in BEDS:
        M = int(60 * SR); x = {'stone': lambda: lp(brown(M), 260) + bp(pink(M), 900, 2400) * 0.04, 'hall': lambda: lp(brown(M), 340) + bp(pink(M), 700, 3000) * 0.07, 'room': lambda: lp(brown(M), 240) + bp(pink(M), 1200, 4200) * 0.05,
             'sea': lambda: lp(pink(M), 620) * 0.45 + bp(pink(M), 2600, 6500) * 0.12, 'night': lambda: tile('crickets', 60, hi=7000) * 0.5 + lp(brown(M), 260) * 0.5, 'quake': lambda: lp(tile('rumble', 60, 0.8, 1.0), 700) + tile('rubble', 60, 0.9, 1.0) * 0.6 + lp(brown(M), 140) * 1.5}[kind]()
        BEDS[kind] = x / (np.sqrt((x ** 2).mean()) + 1e-9) * 0.1
    f = min(0.33, (t1 - t0) / 2.2); src = BEDS[kind]; i = int(rng.integers(0, max(1, len(src) - n))); a.add(np.vstack([src[i:i + n]] * 2) * env(min(n, len(src)), [(0, 0), (f, 1), (t1 - t0 - f, 1), (t1 - t0, 0)]), t0, gain)
SETBED = {'maze': ('stone', 0.2), 'mazeG': ('stone', 0.2), 'coil': ('stone', 0.2), 'store': ('stone', 0.16), 'stars': ('stone', 0.15), 'hall': ('hall', 0.2), 'palace': ('hall', 0.16), 'doors': ('hall', 0.16), 'throne': ('hall', 0.17), 'dolph': ('hall', 0.16),
          'hill': ('night', 0.17), 'stairs': ('quake', 0.62), 'wall0': ('room', 0.09), 'wall1': ('room', 0.09), 'wall2': ('room', 0.09), 'wall3': ('room', 0.09), 'bed': ('room', 0.13)}

def fx():
    a, bd = Fx(), Bus(); runs = []; r = np.random.default_rng(21)
    for t0, t1, st, name in SHOTS:  # beds from the shot list; neighbours with the same bed are one bed
        k, g = SETBED.get(st, ('room', 0.1))
        if name in ('they had followed a glowing ship', 'the glowing ship is back', 'somebody had let the ladder down', 'on the ladder'): k, g = 'sea', 0.24
        if runs and runs[-1][2] == k and abs(runs[-1][3] - g) < 0.05: runs[-1][1] = t1
        else: runs.append([t0, t1, k, g])
    for q in runs: bed(bd, *q)
    def feet(t0, t1, per, who=3, g=0.16, heavy=0):  # so many people walking or running: every foot is its own recording
        for p in range(who + heavy):
            H = p >= who; t = t0 + r.uniform(0, per); i = p; rate = 0.72 if H else 0.92 + 0.1 * p
            while t < t1:
                q = X(('step1', 'step2', 'step3', 'step4', 'stepcave1')[(i * 2 + p) % (4 if per < 0.3 else 5)], rate); a.add(q, t, g * (1.5 if H else 1) * r.uniform(0.7, 1.1))
                if H: a.add(X('thud', 1.3, dur=0.2), t, g * 0.7)
                t += per * r.uniform(0.94, 1.06); i += 1
    def drag(t0, t1, g=0.22): d = t1 - t0; x = tile('grind', d, 0.62, 0.4, hi=1500) * 0.8 + tile('coal', d, 0.8, 0.2, hi=2400) * 0.5; a.add(x * env(len(x), [(0, 0), (0.06, 1), (max(0.07, d - 0.1), 1), (d, 0)]), t0, g)  # a big belly on stone
    def rocks(t0, t1, every, g):  # stones come down, all different
        t = t0
        while t < t1: k = ('debris1', 'thud', 'rubble', 'coal', 'debris2', 'crack2')[int(r.integers(0, 6))]; a.add(X(k, r.uniform(0.75, 1.1), 0, 1.6, 0.6), t, g * r.uniform(0.6, 1.0)); t += every * r.uniform(0.7, 1.3)
    def strain(t0, t1, g, rate=1.0): d = t1 - t0; x = tile('strain', d, rate, 0.2); a.add(x * env(len(x), [(0, 0.2), (d * 0.9, 1), (d, 0.3)]), t0, g)
    def big(t, g, hi=900, dur=3.6): a.add(roar(1.0, hi, dur), t, g)
    # --- the hook
    a.add(X('boomfar', 0.8), 0.0, 0.3); a.add(X('drip1'), 0.7, 0.28); a.add(X('drip3'), 4.6, 0.25); feet(shot('along the string to four faces') + 0.1, 1.2, 0.5, 1, 0.08)
    tw = E('o2') - 0.55; strain(S('o2') - 0.05, tw, 0.4, 0.9); a.add(X('twang', 0.8), tw, 0.6); a.add(X('step3', 0.7), tw + 0.12, 0.3); a.add(X('scrape', 0.8, 0, 0.5), tw + 0.05, 0.3); a.add(X('drip3', 0.9), S('o4') - 0.12, 0.2)
    a.add(X('boomfar', 0.7), E('o5') - 0.1, 0.55); strain(E('o5') + 0.1, EV['yank'], 0.35, 1.1)
    y = EV['yank']; a.add(X('twang', 0.7), y, 0.85); a.add(X('whoosh'), y - 0.05, 0.45); a.add(X('thud2'), y + 0.22, 0.6); drag(y + 0.2, shot1('somebody grab my legs'), 0.3); a.add(X('strain', 1.3, 0, 1.2), EV['bootsOff'] - 1.0, 0.35); a.add(X('cork2', 0.75), EV['bootsOff'], 0.7); a.add(X('thud', 1.2), EV['bootsOff'] + 0.28, 0.35)
    R0, R1 = shot('the string is their only way out'), shot('and this one has horns'); feet(R0, R1, 0.27, 3, 0.17); drag(R0, R1, 0.24)
    big(R1 + 0.02, 0.55, 420, 2.6); R2 = shot('follow that belly'); feet(R2, shot('not another corner'), 0.26, 3, 0.18); drag(shot('not another corner') - 0.1, EV['corner'], 0.3)
    c = EV['corner']; a.add(X('bonk'), c, 0.9); a.add(X('thud2', 0.85), c, 0.7); a.add(X('coal'), c + 0.08, 0.3); a.add(X('whoosh2'), c + 0.2, 0.35)
    a.add(X('bell', 0.9), shot('a little door in the side of a hill') + 0.7, 0.12); a.add(X('goat2'), shot('a little door in the side of a hill') + 1.5, 0.2); a.add(X('chew'), shot('a little door in the side of a hill') + 2.6, 0.12)
    feet(shot('I told you twice'), shot('a tiny little door'), 0.3, 3, 0.16); feet(shot('a tiny little door'), shot('the size of the next doorway'), 0.32, 3, 0.15)
    t = EV['thud']; drag(shot('the size of the next doorway') + 0.4, t, 0.34); a.add(X('mattress', 0.75), t, 0.9); a.add(X('bonk', 0.8), t, 0.6); a.add(X('thud2', 0.7), t, 0.8); a.add(X('debris1', 1.0, 0.1, 1.6, 0.8), t + 0.05, 0.35); strain(t + 0.35, t + 1.3, 0.3, 0.8)
    a.add(X('squelch', 0.8), w('a8', 'happy'), 0.16); B0, sn = w('a9', 'if') - 0.1, EV['snap']; strain(B0, sn, 0.5, 1.15); [a.add(X(('crack1', 'crack2')[i % 2], 1.3 + 0.1 * i), B0 + q * (sn - B0), 0.28 + 0.06 * i) for i, q in enumerate((0.35, 0.55, 0.72, 0.85, 0.94))]
    a.add(X('twang', 1.25), sn, 0.95); a.add(X('crack1'), sn, 0.8); a.add(X('whoosh2', 1.2), sn + 0.05, 0.5); a.add(X('paper', 1.2, 0, 0.8), sn + 0.35, 0.2)
    Z = shot('the end of the string slides off'); x = tile('scrape2', shot1('the end of the string slides off') - Z - 0.3, 1.2, 0.3) ; a.add(lp(x, 3000) * env(len(x), [(0, 0.3), (len(x) / SR, 1)]), Z + 0.3, 0.16); a.add(X('drip1', 0.9), w('a11', 'gone') + 0.5, 0.3)
    big(EV['roar1'], 0.8, 520, 3.4); a.add(X('coal', 0.9), EV['roar1'] + 0.7, 0.35); a.add(X('drip3'), S('a12') - 0.15, 0.2); a.add(X('coal', 1.2), EV['roar1'] + 1.4, 0.22); a.add(X('drip1'), E('a13') + 0.15, 0.22)
    # the painted wall
    a.add(X('snort1', 0.65), shot('the Minotaur') + 0.02, 0.3); a.add(X('snort2', 0.7), w('a15', 'half') - 0.42, 0.35); a.add(X('chew', 0.8, 0, 1.3), w('a15', 'hungry') + 0.35, 0.3); feet(shot('into the dark'), w('a16', 'they') - 0.2, 0.34, 6, 0.07); a.add(X('slam', 0.7), w('a16', 'they') - 0.32, 0.75); a.add(X('boomfar', 0.9), E('a16') - 0.05, 0.3)
    a.add(X('twang', 1.5), w('a19', 'tied') + 0.1, 0.22); a.add(X('grunt', 0.6), w('a19', 'killed') - 0.25, 0.35); a.add(X('punch', 0.8), w('a19', 'killed') + 0.12, 0.6); a.add(X('thud', 0.7), w('a19', 'killed') + 0.5, 0.5); feet(w('a19', 'and') + 0.1, S('a20') - 0.3, 0.3, 1, 0.12)
    # a hand on the wall, somebody's house
    feet(shot('one hand on the wall') - 0.1, shot("it's a real trick"), 0.52, 3, 0.14, 1); a.add(X('mattress', 1.3), w('b3', 'soft') - 0.25, 0.25); a.add(X('paper', 1.3, 0.2, 0.5), w('b3', 'beard') - 0.35, 0.25); a.add(X('slam', 0.8, hi=2500), shot("this is somebody's house") - 0.02, 0.3); feet(shot("this is somebody's house"), S('b5') + 1.0, 0.5, 2, 0.12, 1)
    a.add(X('whoosh', 0.6), shot('hundreds of rooms') - 0.1, 0.22); a.add(X('snort2', 0.75), w('b9', 'and') - 0.42, 0.45); Q0, Q1 = shot('flying over the back of a bull'), shot("the monster's house"); a.add(tile('runheavy', Q1 - Q0 - 0.1, 0.8, 0.3), Q0, 0.26); a.add(X('whoosh', 0.8), w('b9', 'flying') - 0.05, 0.4); a.add(X('step1', 0.8), Q1 - 0.55, 0.3); feet(w('b10', 'home') - 0.2, E('b10') + 0.25, 0.4, 0, 0.12, 1)
    a.add(X('thud', 1.3), S('b11') - 0.1, 0.25); a.add(X('clay2', 0.9), w('b12', 'toilet') + 0.5, 0.2); a.add(X('flush', 1.0, 0, 4.9, 0.9), EV['flush'], 0.6)
    u = EV['roar2']; big(u, 1.0, 900, 3.4); a.add(X('cracks2', 0.8), u + 0.2, 0.55); a.add(X('debris1', 0.9, 0, 3.5, 1.5), u + 0.5, 0.4); a.add(X('jarroll', 0.9), u + 0.9, 0.25); a.add(X('coal'), w('b14', 'closer') - 0.3, 0.3); a.add(X('coal', 0.8), E('b14') + 0.05, 0.3); a.add(X('crack2', 0.8), E('b15') + 0.02, 0.4)
    # jars
    J0, J1 = shot('into a room full of jars'), shot('taller than a man'); feet(J0 - 0.2, J1, 0.27, 3, 0.2, 1); a.add(X('scrape', 0.9, 0, 0.6), J1 - 0.05, 0.25); a.add(X('clay', 0.7), w('d1', 'taller'), 0.22)
    j = EV['jumps']; [a.add(X('whoosh2', q), j[i] - 0.4, 0.35) for i, q in enumerate((1.1, 1.3, 1.0, 0.75))]; a.add(X('poof', 1.2), j[0], 0.5); a.add(X('clay', 1.1), j[1], 0.5); a.add(X('splat', 0.9), j[2], 0.7); a.add(X('clay2', 0.8), j[2] + 0.03, 0.3); a.add(X('splat2', 0.7), j[3], 0.9); a.add(X('clay', 0.6), j[3] + 0.02, 0.6); a.add(X('jarroll', 0.8), j[3] + 0.15, 0.35)
    P1, P2, P3 = (shot(q) for q in ('mine is full of dust', 'mine is full of oil', 'mine is full of honey')); a.add(X('lid'), P1 + 0.02, 0.4); a.add(X('poof', 1.5), P1 + 0.14, 0.4); a.add(X('squelch'), P2 + 0.05, 0.6); a.add(X('slurp', 0.9, 0, 1.2, 0.3), P2 + 0.5, 0.4); a.add(X('splat', 0.7), P3 + 0.04, 0.7); a.add(X('slurp', 0.7, 0.5, 2.2, 0.5), w('d5', 'leave') - 0.4, 0.5); a.add(X('squelch', 0.7), E('d5') + 0.05, 0.45)
    a.add(X('clay2', 0.7), shot('an old clay tablet') + 0.02, 0.4); a.add(X('scrape2', 1.4, 0, 0.7), shot('an old clay tablet') + 0.4, 0.14)
    H = shot('horns on the wall'); [a.add(X('stepcave1', 0.6), H - q, 0.5 * g) or a.add(X('thud', 0.8), H - q, 0.4 * g) for q, g in ((2.5, 0.5), (1.55, 0.7), (0.6, 1.0))]; a.add(X('lid', 0.9), S('d7') - 0.3, 0.3); a.add(X('snort1', 0.55), H + 0.08, 0.95); a.add(X('boomfar', 0.8), H, 0.55); a.add(X('clay', 1.2), S('d8') - 0.15, 0.22)
    G0 = shot('where did everybody go'); feet(G0 + 0.2, E('d9'), 0.62, 0, 0.2, 1); a.add(X('bonk', 1.2), w('d9', "it's") - 0.3, 0.5); a.add(X('jarroll'), w('d9', "it's") - 0.22, 0.45); a.add(X('lid', 1.1), S('d10') - 0.12, 0.35); a.add(X('clay', 1.1), S('d11') - 0.12, 0.3); a.add(X('snort2', 0.9), S('d12') - 0.2, 0.3)
    s = EV['scream']; a.add(X('gasp', 0.9), s, 0.4); a.add(X('gasp', 1.25), s + 0.05, 0.35); [a.add(X('clay', q), s + 0.1 + i * 0.13, 0.35) for i, q in enumerate((1.2, 0.8, 1.0, 0.7))]
    # five doors
    D0, D1 = EV['chase0'], shot('bonk'); feet(D0, D1 - 0.4, 0.21, 3, 0.2, 1)
    for t, i, on in EV['doorEv']: a.add(X('drawer', 0.9 + 0.08 * i, 0, 0.35), t, 0.3) if on else a.add(X(('doorshut', 'doorclose', 'slam')[i % 3], 0.95 + 0.07 * i, 0, 0.8, 0.3), t - 0.03, 0.62)
    a.add(X('bonk', 1.1), D0 + 3.9, 0.7); a.add(X('punch', 1.0), D0 + 3.9, 0.4); feet(D1, EV['bonk'], 0.2, 0, 0.22, 1); b = EV['bonk']; a.add(X('bonk', 0.7), b, 1.0); a.add(X('slam', 0.6), b, 0.7); a.add(X('thud2'), b, 0.7); a.add(X('mattress', 0.8), b + 0.62, 0.5); a.add(X('coal'), b + 0.3, 0.3)
    p = EV['pop']; strain(p - 0.9, p, 0.45, 1.25); a.add(X('cork', 0.8), p, 1.0); a.add(X('whoosh2', 1.3), p + 0.02, 0.3); a.add(X('slurp', 0.8, 0.2, 1.4, 0.4), E('d15') - 0.15, 0.4)
    u = EV['roar3']; big(u, 1.0, 1000, 3.2); a.add(X('cracks2', 0.75), u + 0.15, 0.6); a.add(X('debris1', 0.85, 0, 3.0, 1.2), u + 0.4, 0.5); a.add(X('coal', 0.8), E('d16') + 0.03, 0.3)
    f, h = EV['fall'], EV['hit']; a.add(X('crack2', 0.6), f - 0.1, 0.7); a.add(X('bigdoor', 1.5, 0.4, 1.1, 0.2), f - 0.1, 0.8); feet(f + 0.2, h + 0.6, 0.22, 3, 0.18, 1); a.add(X('whoosh', 0.7), h - 0.4, 0.4); a.add(X('crash', 0.85), h, 1.0); a.add(X('debris2', 0.9), h + 0.02, 0.8); a.add(X('slam', 0.55), h, 0.8); a.add(X('rubble', 0.9, 0, 3.0, 1.0), h + 0.3, 0.6)
    # lost
    L0, L1 = shot('they ran left'), shot("we've passed this jar before"); feet(L0, L1 - 0.05, 0.25, 3, 0.2, 1); a.add(X('scrape', 1.0, 0, 0.6), L1 - 0.02, 0.4); a.add(X('clay2', 1.1), w('e2', 'jar') - 0.05, 0.25); a.add(X('clay2', 0.9), E('e3') + 0.06, 0.3); a.add(X('lid', 1.2), w('e4', 'hat') + 0.1, 0.25)
    feet(shot('is this one a toilet?') - 0.1, S('e5'), 0.45, 2, 0.13, 1); a.add(X('thud', 1.0), shot('the oldest throne in Europe') + 0.02, 0.35); a.add(X('mattress', 1.2), shot('the oldest throne in Europe') + 0.02, 0.2); a.add(X('slam', 0.7, hi=3000), w('e8', 'says') + 0.55, 0.2); a.add(X('coin'), S('e9') - 0.12, 0.45); a.add(X('coin', 1.15), E('e9') - 0.05, 0.4); a.add(X('coinspin', 1.0, 2.5, 3.2, 0.8), shot('coins from this city'), 0.22); a.add(X('scrape2', 1.6, 0, 0.5), w('e10', 'finger') - 0.1, 0.12)
    feet(shot('so they stopped looking') + 0.2, shot('after you, Haldor'), 0.5, 3, 0.17, 1); a.add(X('drip1'), S('e15') - 0.2, 0.22); a.add(X('boomfar', 0.75), w('e13', 'middle') + 0.1, 0.22)
    # the room of stars
    a.add(X('bigdoor', 1.1, 0.3, 2.0, 0.5), shot('the heart of the Labyrinth') - 0.55, 0.6); a.add(X('boomfar', 0.8), shot('the heart of the Labyrinth') + 0.05, 0.35); feet(shot('the heart of the Labyrinth') + 0.1, w('e16', 'the', 2), 0.55, 3, 0.14, 1); a.add(X('mattress', 0.9), E('e17') + 0.02, 0.35); a.add(X('paper', 1.0, 0.3, 0.8), E('e18') - 0.2, 0.12); a.add(X('mattress', 1.0), S('e21') - 0.2, 0.45); a.add(X('strain', 0.9, 0, 0.7), S('e21') - 0.1, 0.22)
    u = EV['roar4']; big(u, 1.15, 1300, 4.2); a.add(X('crash', 0.8), u + 0.3, 0.6); a.add(X('debris2', 0.8), u + 0.7, 0.7); a.add(X('cracks2', 0.7), u + 0.1, 0.7); ST = shot('I like this monster'); bed(bd, u + 0.8, ST, 'quake', 0.4); rocks(u + 1.6, ST - 0.5, 1.0, 0.42); [a.add(X('clay2', q), t, 0.4) for t, q in ((S('f1') + 1.5, 1.4), (S('f2') + 1.2, 1.2), (S('f3') - 0.1, 1.5), (S('f5') + 1.1, 1.3))]
    a.add(X('twang', 1.6), w('f3', 'do'), 0.4); a.add(X('paper', 1.4, 0, 0.5), E('f4') - 0.1, 0.2); strain(E('f5') - 0.4, EV['yank2'], 0.5, 1.2); y = EV['yank2']; a.add(X('twang', 0.7), y, 1.0); a.add(X('whoosh', 0.9), y, 0.6); a.add(X('thud2', 0.8), y + 0.05, 0.6); a.add(X('crash', 0.9), y + 0.32, 0.7)
    # the great staircase comes down behind them
    O0, O1, PO = shot('four floors came down'), shot1('four floors came down'), shot('pop'); rocks(ST + 0.8, O0, 0.75, 0.55); rocks(O1, PO, 0.8, 0.5); [a.add(X(k, q), O0 + 0.05 + i * 1.02, 0.95) or a.add(X('bigdoor', 1.7, 0.4, 0.9, 0.3), O0 - 0.3 + i * 1.02, 0.4) or a.add(X('rubble', 0.8, 0, 2.2, 0.8), O0 + 0.4 + i * 1.02, 0.5) for i, (k, q) in enumerate((('crash', 0.9), ('debris2', 0.8), ('crash', 0.75), ('debris2', 0.95), ('crash', 0.65)))]
    [a.add(X('thud', 0.7 + 0.05 * (i % 4)), t, 0.3) for i, t in enumerate(np.arange(ST + 0.2, PO, 0.41))]; [a.add(X('whoosh', q), t, 0.4) for t, q in ((shot('the door'), 1.1), (shot('too small for Haldor') - 0.1, 0.9), (shot('I am not too big') - 0.1, 1.0))]
    # POP
    p = EV['pop2']; strain(PO + 0.02, p, 0.8, 1.3); a.add(X('mattress', 0.7), PO, 0.7); a.add(X('cork', 0.6), p, 1.2); a.add(X('poof', 0.8), p, 0.9); a.add(X('debris2', 1.0, 0, 3.0, 1.4), p + 0.03, 0.6); a.add(X('whoosh', 1.0), p + 0.05, 0.5)
    [a.add(X('thud2', q), p + t, g) or a.add(X('mattress', q), p + t, g * 0.8) or a.add(X('coal', 1.2), p + t + 0.02, 0.2) for t, q, g in ((0.62, 0.65, 0.95), (0.72, 1.3, 0.4), (0.78, 1.0, 0.6), (0.86, 1.1, 0.5))]; a.add(X('rubble', 0.9, 0, 2.6, 1.6), p + 0.6, 0.3); a.add(X('coal', 0.9), E('g1') + 0.12, 0.25)
    # what the roar was
    a.add(roar(1.0, 480, 4.2), EV['quakeOut'], 0.75, 'hill'); a.add(X('debris1', 0.8, 0.2, 3.2, 1.6), EV['quakeOut'] + 0.5, 0.3); q0 = w('g3', 'in') + 0.75; a.add(X('boomroll', 0.7), q0 - 0.1, 0.6, 'bed'); [a.add(X(k, r.uniform(0.9, 1.5)), q0 + 0.1 + i * 0.17 + r.uniform(0, 0.06), 0.28 * (1 - i / 34)) for i, k in enumerate(['clay', 'clay2', 'lid', 'drawer', 'clay2', 'clay'] * 5)]; strain(q0, q0 + 4.0, 0.3, 1.1)
    a.add(roar(1.0, 420, 3.0), w('g4', 'roar') - 0.1, 0.45, 'bed'); a.add(X('snort1', 0.7), E('g4') + 0.02, 0.3)
    # a goat
    Gt = E('g5') + 0.12; a.add(X('chew', 1.0, 0, 1.0), w('g5', 'string') - 0.2, 0.3); a.add(X('bell'), Gt, 0.16); a.add(X('goat1'), Gt + 0.12, 0.6); a.add(X('chew2', 1.0, 0, 1.6), S('g6') + 0.9, 0.2); a.add(X('goat3', 0.95), E('g6') - 0.02, 0.4); a.add(X('bell', 1.05), shot('little horns') + 0.5, 0.1); a.add(X('chew', 0.95, 0, 1.4), S('g7') + 0.5, 0.2)
    a.add(X('goat4'), S('g8') - 0.3, 0.45); a.add(X('bell', 0.95), S('g8') + 0.1, 0.14); a.add(X('goat2', 1.05), E('g8') + 0.1, 0.5); a.add(X('paper', 0.8, 0.2, 1.2), w('g9', 'pulled') - 0.3, 0.12); a.add(X('twang', 0.6), E('g9') + 0.35, 0.3); a.add(X('scrape2', 1.1, 0, 0.9), E('g10') - 0.7, 0.12)
    l = EV['ladder']; a.add(X('zip', 0.7), l, 0.35); [a.add(knock(620 - 40 * i), l + 0.1 + i * 0.075, 0.16) for i in range(6)]; a.add(X('drip2', 0.6), l + 0.58, 0.5); u = EV['finnUp']; [a.add(knock(560 + 30 * (i % 2)), u + 0.04 + i * 0.17, 0.26) for i in range(5)]; a.add(X('strain', 0.8), u + 0.1, 0.12); a.add(X('drip1', 0.5), u + 0.5, 0.35); a.add(X('drip3', 0.6), u + 1.2, 0.3); e = EV['endShot']; [a.add(X('twang', 1.9 + 0.1 * (i % 2)), e + 0.25 + i * 0.45, 0.09) for i in range(3)]; a.add(X('snort2', 0.8), e + 1.75, 0.22)
    return a.out(), bd.x


# ------------------------------------------------------------------ mix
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
    if CFG.get('estimate') and not os.environ.get('PREVIEW'): sys.exit(f"build/ep21/timeline.json has estimated lines ({CFG['estimate']}): run ep21_timing.py on the takes first (PREVIEW=1 to go on)")
    from concurrent.futures import ProcessPoolExecutor
    with ProcessPoolExecutor(int(os.environ.get('MIXW', 3)), max_tasks_per_child=1, mp_context=__import__('multiprocessing').get_context('spawn')) as ex: a, b, c = ex.submit(voices), ex.submit(score), ex.submit(fx); (vo, act), mus, (ev, beds) = a.result(), b.result(), c.result()  # side by side
    G_FX, G_MUS = float(os.environ.get('G_FX', 0.8)), float(os.environ.get('G_MUS', 1.15))
    te = np.arange(mus.shape[1]) / SR; mus = mus * np.interp(te, [CFG['lines'][-1]['at'] + CFG['lines'][-1]['dur'], EV['endShot'] + 0.4], [1.0, 2.0])  # nobody talks any more: the last picture belongs to the music
    low = B.sidechain(mus * G_MUS * (1 - 0.25 * act) + beds * 0.9, vo, act, margin_db=12)  # music and air stay well below the voice
    hits = B.sidechain(np.tanh(ev * G_FX * 1.05) / 1.05, vo, act, margin_db=7)                 # the real sounds sit closer, and are free between the lines
    mix = np.tanh((vo + low + hits) * 1.05) / 1.05; f = int(1.0 * SR); mix[:, -f:] *= np.linspace(1, 0, f)
    raw, final = os.path.join(BUILD, 'soundtrack_raw.wav'), os.path.join(BUILD, 'soundtrack.wav'); write(raw, mix)
    lufs = float(re.findall(r'I:\s+(-?[\d.]+) LUFS', subprocess.run(['ffmpeg', '-nostats', '-i', raw, '-af', 'ebur128', '-f', 'null', '-'], capture_output=True, text=True).stderr)[-1])
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', raw, '-af', f'volume={-14.0 - lufs:.2f}dB,alimiter=limit=0.82:attack=3:release=90:level=false', '-ar', str(SR), final], check=True)  # one gain and a limiter: loud and quiet stay as mixed
    db = lambda s: 20 * np.log10(np.sqrt((s ** 2).mean()) + 1e-9) if s.size else -99; worst = (99, ''); bedx = low + hits
    for Ln in CFG['lines']:
        i = int(Ln['at'] * SR); j = i + int(min(1.5, Ln['dur']) * SR); worst = min(worst, (db(vo[:, i:j]) - db(bedx[:, i:j]), Ln['id'])) if vo[:, i:j].any() else worst
    gap = act < 0.05; print('music alone %.1f dB | effects alone %.1f dB | effects in the gaps %.1f dB | voice %.1f dB | loudness before gain %.1f LUFS' % (db(mus * G_MUS), db(ev * G_FX), db(hits[:, gap]), db(vo[:, act > 0.9]) if vo.any() else -99, lufs))
    print('wrote', final, f"{mix.shape[1] / SR:.2f}s | worst voice-over-everything margin {worst[0]:.1f} dB ({worst[1]})\nMIX_DONE")
