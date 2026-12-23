#!/usr/bin/env python3
"""Short "In This Town: One Shadow": soundtrack. Every cue sits on the voice timeline (build/epshadow/timeline.json and
film/js/epshadow/timing.js from audio/epshadow_timing.py), the same numbers the picture uses.

Voice (LOCKED, audio/voices/cast.json): the narrator, dry and close; nobody else speaks.
The music is ONE lullaby (the brothers' tune, F major) on a felt piano, told the way the story is told: bare and a little
eerie at first, a plucked chase version under the three near misses, warm and proud on the walk home, and then it STOPS
dead on "The shadow didn't." It comes back note by note while the clues fall into place, opens up with strings on "But his
shadow could.", goes out with the sun, and ends on the last four notes, with a small bell when the little shadow waves.
Sound stays calm: nothing panned or moving, no swells that roll, one steady quiet bed per place.
Usage: cbenv python audio/epshadow_timing.py && python3 audio/epshadow_audio.py"""
import json, os, subprocess, sys, wave
os.environ['EP'] = 'shadow'
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from scipy import signal
import build_audio as B
from build_audio import (SR, N, DUR, CFG, BUILD, ROOT, Bus, rng, t_axis, lp, hp, bp, noise, pink, brown, env, norm,
                         strings, bell, celesta, boom, taiko, thump, whoosh, creak, ffmpeg_to_48k, reverb_ir, wet)
from ep5_audio import hz, crackle
from ep7_audio import pluck, pluck_bass, knock, scrape, CAST
from ep8_audio import kick, snare, wood, slide, lay, squeak
from ep9_audio import crack, music_box
from ep15_audio import meow
os.environ['EP'] = 'shadow'

NARR_FX = CAST['narrator']['fx']
LINES = {L['id']: L for L in CFG['lines']}
def S(i, f=0.0): return LINES[i]['at'] + f * LINES[i]['dur']
def E(i, o=0.0): return LINES[i]['at'] + LINES[i]['dur'] + o
WT = json.loads(subprocess.run(['node', '-e', "import('./film/js/epshadow/timing.js').then(m => console.log(JSON.stringify(m.WT)))"],
                               cwd=ROOT, capture_output=True, text=True, check=True).stdout)
def Wd(i, k, end=False): w = WT[i][min(k, len(WT[i]) - 1)]; return w[2] if end else w[1]
# the same moments as in shots.js
TC = Wd('a2', 6, True) + 0.16       # the piano hits the pavement
TP = Wd('b2', 6, True) + 0.3       # the truck is level with them
TD = E('c2', 0.06)       # the donut lands
CR = S('k1') + 0.12             # the bridge cracks
PU = S('k2') + 0.35             # the push
GONE = S('h2', 0.62)            # the old man goes
STOP = E('t3', 0.12)            # the cut to the shadow that doesn't wave
ONE = Wd('h4', 2) - 0.06        # ONE SHADOW
RUN = max(S('h8') + 0.75, Wd('h8', 5) - 0.1)
WAVE = S('e4') + LINES['e4']['dur'] + 0.5  # the small shadow waves


# ------------------------------------------------------------------ instruments
def felt(f, dur=2.6, v=1.0):  # an upright piano with the felt down: a soft hammer, two strings a hair apart, a dark warm tone
    n = int(dur * SR); t = t_axis(n); out = np.zeros(n); base = 0.75 + 0.5 * (f / 440) ** 0.7
    for k in range(1, 9):
        fk = f * k * np.sqrt(1 + 0.0004 * k * k)
        if fk > 9000: break
        a = k ** -1.75 * (0.75 + 0.25 * v) ** (k - 1)
        for d, g in ((-0.0006, 0.6), (0.0007, 0.4)):
            out += a * g * np.sin(2 * np.pi * fk * (1 + d) * t + k) * (0.75 * np.exp(-t * base * (1 + 0.55 * k)) + 0.25 * np.exp(-t * base * 0.45 * (1 + 0.3 * k)))
    out *= np.minimum(1, t / 0.006)
    h = int(0.05 * SR); out[:h] += lp(noise(h), 700) * np.exp(-t_axis(h) * 90) * 0.12
    r = int(min(0.25, dur * 0.3) * SR); out[-r:] *= np.linspace(1, 0, r) ** 1.5
    return out * v

