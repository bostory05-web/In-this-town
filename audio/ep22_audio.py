#!/usr/bin/env python3
"""Ep22 "We Boarded the Flying Dutchman": soundtrack. Every cue sits on the voice timeline (build/ep22/timeline.json, film/js/ep22/timing.js)
or on an exact event of the picture (build/ep22/events.json, written by EP=22 node render/render.mjs shots).

Effects are REAL recordings (audio/sfx, all CC0, made by audio/sfx_make.py; new for this episode: swords, thunder, rain, a gale, a chain,
planks, a rolling cannon). Voices stay dry. Nothing pans or swells. Music in D minor: DUTCH, the captain's tune (concertina), JIG (everybody
runs), SNEAK; at the end the same tune turns to major (HOME).
Usage: cbenv python audio/ep22_timing.py && EP=22 node render/render.mjs shots 2>/dev/null | grep -P "^[0-9]" > build/ep22/shots.txt && python3 audio/ep22_audio.py"""
import json, os, re, subprocess, sys, wave
os.environ['EP'] = '22'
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
WT = json.loads(subprocess.run(['node', '-e', "import('./film/js/ep22/timing.js').then(m => console.log(JSON.stringify(m.WT)))"],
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


# ------------------------------------------------------------------ music: D minor; HOME is the same tune in D major
DUTCH = [(74, 1.5), (76, .5), (77, 1), (81, 1), (79, 1.5), (77, .5), (74, 2), (72, 1.5), (74, .5), (77, 1), (81, 1), (79, 4), (81, 1.5), (79, .5), (77, 1), (74, 1), (79, 1.5), (77, .5), (74, 1), (70, 1), (69, 1.5), (73, .5), (76, 1), (73, 1), (74, 3), (0, 1)]
D_CH = [(50, 57, 62, 65), (46, 53, 58, 62), (41, 53, 57, 60), (48, 55, 60, 64), (50, 57, 62, 65), (43, 55, 58, 62), (45, 52, 57, 61), (50, 57, 62, 65)]
HOME = [(74, 1.5), (76, .5), (78, 1), (81, 1), (83, 1.5), (81, .5), (79, 2), (78, 1.5), (76, .5), (74, 1), (78, 1), (76, 4), (78, 1.5), (79, .5), (81, 1), (78, 1), (79, 1.5), (78, .5), (76, 1), (74, 1), (73, 1.5), (74, .5), (76, 1), (73, 1), (74, 3), (0, 1)]
H_CH = [(50, 57, 62, 66), (43, 55, 59, 62), (50, 57, 62, 66), (45, 52, 57, 61), (47, 54, 59, 62), (43, 55, 59, 62), (45, 52, 57, 61), (50, 57, 62, 66)]
JIG = [(74, 1), (77, 1), (81, 1), (81, 1), (79, 1), (77, 1), (76, 1), (72, 1), (76, 1), (79, 2), (77, 1), (74, 1), (77, 1), (81, 1), (82, 1), (81, 1), (79, 1), (77, 1), (76, 1), (73, 1), (74, 2), (69, 1), (74, 1), (74, 1), (77, 1), (81, 2), (84, 1), (82, 1), (81, 1), (79, 1), (77, 2), (74, 1), (70, 1), (74, 1), (77, 1), (76, 1), (73, 1), (69, 1), (74, 3), (74, 2), (69, 1)]
J_BASS = [38, 45, 36, 43, 38, 43, 45, 38, 38, 45, 43, 45, 46, 45, 38, 45]
JMAJ = [(74, 1), (78, 1), (81, 1), (81, 1), (79, 1), (78, 1), (76, 1), (73, 1), (76, 1), (79, 2), (78, 1), (74, 1), (78, 1), (81, 1), (83, 1), (81, 1), (79, 1), (78, 1), (76, 1), (73, 1), (74, 2), (69, 1), (74, 1), (74, 1), (78, 1), (81, 2), (86, 1), (83, 1), (81, 1), (79, 1), (78, 2), (74, 1), (71, 1), (74, 1), (79, 1), (76, 1), (73, 1), (69, 1), (74, 3), (74, 2), (69, 1)]
M_BASS = [38, 45, 45, 43, 38, 43, 45, 38, 38, 45, 43, 45, 43, 45, 38, 45]
SNEAK = [(50, 1), (0, 1), (53, 1), (52, 1), (50, 1), (0, 1), (56, 1), (57, 1), (0, 1), (55, 1), (53, 1), (52, 1), (49, 1), (0, 1), (50, 1), (0, 1)]
S_BASS = [38, 45, 38, 44, 43, 38, 45, 38]
CIRCLE = [(74, 1), (77, 1), (81, 1), (80, 1), (77, 1), (73, 1), (74, 1), (77, 1), (82, 1), (81, 1), (77, 1), (73, 1)]  # a music box that goes round and round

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
def lament(m, t0, t1, beat, gain, major=False, inst=None, harp=True, lead=True, dr=0, tr=0, trem=0.0):  # the captain's tune, slow: chords, a harp run under the concertina
    inst = inst or conc; ch = H_CH if major else D_CH; L_ = len(ch); t, b = t0, 0
    while t < t1 - 0.4:
        e = min(t1, t + 4 * beat); pad(m, t, min(t1, e + 0.6), [k + tr for k in ch[b % L_]], gain * 0.55, 1300, trem, att=0.6)
        if harp:
            for j in range(8):
                tt = t + j * beat / 2; c = ch[b % L_]
                if tt < t1 - 0.2: m.add(chara(hz(c[(0, 1, 2, 3, 2, 1, 2, 1)[j]] + tr + 12), beat), tt, gain * 0.42 * g_at(tt, t0, t1, 1.0))
        t = e; b += 1
    if lead: tune(m, t0, t1, beat, gain, HOME if major else DUTCH, inst=inst, tr=tr, fade=1.0, sus=1.02)
    if dr: drum(m, t0, t1, beat / 2, dr, 'x...x.o.')
def fall(m, t, gain=0.05): # a little tumble down for a joke
    for i, k in enumerate((81, 77, 74, 69, 65)): m.add(xylo(hz(k), 0.5), t + i * 0.075, gain)
def wah(m, t, gain=0.06): m.add(bone(hz(53), 0.28), t, gain); m.add(bone(hz(50), 0.7), t + 0.3, gain)


def score():
    m = Bus(); jt = lambda f, d: lay(tuba(f / 2, max(0.18, d * 0.7)) * 0.7, xylo(f, max(d, 0.35)) * 0.5); low = lambda f, d: lay(pizz(f, d), pizz(f * 2, d) * 0.4); br = lambda f, d: bone(f, max(0.14, d), wah=False)
    box = lambda f, d: celesta(f, max(0.7, d * 1.4)) * 0.8; reel = lambda f, d: lay(conc(f, d) * 0.9, chara(f, d) * 0.6); horn = lambda f, d: lay(br(f / 2, d), conc(f / 2, d) * 0.6)
    def chase(a_, b_, tr=0, g=0.05, u=0.118, maj=False): tune(m, a_, b_, u, g, JMAJ if maj else JIG, M_BASS if maj else J_BASS, inst=reel, tr=tr, fade=0.12, step_=3); drum(m, a_, b_, u, g * 2.1, 'xoxxoo', fade=0.12)
    def rise(t0, t1, ch=(50, 57, 61, 64), g=0.045): d = t1 - t0; m.add(strings([hz(k) for k in ch], d, att=d * 0.85, rel=0.1, bright=1900, trem=0.7), t0, g)
    def hit(t, g=0.075, ch=(38, 50, 56, 62)): m.add(stab(ch, 0.45), t, g); m.add(boom(2.2, 38), t, g * 1.5)
    def dread(t0, t1, g=0.05): pad(m, t0, t1, (38, 45, 50, 56), g, 800, trem=0.4, att=0.5)
    def sneak(t0, t1, u=0.28, g=0.042, tr=0, bass=True, inst=None): tune(m, t0, t1, u, g, SNEAK, S_BASS if bass else None, inst=inst or low, tr=tr)
    def button(t, g=0.05): m.add(tuba(hz(45), 0.25), t, g); m.add(tuba(hz(38), 0.5), t + 0.27, g * 1.1)  # the end of a joke
    def joke(i, u=0.2, tr=0, end=True): tune(m, S(i) - 0.1, E(i) - 0.15, u, 0.04, SNEAK, S_BASS, inst=jt, tr=tr, fade=0.2); end and button(E(i) + 0.02, 0.045)
    # --- the hook: almost nothing, a bell for every wrong step
    dread(0.0, S('o2') + 0.3, 0.055); m.add(boom(2.6, 38), 0.03, 0.12)
    for q, k in (('dead', 74), ('hand', 77), ('letter', 81), ('never', 80)): m.add(bell(hz(k), 2.0), w('o1', q), 0.022)
    rise(S('o2') + 0.9, E('o2') + 0.05, g=0.05); hit(shot('get off that ship') - 0.02, 0.07); drum(m, S('o3') - 0.1, S('o4') - 0.1, 0.12, 0.09, 'xoxxoo', 0.15); tune(m, S('o3') - 0.1, S('o4') - 0.1, 0.118, 0.035, JIG, J_BASS, inst=pizz, fade=0.15, step_=3)
    dread(S('o4') - 0.1, shot('it rises'), 0.04); rise(shot('the sea is gone') - 0.1, shot('it rises'), (45, 52, 57, 61), 0.06)
    lament(m, shot('it rises'), S('o6') - 0.2, 0.42, 0.06, dr=0.1); m.add(boom(2.6, 38), shot('it rises'), 0.16); dread(S('o6') - 0.2, S('o7') - 0.2, 0.045)
    for i, t in enumerate(np.arange(S('o6'), S('o7') - 0.6, 0.62)): m.add(pizz(hz((74, 73)[i % 2]), 0.4), t, 0.045)  # the night runs out
    m.add(bell(hz(62), 3.0), w('o6', 'ship'), 0.035); lament(m, S('o7') - 0.2, S('a1') - 0.25, 0.4, 0.062, dr=0.09)
    # --- act 1: up the ladder
    chase(S('a1') - 0.2, S('a2') - 0.05); button(E('a2') + 0.02); tune(m, S('a2') - 0.05, E('a2') - 0.2, 0.2, 0.036, SNEAK, inst=pizz, tr=12, fade=0.2); tune(m, S('a3') - 0.1, S('a4') - 0.15, 0.4, 0.035, HOME, inst=flute, sus=1.0); pad(m, S('a3') - 0.1, S('a4'), (50, 57, 62, 66), 0.035, 1200)
    pad(m, S('a4') - 0.1, E('a4'), (62, 68, 74), 0.03, 1700, trem=0.7); button(E('a4b') + 0.02, 0.045); fall(m, E('a4') - 0.1, 0.05); tune(m, S('a5') - 0.1, EV['hook'] - 0.5, 0.2, 0.034, JMAJ, M_BASS, inst=conc, fade=0.5, step_=3); hit(EV['hook'], 0.08); chase(EV['hook'] + 0.12, S('a6') - 0.1, 0, 0.055)
    joke('a6', 0.21); tune(m, S('a7') - 0.1, E('a7') - 0.4, 0.2, 0.04, SNEAK, S_BASS, inst=jt, tr=2, fade=0.2); sn = EV['snaps']; hit(sn[0], 0.05); rise(E('a7') + 0.1, sn[1], (57, 61, 64, 70), 0.035)
    for i, t in enumerate(sn[1:]): m.add(xylo(hz(86 - 2 * i), 0.4), t, 0.06); m.add(pizz(hz(62 - i), 0.25), t, 0.05)
    hit(shot('and they all come down on Ruth') + 0.55, 0.055, (38, 45, 50, 53)); button(shot1('and they all come down on Ruth') - 0.55, 0.05)
    # the legend
    lament(m, S('a9') - 0.25, S('a10') - 0.1, 0.55, 0.05, dr=0.05); dread(w('a9', 'terrible') - 0.2, w('a9', 'sailors') - 0.1, 0.04); m.add(bell(hz(50), 3.4), w('a9', 'cape', 1), 0.05); drum(m, S('a10') - 0.1, w('a10', 'end') - 0.2, 0.28, 0.08, 'x..x.o'); tune(m, S('a10') - 0.1, w('a10', 'until') - 0.1, 0.28, 0.045, DUTCH, inst=horn, sus=1.0)
    rise(w('a10', 'until') - 0.1, E('a10') + 0.1, (45, 52, 57, 61), 0.06); m.add(bell(hz(38), 4.0), E('a10') - 0.4, 0.06); hit(EV['curse'], 0.09); dread(EV['curse'] + 0.2, S('a12') - 0.3, 0.055); m.add(bell(hz(74), 3.0), E('a11') - 0.5, 0.025)
    # on the deck of the dead
    tune(m, S('a12') - 0.1, E('a13') - 0.4, 0.2, 0.038, JMAJ, M_BASS, inst=pizz, fade=0.25, step_=3); button(EV['slap'] + 0.1, 0.045); sneak(S('a14') - 0.1, S('a15') - 0.1, 0.25, 0.032); joke('a15', 0.22, 0, False); dread(S('a16') - 0.1, shot('face to face'), 0.045); rise(S('a16') + 0.4, shot('face to face'), (57, 62, 65, 68), 0.045); hit(shot('face to face'), 0.085)
    joke('b1', 0.24, -2); dread(S('b2') - 0.2, w('b2', 'pointed'), 0.055)
    for i, t in enumerate(np.linspace(w('b2', 'lifted'), w('b2', 'pointed'), 5)[:4]): m.add(bone(hz(50 + i), 0.24, wah=False), t, 0.045)
    hit(w('b2', 'pointed'), 0.08); tune(m, S('b3') - 0.1, w('b3', 'everybody') - 0.1, 0.2, 0.036, SNEAK, inst=pizz, tr=12, fade=0.15); chase(w('b3', 'everybody') - 0.1, EV['jumps'][-1] + 0.4)
    # --- act 2: letters
    m.add(glint((74, 78, 81, 86), 0.1), S('b4') - 0.2, 0.035); tune(m, S('b4') + 0.2, S('b5') - 0.2, 0.42, 0.03, HOME, inst=box, sus=1.0); lament(m, S('b5') - 0.2, S('b5b') - 0.15, 0.6, 0.045); joke('b5b', 0.21, 2); tune(m, S('b6') - 0.1, E('b6') + 0.1, 0.42, 0.036, DUTCH, inst=flute, sus=1.0); pad(m, S('b6') - 0.2, w('b6', 'under'), (50, 57, 62, 65), 0.04, 1000); pad(m, w('b6', 'under') - 0.2, S('b7'), (46, 58, 62, 65), 0.045, 1200)
    sneak(S('b7') - 0.1, S('b9') - 0.15, 0.26, 0.032); m.add(bell(hz(81), 2.0), w('b8', 'v'), 0.025); joke('b9', 0.22); rise(S('b10') - 0.1, EV['roll'] + 0.1, (45, 50, 56, 57), 0.055); hit(shot('the whole ship leans over'), 0.055); dread(EV['roll'], EV['run1'][0] - 0.2, 0.06); drum(m, S('b11') - 0.1, EV['run1'][0], 0.24, 0.08, 'x.x.xx')
    chase(EV['run1'][0] - 0.05, EV['slide'][0], 0, 0.058); chase(EV['slide'][0], EV['landing'], 5, 0.055, 0.105, True); hit(EV['landing'], 0.05, (38, 50, 54, 57)); button(E('b12') + 0.02)
    lament(m, S('b13') - 0.2, w('b13', 'very') - 0.1, 0.55, 0.045); dread(w('b13', 'very') - 0.2, S('b14') - 0.1, 0.045); m.add(bell(hz(69), 2.6), E('b13') - 0.3, 0.03); joke('b14', 0.22, 0, False); rise(S('b15') + 0.2, shot('his own name') + 0.02, (57, 61, 64, 70), 0.05); hit(shot('his own name') + 0.02, 0.09); dread(shot('his own name') + 0.2, EV['cut'], 0.055)
    # --- act 3: the captain
    m.add(stab((50, 57, 62, 65), 0.35), EV['cut'], 0.06); tune(m, S('c1') - 0.05, E('c1') + 0.1, 0.24, 0.042, DUTCH, inst=horn, sus=1.0); button(E('c1') + 0.12, 0.05); sneak(S('c2') - 0.1, EV['door'] - 0.8, 0.25, 0.04); drum(m, S('c2') + 0.2, EV['door'] - 0.8, 0.25, 0.06, 'x...x.o.'); rise(EV['door'] - 1.0, EV['door'] + 0.9, (50, 56, 62, 65), 0.045)
    joke('c3', 0.22, 0, False); tune(m, S('c4') - 0.1, S('c4b') - 0.1, 0.3, 0.036, CIRCLE, [38, 38, 37, 37], inst=box, step_=3); dread(w('c4', 'storm') - 0.2, S('c4b'), 0.04); joke('c4b', 0.22); tune(m, S('c5') - 0.05, E('c5') + 0.1, 0.42, 0.03, HOME, inst=flute, sus=1.0)
    for i, t in enumerate(EV['candles']): m.add(bell(hz((74, 77, 80)[i]), 2.2), t, 0.035)
    m.add(boom(2.8, 36), S('c6') - 0.1, 0.2); dread(EV['candles'][0], S('c7') - 0.1, 0.065); lament(m, S('c7') - 0.2, S('c8') - 0.15, 0.44, 0.062, dr=0.1); tune(m, S('c8') - 0.1, S('c9') - 0.1, 0.5, 0.045, [(k - 24 if k else 0, l) for k, l in DUTCH], inst=br, sus=1.0); dread(S('c8') - 0.1, S('c9'), 0.045); fall(m, E('c8') - 0.05, 0.03)
    joke('c9', 0.2); joke('c10', 0.2, 2, False); wah(m, EV['sweep'] + 1.3, 0.04); dread(S('c11') - 0.3, S('c12') - 0.7, 0.065); m.add(bell(hz(50), 3.6), w('c11', 'mine'), 0.06); rise(S('c12') - 0.9, EV['chair'], (57, 62, 65, 68), 0.045); joke('c12', 0.2); drum(m, S('c13') - 0.1, EV['stairs'][0], 0.2, 0.08, 'x.xxx.'); chase(EV['stairs'][0] - 0.2, S('d1') - 0.05); chase(S('d1') - 0.05, S('d2') - 0.35, 0, 0.042)
    # --- act 4: the rigging and the sky
    joke('d1b', 0.22); pad(m, S('d2') - 0.3, S('d3'), (50, 57, 62, 66), 0.045, 1500); tune(m, S('d2') - 0.1, S('d3') - 0.1, 0.45, 0.034, HOME, inst=flute, sus=1.0); joke('d3', 0.21); lament(m, S('d4') - 0.2, S('d5') - 0.2, 0.46, 0.046, True, inst=flute)
    tune(m, S('d5') - 0.1, w('d5', 'when') - 0.1, 0.3, 0.038, HOME, inst=conc, tr=-12, sus=1.0); drum(m, S('d5') - 0.1, w('d5', 'when') - 0.1, 0.3, 0.05, 'x..xx.'); dread(w('d5', 'when') - 0.2, w('d5', "it's") - 0.1, 0.06); m.add(bell(hz(62), 3.0), w('d5', 'red'), 0.04); tune(m, w('d5', "it's") - 0.1, EV['crown'] - 0.1, 0.24, 0.034, HOME, inst=box); [m.add(bone(hz(k), 0.3, wah=False), EV['crown'] + d, 0.045) for k, d in ((62, 0), (66, 0.14), (69, 0.28), (74, 0.42))]
    dread(S('d6') - 0.1, w('d6', 'fell') + 0.1, 0.05); tune(m, S('d6'), w('d6', 'and') - 0.1, 0.4, 0.034, DUTCH, inst=conc, sus=1.0); m.add(boom(3.0, 36), w('d6', 'fell') + 0.3, 0.16); joke('d7', 0.2, 0, False)
    t = EV['slip']; m.add(stab((56, 62, 68), 0.3), t, 0.06); rise(t, EV['grab'], (62, 65, 68, 71), 0.06); hit(EV['grab'], 0.08); pad(m, EV['grab'] + 0.2, EV['snap'] - 0.05, (50, 56, 62, 68), 0.045, 1500, trem=0.7); button(E('d9') - 0.05, 0.045); t0, t1 = EV['swing']; hit(EV['snap'], 0.06); chase(t0, t1, 5, 0.06, 0.1, True); hit(EV['land'], 0.05, (38, 50, 54, 57))
    fall(m, w('d10', 'flew') + 0.2, 0.045); tune(m, w('d10', 'over'), w('d10', 'and', 1) - 0.1, 0.3, 0.034, DUTCH, inst=flute, tr=12, sus=1.0); [m.add(celesta(hz(k), 1.8), w('d10', 'small') + i * 0.3, 0.05) for i, k in enumerate((74, 77, 81, 86))]; lament(m, S('d11') - 0.3, w('d12', 'pointed') - 0.1, 0.55, 0.04, inst=box); hit(w('d12', 'pointed') + 0.05, 0.045)
    # --- act 5: the storm
    rise(S('e1') - 0.4, S('e1') + 0.9, (45, 50, 57, 62), 0.05); lament(m, S('e1') + 0.6, EV['splash'], 0.4, 0.062, dr=0.12); hit(EV['splash'], 0.1); chase(EV['ropeDown'][0], EV['ropeDown'][1], 0, 0.05); joke('e2', 0.22); tune(m, S('e3') - 0.2, S('e4') - 0.1, 0.45, 0.05, [(k - 24 if k else 0, l) for k, l in DUTCH], inst=br, sus=1.0); dread(S('e3') - 0.4, S('e4') - 0.1, 0.05)
    rise(S('e4') - 0.1, EV['clash'][0], (50, 57, 62, 64), 0.05); drum(m, S('e4') - 0.1, EV['clash'][0], 0.24, 0.1, 'x.x.xx'); chase(EV['clash'][0], S('e4b') - 0.25, 0, 0.055, 0.11); hit(S('e4b') - 0.2, 0.06); dread(S('e4b') - 0.2, E('e4c') + 0.2, 0.05); m.add(bell(hz(50), 3.0), S('e4c') - 0.15, 0.04); chase(E('e4c') + 0.2, EV['through'] - 0.05, 0, 0.055, 0.11); hit(EV['through'], 0.07); dread(EV['through'] + 0.2, S('e6') - 0.1, 0.055); drum(m, S('e6') - 0.1, S('e7') - 0.3, 0.15, 0.09, 'xoxxoo')
    [m.add(celesta(hz(k), 2.0), S('e7') + 0.2 + i * 0.35, 0.045) for i, k in enumerate((74, 76, 77, 81, 79, 77))]; pad(m, S('e7') - 0.1, S('e8'), (46, 58, 62, 65), 0.045, 1200); rise(S('e8') - 0.1, shot('Captain van der Decken'), (45, 52, 57, 61), 0.06); t = shot('Captain van der Decken'); hit(t, 0.07, (38, 50, 57, 62)); m.add(bell(hz(62), 3.4), t, 0.05)
    pad(m, t + 0.5, S('e10') - 0.2, (50, 57, 62), 0.04, 900); tune(m, S('e9') - 0.1, S('e10') - 0.2, 0.55, 0.034, DUTCH, inst=box, sus=1.0); lament(m, S('e10') - 0.2, S('e11') - 0.5, 0.55, 0.044, inst=flute); tune(m, S('e11') - 0.2, S('e12') - 0.1, 0.6, 0.045, HOME, inst=conc, sus=1.0); pad(m, S('e11') - 0.4, S('e12'), (50, 57, 62, 66), 0.04, 1000)
    lament(m, S('e12') - 0.1, S('e13') - 0.2, 0.56, 0.048, True); lament(m, S('e13') - 0.2, S('e14') - 0.3, 0.56, 0.05, True, inst=lambda f, d: lay(flute(f, d), conc(f / 2, d) * 0.6)); lament(m, S('e14') - 0.3, S('e15') - 0.15, 0.4, 0.066, True, dr=0.1)
    joke('e15', 0.22, 0, False); rise(S('e16') - 0.1, EV['runBow'][0], (57, 61, 64, 67), 0.045); chase(EV['runBow'][0] - 0.05, EV['sailSlide'][0], 0, 0.056, 0.112, True); chase(EV['sailSlide'][0], EV['landK'], 5, 0.056, 0.1, True); hit(EV['landK'], 0.055, (38, 50, 54, 57)); joke('e17', 0.2)
    # --- the end, and the next legend
    lament(m, S('f1') - 0.2, S('f2') - 0.2, 0.55, 0.045, True, inst=flute); tune(m, S('f2') - 0.1, S('f3') - 0.3, 0.2, 0.034, JMAJ, M_BASS, inst=pizz, fade=0.4, step_=3); sneak(S('f3') - 0.1, S('f4') - 0.1, 0.25, 0.034); rise(S('f4'), w('f4', 'our'), (50, 57, 61, 64), 0.04); m.add(glint((74, 77, 81, 86), 0.1), w('f4', 'our'), 0.04); joke('f5', 0.21, 0, False)
    t = w('f6', 'atlantis'); m.add(glint((74, 81, 86, 90, 93), 0.09), t, 0.05); rise(S('f6') - 0.1, EV['dive'], (45, 52, 57, 61), 0.055); hit(EV['dive'], 0.08); lament(m, EV['dive'], DUR - 1.4, 0.44, 0.07, dr=0.11); pad(m, DUR - 2.4, DUR, (38, 50, 57, 62), 0.06, 1400, att=0.3); m.add(bell(hz(62), 3.0), DUR - 2.2, 0.05); m.add(boom(3.0, 36), DUR - 2.2, 0.2)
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

_W, _C2, _O, _T = (0.9, 0.27, 3200), (0.55, 0.21, 3400), (0.35, 0.04, 3000), (0.8, 0.11, 2600)  # wooden holds, small cabins, open air, the storm (few different ones: each costs memory)
ROOMS = {'hold': _W, 'slide': _W, 'bunks': _C2, 'cabin': _C2, 'deep': (2.4, 0.5, 1300), 'night': _O, 'blue': _O, 'violet': _O, 'sea': _O, 'storm': _T, 'past': _T}
class Fx:  # events go in dry; at the end every room adds its echo (the same left and right level: nothing moves)
    def __init__(self): self.dry = np.zeros(N); self.room = {}
    def add(self, x, t, g=1.0, room=None):
        i = int(round(t * SR)); x = np.asarray(x, dtype=np.float64)
        if i < 0: x = x[-i:]; i = 0
        m = min(len(x), N - i)
        if m <= 0: return
        self.dry[i:i + m] += x[:m] * g; k = room or set_at(t + 0.02)
        if k in ROOMS:
            k = ROOMS[k]; self.room.setdefault(k, np.zeros(N, np.float32)); self.room[k][i:i + m] += x[:m] * g
    def out(self):
        y = np.vstack([self.dry, self.dry])
        for (rt, wet, br), x in self.room.items(): y += B.convolve(x, B.reverb_ir(rt, 0.012, br)) * wet
        return y

BEDS = {}
def bed(a, t0, t1, kind, gain):  # one steady bed between t0 and t1; neighbours cross over in a third of a second
    t0, t1 = max(0, t0 - 0.16), min(DUR, t1 + 0.16); n = int((t1 - t0) * SR)
    if t1 - t0 < 0.4: return
    if kind not in BEDS:
        M = int(60 * SR); x = {'room': lambda: lp(brown(M), 240) + bp(pink(M), 1200, 4200) * 0.05, 'wood': lambda: lp(brown(M), 300) + bp(pink(M), 500, 1600) * 0.05, 'sea': lambda: lp(pink(M), 620) * 0.45 + bp(pink(M), 2600, 6500) * 0.12,
             'air': lambda: norm(tile('gale', 60, 0.9, 1.0, hi=1500)) + lp(brown(M), 200) * 0.3, 'storm': lambda: norm(tile('rain', 60, 1.0, 1.0, hi=8000)) * 0.55 + norm(tile('gale', 60, 1.0, 1.0)) * 0.7 + lp(brown(M), 160) * 0.8, 'under': lambda: lp(brown(M), 170) + bp(pink(M), 200, 500) * 0.1}[kind]()
        BEDS[kind] = x / (np.sqrt((x ** 2).mean()) + 1e-9) * 0.1
    f = min(0.33, (t1 - t0) / 2.2); src = BEDS[kind]; i = int(rng.integers(0, max(1, len(src) - n))); a.add(np.vstack([src[i:i + n]] * 2) * env(min(n, len(src)), [(0, 0), (f, 1), (t1 - t0 - f, 1), (t1 - t0, 0)]), t0, gain)
SETBED = {'sea': ('sea', 0.24), 'kes': ('sea', 0.22), 'kesD': ('sea', 0.2), 'cape': ('sea', 0.22), 'bac': ('sea', 0.2), 'bacD': ('sea', 0.2), 'mir': ('sea', 0.13), 'night': ('air', 0.24), 'blue': ('air', 0.24), 'violet': ('air', 0.24), 'dawn': ('air', 0.17), 'past': ('storm', 0.44), 'storm': ('storm', 0.4),
          'hold': ('wood', 0.2), 'slide': ('wood', 0.2), 'bunks': ('wood', 0.18), 'cabin': ('wood', 0.17), 'map': ('room', 0.09), 'deep': ('under', 0.3)}

def fx():
    a, bd = Fx(), Bus(); runs = []; r = np.random.default_rng(22)
    for t0, t1, st, name in SHOTS:  # beds from the shot list; neighbours with the same bed are one bed
        k, g = SETBED.get(st, ('room', 0.1))
        if name in ('because we are flying', 'I looked down'): k, g = 'air', 0.24
        if name in ('would you have taken it',): k, g = 'sea', 0.13
        if runs and runs[-1][2] == k and abs(runs[-1][3] - g) < 0.05: runs[-1][1] = t1
        else: runs.append([t0, t1, k, g])
    for q in runs: bed(bd, *q)
    def feet(t0, t1, per, who=3, g=0.16, heavy=0):  # boots on planks: a stone step with the top taken off, and the board under it
        for p in range(who + heavy):
            H = p >= who; t = t0 + r.uniform(0, per); i = p; rate = 0.66 if H else 0.84 + 0.1 * p
            while t < t1:
                a.add(X(('step1', 'step2', 'step3', 'step4')[(i * 2 + p) % 4], rate, hi=2600), t, g * (1.6 if H else 1.1) * r.uniform(0.7, 1.1)); a.add(X('thud', r.uniform(1.6, 1.9) * (0.7 if H else 1), dur=0.14), t, g * (0.8 if H else 0.45))
                if H and i % 3 == 0: a.add(X(('plank1', 'plank2')[i % 2], 0.8), t + 0.03, g * 0.6)
                t += per * r.uniform(0.94, 1.06); i += 1
    def creak(t0, t1, every, g, rate=0.6):  # an old ship: a slow groan of wood now and then, never on a beat
        t = t0
        while t < t1 - 0.8:
            k = int(r.integers(0, 4)); x = (lambda: X('strain', rate, r.uniform(0, 3.5), 1.1, 0.3, hi=2400), lambda: X('bigdoor', rate * 1.2, r.uniform(0.2, 3), 1.6, 0.6, hi=2200), lambda: X('plank1', rate), lambda: X('olddoor', rate * 1.1, r.uniform(0.5, 3), 1.4, 0.5, hi=2200))[k](); m = min(len(x) // 3, int(.12 * SR)); x[:m] *= np.linspace(0, 1, m); a.add(x, t, g * r.uniform(0.6, 1)); t += every * r.uniform(0.7, 1.4)
    def strain(t0, t1, g, rate=1.0): d = t1 - t0; x = tile('strain', d, rate, 0.2); a.add(x * env(len(x), [(0, 0.2), (d * 0.9, 1), (d, 0.3)]), t0, g)
    def thunder(t, g, k=1, late=0.12): a.add(X('thunder%d' % k, 1.0, 0, 5.5, 2.5), t + late, g); a.add(X('boomroll', 0.8), t + late, g * 0.5)
    def ghost(t, g=0.3, d=1.4): x = X('gale', 1.5, r.uniform(0, 1), d, 0.4); x = bp(x, 300, 1800); a.add(x * env(len(x), [(0, 0), (d * 0.4, 1), (d, 0)]) * 1.6, t, g)
    def letters(t, g=0.3, rate=1.1, d=1.0): a.add(X('paper', rate, 0, d, 0.3), t, g)
    def arm(t, g=0.28): a.add(X('strain', 1.5, r.uniform(0, 3), 0.35, 0.1), t, g); a.add(knock(900), t + 0.2, g * 0.6)
    def jump(t, land, g=0.4): a.add(X('whoosh2', 1.0), t, g); a.add(X('mattress', 0.9), land, g * 1.3); a.add(X('thud2', 1.0), land, g)
    # --- the hook
    creak(0.3, 5.0, 2.4, 0.4); ghost(0.15, 0.3, 1.8); arm(0.25, 0.3); letters(shot('and he takes it') + 0.15, 0.4, 1.3, 0.6); a.add(X('slam', 0.6, hi=1600), shot('and he takes it') + 0.42, 0.3); feet(shot('get off that ship'), S('o3') + 1.3, 0.28, 1, 0.15)
    t = shot('the sea is gone'); a.add(X('rumble', 0.8, 0, 5.5, 2.0), t - 0.25, 0.75); a.add(X('splash', 0.7), shot('it rises') - 0.1, 0.7); a.add(X('splash', 0.55), shot('it rises') + 0.7, 0.55); a.add(tile('rain', shot1('out of the water') - shot('it rises') + 0.5, 0.8, 0.3) * 0.8, shot('it rises'), 0.5); [a.add(X('drip2', 0.6 + 0.1 * i), shot('out of the water') + 1.2 + i * 0.4, 0.3) for i in range(5)]
    creak(shot('it rises'), S('a1') - 1, 2.6, 0.4, 0.5); a.add(X('bell', 0.35), shot('across the moon') + 0.2, 0.14); a.add(X('whoosh', 0.6), shot('across the moon') - 0.2, 0.28)
    # --- act 1
    feet(shot('grab that ladder'), shot('the jump') + 0.2, 0.25, 1, 0.18, 1); jump(shot('the jump') + 0.45, E('a1') - 0.05, 0.4) if E('a1') > shot('the jump') + 0.7 else jump(shot('the jump') + 0.3, shot('the jump') + 1.2, 0.4); strain(shot('the jump') + 0.9, shot1('the jump'), 0.4, 0.9); a.add(X('drip2', 0.7), shot('why are my feet dry') + 0.4, 0.3); a.add(X('drip2', 0.8), shot('why are my feet dry') + 1.3, 0.25)
    creak(shot('because we are flying'), shot('Ruth had stayed behind'), 2.0, 0.35, 0.9); a.add(X('gull'), shot('because we are flying') + 1.8, 0.16); a.add(X('gull', 0.92), shot('because we are flying') + 2.2, 0.13); a.add(X('clay2', 1.4), shot('Ruth had stayed behind') + 1.4, 0.25); a.add(X('slurp', 1.2, 0, 0.8, 0.2), w('a5', 'safe') - 0.2, 0.22)
    h = EV['hook']; [a.add(X('chain', 0.8 + 0.05 * (i % 3)), shot('the anchor') + 0.1 + i * 0.5, 0.4) for i in range(5)]; a.add(X('chaindrop', 0.6), h, 0.9); a.add(X('crash', 1.1, 0, 1.4, 0.6), h, 0.6); a.add(X('crack2', 0.7), h + 0.05, 0.6); a.add(X('bigdoor', 1.2, 0.3, 1.8, 0.5), h + 0.1, 0.5); a.add(X('splash', 0.8), h + 0.25, 0.5); a.add(X('jarbreak', 1.2), h + 0.5, 0.2)
    strain(shot('built for ghosts'), shot('then stop breathing') + 1.0, 0.26, 0.8); sn = EV['snaps']; a.add(X('crack1', 0.9), sn[0], 0.7)
    for i, t in enumerate(sn[1:]): a.add(X(('crack1', 'crack2', 'plank1')[i % 3], 0.9 + 0.05 * i), t, 0.7); a.add(knock(500 - 20 * i), t + 0.02, 0.3)
    R = shot('and they all come down on Ruth'); a.add(X('whoosh', 1.0), R - 0.1, 0.4); [a.add(knock(760 - 50 * (i % 5)), R + 0.45 + 0.09 * i, 0.4) for i in range(9)]; a.add(X('bonk', 1.1), R + 0.55, 0.6); a.add(X('mattress', 1.0), R + 0.75, 0.5)
    a.add(X('scrape2', 1.3, 0, 0.8), w('a9', 'sail') - 0.1, 0.12); thunder(shot('in a terrible storm') + 0.1, 0.6, 1); a.add(X('splash', 0.7), shot('in a terrible storm') + 0.5, 0.5); a.add(X('sails', 1.2, 0, 2.4, 0.6), shot('in a terrible storm'), 0.4); a.add(X('splash', 0.65), shot('the captain at the wheel') + 0.9, 0.5); a.add(X('scrape2', 1.1, 0, 0.9), w('a9', 'cape', 1), 0.12)
    creak(shot('his crew begged him'), shot('somebody heard him'), 1.6, 0.5, 0.7); a.add(X('splash', 0.6), shot('he swore') + 0.8, 0.5); thunder(shot('until the end of the world') - 0.1, 0.5, 2); c = EV['curse']; a.add(X('crash', 0.8), c, 0.8); thunder(c, 0.95, 1, 0.02); ghost(c + 0.3, 0.45, 2.2)
    creak(shot('out there ever since'), S('b3'), 3.4, 0.32, 0.5); feet(shot('you came to get me'), S('a12') + 1.6, 0.26, 1, 0.17); jump(S('a12') + 0.3, S('a12') + 0.7, 0.25); a.add(X('punch', 1.4), EV['slap'], 0.5); letters(EV['slap'] - 0.4, 0.3, 1.3, 0.5); ghost(shot('behind you, Haldor') + 1.0, 0.35, 1.6); a.add(X('gasp', 0.8), shot('face to face') + 0.05, 0.4); a.add(knock(420), S('b1') + 1.0, 0.25)
    for i, t in enumerate(np.linspace(w('b2', 'lifted') - 0.1, w('b2', 'pointed') + 0.1, 7)): arm(t, 0.3)
    a.add(X('boomfar', 0.8), w('b2', 'pointed'), 0.4); feet(shot('everybody get below') + 0.1, EV['jumps'][0] - 0.3, 0.22, 2, 0.2, 1); [a.add(X('whoosh2', 1.1 - 0.12 * i), t - 0.1, 0.35) for i, t in enumerate(EV['jumps'])]
    # --- act 2
    L = shot('they land in paper'); [a.add(X('paper', 0.9 + 0.15 * i, 0.2 * i, 1.4, 0.5), L + 0.1 + 0.28 * i, 0.6) or a.add(X('mattress', 1.0 - 0.12 * i), L + 0.1 + 0.28 * i, 0.5 + 0.1 * i) for i in range(3)]; creak(L + 1.5, shot('four hundred years ago'), 3.0, 0.35); letters(shot('full of letters') + 0.4, 0.22, 1.2); letters(shot('thousands of them') + 0.5, 0.18, 0.9, 1.4)
    a.add(X('scrape', 0.7, 0, 1.2, 0.4), EV['stoneUp'], 0.35); a.add(X('grunt', 0.9), EV['stoneUp'] + 0.1, 0.2); a.add(X('thud2', 0.6), EV['stoneDown'], 0.7); a.add(X('gull'), shot('four hundred years ago') + 0.6, 0.18); a.add(X('gull', 0.9), shot('four hundred years ago') + 1.0, 0.14); a.add(X('gull', 1.05), shot('the next ship takes them home') + 1.2, 0.13)
    letters(S('b7') + 1.8, 0.22, 1.3, 0.6); letters(S('b8') - 0.2, 0.2, 1.2, 0.6); a.add(X('squelch', 0.6), E('b9') - 0.1, 0.25)
    t = shot('the whole ship leans over'); a.add(X('bigdoor', 0.6, 0.2, 3.4, 1.0), t - 0.1, 0.9); a.add(X('strain', 0.5, 0, 2.6, 0.8), t, 0.5); letters(t + 0.3, 0.5, 0.8, 2.2); a.add(X('jarroll', 0.8), t + 0.9, 0.3); q = EV['roll']; q1 = EV['run1'][0]; q2 = EV['slide'][0]; x = tile('rolling', q2 - q + 0.9, 0.62, 0.3, hi=1500); a.add(x * env(len(x), [(0, 0), (0.6, 0.5), (q1 - q, 0.7), (q2 - q, 1.0), (q2 - q + 0.9, 0)]), q, 0.75); a.add(X('thud2', 0.6), q, 0.6); a.add(X('chaindrop', 0.7), q + 0.1, 0.4)
    feet(q1, q2, 0.2, 2, 0.22, 1); a.add(X('crash', 0.75), q2 - 0.02, 0.8); a.add(X('crack2', 0.6), q2 + 0.03, 0.6); s0, s1 = EV['slide']; x = tile('paper', s1 - s0, 1.0, 0.3); a.add(x * env(len(x), [(0, 0.3), (0.3, 1), (s1 - s0, 1)]), s0, 0.75); a.add(X('whoosh', 0.8), s0 + 0.1, 0.4); a.add(X('whoosh', 1.0), s0 + 1.4, 0.35); t = EV['landing']; [a.add(X('mattress', 1.1 - 0.13 * i), t + 0.05 + i * 0.22, 0.7) or a.add(X('paper', 1.2, 0.3 * i, 1.0, 0.4), t + 0.05 + i * 0.22, 0.45) for i in range(3)]
    creak(shot('where the crew used to sleep'), EV['cut'] - 1, 2.3, 0.4, 0.7); feet(shot('where the crew used to sleep') + 0.3, shot('with his name above it'), 0.6, 2, 0.12, 1); strain(shot('a bit short for me') + 0.5, shot('a bit short for me') + 2.0, 0.35, 0.8); a.add(X('boomfar', 0.7), shot('his own name') + 0.02, 0.5); ghost(shot('his own name') + 0.1, 0.35, 1.5)
    # --- act 3
    c = EV['cut']; a.add(X('draw', 1.2, 0.15, 0.5, 0.2), c - 0.42, 0.35); a.add(X('swish'), c - 0.05, 0.7); a.add(X('twang', 0.9), c + 0.02, 0.5); a.add(X('mattress', 0.8), EV['thump'], 0.7); a.add(X('thud2', 0.9), EV['thump'], 0.5); feet(shot('from black to blue') + 0.4, EV['door'] - 0.3, 0.5, 2, 0.15, 1); [arm(shot('past the pointing men') + 0.5 + i * 0.9, 0.24) for i in range(4)]
    a.add(X('olddoor', 0.75, 0, 3.4, 0.8), EV['door'] - 0.1, 0.55); feet(shot('he is not at home') - 0.2, shot('he is not at home') + 1.4, 0.45, 2, 0.13, 1); creak(shot('very nice circles'), EV['candles'][0], 3.2, 0.3, 0.55); a.add(X('scrape2', 1.3, 0, 0.9), shot('over and over'), 0.14); letters(w('c4', 'course') - 0.2, 0.2, 1.1, 0.8)
    for i, t in enumerate(EV['candles']): a.add(X('ignite', 1.3 - 0.12 * i), t, 0.6)
    ghost(S('c6') - 0.5, 0.45, 2.4); a.add(X('strain', 0.6, 0.5, 1.6, 0.5), S('c7') - 0.3, 0.5); a.add(X('step3', 0.55, hi=1400), S('c7') + 0.8, 0.5); a.add(X('step1', 0.55, hi=1400), S('c7') + 1.7, 0.5); ghost(shot('he walks through the table') + 0.1, 0.55, 2.0); a.add(X('poof', 1.1), shot('the last one turned to dust') + 1.6, 0.4)
    t = EV['sweep']; a.add(X('whoosh2', 0.9), t - 0.1, 0.35); a.add(X('paper', 0.9, 0, 1.6, 0.6), t, 0.6); a.add(X('clay2', 0.9), t + 0.35, 0.35); a.add(X('jarroll', 1.2), t + 0.6, 0.3); a.add(X('boomfar', 0.7), w('c11', 'mine'), 0.45); ghost(shot('he is mine') + 0.3, 0.4, 2.0); t = EV['chair']; a.add(X('grunt', 1.0), t - 0.55, 0.3); a.add(X('whoosh', 0.8), t - 0.35, 0.5); ghost(t, 0.6, 0.9); a.add(X('crash', 1.2, 0, 1.4, 0.5), t + 0.35, 0.6); a.add(X('crack2', 0.8), t + 0.36, 0.5); a.add(X('clay', 0.9), t + 0.75, 0.25)
    feet(*EV['stairs'], 0.19, 2, 0.24, 1); feet(*EV['runDeck'], 0.19, 2, 0.24, 1); ghost(shot('he comes through the wall') + 0.1, 0.6, 1.8); a.add(X('boomfar', 0.9), shot('he comes through the wall') + 0.15, 0.4); a.add(X('twang', 0.6), shot('into the ropes') + 0.1, 0.4)
    # --- act 4
    V0, V1 = shot('into the ropes'), shot('above the clouds'); strain(V0 + 0.3, V1, 0.2, 0.75); [a.add(X(('plank1', 'plank2')[i % 2], 1.2), t, 0.16) for i, t in enumerate(np.arange(V0 + 0.4, V1, 0.47))]; a.add(X('sails', 0.9, 0, 6, 1.5), V1 - 0.5, 0.22); a.add(X('sails', 1.0, 2, 5, 1.5), shot('I am sitting on this ship'), 0.22); a.add(X('mattress', 0.9), shot('I am sitting on this ship') + 0.05, 0.3); creak(V1, shot('a ship in the sky'), 2.2, 0.3, 0.8)
    t = shot('a phantom ship all aglow'); ghost(t - 0.2, 0.5, 2.8); a.add(X('bell', 0.4), t + 0.3, 0.16); a.add(X('slam', 0.9, hi=2500), shot('it is in the book') + 0.05, 0.25); letters(shot('it is in the book') + 0.4, 0.25, 1.0, 0.9); strain(shot('the man who saw it first') + 0.4, w('d6', 'and') - 0.2, 0.22, 1.0); a.add(X('whoosh', 0.6), w('d6', 'fell') - 0.15, 0.4); a.add(X('flap', 0.8), w('d6', 'fell') + 0.3, 0.3); a.add(X('flap', 0.9), w('d6', 'fell') + 0.7, 0.22)
    t, g, n = EV['slip'], EV['grab'], EV['snap']; a.add(X('scrape', 1.2, 0, 0.5), t, 0.5); a.add(X('plank1', 0.7), t, 0.7); a.add(X('gasp', 0.8), t + 0.25, 0.4); a.add(X('whoosh', 0.9), t + 0.2, 0.5); a.add(X('punch', 1.2), g, 0.6); a.add(X('strain', 0.9, 0, 1.0), g + 0.05, 0.5); strain(shot('give me your hand') + 0.6, n, 0.36, 0.95); [a.add(X('crack1', 1.3), n - q, 0.35 + 0.1 * i) for i, q in enumerate((1.5, 0.9, 0.45))]
    a.add(X('twang', 0.65), n, 1.0); a.add(X('crack1', 0.8), n, 0.8); t0, t1 = EV['swing']; a.add(X('whoosh', 0.55), t0, 0.7); a.add(X('gale', 1.3, 0, 1.9, 0.4), t0, 0.5); t = EV['land']; [a.add(X('mattress', 1.0 - 0.15 * i), t + i * 0.16, 0.7) or a.add(X('thud2', 1.1 - 0.15 * i), t + i * 0.16, 0.6) for i in range(3)]; t = w('d10', 'flew'); a.add(X('flap', 1.2), t, 0.5); a.add(X('paper', 1.3, 0.2, 0.9, 0.4), t + 0.1, 0.35); a.add(X('flap', 1.3), t + 0.5, 0.35); a.add(X('whoosh2', 1.1), w('d10', 'over'), 0.25)
    ghost(EV['give'] - 0.5, 0.4, 2.0); letters(EV['give'], 0.3, 1.3, 0.5); arm(w('d12', 'lifted'), 0.4); ghost(shot('he lifts one arm'), 0.3, 2.2)
    # --- act 5
    t = shot('the ship puts its nose down'); a.add(X('bigdoor', 0.55, 0.2, 3.6, 1.0), t - 0.1, 0.8); a.add(X('rumble', 0.9, 0, 6.0, 2.0), t + 0.3, 0.6); x = tile('gale', EV['splash'] - t - 0.6, 1.25, 0.5); a.add(x * env(len(x), [(0, 0), (len(x) / SR - 0.2, 1), (len(x) / SR, 0)]), t + 0.6, 0.8)
    for i, t in enumerate(EV['bolts5']): thunder(t, (0.75, 0.6, 0.55, 0.6, 0.6, 0.9, 0.8, 0.4, 0.45)[i % 9], (1, 2, 3)[i % 3], 0.1)
    t = EV['splash']; a.add(X('splash', 0.5), t, 1.1); a.add(X('splash', 0.7), t + 0.15, 0.9); a.add(X('crash', 0.7, lo=30, hi=1800), t, 0.7); a.add(X('splash', 0.8), t + 0.9, 0.5); r0, r1 = EV['ropeDown']; a.add(X('zip', 0.6), r0, 0.5); a.add(X('zip', 0.55), r0 + 0.6, 0.45); a.add(X('mattress', 0.8), r1, 0.7); a.add(X('splash2', 0.9), r1, 0.5)
    ST0, ST1 = shot('back to the sky, please'), shot('he turns the wheel'); t = ST0 + 1.4
    while t < ST1 - 6: a.add(X('splash', r.uniform(0.55, 0.8)), t, r.uniform(0.22, 0.4)); t += r.uniform(4.5, 7.5)
    creak(ST0, ST1 - 4, 2.8, 0.42, 0.6); a.add(X('step3', 0.55, hi=1600), S('e3') - 0.6, 0.5); a.add(X('step1', 0.55, hi=1600), S('e3') - 0.1, 0.5); a.add(X('draw'), EV['draw'], 0.7); jump(shot('he jumps down'), shot('he jumps down') + 0.6, 0.5); a.add(X('draw', 0.85), shot('he jumps down') + 0.5, 0.4)
    for i, t in enumerate(EV['clash']): a.add(X('swish', 0.9 + 0.08 * i), t - 0.17, 0.45); a.add(X('clash%d' % (i % 5 + 1), 0.95), t, 0.85); a.add(X('clash%d' % ((i + 2) % 5 + 1), 0.7), t, 0.35)
    feet(EV['clash'][0], S('e4b') - 0.3, 0.33, 2, 0.16); feet(E('e4c') + 0.2, EV['through'], 0.33, 2, 0.16); a.add(X('scrape', 1.5, 0, 1.0, 0.4), S('e4b') - 0.15, 0.22); a.add(X('scrape', 1.3, 0, 1.2, 0.5), E('e4b') + 0.05, 0.18); t = EV['through']; a.add(X('swish', 0.7), t - 0.1, 0.7); ghost(t, 0.7, 1.8); feet(t + 0.3, t + 0.9, 0.2, 1, 0.2); [arm(shot('pointing at us again') + 0.4 + i * 0.35, 0.34) for i in range(6)]
    letters(shot('in the light of the storm') + 0.3, 0.3, 1.1, 0.8); feet(shot('he walks between the swords'), shot('this letter is for you') + 0.2, 0.55, 1, 0.2); ghost(shot('he takes it') + 0.2, 0.35, 2.0); letters(shot('he takes it') + 0.6, 0.28, 1.2, 0.6); [a.add(X('mattress', 1.1 - 0.05 * i), shot('too afraid to give it to him') + 0.5 + i * 0.22, 0.2) for i in range(5)]; letters(S('e11') - 0.8, 0.35, 1.0, 1.0)
    t = EV['swordDrop']; a.add(X('clash2', 0.8), t, 0.6); a.add(X('clash4', 0.9), t + 0.25, 0.35); a.add(X('clash5', 1.0), t + 0.42, 0.2); W = shot('he turns the wheel'); [a.add(X('plank2', 0.8), W + 0.2 + i * 0.28, 0.3) for i in range(5)]; a.add(X('bigdoor', 0.7, 0.2, 2.6, 0.8), W, 0.45); a.add(X('sails', 0.9, 0, 4, 1.5), shot('into the morning'), 0.35); [a.add(X('gull', q), t, 0.16) for t, q in ((shot('into the morning') + 0.8, 1.0), (shot('into the morning') + 1.3, 0.93), (shot('nobody says anything') + 0.7, 1.05))]
    for i, t in enumerate(EV['dissolve']): a.add(glint((86 + i, 90 + i, 93 + i, 98 + i), 0.07), t, 0.12); a.add(X('poof', 1.6), t + 0.1, 0.2)
    b0, b1 = EV['runBow']; feet(b0, b1, 0.18, 2, 0.26, 1); s0, s1 = EV['sailSlide']; a.add(X('whoosh', 0.7), b1 - 0.05, 0.6); a.add(X('gasp', 1.0), b1 + 0.2, 0.3); x = tile('sails', s1 - s0, 1.3, 0.2); a.add(x * env(len(x), [(0, 0.4), (0.2, 1), (s1 - s0, 1)]), s0, 0.7); a.add(X('zip', 0.5), s0, 0.5); t = EV['landK']; [a.add(X('mattress', 1.05 - 0.13 * i), t + i * 0.17, 0.75) or a.add(X('thud2', 1.1 - 0.15 * i), t + i * 0.17, 0.6) for i in range(3)]
    # --- the end
    creak(shot('best slide of my whole life'), shot('many real ships were lost'), 2.6, 0.22, 0.9); a.add(X('gull', 0.95), shot('is there a real one') + 1.0, 0.15); a.add(X('boomfar', 0.6), shot('many real ships were lost') + 0.2, 0.4); [a.add(X('drip2', 0.5 + 0.06 * i), shot('many real ships were lost') + 0.6 + i * 0.6, 0.2) for i in range(6)]; ghost(shot('would you have taken it') + 0.2, 0.3, 2.0); letters(w('f2', 'letter') - 0.3, 0.25, 1.2, 0.6)
    letters(S('f4') - 0.3, 0.35, 1.3, 0.6); creak(shot('what is in your pocket'), EV['dive'], 2.6, 0.22, 0.9); a.add(X('squelch', 0.8), S('f3') + 1.2, 0.2); d = EV['dive']; a.add(X('splash', 0.6), d - 0.05, 0.9); a.add(X('boomfar', 0.55), d + 0.5, 0.55); a.add(lp(roar(1.0, 380, 4.5), 380), d + 2.6, 0.75, 'deep'); [a.add(X('thud2', 0.6, hi=900), d + 4.4 + i * 0.28, 0.35, 'deep') for i in range(5)]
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
    if CFG.get('estimate') and not os.environ.get('PREVIEW'): sys.exit(f"build/ep22/timeline.json has estimated lines ({CFG['estimate']}): run ep22_timing.py on the takes first (PREVIEW=1 to go on)")
    from concurrent.futures import ProcessPoolExecutor
    with ProcessPoolExecutor(int(os.environ.get('MIXW', 3)), max_tasks_per_child=1, mp_context=__import__('multiprocessing').get_context('spawn')) as ex: a, b, c = ex.submit(voices), ex.submit(score), ex.submit(fx); (vo, act), mus, (ev, beds) = a.result(), b.result(), c.result()  # side by side
    G_FX, G_MUS = float(os.environ.get('G_FX', 0.8)), float(os.environ.get('G_MUS', 1.15))
    te = np.arange(mus.shape[1]) / SR; mus = mus * np.interp(te, [CFG['lines'][-1]['at'] + CFG['lines'][-1]['dur'], EV['dive'] + 0.4], [1.0, 2.0])  # nobody talks any more: the last picture belongs to the music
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
