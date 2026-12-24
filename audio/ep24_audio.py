#!/usr/bin/env python3
"""Ep24 "If Haldor Stops Talking, We Die": soundtrack (20 minutes). Every cue sits on the voice timeline (build/ep24/timeline.json,
film/js/ep24/timing.js) or on an exact event of the picture (build/ep24/events.json, written by EP=24 node render/render.mjs shots).

Effects are REAL recordings (audio/sfx, all CC0, made by audio/sfx_make.py). Voices stay dry. Nothing pans or swells.
Music on D, the scale of the old story tellers (a small step, a wide step): TALE (Haldor's story, plucked strings and a hand drum), GENIE (his
own heavy tune), FLY (wide and golden), CHASE, SNEAK, STARS (a music box), WALTZ (the birds), ROYAL (the thief's palace), LONELY (inside the jar,
a wooden flute; the same tune comes back in a bright key when the sun rises), PAPER (almost nothing: one note now and then).
Usage: cbenv python audio/ep24_timing.py && EP=24 node render/render.mjs shots 2>/dev/null | grep -P "^[0-9]" > build/ep24/shots.txt && python3 audio/ep24_audio.py"""
import json, os, re, subprocess, sys, wave
os.environ['EP'] = '24'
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
WT = json.loads(subprocess.run(['node', '-e', "import('./film/js/ep24/timing.js').then(m => console.log(JSON.stringify(m.WT)))"],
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


# ------------------------------------------------------------------ music on D
TALE = [(62, 1.5), (63, .5), (66, 1), (67, 1), (69, 2), (70, 1), (69, 1), (67, 1.5), (66, .5), (67, 1), (69, 1), (66, 3), (0, 1), (74, 1.5), (72, .5), (70, 1), (69, 1), (70, 1), (69, .5), (67, .5), (66, 2), (63, 1), (66, 1), (67, 1), (66, .5), (63, .5), (62, 3), (0, 1)]
T_CH = [(38, 50, 57, 62), (43, 55, 58, 62), (43, 55, 58, 62), (38, 50, 57, 62), (43, 55, 58, 62), (38, 50, 57, 62), (48, 55, 60, 63), (38, 50, 57, 62)]
T_BASS = [38, 45, 43, 38, 43, 45, 38, 45, 43, 38, 38, 45, 48, 43, 38, 45]
FLY = [(69, 1), (74, 2), (78, 1), (81, 3), (79, .5), (78, .5), (76, 2), (79, 1), (78, 1), (74, 4), (69, 1), (74, 2), (78, 1), (83, 2), (81, 1), (79, 1), (78, 1), (76, 1), (74, 1), (76, 1), (74, 3), (0, 1)]
F_CH = [(38, 50, 57, 66), (43, 55, 62, 67), (45, 57, 61, 64), (47, 54, 59, 66), (38, 50, 57, 66), (43, 55, 59, 67), (45, 57, 61, 64), (38, 50, 57, 66)]
CHASE = [(74, 1), (74, 1), (72, 1), (70, 1), (69, 2), (66, 1), (67, 1), (69, 1), (70, 1), (69, 1), (67, 1), (66, 2), (63, 1), (62, 1), (62, 1), (63, 1), (66, 1), (67, 1), (69, 1), (70, 1), (72, 1), (70, 1), (69, 1), (67, 1), (66, 1), (63, 1), (62, 2), (69, 1), (72, 1)]
C_BASS = [38, 45, 38, 45, 43, 38, 45, 38]
CMAJ = [(74, 1), (74, 1), (73, 1), (71, 1), (69, 2), (66, 1), (67, 1), (69, 1), (71, 1), (69, 1), (67, 1), (66, 2), (64, 1), (62, 1), (62, 1), (64, 1), (66, 1), (67, 1), (69, 1), (71, 1), (74, 1), (76, 1), (78, 1), (76, 1), (74, 1), (71, 1), (74, 2), (69, 1), (73, 1)]
SNEAK = [(50, 1), (0, 1), (53, 1), (52, 1), (50, 1), (0, 1), (56, 1), (57, 1), (0, 1), (55, 1), (53, 1), (52, 1), (49, 1), (0, 1), (50, 1), (0, 1)]
S_BASS = [38, 45, 38, 44, 43, 38, 45, 38]
GENIE = [(50, 1.5), (51, .5), (54, 1), (51, 1), (50, 2), (0, 1), (45, 1), (48, 1.5), (46, .5), (45, 1), (43, 1), (45, 3), (0, 1), (50, 1.5), (51, .5), (54, 1), (55, 1), (57, 2), (54, 1), (51, 1), (55, 1), (54, .5), (51, .5), (48, 1), (51, 1), (50, 3), (0, 1)]
G_BASS = [38, 38, 38, 33, 36, 31, 33, 33, 38, 38, 45, 38, 43, 36, 38, 38]
STARS = [(74, 1), (81, 2), (0, 1), (79, 1), (78, 2), (0, 1), (76, 1), (83, 2), (0, 1), (81, 3), (0, 1), (74, 1), (78, 2), (0, 1), (79, 1), (76, 2), (0, 1), (73, 1), (76, 2), (0, 1), (74, 3), (0, 1)]
LONELY = [(69, 2), (72, 1), (74, 1), (76, 2), (74, 1), (72, 1), (69, 3), (67, 1), (65, 4), (64, 2), (65, 1), (67, 1), (69, 2), (65, 1), (62, 1), (64, 3), (60, 1), (62, 3), (0, 1)]
L_CH = [(38, 50, 57, 65), (45, 57, 60, 64), (41, 53, 57, 60), (46, 53, 58, 62), (48, 55, 60, 64), (38, 50, 57, 65), (45, 57, 61, 64), (38, 50, 57, 65)]
SUN = [(69, 2), (74, 1), (76, 1), (78, 2), (76, 1), (74, 1), (71, 3), (74, 1), (69, 4), (67, 2), (69, 1), (71, 1), (74, 2), (73, 1), (71, 1), (69, 2), (76, 1), (73, 1), (74, 3), (0, 1)]
SUN_CH = [(38, 50, 57, 66), (38, 50, 57, 66), (43, 55, 59, 62), (38, 50, 57, 66), (43, 55, 59, 62), (47, 54, 59, 62), (45, 57, 61, 64), (38, 50, 57, 66)]
WALTZ = [(74, 1), (78, .5), (74, .5), (78, 1), (76, 1), (79, .5), (76, .5), (79, 1), (78, 1), (81, 1), (79, 1), (76, 2), (0, 1), (73, 1), (76, .5), (73, .5), (76, 1), (74, 1), (78, .5), (74, .5), (78, 1), (76, 1), (74, 1), (73, 1), (74, 2), (0, 1)]
W_BASS = [38, 57, 57, 45, 57, 57, 38, 54, 54, 45, 55, 55, 45, 55, 55, 38, 54, 54, 45, 55, 55, 38, 54, 54]
ROYAL = [(62, 1), (62, .5), (62, .5), (66, 1), (62, 1), (69, 1.5), (67, .5), (66, 1), (0, 1), (63, 1), (63, .5), (63, .5), (67, 1), (63, 1), (70, 1.5), (69, .5), (67, 1), (66, 1), (74, 1), (72, .5), (70, .5), (69, 1), (67, 1), (66, 1), (63, 1), (62, 2)]
R_BASS = [38, 45, 38, 45, 38, 45, 38, 45, 39, 46, 39, 46, 39, 46, 45, 45, 38, 45, 43, 45, 38, 39, 38, 38]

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
def grand(m, t0, t1, beat, gain, mel=TALE, ch=T_CH, inst=None, harp=True, lead=True, dr=0, tr=0, trem=0.0, pat='x.o.xxo.'):  # chords, a harp run, the tune on top
    inst = inst or aulos; t, b = t0, 0
    while t < t1 - 0.4:
        e = min(t1, t + 4 * beat); pad(m, t, min(t1, e + 0.6), [k + tr for k in ch[b % 8]], gain * 0.55, 1400, trem, att=0.6)
        if harp:
            for j in range(8):
                tt = t + j * beat / 2; c = ch[b % 8]
                if tt < t1 - 0.2: m.add(chara(hz(c[(0, 1, 2, 3, 2, 1, 2, 1)[j]] + tr + 12), beat), tt, gain * 0.42 * g_at(tt, t0, t1, 1.0))
        t = e; b += 1
    if lead: tune(m, t0, t1, beat, gain, mel, inst=inst, tr=tr, fade=1.0, sus=1.02)
    if dr: drum(m, t0, t1, beat / 2, dr, pat)
def fall(m, t, gain=0.05):
    for i, k in enumerate((82, 79, 78, 75, 74)): m.add(xylo(hz(k), 0.5), t + i * 0.075, gain)
def wah(m, t, gain=0.06): m.add(bone(hz(55), 0.28), t, gain); m.add(bone(hz(52), 0.7), t + 0.3, gain)


def score():
    m = Bus(); m.x = np.zeros((2, N), np.float32); jt = lambda f, d: lay(tuba(f / 2, max(0.18, d * 0.7)) * 0.7, xylo(f, max(d, 0.35)) * 0.5); low = lambda f, d: lay(pizz(f, d), pizz(f * 2, d) * 0.4); br = lambda f, d: bone(f, max(0.14, d), wah=False)
    box = lambda f, d: celesta(f, max(0.7, d * 1.4)) * 0.8; reel = lambda f, d: lay(aulos(f, d) * 0.55, chara(f, d) * 0.75); full = lambda f, d: lay(aulos(f, d) * 0.8, br(f / 2, d) * 0.7); oud = lambda f, d: lay(chara(f, d) * 0.9, chara(f / 2, d) * 0.45)
    pomp = lambda f, d: lay(br(f, d * 0.8) * 0.8, tuba(f / 2, max(0.16, d * 0.6)) * 0.6); heavy = lambda f, d: lay(tuba(f, max(0.2, d * 0.85)) * 0.8, br(f * 2, d * 0.8) * 0.45); sing = lambda f, d: lay(flute(f, d) * 0.9, chara(f, d) * 0.4)
    def tale(t0, t1, u=0.34, g=0.05, tr=0, dr=0.075, inst=None): tune(m, t0, t1, u, g, TALE, T_BASS, inst=inst or oud, tr=tr, fade=0.35, bass_gain=1.2); dr and drum(m, t0, t1, u / 2, dr, 'x.o.xxo.', fade=0.35)
    def chase(t0, t1, tr=0, g=0.05, u=0.125, maj=False): tune(m, t0, t1, u, g, CMAJ if maj else CHASE, C_BASS, inst=reel, tr=tr, fade=0.12, step_=4); drum(m, t0, t1, u, g * 2.0, 'xo.ox.oo', fade=0.12)
    def rise(t0, t1, ch=(50, 57, 63, 66), g=0.045):
        d = t1 - t0
        if d > 0.3: m.add(strings([hz(k) for k in ch], d, att=d * 0.85, rel=0.1, bright=1900, trem=0.7), t0, g)
    def hit(t, g=0.075, ch=(38, 50, 56, 63)): m.add(stab(ch, 0.45), t, g); m.add(boom(2.2, 38), t, g * 1.5)
    def dread(t0, t1, g=0.05): pad(m, t0, t1, (38, 45, 50, 56), g, 800, trem=0.4, att=0.5)
    def sneak(t0, t1, u=0.28, g=0.042, tr=0, bass=True, inst=None): tune(m, t0, t1, u, g, SNEAK, S_BASS if bass else None, inst=inst or low, tr=tr)
    def button(t, g=0.05): m.add(tuba(hz(45), 0.25), t, g); m.add(tuba(hz(38), 0.5), t + 0.27, g * 1.1)
    def joke(i, u=0.2, tr=0, end=True): tune(m, S(i) - 0.1, E(i) - 0.15, u, 0.04, SNEAK, S_BASS, inst=jt, tr=tr, fade=0.2); end and button(E(i) + 0.02, 0.045)
    def genie(t0, t1, u=0.36, g=0.05, dr=0.06): tune(m, t0, t1, u, g, GENIE, G_BASS, inst=heavy, fade=0.25, bass_gain=0.9); dr and drum(m, t0, t1, u / 2, dr, 'x...x.o.', fade=0.25)
    def stars(t0, t1, u=0.42, g=0.034): tune(m, t0, t1, u, g, STARS, inst=box, sus=1.0, fade=0.5); pad(m, t0, t1, (50, 57, 62, 66), g * 0.8, 900)
    def waltz(t0, t1, u=0.23, g=0.045, tr=0, inst=None): tune(m, t0, t1, u, g, WALTZ, W_BASS, inst=inst or jt, tr=tr, fade=0.2, step_=1, bass_gain=0.9)
    def royal(t0, t1, u=0.25, g=0.042, tr=0, end=False): tune(m, t0, t1, u, g, ROYAL, R_BASS, inst=pomp, tr=tr, fade=0.15, step_=1, bass_gain=1.0); end and button(t1 + 0.03, 0.045)
    def lonely(t0, t1, u=0.46, g=0.045, harp=False): grand(m, t0, t1, u, g, LONELY, L_CH, inst=flute, harp=harp)
    def sun(t0, t1, u=0.46, g=0.05, inst=None, harp=True, dr=0): grand(m, t0, t1, u, g, SUN, SUN_CH, inst=inst or sing, harp=harp, dr=dr, pat='x...o...')
    def fly(t0, t1, u=0.36, g=0.06, dr=0.09, inst=None, tr=0): grand(m, t0, t1, u, g, FLY, F_CH, inst=inst or full, dr=dr, tr=tr)
    def one(t, k=81, g=0.045): m.add(celesta(hz(k), 2.4), t, g)
    def gone(t, g=0.05): m.add(strings([hz(k) for k in (62, 63, 68)], 1.3, att=0.02, rel=0.9, bright=1500), t, g); fall(m, t, g * 0.8)  # a thing of the story falls apart
    # --- the hook: the jar, the genie, the deal
    sneak(0.1, w('o1', 'haldor') - 0.1, 0.24, 0.045); rise(w('o1', 'haldor') - 0.1, EV['pop'][0], g=0.045); m.add(stab((50, 57, 61, 66), 0.4), EV['pop'][0], 0.05); joke('o2', 0.2, 0, False); m.add(boom(3.0, 36), EV['burst'][0], 0.24); hit(EV['burst'][0], 0.085); genie(EV['burst'][0] + 0.2, S('o4') - 0.15, 0.34, 0.06, 0.1); button(E('o4') + 0.02)
    genie(S('o5') - 0.1, w('o6', 'but') - 0.1, 0.36, 0.042, 0.05); one(w('o6', 'nobody') + 0.6, 74, 0.05); rise(S('o7') - 0.1, w('o7', 'never') - 0.05, (45, 50, 56, 63), 0.05); hit(w('o7', 'never') - 0.02, 0.07); dread(w('o7', 'never'), S('o8') - 0.1); joke('o8', 0.21); rise(S('o9') - 0.1, E('o9'), (50, 57, 62, 66), 0.045); m.add(glint((74, 78, 81), 0.1), S('o10') - 0.1, 0.045); genie(S('o10') + 0.7, w('o11', 'but') - 0.1, 0.36, 0.036, 0)
    dread(w('o11', 'but') - 0.1, S('o12') - 0.1, 0.06); hit(w('o11', 'end') - 0.02, 0.07); chase(S('o12') - 0.1, S('o13') - 0.1, g=0.05); sneak(S('o13') - 0.05, w('o13', 'worst', 1) - 0.1, 0.24, 0.04); joke_t = w('o13', 'did') - 0.05; m.add(stab((50, 56, 60, 63), 0.5), joke_t, 0.05); wah(m, E('o13') + 0.05, 0.045); dread(S('o14') - 0.1, S('o15') - 0.15, 0.06); rise(w('o14', 'locked') - 0.1, w('o14', 'and') - 0.05, (45, 51, 57, 60), 0.045)
    m.add(boom(2.8, 38), S('o15') - 0.15, 0.2); grand(m, S('o15') - 0.2, S('a1') - 0.15, 0.34, 0.066, inst=full, dr=0.12)
    # --- act 1: the city of words
    tale(S('a1') - 0.05, S('a2') - 0.2, 0.34, 0.045, dr=0); joke('a2', 0.21, 0, False); joke('a3', 0.21); genie(S('a4') - 0.1, S('a5') - 0.1, 0.34, 0.045); rise(S('a5'), EV['clap'][0] + 0.02, (50, 57, 62, 66), 0.05); m.add(boom(2.8, 38), EV['clap'][0], 0.18); m.add(glint((74, 78, 81, 86, 90), 0.09), EV['clap'][0] + 0.05, 0.045); pad(m, EV['clap'][0], S('a6') - 0.1, (50, 57, 62, 69), 0.05, 900)
    fly(S('a6') - 0.05, S('a8') - 0.15, 0.34, 0.055, 0.1); tale(S('a8') - 0.05, S('a9') - 0.1, 0.28, 0.045); sneak(S('a9') - 0.05, EV['gulp'][0] - 0.05, 0.26, 0.036); gone(EV['gulp'][0] + 0.15); chase(S('a10') - 0.15, S('a12') - 0.15, g=0.055); hit(EV['drop'][0], 0.06); tale(S('a12') - 0.05, S('a31') - 0.1, 0.24, 0.045); dread(S('a31') - 0.1, S('a13') - 0.1, 0.045)
    tale(S('a13') - 0.05, w('a13', 'and') - 0.15, 0.32, 0.04); gone(w('a13', 'stopped') - 0.02, 0.045); m.add(glint((69, 74, 78), 0.14), S('a14') - 0.05, 0.045); genie(S('a15') - 0.1, S('a16') - 0.1, 0.38, 0.042, 0); rise(S('a16') - 0.05, E('a16') + 0.1, g=0.04); genie(S('a17') - 0.1, S('a18') - 0.1, 0.32, 0.045); joke('a18', 0.24, 0, False); hit(S('a19') - 0.05, 0.085, (38, 50, 57, 62)); drum(m, S('a19'), S('a20') - 0.1, 0.16, 0.11, 'xo.ox.oo'); chase(w('a19', 'and') - 0.1, S('a20') - 0.15, g=0.04); joke('a20', 0.21)
    chase(S('a21') - 0.15, S('a22') - 0.1, g=0.06); chase(S('a22') - 0.1, S('a23') - 0.2, 2, 0.056); rise(S('a23') - 0.2, E('a23') + 0.2, (47, 53, 59, 62), 0.06); tale(S('a24') - 0.1, S('a25') - 0.1, 0.25, 0.05, 2); joke('a25', 0.21, 2, False); joke('a26', 0.23, 2); rise(E('a26') - 0.2, EV['lift'][0] + 0.4, (50, 57, 61, 64), 0.055)
    fly(EV['lift'][0] + 0.4, S('a30') - 0.1, 0.36, 0.068, 0.12); tune(m, S('a30') - 0.05, w('a30', 'opened') - 0.1, 0.36, 0.05, FLY, inst=box, sus=1.0); sneak(w('a30', 'opened') - 0.1, w('a30', 'and', 0) - 0.05, 0.2, 0.036, 12); hit(EV['choke'][0], 0.06); gone(EV['choke'][0] + 0.3, 0.05); rise(EV['fall'][0] - 0.4, S('b1') + 0.2, (45, 51, 57, 63), 0.05)
    # --- act 2: the camel, the cave
    chase(S('b1') - 0.1, S('b3') - 0.1, 2, 0.055, 0.115); m.add(stab((50, 57, 62, 66), 0.4), S('b3') - 0.05, 0.06); joke('b4', 0.2); fly(S('b5') - 0.05, S('b6') - 0.1, 0.28, 0.055); wah(m, EV['crash'][0] + 0.3, 0.05); tale(S('b6') + 1.6, S('b7') - 0.2, 0.36, 0.036, dr=0); genie(S('b7') - 0.1, S('b8') - 0.1, 0.36, 0.04, 0); joke('b8', 0.22)
    sneak(S('b9') - 0.1, S('b10') - 0.1, 0.26, 0.04); drum(m, S('b10') - 0.1, S('b11') - 0.2, 0.3, 0.09, 'x..ox.o.'); dread(S('b10') - 0.1, S('b11') - 0.1, 0.05); tune(m, S('b10'), S('b11') - 0.1, 0.3, 0.036, ROYAL, inst=heavy, tr=-12); rise(S('b11') - 0.05, EV['door'][0] - 0.05, (45, 51, 57, 60), 0.05); m.add(boom(3.0, 34), EV['door'][0], 0.2); pad(m, EV['door'][0], S('b12') - 0.05, (38, 50, 57, 62), 0.05, 1300); sneak(S('b12') - 0.1, S('b13') - 0.1, 0.25, 0.04, 2); joke('b13', 0.21, 2)
    sneak(S('b14') - 0.1, EV['glint'][0] - 0.3, 0.27, 0.04); fly(EV['glint'][0] - 0.2, w('b15', 'and', 1) - 0.1, 0.32, 0.055, 0); m.add(glint((74, 78, 81, 86, 90, 93), 0.08), EV['glint'][0], 0.045); button(w('b15', 'sandwich') + 0.5); rise(S('b16') - 0.2, EV['boom'][0], (45, 51, 57, 63), 0.055); hit(EV['boom'][0], 0.09); joke('b17', 0.22, 0, False); sneak(S('b18') - 0.1, S('b19') - 0.1, 0.24, 0.036); m.add(stab((50, 57, 62, 66), 0.4), w('b19', 'open') - 0.05, 0.05); wah(m, E('b19') + 0.45, 0.05)
    grand(m, S('b20') - 0.1, w('b20', 'then') - 0.2, 0.4, 0.045, inst=flute); dread(w('b20', 'then') - 0.2, S('b21') - 0.1, 0.055); genie(S('b21') - 0.1, S('b22') - 0.1, 0.32, 0.042); tale(S('b22') - 0.05, S('b23') - 0.2, 0.2, 0.045, 2); hit(S('b23') - 0.1, 0.06); chase(S('b23'), S('b25') - 0.2, g=0.055); sneak(S('b25') - 0.1, S('b26') - 0.1, 0.3, 0.036, bass=False); drum(m, S('b25'), S('b28') - 0.2, 0.52, 0.045, 'x')
    sneak(S('b26') - 0.05, S('b27') - 0.1, 0.28, 0.034); m.add(glint((69, 74, 78, 81), 0.12), S('b27') - 0.1, 0.045); tale(S('b27') + 0.6, S('b28') - 0.2, 0.3, 0.036, dr=0); rise(S('b28') - 0.1, E('b28') + 0.1, (50, 56, 62, 65), 0.045); joke('b29', 0.2, 0, False); rise(EV['inhale'][0] - 0.1, EV['sneeze'][0], (57, 63, 69, 74), 0.05); hit(EV['sneeze'][0], 0.085, (43, 50, 55, 58)); dread(S('b30') - 0.2, S('b32') - 0.1, 0.06)
    tune(m, S('b31') - 0.1, S('b32') - 0.1, 0.4, 0.04, ROYAL, inst=heavy, tr=-12); m.add(stab((50, 56, 59, 65), 0.5), S('b32') - 0.05, 0.04); dread(S('b33') - 0.1, S('b34') - 0.1, 0.055); sneak(S('b33') - 0.05, S('b34') - 0.1, 0.3, 0.036, -2); drum(m, S('b34') - 0.1, S('b36') - 0.2, 0.3, 0.09, 'x..ox.o.'); tune(m, S('b34') - 0.1, S('b36') - 0.2, 0.3, 0.045, ROYAL, R_BASS, inst=heavy, tr=-12, step_=1); chase(S('b36') - 0.15, EV['crumble'][0], 2, 0.055, 0.115); hit(EV['crumble'][0], 0.08, (43, 55, 59, 62)); joke('b37', 0.22)
    sneak(S('b38') - 0.1, S('b39') - 0.05, 0.18, 0.04, 2); joke('b39', 0.24, 0, False); m.add(stab((50, 57, 62, 66), 0.5), EV['plop'][0], 0.07); tale(EV['plop'][0] + 0.4, w('b40', 'but') - 0.1, 0.26, 0.045); dread(w('b40', 'but') - 0.1, S('c1') - 0.3, 0.06); tune(m, w('b40', 'but') - 0.1, S('c1') - 0.3, 0.42, 0.04, ROYAL, inst=heavy, tr=-12); hit(w('b40', 'and', 1) - 0.05, 0.065)
    # --- act 3: the stars, the bird, the valley
    stars(S('c1') - 0.1, S('c11') - 0.2, 0.44, 0.036); tune(m, S('c3') + 0.8, S('c11') - 0.6, 0.88, 0.026, LONELY, inst=flute, sus=1.0, fade=1.5); stars(S('c11') - 0.1, w('c11', 'captain') - 0.1, 0.42, 0.036); button(E('c11') + 0.02); genie(S('c12') - 0.1, S('c13') - 0.1, 0.3, 0.058, 0.1); joke('c13', 0.21); tune(m, S('c14') - 0.1, S('c15') - 0.15, 0.19, 0.036, WALTZ, inst=box); genie(S('c15') - 0.1, S('c16') - 0.1, 0.32, 0.05); joke('c16', 0.24, 0, False)
    m.add(boom(3.0, 34), EV['screech'][0], 0.2); hit(EV['screech'][0], 0.085); drum(m, EV['screech'][0], S('c22') - 0.2, 0.2, 0.09, 'x..x.o'); grand(m, S('c17') - 0.2, S('c18') - 0.1, 0.34, 0.06, inst=full, trem=0.4); chase(S('c18') - 0.1, S('c19') - 0.05, 2, 0.05); tale(S('c19') - 0.05, S('c20') - 0.1, 0.24, 0.045, 5); genie(S('c20') - 0.1, S('c21') - 0.1, 0.32, 0.05); joke('c21', 0.21, 0, False)
    grand(m, S('c22') - 0.2, w('c22', 'and') - 0.1, 0.36, 0.062, inst=full, dr=0.1); fall(m, w('c22', 'dropped') + 0.2, 0.045); sneak(S('c23') - 0.1, S('c26') - 0.1, 0.27, 0.036); rise(S('c25'), EV['crack'][0], (50, 56, 62, 65), 0.045); m.add(stab((62, 66, 69, 74), 0.4), EV['chirp'][2], 0.05); waltz(S('c26') + 1.0, S('c28') - 0.2, 0.23, 0.045); waltz(S('c28') - 0.1, S('c30') - 0.3, 0.21, 0.04, 2); button(E('c47') + 0.02)
    hit(EV['flap'][7], 0.08); dread(S('c30') - 0.2, S('c31'), 0.06); chase(S('c31') - 0.1, S('c36') - 0.6, 2, 0.06, 0.112, True); chase(S('c33') - 0.1, S('c36') - 0.5, 4, 0.045, 0.108); rise(S('c35') - 0.1, EV['fall'][1], (47, 53, 59, 65), 0.05); fall(m, EV['fall'][1] + 0.1, 0.05); hit(EV['splat'][0], 0.07, (43, 50, 55, 62))
    fly(S('c36') + 0.6, w('c36', 'and') - 0.1, 0.4, 0.05, 0, inst=box); m.add(glint((78, 81, 86, 90, 93), 0.1), S('c36') + 1.6, 0.04); tale(S('c37') - 0.1, S('c38') - 0.1, 0.28, 0.045, 5); sneak(S('c38') - 0.1, S('c39') - 0.1, 0.26, 0.04); hit(S('c39') - 0.15, 0.085); dread(S('c39') - 0.1, S('c41') - 0.1, 0.06); sneak(S('c40') - 0.05, S('c41') - 0.2, 0.3, 0.036, -5); tale(S('c41') - 0.05, S('c42') - 0.3, 0.27, 0.046)
    joke('c42', 0.22, 0, False); sneak(E('c42'), S('c43') - 0.05, 0.22, 0.034); joke('c43', 0.24); tale(S('c44') - 0.05, S('c45') - 0.15, 0.25, 0.045, 2); chase(S('c45') - 0.15, S('d1') - 0.5, 2, 0.062, 0.112); hit(EV['snap'][0], 0.08)
    # --- act 4: the thief takes the voice
    pad(m, S('d1') - 0.3, S('d2') - 0.1, (50, 57, 62, 69), 0.05, 1000); stars(S('d1') - 0.2, w('d1', 'and') - 0.1, 0.4, 0.036); dread(w('d1', 'and') - 0.1, S('d5') - 0.1, 0.055); tune(m, S('d2') - 0.1, S('d5') - 0.1, 0.42, 0.04, ROYAL, inst=heavy, tr=-12); [m.add(celesta(hz(k), 1.4), EV['coins'][0] + 0.13 * i, 0.03) for i, k in enumerate((86, 90, 81, 93, 86))]; joke('d5', 0.24, 0, False); hit(EV['cork'][0], 0.08); rise(S('d6') - 0.1, EV['cork'][-1], (50, 56, 62, 65), 0.055)
    lonely(S('d7') - 0.1, w('d7', 'and') - 0.1, 0.42, 0.05); drum(m, w('d7', 'and') - 0.1, S('d10') - 0.3, 0.25, 0.06, 'x'); gone(EV['rumble'][0], 0.05); rise(S('d8') - 0.1, S('d9') - 0.1, (47, 53, 59, 62), 0.045); one(S('d9') - 0.2, 74, 0.05); dread(S('d9'), S('d10') - 0.1, 0.055)
    royal(EV['build'][0] - 0.1, S('d11') - 0.1, 0.27, 0.05); m.add(boom(2.8, 36), EV['build'][0], 0.18); m.add(glint((74, 78, 81, 86), 0.12), S('d11') - 0.1, 0.04); royal(S('d11') + 0.6, S('d12') - 0.1, 0.25, 0.038, 5); rise(S('d12') - 0.1, E('d12') + 0.1, (50, 56, 62, 65), 0.04); royal(S('d13') - 0.1, w('d13', 'and') - 0.1, 0.24, 0.042); hit(EV['poof'][3], 0.06, (43, 50, 55, 61)); waltz(E('d13') + 0.1, S('d14') - 0.1, 0.22, 0.045, inst=lambda f, d: xylo(f, max(d, 0.35)) * 0.7); joke('d14', 0.24)
    sneak(S('d15') - 0.1, S('d16') - 0.3, 0.24, 0.036, 5); rise(S('d16') - 0.2, EV['roar'][0], (45, 51, 57, 60), 0.05); hit(EV['roar'][0], 0.09); joke('d17', 0.17, 0, False); chase(E('d17') - 0.6, S('d20') - 0.2, g=0.062, u=0.112); joke('d20', 0.23, 0, False); rise(S('d33') - 0.1, EV['throw'][0], g=0.04); m.add(stab((55, 59, 62, 67), 0.4), EV['splat'][4], 0.07); fly(EV['splat'][4] + 0.25, S('d21') - 0.6, 0.27, 0.05, 0.08); chase(S('d21') - 0.6, w('d21', 'nothing') - 0.1, 3, 0.055, 0.11); rise(w('d21', 'nothing') - 0.1, EV['fall'][2] + 0.1, (57, 63, 69, 74), 0.05)
    for i, (t, k) in enumerate(((E('d22') - 5.6, 81), (E('d22') - 3.1, 76), (E('d22') - 0.6, 78), (S('d23') + 1.8, 74), (S('d24') + 1.7, 81), (S('d24') + 3.6, 76), (S('d25') + 1.6, 78), (S('d25') + 4.2, 74), (S('d26') - 0.4, 69), (S('d26') + 2.2, 81), (S('d26') + 4.4, 78), (S('d27') + 1.6, 76))): one(t, k, 0.042)
    pad(m, S('d28') - 0.2, S('d29') - 0.2, (50, 57, 62, 66), 0.04, 1000); tune(m, S('d28') + 0.4, S('d29') - 0.2, 0.44, 0.032, TALE, inst=box, sus=1.0); sun(S('d29') - 0.05, S('d32') + 0.4, 0.4, 0.052, inst=lambda f, d: lay(flute(f, d) * 0.8, box(f, d) * 0.6)); button(w('d31', 'chicken') + 0.45, 0.035); tune(m, S('d32') + 0.4, E('d32') + 0.4, 0.4, 0.04, SUN, inst=box, sus=1.0)
    # --- act 5a: inside the jar
    lonely(S('e1') + 0.5, S('e3') - 0.1, 0.5, 0.045); lonely(S('e3') - 0.1, S('e7') - 0.2, 0.52, 0.048, harp=True); tune(m, S('e7') - 0.1, S('e8') - 0.4, 0.44, 0.042, SUN, inst=box, sus=1.0); pad(m, S('e7') - 0.1, S('e8') - 0.3, (43, 55, 59, 62), 0.036, 1000); royal(S('e8') - 0.1, S('e9') - 0.1, 0.3, 0.032, -12); joke('e9', 0.2, 0, False); joke('e10', 0.22); rise(S('e11') - 0.1, w('e11', 'real') + 0.1, (45, 51, 57, 60), 0.055); dread(S('e11'), S('f1') - 0.1, 0.05); hit(w('e11', 'real') + 0.05, 0.085)
    # --- act 5b: the duel
    tune(m, S('f1') - 0.1, S('f2') - 0.2, 0.44, 0.042, GENIE, inst=lambda f, d: box(f * 4, d), sus=1.0); dread(S('f2') - 0.1, S('f3') - 0.1, 0.055); drum(m, S('f2') - 0.1, S('f3') - 0.1, 0.42, 0.07, 'x.xx'); rise(S('f3') - 0.1, E('f3'), (50, 57, 62, 66), 0.05); royal(S('f4') - 0.1, S('f6') - 0.1, 0.24, 0.05, 0); hit(EV['sand'][0], 0.06); chase(S('f6') - 0.1, S('f8') - 0.1, 0, 0.06, 0.115, True); royal(S('f8') - 0.1, EV['stone'][0], 0.2, 0.05, -5); hit(EV['stone'][0], 0.09); m.add(stab((62, 66, 69, 74), 0.4), EV['poof'][5], 0.06); fly(EV['poof'][5] + 0.3, S('f11') - 1.8, 0.28, 0.062, 0.12)
    m.add(stab((55, 59, 62, 67), 0.5), EV['cakehit'][0], 0.08); waltz(EV['cakehit'][0] + 0.3, S('f11') - 0.1, 0.2, 0.04); royal(S('f11') - 0.1, S('f12') - 0.1, 0.21, 0.052, -5); drum(m, S('f11'), S('f12') - 0.1, 0.21, 0.1, 'x.xx'); q = EV['music'][0]; rise(S('f12') - 0.1, q, (50, 57, 61, 64), 0.05); chase(q, S('f29') + 0.4, 0, 0.07, 0.125, True); [m.add(knock(1500), q + 0.25 * i, 0.03) for i in range(int((S('f29') - q) / 0.25))]
    dread(S('f29') + 0.3, S('f30') - 0.1, 0.06); rise(S('f29') + 0.6, S('f30') - 0.05, (47, 53, 59, 62), 0.045); rise(S('f30') - 0.05, EV['whoosh'][1], (50, 57, 61, 64), 0.055); fly(EV['whoosh'][1], S('f13') - 0.4, 0.33, 0.072, 0.13); royal(S('f13') - 0.3, EV['poof'][6], 0.22, 0.05, -2); wah(m, EV['poof'][6] + 0.1, 0.05); joke('f14', 0.19, 0, False); rise(S('f15') - 0.1, EV['grow'][1], (50, 57, 62, 66), 0.05); m.add(boom(3.0, 34), EV['grow'][1] + 0.2, 0.2); fly(EV['grow'][1] + 0.1, S('f17') - 0.7, 0.3, 0.066, 0.13, tr=2); button(E('f16') + 0.02)
    dread(S('f17') - 0.4, S('f18') - 0.1, 0.06); hit(E('f17') - 0.1, 0.07); one(S('f18') + 1.5, 74, 0.05); one(E('f18') + 0.1, 69, 0.05); sneak(S('f19') - 0.1, S('f20') - 0.1, 0.2, 0.036, 2); lonely(S('f20') - 0.05, S('f21') - 0.1, 0.36, 0.045); [one(w('f21', 'something', i) - 0.05, k, 0.05) for i, k in enumerate((74, 78, 81))]; rise(w('f21', 'something', 2), S('f22') + 0.1, (50, 57, 62, 66), 0.055); m.add(glint((74, 78, 81, 86, 90, 93), 0.09), EV['shine'][0], 0.045); fly(EV['shine'][0], S('f23') - 0.1, 0.36, 0.052, 0)
    sneak(S('f23') - 0.1, S('f24') - 0.1, 0.3, 0.036); sun(S('f24') - 0.1, S('f25') - 0.1, 0.38, 0.045, inst=box); royal(S('f25') - 0.1, EV['suck'][0] - 0.05, 0.2, 0.055); rise(EV['suck'][0] - 0.3, EV['lid'][0], (57, 63, 69, 74), 0.06); hit(EV['lid'][0], 0.09, (38, 50, 57, 62)); tale(S('f26') + 0.4, S('f27') - 0.6, 0.32, 0.045); m.add(glint((74, 78, 81, 86, 90), 0.08), EV['voice'][1], 0.045); tale(S('f27') - 0.1, S('f28') - 0.1, 0.24, 0.05, 2); sun(S('f28') - 0.1, S('g1') - 0.8, 0.42, 0.042, inst=box)
    # --- act 6: the last minute, the answer
    tune(m, S('g1') - 0.4, S('g2') - 0.1, 0.4, 0.042, GENIE, inst=lambda f, d: box(f * 4, d), sus=1.0); tale(S('g2') - 0.05, w('g2', 'end') - 0.2, 0.24, 0.045, 2); hit(w('g2', 'end') + 0.32, 0.08); dread(EV['silence'][0] + 0.9, S('g4'), 0.06); drum(m, S('g3') - 0.1, S('g4') - 0.1, 0.5, 0.075, 'x'); rise(w('g3', 'two') - 0.2, S('g4') - 0.05, (45, 51, 57, 60), 0.05); genie(S('g5') - 0.15, S('g6') - 0.1, 0.46, 0.055, 0.08); joke('g6', 0.24, 0, False); rise(S('g7') - 0.1, E('g7') + 0.1, (50, 57, 62, 66), 0.05)
    genie(S('g8') - 0.1, S('g9') - 0.1, 0.4, 0.034, 0); tale(S('g9') - 0.05, S('g10') - 0.1, 0.36, 0.042, dr=0, inst=box); joke('g10', 0.22); lonely(S('g11') - 0.1, S('g13') - 0.1, 0.44, 0.046); one(S('g13') + 0.2, 81, 0.04); tale(S('g14') - 0.05, S('g15') - 0.1, 0.36, 0.042, dr=0, inst=box); grand(m, S('g15') - 0.05, S('g16') - 0.1, 0.36, 0.055, inst=lambda f, d: lay(flute(f, d) * 0.8, box(f, d) * 0.6), dr=0.05); rise(E('g15') - 2.2, S('g16') - 0.05, (50, 57, 62, 66), 0.04)
    lonely(S('g16') - 0.05, S('g17') - 0.1, 0.44, 0.04); rise(S('g17') - 0.1, EV['sunrise'][0], (45, 57, 61, 64), 0.055); m.add(boom(3.2, 36), EV['sunrise'][0], 0.16); sun(EV['sunrise'][0] - 0.05, S('g27') - 0.2, 0.46, 0.07, inst=lambda f, d: lay(flute(f, d) * 0.7, aulos(f, d) * 0.6, chara(f, d) * 0.4), dr=0.05); sun(S('g27') - 0.1, S('g22') - 0.2, 0.48, 0.046, inst=box); genie(S('g22') - 0.1, S('g23') - 0.1, 0.34, 0.036, 0); joke('g23', 0.2, 2, False); sneak(S('g24') - 0.1, S('g25') - 0.1, 0.24, 0.034, 5); sun(S('g25') - 0.1, EV['snap'][1] - 0.05, 0.4, 0.05); m.add(stab((62, 66, 69, 74), 0.4), EV['snap'][1], 0.05)
    [one(EV['mute'][0] + 0.5 + 0.55 * i, k, 0.04) for i, k in enumerate((74, 78, 76))]; rise(EV['flyaway'][0] - 0.2, S('g26') + 0.1, (50, 57, 62, 66), 0.05); lonely(S('g26') + 0.1, w('g26', 'genie') - 0.6, 0.44, 0.045); sun(w('g26', 'genie') - 0.6, S('h1') - 0.7, 0.46, 0.055, inst=lambda f, d: lay(flute(f, d) * 0.8, box(f, d) * 0.7))
    # --- the true story, the house with legs
    tale(S('h1') - 0.1, S('h2') - 0.2, 0.36, 0.042); lonely(S('h2') - 0.1, w('h2', 'because') - 0.1, 0.44, 0.042, harp=True); dread(w('h2', 'because') - 0.1, S('h3') - 0.2, 0.05); hit(w('h2', 'dies') - 0.05, 0.05); fly(S('h3') - 0.1, S('h4') - 0.3, 0.36, 0.042, 0.05, inst=oud); sneak(S('h4') - 0.1, w('h4', 'his') - 0.1, 0.3, 0.03); stars(w('h4', 'most') - 0.3, S('h5') - 0.3, 0.42, 0.034); sun(S('h5') - 0.2, S('h6') - 0.3, 0.4, 0.05, inst=sing, dr=0.05)
    waltz(S('h6') - 0.3, S('h7') - 0.1, 0.22, 0.045); joke('h7', 0.23); rise(S('h8') - 0.3, w('h8', 'and') - 0.1, (50, 56, 62, 65), 0.055); hit(w('h8', 'and') - 0.05, 0.07); dread(w('h8', 'and'), S('h9') - 0.1, 0.06); waltz(S('h9') - 0.1, E('h9') + 0.1, 0.24, 0.05, -5); rise(E('h9') - 0.4, EV['creak'][-1] + 0.05, (45, 51, 57, 60), 0.06); t = max(EV['creak'][-1], E('h9') + 0.5)
    hit(t + 0.05, 0.06); m.add(boom(3.0, 34), t + 0.05, 0.08); m.add(bell(hz(62), 3.0), t + 0.15, 0.045); m.add(bell(hz(63), 3.0), t + 0.8, 0.036)
    return m.x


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

_O, _C2, _H, _CV, _J, _W = (0.3, 0.03, 3200), (0.7, 0.08, 3400), (1.7, 0.26, 2800), (2.0, 0.3, 2400), (0.7, 0.16, 2000), (0.5, 0.06, 3000)  # open sea or sky, a city street, the palace, the cave, inside the clay jar, the desert
ROOMS = {'ship': _O, 'dawn': _O, 'early': _O, 'duel': _O, 'beach': _O, 'high': _O, 'city': _C2, 'desert': _W, 'cave': _CV, 'mount': _C2, 'valley': _C2, 'palace': _H, 'jar': _J}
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
             'town': lambda: lp(brown(M), 260) + bp(pink(M), 300, 900) * 0.10 + norm(tile('crickets', 60, 0.8, 1.0, hi=5000)) * 0.05, 'sands': lambda: norm(tile('gale', 60, 0.7, 1.0, hi=900)) + lp(brown(M), 200) * 0.2, 'hush': lambda: bp(pink(M), 400, 2500),
             'air': lambda: norm(tile('gale', 60, 0.9, 1.0, hi=1500)) + lp(brown(M), 200) * 0.3, 'storm': lambda: norm(tile('rain', 60, 1.0, 1.0, hi=8000)) * 0.55 + norm(tile('gale', 60, 1.0, 1.0)) * 0.7 + lp(brown(M), 160) * 0.8, 'falls': lambda: norm(tile('rain', 60, 0.62, 1.0, hi=3800)) * 0.7 + lp(brown(M), 220) * 0.8, 'under': lambda: lp(brown(M), 170) + bp(pink(M), 200, 500) * 0.1}[kind]()
        BEDS[kind] = x / (np.sqrt((x ** 2).mean()) + 1e-9) * 0.1
    f = min(0.33, (t1 - t0) / 2.2); src = BEDS[kind]; i = int(rng.integers(0, max(1, len(src) - n))); a.add(np.vstack([src[i:i + n]] * 2) * env(min(n, len(src)), [(0, 0), (f, 1), (t1 - t0 - f, 1), (t1 - t0, 0)]), t0, gain)
SETBED = {'ship': ('sea', 0.2), 'early': ('sea', 0.17), 'dawn': ('sea', 0.17), 'beach': ('sea', 0.22), 'duel': ('sea', 0.18), 'city': ('town', 0.17), 'high': ('air', 0.22), 'desert': ('sands', 0.17), 'cave': ('under', 0.26), 'mount': ('air', 0.24), 'valley': ('air', 0.13), 'palace': ('room', 0.13), 'page': ('hush', 0.03), 'jar': ('wood', 0.12), 'book': ('room', 0.1)}

def fx():
    a, bd = Fx(), Bus(); bd.x = np.zeros((2, N), np.float32); runs = []; r = np.random.default_rng(24)
    SPECIAL = {'the ship had wheels': ('sands', 0.2), 'and she rolled down the hill': ('air', 0.28), 'she is fast': ('air', 0.28), 'I have never driven a ship before': ('air', 0.28), 'at the bottom of the hill': ('air', 0.26), 'a wall of stone': ('air', 0.26), 'the sea turned into sand': ('sands', 0.2), 'she could not move': ('sands', 0.2), 'then it started to rain': ('storm', 0.22), 'a ship of paper': ('storm', 0.26), 'a paper ship can fly': ('storm', 0.2), 'she flies': ('air', 0.24), 'so much confidence that it worked': ('air', 0.24), 'the chief is angry': ('air', 0.2)}
    for t0, t1, st, name in SHOTS:  # beds from the shot list; neighbours with the same bed are one bed
        k, g = SPECIAL.get(name) or SETBED.get(st, ('room', 0.1))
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
    def poof(t, g=0.4, rate=0.9): a.add(X('poof', rate), t, g); a.add(X('gale', 1.6, 0, 0.9, 0.5, lo=300, hi=2000), t, g * 0.5)
    def ding(t, n=3, g=0.12): [a.add(X('coin', 0.9 + 0.12 * i), t + 0.09 * i, g) for i in range(n)]
    def cluck(t, g=0.4, rate=1.5): [a.add(X('goat%d' % (1 + i % 4), rate + 0.12 * i, 0.05, 0.13, 0.05, lo=300), t + 0.15 * i, g * (1.3 if i == 2 else 0.8)) for i in range(3)]
    def peep(t, g=0.2, rate=1.0): [a.add(X('gull', 2.4 * rate + 0.2 * i, 0.05, 0.12, 0.05, lo=900), t + 0.14 * i, g) for i in range(2)]
    def screech(t, g=0.6, rate=0.62): a.add(X('gull', rate, 0, 2.0, 0.6), t, g); a.add(X('gull', rate * 0.72, 0, 2.2, 0.8, hi=3000), t + 0.04, g * 0.7); a.add(X('moan', 0.7, 0, 1.6, 0.6), t, g * 0.4)
    def tiger(t, g=0.6, d=1.7): x = lp(X('moan', 0.55, 0, d, 0.5), 1800); x = x * (1 + 0.5 * np.sign(np.sin(2 * np.pi * 27 * np.arange(len(x)) / SR))); a.add(lp(x, 2200), t, g * 0.7); a.add(X('snort1', 0.6), t + 0.1, g); a.add(X('moo', 0.55, 0, d, 0.5, hi=1500), t, g * 0.5)
    def wing(t, g=0.5): a.add(X('flap', 0.55), t, g); a.add(X('whoosh', 0.42, 0, 1.2, 0.5, hi=1800), t - 0.1, g * 0.6)
    def hiss(t, g=0.35, d=1.3): x = X('gale', 2.2, 0, d, 0.5, lo=2600); n = int(0.15 * SR); x[:n] *= np.linspace(0, 1, n); a.add(x, t, g)
    def snow(t0, t1, g=0.3): d = t1 - t0; x = tile('scrape', d, 0.8, 0.2, hi=3200); a.add(x * env(len(x), [(0, 0), (0.3, 1), (d - 0.3, 1), (d, 0)]), t0, g); a.add(tile('gale', d, 1.2, 0.4) * 1.0, t0, g * 0.8)
    def smoke(t, d=2.0, g=0.4): x = X('gale', 0.9, 0, d, d * 0.5, hi=2600); n = int(0.2 * SR); x[:n] *= np.linspace(0, 1, n); a.add(x, t, g)
    def stone_door(t, g=0.7, d=2.6): a.add(X('grind', 0.6, 0, d, 0.6), t, g); rumble(t, d, g * 0.6); a.add(X('bigdoor', 0.55, 0.2, d, 0.7), t, g * 0.5)
    # --- the hook
    for i, t in enumerate(EV['knock'][:3]): a.add(X('doorknock', 0.95 + 0.05 * i, 0, 0.22, 0.06), t, 0.55); a.add(X('clay2', 0.7, 0, 0.3, 0.1), t, 0.3)
    p = EV['pop'][0]; a.add(X('strain', 1.2, 0, 1.0, 0.2), p - 1.1, 0.3); a.add(X('cork', 0.8), p, 0.9); a.add(X('cork2', 0.7), p + 0.02, 0.5); smoke(p + 0.2, 3.2, 0.45); t = EV['burst'][0]; rumble(t - 0.2, 4.0, 0.9, 0.7); a.add(X('thunder2', 0.9, 0, 3.0, 1.2), t, 0.6); smoke(t, 3.0, 0.6); creak(t + 0.5, S('o8'), 2.6, 0.32); creak(S('o8'), S('a1'), 3.2, 0.24)
    a.add(X('lid', 0.9), shot('no olives in it') + 0.5, 0.35); ding(w('o5', 'gold') - 0.2, 5, 0.16); a.add(X('step3', 0.8), S('o8') + 0.4, 0.3); a.add(X('thud', 1.0), S('o9') - 0.15, 0.4); smoke(S('o10') - 0.6, 1.6, 0.25); a.add(X('thunder3', 0.8, 0, 2.6, 1.0), w('o11', 'end') - 0.1, 0.35); a.add(X('gasp', 1.0), S('o12') - 0.35, 0.4); a.add(X('gasp', 0.8), S('o12') - 0.2, 0.25); smoke(shot('inside that jar forever'), 2.6, 0.3); a.add(X('lid', 0.7), w('o14', 'locked') + 0.1, 0.5); a.add(X('jarroll', 0.9, 0, 1.4, 0.5), shot('not the one you think') + 0.2, 0.25); splash(shot('this is Lost Legends') + 0.6, 0.5, 0.6); creak(shot('this is Lost Legends'), S('a1'), 1.6, 0.35)
    # --- act 1
    creak(S('a1') + 1, EV['clap'][0] - 1, 3.4, 0.2); a.add(X('punch', 1.4), EV['clap'][0], 0.9); a.add(X('thunder1', 1.0, 0, 2.0, 0.9), EV['clap'][0], 0.4); poof(EV['clap'][0] + 0.05, 0.6, 0.7); a.add(X('whoosh', 0.5), EV['clap'][0] + 0.2, 0.4)
    for i, t in enumerate(EV['pop'][1:5]): a.add(X('thud2', 0.8 + 0.06 * i), t, 0.55); a.add(X('debris%d' % (1 + i % 2), 1.1, 0, 0.9, 0.4), t + 0.05, 0.3); a.add(X('punch', 1.1), t, 0.3)
    ding(EV['pop'][4] + 0.4, 6, 0.1); t = EV['pop'][5]; a.add(X('thud', 1.0), t, 0.5); a.add(X('clay', 1.1), t + 0.1, 0.35); a.add(X('chew', 0.9, 0, 1.4, 0.3), w('a9', 'mouth') - 0.1, 0.4); a.add(X('chew2', 0.9, 0, 1.4, 0.3), E('a9') - 0.6, 0.45); a.add(X('slurp', 0.8, 0, 0.7, 0.2), EV['gulp'][0], 0.3)
    t = shot('the city is disappearing'); rumble(t, 4.0, 0.45, 0.8); [poof(t + 0.3 + 0.55 * i, 0.3, 0.7 + 0.08 * (i % 3)) for i in range(9)]; stones(t + 0.4, 6, 0.25, 0.6); a.add(X('slurp', 0.7, 0, 0.8, 0.2), EV['swallow'][0], 0.5); body(EV['drop'][0], 0.6); [a.add(X('gasp', 0.8 + 0.15 * i), S('a31') + 0.2 + i * 0.1, 0.0001) for i in range(1)]
    a.add(X('thud2', 0.9), EV['pop'][6], 0.6); [a.add(X('punch', 1.2 + 0.1 * i), t, 0.35) or a.add(X('debris1', 1.2, 0, 0.6, 0.3), t, 0.25) for i, t in enumerate(EV['drop'][1:4])]; t = w('a13', 'stopped'); poof(t + 0.1, 0.45, 0.65); poof(t + 0.5, 0.3, 0.8); smoke(S('a15') - 0.5, 2.0, 0.22)
    for t, d, g in ((EV['horses'][0] - 0.1, S('a20') - EV['horses'][0], 0.28), (EV['horses'][1] - 0.3, S('a23') - EV['horses'][1] - 0.6, 0.42)): [gallop(t + 0.13 * i, t + d, g * (1 - 0.12 * i), 0.44 + 0.03 * i) for i in range(4)]
    a.add(X('goat1', 0.55, 0, 0.9, 0.3), EV['horses'][0] + 0.5, 0.25); a.add(X('goat3', 0.5, 0, 0.9, 0.3), EV['horses'][1] + 0.7, 0.25); [a.add(X(('crash', 'jarbreak', 'plank1', 'jarbreak')[i % 4], 1.0 + 0.1 * (i % 3), 0, 1.0, 0.4), shot('straight through the market') + 0.8 + 0.75 * i, 0.38) for i in range(6)]; feet(shot('run and talk at the same time'), shot('the street stops here'), 0.21, 2, 0.17, 1)
    t = EV['skid'][0]; a.add(X('scrape', 1.0, 0, 0.9, 0.3), t, 0.55); stones(t + 0.5, 3, 0.35, 0.2); t = EV['pop'][7]; a.add(X('thud2', 0.8), t, 0.6); a.add(X('debris2', 1.0, 0, 0.9, 0.4), t, 0.35); a.add(X('mattress', 1.1), S('a26') - 0.2, 0.35); L = EV['lift'][0]; a.add(X('sails', 1.2, 0, 2.0, 0.6), L, 0.5); a.add(X('whoosh', 0.6), L + 0.2, 0.55); [gallop(L - 1.2 + 0.17 * i, L + 1.0, 0.3, 0.45) for i in range(2)]
    a.add(tile('gale', S('a30') + 5.5 - L, 1.1, 0.8, hi=2600) * 1.0, L + 0.6, 0.2); a.add(X('whoosh', 0.7), shot('over all the golden roofs') + 0.3, 0.3); smoke(S('a28') - 0.4, 1.6, 0.2); t = EV['fly'][0]; x = np.sin(2 * np.pi * np.cumsum(210 + 18 * np.sin(2 * np.pi * 7 * np.arange(int(1.1 * SR)) / SR)) / SR); a.add(lp(np.sign(x) * 0.4, 1800) * env(len(x), [(0, 0), (0.3, 1), (0.95, 1), (1.1, 0)]), t - 0.1, 0.09)
    a.add(X('gasp', 0.8), EV['gulp'][1] + 0.05, 0.5); [a.add(X('grunt', 1.1 + 0.1 * i), EV['choke'][0] + 0.32 * i, 0.4) for i in range(3)]; f0 = EV['fall'][0]; poof(f0 - 0.05, 0.6, 0.7); a.add(X('whoosh2', 0.6), f0, 0.55); a.add(tile('gale', shot('and then there was a camel') - f0 - 0.2, 1.35, 0.4) * 1.0, f0 + 0.2, 0.4)
    # --- act 2
    t = EV['pop'][8]; poof(t, 0.45, 1.1); body(t + 0.1, 0.5); a.add(X('moan', 1.15, 0, 1.3, 0.4), t + 0.4, 0.5); a.add(X('moan', 1.3, 0, 0.9, 0.3), S('b4') + 0.9, 0.35); poof(EV['pop'][9], 0.35, 1.3); [wing(t, 0.4) for t in EV['flap'][:4]]; c = EV['crash'][0]; a.add(X('crash', 0.8, 0, 1.4, 0.6), c, 0.7); body(c, 0.9); a.add(X('scrape', 0.7, 0, 1.6, 0.8), c + 0.1, 0.5); a.add(X('moan', 1.0, 0, 1.4, 0.4), c + 0.8, 0.45); a.add(X('moan', 1.2, 0, 0.8, 0.3), E('b6') - 0.3, 0.3); smoke(S('b7') - 0.5, 1.6, 0.22)
    t = shot('forty thieves and forty torches'); [gallop(t - 0.6 + 0.15 * i, t + 2.4, 0.26, 0.46 + 0.03 * i) for i in range(3)]; a.add(tile('fire', S('b14') - t, 1.0, 0.8, hi=4000) * 1.0, t, 0.16); a.add(X('snort2', 1.0), t + 2.6, 0.3); stone_door(EV['door'][0], 0.9, 3.0); stones(EV['door'][0] + 0.4, 4, 0.3, 0.4); [gallop(EV['horses'][3] + 0.16 * i, EV['horses'][3] + 2.6, 0.28 - 0.05 * i, 0.44) for i in range(3)]
    feet(EV['steps'][0] - 0.1, S('b15') - 0.4, 0.42, 3, 0.13, 1); [ding(t, 6, 0.16) for t in EV['glint']]; a.add(X('chain', 1.2, 0, 1.0, 0.4), S('b15') + 0.3, 0.2); a.add(X('clay2', 1.3), EV['pop'][10], 0.3); poof(EV['pop'][10], 0.2, 1.5); stone_door(EV['door'][1] - 0.3, 0.9, 2.7); a.add(X('slam', 0.55), EV['boom'][0], 1.0); a.add(X('boomroll', 0.8), EV['boom'][0], 0.6); [a.add(X('drip%d' % (1 + i % 3), 0.8), S('b17') + 0.6 + 1.9 * i, 0.18) for i in range(12)]
    a.add(X('clay', 1.2), EV['pop'][11], 0.25); a.add(X('mattress', 1.6), EV['pop'][11] + 0.35, 0.3); a.add(X('grind', 0.9, 0, 0.5, 0.2), E('b19') + 0.4, 0.3); a.add(X('drip2', 0.6), shot('he forgets the word') + 1.5, 0.3); smoke(S('b21') - 0.4, 1.5, 0.22); [a.add(X(('clay2', 'mattress', 'thud', 'splat')[i % 4], 1.2 + 0.1 * i, 0, 0.6, 0.2), t, 0.35) for i, t in enumerate(EV['pop'][12:16])]
    stone_door(EV['door'][2] - 0.2, 0.7, 2.4); [gallop(EV['horses'][4] - 0.8 + 0.2 * i, EV['horses'][4] + 0.8, 0.2, 0.45) for i in range(2)]; feet(S('b24') - 0.1, S('b25') - 0.4, 0.22, 3, 0.2, 1); [a.add(X('clay', 0.8 + 0.1 * i), S('b25') - 1.5 + 0.35 * i, 0.4) for i in range(4)]; feet(S('b25') + 0.4, S('b26') - 0.2, 0.5, 5, 0.11, 2); [a.add(X('clash%d' % (1 + i % 5), 0.8, 0, 0.5, 0.2), S('b25') + 1.4 + 2.3 * i, 0.12) for i in range(3)]; feet(S('b27') + 0.3, S('b28') - 0.3, 0.62, 3, 0.08, 1)
    a.add(X('gasp', 0.75), EV['inhale'][0], 0.6); q = EV['sneeze'][0]; a.add(X('gale', 2.2, 0, 0.5, 0.25, lo=700), q, 1.0); a.add(X('punch', 0.9), q, 0.7); a.add(X('snort1', 1.0), q, 0.7); a.add(X('jarroll', 0.9, 0, 1.4, 0.5), q + 0.2, 0.4); [a.add(X('lid', 0.9 + 0.1 * i), EV['lids'][0] + 0.13 * i, 0.4) for i in range(5)]; [a.add(X('clash%d' % (1 + i), 0.9, 0, 0.7, 0.3), S('b30') + 0.25 + 0.11 * i, 0.3) for i in range(5)]
    feet(S('b31') - 1.4, S('b31') - 0.1, 0.55, 1, 0.24); feet(shot('you are the one') + 0.2, shot('you are the one') + 2.0, 0.6, 1, 0.24); hiss(EV['magic'][0], 0.2, 1.6); a.add(X('bell', 1.6, 0, 1.6, 0.8), EV['magic'][0], 0.1); k = EV['crumble'][0]; a.add(X('crack2', 0.7), k - 0.1, 0.7); rumble(k, 2.6, 0.7, 0.9); stones(k, 7, 0.55, 0.16)
    [a.add(X('strain', 1.3, 0.4 * i, 0.5, 0.2), t, 0.45) or a.add(X('squelch', 1.4), t, 0.2) for i, t in enumerate(EV['squeak'])]; feet(S('b38') - 0.2, S('b39'), 0.24, 4, 0.12, 1); t = EV['plop'][0]; a.add(X('cork', 0.5), t, 0.9); body(t + 0.35, 0.6); feet(S('b40') + 0.1, w('b40', 'but') - 0.4, 0.23, 3, 0.16, 1); a.add(tile('fire', S('c1') - 1.0 - w('b40', 'but'), 0.9, 0.8, hi=3500) * 1.0, w('b40', 'but'), 0.2)
    # --- act 3
    a.add(tile('crickets', S('c12') - S('c1') + 1.5, 1.0, 1.0, hi=6000) * 1.0, S('c1') - 1.0, 0.09); a.add(tile('fire', S('c12') - S('c1'), 1.0, 1.0, hi=4000) * 1.0, S('c1') - 0.8, 0.12); [a.add(X('bell', 2.4 + 0.2 * i, 0, 1.4, 0.8), t, 0.07) for i, t in enumerate(EV['star'])]; poof(EV['poof'][0], 0.25, 1.4); a.add(X('mattress', 1.4), EV['poof'][0] + 0.5, 0.25); a.add(X('thud', 1.4), w('c6', 'wall') - 0.1, 0.15)
    g = EV['grow'][0]; smoke(g - 0.1, 2.6, 0.5); rumble(g, 2.6, 0.5, 0.8); poof(EV['pop'][17], 0.25, 1.6); peep(EV['chirp'][0], 0.2); peep(EV['chirp'][1], 0.2); wing(EV['screech'][0] - 0.2, 0.7); screech(EV['screech'][0], 0.8); [wing(t, 0.65) for t in EV['flap'][4:7]]; a.add(tile('gale', S('c22') - S('c17'), 1.15, 0.8) * 1.0, S('c17'), 0.3); [wing(S('c17') + 2.4 + 1.25 * i, 0.4) for i in range(14)]; screech(EV['screech'][1], 0.6, 0.7)
    c = EV['crash'][1]; a.add(X('whoosh2', 0.7), EV['drop'][4], 0.4); a.add(X('crash', 0.9, 0, 1.2, 0.5), c, 0.55); [a.add(X('plank%d' % (1 + i % 2), 1.3), c + 0.12 * i, 0.35) for i in range(4)]; [a.add(X('doorknock', 1.25, 0, 0.18, 0.05), t, 0.5) for t in EV['knock'][3:6]]; [a.add(X('crack%d' % (1 + i % 2), 1.3), t, 0.65) for i, t in enumerate(EV['crack'])]; a.add(X('cracks', 1.2, 0, 1.2, 0.4), EV['crash'][2] - 0.2, 0.5); a.add(X('jarbreak', 1.0), EV['crash'][2], 0.5); [peep(t, 0.3, 0.8) for t in EV['chirp'][2:]]; peep(E('c29') - 0.1, 0.25, 0.8); a.add(X('mattress', 1.1), EV['chirp'][3] + 0.3, 0.3)
    [wing(t, 0.75) for t in EV['flap'][7:10]]; screech(EV['screech'][2], 0.9, 0.55); [a.add(X('jarbreak', 0.8), S('c31') + 1.8 + 0.2 * i, 0.25) for i in range(2)]; s0 = EV['slide'][0]; snow(s0, EV['fall'][1], 0.42); [a.add(X('whoosh', 1.3 + 0.1 * (i % 3), 0, 0.5, 0.2), S('c33') + 0.2 + 0.36 * i, 0.3) for i in range(8)]; [a.add(X('crack1', 1.1), S('c33') + 0.6 + 0.9 * i, 0.4) for i in range(3)]; [poof(EV['pop'][18] + 0.1 * i, 0.3, 1.2 + 0.1 * i) for i in range(4)]; [body(s0 + 1.2 + 1.7 * i, 0.3) for i in range(5)]
    f1 = EV['fall'][1]; a.add(X('whoosh2', 0.55), f1, 0.6); [a.add(X('gasp', q), f1 + 0.3 + d, 0.35) for q, d in ((0.9, 0), (1.1, 0.2))]; t = EV['splat'][0]; body(t, 0.8); a.add(X('jarbreak', 0.7), t, 0.6); ding(t + 0.2, 9, 0.16); [ding(shot(n) + 0.5, 5, 0.1) for n in ('covered with diamonds', 'nobody had ever picked them up', 'I take back everything')]; hill = shot('that hill just opened its eyes'); rumble(hill - 0.2, 3.5, 0.6, 0.7); stones(hill, 5, 0.35, 0.3); [hiss(t, 0.45, 1.6) for t in EV['hiss']]; [a.add(X('scrape2', 0.6, 0, 1.6, 0.6, hi=2600), t + 0.4, 0.3) for t in EV['hiss']]
    [a.add(X('splat', 0.7 + 0.08 * i), t, 0.7) or a.add(X('squelch', 0.8), t + 0.1, 0.35) for i, t in enumerate(EV['splat'][1:4])]; [wing(t, 0.6) for t in EV['flap'][10:12]]; screech(EV['flap'][10] - 0.3, 0.45, 0.7); poof(EV['pop'][19], 0.3, 1.3); a.add(X('snort2', 0.9), EV['pop'][19] + 0.6, 0.25); feet(EV['steps'][4] - 0.1, S('c46') + 1.6, 0.18, 3, 0.18, 1); hiss(S('c46') + 0.2, 0.5, 1.4); [wing(t, 0.8) for t in EV['flap'][12:]]; screech(EV['screech'][3], 0.9, 0.58); a.add(X('punch', 0.7), EV['snap'][0], 0.8); a.add(X('crack2', 0.9), EV['snap'][0], 0.5)
    # --- act 4
    body(S('d1') + 1.5, 0.5); [a.add(X('step1', 0.8, hi=2000), S('d2') - 1.2 + 0.55 * i, 0.2) for i in range(3)]; ding(EV['coins'][0], 8, 0.2); a.add(X('coinspin', 1.0, 0, 1.6, 0.6), EV['coins'][0] + 0.7, 0.3); a.add(X('cork2', 0.9), EV['cork'][0], 0.6); hiss(EV['cork'][0] + 0.3, 0.35, 3.0); smoke(EV['voice'][0] - 0.6, 1.8, 0.4); a.add(X('cork', 0.9), EV['cork'][-1], 0.9); rumble(EV['rumble'][0], 7.0, 0.6, 0.75); stones(EV['rumble'][0] + 0.3, 6, 0.3, 0.7); poof(EV['poof'][1], 0.3, 0.9); a.add(X('gasp', 0.9), S('d9') - 0.3, 0.3)
    b = EV['build'][0]; rumble(b - 0.2, 4.5, 0.7, 0.8); [a.add(X('thud2', 0.7), b + 0.35 * i, 0.6) or a.add(X('grind', 0.7, 0, 0.7, 0.3), b + 0.35 * i, 0.3) for i in range(6)]; poof(EV['poof'][2], 0.4, 0.8); a.add(X('whoosh', 0.7), EV['whoosh'][0], 0.35); poof(EV['pop'][20], 0.4, 1.2); poof(EV['pop'][21], 0.4, 1.3); poof(EV['poof'][3], 0.7, 0.9); cluck(EV['cluck'][0], 0.6); cluck(EV['cluck'][1], 0.55); cluck(E('d14') + 0.1, 0.4); [a.add(X('flap', 1.5), S('d14') + 0.4 + 0.5 * i, 0.2) for i in range(4)]
    a.add(X('strain', 1.5, 0, 0.8, 0.3), S('d15') + 1.0, 0.25); a.add(X('bigdoor', 0.8, 0.2, 1.8, 0.5), EV['door'][3] - 0.5, 0.5); a.add(X('slam', 0.8), EV['door'][3] + 0.2, 0.6); [tiger(t, 0.85 if i == 0 else 0.6) for i, t in enumerate(EV['roar'])]; cluck(EV['roar'][0] + 1.3, 0.5, 1.7); feet(EV['steps'][5] - 0.1, S('d20') - 0.2, 0.18, 2, 0.24, 1); [a.add(X(('doorshut', 'slam', 'doorclose')[i % 3], 1.0 + 0.06 * i), t, 0.6) for i, t in enumerate(EV['door'][4:9])]; [cluck(t, 0.35, 1.6) for t in (S('d18') + 1.9, S('d18') + 3.6)]
    a.add(X('cork2', 0.8), EV['pop'][22], 0.5); cluck(EV['pop'][22] + 0.15, 0.55); a.add(X('whoosh2', 1.1), EV['throw'][0], 0.6); a.add(X('splat', 1.1), EV['splat'][4], 1.0); a.add(X('squelch', 1.1), EV['splat'][4] + 0.2, 0.45); tiger(EV['splat'][4] + 0.4, 0.35, 1.0); cluck(EV['proud'][0], 0.6, 1.35); feet(EV['steps'][8] - 0.1, w('d21', 'nothing') - 0.1, 0.18, 2, 0.24, 1); a.add(X('bigdoor', 0.8, 0.2, 1.6, 0.5), EV['door'][9] - 0.4, 0.6); f2 = EV['fall'][2]; a.add(X('whoosh2', 0.5), f2 - 0.1, 0.6)
    [a.add(X('scrape2', 1.5 + 0.1 * (i % 3), 0, 0.4, 0.12), S('d29') + 0.2 + 0.36 * i, 0.22) for i in range(5)]; a.add(X('thud', 1.3), EV['pop'][23], 0.45); a.add(X('drawer', 1.0, 0, 0.4, 0.1), EV['pop'][23] + 0.4, 0.25); a.add(X('olddoor', 0.9, 0, 2.2, 0.6), EV['creak'][0], 0.6); poof(EV['poof'][4], 0.5, 1.1); cluck(EV['poof'][4] - 0.5, 0.3)
    # --- inside the jar
    a.add(X('doorclose', 0.8), EV['door'][10], 0.6); feet(S('e1') + 0.4, S('e1') + 1.8, 0.45, 3, 0.1, 1); [a.add(X('clay2', 0.6 + 0.1 * (i % 2), 0, 0.6, 0.3), S('e2') + 0.8 + 6.1 * i, 0.12) for i in range(6)]; [a.add(X('scrape2', 1.5 + 0.12 * i, 0, 0.55, 0.15), t, 0.4) for i, t in enumerate(EV['chalk'])]; [a.add(X('thud', 0.9), EV['muffled'][0] + 0.2 + 1.1 * i, 0.25) for i in range(3)]; creak(EV['muffled'][0], S('e9'), 1.6, 0.25, 0.55)
    # --- the duel
    creak(S('e11') + 1, S('f5'), 2.8, 0.28); a.add(X('snort2', 0.6), S('f1') + 2.2, 0.35); a.add(X('snort2', 0.55), S('f2') + 2.0, 0.3); [a.add(X('doorknock', 0.8, 0, 0.25, 0.08), t, 0.55) or a.add(X('clay2', 0.7, 0, 0.3, 0.1), t, 0.35) for t in EV['knock'][6:]]; [a.add(X('cork2', 0.8 + 0.06 * i), t, 0.6) for i, t in enumerate(EV['pop'][25:28])]; [a.add(X('thud', 1.1), t + 0.25, 0.35) for t in EV['pop'][25:28]]
    t = EV['sand'][0]; x = tile('scrape', 2.6, 0.5, 0.3, hi=2200); a.add(x * env(len(x), [(0, 0), (0.4, 1), (1.6, 1), (2.6, 0)]), t - 0.2, 0.55); body(t + 1.0, 0.6); a.add(X('bigdoor', 0.5, 0.2, 2.2, 0.7), t + 0.5, 0.5); [a.add(X('plank%d' % (1 + i % 2), 0.8), EV['pop'][24] + 0.12 * i, 0.55) for i in range(4)]; r0, r1 = EV['rolling'][0], EV['cakehit'][0]; x = tile('rolling', r1 - r0, 0.7, 0.4); a.add(x * env(len(x), [(0, 0.1), (2.0, 1), (r1 - r0, 1)]), r0, 0.7); x = tile('rumble', r1 - r0, 1.0, 0.5); a.add(x * env(len(x), [(0, 0.1), (2.0, 1), (r1 - r0, 1)]), r0, 0.4)
    creak(r0 + 0.5, r1, 0.8, 0.5, 0.7); [body(r0 + 1.3 + 1.6 * i, 0.4) for i in range(10)]; t = EV['stone'][0]; a.add(X('slam', 0.45), t, 0.9); a.add(X('grind', 0.6, 0, 1.4, 0.4), t - 0.2, 0.5); rumble(t, 2.0, 0.6); poof(EV['poof'][5], 0.7, 0.8); feet(S('f10') + 0.8, r1, 0.2, 1, 0.001, 1); a.add(X('splat', 0.55), r1, 1.1); a.add(X('splat2', 0.6), r1 + 0.1, 0.9); a.add(X('squelch', 0.6), r1 + 0.25, 0.8); body(r1, 1.0); [a.add(X('splat2', 0.9 + 0.1 * (i % 4)), r1 + 0.4 + 0.24 * i, 0.4) for i in range(7)]; a.add(X('chew', 0.8, 0, 1.4, 0.4), r1 + 1.4, 0.5)
    t = EV['boots'][0]; feet(t - 0.2, S('f12') + 0.3, 0.26, 6, 0.16, 3); [a.add(X('clash%d' % (1 + i % 5), 1.1, 0, 0.5, 0.2), t + 0.3 + 0.22 * i, 0.22) for i in range(7)]; q = EV['music'][0]; [a.add(X('step%d' % (1 + i % 4), 0.7), q + 0.5 * i, 0.5) or a.add(X('punch', 2.2, 0, 0.12, 0.05, lo=500), q + 0.25 + 0.5 * i, 0.22) for i in range(int((EV['rain'][0] - q) / 0.5))]; clap(q, EV['rain'][0], 0.12, 8)
    R = EV['rain'][0]; a.add(X('thunder1', 1.0, 0, 3.0, 1.2), R - 0.1, 0.6); pour(R, EV['whoosh'][1] + 0.6, 0.5, 1.1, 0.5); P = EV['paper'][0]; [paper(P + 0.32 * i, 0.5, 0.7 + 0.1 * (i % 3), 0.9) for i in range(6)]; W = EV['whoosh'][1]; a.add(X('whoosh', 0.45), W - 0.2, 0.8); paper(W, 0.6, 0.55, 1.6); a.add(tile('gale', S('f17') - W, 1.1, 0.8, hi=3000) * 1.0, W + 0.3, 0.26); [a.add(X('sails', 1.3, 0.3 * (i % 3), 1.0, 0.4), W + 1 + 2.3 * i, 0.22) for i in range(6)]
    poof(EV['poof'][6], 0.7, 0.9); cluck(EV['cluck'][2], 0.6); G = EV['grow'][1]; rumble(G, 2.4, 0.8, 0.7); smoke(G, 1.4, 0.4); [a.add(X('plank%d' % (1 + i % 2), 0.6), G + 0.3 + 0.2 * i, 0.5) for i in range(4)]; c = EV['cluckbig'][0]; cluck(c, 0.9, 0.7); a.add(X('gull', 0.45, 0, 1.6, 0.5), c + 0.4, 0.45); a.add(X('thud2', 0.5), c + 1.2, 0.7); screech(EV['screech'][4], 0.7, 0.6); body(EV['screech'][4] + 0.3, 0.5); smoke(EV['screech'][4] + 0.6, 1.4, 0.3)
    [a.add(X('swish', 1.0 + 0.1 * i), S('f20') + 1.8 + 0.8 * i, 0.3) for i in range(7)]; a.add(X('bell', 1.8, 0, 2.2, 1.2), EV['shine'][0], 0.16); ding(EV['shine'][0] + 0.2, 6, 0.1); B0 = EV['bottle'][0]; a.add(X('clay', 1.6), B0, 0.35); a.add(X('jarroll', 1.8, 0, 1.0, 0.3), B0 + 0.1, 0.3); K0 = EV['suck'][0]; a.add(X('whoosh', 0.8), K0 - 0.7, 0.8); a.add(X('gale', 1.8, 0, 1.6, 0.4), K0 - 0.7, 0.7); a.add(X('cork', 0.6), K0 + 0.25, 0.6); l = EV['lid'][0]; a.add(X('lid', 0.8), l, 0.9); a.add(X('clay', 0.7), l, 0.7); a.add(X('thud2', 0.9), l, 0.5)
    [paper(t, 0.4, 1.0, 0.8) for t in EV['page'][:2]]; a.add(X('gale', 1.5, 0, 1.6, 0.6, hi=2500), EV['suck'][1] - 0.4, 0.5); a.add(X('lid', 0.9), EV['suck'][1] + 1.0, 0.6); a.add(X('cork', 1.0), EV['voice'][1] - 0.35, 0.7); hiss(EV['voice'][1] - 0.2, 0.25, 1.0); poof(EV['poof'][7], 0.45, 1.1); a.add(X('mattress', 1.0), S('f28') + 0.6, 0.3)
    # --- the last minute
    creak(S('f28'), EV['silence'][0], 3.4, 0.24); y0 = EV['yawn'][0]; x = lp(X('moan', 0.7, 0, 1.6, 0.6), 1300); a.add(x, y0, 0.4); a.add(X('gasp', 0.6), y0 - 0.3, 0.35); a.add(X('gasp', 0.95), w('g2', 'end') + 0.75, 0.45); a.add(X('gasp', 1.15), w('g2', 'end') + 0.85, 0.3); a.add(X('thud', 1.0), S('g4') - 0.1, 0.25); smoke(S('g5') - 0.4, 2.0, 0.5); rumble(EV['grow'][2], 4.0, 0.55, 0.65); feet(EV['steps'][9] - 0.05, EV['steps'][9] + 0.7, 0.22, 1, 0.26); smoke(S('g8') - 0.2, 1.4, 0.25)
    creak(S('g8'), S('g18') - 0.5, 4.2, 0.18); [a.add(X('clay2', 0.6, 0, 0.6, 0.3), S('g12') + 1.0 + 2.4 * i, 0.12) for i in range(2)]; paper(EV['page'][2], 0.35); [paper(EV['page'][2] + 1.1 + 0.9 * i, 0.22, 1.1 + 0.1 * i, 0.6) for i in range(5)]; t = EV['sunrise'][0]; splash(t + 0.6, 0.35, 0.6); a.add(X('gull', 0.95), t + 2.2, 0.16); a.add(X('gull', 1.05), S('g20') - 0.6, 0.14); [a.add(X('drip%d' % (1 + i % 3), 0.5), S('g27') + 0.5 + 0.9 * i, 0.25) for i in range(3)]; creak(S('g19'), S('g26'), 4.0, 0.18, 0.9)
    a.add(X('punch', 1.9), EV['snap'][1], 0.5); a.add(X('bell', 2.0, 0, 1.4, 0.8), EV['snap'][1] + 0.05, 0.08); a.add(X('cork2', 1.2), EV['mute'][0], 0.4); a.add(X('gull', 1.0), EV['mute'][0] + 0.7, 0.15); t = EV['flyaway'][0]; a.add(X('whoosh', 0.5), t, 0.6); smoke(t, 2.2, 0.45); a.add(X('clay2', 0.7), S('g26') + 2.6, 0.2); a.add(X('mattress', 1.2), S('g26') + 3.4, 0.2)
    # --- the true story, the beach
    paper(EV['page'][3], 0.45, 0.9, 1.0); a.add(X('thud', 1.2), EV['page'][3] + 0.3, 0.35); [paper(t - 0.1, 0.32, 1.1, 0.6) or a.add(X('thud', 1.8, dur=0.15), t + 0.1, 0.25) for t in EV['pop'][28:32]]; [a.add(X('scrape2', 1.4 + 0.1 * i, 0, 0.5, 0.15), shot('a French writer added him') + 0.3 + 0.42 * i, 0.2) for i in range(5)]; paper(EV['page'][4], 0.4); [paper(EV['page'][4] + 0.5 + 0.35 * i, 0.25, 1.2, 0.4) for i in range(5)]; creak(S('h5'), S('h8'), 3.4, 0.2, 0.9); a.add(X('gull'), S('h5') + 1.4, 0.13)
    [peep(t, 0.4, 0.5) for t in EV['peep']]; [splash(EV['peep'][0] + 0.5 + 1.4 * i, 0.3, 0.75) for i in range(3)]; a.add(X('gasp', 1.0), w('h8', 'and') - 0.4, 0.3); [a.add(X('bigdoor', 0.55 + 0.05 * i, 0.2, 1.4, 0.5), t, 0.7) or a.add(X('strain', 0.6, 0.5 * i, 1.2, 0.4), t, 0.4) for i, t in enumerate(EV['creak'][1:])]; [a.add(X('thud2', 0.5), t, 0.85) or a.add(X('boomfar', 0.9, 0, 1.2, 0.6), t, 0.35) or a.add(X('plank1', 0.6), t + 0.1, 0.3) for t in EV['bigsteps']]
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
    if CFG.get('estimate') and not os.environ.get('PREVIEW'): sys.exit(f"build/ep24/timeline.json has estimated lines ({CFG['estimate']}): run ep24_timing.py on the takes first (PREVIEW=1 to go on)")
    from concurrent.futures import ProcessPoolExecutor
    with ProcessPoolExecutor(int(os.environ.get('MIXW', 3)), max_tasks_per_child=1, mp_context=__import__('multiprocessing').get_context('spawn')) as ex: a, b, c = ex.submit(voices), ex.submit(score), ex.submit(fx); (vo, act), mus, (ev, beds) = a.result(), b.result(), c.result()  # side by side
    G_FX, G_MUS = float(os.environ.get('G_FX', 0.8)), float(os.environ.get('G_MUS', 1.15))
    te = np.arange(mus.shape[1]) / SR; mus = mus * np.interp(te, [CFG['lines'][-1]['at'] + CFG['lines'][-1]['dur'], DUR - 3.4], [1.0, 1.35])  # nobody talks any more: the last picture belongs to the music
    low = B.sidechain(mus * G_MUS * (1 - 0.25 * act) + beds * 0.9, vo, act, margin_db=12)  # music and air stay well below the voice
    hits = B.sidechain(np.tanh(ev * G_FX * 1.05) / 1.05, vo, act, margin_db=7)                 # the real sounds sit closer, and are free between the lines
    e = np.sqrt(np.clip(signal.sosfiltfilt(signal.butter(2, 2.2, 'lowpass', fs=SR, output='sos'), ((low + hits) ** 2).mean(0)), 1e-10, None)); cap = np.clip(10 ** (-15.2 / 20) / e, 0.4, 1.0); hits *= cap; low *= cap; print('hits held back: %.1f s, at most %.1f dB' % ((cap < 0.98).sum() / SR, 20 * np.log10(cap.min())))  # no crash is much louder than the people
    rng = np.random.default_rng(24); air = B.sos('lowpass', 700); air = signal.sosfilt(air, rng.standard_normal((2, N)) * 0.5 + rng.standard_normal(N) * 0.7); low += air * (10 ** (-57 / 20) / air.std())  # a breath of air under everything: a pause is quiet, never dead
    mix = np.tanh((vo + low + hits) * 1.05) / 1.05; f = int(1.0 * SR); mix[:, -f:] *= np.linspace(1, 0, f)
    raw, final = os.path.join(BUILD, 'soundtrack_raw.wav'), os.path.join(BUILD, 'soundtrack.wav'); write(raw, mix)
    lufs = float(re.findall(r'I:\s+(-?[\d.]+) LUFS', subprocess.run(['ffmpeg', '-nostats', '-i', raw, '-af', 'ebur128', '-f', 'null', '-'], capture_output=True, text=True).stderr)[-1])
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', raw, '-af', f'volume={-14.0 - lufs:.2f}dB,alimiter=limit=0.82:attack=3:release=90:level=false', '-ar', str(SR), final], check=True)  # one gain and a limiter: loud and quiet stay as mixed
    db = lambda s: 20 * np.log10(np.sqrt((s ** 2).mean()) + 1e-9) if s.size else -99; worst = (99, ''); bedx = low + hits
    for Ln in CFG['lines']:
        i = int(Ln['at'] * SR); j = i + int(min(1.5, Ln['dur']) * SR); worst = min(worst, (db(vo[:, i:j]) - db(bedx[:, i:j]), Ln['id'])) if vo[:, i:j].any() else worst
    gap = act < 0.05; print('music alone %.1f dB | effects alone %.1f dB | effects in the gaps %.1f dB | voice %.1f dB | loudness before gain %.1f LUFS' % (db(mus * G_MUS), db(ev * G_FX), db(hits[:, gap]), db(vo[:, act > 0.9]) if vo.any() else -99, lufs))
    print('wrote', final, f"{mix.shape[1] / SR:.2f}s | worst voice-over-everything margin {worst[0]:.1f} dB ({worst[1]})\nMIX_DONE")
