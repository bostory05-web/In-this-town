#!/usr/bin/env python3
"""Ep23 "We Got a Letter From Atlantis": soundtrack. Every cue sits on the voice timeline (build/ep23/timeline.json, film/js/ep23/timing.js)
or on an exact event of the picture (build/ep23/events.json, written by EP=23 node render/render.mjs shots).

Effects are REAL recordings (audio/sfx, all CC0, made by audio/sfx_make.py). Voices stay dry. Nothing pans or swells.
Music in G: ATLANTIS (the city's tune, wide and golden), KING (his own march, a little too grand), PARTY (plucked strings and pipes, seven
beats like a Greek dance), JIG (everybody runs), SNEAK (who wrote it?), LETTER (a music box: the letter's four notes, the answer at the end).
Usage: cbenv python audio/ep23_timing.py && EP=23 node render/render.mjs shots 2>/dev/null | grep -P "^[0-9]" > build/ep23/shots.txt && python3 audio/ep23_audio.py"""
import json, os, re, subprocess, sys, wave
os.environ['EP'] = '23'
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
WT = json.loads(subprocess.run(['node', '-e', "import('./film/js/ep23/timing.js').then(m => console.log(JSON.stringify(m.WT)))"],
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


def conc(f, dur=0.5):  # a concertina: small reeds in pairs, a hair apart, a soft push at the start
    n = int((dur + 0.1) * SR); t = t_axis(n); x = 0
    for d in (0.9975, 1.0025):
        ph = 2 * np.pi * f * d * t; x = x + sum(np.sin(k * ph + k) * a for k, a in ((1, 1), (2, 0.6), (3, 0.5), (4, 0.26), (5, 0.2), (6, 0.1), (7, 0.07)))
    return lp(x, min(6000, f * 8)) * env(n, [(0, 0), (0.045, 1), (max(0.06, dur - 0.06), 0.82), (dur + 0.1, 0)]) * 0.2


# ------------------------------------------------------------------ music in G; when the city goes down, the same tune in E minor
ATL = [(67, 1.5), (71, .5), (74, 2), (76, 1.5), (74, .5), (73, 2), (71, 1), (74, 1), (79, 1), (78, 1), (76, 4), (67, 1.5), (71, .5), (74, 2), (76, 1.5), (78, .5), (79, 2), (81, 1), (79, 1), (78, 1), (74, 1), (79, 3), (0, 1)]
A_CH = [(43, 55, 59, 62), (45, 57, 61, 64), (43, 55, 59, 62), (48, 55, 60, 64), (43, 55, 59, 62), (40, 52, 55, 59), (50, 57, 62, 66), (43, 55, 59, 62)]
SINK = [(76, 1.5), (74, .5), (71, 2), (72, 1.5), (71, .5), (67, 2), (69, 1), (71, 1), (72, 1), (69, 1), (71, 4), (76, 1.5), (79, .5), (78, 2), (76, 1.5), (74, .5), (72, 2), (71, 1), (69, 1), (67, 1), (66, 1), (64, 3), (0, 1)]
S_CH = [(40, 52, 55, 59), (48, 55, 60, 64), (45, 52, 57, 60), (47, 54, 59, 63), (40, 52, 55, 59), (48, 55, 60, 64), (47, 54, 59, 63), (40, 52, 55, 59)]
KING = [(67, 1), (67, .5), (67, .5), (71, 1), (67, 1), (74, 1.5), (72, .5), (71, 1), (0, 1), (69, 1), (69, .5), (69, .5), (72, 1), (69, 1), (76, 1.5), (74, .5), (73, 1), (74, 1), (79, 1), (79, .5), (78, .5), (76, 1), (74, 1), (72, 1.5), (71, .5), (69, 1), (74, 1), (67, 2), (74, 1), (67, 1)]
K_BASS = [43, 50, 43, 50, 43, 50, 47, 43, 45, 52, 45, 52, 45, 52, 50, 50, 43, 50, 48, 50, 48, 45, 50, 50, 43, 50, 43, 43]
PARTY = [(79, 1), (78, 1), (76, 1), (74, 2), (71, 2), (74, 3), (76, 2), (74, 2), (71, 1), (74, 1), (76, 1), (79, 2), (76, 2), (78, 3), (74, 2), (71, 2), (79, 1), (78, 1), (76, 1), (74, 2), (79, 2), (81, 3), (79, 2), (78, 2), (76, 1), (78, 1), (79, 1), (76, 2), (74, 2), (71, 3), (74, 2), (67, 2)]  # bars of seven: 3 + 2 + 2
P_BASS = [(43, 50, 50), (43, 50, 47), (40, 47, 47), (50, 57, 50), (43, 50, 50), (45, 52, 50), (48, 55, 52), (43, 50, 43)]
JIG = [(74, 1), (77, 1), (81, 1), (81, 1), (79, 1), (77, 1), (76, 1), (72, 1), (76, 1), (79, 2), (77, 1), (74, 1), (77, 1), (81, 1), (82, 1), (81, 1), (79, 1), (77, 1), (76, 1), (73, 1), (74, 2), (69, 1), (74, 1), (74, 1), (77, 1), (81, 2), (84, 1), (82, 1), (81, 1), (79, 1), (77, 2), (74, 1), (70, 1), (74, 1), (77, 1), (76, 1), (73, 1), (69, 1), (74, 3), (74, 2), (69, 1)]
J_BASS = [38, 45, 36, 43, 38, 43, 45, 38, 38, 45, 43, 45, 46, 45, 38, 45]
JMAJ = [(74, 1), (78, 1), (81, 1), (81, 1), (79, 1), (78, 1), (76, 1), (73, 1), (76, 1), (79, 2), (78, 1), (74, 1), (78, 1), (81, 1), (83, 1), (81, 1), (79, 1), (78, 1), (76, 1), (73, 1), (74, 2), (69, 1), (74, 1), (74, 1), (78, 1), (81, 2), (86, 1), (83, 1), (81, 1), (79, 1), (78, 2), (74, 1), (71, 1), (74, 1), (79, 1), (76, 1), (73, 1), (69, 1), (74, 3), (74, 2), (69, 1)]
M_BASS = [38, 45, 45, 43, 38, 43, 45, 38, 38, 45, 43, 45, 43, 45, 38, 45]
SNEAK = [(50, 1), (0, 1), (53, 1), (52, 1), (50, 1), (0, 1), (56, 1), (57, 1), (0, 1), (55, 1), (53, 1), (52, 1), (49, 1), (0, 1), (50, 1), (0, 1)]
S_BASS = [38, 45, 38, 44, 43, 38, 45, 38]
LETTER = [(71, 1), (74, 1), (79, 1), (78, 3), (76, 1), (79, 1), (74, 4), (71, 1), (74, 1), (81, 1), (79, 3), (78, 1), (76, 1), (79, 4)]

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
def grand(m, t0, t1, beat, gain, minor=False, inst=None, harp=True, lead=True, dr=0, tr=0, trem=0.0):  # the city's tune: chords, a harp run, the lead on top
    inst = inst or aulos; ch = S_CH if minor else A_CH; t, b = t0, 0
    while t < t1 - 0.4:
        e = min(t1, t + 4 * beat); pad(m, t, min(t1, e + 0.6), [k + tr for k in ch[b % 8]], gain * 0.55, 1400, trem, att=0.6)
        if harp:
            for j in range(8):
                tt = t + j * beat / 2; c = ch[b % 8]
                if tt < t1 - 0.2: m.add(chara(hz(c[(0, 1, 2, 3, 2, 1, 2, 1)[j]] + tr + 12), beat), tt, gain * 0.42 * g_at(tt, t0, t1, 1.0))
        t = e; b += 1
    if lead: tune(m, t0, t1, beat, gain, SINK if minor else ATL, inst=inst, tr=tr, fade=1.0, sus=1.02)
    if dr: drum(m, t0, t1, beat / 2, dr, 'x...x.o.')
def party(m, t0, t1, u=0.135, g=0.045, inst=None, fade=0.5):  # the feast: seven beats, everybody claps on 1, 4 and 6
    tune(m, t0, t1, u, g, PARTY, inst=inst or (lambda f, d: lay(chara(f, d) * 0.9, aulos(f, d) * 0.35)), fade=fade); t, b = t0, 0
    while t < t1 - 0.1:
        for j, o in enumerate((0, 3, 5)):
            tt = t + o * u
            if tt < t1 - 0.1: q = g_at(tt, t0, t1, fade); m.add(pluck_bass(hz(P_BASS[b % 8][j]), 0.3), tt, g * 1.5 * q); m.add(thump(95 if j == 0 else 130, 0.2), tt, g * (1.9 if j == 0 else 0.9) * q); m.add(knock(1500), tt + u, g * 0.4 * q)
        t += 7 * u; b += 1
def fall(m, t, gain=0.05):
    for i, k in enumerate((83, 79, 76, 71, 67)): m.add(xylo(hz(k), 0.5), t + i * 0.075, gain)
def wah(m, t, gain=0.06): m.add(bone(hz(55), 0.28), t, gain); m.add(bone(hz(52), 0.7), t + 0.3, gain)


def score():
    m = Bus(); jt = lambda f, d: lay(tuba(f / 2, max(0.18, d * 0.7)) * 0.7, xylo(f, max(d, 0.35)) * 0.5); low = lambda f, d: lay(pizz(f, d), pizz(f * 2, d) * 0.4); br = lambda f, d: bone(f, max(0.14, d), wah=False)
    box = lambda f, d: celesta(f, max(0.7, d * 1.4)) * 0.8; reel = lambda f, d: lay(conc(f, d) * 0.7, chara(f, d) * 0.7); horn = lambda f, d: lay(br(f / 2, d), conc(f / 2, d) * 0.6); full = lambda f, d: lay(aulos(f, d) * 0.8, br(f / 2, d) * 0.7); pomp = lambda f, d: lay(br(f, d * 0.8) * 0.8, tuba(f / 2, max(0.16, d * 0.6)) * 0.6)
    def chase(a_, b_, tr=2, g=0.05, u=0.118, maj=False): tune(m, a_, b_, u, g, JMAJ if maj else JIG, M_BASS if maj else J_BASS, inst=reel, tr=(tr + 3 if maj else tr), fade=0.12, step_=3); drum(m, a_, b_, u, g * 2.1, 'xoxxoo', fade=0.12)
    def rise(t0, t1, ch=(52, 59, 63, 66), g=0.045):
        d = t1 - t0
        if d > 0.3: m.add(strings([hz(k) for k in ch], d, att=d * 0.85, rel=0.1, bright=1900, trem=0.7), t0, g)
    def hit(t, g=0.075, ch=(40, 52, 58, 64)): m.add(stab(ch, 0.45), t, g); m.add(boom(2.2, 38), t, g * 1.5)
    def dread(t0, t1, g=0.05): pad(m, t0, t1, (40, 47, 52, 58), g, 800, trem=0.4, att=0.5)
    def sneak(t0, t1, u=0.28, g=0.042, tr=2, bass=True, inst=None): tune(m, t0, t1, u, g, SNEAK, S_BASS if bass else None, inst=inst or low, tr=tr)
    def button(t, g=0.05): m.add(tuba(hz(47), 0.25), t, g); m.add(tuba(hz(40), 0.5), t + 0.27, g * 1.1)
    def joke(i, u=0.2, tr=2, end=True): tune(m, S(i) - 0.1, E(i) - 0.15, u, 0.04, SNEAK, S_BASS, inst=jt, tr=tr, fade=0.2); end and button(E(i) + 0.02, 0.045)
    def king(a_, b_, u=0.27, g=0.042, tr=0, end=False): tune(m, a_, b_, u, g, KING, K_BASS, inst=pomp, tr=tr, fade=0.15, step_=1, bass_gain=1.0); end and button(b_ + 0.03, 0.045)
    def letter(t0, t1, u=0.4, g=0.035): tune(m, t0, t1, u, g, LETTER, inst=box, sus=1.0, fade=0.5)
    # --- the hook
    m.add(boom(2.6, 38), 0.03, 0.16); grand(m, 0.0, S('o2') - 1.0, 0.36, 0.05, minor=True, dr=0.08); fall(m, EV['bonk'][0] + 0.03, 0.05); letter(EV['bonk'][0] + 0.7, S('o2') + 0.4, 0.28); rise(S('o2'), E('o2') + 0.1, g=0.04); joke('o3', 0.22, 2, False)
    m.add(stab((52, 58, 61, 67), 0.4), S('o4') - 0.05, 0.05); letter(S('o4') + 0.3, S('o5') - 0.1, 0.3, 0.032); joke('o5', 0.22); rise(S('o6') - 0.2, shot('the sea opens') + 0.1, (47, 54, 59, 63), 0.055); hit(shot('the sea opens'), 0.09); dread(shot('the sea opens') + 0.2, S('o7') - 0.1, 0.055); drum(m, shot('the sea opens') + 0.2, E('o7'), 0.15, 0.09, 'xoxxoo')
    chase(S('o7') - 0.1, E('o7') + 0.1, g=0.04); grand(m, S('o8') - 0.25, S('a1') - 0.2, 0.36, 0.066, inst=full, dr=0.11); m.add(boom(2.6, 38), S('o8') - 0.2, 0.16)
    # --- act 1: down the wall of water
    chase(S('a1') - 0.15, S('a2') - 0.1, g=0.055); button(E('a1') + 0.02); chase(S('a2') - 0.05, S('a3') - 0.15, 2, 0.045); drum(m, S('a2'), S('a3') - 0.2, 0.236, 0.08, 'x.xx'); pad(m, S('a3') - 0.15, S('a4') - 0.1, (43, 55, 59, 66), 0.045, 1300); m.add(glint((79, 83, 86, 90), 0.12), S('a3') + 0.9, 0.04); joke('a4', 0.21)
    rise(S('a5') - 0.1, shot('there was a city'), (45, 52, 57, 61), 0.045); m.add(boom(3.0, 36), shot('there was a city'), 0.16); grand(m, shot('there was a city') - 0.05, S('a6') - 0.1, 0.42, 0.055, inst=full); m.add(glint((74, 79, 83, 86, 91), 0.09), S('a6') - 0.05, 0.04); grand(m, S('a7') - 0.3, S('a8') - 0.15, 0.4, 0.062, inst=full, dr=0.1)
    joke('a8', 0.21); joke('a9', 0.22, 2, False); rise(S('a10') - 0.1, w('a10', 'wall') + 0.1, (40, 52, 58, 64), 0.05); hit(shot('the ocean stands round it'), 0.06); dread(shot('the ocean stands round it') + 0.1, S('a11') - 0.1, 0.055); sneak(S('a11') - 0.1, shot('the people were having a party') - 0.1, 0.26, 0.036)
    party(m, shot('the people were having a party') - 0.05, S('a19') - 0.1, g=0.055); joke('a19', 0.2, 2, False); party(m, E('a19') + 0.05, S('a12') - 0.15, g=0.04)
    [m.add(br(hz(k), 0.22), S('a12') - 0.75 + d, 0.05) for k, d in ((62, 0), (67, 0.16), (71, 0.32), (74, 0.48))]; king(S('a12') - 0.1, S('a14') - 0.2, 0.25); dread(S('a14') - 0.1, E('a14') + 0.1, 0.045); king(S('a15') - 0.05, E('a15') - 0.1, 0.25, end=True); joke('a16', 0.22, 2, False); king(S('a17') - 0.05, EV['stomp'][0] - 0.05, 0.24); party(m, EV['stomp'][0] - 0.02, S('b1') - 0.2, 0.604 / 3.5, 0.045, fade=0.3)
    # --- act 2: who wrote the letter?
    letter(S('b1') - 0.1, w('b1', 'so') - 0.1, 0.42); sneak(w('b1', 'so') - 0.1, S('b2') - 0.3, 0.25, 0.038); king(S('b2') - 0.1, E('b2') + 0.05, 0.24, 0.05); pad(m, S('b2') - 0.1, S('b3') - 0.1, (43, 55, 59, 62), 0.035, 1500); joke('b3', 0.21); sneak(S('b4') - 0.1, S('b5') - 0.1, 0.26, 0.036); king(S('b5') - 0.05, E('b5') - 0.1, 0.23, 0.04, end=True)
    m.add(glint((71, 74, 79, 78), 0.13), S('b6') - 0.1, 0.045); letter(S('b6') + 0.7, S('b16') - 0.4, 0.42, 0.036); pad(m, S('b6'), S('b16') - 0.3, (40, 52, 55, 59), 0.03, 1000); rise(w('b7', 'this') - 0.6, E('b7'), (47, 54, 59, 63), 0.035); drum(m, S('b16') - 0.1, S('b17') - 0.2, 0.26, 0.05, 'x.o.'); sneak(S('b16') - 0.1, S('b17') - 0.2, 0.26, 0.034)
    tune(m, S('b17') - 0.1, w('b17', 'king') - 0.2, 0.21, 0.04, SNEAK, S_BASS, inst=jt, tr=4, fade=0.2); king(w('b17', 'king') - 0.1, E('b18') - 0.1, 0.25, 0.044, end=True); letter(S('b19') - 0.1, S('b8') - 0.4, 0.34, 0.034); joke('b8', 0.2); joke('b9', 0.22, 2, False)
    m.add(boom(3.0, 34), EV['rumble'][0], 0.2); dread(EV['rumble'][0], shot('a piece of Atlantis was missing') - 0.05, 0.06); rise(w('b10', 'and') - 0.1, shot('a piece of Atlantis was missing'), (47, 54, 59, 63), 0.05); hit(shot('a piece of Atlantis was missing'), 0.09); grand(m, shot('a piece of Atlantis was missing') + 0.2, S('b12') - 0.15, 0.42, 0.055, minor=True, dr=0.07); king(S('b12') - 0.05, E('b12') - 0.1, 0.25, 0.036, end=True)
    chase(S('b13') - 0.1, S('b14') - 0.15, g=0.045); king(S('b14') - 0.1, EV['gate'][0] - 0.2, 0.22, 0.05, tr=-2); hit(EV['gate'][0], 0.085); dread(EV['gate'][0] + 0.2, S('b15') + 1.6, 0.055); sneak(S('b15'), w('b15', 'he') - 0.1, 0.28, 0.036); rise(w('b15', 'whistled') + 0.4, S('c1') - 0.4, (40, 52, 58, 64), 0.05); drum(m, EV['stampB'][0] - 0.6, S('c1') - 0.2, 0.2, 0.11, 'x.x.xx')
    # --- act 3: the bull
    joke('c1', 0.24, 2, False); hit(w('c2', 'run'), 0.075); chase(w('c2', 'run'), S('c3') - 0.25, g=0.06); tune(m, S('c3') - 0.2, S('c4') - 0.5, 0.36, 0.045, SINK, inst=aulos, sus=1.0); drum(m, S('c3') - 0.2, S('c4') - 0.5, 0.24, 0.07, 'x..x.o'); pad(m, S('c3') - 0.2, S('c4') - 0.4, (40, 47, 52, 59), 0.04, 1000)
    chase(EV['gallop'][1] - 0.05, S('c6') - 0.1, 2, 0.05, 0.112, True); chase(S('c6') - 0.1, EV['crash'][0], 4, 0.055, 0.108, True); hit(EV['crash'][0], 0.08, (43, 55, 59, 62)); king(S('c7') - 0.1, E('c7'), 0.24, 0.04, tr=5); joke('c8', 0.21)
    grand(m, S('c9') - 0.2, w('c9', 'and') - 0.1, 0.4, 0.05, minor=True, dr=0.07); party(m, w('c9', 'and'), S('c10') - 0.15, g=0.03); pad(m, S('c10') - 0.1, S('c15') - 0.2, (40, 52, 55, 59), 0.045, 1100); tune(m, S('c11') - 0.1, S('c15') - 0.2, 0.42, 0.04, SINK, inst=horn, sus=1.0); drum(m, S('c15') - 0.1, EV['bell'][-1], 0.357, 0.07, 'x.'); [m.add(bell(hz(55), 2.6), t, 0.05) for t in EV['bell']]
    party(m, EV['clap'][0], S('c12') - 0.15, g=0.055, fade=0.2); sneak(S('c12') - 0.1, E('c12') + 0.1, 0.27, 0.036); pad(m, S('c12') - 0.1, S('c13') + 0.2, (40, 52, 58, 64), 0.05, 1300, trem=0.5); joke('c13', 0.21, 2, False); rise(E('c13'), EV['land'][0], (47, 54, 59, 63), 0.06); hit(EV['land'][0], 0.1); button(w('c14', 'argue') - 0.4, 0.05); chase(w('c14', 'now') - 0.1, S('d1') - 0.25, g=0.06)
    # --- act 4: the tunnel
    chase(S('d1') - 0.25, S('d2') - 0.1, 2, 0.045); drum(m, S('d1') - 0.2, S('d2'), 0.236, 0.09, 'x.xx'); chase(S('d2') - 0.1, S('d3') - 0.4, 4, 0.045); hit(EV['rocks'][0], 0.07); chase(EV['rocks'][0] + 0.15, S('d4') - 0.05, 4, 0.055, 0.112); chase(S('d4') - 0.05, EV['stuck'][0] - 0.05, 5, 0.055, 0.108, True)
    hit(EV['stuck'][0], 0.085, (43, 50, 55, 61)); wah(m, EV['stuck'][0] + 0.7, 0.05); sneak(S('d16') + 0.8, S('d17') - 0.1, 0.27, 0.038); joke('d17', 0.23, 2, False); joke('d18', 0.21); dread(S('d19') - 0.2, S('d20') - 0.1, 0.06); [m.add(tuba(hz(k), 0.4), S('d19') + 0.4 + i * 0.7, 0.05) for i, k in enumerate((40, 41, 40, 41, 40))]
    grand(m, S('d20') - 0.1, w('d20', 'and') - 0.1, 0.44, 0.045, inst=lambda f, d: lay(tuba(f / 2, d), flute(f, d) * 0.6)); rise(w('d20', 'and') - 0.1, EV['pop'][0], (47, 54, 59, 63), 0.06); m.add(stab((55, 59, 62, 67), 0.4), EV['pop'][0], 0.08); chase(EV['pop'][0] + 0.05, EV['out'][0] - 0.05, 5, 0.06, 0.104, True); m.add(boom(2.6, 38), EV['out'][0], 0.14)
    grand(m, S('d5') - 0.3, S('d6') - 0.15, 0.42, 0.055, minor=True, dr=0.08); hit(w('d5', 'went') - 0.1, 0.06); rise(S('d6') - 0.1, E('d6') + 0.2, g=0.045); king(S('d7') - 0.05, E('d7') - 0.1, 0.27, 0.036); pad(m, S('d8') - 0.3, S('d9') - 0.2, (40, 52, 55, 59), 0.045, 1200); tune(m, S('d8') - 0.1, S('d9') - 0.2, 0.5, 0.045, ATL, inst=flute, sus=1.0)
    king(S('d9') - 0.05, E('d9'), 0.3, 0.03); joke('d10', 0.22); tune(m, S('d11') - 0.1, w('d11', 'then') - 0.2, 0.52, 0.036, KING, inst=box, sus=1.0); pad(m, S('d11') - 0.2, w('d11', 'then') - 0.1, (43, 55, 59, 62), 0.035, 1000); rise(w('d11', 'then') - 0.2, E('d11') + 0.5, g=0.05); fall(m, E('d11') + 0.5, 0.045)
    dread(S('d12') - 0.6, EV['wall'][0], 0.055); m.add(boom(3.2, 32), EV['wall'][0], 0.26); grand(m, EV['wall'][0], S('d13') - 0.1, 0.36, 0.075, minor=True, inst=full, dr=0.13); hit(EV['wall'][0], 0.09); chase(S('d13') - 0.1, w('d14', 'we', 1) - 0.1, g=0.045); rise(S('d14'), EV['rise'][0], (45, 52, 57, 61), 0.05)
    m.add(boom(3.0, 36), EV['rise'][0], 0.18); grand(m, EV['rise'][0] - 0.05, S('d21') - 0.1, 0.38, 0.078, inst=full, dr=0.13); king(S('d21') - 0.05, E('d21') + 0.05, 0.24, 0.042, end=True)
    # --- act 5: the answer
    tune(m, S('e1') - 0.2, w('e1', 'so') - 0.1, 0.13, 0.04, JMAJ, M_BASS, inst=pizz, tr=5, fade=0.2, step_=3); letter(w('e1', 'so') - 0.1, S('e2') - 0.05, 0.3); rise(S('e2') + 0.5, E('e2') + 0.2, (52, 58, 61, 67), 0.045); [m.add(bell(hz(k), 2.2), S('e3') + 0.1 + i * 0.55, 0.028) for i, k in enumerate((79, 78, 74, 71))]; hit(w('e3', 'so') - 0.05, 0.06); dread(S('e3') - 0.1, S('e4'), 0.055)
    joke('e4', 0.23, 2, False); m.add(stab((52, 59, 64, 66), 0.4), w('e5', 'not'), 0.05); rise(S('e5') - 0.1, E('e5') + 0.1, (47, 54, 59, 63), 0.045); letter(S('e6') - 0.1, w('e6', 'if') - 0.1, 0.36, 0.045); pad(m, S('e6') - 0.2, w('e6', 'if'), (43, 55, 59, 62), 0.045, 1300); grand(m, w('e6', 'if') - 0.1, S('e7') - 0.1, 0.42, 0.055, minor=True, dr=0.08); chase(S('e7') - 0.1, S('e8') - 0.1, g=0.055); drum(m, S('e7') - 0.1, S('e8'), 0.118, 0.07, 'xo')
    letter(S('e8') - 0.05, EV['flop'][0] - 0.05, 0.3, 0.05); rise(S('e8'), EV['flop'][0], (45, 52, 57, 61), 0.045); fall(m, EV['flop'][0] + 0.02, 0.045); joke('e9', 0.22); chase(S('e10') - 0.2, EV['bottle'][0], 5, 0.05, 0.112, True); m.add(stab((55, 59, 62, 67), 0.4), EV['bottle'][0], 0.06); m.add(boom(3.0, 36), EV['close'][0], 0.16)
    [m.add(celesta(hz(k), 2.2), EV['close'][0] + 0.5 + i * 0.3, 0.045) for i, k in enumerate((83, 79, 78, 74, 71, 67))]; pad(m, S('e11') - 0.3, S('e12'), (43, 55, 62, 66), 0.045, 1100); tune(m, S('e12') - 0.1, S('e14') - 0.3, 0.55, 0.042, ATL, inst=flute, sus=1.0); pad(m, S('e12'), S('e14') - 0.1, (40, 52, 55, 59), 0.045, 1100)
    grand(m, S('e14') - 0.2, S('f1') - 0.6, 0.5, 0.05, inst=lambda f, d: lay(conc(f, d), box(f, d) * 0.6)); m.add(bell(hz(62), 3.0), shot('somebody who still delivers letters') + 0.1, 0.045)
    # --- the true story, the jar
    tune(m, S('f1') - 0.1, S('f2') - 0.4, 0.4, 0.038, ATL, inst=aulos, sus=1.0); drum(m, S('f1') - 0.1, S('f2') - 0.4, 0.4, 0.045, 'x..o'); rise(S('f2') + 0.4, EV['quake2'][0], (47, 54, 59, 63), 0.04); hit(EV['quake2'][0], 0.065); dread(EV['quake2'][0] + 0.2, w('f2', 'and') - 0.1, 0.05); tune(m, w('f2', 'and') - 0.1, S('f3') - 0.3, 0.45, 0.036, SINK, inst=flute, sus=1.0); pad(m, w('f2', 'and'), S('f3') - 0.1, (40, 52, 55, 59), 0.035, 1000)
    letter(S('f3') - 0.1, w('f3', 'sentence') + 0.1, 0.42, 0.036); letter(w('f3', 'sentence') + 1.0, S('f4') - 0.2, 0.42, 0.026); grand(m, S('f4') - 0.2, S('f5') - 0.2, 0.44, 0.05, inst=flute); joke('f5', 0.22, 2, False); sneak(S('f6') - 0.1, S('f7') - 0.2, 0.27, 0.034); rise(S('f7') - 0.2, E('f7') + 1.9, (40, 52, 58, 64), 0.06); dread(S('f7'), DUR - 1.2, 0.06); t = E('f7') + 1.9
    hit(t, 0.07); m.add(boom(3.0, 34), t, 0.09); m.add(bell(hz(64), 3.0), t + 0.1, 0.05); m.add(bell(hz(63), 3.0), t + 0.75, 0.04)
    return m.x.astype(np.float32)


# ------------------------------------------------------------------ real sounds (audio/sfx, CC0), each with the echo of its place
_C = {}
def X(name, rate=1.0, t0=0.0, dur=None, fade=0.02, lo=None, hi=None):  # a recording: rate < 1 = slower and lower
    k = (name, rate)
    if k not in _C:
        x, sr = sf.read(os.path.join(ROOT, 'audio/sfx', name + '.flac')); assert sr == SR
        _C[k] = (np.interp(np.arange(0, len(x) - 1, rate), np.arange(len(x)), x) if rate != 1 else x).astype(np.float32)
    x = _C[k][int(t0 * SR):].astype(np.float64); x = x[:int(dur * SR)] if dur else x; x = x.copy()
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

_O, _ST, _H, _T = (0.35, 0.04, 3000), (0.6, 0.07, 3200), (1.7, 0.26, 2800), (2.1, 0.32, 2300)  # open sea, a stone city under the sky, the king's hall, the tunnel
ROOMS = {'day': _O, 'gold': _O, 'night': _O, 'city': _ST, 'hall': _H, 'tunnel': _T}
class Fx:  # events go in dry; at the end every room adds its echo (the same left and right level: nothing moves)
    def __init__(self): self.dry = np.zeros(N, np.float32); self.room = {}
    def add(self, x, t, g=1.0, room=None):
        i = int(round(t * SR)); x = np.asarray(x, dtype=np.float64)
        if i < 0: x = x[-i:]; i = 0
        m = min(len(x), N - i)
        if m <= 0: return
        self.dry[i:i + m] += x[:m] * g; k = room or set_at(t + 0.02)
        if k in ROOMS:
            k = ROOMS[k]; self.room.setdefault(k, np.zeros(N, np.float32)); self.room[k][i:i + m] += x[:m] * g
    def out(self):
        y = np.vstack([self.dry, self.dry]); M = 20 * SR
        for (rt, wet, br), x in self.room.items():  # 20 seconds at a time (the same result as in one go, with a tenth of the memory)
            ir = B.reverb_ir(rt, 0.012, br)
            for i in range(0, N, M):
                if not x[i:i + M].any(): continue
                z = np.vstack([signal.fftconvolve(x[i:i + M].astype(np.float64), ir[c]) for c in range(2)])
                n = min(z.shape[1], N - i); y[:, i:i + n] += (z[:, :n] * wet).astype(np.float32)
        return y

BEDS = {}
def bed(a, t0, t1, kind, gain):  # one steady bed between t0 and t1; neighbours cross over in a third of a second
    t0, t1 = max(0, t0 - 0.16), min(DUR, t1 + 0.16); n = int((t1 - t0) * SR)
    if t1 - t0 < 0.4: return
    if kind not in BEDS:
        M = int(60 * SR); x = {'room': lambda: lp(brown(M), 240) + bp(pink(M), 1200, 4200) * 0.05, 'wood': lambda: lp(brown(M), 300) + bp(pink(M), 500, 1600) * 0.05, 'sea': lambda: lp(pink(M), 620) * 0.45 + bp(pink(M), 2600, 6500) * 0.12,
             'air': lambda: norm(tile('gale', 60, 0.9, 1.0, hi=1500)) + lp(brown(M), 200) * 0.3, 'storm': lambda: norm(tile('rain', 60, 1.0, 1.0, hi=8000)) * 0.55 + norm(tile('gale', 60, 1.0, 1.0)) * 0.7 + lp(brown(M), 160) * 0.8, 'falls': lambda: norm(tile('rain', 60, 0.62, 1.0, hi=3800)) * 0.7 + lp(brown(M), 220) * 0.8, 'under': lambda: lp(brown(M), 170) + bp(pink(M), 200, 500) * 0.1}[kind]()
        BEDS[kind] = x / (np.sqrt((x ** 2).mean()) + 1e-9) * 0.1
    f = min(0.33, (t1 - t0) / 2.2); src = BEDS[kind]; i = int(rng.integers(0, max(1, len(src) - n))); a.add(np.vstack([src[i:i + n]] * 2) * env(min(n, len(src)), [(0, 0), (f, 1), (t1 - t0 - f, 1), (t1 - t0, 0)]), t0, gain)
SETBED = {'day': ('sea', 0.22), 'gold': ('sea', 0.2), 'night': ('air', 0.2), 'city': ('falls', 0.16), 'hall': ('room', 0.13), 'tunnel': ('under', 0.34), 'vase': ('room', 0.08)}

def fx():
    a, bd = Fx(), Bus(); runs = []; r = np.random.default_rng(23); LOUD = {'the sea opens', 'right under our ship', 'the plug out of the ocean', 'this is Lost Legends', 'hold on to something', 'round and round', 'as high as a mountain', 'a whale inside the wall', 'as surprised as I am', 'the ocean stands round it', 'and the wall fell', 'the whole ocean came down', "we can't sail through that", 'we will ride it', 'the water filled that hole', 'and it carried the Kestrel up'}
    SEA = {'all the way back to the sun', 'there goes my chair', 'they would never have come', 'the hole is closing', 'the very last piece of Atlantis', 'as if nothing had ever been there'}
    for t0, t1, st, name in SHOTS:  # beds from the shot list; neighbours with the same bed are one bed
        k, g = SETBED.get(st, ('room', 0.1))
        if name in LOUD: k, g = 'falls', 0.34
        if name in SEA: k, g = 'sea', 0.22
        if name == 'the bottle drifted': k, g = 'under', 0.3
        if runs and runs[-1][2] == k and abs(runs[-1][3] - g) < 0.05: runs[-1][1] = t1
        else: runs.append([t0, t1, k, g])
    for q in runs: bed(bd, *q)
    def feet(t0, t1, per, who=3, g=0.16, heavy=0, wet=0):  # sandals and boots on stone; later in water
        for p in range(who + heavy):
            H = p >= who; t = t0 + r.uniform(0, per); i = p; rate = 0.68 if H else 0.86 + 0.1 * p
            while t < t1:
                a.add(X(('step1', 'step2', 'step3', 'step4')[(i * 2 + p) % 4], rate, hi=3000), t, g * (1.6 if H else 1.1) * r.uniform(0.7, 1.1))
                if wet: a.add(X('splash2', r.uniform(1.5, 2.0) * (0.8 if H else 1), 0, 0.3, 0.12), t, g * wet * r.uniform(0.5, 0.9))
                t += per * r.uniform(0.94, 1.06); i += 1
    def boards(t0, t1, per, who=2, g=0.16, heavy=0):  # the same boots on the deck
        for p in range(who + heavy):
            H = p >= who; t = t0 + r.uniform(0, per); i = p
            while t < t1: a.add(X(('step1', 'step2', 'step3', 'step4')[(i * 2 + p) % 4], 0.66 if H else 0.84 + 0.1 * p, hi=2600), t, g * (1.6 if H else 1.1) * r.uniform(0.7, 1.1)); a.add(X('thud', r.uniform(1.6, 1.9) * (0.7 if H else 1), dur=0.14), t, g * (0.8 if H else 0.45)); t += per * r.uniform(0.94, 1.06); i += 1
    def creak(t0, t1, every, g, rate=0.7):  # the ship works: a groan of wood now and then, never on a beat
        t = t0
        while t < t1 - 0.8:
            k = int(r.integers(0, 3)); x = (lambda: X('strain', rate, r.uniform(0, 3.5), 1.1, 0.3, hi=2400), lambda: X('bigdoor', rate * 1.2, r.uniform(0.2, 3), 1.6, 0.6, hi=2200), lambda: X('plank1', rate))[k](); n = min(len(x) // 3, int(.12 * SR)); x[:n] *= np.linspace(0, 1, n); a.add(x, t, g * r.uniform(0.6, 1)); t += every * r.uniform(0.7, 1.4)
    def rumble(t, d, g, rate=0.8): a.add(X('rumble', rate, 0, d, min(2.0, d * 0.4)), t, g); a.add(X('boomroll', 0.75), t, g * 0.6)
    def stones(t, n, g, gap=0.2, rate=0.9): [a.add(X(('debris1', 'debris2', 'rubble')[i % 3], rate * r.uniform(0.85, 1.15), 0, 1.6, 0.6), t + i * gap * r.uniform(0.7, 1.3), g * r.uniform(0.6, 1)) for i in range(n)]
    def splash(t, g=0.6, rate=0.7): a.add(X('splash', rate), t, g); a.add(X('splash2', rate * 1.1), t + 0.12, g * 0.5)
    def pour(t0, t1, g, rate=0.9, ramp=0.4): d = t1 - t0; x = tile('rain', d, rate, 0.3, hi=6000); a.add(x * env(len(x), [(0, 0), (min(ramp, d / 3), 1), (d - min(0.4, d / 3), 1), (d, 0)]), t0, g)
    def paper(t, g=0.3, rate=1.1, d=0.9): a.add(X('paper', rate, 0, d, 0.3), t, g)
    def whale(t, g=0.4, rate=0.3, d=3.0): x = lp(X('moo', rate, 0, d, 0.8), 900); a.add(x * env(len(x), [(0, 0), (0.3, 1), (len(x) / SR, 0)]), t, g); x = lp(X('moan', rate * 1.25, 0, d, 0.8), 1200); a.add(x, t + 0.25, g * 0.6)
    def gallop(t0, t1, g=0.4, per=0.42):  # four hooves: ta-da-dum, and the ground under them
        t = t0
        while t < t1:
            for j, o in enumerate((0, 0.09, 0.2)): a.add(X('thud', 1.25 - 0.12 * j, dur=0.2), t + o, g * (0.7 + 0.15 * j)); a.add(X(('step1', 'step3', 'step2')[j], 0.7, hi=2400), t + o, g * 0.8)
            t += per * r.uniform(0.97, 1.03)
    def clap(t0, t1, g=0.16, n=9):
        for _ in range(int(n * (t1 - t0))): t = r.uniform(t0, t1); a.add(X('punch', r.uniform(2.0, 2.9), 0, 0.12, 0.05, lo=500), t, g * r.uniform(0.4, 1) * min(1, (t - t0) / 0.2 + 0.2, (t1 - t) / 0.5 + 0.1))
    def body(t, g=0.6): a.add(X('mattress', 0.85), t, g); a.add(X('thud2', 0.9), t, g * 0.8)
    # --- the hook
    rumble(0.0, 3.0, 0.5); pour(0.0, shot('a bottle hits Haldor'), 0.4); a.add(X('whoosh2', 1.2), EV['bonk'][0] - 0.3, 0.3); a.add(X('bonk'), EV['bonk'][0], 0.8); a.add(X('jarroll', 1.4, 0, 1.2, 0.4), EV['bonk'][0] + 0.2, 0.3); a.add(X('cork'), shot('the letter') + 0.12, 0.6); paper(shot('the letter') + 0.35, 0.45); paper(shot('Finn, this is...') + 0.1, 0.3, 1.2, 0.6)
    creak(4.5, S('o6') - 0.4, 2.6, 0.25); a.add(X('gull'), 9.0, 0.13); a.add(X('gull', 0.92), shot('it smells like fish') + 1.6, 0.12); a.add(X('snort2', 1.4, 0, 0.5), S('o5') - 0.35, 0.22); t = shot('the sea opens'); rumble(t - 0.5, 6.5, 0.9, 0.7); splash(t + 0.1, 0.8, 0.5); a.add(X('bigdoor', 0.6, 0.2, 2.6, 0.8), shot('right under our ship') + 0.2, 0.5); a.add(X('flush', 0.62, 0, 6.0, 2.0), shot('right under our ship') + 0.5, 0.5)
    creak(shot('the plug out of the ocean'), S('a5'), 2.0, 0.42, 0.65); splash(shot('this is Lost Legends') + 0.6, 0.5, 0.6)
    # --- act 1
    t = shot('hold on to something'); a.add(X('scrape', 0.9, 0, 0.9, 0.3), t + 0.5, 0.3); body(E('a1') - 0.1, 0.5); splash(t + 2.4, 0.45, 0.65); splash(shot('round and round') + 0.4, 0.6, 0.55); splash(shot('as high as a mountain') + 1.2, 0.5, 0.6); rumble(shot('round and round'), 5.0, 0.5, 0.6); whale(shot('a whale inside the wall') + 0.7, 0.55); whale(shot('as surprised as I am') + 0.3, 0.4, 0.42, 1.8)
    a.add(X('whoosh', 0.6), shot('at the bottom of the ocean') - 0.1, 0.35); splash(EV['splashK'][0], 1.0, 0.5); body(EV['splashK'][0] + 0.15, 0.5); creak(EV['splashK'][0] + 0.8, S('a7') + 1, 2.4, 0.35); [a.add(X('drip2', 0.6 + 0.08 * i), EV['splashK'][0] + 1.3 + 0.35 * i, 0.22) for i in range(5)]; a.add(X('coinspin', 0.9, 0, 1.6, 0.6), shot('I live here now') + 0.5, 0.2)
    a.add(X('boomfar', 0.7), shot('the ocean stands round it') + 0.1, 0.4); pour(shot('and it was leaking') + 0.1, shot1('and it was leaking'), 0.35, 1.2); [a.add(X('drip1', 0.8 + 0.1 * (i % 3)), shot('and it was leaking') + 0.2 + i * 0.27, 0.35) for i in range(8)]; clap(shot('the people were having a party') + 0.2, S('a19') - 0.2, 0.1, 6); pour(shot('there was cake, and a small waterfall') + 0.4, S('a19'), 0.22, 1.1); a.add(X('slurp', 1.0, 0, 0.9, 0.2), S('a19') - 0.35, 0.28); a.add(X('chew', 1.0, 0, 1.0, 0.3), E('a19') + 0.05, 0.3)
    clap(S('a12') - 0.8, S('a12') + 0.1, 0.13, 10); clap(E('a12') - 0.1, S('a13') + 0.6, 0.13, 12); a.add(X('squelch', 0.8), S('a16') + 0.5, 0.3); a.add(X('squelch', 0.7), E('a16') - 0.3, 0.3); pour(E('a16') - 0.2, S('a17') + 0.1, 0.4, 1.4, 0.1); [a.add(X('splash2', 1.0 + 0.1 * (i % 2), 0, 0.7, 0.3), t, 0.45) or a.add(X('mattress', 1.2), t, 0.25) for i, t in enumerate(EV['stomp'])]
    # --- act 2
    feet(S('b1') + 0.3, shot('the king shows them his palace') + 0.2, 0.42, 3, 0.1, 1); a.add(X('bigdoor', 0.7, 0.3, 2.4, 0.7), shot('the king shows them his palace') - 0.1, 0.45); feet(shot('the king shows them his palace') + 0.2, shot('who wrote that letter'), 0.44, 3, 0.12, 1); a.add(X('whoosh', 0.55), shot('his head touches the roof') + 0.1, 0.25); feet(shot('did you write us this letter') + 0.1, shot('did you write us this letter') + 1.0, 0.4, 1, 0.12)
    paper(S('b6') + 0.5, 0.38); paper(shot('the same paper, the same golden ink') + 0.2, 0.32, 1.0, 1.0); a.add(X('thud', 1.5), shot('from this very table') + 0.5, 0.3); [a.add(X('scrape2', 1.6 + 0.1 * i, 0, 0.5, 0.15), t, 0.14) for i, t in enumerate(np.arange(E('b16') - 0.1, S('b17') + 0.2, 0.3))]; paper(shot('like a cook') + 0.1, 0.32, 1.2, 0.5); paper(shot('upside down') + 0.1, 0.32, 1.1, 0.5); paper(shot('his own name') + 0.1, 0.36, 0.9, 0.8); paper(S('b18') + 1.6, 0.25, 1.1, 0.5)
    a.add(X('clay', 1.0), S('b8') - 0.25, 0.4); a.add(X('clay2', 0.9), S('b8') + 0.9, 0.3); a.add(X('clay2', 0.8), E('b9') - 0.2, 0.3); a.add(X('thud', 1.3), E('b9') + 0.15, 0.3); q = EV['rumble'][0]; rumble(q, 4.5, 1.0, 0.75); stones(q + 0.3, 6, 0.4, 0.35); [a.add(X('jarbreak', 0.9 + 0.1 * i), q + 0.5 + 0.45 * i, 0.3) for i in range(3)]; feet(shot('they ran to the balcony') + 0.05, shot1('they ran to the balcony'), 0.2, 3, 0.2, 1)
    s = EV['sink1'][0]; rumble(s, 6.0, 1.0, 0.6); splash(s + 0.3, 1.0, 0.45); splash(s + 1.1, 0.8, 0.55); stones(s, 9, 0.55, 0.3, 0.8); pour(s + 0.3, S('b12') - 0.3, 0.45, 0.8, 0.8); a.add(X('bigdoor', 0.6, 0.2, 2.6, 0.6), shot('close the golden gate') - 0.3, 0.5); g = EV['gate'][0]; a.add(X('slam', 0.6), g, 0.9); a.add(X('crash', 0.7, 0, 1.6, 0.8), g, 0.5); a.add(X('bell', 0.45), g + 0.02, 0.2)
    x = flute(hz(91), 0.5) + 0; t = w('b15', 'whistled'); a.add(x, t - 0.05, 0.12); a.add(flute(hz(96), 0.4), t + 0.32, 0.12); [a.add(X('thud', 0.8), t, 0.6) or a.add(X('scrape', 1.1, 0, 0.35, 0.1), t + 0.05, 0.4) for t in EV['stampB']]; a.add(X('snort1', 0.75), EV['stampB'][0] - 0.5, 0.6); a.add(X('snort2', 0.7), EV['stampB'][-1] + 0.3, 0.6)
    # --- act 3
    a.add(X('moo', 0.75), S('c1') - 1.0, 0.45); a.add(X('snort1', 0.8), S('c2') - 0.4, 0.5); feet(EV['gallop'][0] - 0.1, shot('wild bulls in the temple'), 0.19, 3, 0.2, 1); gallop(EV['gallop'][0], shot('wild bulls in the temple'), 0.5); a.add(X('moo', 0.8), shot('run') + 0.4, 0.4); a.add(X('moan', 0.8), shot('wild bulls in the temple') + 0.7, 0.2); a.add(X('chain', 1.0), shot('only the kings may catch them') + 0.7, 0.2)
    gallop(shot('Haldor is riding on the bull'), EV['crash'][0], 0.42); a.add(X('snort2', 0.8), S('c5') - 0.2, 0.4); a.add(X('moo', 0.9), E('c5') - 0.2, 0.35)
    for i, t in enumerate(EV['smash']): a.add(X('crash', 1.1 + 0.08 * i, 0, 1.2, 0.5), t, 0.5); a.add(X(('jarbreak', 'splat', 'jarbreak', 'splat2')[i % 4], 1.0), t + 0.05, 0.45); a.add(X('plank%d' % (i % 2 + 1), 0.9), t + 0.1, 0.4)
    [a.add(X('squelch', 1.0 + 0.15 * i), EV['smash'][0] + 0.4 + 0.3 * i, 0.22) for i in range(4)]; t = EV['wed'][0]; a.add(X('splat', 0.8), t, 0.6); a.add(X('bell', 1.3), t + 0.1, 0.14); a.add(X('jarbreak', 1.1), t + 0.2, 0.35); c = EV['crash'][0]; a.add(X('crash', 0.7), c, 1.0); a.add(X('slam', 0.55), c, 0.8); a.add(X('crack1', 0.7), c, 0.7); a.add(X('bell', 0.4), c + 0.03, 0.25); stones(c + 0.15, 6, 0.5, 0.18); gallop(c + 0.1, c + 2.0, 0.3)
    [a.add(X('coin', 0.8 + 0.1 * i), c + 0.6 + 0.22 * i, 0.2) for i in range(5)]; feet(shot('the way to the harbour') + 0.1, shot1('the water was up to their knees') - 0.3, 0.4, 3, 0.09, 1, 2.6); pour(shot('they believe the wall will hold') - 0.2, S('c15') - 0.3, 0.2, 1.0); feet(shot('somebody has to show them') + 1.6, S('c15') - 0.2, 0.3, 1, 0.18)
    for i, t in enumerate(EV['bell']): a.add(X('bell', 0.36, 0, 3.5, 2.0), t, 0.55); a.add(X('clash5', 0.4, 0, 1.8, 0.9, hi=2500), t, 0.35)
    clap(EV['clap'][0], S('c12') - 0.1, 0.24, 22); t = shot('and then somebody else did it'); rumble(t, 4.0, 0.4, 0.6); whale(t + 0.4, 0.55, 0.28, 3.4); L = EV['land'][0]; a.add(X('whoosh', 0.5), L - 1.0, 0.5); pour(L - 1.2, L + 1.8, 0.6, 0.8); splash(L, 1.2, 0.42); splash(L + 0.35, 0.9, 0.55); body(L, 1.0); a.add(X('crash', 0.65, 0, 2.0, 0.9), L, 0.8); rumble(L, 3.0, 0.7); stones(L + 0.2, 5, 0.45, 0.22); whale(shot('very hard to argue with') + 0.3, 0.4, 0.45, 1.6)
    N0 = shot('now everybody ran'); feet(N0, shot1('now everybody ran') + 0.6, 0.17, 5, 0.16, 2, 1.8); [a.add(X('gasp', q), N0 + d, 0.25) for q, d in ((0.9, 0.05), (1.1, 0.3), (0.8, 0.6))]
    # --- act 4
    creak(S('d1'), EV['stuck'][0], 2.2, 0.36); splash(shot('a tunnel under the rings') + 0.3, 0.5, 0.65); splash(shot('every boat in Atlantis') + 0.8, 0.35, 0.8); [a.add(X('drip%d' % (i % 3 + 1), 0.7 + 0.1 * (i % 2)), shot('a tunnel under the rings') + 1 + i * 0.83, 0.25) for i in range(7)]; boards(S('d2') + 0.8, shot('the roof is falling down') - 0.4, 0.2, 1, 0.22)
    for i, t in enumerate(EV['rocks']): rumble(t - 0.2, 2.4, 0.7, 0.9); a.add(X('crack2', 0.7), t - 0.1, 0.6); stones(t, 5, 0.6, 0.16); splash(t + 0.45, 0.8, 0.55)
    creak(shot('holding up a whole city'), EV['stuck'][0] - 0.3, 0.9, 0.5, 0.55); t = shot('holding up a whole city'); a.add(X('grunt', 0.85), t + 0.05, 0.3); a.add(X('strain', 0.7, 0, 3.0, 0.8), t + 0.2, 0.5); k = EV['stuck'][0]; a.add(X('crash', 0.8, 0, 1.6, 0.7), k, 0.8); a.add(X('bigdoor', 0.5, 0.2, 3.0, 1.0), k, 0.9); a.add(X('scrape', 0.6, 0, 1.6, 0.6), k, 0.5); [body(k + 0.15 + 0.13 * i, 0.5) for i in range(3)]; stones(k + 0.2, 3, 0.4)
    a.add(X('gasp', 0.75), E('d17') + 0.05, 0.5); a.add(X('gasp', 0.95), E('d17') + 0.2, 0.35); a.add(X('strain', 1.2, 0, 1.0, 0.3), S('d18') - 0.3, 0.35); creak(shot('nobody had measured ours'), S('d19') - 0.5, 1.8, 0.4, 0.6); rumble(S('d19') - 0.1, 4.5, 0.45, 0.55); [splash(S('d19') + 0.8 + i * 1.1, 0.35, 0.55) for i in range(3)]; whale(EV['whale'][0], 0.75, 0.3, 3.4); a.add(X('thud2', 0.5), shot('and we were in his way') + 0.5, 1.0); a.add(X('strain', 0.6, 0, 2.6, 0.5), shot('and we were in his way') + 0.4, 0.7)
    p = EV['pop'][0]; a.add(X('cork', 0.55), p, 0.8); a.add(X('cork2', 0.8), p + 0.02, 0.5); a.add(X('crack1', 0.7), p, 0.5); splash(p + 0.1, 0.65, 0.6); a.add(X('whoosh', 0.8), p + 0.1, 0.6); o = EV['out'][0]; splash(o + 0.1, 1.1, 0.45); splash(o + 0.7, 0.7, 0.6); creak(o + 0.8, S('d12') - 0.4, 2.8, 0.3); s = EV['sink2'][0]; rumble(s, 5.0, 0.95, 0.6); splash(s + 0.4, 1.0, 0.45); splash(s + 1.2, 0.7, 0.55); stones(s, 8, 0.5, 0.28, 0.8)
    pour(S('d6') - 0.2, S('d8') - 0.2, 0.3, 0.9); [a.add(X('splash2', 0.9, 0, 0.9, 0.4), S('d7') + 0.3 + i * 0.9, 0.25) for i in range(3)]; a.add(X('scrape', 0.8, 0, 1.0, 0.4), S('d9') - 0.2, 0.3); j = shot('and then he jumped'); feet(j - 0.1, j + 0.5, 0.2, 1, 0.2); a.add(X('whoosh2', 0.9), w('d11', 'jumped') - 0.1, 0.5); body(E('d11') + 0.55, 0.8); a.add(X('coinspin', 1.1, 0, 1.4, 0.6), E('d11') + 0.7, 0.3)
    f = EV['wall'][0]; a.add(X('crack2', 0.45), f - 0.5, 0.8); rumble(f - 0.3, 8.0, 1.2, 0.55); splash(f, 1.2, 0.38); splash(f + 0.9, 1.1, 0.45); splash(f + 2.2, 1.0, 0.42); pour(f, EV['rise'][0] + 1.5, 0.75, 0.75, 1.2); stones(f + 0.6, 8, 0.5, 0.4, 0.7); creak(S('d13'), S('d21'), 1.4, 0.5, 0.6); u = EV['rise'][0]; rumble(u - 0.2, 6.0, 0.8, 0.65); splash(u + 0.2, 1.1, 0.42); a.add(X('gale', 1.0, 0, 5.0, 1.5), u + 0.5, 0.4); splash(shot('all the way back to the sun') + 0.2, 1.0, 0.48)
    a.add(X('gull'), S('d21') - 0.7, 0.18); a.add(X('gull', 0.93), S('d21') + 2.6, 0.15); a.add(X('drip2', 0.6), S('d21') + 0.6, 0.25); a.add(X('splash2', 1.0, 0, 1.0, 0.4), S('d21') + 1.2, 0.25)
    # --- act 5
    creak(S('e1'), S('e7') - 0.3, 3.4, 0.24, 0.9); a.add(X('gull', 1.05), S('e1') + 1.0, 0.15); paper(S('e2') - 0.1, 0.36); paper(shot('one by one') + 0.1, 0.22, 0.9, 1.2)
    for t in np.arange(w('e3', 'one') + 0.1, w('e3', 'so') - 0.2, 0.42): a.add(X('poof', 1.9, 0, 0.3, 0.1), t, 0.12)
    a.add(X('poof', 0.8), w('e3', 'so') + 0.2, 0.45); a.add(X('gale', 1.6, 0, 1.4, 0.5, lo=300, hi=1800), w('e3', 'so') + 0.1, 0.35); a.add(X('gasp', 0.8), shot('through my own belly') + 0.02, 0.35); rumble(shot('the hole is closing') - 0.2, 4.0, 0.5); splash(shot('the hole is closing') + 0.2, 0.5, 0.55); boards(shot('write, Finn'), shot('write, Finn') + 0.9, 0.2, 2, 0.2); a.add(X('thud', 1.3), S('e8') - 0.2, 0.3)
    [a.add(X('scrape2', 1.7 + 0.1 * (i % 3), 0, 0.42, 0.12), t, 0.2) for i, t in enumerate(np.arange(S('e8') + 0.1, EV['flop'][0] - 0.3, 0.36))]; t = EV['flop'][0]; a.add(X('splat'), t, 0.8); [a.add(X('squelch', 1.2 + 0.1 * i), t + 0.25 + 0.22 * i, 0.3) for i in range(5)]; t = shot('into a bottle'); paper(t + 0.05, 0.4, 1.3, 0.5); a.add(X('cork2', 1.1), t + 0.75, 0.55); a.add(X('whoosh2', 1.1), EV['throw'][0], 0.5); splash(EV['bottle'][0], 0.45, 1.1); a.add(X('drip1', 0.6), EV['bottle'][0] + 0.1, 0.4)
    t = EV['close'][0]; splash(t, 0.9, 0.5); rumble(t - 0.2, 2.5, 0.5); a.add(X('flush', 0.7, 2.5, 3.0, 1.2), t - 0.9, 0.35); creak(S('e12') - 0.5, S('e14') - 0.5, 3.2, 0.2, 0.9); a.add(X('gull', 0.9), S('e13') + 1.2, 0.13); a.add(X('gale', 1.3, 0, 2.4, 0.8, lo=250, hi=1500), shot('somebody who still delivers letters') + 0.1, 0.35); a.add(X('bell', 0.35), shot('somebody who still delivers letters') + 0.3, 0.16); paper(shot('somebody who still delivers letters') + 1.8, 0.3)
    # --- the true story, the jar
    a.add(X('scrape2', 1.2, 0, 0.9), shot('one man, called Plato') + 0.5, 0.14); a.add(X('scrape2', 1.3, 0, 0.8), shot('one man, called Plato') + 1.5, 0.14); q = EV['quake2'][0]; rumble(q, 4.0, 0.8, 0.7); stones(q + 0.1, 6, 0.45, 0.3); splash(q + 1.0, 0.7, 0.5); [a.add(X('scrape', 1.0 + 0.1 * (i % 2), 0, 0.4, 0.12), shot('nobody could find it') + 0.4 + i * 0.75, 0.25) for i in range(4)]; [a.add(X('scrape2', 1.6 + 0.1 * i, 0, 0.45, 0.12), S('f3') + 0.4 + i * 0.4, 0.17) for i in range(6)]; a.add(X('gull'), S('f4') + 1.0, 0.13)
    creak(S('f4'), S('f6'), 3.2, 0.2, 0.9); a.add(X('clay2', 0.9), S('f6') - 0.3, 0.3); a.add(X('clay', 0.9), E('f6') - 0.1, 0.35); a.add(X('thud', 1.2), E('f6') + 0.15, 0.3)
    for i, t in enumerate(EV['knock'][:9]): a.add(X('doorknock', 1.0 + 0.04 * (i % 3), 0, 0.22, 0.06), t, 0.75); a.add(X('clay2', 0.7, 0, 0.3, 0.1), t, 0.3)
    t = E('f7') + 1.9; a.add(X('lid', 0.8), t, 0.7); a.add(X('grind', 0.8, 0, 0.8, 0.3), t, 0.3); a.add(X('gale', 1.5, 0, 2.0, 0.8, lo=250, hi=1600), t + 0.1, 0.5)
    y = bd.x.astype(np.float32); del bd; _C.clear(); BEDS.clear(); return a.out(), y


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
    if CFG.get('estimate') and not os.environ.get('PREVIEW'): sys.exit(f"build/ep23/timeline.json has estimated lines ({CFG['estimate']}): run ep23_timing.py on the takes first (PREVIEW=1 to go on)")
    from concurrent.futures import ProcessPoolExecutor
    with ProcessPoolExecutor(int(os.environ.get('MIXW', 3)), max_tasks_per_child=1, mp_context=__import__('multiprocessing').get_context('spawn')) as ex: a, b, c = ex.submit(voices), ex.submit(score), ex.submit(fx); (vo, act), mus, (ev, beds) = a.result(), b.result(), c.result()  # side by side
    G_FX, G_MUS = float(os.environ.get('G_FX', 0.8)), float(os.environ.get('G_MUS', 1.15))
    te = np.arange(mus.shape[1]) / SR; mus = mus * np.interp(te, [CFG['lines'][-1]['at'] + CFG['lines'][-1]['dur'], DUR - 3.4], [1.0, 1.35])  # nobody talks any more: the last picture belongs to the music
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
