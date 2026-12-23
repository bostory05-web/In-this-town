#!/usr/bin/env python3
"""Short "In This Town: One Shadow": soundtrack. Every cue sits on the voice timeline (build/epshadow/timeline.json and
film/js/epshadow/timing.js from audio/epshadow_timing.py), the same numbers the picture uses.

Voice (LOCKED, audio/voices/cast.json): the narrator, dry and close; nobody else speaks.
The music is ONE lullaby (the brothers' tune, F major) on a felt piano, told the way the story is told: bare and a little
eerie at first, a plucked chase version under the three near misses, warm and proud on the walk home, and then it STOPS
dead on "The shadow didn't." It comes back note by note while the clues fall into place, opens up with strings on "But his
shadow could.", goes out with the sun, and ends on the last four notes, with a small bell when the little shadow waves.
Effects (version 2): one for everything that moves, loud and close, on their own track with little ducking (fx()). Sound stays calm:
nothing panned or moving, no swells that roll, one steady quiet bed per place.
Usage: cbenv python audio/epshadow_timing.py && python3 audio/epshadow_audio.py"""
import json, os, subprocess, sys, wave
EP = os.environ.get('EP') or 'shadow'; os.environ['EP'] = EP  # the other "In this town" Shorts use this file as their sound library (town_audio.py)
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
os.environ['EP'] = EP

NARR_FX = CAST['narrator']['fx']
LINES = {L['id']: L for L in CFG['lines']}
def S(i, f=0.0): return LINES[i]['at'] + f * LINES[i]['dur']
def E(i, o=0.0): return LINES[i]['at'] + LINES[i]['dur'] + o
WT = json.loads(subprocess.run(['node', '-e', "import('./film/js/ep%s/timing.js').then(m => console.log(JSON.stringify(m.WT)))" % EP],
                               cwd=ROOT, capture_output=True, text=True, check=True).stdout)
def Wd(i, k, end=False): w = WT[i][min(k, len(WT[i]) - 1)]; return w[2] if end else w[1]
# the same moments as in shots.js
if EP == 'shadow':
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

# ---- version 2 (Dec 2026: "the sound effects more and more volume so i can hear those"): one effect for everything that moves, on their own
# track. put() brings every sound to the same peak first, so all gains compare: .10 far, .2 near, .35 important, .6-1.0 a hit in its own gap.
def put(a, x, t, g):
    if t < 0: x = x[int(-t * SR):]; t = 0
    a.add(np.asarray(x, float) / (np.abs(x).max() + 1e-9), t, g)
def flat(x, k=2.5): return np.tanh(np.asarray(x, float) / (np.abs(x).max() + 1e-9) * k)  # denser: louder at the same peak
def bark(f=430):  # a small dog: the voice jumps up and falls, with breath in it
    d = 0.15; n = int(d * SR); t = t_axis(n); p = np.interp(t, (0, .025, .08, d), (f * .75, f * 1.55, f * 1.2, f * .6)); s = signal.sawtooth(2 * np.pi * np.cumsum(p) / SR) + noise(n) * .35
    return flat((bp(s, 550, 1300) * 1.3 + bp(s, 1700, 3000) * .6 + lp(s, 500) * .4) * env(n, [(0, 0), (.012, 1), (.07, .8), (d, 0)]), 2)
def flaps(k=9, dur=0.9):  # wings going up: quick soft beats, thinning out
    out = np.zeros(int((dur + .2) * SR))
    for i in range(k * 3):
        q = rng.random() ** 1.4; at = int(q * dur * SR); m = int((.035 + .02 * rng.random()) * SR); x = bp(noise(m), 350 + 500 * rng.random(), 3200) * np.hanning(m) * (1 - .75 * q); out[at:at + m] += x
    return flat(out, 2)
def coo():
    d = .34; n = int(d * SR); t = t_axis(n); f = 430 + 55 * np.sin(np.pi * t / d) + 14 * np.sin(2 * np.pi * 24 * t); return np.sin(2 * np.pi * np.cumsum(f) / SR) * env(n, [(0, 0), (.06, 1), (.24, .8), (d, 0)])
