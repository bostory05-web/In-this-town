#!/usr/bin/env python3
"""Ep17 "Granny Took Her Cat to the Most Dangerous Places on Earth": soundtrack. Every cue sits on the voice timeline
(build/ep17/timeline.json and film/js/ep17/timing.js from audio/ep17_timing.py), the same numbers the picture uses.

Voice (LOCKED, audio/voices/cast.json): the channel narrator, dry and close.
Sound stays calm: every bed is steady and low (no rolling swells, nothing panned or moving left and right), water only
under the shots that show water, a few soft whooshes. Music: one cheeky tune ("Granny's List") that changes clothes
per stop: sneaky pizzicato in the volcano, celesta on Everest, a slow celesta and string pad in the deep, plucks in
Death Valley, a waltz on the calm sea and low strings in the storm, xylophone on the beach. Each lost life gets the
same little cue (a two-note "wah-wah" and a rising chime as the ghost floats up), so the viewer learns it.
Usage: cbenv python audio/ep17_timing.py && python3 audio/ep17_audio.py"""
import json, os, subprocess, sys, wave
os.environ['EP'] = '17'
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from scipy import signal
import build_audio as B
from build_audio import (SR, N, DUR, CFG, BUILD, ROOT, Bus, rng, t_axis, lp, hp, bp, noise, pink, brown, env, norm,
                         strings, bell, celesta, boom, taiko, thump, whoosh, gull, ffmpeg_to_48k)
from ep5_audio import hz
from ep7_audio import pluck, pluck_bass, knock, scrape, CAST
from ep8_audio import stab, tuba, xylo, kick, snare, roll, crash, wood, slide, lay, bone
from ep9_audio import waltz, crack
os.environ['EP'] = '17'

NARR_FX = CAST['narrator']['fx']
LINES = {L['id']: L for L in CFG['lines']}
def S(i, f=0.0): return LINES[i]['at'] + f * LINES[i]['dur']
def E(i, o=0.0): return LINES[i]['at'] + LINES[i]['dur'] + o
TJ = json.loads(subprocess.run(['node', '-e', "import('./film/js/ep17/timing.js').then(m => console.log(JSON.stringify({WT: m.WT})))"],
                               cwd=ROOT, capture_output=True, text=True, check=True).stdout)
WT = TJ['WT']
def Wd(i, pat, end=False):
    import re
    for w in WT[i]:
        if re.search(pat, w[0], re.I): return w[2] if end else w[1]
    return S(i, 0.5)
LOSS = [Wd(i, 'number', True) + 0.05 for i in ('v7', 'e8', 'e13', 'p7', 'd6', 'd11', 't6', 't10')]
TL = S('o3') + 0.05                 # the chair lands in the crater (as in shots.js)
TBLAST = S('v13', 0.15)             # the volcano blows
TPK = S('e1', 0.12)                 # lands on Everest
TSLED = S('e12', 0.3)               # the sled run starts
TOCEAN = Wd('e14', 'ocean') + 0.1   # the splash into the ocean
TDEEP = S('p1', 0.7)                # lands on the floor of the trench
TBONK = S('p12', 0.22)
TEGG = S('d7', 0.42); TEGGL = S('d7', 0.6)
TSEA = S('t1', 0.2)
TBOLT = S('t6', 0.3)
TFALL = S('t10', 0.45) + 0.55


# ------------------------------------------------------------------ instruments
def pizz(f, dur=0.35):
    return pluck(f, max(dur, 0.25)) * np.exp(-t_axis(int(max(dur, 0.25) * SR)) * 4)

def boing(dur=0.7, f0=180):
    n = int(dur * SR); t = t_axis(n)
    f = f0 * (1 + 0.45 * np.sin(2 * np.pi * 14 * t) * np.exp(-t * 4)) * (1 + 0.5 * np.exp(-t * 12))
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 4.5)

def fwump(dur=0.25):
    n = int(dur * SR); t = t_axis(n)
    return lay(bp(noise(n), 200, 1400) * np.exp(-t * 18), thump(110, 0.2) * 0.5)

