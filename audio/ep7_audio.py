#!/usr/bin/env python3
"""LOST LEGENDS Ep. 007 soundtrack: "Your Life as the Youngest Pirate on the Ship (1716)".
Every cue is placed from the line timings in script/ep7/narration.json (audio/ep7_timing.py), the same numbers
the picture uses (film/js/ep7/timing.js), so music and effects land on the cuts.

Voices (LOCKED, see audio/voices/cast.json): the narrator is Kokoro am_michael with the narrator chain from
cast.json; dialogue is the voicebank takes (Tom = young, Captain Crane = captain, Ruth = mate), dry and close,
no room, no panning. Tom's last line by the lantern gets only a barely-there tail.

The sound: a summer sea, a wooden ship working, forty men. A jaunty shanty figure for the jobs, drums for the
chase, a fiddle jig at sunset that stops when you ask about Tom. Tom has his own little tune (D minor, a rising
third and a slow fall): on celesta when he's kind, on glass when he's a ghost, whole at the very end.
Usage: EP=7 python3 audio/tts.py && voicebank say/report && python3 audio/ep7_timing.py && python3 audio/ep7_audio.py"""
import json, os, subprocess, sys, wave
os.environ['EP'] = '7'
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from scipy import signal
import build_audio as B
from build_audio import (SR, N, DUR, CFG, BUILD, Bus, rng, t_axis, lp, hp, bp, noise, pink, brown, env, norm, reverb_ir, convolve,
                         strings, bell, celesta, boom, creak, thump, whoosh, calm_sea, paper, gull, taiko, babble, saw_voice, ffmpeg_to_48k)
import ep5_audio as A
from ep5_audio import hz, glass, drone, sparkle, heartbeat, wind, groan, crackle, flame, lantern_on, steps

CAST = json.load(open(os.path.join(B.ROOT, 'audio/voices/cast.json')))
NARR_FX = CAST['narrator'].get('legacy_kokoro', CAST['narrator'])['fx']  # this episode's (Kokoro) narrator
DLG_FX = CAST['dialogue']['fx'] if 'fx' in CAST.get('dialogue', {}) else (
    'highpass=f=80,equalizer=f=300:t=q:w=1.2:g=-1.0,equalizer=f=3200:t=q:w=1.5:g=1.0,deesser=i=0.3,'
    'acompressor=threshold=-21dB:ratio=2.2:attack=12:release=200:makeup=1.3')
LINES = {L['id']: L for L in CFG['lines']}
def S(i, o=0.0): return LINES[i]['at'] + o
def E(i, o=0.0): return LINES[i]['at'] + LINES[i]['dur'] + o

CH = {'Dm': [38, 45, 50, 53, 57], 'Bb': [34, 46, 50, 53, 58], 'F': [41, 48, 53, 57, 60], 'C': [36, 48, 52, 55, 60],
      'Am': [33, 45, 52, 57, 60], 'Gm': [43, 50, 55, 58, 62], 'A': [33, 45, 52, 57, 61], 'D': [38, 45, 50, 54, 57],
      'G': [43, 50, 55, 59, 62], 'Em': [40, 47, 52, 55, 59], 'Bm': [35, 47, 50, 54, 59], 'A7': [33, 45, 52, 55, 61]}
# Tom's tune: (note, beat, length)
TOM = [(74, 0, 1), (77, 1, 1), (81, 2, 1.5), (79, 3.5, 0.5), (77, 4, 1), (76, 5, 1), (74, 6, 2)]
TOM_END = [(74, 0, 1), (77, 1, 1), (81, 2, 1.5), (79, 3.5, 0.5), (77, 4, 1), (76, 5, 1), (77, 6, 1), (78, 7, 4)]  # ends on F#: D major


def pad(m, t0, chords, beat, gain, bright=1100, oct_=0):
    for i, c in enumerate(chords):
        m.add(strings([hz(n + oct_) for n in CH[c]], beat + 1.6, att=min(1.6, beat * 0.5), rel=1.6, bright=bright), t0 + i * beat, gain)


def tune(m, t0, beat, inst=celesta, gain=0.06, notes=TOM, upto=None, oct_=0, detune=0.0):
    for k, (n, b, d) in enumerate(notes[:upto]):
        m.add(inst(hz(n + oct_) * (1 + detune * (rng.random() - 0.5)), max(2.0, d * beat + 1.5)), t0 + b * beat, gain, pan=0.2 * np.sin(k))


def stinger(m, t, gain=0.3, low=38):
    m.add(strings([hz(n) for n in (low + 12, low + 13, low + 19, low + 24, low + 25)], 3.5, att=0.02, rel=2.8, bright=3000), t, gain * 0.8)
    m.add(boom(5.0, 38), t, gain)


def pluck(f, dur=0.9):  # a plucked string (the shanty figure)
    n = int(dur * SR); t = t_axis(n)
    return lp(saw_voice(f, n), 1600) * np.exp(-t * 6) * np.clip(t / 0.003, 0, 1)