def bikebell():
    r = lambda: sum(g * np.sin(2 * np.pi * f * t_axis(int(.7 * SR))) * np.exp(-t_axis(int(.7 * SR)) * q) for f, g, q in ((2350, 1, 7), (3720, .5, 9), (5480, .25, 13))); return lay(r(), (r(), .09), (r() * .9, .26), (r() * .8, .35))
def gull():  # far birds crossing the sky
    d = .3; n = int(d * SR); t = t_axis(n); f = np.interp(t, (0, .06, .2, d), (1500, 2200, 1900, 1300)); return bp(signal.sawtooth(2 * np.pi * np.cumsum(f) / SR), 1300, 5000) * env(n, [(0, 0), (.04, 1), (.2, .7), (d, 0)])
def cricket(dur):  # steady evening crickets, no waves in it
    n = int(dur * SR); t = t_axis(n); g = (np.sin(2 * np.pi * 31 * t) > .1) * ((t * 1.9) % 1 < .32); return bp(np.sin(2 * np.pi * 4350 * t) * lp(g.astype(float), 220), 3600, 5200) * env(n, [(0, 0), (.3, 1), (dur - .3, 1), (dur, 0)])
def rustle(dur=.6): n = int(dur * SR); g = lp((rng.random(n) < .012).astype(float), 900); return bp(noise(n) * (g / (g.max() + 1e-9) + .12), 1800, 8500) * np.hanning(n) ** .5
def boing(f=190, dur=.6): n = int(dur * SR); t = t_axis(n); return np.sin(2 * np.pi * np.cumsum(f * (1 + .45 * np.sin(2 * np.pi * (13 - 9 * t / dur) * t) * np.exp(-t * 4)) + 160 * t) / SR) * np.exp(-t * 6)
def pop(f=520): n = int(.09 * SR); t = t_axis(n); return np.sin(2 * np.pi * np.cumsum(f * (1 + 3.2 * t / .09)) / SR) * env(n, [(0, 0), (.006, 1), (.09, 0)])
def skid(dur=.8): n = int(dur * SR); t = t_axis(n); f = 980 + 130 * noise1(t * 11) - 160 * t; return flat(bp(signal.sawtooth(2 * np.pi * np.cumsum(f) / SR), 700, 3600) * .7 + bp(noise(n), 1500, 5200) * .5, 1.6) * env(n, [(0, 0), (.05, 1), (dur - .2, .8), (dur, 0)])
def noise1(x): i = np.floor(x).astype(int); h = np.random.default_rng(5).uniform(-1, 1, i.max() + 2); f = x - i; u = f * f * (3 - 2 * f); return h[i] * (1 - u) + h[i + 1] * u
def engine(dur, f0=62, f1=70): n = int(dur * SR); t = t_axis(n); f = np.interp(t, (0, dur), (f0, f1)) * (1 + .03 * noise1(t * 9)); s = signal.sawtooth(2 * np.pi * np.cumsum(f) / SR); return flat(lp(s, 420) + lp(noise(n), 300) * .5 + .25 * bp(s, 500, 1100), 1.4)
def splosh(size=1.0):  # something heavy into the river: a slap, a deep gulp, drops falling back
    n = int(1.5 * SR); t = t_axis(n); d = np.zeros(n)
    for _ in range(26): i = int((.18 + .95 * rng.random()) * SR); m = int(.05 * SR); q = t_axis(m); f = 700 + 1700 * rng.random(); d[i:i + m] += np.sin(2 * np.pi * np.cumsum(f * (1 + 6 * q)) / SR) * np.exp(-q * 80) * rng.random()
    return flat(lay(bp(noise(n), 350, 6000) * np.exp(-t * 5.5), thump(68, .5) * size, (tone([(0, 160), (.16, 420)], .16, (1, .3)) * .4 * np.exp(-t_axis(int(.16 * SR)) * 12), .1), d * .5), 1.8)