def blub(f0=140):
    n = int(0.35 * SR); t = t_axis(n)
    return np.sin(2 * np.pi * np.cumsum(f0 + 380 * np.exp(-t * 18)) / SR) * np.exp(-t * 10) + lp(noise(n), 400) * np.exp(-t * 20) * 0.4

def pop_big():
    n = int(1.2 * SR); t = t_axis(n)
    return lay(thump(70, 0.5) * 1.2, lp(noise(n), 1400) * np.exp(-t * 6) * 0.7, (blub() * 0.8, 0.0))

def hiss(dur, lo=2500):
    n = int(dur * SR); return hp(noise(n), lo) * env(n, [(0, 0), (0.15, 1), (dur - 0.15, 1), (dur, 0)])

def slurp(dur=0.6):
    n = int(dur * SR); t = t_axis(n); out = np.zeros(n); x = noise(n); blk = 512
    for i in range(0, n, blk):
        fc = 500 + 1400 * (i / n); seg = x[max(0, i - 2048): i + blk]; y = bp(seg, fc * 0.8, fc * 1.3); out[i:i + blk] = y[-len(out[i:i + blk]):]
    return out * (0.6 + 0.4 * np.sin(2 * np.pi * 9 * t) ** 2) * env(n, [(0, 0), (0.05, 1), (dur - 0.1, 1), (dur, 0)])

def chime_up(notes=(72, 76, 79, 84, 88), step=0.06):
    return lay(*[(celesta(hz(k), 1.4), i * step) for i, k in enumerate(notes)])

def sneeze():  # a tiny cat sneeze: a quick breath in, then "tchoo"
    a = bp(noise(int(0.25 * SR)), 1500, 5000) * env(int(0.25 * SR), [(0, 0), (0.2, 0.4), (0.25, 0)])
    n = int(0.22 * SR); t = t_axis(n); b = bp(noise(n), 2500, 8000) * np.exp(-t * 18) + np.sin(2 * np.pi * np.cumsum(900 + 600 * np.exp(-t * 20)) / SR) * np.exp(-t * 25) * 0.4
    return lay(a * 0.5, (b, 0.28))

def scurry(dur):  # little paws running fast
    n = int(dur * SR); x = np.zeros(n); t = 0.0
    while t < dur - 0.05:
        k = knock(1800 + 500 * rng.random()) * (0.5 + 0.5 * rng.random()); i = int(t * SR); m = min(len(k), n - i); x[i:i + m] += k[:m]; t += 0.055 + 0.02 * rng.random()
    return x

def squish():
    n = int(0.5 * SR); t = t_axis(n)
    return lay(slide([(0, 600), (0.25, 90)], 0.3) * 0.6, lp(noise(n), 900) * np.exp(-t * 10) * 0.8, thump(90, 0.3))

def sizzle(dur):
    n = int(dur * SR); t = t_axis(n)
    return hp(noise(n), 3500) * (0.6 + 0.4 * np.abs(np.sin(2 * np.pi * 13 * t + 3 * np.sin(2 * np.pi * 2.3 * t)))) * env(n, [(0, 0), (0.1, 1), (dur - 0.3, 1), (dur, 0)])

def splash(size=1.0):
    n = int(1.4 * SR); t = t_axis(n)
    return lay(thump(70, 0.4) * size, bp(noise(n), 500, 6000) * np.exp(-t * 3.5) * 0.9, (bp(noise(int(0.6 * SR)), 1500, 7000) * np.exp(-t_axis(int(0.6 * SR)) * 6) * 0.4, 0.15))