def pizz(f, dur=0.35): return pluck(f, max(dur, 0.25)) * np.exp(-t_axis(int(max(dur, 0.25) * SR)) * 4)

# the brothers' tune: eight bars of four, (midi, beats)
TUNE = [(69, 1), (72, 1), (77, 2), (76, 1), (74, 1), (69, 2), (70, 1), (74, 1), (77, 1.5), (76, .5), (74, 1), (72, 1), (67, 2),
        (69, 1), (72, 1), (81, 2), (79, 1), (77, 1), (74, 2), (70, 1), (74, 1), (72, 1), (70, 1), (69, 1), (67, 1), (65, 2)]
HARM = [(53, 60, 65, 69), (50, 57, 62, 65), (46, 53, 58, 62), (48, 55, 60, 64), (53, 60, 65, 69), (50, 57, 62, 65), (46, 53, 58, 62), (48, 55, 60, 64)]
MIN = [(50, 57, 62, 65), (46, 53, 58, 62), (43, 50, 55, 58), (45, 52, 57, 61)]  # the same tune's shadow: D minor

def fit(t0, t1, bars, target):  # the beat that makes `bars` bars fill t0..t1 (or how many bars, for a target beat)
    n = bars or max(1, round((t1 - t0) / (4 * target))); return n, (t1 - t0) / (4 * n)

def lullaby(m, t0, bars, beat, gain, start=0, inst=felt, arp=True, left=0.55, oct_=0, human=0.012, last_long=True):
    """bars of the tune from bar `start`; the left hand rolls the chord in quarters (arp) or holds the root"""
    t, pos = 0.0, 0.0
    for k, l in TUNE:
        if start * 4 <= pos < (start + bars) * 4:
            at = t0 + (pos - start * 4) * beat + rng.uniform(-human, human)
            m.add(inst(hz(k + oct_), max(1.6, l * beat * 2.2), 0.8 + 0.2 * rng.random()) if inst is felt else inst(hz(k + oct_), max(0.8, l * beat * 1.6)), at, gain)
        pos += l
    for b in range(bars):
        c = HARM[(start + b) % 8]; tb = t0 + b * 4 * beat
        if arp:
            for j, i in enumerate((0, 1, 2, 1)): m.add(felt(hz(c[i]), beat * 3.2, 0.7), tb + j * beat + rng.uniform(-human, human), gain * left * (1.15 if j == 0 else 0.8))
        else: m.add(felt(hz(c[0]), beat * 5, 0.7), tb, gain * left)

def bow(m, t0, t1, notes, gain, att=0.8, rel=0.8, bright=1300):  # held strings
    m.add(strings([hz(k) for k in notes], t1 - t0, att=min(att, (t1 - t0) * 0.45), rel=min(rel, (t1 - t0) * 0.45), bright=bright), t0, gain)

CH = [(62, 1), (0, .5), (62, .5), (65, 1), (69, 1), (67, 1), (65, 1), (64, 1), (0, 1), (62, 1), (0, .5), (62, .5), (65, 1), (70, 1), (69, 2), (0, 2)]
CB = [38, 45, 38, 45, 34, 41, 33, 45]
def chase(m, t0, t1, e8, gain, up=0):  # plucks tiptoeing, a woodblock clock and a soft kick
    t, i = t0, 0
    while t < t1 - 0.02:
        k, l = CH[i % len(CH)]
        if k: m.add(pizz(hz(k + up), l * e8 * 1.7), t, gain); m.add(music_box(hz(k + 12 + up), 0.5), t, gain * 0.35)
        t += l * e8; i += 1
    t, j = t0, 0
    while t < t1 - 0.02:
        m.add(pluck_bass(hz(CB[j % 8] + up), e8 * 1.9), t, gain * 1.5); m.add(kick(), t, gain * 1.2)
        m.add(wood(980), t + e8, gain * 0.45); t += 2 * e8; j += 1