def peep(): d = .07; n = int(d * SR); t = t_axis(n); return np.sin(2 * np.pi * np.cumsum(3100 + 900 * np.sin(np.pi * t / d)) / SR) * np.sin(np.pi * t / d)
def purr(dur=1.2): n = int(dur * SR); t = t_axis(n); return bp(noise(n), 90, 700) * (.35 + .65 * (signal.sawtooth(2 * np.pi * 25 * t, .3) * .5 + .5)) * env(n, [(0, 0), (.2, 1), (dur - .2, 1), (dur, 0)])
def rattle(k=10, dur=.7, lo=900, hi=2600): return lay(*[(knock(lo + (hi - lo) * rng.random()) * (1 - .6 * i / k), dur * (i / k) ** 1.2) for i in range(k)])
def swish(dur=.3): return whoosh(dur, 500, 2600)
def jingle(): return lay(*[(sum(np.sin(2 * np.pi * f * t_axis(int(.12 * SR))) for f in (5200 + 700 * rng.random(), 6900)) * np.exp(-t_axis(int(.12 * SR)) * 45), .03 * i) for i in range(3)])
def stomp(f=150): return flat(lay(thump(f, .14), bp(noise(int(.06 * SR)), 700, 4200) * np.exp(-t_axis(int(.06 * SR)) * 60) * .55), 1.8)
def feet(a, t0, dist0, v, t1, stride, g, f=150, run=False):  # one step per footfall of the figure: the same step length as in the picture
    dt = stride / (.42 if run else .58) / 2 / v; t = t0 + dist0 * dt
    while t < t1: put(a, stomp(f * (.94 + .12 * rng.random())), t, g * (.85 + .3 * rng.random())); t += dt