def bed(t0, t1, kind, gain, a):  # one steady bed between t0 and t1 (no swells, no movement)
    n = int((t1 - t0) * SR); f = min(1.0, (t1 - t0) / 3)
    e = env(n, [(0, 0), (f, 1), (t1 - t0 - f, 1), (t1 - t0, 0)])
    if kind == 'lava': x = lp(brown(n), 90)
    elif kind == 'wind': x = bp(pink(n), 250, 1600) * 0.8 + lp(brown(n), 200) * 0.4
    elif kind == 'deep': x = lp(brown(n), 140)
    elif kind == 'hot': x = bp(pink(n), 400, 2200) * 0.5
    elif kind == 'sea': x = lp(pink(n), 700) * 0.7 + bp(pink(n), 1500, 5000) * 0.12
    elif kind == 'rain': x = hp(pink(n), 1800) * 0.8 + lp(brown(n), 250) * 0.5
    elif kind == 'snow': x = lp(brown(n), 300)
    elif kind == 'dust': x = bp(pink(n), 150, 1200) + lp(brown(n), 160) * 0.8
    else: x = lp(pink(n), 500)
    a.add(norm(x, 1.0) * e, t0, gain)


# ------------------------------------------------------------------ music: "Granny's List"
PH_MIN = [(60, 1), (0, 1), (63, 1), (0, 1), (65, 1), (66, 1), (67, 2), (70, 1), (0, 1), (67, 1), (0, 1), (66, 1), (65, 1), (63, 2),
          (60, 1), (0, 1), (63, 1), (0, 1), (65, 1), (66, 1), (67, 1), (72, 1), (71, 2), (67, 2), (63, 2), (62, 2)]
BASS_MIN = [36, 43, 36, 43, 32, 39, 31, 38]
PH_MAJ = [(60, 1), (0, 1), (64, 1), (0, 1), (67, 1), (69, 1), (72, 2), (76, 1), (0, 1), (72, 1), (0, 1), (69, 1), (67, 1), (64, 2),
          (65, 1), (0, 1), (69, 1), (0, 1), (72, 1), (69, 1), (67, 2), (64, 1), (67, 1), (62, 2), (60, 4)]
BASS_MAJ = [36, 43, 36, 43, 41, 36, 43, 36]

def tune(m, t0, t1, eighth, gain, ph, bass, inst=pizz, bass_gain=1.6, oct_=0, tr=0, fade=0.8):
    def g(t): return gain * min(1.0, (t - t0) / fade + 0.05, (t1 - t) / fade + 0.05)
    t, i = t0, 0
    while t < t1 - 0.05:
        k, l = ph[i % len(ph)]
        if k: m.add(inst(hz(k + oct_ + tr), l * eighth * 1.6), t, g(t))
        t += l * eighth; i += 1
    tb, j = t0, 0
    while tb < t1 - 0.05 and bass:
        m.add(pluck_bass(hz(bass[j % len(bass)] + tr), eighth * 2 * 0.95), tb, g(tb) * bass_gain); tb += eighth * 2; j += 1

def pad(m, t0, t1, chord, gain, bright=1100):  # a steady string chord, slow in and out
    d = t1 - t0
    m.add(strings([hz(k) for k in chord], d, att=min(2.5, d * 0.3), rel=min(2.5, d * 0.3), bright=bright), t0, gain)

def life_lost(m, t):  # the same cue every time: the ghost's chime rising, then "wah-wah" on the heart
    m.add(chime_up((79, 83, 86, 91), 0.09), t - 0.55, 0.05)
    m.add(bone(hz(55), 0.32), t - 0.02, 0.06); m.add(bone(hz(54), 0.6), t + 0.3, 0.06)
    m.add(knock(2400), t, 0.05)