def score():
    m = Bus(); P = Bus()  # P: the piano and strings, with a little warm air round them
    # the rule: single low notes, a cold thin pad; the tune's first bar, unfinished; the old man goes up in four bells
    bow(P, 0.0, S('h2'), (50, 57, 62), 0.10, att=1.2, bright=900)
    for i, k in enumerate((62, 65, 69)): P.add(felt(hz(k), 2.6), 0.1 + i * 0.62, 0.15)
    P.add(felt(hz(38), 4, 0.9), 0.1, 0.15); P.add(felt(hz(61), 2.6), S('h1', 0.62), 0.13); P.add(felt(hz(45), 3), S('h1', 0.62), 0.14)
    bow(P, S('h2'), S('h3') - 0.1, (46, 53, 58, 62), 0.11, att=0.6, bright=1100)
    for i, k in enumerate((74, 72, 70)): P.add(felt(hz(k), 2.4), S('h2', 0.05 + 0.17 * i), 0.13)
    for i, k in enumerate((77, 81, 84, 89)): P.add(celesta(hz(k), 2.0), GONE + i * 0.09, 0.05)
    # one morning: the tune, in the sun, until ONE SHADOW
    n, b = fit(S('h3') - 0.05, ONE, None, 0.62); lullaby(P, S('h3') - 0.05, min(n, 4), b, 0.13)
    # the count: one low note under each fact
    m.add(boom(2.6, 41), ONE, 0.26); P.add(felt(hz(38), 4), ONE, 0.2); P.add(felt(hz(61), 3), ONE, 0.09)
    bow(P, ONE + 0.2, S('h7') - 0.05, (50, 57), 0.09, bright=700)
    for t, k in ((S('h5'), 65), (Wd('h5', 3), 69), (S('h6'), 62), (S('h6', 0.55), 61)): P.add(felt(hz(k), 2.6), t, 0.12); P.add(felt(hz(k - 12), 2.6), t, 0.08)
    n, b = fit(S('h7') - 0.05, S('h8') - 0.05, 1, None); bow(P, S('h7') - 0.05, S('h8') + 0.4, (46, 53, 58, 62, 65), 0.15, att=0.5, bright=1500)
    for i, k in enumerate((74, 72, 70, 69)): P.add(felt(hz(k), 2.6), S('h7') - 0.05 + i * b, 0.15)
    # and I ran: the chase, with a hole in it at every hit
    e8 = 0.215
    m.add(snare(0.5), RUN - 0.12, 0.05)
    chase(m, RUN, TC - 0.45, e8, 0.06)
    chase(m, S('b1') - 0.05, TP - 0.35, e8, 0.062, up=2)
    chase(m, S('c1') - 0.05, Wd('c2', 4, True) + 0.05, e8, 0.064, up=4)
    # three times I saved his life: the tune, warm and proud
    t0, t1 = S('m1') - 0.1, S('t1') - 0.25; n, b = fit(t0, t1, 4, None)
    lullaby(P, t0, 4, b, 0.13)
    for i in range(4): bow(P, t0 + i * 4 * b, t0 + (i + 1) * 4 * b + 0.3, [k + 12 if j else k for j, k in enumerate(HARM[i][:3])], 0.10, att=0.35, rel=0.5, bright=1700)
    # the bridge: slower, only the right hand and held chords, up to the wave... and nothing
    t0, t1 = S('t1') - 0.25, STOP; n, b = fit(t0, t1, 4, None)
    lullaby(P, t0, 4, b, 0.12, start=4, arp=False)
    for i in range(4): bow(P, t0 + i * 4 * b, min(t1, t0 + (i + 1) * 4 * b + 0.2), HARM[4 + i][:3], 0.075, att=0.5, rel=0.4, bright=1000)
    cut = int(STOP * SR)
    for x in (P.x, m.x): f = int(0.05 * SR); x[:, cut - f:cut] *= np.linspace(1, 0, f); x[:, cut:] = 0  # it STOPS
    m.add(boom(3.0, 36), E('t4', 0.02), 0.34)
    # the clues: one more note each time, over a pad that climbs
    P.add(felt(hz(38), 4), S('r1') - 0.05, 0.13)
    seq = ['r1', 'r2', 'r3', 'r4', 'r5', 'r6', 'r7']; pads = [(50, 57), (50, 57, 62), (46, 53, 62), (46, 58, 62, 65), (43, 55, 62, 65), (48, 55, 60, 64), (53, 60, 65, 69)]
    for i, s in enumerate(seq):
        t1 = S(seq[i + 1]) if i < 6 else S('k1') - 0.1
        bow(P, S(s) - 0.1, t1 + 0.25, pads[i], 0.075 + 0.012 * i, att=0.4, rel=0.4, bright=800 + 170 * i)
    notes = [(S('r1'), 69), (S('r1', 0.55), 72), (S('r2'), 77), (S('r3'), 76), (S('r3', 0.4), 74), (S('r3', 0.75), 69), (S('r4'), 70), (S('r4', 0.5), 74), (S('r5'), 77), (S('r5', 0.45), 76),
             (S('r5', 0.8), 74), (S('r6'), 72), (S('r6', 0.55), 67)]
    for t, k in notes: P.add(felt(hz(k), 2.8), t - 0.03, 0.15); P.add(felt(hz(k - 12), 2.8, 0.7), t - 0.03, 0.06)
    b = (S('k1') - 0.15 - S('r7')) / 6.0
    for i, (k, c) in enumerate(((69, 53), (72, 60), (81, 65), (None, 60), (79, 58), (77, 65))):
        if k: P.add(felt(hz(k), 3.0), S('r7') + i * b, 0.17); P.add(felt(hz(k - 12), 3.0, 0.7), S('r7') + i * b, 0.07)
        P.add(felt(hz(c), 2.6, 0.7), S('r7') + i * b, 0.09)
    # the crack: everything drops to a tremble
    for x in (P.x, m.x): i0, f = int(CR * SR), int(0.06 * SR); x[:, i0 - f:i0] *= np.linspace(1, 0, f); x[:, i0:] = 0
    m.add(taiko(2.0, 48), CR, 0.3)
    m.add(strings([hz(k) for k in (38, 50, 57, 58)], S('k3') - CR + 0.2, att=0.3, rel=1.4, bright=1300, trem=7), CR, 0.15)
    m.add(taiko(2.0, 55), PU, 0.32); m.add(taiko(1.6, 52), PU + 0.45, 0.2)
    P.add(felt(hz(62), 3), Wd('k2', 7), 0.13); P.add(felt(hz(65), 3), Wd('k2', 10), 0.13); P.add(felt(hz(61), 3), Wd('k2', 13), 0.13)
    bow(P, S('k3') - 0.15, S('k4') + 0.1, (57, 64, 69), 0.09, att=0.5, rel=0.3, bright=1100); P.add(felt(hz(64), 3), S('k3'), 0.12); P.add(felt(hz(57), 3), S('k3', 0.6), 0.12)
    # but his shadow could: the whole tune, both hands, the strings
    t0 = Wd('k4', 2) - 0.05; t1 = S('k6') - 0.15; n, b = fit(t0, t1, 2, None)
    if b > 1.0: n, b = fit(t0, t1, 3, None)
    lullaby(P, t0, n, b, 0.18, start=4); lullaby(P, t0, n, b, 0.05, start=4, inst=celesta, arp=False, left=0, oct_=12)
    for i in range(n):
        c = HARM[4 + i]; bow(P, t0 + i * 4 * b, t0 + (i + 1) * 4 * b + 0.35, (c[0], c[1], c[2] + 12, c[3] + 12), 0.24, att=0.5 if i else 0.7, rel=0.6, bright=2400)
    m.add(taiko(2.4, 44), t0, 0.16)
    # and the sun went down: the last bar, slower and slower, one held note, dark
    d = S('e1') - 0.55 - S('k6'); bow(P, S('k6') - 0.15, S('k6') + min(d, 2.9), (46, 53, 58, 62), 0.16, att=0.4, rel=1.6, bright=1300)
    for i, (k, x) in enumerate(((70, 0.0), (69, 0.42), (67, 0.95), (64, 1.65))): P.add(felt(hz(k), 3.4 - x * 0.5, 0.85 - 0.12 * i), S('k6') + x, 0.14)
    # I'm thirty now: the tune again, plain, as if nothing happened
    t0, t1 = S('e1') - 0.25, S('e4') - 0.25; n, b = fit(t0, t1, 4, None)
    lullaby(P, t0, 4, b, 0.13)
    for i in range(2, 4): bow(P, t0 + i * 4 * b, t0 + (i + 1) * 4 * b + 0.3, HARM[i][:3], 0.08, att=0.8, rel=0.5, bright=1200)
    # it's still holding his hand: the last bar, home; and a small bell for the wave
    t0 = S('e4') - 0.25; b = max(0.42, LINES['e4']['dur'] / 4.4)
    bow(P, t0, DUR - 0.15, (53, 60, 65, 69), 0.17, att=0.9, rel=1.4, bright=1700)
    for i, (k, c) in enumerate(((69, 53), (72, 60), (81, 65), (77, 69))): P.add(felt(hz(k), 4.0), t0 + 0.2 + i * b, 0.17); P.add(felt(hz(c), 4.0, 0.7), t0 + 0.2 + i * b, 0.09)
    for i, k in enumerate((84, 89, 93)): P.add(celesta(hz(k), 2.0), WAVE + i * 0.16, 0.05)
    air = reverb_ir(1.5, 0.012, 4200)
    return m.x + wet(P.x, air, 0.16)