def pluck_bass(f, dur=0.9):
    n = int(dur * SR); t = t_axis(n)
    x = np.sin(2 * np.pi * f * t) + 0.35 * np.sin(4 * np.pi * f * t) * np.exp(-t * 6) + 0.12 * np.sin(6 * np.pi * f * t) * np.exp(-t * 10)
    return lp(x, 900) * np.exp(-t * 3.0) * np.clip(t / 0.006, 0, 1)


def shanty(m, t0, t1, step=0.32, gain=0.05, notes=(62, 69, 74, 69, 62, 69, 72, 69), bass=(38, 38, 36, 38)):
    k, t = 0, t0
    while t < t1:
        m.add(pluck(hz(notes[k % len(notes)])), t, gain, pan=0.25 * (1 if k % 2 else -1))
        if k % 4 == 0: m.add(pluck_bass(hz(bass[(k // 4) % len(bass)])), t, gain * 1.6)
        t += step; k += 1


def drums(m, t0, t1, step=0.42, gain=0.12, fill=True):
    k, t = 0, t0
    while t < t1:
        if k % 4 in (0, 2) or (fill and k % 8 == 7): m.add(taiko(1.4, 60 if k % 4 == 0 else 74), t, gain * (1.0 if k % 4 == 0 else 0.7))
        t += step; k += 1


def fiddle(f, dur):  # a bowed fiddle note: saw + vibrato through a body formant
    n = int(dur * SR); t = t_axis(n)
    vib = 1 + 0.006 * np.sin(2 * np.pi * 5.8 * t) * np.clip(t / 0.15, 0, 1)
    ph = np.cumsum(f * vib) / SR; x = 2 * (ph % 1) - 1
    x = bp(x, 300, 4200) + bp(x, 2400, 3400) * 0.5
    return x * env(n, [(0, 0), (0.02, 1), (max(0.03, dur - 0.04), 0.85), (dur, 0)])


# a jig in D (6/8): the party tune
JIG = [74, 76, 78, 74, 78, 81, 79, 78, 76, 74, 76, 78, 79, 76, 73, 71, 69, 71, 73, 74, 76, 78, 76, 74]


def jig(m, t0, t1, step=0.19, gain=0.05):
    k, t = 0, t0
    while t < t1 - step:
        m.add(fiddle(hz(JIG[k % len(JIG)]), step * 1.05), t, gain, pan=-0.15)
        if k % 3 == 0: m.add(pluck_bass(hz([38, 38, 45, 38, 43, 45, 38, 45][(k // 3) % 8])), t, gain * 1.3, pan=0.1)
        t += step; k += 1


# ------------------------------------------------------------------ sounds of the ship
def ship_bell(f=392.0, dur=6.0):
    return bell(f, dur, ((1, 1, 0.7), (2.0, 0.45, 1.0), (2.76, 0.35, 1.4), (5.4, 0.2, 2), (8.93, 0.1, 3.5)))


def splash(big=1.0):
    n = int(1.6 * SR); t = t_axis(n)
    x = bp(noise(n), 150, 4500) * np.exp(-t * 6) + lp(brown(n), 300) * np.exp(-t * 4) * 0.8
    for _ in range(26):
        f0 = 500 + rng.random() * 1600; d = 0.04; k = int(d * SR); tb = t_axis(k); i = int((0.15 + rng.random() * 1.1) * SR)
        if i + k < n: x[i:i + k] += np.sin(2 * np.pi * np.cumsum(f0 * (1 + 1.8 * tb / d)) / SR) * np.exp(-tb * 50) * 0.3
    return norm(x, big)


def pipe(dur=1.6):  # the bosun's call: a shrill whistle that rises and trills
    n = int(dur * SR); t = t_axis(n)
    f = np.interp(t, [0, 0.25, dur * 0.6, dur], [1500, 2400, 2500, 2100]) * (1 + 0.03 * np.sin(2 * np.pi * 14 * t) * (t > dur * 0.4))
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) + 0.25 * np.sin(4 * np.pi * np.cumsum(f) / SR) + bp(noise(n), 1800, 3200) * 0.12
    return x * env(n, [(0, 0), (0.04, 1), (dur - 0.1, 0.9), (dur, 0)])


def clang(f=520, dur=1.0):  # an iron pot struck with a ladle
    n = int(dur * SR); t = t_axis(n)
    x = sum(a * np.sin(2 * np.pi * f * r * t) * np.exp(-t * d) for r, a, d in ((1, 1, 6), (1.47, 0.6, 8), (2.09, 0.5, 10), (2.83, 0.3, 14), (3.9, 0.2, 18)))
    return x + bp(noise(n), 2000, 7000) * np.exp(-t * 80) * 0.6


def knock(f=700):  # a biscuit knocked on a table
    n = int(0.12 * SR); t = t_axis(n)
    return np.sin(2 * np.pi * f * t) * np.exp(-t * 70) + bp(noise(n), 900, 4000) * np.exp(-t * 90) * 0.5


def scrape(dur=0.8, lo=300, hi=2400):  # stone on wet planks / a knife in wood
    n = int(dur * SR); t = t_axis(n)
    g = np.sin(np.pi * t / dur) ** 1.5 * (0.8 + 0.2 * rng.random(n // 200 + 1).repeat(200)[:n])
    return bp(noise(n), lo, hi) * g


def snore(dur, rate=0.24, level=1.0):
    n = int(dur * SR); t = t_axis(n)
    g = np.maximum(0, np.sin(2 * np.pi * rate * t + rng.random() * 6)) ** 3
    return lp(brown(n) * 0.3 + noise(n) * 0.02, 260) * g * level


def flap(dur, level=1.0):  # canvas in the wind
    n = int(dur * SR); t = t_axis(n)
    g = (0.5 + 0.5 * np.sin(2 * np.pi * 2.2 * t) ** 2) * (0.6 + 0.4 * np.sin(2 * np.pi * 0.31 * t))
    return lp(hp(noise(n), 120), 1400) * g * level


def fill_sail():  # a sail dropping and filling with a crack
    n = int(1.6 * SR); t = t_axis(n)
    return whoosh(1.6, 150, 1600)[:n] * 0.6 + lp(noise(n), 700) * np.exp(-((t - 1.0) * 25) ** 2) * 1.2


def cheer(dur=3.0):  # forty men shouting at once
    n = int(dur * SR); t = t_axis(n)
    x = np.zeros(n)
    for k in range(18):
        f0 = 140 + rng.random() * 120; on = rng.random() * 0.4; ln = 0.6 + rng.random() * (dur - 1.0)
        e = np.clip((t - on) / 0.08, 0, 1) * np.clip((on + ln - t) / 0.5, 0, 1)
        v = saw_voice(f0, n, vib=0.04, phase=rng.random() * 6) * e
        x += bp(v, 400, 1400) * 0.7 + bp(v, 1800, 3000) * 0.25
    return x + bp(noise(n), 400, 3000) * env(n, [(0, 0), (0.2, 1), (dur - 0.5, 0.7), (dur, 0)]) * 0.3


def clap(dur=0.05):
    n = int(dur * SR); t = t_axis(n)
    return bp(noise(n), 900, 4500) * np.exp(-t * 120)


def murmur(dur, level=1.0):
    x = babble(dur) + np.roll(babble(dur), int(0.37 * SR)) * 0.7
    return x * level


def hull(dur, level=1.0):  # below deck: the sea through the planks
    n = int(dur * SR); t = t_axis(n)
    return lp(pink(n), 180) * (0.7 + 0.3 * np.sin(2 * np.pi * 0.09 * t)) * level * 0.5


def sea(t0, t1, level=1.0):
    return calm_sea(t0, t1, level)


def deck(a, t0, t1, level=1.0, gulls=True, crew=0.0):  # the working ship at sea
    a.add(sea(t0, t1, level), t0); a.add(wind(t1 - t0, 0.5 * level, 650), t0)
    a.add(flap(t1 - t0, 0.012 * level), t0)
    k = 0; t = t0 + 0.8
    while t < t1 - 1.2:
        a.add(creak(1.2, 9, 20, 300 + 80 * (k % 3)), t, 0.025 * level, pan=0.3 * np.sin(k)); t += 2.4 + rng.random() * 2.0; k += 1
    if gulls:
        t = t0 + 1.5
        while t < t1 - 0.5: a.add(gull(0.5), t, 0.018 * level, pan=rng.random() - 0.5); t += 3.5 + rng.random() * 4
    if crew: a.add(murmur(t1 - t0, crew), t0, 0.05)


def below(a, t0, t1, level=1.0):
    a.add(hull(t1 - t0, level), t0)
    k = 0; t = t0 + 0.5
    while t < t1 - 1.4:
        a.add(creak(1.4, 8, 16, 260 + 60 * (k % 3)), t, 0.03 * level, pan=0.3 * np.sin(k)); t += 2.0 + rng.random() * 2.2; k += 1


def deck_step():
    return thump(150, 0.2) * 0.8 + bp(noise(int(0.2 * SR)), 600, 3000) * np.exp(-t_axis(int(0.2 * SR)) * 60) * 0.3


# ------------------------------------------------------------------ the score
def score():
    m = Bus(); b = 0.62
    # ---- cold open: a bright sea figure; night; the lantern; "tonight"
    shanty(m, 0.3, S('c1c', -0.3), 0.3, 0.04)
    pad(m, 0.2, ['D', 'G', 'D'], S('c1c') / 3, 0.09, 1600)
    m.add(drone(S('c2a') - S('c1c') + 1.0, hz(38 - 12) * 2, 0.5), S('c1c', -0.2))
    tune(m, S('c1c', 0.4), b, glass, 0.045, upto=4)
    m.add(boom(5, 36), S('c1c', 3.4), 0.3); m.add(glass(hz(74), 5), S('c1c', 3.4), 0.05)  # the lantern lights
    m.add(strings([hz(n) for n in CH['Dm'] + [62, 69]], 5.0, att=0.5, rel=3.0, bright=2000), S('c1d'), 0.2)
    # ---- the berth: dark, close; a low drone, then Tom's tune on celesta when he pulls you up
    m.add(drone(S('c2c') - S('c2a') + 1.0, hz(38 - 12) * 2, 0.35, 0.3, 300), S('c2a'))
    m.add(strings([hz(n) for n in (50, 57, 62)], S('c2c') - S('c2b'), att=3, rel=2, bright=600), S('c2b'), 0.06)
    pad(m, S('c2d'), ['Dm', 'Bb', 'F', 'C', 'Dm', 'Bb', 'Gm', 'A'], 2.6, 0.1, 1000)
    tune(m, S('c2d', 1.0), b, celesta, 0.05)
    tune(m, S('c2e', 0.6), b, celesta, 0.035, upto=5, oct_=12)
    # ---- dawn: gold, D major, warm and wide
    pad(m, S('c3a', -1.4), ['D', 'Bm', 'G', 'A', 'D', 'G', 'Em', 'A'], 2.2, 0.13, 1500)
    sparkle(m, S('c3a', -1.0), S('c3a', 6.0), 2.0, 0.015, (74, 78, 81, 83, 86, 90))
    # the work: a slow rhythm under the holystone
    shanty(m, S('c3b'), S('c3d', -0.3), 0.49, 0.03, notes=(62, 69, 72, 69), bass=(38, 36))
    # breakfast: quiet; Ruth's question lands on a held minor second
    m.add(strings([hz(n) for n in (57, 62, 65)], S('c3f') - S('c3d'), att=2, rel=2, bright=800), S('c3d'), 0.06)
    tune(m, S('c3e', 0.5), b, celesta, 0.035, upto=5)
    m.add(strings([hz(n) for n in (62, 63)], E('x_ruth1') - S('c3f') + 1.0, att=1.5, rel=1.5, bright=2500), S('c3f'), 0.06)
    m.add(boom(4, 40), S('x_ruth1', -0.05), 0.16)
    m.add(glass(hz(81), 4), S('c3g', 1.5), 0.04)  # Tom into the sun
    # ---- the jobs: the shanty, quicker, with a bass
    pad(m, S('c4a'), ['Dm', 'C', 'Dm', 'C', 'Dm', 'Am', 'Dm', 'C', 'Bb', 'C'], (S('c4c') - S('c4a')) / 10, 0.08, 1300)
    shanty(m, S('c4a', 0.2), S('c4b2', -0.2), 0.3, 0.045)
    tune(m, S('c4b2', 0.5), b, celesta, 0.04)  # somebody does half your work
    # the captain: everything drops to a low drone
    m.add(drone(E('x_crane1') - S('c4c') + 0.8, hz(38 - 12) * 2, 0.45, 0.25, 280), S('c4c'))
    m.add(strings([hz(n) for n in (38, 45, 50)], E('x_crane1') - S('c4d') + 0.5, att=1.5, rel=1.5, bright=500), S('c4d'), 0.1)
    # ---- the mast: rising, then frozen; Tom's tune when he comes; the tally
    n_ = S('c5b') - S('c5a', -1.4)
    m.add(strings([hz(n) for n in (50, 57, 62, 64, 69)], n_ + 1, att=n_ * 0.7, rel=1.5, bright=2000), S('c5a', -1.4), 0.1)
    m.add(strings([hz(n) for n in (62, 63, 69, 70)], S('c5d') - S('c5b') + 1, att=1.0, rel=1.5, bright=3500), S('c5b'), 0.06)
    heartbeat(m, S('c5c'), S('c5d', 0.4), 84, 0.13)
    pad(m, S('c5d'), ['D', 'G', 'D', 'A'], (S('c5f') - S('c5d')) / 4, 0.1, 1300)
    tune(m, S('c5d', 0.5), b, celesta, 0.05)
    m.add(strings([hz(n) for n in CH['D'] + [66, 69, 74]], 4.0, att=0.3, rel=2.5, bright=2500), S('c5e'), 0.16)  # you make it
    m.add(drone(S('c6a') - S('c5f') + 0.5, hz(38 - 12) * 2, 0.4, 0.4, 340), S('c5f'))
    m.add(glass(hz(74), 5), S('c5g', 0.4), 0.05); m.add(glass(hz(75), 5), S('c5g', 2.6), 0.035)
    stinger(m, S('c5h', 3.0), 0.16)
    # ---- the chase: drums and the shanty, fast; the flag; the surrender (major)
    m.add(strings([hz(n) for n in (57, 62, 69)], 3, att=0.3, rel=2, bright=2500), S('c6a', 1.6), 0.08)
    drums(m, S('c6b', 0.4), S('c6e'), 0.4, 0.12)
    shanty(m, S('c6b', 0.4), S('c6e'), 0.2, 0.04, notes=(62, 69, 74, 72, 69, 74, 77, 74), bass=(38, 36, 34, 36))
    pad(m, S('c6b', 0.4), ['Dm', 'Bb', 'C', 'Dm', 'Dm', 'Bb', 'C', 'A', 'Dm', 'Bb', 'C', 'A'], (S('c6e') - S('c6b', 0.4)) / 12, 0.1, 1800)
    m.add(boom(6, 34), S('c6e', 1.4), 0.32); m.add(strings([hz(n) for n in CH['Dm'] + [62, 65]], 4, att=0.05, rel=3, bright=2500), S('c6e', 1.4), 0.18)
    pad(m, S('c6f', 2.0), ['D', 'G', 'A', 'D'], (S('c6g') - S('c6f', 2.0)) / 4, 0.12, 1600)
    shanty(m, S('c6g'), S('c6h', -0.3), 0.3, 0.045, notes=(62, 66, 69, 66, 62, 66, 71, 69), bass=(38, 43, 45, 38))
    # sent to the cabin: thin, curious
    m.add(strings([hz(n) for n in (62, 69, 76)], S('c7a') - S('c6h') + 1, att=2, rel=2, bright=1500), S('c6h'), 0.06)
    # ---- the cabin: sunlight; the old book; Thomas Wick; the open door
    m.add(strings([hz(n) for n in CH['F'] + [64, 69]], S('c7b') - S('c7a', -1.4) + 1, att=2.5, rel=2.5, bright=1400), S('c7a', -1.4), 0.1)
    sparkle(m, S('c7a'), S('c7b'), 1.2, 0.014, (77, 81, 84, 88))
    m.add(drone(S('c8a') - S('c7b'), hz(38 - 12) * 2, 0.35, 0.3, 300), S('c7b'))
    tune(m, S('c7c', 0.6), b, glass, 0.04, upto=5, oct_=-12)
    stinger(m, S('c7e', 0.9), 0.22)  # Thomas Wick
    m.add(glass(hz(74), 5), S('c7f', 0.3), 0.04); m.add(glass(hz(75), 5), S('c7g', 0.3), 0.045)
    m.add(strings([hz(n) for n in (50, 51, 57, 62, 63)], 4, att=0.02, rel=3, bright=3000), S('c7h', 1.8), 0.14)  # you spin around
    m.add(boom(5, 34), S('c7h', 5.6), 0.28)  # the door is open
    # ---- sunset: the fiddle (in the scene) until nobody laughs; then the drone; Ruth
    pad(m, S('c8a', -1.6), ['D', 'A'], (S('c8a', 4.0) - S('c8a', -1.6)) / 2, 0.08, 1500)
    m.add(drone(S('c8e') + 3.0 - S('c8c'), hz(38 - 12) * 2, 0.4, 0.3, 300), S('c8c'))
    m.add(strings([hz(n) for n in (50, 57, 62, 63)], E('x_ruth2') - S('c8c2') + 1, att=2, rel=2, bright=900), S('c8c2'), 0.08)
    tune(m, S('c8e', 0.2), b, glass, 0.04, upto=4)
    # ---- midnight: the bell, the lantern, Tom (on glass), the captain
    m.add(drone(E('x_crane3') - S('c9a', -2.0) + 1.0, hz(38 - 12) * 2, 0.45, 0.3, 300), S('c9a', -2.0))
    m.add(strings([hz(n) for n in (74, 75)], S('c9c') - S('c9b') + 1, att=2, rel=2, bright=4000), S('c9b'), 0.03)
    m.add(boom(6, 34), S('c9c', 3.6), 0.3); m.add(glass(hz(74), 6), S('c9c', 3.6), 0.05)
    m.add(strings([hz(n) for n in (50, 57, 62, 65, 69)], S('c9e') - S('c9d') + 1, att=1, rel=2, bright=1800), S('c9d'), 0.1)
    tune(m, S('c9e', 0.4), b * 1.1, glass, 0.05, detune=0.02)
    m.add(strings([hz(n) for n in (38, 45, 50, 53)], E('x_tom3') - S('x_tom3') + 1, att=1.5, rel=2, bright=600), S('x_tom3', -0.2), 0.07)
    m.add(whoosh(1.6, 3000, 300), S('c9f', 4.2), 0.04)  # Tom is gone
    m.add(strings([hz(n) for n in (38, 45, 50, 57)], E('x_crane3') - S('x_crane3') + 1.5, att=1.5, rel=2.5, bright=600), S('x_crane3', -0.2), 0.08)
    # ---- dawn: north; Sandy Bay; the captain; years: Tom's tune, whole
    pad(m, S('c10a', -1.6), ['Dm', 'Bb', 'F', 'C'], (S('c10b') - S('c10a', -1.6)) / 4, 0.1, 1300)
    stinger(m, S('c10b', 3.0), 0.22, low=36)  # three warships
    m.add(strings([hz(n) for n in (36, 43, 48, 51)], S('c10c') - S('c10b'), att=1, rel=2, bright=700), S('c10b'), 0.1)
    pad(m, S('c10c'), ['D', 'Bm', 'G', 'A', 'D', 'G', 'D', 'A'], (S('c10e') - S('c10c')) / 8, 0.12, 1500)
    tune(m, S('c10d', 0.5), b * 1.1, celesta, 0.05)
    m.add(strings([hz(n) for n in CH['Dm'] + [65, 69]], S('c10f') - S('c10e') + 1, att=2, rel=2, bright=1200), S('c10e'), 0.1)
    m.add(boom(6, 34), S('c10f', 0.6), 0.28); m.add(glass(hz(74), 6), S('c10f', 0.6), 0.05)  # "You weren't." the lantern
    pad(m, S('c10g'), ['Dm', 'Bb', 'Gm', 'D'], 2.4, 0.13, 1600)
    tune(m, S('c10g', 0.2), b * 1.05, glass, 0.055, notes=TOM_END)
    m.add(strings([hz(n) for n in CH['D'] + [66, 69, 74]], DUR - S('c10g', 9.0) + 0.5, att=1.5, rel=3.0, bright=1800), S('c10g', 9.0), 0.18)
    return m.x


# ------------------------------------------------------------------ effects
def fx():
    a = Bus()
    # ---- cold open: a summer sea; then night, the lantern
    deck(a, 0, S('c1c', -0.3), 1.0, crew=0.6)
    a.add(sea(S('c1c', -0.3), S('c2a', -1.2), 0.7), S('c1c', -0.3)); a.add(wind(S('c2a', -1.2) - S('c1c', -0.3), 0.4, 500), S('c1c', -0.3))
    a.add(flame(0.8), S('c1c', 3.2), 0.2); a.add(lantern_on(), S('c1c', 3.2), 0.25)
    heartbeat(a, S('c1d'), S('c2a', -1.4), 70, 0.1)
    # ---- the berth: snoring men, the hull working, the sea through the planks
    t0, t1 = S('c2a', -1.2), S('c3a', -1.6)
    below(a, t0, t1, 1.0)
    a.add(snore(S('c2c', 0.4) - t0, 0.21, 1.0), t0, 0.05, pan=-0.3); a.add(snore(S('c2c', 0.4) - t0, 0.17, 1.0), t0 + 1.3, 0.04, pan=0.35)
    a.add(pipe(1.7), S('c2c', 0.1), 0.06)  # the bosun's whistle
    a.add(thump(110, 0.3), S('c2c', 2.85), 0.25); a.add(creak(0.9, 18, 40, 500), S('c2c', 2.9), 0.06)  # the boot; the hammock
    a.add(thump(90, 0.4), S('c2c', 3.25), 0.3); a.add(thump(140, 0.25), S('c2c', 3.35), 0.15)  # you hit the floor
    a.add(murmur(t1 - S('c2c', 2.0), 0.5), S('c2c', 2.0), 0.03)  # the berth wakes up
    a.add(bp(noise(int(0.6 * SR)), 400, 3000) * env(int(0.6 * SR), [(0, 0), (0.1, 1), (0.6, 0)]), S('c2d', 1.0), 0.03)  # cloth
    steps(a, S('c2e'), S('c3a', -1.8), 0.55, lambda: thump(160, 0.2), 0.05)
    # ---- dawn on deck
    deck(a, S('c3a', -1.6), S('c3d', -0.2), 0.9)
    a.add(creak(1.0, 10, 25, 600), S('c3a', 3.5), 0.05)  # the ladder
    t = S('c3b', 0.2)
    while t < S('c3c', 3.0): a.add(scrape(0.85, 250, 1800), t, 0.05, pan=-0.1); a.add(scrape(0.8, 280, 2000), t + 0.45, 0.035, pan=0.2); t += 0.98
    t = S('c3c', -0.2) + (np.pi / 2) / 6
    while t < S('c3d', -0.3): a.add(clang(520, 0.9), t, 0.06, pan=0.25); t += 2 * np.pi / 6  # the cook's pot
    # ---- breakfast below
    below(a, S('c3d', -0.2), S('c4a', -1.2), 0.8)
    a.add(murmur(S('c4a', -1.2) - S('c3d', -0.2), 0.7), S('c3d', -0.2), 0.04)
    t = S('c3d', 3.0) + (np.pi / 2) / 9
    while t < S('c3d', 5.0): a.add(knock(720), t, 0.09); t += 2 * np.pi / 9
    for k in range(4): a.add(knock(2400) * 0.2, S('c3d', 3.35 + k * 0.15), 0.03)  # weevils on the table
    steps(a, S('c3g', 0.3), S('c3g', 3.6), 0.5, lambda: thump(160, 0.2), 0.05)
    a.add(creak(1.2, 10, 25, 600), S('c3g', 3.6), 0.05)
    # ---- the jobs: a busy deck
    deck(a, S('c4a', -1.2), S('c4d', 1.5), 1.0, crew=1.0)
    a.add(splash(0.8), S('c4b', 3.3), 0.08, pan=0.4)
    steps(a, S('c4b', 9.0), S('c4b', 11.2), 0.28, deck_step, 0.07)
    a.add(sea(S('c4d', 1.5), S('c5a', -1.4), 0.9), S('c4d', 1.5)); a.add(wind(S('c5a', -1.4) - S('c4d', 1.5), 0.4, 600), S('c4d', 1.5))  # the deck goes quiet
    steps(a, S('c4d', -0.2), S('c4d', 5.5), 0.7, lambda: thump(120, 0.25), 0.08)  # the captain's boots
    # ---- the mast: the wind grows with height, the rigging creaks
    t0, t1 = S('c5a', -1.4), S('c6a', -1.2)
    a.add(sea(t0, t1, 0.7), t0); a.add(wind(t1 - t0, 1.0, 750), t0); a.add(flap(t1 - t0, 0.02), t0)
    for k in range(int((t1 - t0) / 2.5)): a.add(creak(1.4, 6, 14, 380), t0 + 0.6 + k * 2.5, 0.035, pan=0.3 * np.sin(k))
    for tt in (S('c5b', 1.0), S('c5b', 5.0), S('c5e', 0.5)): a.add(gull(0.5), tt, 0.025, pan=rng.random() - 0.5)
    t = S('c5h', -0.2)
    while t < S('c5h', -0.2) + 0.35 * (S('c6a', -1.2) - S('c5h', -0.2)): a.add(scrape(0.3, 1200, 5000), t, 0.04); t += 2 * np.pi / 7  # the knife
    # ---- the chase
    t0, t1 = S('c6a', -1.2), S('c6c', -0.2)
    a.add(sea(t0, t1, 1.1), t0); a.add(wind(t1 - t0, 1.2, 800), t0)
    for k in range(6): a.add(ship_bell(392, 1.2), S('c6b', 0.6 + k * 0.32), 0.05)  # the alarm
    a.add(murmur(t1 - S('c6b', 0.5), 1.5), S('c6b', 0.5), 0.05)
    steps(a, S('c6b', 0.8), S('c6b', 3.2), 0.18, deck_step, 0.05, pan=0.2)
    a.add(fill_sail(), S('c6b', 3.4), 0.12); a.add(fill_sail(), S('c6b', 4.3), 0.1, pan=-0.3)
    a.add(flap(t1 - S('c6b', 3.4), 0.03), S('c6b', 3.4))
    below(a, S('c6c', -0.2), S('c6c', 5.4), 0.8)
    steps(a, S('c6c', 1.6), S('c6c', 5.4), 0.3, lambda: thump(160, 0.2), 0.07)
    t0, t1 = S('c6c', 5.4), S('c6g', -0.2)
    a.add(sea(t0, t1, 1.2), t0); a.add(wind(t1 - t0, 1.0, 800), t0); a.add(flap(t1 - t0, 0.025), t0)
    a.add(murmur(t1 - t0, 1.0), t0, 0.04)
    steps(a, t0, S('c6c', 9.0), 0.28, deck_step, 0.07)
    a.add(creak(2.5, 30, 60, 900), S('c6e', 0.3), 0.05); a.add(flap(3.0, 0.08), S('c6e', 1.0), 1.0, pan=0.2)  # the halyard, the flag
    a.add(fill_sail() * 0.7, S('c6f', 3.0), 0.08, pan=-0.4)  # her sails come down
    # ---- the crew is happy
    deck(a, S('c6g', -0.2), S('c7a', -1.4), 0.9, crew=1.4)
    a.add(cheer(3.2), S('c6g', 0.2), 0.08)
    a.add(B.creak(1.4, 14, 30, 420), S('c6h', 5.8), 0.06)  # the cabin door
    # ---- the cabin: a quiet room, the sea outside
    t0, t1 = S('c7a', -1.4), S('c8a', -1.8)
    a.add(hull(t1 - t0, 0.6), t0); a.add(sea(t0, t1, 0.25), t0)
    for k in range(int((t1 - t0) / 4.5)): a.add(creak(1.4, 6, 12, 300), t0 + 1.0 + k * 4.5, 0.02, pan=0.3)
    steps(a, S('c7a', -1.4), S('c7a', 2.0), 0.6, lambda: thump(170, 0.2), 0.04)
    a.add(thump(260, 0.15), S('c7b', 1.6), 0.06); a.add(paper(0.6), S('c7c', 0.2), 0.06); a.add(paper(0.7), S('c7d', 0.2), 0.07)
    a.add(creak(0.9, 6, 14, 240), S('c7h', 0.6), 0.12)  # a floorboard
    a.add(whoosh(0.5, 400, 1600), S('c7h', 1.8), 0.04)  # you spin round
    # ---- sunset: the party
    t0, t1 = S('c8a', -1.8), S('c9a', -2.0)
    a.add(sea(t0, t1, 0.8), t0); a.add(wind(t1 - t0, 0.4, 550), t0)
    jig_end = S('c8c', 0.3)
    jig(a, S('c8a', -1.6), jig_end, 0.19, 0.045)
    t = S('c8a', -1.6)
    while t < jig_end: a.add(clap(), t, 0.04, pan=0.3 * np.sin(t)); a.add(clap(), t + 0.57, 0.035, pan=-0.2); t += 1.14
    a.add(murmur(jig_end - t0, 1.2), t0, 0.05); a.add(cheer(2.0), S('c8a', 3.0), 0.04)
    a.add(scrape(0.25, 600, 3000), jig_end, 0.04)  # the bow scrapes and stops
    a.add(clang(700, 1.0), S('c8c2', 1.05), 0.07); a.add(clang(900, 0.5), S('c8c2', 1.25), 0.03)  # the ladle hits the deck
    steps(a, S('c8c2', 3.8), S('c8c2', 7.0), 0.62, lambda: thump(120, 0.25), 0.07)
    steps(a, S('c8d'), S('c8d', 4.0), 0.55, deck_step, 0.05)
    for tt in (S('c8a', 1.0), S('c8d', 1.0)): a.add(gull(0.5), tt, 0.02)
    # ---- midnight: calm sea, the bell, the lantern
    t0, t1 = S('c9a', -2.0), S('c10a', -1.8)
    a.add(sea(t0, t1, 0.8), t0); a.add(wind(t1 - t0, 0.35, 450), t0)
    for k in range(int((t1 - t0) / 3.2)): a.add(creak(1.4, 6, 12, 300), t0 + 1.0 + k * 3.2, 0.025, pan=0.4 * np.sin(k))
    for k in range(4): a.add(ship_bell(392, 3.0), S('c9c', 0.4 + k * 0.8), 0.07); a.add(ship_bell(392, 3.0), S('c9c', 0.65 + k * 0.8), 0.06)
    a.add(flame(0.8), S('c9c', 3.6), 0.2); a.add(lantern_on(), S('c9c', 3.6), 0.25)
    a.add(crackle(t1 - S('c9c', 4.0), 3, 1500, 5000), S('c9c', 4.0), 0.02)
    a.add(thump(200, 0.15), S('c9f', 0.2), 0.05)  # a hand on your shoulder
    # ---- dawn: the turn; the bay; years
    deck(a, S('c10a', -1.8), S('c10b', -0.2), 0.9)
    a.add(creak(3.0, 4, 10, 220), S('c10a', 2.0), 0.08)  # the rudder over
    a.add(sea(S('c10b', -0.2), S('c10c', -0.2), 0.5), S('c10b', -0.2)); a.add(wind(S('c10c') - S('c10b'), 0.6, 400), S('c10b', -0.2))
    deck(a, S('c10c', -0.2), S('c10f', -0.4), 0.8)
    t0 = S('c10f', -0.4)
    a.add(sea(t0, DUR - 0.2, 0.8), t0); a.add(wind(DUR - 0.2 - t0, 0.4, 450), t0)
    a.add(flame(0.8), S('c10f', 0.6), 0.2); a.add(lantern_on(), S('c10f', 0.6), 0.25)
    for k in range(int((DUR - t0) / 3.5)): a.add(creak(1.4, 6, 12, 300), t0 + 1.0 + k * 3.5, 0.02, pan=0.3)
    return a.x


# ------------------------------------------------------------------ voices: dry and close
def voices():
    nar, dlg = np.zeros((2, N)), np.zeros((2, N)); act = np.zeros(N)
    nd = os.path.join(BUILD, 'narration')
    for L in CFG['lines']:
        src = os.path.join(nd, L['id'] + '.trim.wav')
        i = int(round(L['at'] * SR))
        if not L.get('who'):
            x = norm(ffmpeg_to_48k(src, NARR_FX), 0.8); y = np.vstack([x, x]); bus = nar
        else:
            x = norm(ffmpeg_to_48k(src, DLG_FX), 0.74)
            if L['id'] == 'x_tom3':  # Tom by the lantern: dry, with only a barely-there tail
                x = np.concatenate([x, np.zeros(int(1.0 * SR))])
                y = np.vstack([x, x]) + convolve(np.vstack([x, x]), reverb_ir(0.9, 0.015, 3500)) * 0.06
            else:
                y = np.vstack([x, x])
            bus = dlg
        m = min(y.shape[1], N - i); bus[:, i:i + m] += y[:, :m]
        act[i:i + int((L['dur'] + 0.2) * SR)] = 1
    return nar, dlg, np.clip(signal.sosfiltfilt(B.sos('lowpass', 3), act), 0, 1)


def write(path, x):
    pcm = (np.clip(x.T, -1, 1) * 32767).astype(np.int16)
    w = wave.open(path, 'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes()); w.close()


if __name__ == '__main__':
    print('voices…'); nar, dlg, act = voices()
    print('score…'); mus = score()
    print('fx…'); amb = fx()
    bed = mus * 0.55 * (1 - 0.3 * act) + amb * 0.8
    vo = nar + dlg
    mix = vo + B.sidechain(bed, vo, act, margin_db=11)
    mix = np.tanh(mix * 1.1) / 1.1
    f = int(2.0 * SR); mix[:, -f:] *= np.linspace(1, 0, f)
    raw = os.path.join(BUILD, 'soundtrack_raw.wav'); write(raw, mix)
    final = os.path.join(BUILD, 'soundtrack.wav')
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', raw, '-af', 'loudnorm=I=-14:TP=-1.5:LRA=13', '-ar', str(SR), final], check=True)
    db = lambda s: 20 * np.log10(np.sqrt((s ** 2).mean()) + 1e-9)
    sc = B.sidechain(bed, vo, act, margin_db=11); worst = (99, '')
    for Ln in CFG['lines']:
        i = int(Ln['at'] * SR); j = i + int(1.5 * SR)
        worst = min(worst, (db(vo[:, i:j]) - db(sc[:, i:j]), Ln['id']))
    print('wrote', final, f"{mix.shape[1] / SR:.2f}s | worst voice-over-bed margin {worst[0]:.1f} dB ({worst[1]})")