def score():
    m = Bus(); E8 = 0.25
    # cold open: the sneaky tune from the first frame, the drop into the crater
    tune(m, 0.0, S('v1'), E8, 0.05, PH_MIN, BASS_MIN)
    m.add(stab((48, 51, 55, 60), 0.5), TL, 0.08); m.add(tuba(hz(36), 0.8), TL, 0.18)
    # the volcano: the tune goes on; strings tremble once the rocks fall; a snare roll into the blast
    tune(m, S('v1'), S('v10'), E8, 0.045, PH_MIN, BASS_MIN)
    cc = TBLAST - 0.25 - S('v10')
    for k in (48, 55, 60, 63): m.add(strings([hz(k)], cc, att=cc * 0.6, rel=0.05, bright=1600, trem=0.6), S('v10'), 0.025)
    m.add(roll(min(cc, 4.0), 0.1, 1.0), TBLAST - 0.25 - min(cc, 4.0), 0.09)
    m.add(kick(), TBLAST, 0.5); m.add(crash(3.0), TBLAST, 0.2); m.add(stab((48, 51, 55, 60), 0.8), TBLAST, 0.12); m.add(tuba(hz(36), 1.2), TBLAST, 0.25)
    waltz(m, S('v13', 0.5), TPK - 0.6, 0.42, 0.04)
    # Everest: the tune in major on celesta, slower and light; the avalanche: low strings and a roll; the sled: fast xylophone
    m.add(stab((60, 64, 67, 72), 0.6), TPK, 0.07)
    tune(m, TPK + 0.3, S('e10'), 0.3, 0.04, PH_MAJ, BASS_MAJ, inst=lambda f, d: celesta(f, max(d, 0.6)) * 0.9, tr=2)
    pad(m, S('e10'), TSLED, (43, 50, 55), 0.03, 900)
    m.add(roll(TSLED - S('e11'), 0.2, 1.0), S('e11'), 0.06)
    tune(m, TSLED, TOCEAN - 0.3, 0.19, 0.045, PH_MAJ, BASS_MAJ, inst=lambda f, d: xylo(f, max(d, 0.4)) * 0.85, tr=2)
    m.add(crash(2.0), TOCEAN, 0.1); m.add(tuba(hz(31), 1.0), TOCEAN, 0.2)
    # the deep: a slow celesta line over a steady pad; a low pulse while the light comes closer; a stinger on the bonk
    pad(m, TDEEP - 1.5, S('p9'), (36, 43, 51), 0.028, 800)
    tune(m, TDEEP, S('p9'), 0.42, 0.03, PH_MIN, None, inst=lambda f, d: celesta(f, max(d, 1.0)) * 0.8, tr=-2)
    t = S('p9')
    while t < TBONK - 0.2: m.add(pluck_bass(hz(31), 0.9), t, 0.09); t += 0.9
    pad(m, S('p9'), TBONK, (30, 37, 42), 0.03, 700)
    for i, k in enumerate((72, 76, 79, 84)): m.add(xylo(hz(k), 0.7), TBONK + 0.25 + i * 0.07, 0.05)
    tune(m, S('p13'), S('d1'), 0.25, 0.04, PH_MAJ, BASS_MAJ, inst=lambda f, d: xylo(f, max(d, 0.4)) * 0.8, tr=-3)
    # Death Valley: plucks, a little slower, in F minor
    tune(m, S('d1'), S('d12'), 0.27, 0.045, PH_MIN, BASS_MIN, inst=lambda f, d: pluck(f, max(d, 0.35)) * 0.9, tr=5)
    cc = S('d13') - S('d12'); m.add(roll(cc, 0.1, 0.8), S('d12'), 0.06)
    for k in (41, 48, 53, 56): m.add(strings([hz(k)], cc, att=cc * 0.7, rel=0.3, bright=1500, trem=0.5), S('d12'), 0.02)
    waltz(m, S('d13', 0.5), TSEA - 0.4, 0.42, 0.04)
    # the Bermuda Triangle: a calm waltz, then the storm (low strings, a taiko on the lightning), quiet for "one life left"
    waltz(m, TSEA + 0.5, S('t5'), 0.45, 0.035)
    pad(m, S('t5'), S('t11') - 0.3, (33, 40, 45, 48), 0.035, 1000)
    m.add(taiko(2.0, 55), TBOLT, 0.25)
    m.add(bell(hz(64), 3.5), S('t11'), 0.05)
    pad(m, S('t12'), S('r1'), (48, 55, 64, 67), 0.025, 1300)
    tune(m, S('t13'), S('r1'), 0.3, 0.03, PH_MAJ, BASS_MAJ, inst=lambda f, d: celesta(f, max(d, 0.6)) * 0.8)
    # the true story on the beach: the tune in C major on xylophone; a ta-da when he lands on his feet; the jump; the button
    tune(m, S('r1'), S('r12'), 0.27, 0.04, PH_MAJ, BASS_MAJ, inst=lambda f, d: xylo(f, max(d, 0.4)) * 0.8)
    for i, k in enumerate((72, 76, 79, 84)): m.add(xylo(hz(k), 1.0), S('r3', 0.8) + i * 0.05, 0.05)
    m.add(crash(2.5), S('r12') + 0.05, 0.1); m.add(stab((60, 64, 67, 72), 0.6), S('r12') + 0.05, 0.08)
    tune(m, S('r13'), DUR - 1.2, 0.27, 0.04, PH_MAJ, BASS_MAJ, inst=lambda f, d: xylo(f, max(d, 0.4)) * 0.8)
    tend = DUR - 1.0
    m.add(pizz(hz(60), 0.4), tend, 0.07); m.add(pizz(hz(67), 0.4), tend + 0.18, 0.07); m.add(pluck_bass(hz(36), 0.6), tend + 0.18, 0.1)
    for lt in LOSS: life_lost(m, lt)
    return m.x