# ------------------------------------------------------------------ sound effects (all centred, single events)
def tone(pts, dur, h=(1, .5, .3, .2)):
    n = int(dur * SR); t = t_axis(n); xs, ys = zip(*pts); ph = 2 * np.pi * np.cumsum(np.interp(t, xs, ys)) / SR
    return sum(a * np.sin((i + 1) * ph) for i, a in enumerate(h))
def bird():  # one short two-note chirp
    d = 0.09; k = int(d * SR); t = t_axis(k); f = 2600 + 900 * rng.random(); one = lambda q: np.sin(2 * np.pi * np.cumsum(f * q * (1 + 0.22 * np.sin(np.pi * t / d))) / SR) * np.sin(np.pi * t / d)
    return lay(one(1.0), (one(1.18) * 0.8, 0.13))
def bed(a, t0, t1, kind, gain):  # one steady quiet bed (no swells, no movement)
    n = int((t1 - t0) * SR); f = min(0.5, (t1 - t0) / 4); e = env(n, [(0, 0), (f, 1), (t1 - t0 - f, 1), (t1 - t0, 0)])
    x = {'town': lambda: bp(pink(n), 200, 900), 'water': lambda: bp(pink(n), 250, 1500) * 0.8 + lp(brown(n), 160) * 0.5}[kind]()
    a.add(norm(x) * e, t0, gain)