def fx():
    a = Bus(); bird_ = lambda t, g=.10: put(a, bird(), t, g)
    street = lambda t0, t1, g=.030: bed(a, t0, t1, 'town', g)
    street(0, S('t1') - .2); bed(a, S('t1') - .2, STOP, 'water', .085); street(S('r1') - .15, S('r7') - .2, .02); bed(a, S('r7') - .2, S('k6') + 1.6, 'water', .075); street(S('e1') - .5, DUR, .026)
    # 1. the old man: steps, his hat jumps, the shadow tears itself off and walks away, the dog barks at it
    for t in (.05, .32, .56): put(a, stomp(130), t, .30)
    put(a, pop(420), .62, .34); put(a, velcro(.34), .66, .20); put(a, swish(.4), .68, .16)
    for i in range(4): put(a, lay(stomp(210) * .5, rustle(.12)), .92 + i * .31, .15)
    for i, t in enumerate((.86, 1.1, 1.5, 1.74)): put(a, bark(450 + 25 * (i % 2)), t, .30)
    put(a, boing(150, .5), S('h1', .62) + .55, .12); put(a, bikebell(), S('h1', .62) + .95, .17)
    for i in range(3): put(a, gull(), S('h1', .62) + .2 + i * .42, .05)
    # sundown: he goes up in sparks, his hat drops on the bench
    for i in range(3): put(a, gull(), S('h2') + .1 + i * .5, .06)
    put(a, cricket(S('h3') - S('h2') - .1), S('h2'), .035); put(a, lay(shimmer(), (shimmer() * .7, .25)), GONE - .05, .30); put(a, swish(.7), GONE - .15, .16); put(a, thump(190, .18), GONE + .52, .42)
    # 2. the front door: latch, hinge, steps; pigeons; the garden
    put(a, lay(knock(900), (knock(420), .06)), S('h3') - .1, .40); put(a, creak(.75, 14, 34, 520), S('h3') - .02, .26); feet(a, S('h3') + .25, 0, .82, E('h3', .1), .42, .24); feet(a, S('h3') + .25, .4, .82, E('h3', .1), .36, .15, 210)
    put(a, coo(), S('h3') + .15, .10); put(a, flaps(), S('h3') + .6, .20)
    for t in (S('h3', .08), S('h3', .5), S('h3', .82), S('h4', .1), S('h6', .7), S('h7', .2), S('h7', .8)): bird_(t)
    put(a, boom(1.6, 48), ONE, .60); put(a, back(.35), ONE - .36, .16)
    put(a, bikebell(), S('h5') + .15, .17); put(a, bp(noise(int(.9 * SR)), 900, 3000) * np.hanning(int(.9 * SR)), S('h5'), .06); put(a, flaps(5, .5), Wd('h5', 3) + .15, .10); bird_(S('h5', .55)); bird_(S('h5', .9)); bird_(S('h6', .15))
    for i, t in enumerate((S('h6', .62), S('h6', .62) + .19)): put(a, thump(62, .3), t, .34 - .08 * i)
    put(a, bell(hz(55), 3.2), S('h7') + .05, .13); put(a, gull(), S('h7', .4), .05); put(a, gull(), S('h7', .62), .05)  # the church bell, far away
    # he grabs his hand; pigeons go up; they run, the dog with them
    put(a, lay(stomp(240), swish(.2) * .5), S('h8') + .30, .46); put(a, flaps(), S('h8') + .18, .26)
    feet(a, RUN, .2, 4.6, S('a1') - .08, .95, .40, 145, True); feet(a, RUN, .7, 4.6, S('a1') - .08, .72, .24, 215, True); put(a, whoosh(.9, 300, 1800), RUN, .16)
    for t in (.15, .4, .85): put(a, bark(), RUN + t, .28)
    put(a, flaps(14, 1.0), RUN + .28, .42)
    # 3a. the piano: the rope creaks and slips, pigeons leave, the cat purrs, it whistles down, CRASH, and one last key on his head
    put(a, creak(1.3, 10, 26, 330), S('a1') - .05, .42); put(a, creak(.8, 16, 30, 240), S('a1') + .9, .30); put(a, lay(crack(.4), (thump(80, .35), .02)), S('a1') + .59, .52); put(a, flaps(10), S('a1') + .6, .30); put(a, rattle(6, .4, 300, 700), S('a1') + .62, .18)
    put(a, purr(1.3), S('a2', .05), .12); put(a, meow(.5, 620), S('a2', .36), .26); put(a, bikebell(), S('a2', .16), .14)
    put(a, slide([(0, 1700), (.75, 380)], .75), TC - .76, .20); put(a, flat(smash(), 2.6), TC, 1.25); put(a, flaps(14, 1.1), TC + .06, .34); put(a, meow(.35, 900), TC + .42, .20)
    put(a, rattle(16, 1.5, 500, 2600), TC + .35, .26)
    for i, k in enumerate((52, 59, 66)): put(a, boing(hz(k), .5), TC + .5 + i * .22, .12)
    put(a, lay(felt(hz(84), 1.6, 1.0), knock(900) * .8, thump(240, .14)), Wd('a2', 11) + .3, .52); put(a, rattle(4, .4, 1500, 2600), Wd('a2', 11) + .55, .16)
    # 3b. the ice cream truck: engine, its tune, horn, no brakes; past them; the scoop
    d = Wd('b2', 0) - S('b1'); put(a, engine(d, 60, 84) * env(int(d * SR), [(0, .3), (d * .6, 1), (d - .1, 1), (d, 0)]), S('b1') - .1, .26)
    for i, k in enumerate((79, 76, 79, 76, 81, 79, 76, 72, 74, 77, 74, 71, 72)): put(a, music_box(hz(k + 5), .5), S('b1') - .05 + i * .15, .20)
    put(a, horn(), S('b1', .70), .34); put(a, horn(.5), S('b1', .87), .36); put(a, skid(.7), S('b1', .55), .15); put(a, bark(), S('b1') + .3, .18); put(a, bark(), S('b1') + .6, .18)
    for t in (S('b2', .12), S('b2', .32), S('b2', .5)): put(a, rustle(.22), t, .13)  # he fumbles at the shoe
    put(a, coo(), S('b2', .2), .08); d = TP - S('b2', .45); put(a, engine(d, 66, 96) * np.linspace(0, 1, int(d * SR)) ** 2.2, S('b2', .45), .40); put(a, horn(.42), TP - .52, .30); put(a, skid(.9), TP - .3, .34)
    n = int(1.7 * SR); t = t_axis(n) - .8; put(a, flat(lp(brown(n), 420) * 1.2 + bp(noise(n), 300, 3200) * .5, 1.6) * np.exp(-np.abs(t) * np.where(t < 0, 5, 4.5)), TP - .8, .95)
    put(a, lp(horn(.7), 900), TP + .28, .22); put(a, flaps(12), TP - .2, .28); put(a, rustle(1.0), TP + .1, .26); put(a, lp(lay(rattle(12, .9, 400, 1800), thump(70, .4)), 1700), TP + 1.55, .22)  # far off, it finds the bins
    ts = TP + .62 + .32; put(a, slide([(0, 1200), (.3, 700)], .3), ts - .3, .12); put(a, flat(lay(thump(170, .2), bp(noise(int(.2 * SR)), 300, 2200) * np.exp(-t_axis(int(.2 * SR)) * 24) * .9)), ts, .62); put(a, squeak(), ts + .05, .20)
    # 3c. the donut: it groans, two bolts go, it tips; the pull; it whistles down and lands round them; sprinkles
    put(a, creak(1.7, 8, 24, 240), S('c1', .05), .42); put(a, lay(crack(.35), knock(1300)), S('c1', .45), .40); put(a, lay(crack(.35), knock(1500)), S('c1', .72), .42); put(a, flaps(10), S('c1', .46), .28); put(a, creak(.8, 20, 60, 300), E('c1', -.65), .30)
    put(a, coo(), S('c2', .02), .08)
    for i in range(3): put(a, stomp(190), S('c2') + .28 + i * .19, .24)
    put(a, slide([(0, 1400), (.95, 260)], .95), TD - .96, .20); put(a, flaps(12), TD - .45, .22)
    put(a, flat(lay(thump(52, .7) * 1.6, boom(1.6, 50) * .7, lp(noise(int(.7 * SR)), 900) * np.exp(-t_axis(int(.7 * SR)) * 8) * .8, (thump(70, .4) * .7, .27)), 2.2), TD, 1.0); put(a, boing(110, .7), TD + .2, .22)
    for i in range(22): put(a, knock(2100 + 1500 * rng.random()), TD + .12 + .055 * i + .05 * rng.random(), .16 * (1 - i / 30))
    # 4. walking home: every step of both, the dog's tag, birds
    feet(a, S('m1') - .12, .1, 1.1, S('t1') - .3, .60, .24); feet(a, S('m1') - .12, .5, 1.1, S('t1') - .3, .46, .15, 210)
    for i in range(int((S('m2') - S('m1')) / .27)): put(a, jingle(), S('m1') + i * .27, .055)
    for i in range(int((S('t1') - S('m3')) / .27) - 1): put(a, jingle(), S('m3') + i * .27, .055)
    for t in (S('m1', .3), S('m1', .75), S('m2', .3), S('m3', .2), S('m3', .7)): bird_(t, .09)
    put(a, bark(470), S('m1') + 1.55, .16); put(a, bikebell(), S('m3', .45), .12); put(a, rustle(.8), S('m2', .4), .08)
    # 5. the bridge: boards, crickets, the duck and her little ones, a fish jumps; the wave; and then nothing
    put(a, cricket(STOP - S('t1')), S('t1') - .1, .040); put(a, creak(.8, 9, 18, 300), S('t1') + .4, .16); put(a, creak(.6, 9, 18, 340), S('t1', .7), .13)
    for i in range(3): put(a, gull(), S('t1', .12) + i * .6, .05)
    put(a, lp(bell(hz(79), 1.6), 3000), S('t1', .52), .09)
    fish = S('t2') - .12 + .35; put(a, splosh(.4), fish, .20); put(a, splosh(.7), fish + .85, .30)
    for t, g in ((S('t2', .40), .32), (S('t2', .40) + .22, .28), (S('t2', .74), .20)): put(a, quack(), t, g)
    for i in range(5): put(a, peep(), S('t2', .5) + i * .13, .07)
    for t in (S('t2') + .05, S('t3') + .02): put(a, swish(.3), t, .13)
    for i in range(4):
        for o, g in ((0, 1), (.17, .7)): put(a, flat(thump(56, .3), 2), E('t4', .1) + i * .62 + o, .62 * g)
    # 6. the memories: a breath into each; every clue again, louder than the first time
    for s in ('r1', 'r3', 'r4', 'r5', 'r6'): put(a, back(), S(s) - .65, .18)
    put(a, lay(velcro(.3), rustle(.4)), S('r1') + .35, .10)
    for i in range(3): put(a, stomp(215), S('r1') + .42 + i * .3, .14)
    put(a, pop(300), Wd('r1', 7) - .02, .20); put(a, swish(.35), Wd('r1', 7) + .2, .14); put(a, swish(.35), Wd('r1', 7) + .75, .12); bird_(S('r1', .4), .06); bird_(S('r1', .8), .06)
    put(a, bp(noise(int(2.2 * SR)), 260, 700) * np.hanning(int(2.2 * SR)), S('r2') - .1, .07); put(a, boom(1.6, 44), Wd('r2', 3), .34)
    bird_(S('r3', .1), .06); put(a, coo(), S('r3', .5), .06); put(a, thump(60, .3), S('r3') + 1.05, .26); put(a, thump(60, .3), S('r3') + 1.23, .18)
    put(a, meow(.45, 640), S('r4', .06), .16); put(a, slide([(0, 900), (.7, 260)], .7), S('r4') + .42, .13); put(a, lp(flat(smash(), 2), 1100), S('r4') + 1.05, .62); put(a, swish(.35), S('r4') + .4, .16)
    put(a, velcro(.55), Wd('r5', 5, True) + .12, .66); put(a, rustle(.3), S('r5') + .3, .13)
    put(a, creak(1.4, 8, 20, 240), S('r6', .05), .34); put(a, stomp(190), S('r6') + .2, .20); put(a, stomp(200), S('r6') + .42, .20)
    # 7. the bridge breaks
    put(a, cricket(CR - S('r7')), S('r7') - .15, .045); put(a, splosh(.3), S('r7', .3), .10)
    put(a, flat(lay(crack(1.0), thump(60, .5)), 2.2), CR, .95); put(a, creak(1.2, 18, 46, 300), CR + .12, .46); put(a, flaps(12), CR + .04, .30); put(a, rattle(7, .7, 200, 520), CR + .3, .30); put(a, splosh(.8), CR + .95, .42)
    put(a, crack(.8), PU - .14, .62); put(a, flat(lay(thump(110, .32), whoosh(.4, 300, 1800) * .5)), PU, .70)
    for i, d in enumerate((.08, .22, .38, .55, .74, .95)): put(a, lay(knock(330 - 26 * i), thump(95, .25) * .8), PU + d, .42)
    for i, d in enumerate((.86, 1.02, 1.16, 1.42)): put(a, splosh(1.0), PU + d, .52 - .07 * i)
    put(a, stomp(105), PU + .55, .46); put(a, scrape(.5, 300, 1800), PU + .12, .22); put(a, creak(1.0, 10, 20, 280), Wd('k2', 8), .16); put(a, rattle(3, .5, 300, 500), Wd('k2', 11), .10)
    put(a, creak(1.0, 12, 22, 360), S('k3', .05), .28); put(a, splosh(.5), S('k3') + .95, .20); put(a, cricket(S('k6') + 1.4 - S('k2')), S('k2') + 1.6, .035)
    # his shadow comes over the gap and reaches him; the light goes
    put(a, back(1.0), Wd('k4', 2) - .85, .17); put(a, lay(shimmer(), (shimmer(), .3), (shimmer() * .8, .62)), E('k4', -.08), .30); put(a, shimmer(), S('k5', .62), .20); put(a, back(.5), Wd('k5', 5) - .5, .14)
    for i in range(3): put(a, gull(), S('k5') + .1 + i * .4, .04)
    put(a, bell(hz(53), 3.2), S('k6', .1), .13); put(a, boom(2.2, 40), E('k6', .05), .44)
    # 8. nineteen years later: his steps, the evening, the phone, and the small shadow waves
    feet(a, S('e1') - .5, 0, 1.15, S('e2') - .1, .80, .34, 120); feet(a, S('e2') - .1, .3, .95, S('e3') - .2, .70, .20, 120)
    for t in (S('e1') + .1, S('e1', .8), S('e2', .5), S('e3', .3), S('e3', .7)): bird_(t, .08)
    put(a, lay(*[(np.sin(2 * np.pi * f * t_axis(int(.09 * SR))) * np.hanning(int(.09 * SR)), .11 * i) for i, f in enumerate((880, 1175))]), S('e2') + .02, .14); put(a, bikebell(), S('e2', .62), .11)
    put(a, cricket(DUR - S('e3')), S('e3') - .1, .045); put(a, rustle(.8), S('e3', .15), .07); put(a, back(.6), S('e4') - .75, .16); put(a, boom(1.8, 46), S('e4') - .28, .30)
    put(a, swish(.35), WAVE - .12, .16); put(a, lay(shimmer(), (shimmer() * .7, .35)), WAVE + .1, .22)
    return a.x