# ------------------------------------------------------------------ sound effects (all centred, single events)
def fx():
    a = Bus()
    # the volcano
    bed(0.0, S('e1') - 0.2, 'lava', 0.11, a)
    n = int(TL * SR); a.add(bp(noise(n), 300, 2500) * env(n, [(0, 0), (0.4, 0.5), (TL - 0.1, 1), (TL, 0)]), 0.0, 0.04)
    a.add(slide([(0, 1700), (TL, 420)], TL), 0.0, 0.02)
    a.add(lay(thump(80, 0.5) * 1.3, boom(1.5, 48) * 0.6, crack(0.6) * 0.4), TL, 0.3)
    for tb in (S('o4', 0.3), S('o6', 0.5), S('v2', 0.6), S('v3', 0.3), S('v3', 0.7), S('v5', 0.5)): a.add(blub(), tb, 0.07)
    tp = S('v6', 0.72); n = int((tp - S('v6')) * SR)
    a.add(lp(brown(n), 160) * np.linspace(0, 1, n) ** 2, S('v6'), 0.22); a.add(pop_big(), tp, 0.33)
    for i, d in enumerate((0.0, 0.2, 0.35, 0.5, 0.62)):
        th = S('v10', 0.35) + d + 1.55
        a.add(slide([(0, 1300 - i * 80), (0.9, 450)], 0.9), th - 0.9, 0.01); a.add(lay(thump(90 + i * 10, 0.3), crack(0.3) * 0.4), th, 0.1)
    a.add(fwump(), S('v11', 0.05), 0.2); a.add(lay(knock(300) * 0.8, boing(0.8, 170)), Wd('v11', 'bounce') - 0.1, 0.18)
    a.add(scurry(E('v12') - S('v12') + 0.6), S('v12'), 0.05)
    for i, d in enumerate((0.0, 0.45, 0.9, 1.3, 1.7, 2.1)): a.add(lay(thump(100, 0.25), crack(0.25) * 0.3), S('v12') - 0.6 + d + 1.55, 0.08)
    a.add(lay(boom(4.0, 36) * 1.2, taiko(2.0, 50) * 0.8, lp(brown(int(3 * SR)), 300) * np.exp(-t_axis(int(3 * SR)) * 1.2)), TBLAST, 0.45)
    a.add(whoosh(1.2, 200, 2600), S('v13', 0.5) - 0.1, 0.08)
    # Everest: steady wind, a jet going past, tea, ice, a sneeze, the avalanche
    a.add(lay(thump(80, 0.4), crack(0.4) * 0.3), TPK, 0.25)
    bed(S('e1'), S('e4'), 'wind', 0.05, a); bed(S('e4'), S('e5'), 'wind', 0.09, a); bed(S('e5'), TOCEAN - 0.4, 'wind', 0.05, a)
    n = int(T('e2') * SR); a.add(lp(brown(n), 500) * np.sin(np.pi * np.linspace(0, 1, n)) ** 2, S('e2'), 0.12)
    a.add(slurp(0.9) * 0.6, S('e5', 0.35), 0.04); a.add(slurp(0.6), S('e6', 0.2), 0.05)
    a.add(crack(0.8), S('e7', 0.7), 0.12); a.add(crack(0.5), S('e7', 0.8), 0.08)
    a.add(hiss(T('e9') * 0.4, 1500) * 0.7, S('e9', 0.08), 0.04); a.add(sneeze(), Wd('e9', 'sneez') - 0.25, 0.12)
    a.add(crack(1.2), S('e10', 0.6), 0.12)
    bed(S('e11'), TOCEAN - 0.5, 'snow', 0.16, a)
    a.add(whoosh(0.9, 2400, 300, rev=True), TOCEAN - 1.0, 0.06); a.add(splash(1.2), TOCEAN, 0.3)
    bed(TOCEAN, S('p1'), 'sea', 0.05, a)
    # the deep: a steady low hush, bubbles, the squish, the bonk, the submarine
    bed(S('p1'), S('d1') - 0.3, 'deep', 0.09, a)
    for tb in (S('p1', 0.2), S('p1', 0.5), S('p3', 0.4), S('p4', 0.6), S('p8', 0.5), S('p11', 0.2)):
        for j in range(3): a.add(blub(300 + 120 * j), tb + j * 0.09, 0.04)
    a.add(lay(thump(90, 0.3), lp(noise(int(0.5 * SR)), 600) * np.exp(-t_axis(int(0.5 * SR)) * 8) * 0.5), TDEEP, 0.15)
    a.add(squish(), S('p7') + 0.02, 0.2)
    a.add(whoosh(0.5, 300, 2400), S('p11', 0.6), 0.05)
    a.add(whoosh(0.4, 300, 3000), TBONK - 0.3, 0.08); a.add(lay(knock(240) * 1.0, boing(0.7, 150)), TBONK, 0.22)
    n = int(T('p13') * SR); a.add(lp(brown(n), 220) * (0.5 + 0.5 * np.sin(2 * np.pi * 30 * t_axis(n)) ** 2) * env(n, [(0, 0), (1, 1), (T('p13') - 0.5, 1), (T('p13'), 0)]), S('p13'), 0.06)
    # Death Valley: hot wind, the thermometer, the egg, the run, the dust storm
    bed(S('d1'), S('d12'), 'hot', 0.03, a)
    a.add(slide([(0, 500), (T('d2') * 0.85, 1800)], T('d2') * 0.85) * 0.5, S('d2'), 0.02); a.add(bell(hz(84), 1.2), S('d2', 0.85), 0.04)
    for i in range(3): a.add(knock(900), S('d7') + (TEGG - S('d7')) * (i + 0.5) / 3, 0.08)
    a.add(lay(knock(1300) * 0.5, crack(0.2) * 0.4), TEGGL, 0.1); a.add(sizzle(T('d7') * 0.4 + T('d8') * 0.6), TEGGL, 0.03)
    a.add(scurry(S('d11', 0.3) - S('d10')), S('d10'), 0.05); a.add(thump(140, 0.25), S('d11', 0.3), 0.1)
    bed(S('d12'), S('d13', 0.5), 'dust', 0.15, a); a.add(whoosh(1.4, 200, 2400), S('d13') - 0.1, 0.08)
    # the Bermuda Triangle: calm sea, the splash, the compass, the storm, the whirlpool
    a.add(splash(1.3), TSEA, 0.3)
    bed(S('t1'), S('r1'), 'sea', 0.06, a)
    n = int(T('t4') * 0.55 * SR); a.add(bp(noise(n), 2000, 5000) * (0.5 + 0.5 * np.sin(2 * np.pi * 18 * t_axis(n))) * env(n, [(0, 0), (0.2, 1), (n / SR - 0.2, 1), (n / SR, 0)]), S('t4', 0.25), 0.02)
    bed(S('t5', 0.3), S('t12', 0.4), 'rain', 0.07, a)
    a.add(lay(crack(0.5) * 0.8, boom(3.0, 40) * 1.2), TBOLT, 0.4)
    for tt in (S('t7', 0.6), S('t9', 0.3)): a.add(boom(3.0, 42), tt, 0.12)
    bed(S('t8'), S('t11', 0.6), 'snow', 0.07, a)
    a.add(splash(0.6), TFALL, 0.18)
    # the beach: gulls, the fall, the cats landing, the bag, the jump
    for tg in (S('r1', 0.3), S('r5', 0.5), S('r14', 0.6)): a.add(gull(0.45), tg, 0.035)
    a.add(slide([(0, 1500), (T('r3') * 0.8, 420)], T('r3') * 0.8), S('r3'), 0.025); a.add(lay(thump(160, 0.2), boing(0.5, 220) * 0.6), S('r3', 0.8), 0.12)
    for i in range(10): a.add(thump(170 + 10 * i, 0.15), S('r4', 0.08) + i * 0.32 + 0.55, 0.06)
    a.add(chime_up(), S('r10', 0.45), 0.05)
    a.add(thump(120, 0.2), S('r11', 0.4), 0.1)
    a.add(lay(stab((61, 64, 67, 70), 0.3), crash(0.8) * 0.5), S('r12') + 0.02, 0.08)
    a.add(slide([(0, 400), (1.2, 2400)], 1.2), S('r12'), 0.03)
    a.add(slide([(0, 2000), (1.0, 500)], 1.0), S('r14', 0.12) - 1.0, 0.025); a.add(thump(150, 0.2), S('r14', 0.12), 0.1)
    a.add(slurp(0.6), S('r14', 0.45), 0.05)
    return a.x