def splash(size=1.0):  # a plank into the river
    n = int(1.2 * SR); t = t_axis(n); return lay(thump(75, 0.4) * size, bp(noise(n), 500, 5000) * np.exp(-t * 4) * 0.8)
def step(f=150): return lay(thump(f, 0.12) * 0.7, bp(noise(int(0.05 * SR)), 900, 3500) * np.exp(-t_axis(int(0.05 * SR)) * 70) * 0.4)
def walk(a, t0, t1, every, gain, f=150):
    t, i = t0, 0
    while t < t1: a.add(step(f * (1 if i % 2 else 1.12)), t, gain * (0.85 + 0.3 * rng.random())); t += every * (1 + 0.04 * rng.uniform(-1, 1)); i += 1
def quack():
    n = int(0.17 * SR); t = t_axis(n); src = signal.sawtooth(2 * np.pi * np.cumsum(330 - 260 * t) / SR)
    return (bp(src, 900, 1500) * 1.2 + bp(src, 2300, 3000) * 0.5) * env(n, [(0, 0), (0.015, 1), (0.1, 0.8), (0.17, 0)])
def horn(dur=0.32): return lp(tone([(0, 370), (dur, 366)], dur, (1, .7, .6, .5, .3)) + tone([(0, 466), (dur, 462)], dur, (1, .7, .6, .5, .3)), 2600) * env(int(dur * SR), [(0, 0), (0.02, 1), (dur - 0.04, 1), (dur, 0)]) * 0.35
def velcro(dur=0.5):
    n = int(dur * SR); t = t_axis(n); g = (rng.random(n) < 0.02 + 0.03 * t / dur) * noise(n); return norm(bp(g, 1200, 7500) * 2 + bp(noise(n), 1800, 7000) * 0.12 * (0.6 + 0.4 * signal.square(2 * np.pi * 62 * t))) * env(n, [(0, 0), (0.03, 0.7), (dur - 0.05, 1), (dur, 0)])