def voices():
    vo = np.zeros((2, N)); act = np.zeros(N)
    for L in CFG['lines']:
        x = norm(ffmpeg_to_48k(os.path.join(BUILD, 'aud', L['id'] + '.wav'), NARR_FX), 1.0); i = int(round(L['at'] * SR))
        fr = 1024; r = np.sqrt((x[:len(x) // fr * fr].reshape(-1, fr) ** 2).mean(1)); x = x * (0.115 * 10 ** (L.get('lev', 0) / 20) / np.sqrt((r[r > r.max() * 0.15] ** 2).mean()))  # every line equally loud (speech only, pauses left out), but for the acted lines' own "lev"
        m = min(len(x), N - i); vo[:, i:i + m] += x[:m]; act[i:i + int((L['dur'] + 0.15) * SR)] = 1
    return vo, np.clip(signal.sosfiltfilt(B.sos('lowpass', 3), act), 0, 1)

def under(x, vo, margin_db):
    """Effects under the voice: turned down only while a word is really sounding, and only as far as needed; in the pauses inside a
    line (where the hits sit) they stay at full level. (B.sidechain ducks hardest in a pause: it made the piano crash quieter than the voice.)"""
    box = lambda v, w: np.sqrt(np.maximum(signal.oaconvolve((v ** 2).mean(0), np.ones(int(w * SR)) / int(w * SR), 'same'), 0) + 1e-12)
    d = 240; vr = box(vo, .10)[::d]; fr = box(x, .06)[::d]; on = vr > .028
    need = np.where(on, np.minimum(1, .115 / 10 ** (margin_db / 20) / fr), 1.0)
    from scipy.ndimage import minimum_filter1d, uniform_filter1d
    g = uniform_filter1d(minimum_filter1d(need, 9), 11); return x * np.interp(np.arange(x.shape[1]), np.arange(len(g)) * d, g)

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
    vo, act = voices(); FXG = float(os.environ.get('FXG', 1.0))
    # the music goes under the voice as always; the effects stay loud (a word is never more than ~1 dB louder than they may get), hits sit in the gaps
    sm = B.sidechain(mus * 0.9 * (1 - 0.25 * act), vo, act, margin_db=11); sf = under(amb * FXG, vo, 4.5); sc = sm + sf; mix = np.tanh((vo + sc) * 1.1) / 1.1
    f = int(0.3 * SR); mix[:, -f:] *= np.linspace(1, 0, f)
    raw = os.path.join(BUILD, 'soundtrack_raw.wav'); write(raw, mix); write(os.path.join(BUILD, 'bed_only.wav'), sc); write(os.path.join(BUILD, 'fx_only.wav'), sf); final = os.path.join(BUILD, 'soundtrack.wav')
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', raw, '-af', 'loudnorm=I=-14:TP=-1.5:LRA=11', '-ar', str(SR), final], check=True)
    db = lambda s: 20 * np.log10(np.sqrt((s ** 2).mean()) + 1e-9); worst = (99, '')
    for Ln in CFG['lines']:
        i = int(Ln['at'] * SR); j = i + int(min(1.5, Ln['dur']) * SR); worst = min(worst, (db(vo[:, i:j]) - db(sc[:, i:j]), Ln['id']))
    print('wrote', final, f"{mix.shape[1] / SR:.2f}s | worst voice-over-bed margin {worst[0]:.1f} dB ({worst[1]})")