def T(i): return LINES[i]['dur']


def voices():
    vo = np.zeros((2, N)); act = np.zeros(N)
    for L in CFG['lines']:
        src = os.path.join(BUILD, 'aud', L['id'] + '.wav'); i = int(round(L['at'] * SR))
        x = norm(ffmpeg_to_48k(src, NARR_FX), 0.8)
        m = min(len(x), N - i); vo[:, i:i + m] += x[:m]
        act[i:i + int((L['dur'] + 0.15) * SR)] = 1
    return vo, np.clip(signal.sosfiltfilt(B.sos('lowpass', 3), act), 0, 1)


def write(path, x):
    pcm = (np.clip(x.T, -1, 1) * 32767).astype(np.int16)
    w = wave.open(path, 'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes()); w.close()


if __name__ == '__main__':
    if CFG.get('estimate'): sys.exit('build/ep17/timeline.json is an estimate: run ep17_timing.py on the takes first')
    print('voices…'); vo, act = voices()
    print('score…'); mus = score()
    print('fx…'); amb = fx()
    bedx = mus * 0.7 * (1 - 0.25 * act) + amb * 0.9
    mix = vo + B.sidechain(bedx, vo, act, margin_db=10)
    mix = np.tanh(mix * 1.1) / 1.1
    f = int(0.8 * SR); mix[:, -f:] *= np.linspace(1, 0, f)
    raw = os.path.join(BUILD, 'soundtrack_raw.wav'); write(raw, mix)
    final = os.path.join(BUILD, 'soundtrack.wav')
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', raw, '-af', 'loudnorm=I=-14:TP=-1.5:LRA=11', '-ar', str(SR), final], check=True)
    db = lambda s: 20 * np.log10(np.sqrt((s ** 2).mean()) + 1e-9)
    sc = B.sidechain(bedx, vo, act, margin_db=10); worst = (99, '')
    for Ln in CFG['lines']:
        i = int(Ln['at'] * SR); j = i + int(min(1.5, Ln['dur']) * SR)
        worst = min(worst, (db(vo[:, i:j]) - db(sc[:, i:j]), Ln['id']))
    print('wrote', final, f"{mix.shape[1] / SR:.2f}s | worst voice-over-bed margin {worst[0]:.1f} dB ({worst[1]})")