def smash():  # a whole piano landing on the pavement: wood, iron frame, and every string at once
    p = np.zeros(int(4.0 * SR))
    for k in (29, 31, 36, 37, 42, 44, 49, 50, 55, 58, 61, 62, 67, 71, 75, 78): x = felt(hz(k), 3.8, 1.0); i = int(rng.random() * 0.05 * SR); p[i:i + len(x)] += x[:len(p) - i] * (0.6 + 0.6 * rng.random())
    return lay(p * 0.32, crack(1.0) * 1.1, thump(58, 0.6) * 1.8, lp(noise(int(0.9 * SR)), 1800) * np.exp(-t_axis(int(0.9 * SR)) * 7) * 0.9, (crackle(1.3, 26, 700, 5000) * 0.8, 0.12))
def shimmer(): return lay(*[(celesta(hz(k), 1.6), i * 0.05 + 0.02 * rng.random()) for i, k in enumerate((86, 89, 93, 96, 98))])
def back(dur=0.55):  # a soft breath backwards: into a memory
    n = int(dur * SR); return bp(noise(n), 500, 2600) * (t_axis(n) / dur) ** 3 * env(n, [(0, 1), (dur - 0.03, 1), (dur, 0)])

def fx():
    a = Bus()
    # beds: the quiet street by day, the river under the bridge
    bed(a, 0.0, S('t1') - 0.2, 'town', 0.018); bed(a, S('t1') - 0.2, STOP, 'water', 0.045); bed(a, S('r1') - 0.15, S('r7') - 0.2, 'town', 0.012)
    bed(a, S('r7') - 0.2, S('k6') + 1.6, 'water', 0.04); bed(a, S('e1') - 0.5, DUR, 'town', 0.016)
    for t in (S('h1', 0.2), S('h3', 0.1), S('h3', 0.7), S('h6', 0.6), S('m1', 0.5), S('m3', 0.3), S('e1'), S('e2', 0.55), S('e3', 0.25)): a.add(bird(), t, 0.02)
    # the old man: two steps, his shadow peels off, and at sundown he is gone
    walk(a, 0.05, 0.75, 0.42, 0.10, 130); n = int(1.5 * SR); a.add(hp(noise(n), 2200) * env(n, [(0, 0), (0.25, 1), (1.5, 0)]), 0.75, 0.018); a.add(back(0.7), 0.35, 0.05)
    a.add(shimmer(), GONE, 0.045); a.add(thump(210, 0.15), GONE + 0.52, 0.10)
    # the front door, the walk out
    a.add(knock(420) * 0.7, S('h3') - 0.1, 0.10); a.add(creak(0.7, 14, 30, 520), S('h3') - 0.05, 0.05); walk(a, S('h3') + 0.5, E('h3', 0.1), 0.44, 0.07); walk(a, S('h3') + 0.62, E('h3', 0.1), 0.3, 0.045, 210)
    # he grabs his hand, they run
    a.add(thump(260, 0.12), S('h8') + 0.42, 0.13); walk(a, RUN, S('a1') - 0.1, 0.19, 0.10); walk(a, RUN + 0.07, S('a1') - 0.1, 0.16, 0.06, 210)
    # the piano: the rope creaks and slips; the cat; the crash; one last key comes down on his head
    a.add(creak(1.4, 10, 26, 330), S('a1'), 0.09); a.add(squeak(), S('a1') + 0.55, 0.05); a.add(thump(90, 0.3), S('a1') + 0.62, 0.12)
    a.add(meow(0.55, 620), S('a2', 0.42), 0.055)
    a.add(slide([(0, 1500), (0.7, 420)], 0.7), TC - 0.7, 0.03); a.add(smash(), TC, 0.42)
    a.add(felt(hz(84), 1.6, 1.0), Wd('a2', 11) + 0.3, 0.22); a.add(knock(900), Wd('a2', 11) + 0.3, 0.09)
    # the ice cream truck: its little tune, the horn, wheels, past them, the scoop
    for i, k in enumerate((79, 76, 79, 76, 81, 79, 76, 72, 74, 77, 74, 71, 72)): a.add(music_box(hz(k + 5), 0.5), S('b1') - 0.05 + i * 0.17, 0.05)
    a.add(horn(), S('b1', 0.72), 0.13); a.add(horn(0.55), S('b1', 0.88), 0.14); a.add(horn(0.5), TP - 0.62, 0.12)
    n = int(1.5 * SR); t = t_axis(n) - 1.0; a.add(norm(lp(brown(n), 420) + bp(noise(n), 300, 2400) * 0.25) * np.exp(-np.abs(t) * np.where(t < 0, 5, 7)), TP - 1.0, 0.42)
    ts = TP + 0.62 + 0.32; a.add(lay(thump(190, 0.18), bp(noise(int(0.16 * SR)), 300, 1600) * np.exp(-t_axis(int(0.16 * SR)) * 30) * 0.8), ts, 0.24); a.add(squeak(), ts + 0.03, 0.04)
    # the donut: it groans on its hook, tips, falls, lands round them
    a.add(creak(1.6, 8, 24, 240), S('c1', 0.2), 0.10); a.add(knock(520), E('c1', -0.35), 0.09); a.add(slide([(0, 1250), (0.95, 300)], 0.95), TD - 0.95, 0.032)
    a.add(lay(thump(52, 0.7) * 1.6, boom(1.6, 50) * 0.6, lp(noise(int(0.6 * SR)), 700) * np.exp(-t_axis(int(0.6 * SR)) * 9) * 0.6, (thump(70, 0.4) * 0.6, 0.27)), TD, 0.42)
    for i in range(9): a.add(knock(2300 + 900 * rng.random()), TD + 0.12 + 0.07 * i + 0.05 * rng.random(), 0.022)
    # walking home
    walk(a, S('m1') - 0.1, S('t1') - 0.35, 0.47, 0.055); walk(a, S('m1') + 0.05, S('t1') - 0.35, 0.36, 0.035, 210)
    # the duck
    a.add(quack(), S('t2', 0.36), 0.07); a.add(quack(), S('t2', 0.36) + 0.24, 0.06)
    # the shadow didn't: his heart
    for i in range(3):
        for o, g in ((0, 1), (0.17, 0.7)): a.add(thump(58, 0.3), E('t4', 0.1) + i * 0.62 + o, 0.36 * g)
    # the memories: a breath into each; the crash far away; velcro instead of laces; the shade of the donut
    for s in ('r1', 'r3', 'r4', 'r5', 'r6'): a.add(back(), S(s) - 0.65, 0.04)
    a.add(lp(smash(), 600), Wd('r4', 4) - 0.1, 0.24); a.add(meow(0.45, 640), S('r4', 0.1), 0.03)
    a.add(velcro(), Wd('r5', 5, True) + 0.02, 0.075); a.add(creak(1.2, 8, 20, 240), S('r6', 0.2), 0.05)
    # the bridge
    a.add(crack(1.0), CR, 0.34); a.add(creak(1.1, 18, 46, 300), CR + 0.15, 0.13); a.add(crack(0.7), PU - 0.12, 0.26)
    a.add(lay(thump(120, 0.3), whoosh(0.35, 300, 1500) * 0.4), PU, 0.2)
    for i, d in enumerate((0.1, 0.28, 0.5, 0.74)): a.add(lay(knock(330 - 30 * i), thump(95, 0.25) * 0.7), PU + d, 0.13); a.add(splash(0.7), PU + d + 0.62, 0.055)
    a.add(step(110) * 1.4, PU + 0.55, 0.16); a.add(creak(0.9, 12, 22, 360), S('k3', 0.1), 0.05)
    # the shadow comes over the gap; the light goes
    a.add(back(1.0), Wd('k4', 2) - 0.8, 0.05); a.add(shimmer(), S('k5', 0.62), 0.02)
    # thirty: his steps
    walk(a, S('e1') - 0.35, E('e2', 0.05), 0.56, 0.055, 125)
    return a.x


def voices():
    vo = np.zeros((2, N)); act = np.zeros(N)
    for L in CFG['lines']:
        x = norm(ffmpeg_to_48k(os.path.join(BUILD, 'aud', L['id'] + '.wav'), NARR_FX), 1.0); i = int(round(L['at'] * SR))
        fr = 1024; r = np.sqrt((x[:len(x) // fr * fr].reshape(-1, fr) ** 2).mean(1)); x = x * (0.115 / np.sqrt((r[r > r.max() * 0.15] ** 2).mean()))  # every line equally loud (speech only, pauses left out)
        m = min(len(x), N - i); vo[:, i:i + m] += x[:m]; act[i:i + int((L['dur'] + 0.15) * SR)] = 1
    return vo, np.clip(signal.sosfiltfilt(B.sos('lowpass', 3), act), 0, 1)

def write(path, x):
    pcm = (np.clip(x.T, -1, 1) * 32767).astype(np.int16)
    w = wave.open(path, 'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes()); w.close()

if __name__ == '__main__':
    demo = '--demo' in sys.argv  # music and effects alone on the estimated times, to check them before the voices are done
    if CFG.get('estimate') and not demo: sys.exit('build/epshadow/timeline.json is an estimate: run epshadow_timing.py on the takes first')
    mus, amb = score(), fx()
    if demo:
        for nm, x in (('music', mus), ('fx', amb)): print(nm, 'peak', round(float(np.abs(x).max()), 3), 'rms', round(float(np.sqrt((x ** 2).mean())), 4)); write(os.path.join(BUILD, f'demo_{nm}.wav'), x)
        write(os.path.join(BUILD, 'demo.wav'), np.tanh(mus + amb)); sys.exit()
    vo, act = voices(); bed_ = mus * (1 - 0.2 * act) + amb * 0.95
    sc = B.sidechain(bed_, vo, act, margin_db=9); mix = np.tanh((vo + sc) * 1.1) / 1.1
    f = int(0.3 * SR); mix[:, -f:] *= np.linspace(1, 0, f)
    raw = os.path.join(BUILD, 'soundtrack_raw.wav'); write(raw, mix); write(os.path.join(BUILD, 'bed_only.wav'), sc); final = os.path.join(BUILD, 'soundtrack.wav')
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', raw, '-af', 'loudnorm=I=-14:TP=-1.5:LRA=11', '-ar', str(SR), final], check=True)
    db = lambda s: 20 * np.log10(np.sqrt((s ** 2).mean()) + 1e-9); worst = (99, '')
    for Ln in CFG['lines']:
        i = int(Ln['at'] * SR); j = i + int(min(1.5, Ln['dur']) * SR); worst = min(worst, (db(vo[:, i:j]) - db(sc[:, i:j]), Ln['id']))
    print('wrote', final, f"{mix.shape[1] / SR:.2f}s | worst voice-over-bed margin {worst[0]:.1f} dB ({worst[1]})")
