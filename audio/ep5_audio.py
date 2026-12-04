#!/usr/bin/env python3
"""LOST LEGENDS Ep. 005 soundtrack: "What If You Found a Ship Frozen in Ice for 200 Years?"
Narration, ducking and mastering come from build_audio.py; this file supplies the score, the FX and the
voices. Timings mirror film/js/ep5/shots.js and script/ep5/narration.json.
Usage: EP=5 python3 audio/tts.py && EP=5 python3 audio/layout.py && python3 audio/ep5_audio.py

The sound of the Arctic at night: a low bowed drone, glassy celesta, wind, and the ice itself, which
"sings" (the falling laser-like pings real sea ice makes as it shifts). The theme is a lonely five-note
figure in D minor. Under the aurora it lifts into F major; in the cabin it plays out of tune; in the
escape it becomes a driving ostinato; at dawn it resolves in D major.

The voices: every character speaks in a natural Kokoro voice of its own (no pitch shifting, which is what
made earlier episodes sound robotic). Dialogue gets a warm EQ and the room it's spoken in: open ice (a dry,
cold space with a faint slap off the hull), or the small wooden cabin. The ghost's "Welcome aboard." is the
captain's own voice, close and soft, with a long cold tail.
"""
import os, sys
os.environ['EP'] = '5'
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from scipy import signal
import build_audio as B
from build_audio import (SR, N, DUR, CFG, BUILD, Bus, rng, t_axis, lp, hp, bp, noise, pink, brown, env, norm, reverb_ir, convolve, wet,
                         strings, bell, celesta, boom, creak, thump, whoosh, calm_sea, paper, taiko, ffmpeg_to_48k, saw_voice)

def hz(n): return 440.0 * 2 ** ((n - 69) / 12)
D1, A1, Bb1, C2, D2, E2, F2, G2, A2, Bb2, C3, D3, E3, F3, G3, A3, Bb3, C4 = 26, 33, 34, 36, 38, 40, 41, 43, 45, 46, 48, 50, 52, 53, 55, 57, 58, 60
Cs3, Fs3, B2 = 49, 54, 47
CH = {'Dm': [D2, A2, D3, F3, A3], 'Bb': [Bb1, F2, Bb2, D3, F3], 'F': [F2, C3, F3, A3, C4], 'C': [C2, G2, C3, E3, G3],
      'Gm': [G2, D3, G3, Bb3, 62], 'A': [A1, E2, A2, Cs3, E3], 'Fmaj7': [F2, C3, A3, 64, 69], 'D': [D2, A2, D3, Fs3, A3],
      'G': [G2, D3, G3, B2 + 12, 62], 'Bm': [B2 - 12, 42, B2, D3, Fs3], 'Am': [A1, E2, A2, C3, E3]}
# the lonely theme: (note, beat, length)
THEME = [(74, 0, 1), (77, 1, 1), (76, 2, 0.5), (72, 2.5, 0.5), (69, 3, 2), (74, 5, 1), (72, 6, 0.5), (70, 6.5, 0.5), (69, 7, 2.5)]
THEME_MAJ = [(74, 0, 1), (78, 1, 1), (76, 2, 0.5), (73, 2.5, 0.5), (74, 3, 3)]


# ------------------------------------------------------------------ instruments
def pad(m, t0, chords, beat, gain, bright=1200, trem=0.0, oct_=0):
    for i, c in enumerate(chords):
        m.add(strings([hz(n + oct_) for n in CH[c]], beat + 1.6, att=min(1.6, beat * 0.5), rel=1.6, bright=bright, trem=trem), t0 + i * beat, gain)


def glass(f, dur=3.0):  # a struck wine glass: pure, long, with a slow beat
    n = int(dur * SR); t = t_axis(n)
    x = np.sin(2 * np.pi * f * t) * (1 + 0.15 * np.sin(2 * np.pi * 1.3 * t)) * np.exp(-t * 0.9) + 0.2 * np.sin(2 * np.pi * f * 2.76 * t) * np.exp(-t * 3)
    return x * np.clip(t / 0.01, 0, 1)


def theme(m, t0, beat, inst=celesta, gain=0.08, upto=None, detune=0.0, notes=THEME, oct_=0, pan=0.25):
    for k, (n, b, d) in enumerate(notes[:upto]):
        f = hz(n + oct_) * (1 + detune * (rng.random() - 0.5))
        m.add(inst(f, max(2.0, d * beat + 1.5)), t0 + b * beat, gain, pan=pan * np.sin(k))


def drone(dur, f=hz(D2), level=1.0, beat=0.17, bright=380):
    n = int(dur * SR)
    x = lp(saw_voice(f, n) + saw_voice(f * 1.5 * (1 + beat / 100), n) * 0.5 + saw_voice(f * 2.003, n) * 0.35, bright)
    e = env(n, [(0, 0), (min(4, dur * 0.3), 1), (dur - min(3, dur * 0.3), 1), (dur, 0)])
    return np.vstack([x, np.roll(x, 700)]) * e * 0.5 * level


def sparkle(m, t0, t1, rate=3.0, gain=0.03, notes=(74, 76, 77, 81, 84, 86, 88, 89, 93)):
    t = t0
    while t < t1:
        m.add(celesta(hz(notes[rng.integers(len(notes))]), 2.5), t, gain * (0.5 + rng.random()), pan=rng.random() * 1.4 - 0.7)
        t += rng.exponential(1 / rate)


def pluck(f, dur=0.35):
    n = int(dur * SR); t = t_axis(n)
    return lp(saw_voice(f, n, vib=0.0), 1400) * np.exp(-t * 9) * np.clip(t / 0.003, 0, 1)


def ostinato(m, t0, t1, notes, step, gain, pan=0.2):
    k = 0; t = t0
    while t < t1:
        m.add(pluck(hz(notes[k % len(notes)])), t, gain, pan=pan * (1 if k % 2 else -1)); t += step; k += 1


def heartbeat(m, t0, t1, bpm=62, gain=0.25):
    t = t0
    while t < t1:
        m.add(lp(taiko(0.5, 48), 200), t, gain); m.add(lp(taiko(0.5, 44), 200), t + 0.26, gain * 0.7); t += 60 / bpm


def stinger(m, t, gain=0.3, low=True):
    m.add(strings([hz(n) for n in (50, 51, 57, 62, 63)], 3.5, att=0.02, rel=2.8, bright=3000), t, gain * 0.9)  # a cluster with a minor second
    if low: m.add(boom(5.0, 38), t, gain)


# ------------------------------------------------------------------ the score
def score():
    m = Bus(); b = 60 / 66  # slow
    # ---- cold open: the aurora, the ship, the helmsman, the captain
    m.add(drone(26.5, hz(D2), 0.55), 0)
    sparkle(m, 1.0, 26.0, 0.9, 0.018)
    theme(m, 3.0, b, glass, 0.05, upto=5)
    m.add(strings([hz(n) for n in (38, 45, 53, 57)], 9.0, att=3, rel=3, bright=700), 9.0, 0.16)
    theme(m, 12.0, b, celesta, 0.045, upto=5, oct_=-12)
    m.add(strings([hz(n) for n in (38, 39, 45)], 5.0, att=1.5, rel=2, bright=600), 17.7, 0.14)  # the helmsman (a minor second)
    m.add(glass(hz(75), 4), 22.33, 0.05, pan=-0.3)  # the captain: one wrong note
    m.add(drone(4.0, hz(D1) * 2, 0.4, 0.5, 250), 22.33)
    # title: a swell, a bell
    m.add(strings([hz(n) for n in CH['Dm'] + [69, 74]], 6.5, att=0.8, rel=3.5, bright=2200), 26.6, 0.26)
    m.add(boom(5, 40), 27.2, 0.3); m.add(bell(hz(62), 6), 27.2, 0.06); m.add(bell(hz(74), 5), 27.25, 0.04, pan=0.3)
    theme(m, 27.6, b * 0.8, celesta, 0.06, upto=5)
    # ---- II · the Northern Star, three days in the ice
    pad(m, 33.0, ['Dm', 'Bb', 'F', 'C', 'Dm', 'Bb', 'Gm', 'A'], 3.1, 0.16, 1000)
    theme(m, 39.5, b, celesta, 0.05, upto=5)
    m.add(drone(24.6, hz(D2), 0.35), 33.0)
    # the sky catches fire: F major, light everywhere
    m.add(strings([hz(n) for n in CH['Fmaj7'] + [72, 76]], 13, att=4, rel=4, bright=2600, trem=0.0), 57.6, 0.24)
    sparkle(m, 58.5, 70.0, 5.0, 0.035, (77, 79, 81, 84, 86, 88, 89, 91, 93, 96))
    pad(m, 64.0, ['F', 'C', 'Bb'], 2.2, 0.15, 2000, oct_=12)
    theme(m, 61.0, b * 0.9, glass, 0.045, notes=[(77, 0, 1), (81, 1, 1), (79, 2, 0.5), (76, 2.5, 0.5), (77, 3, 3)])
    # "there's a ship out there": the music falls away to a drone and a held cluster
    m.add(drone(18.7, hz(D2), 0.5, 0.4), 70.27)
    m.add(strings([hz(n) for n in (50, 57, 63)], 9, att=2.5, rel=3, bright=900), 72.7, 0.14)
    m.add(boom(5, 36), 72.9, 0.18)
    heartbeat(m, 79.4, 88.9, 56, 0.12)
    # ---- III · across the ice: a walking pulse
    pad(m, 88.94, ['Dm', 'Dm', 'Bb', 'Bb', 'Gm', 'Gm', 'A', 'A'] * 2, 2.6, 0.12, 900)
    ostinato(m, 97.9, 110.5, [62, 65, 69, 65, 62, 65, 70, 65], 0.45, 0.022)
    theme(m, 92.0, b, celesta, 0.04, upto=5)
    m.add(strings([hz(n) for n in (38, 45, 50, 53, 57, 62)], 6, att=2.5, rel=3, bright=1500), 106.48, 0.18)  # she looms
    m.add(glass(hz(81), 3.5), 112.6, 0.04); m.add(glass(hz(77), 3.5), 113.6, 0.04); m.add(glass(hz(74), 4), 114.6, 0.05)  # the letters appear
    m.add(boom(5, 38), 115.8, 0.2)
    m.add(drone(15.0, hz(D2), 0.5), 118.0)
    theme(m, 122.6, b, glass, 0.04, upto=5, oct_=-12)
    m.add(boom(6, 33), 127.6, 0.32); m.add(bell(hz(50), 7), 127.6, 0.07)  # 1691
    # ---- IV · aboard: almost nothing
    m.add(drone(37.0, hz(D2), 0.6, 0.6), 133.6)
    m.add(strings([hz(n) for n in (74, 75)], 12, att=4, rel=4, bright=4000), 136.0, 0.05)  # a high, thin minor second
    stinger(m, 140.3, 0.22)  # the helmsman
    sparkle(m, 144.0, 150.0, 0.6, 0.015, (74, 75, 81, 87))
    heartbeat(m, 147.6, 158.6, 60, 0.12)
    m.add(strings([hz(n) for n in (50, 56)], 4, att=0.5, rel=3, bright=800), 156.0, 0.12)
    heartbeat(m, 158.7, 165.4, 76, 0.16)
    m.add(boom(5, 40), 165.45, 0.35)  # the door gives
    # ---- V · the cabin: the theme, out of tune
    m.add(drone(55.0, hz(D2), 0.45, 0.9, 300), 170.6)
    theme(m, 172.0, b * 1.1, celesta, 0.04, upto=5, detune=0.03)
    m.add(strings([hz(n) for n in (62, 63, 69)], 10, att=3, rel=4, bright=1800), 176.0, 0.08)
    theme(m, 191.5, b * 1.2, glass, 0.03, detune=0.04, oct_=-12)
    m.add(strings([hz(n) for n in (38, 45, 51)], 8, att=3, rel=3, bright=700), 202.9, 0.14)
    heartbeat(m, 205.5, 218.0, 64, 0.12)
    m.add(strings([hz(n) for n in (74, 75, 81)], 4, att=1.5, rel=1.5, bright=3500), 214.7, 0.08)
    stinger(m, 218.98, 0.3)  # right after "Today."
    m.add(boom(4, 46), 220.1, 0.2); m.add(glass(hz(86), 4), 220.15, 0.04)  # the candle
    heartbeat(m, 222.1, 225.6, 96, 0.18)
    # ---- VI · the escape: a driving ostinato in D minor
    bt = 60 / 132
    m.add(strings([hz(n) for n in (38, 45, 50, 53)], 6, att=0.3, rel=1, bright=1200), 225.7, 0.18)
    for k, tt in enumerate(np.arange(226.2, 262.8, bt * 2)):
        m.add(taiko(1.2, 58 if k % 4 else 52), tt, 0.16 + 0.06 * (tt > 239.8))
    ostinato(m, 226.2, 262.8, [50, 53, 57, 53, 50, 53, 58, 53, 50, 53, 57, 53, 49, 52, 57, 52], bt / 2, 0.03)
    pad(m, 226.2, ['Dm', 'Dm', 'Bb', 'Bb', 'Gm', 'Gm', 'A', 'A'] * 2, bt * 8, 0.12, 1600, trem=7.0)
    m.add(boom(6, 36), 239.9, 0.38)  # the crack opens
    for tt in (245.75, 247.45): m.add(taiko(1.5, 46), tt, 0.25)
    m.add(strings([hz(n) for n in (50, 57, 62, 65, 69, 74)], 4, att=1.6, rel=0.6, bright=3000), 249.4, 0.22)  # your jump
    m.add(boom(5, 42), 251.3, 0.3)
    stinger(m, 252.3, 0.28, low=False)  # the slip
    m.add(strings([hz(n) for n in CH['F'] + [72]], 7, att=0.6, rel=3, bright=1500), 256.5, 0.2)  # his hand
    # you look back: silence, then the helmsman
    m.add(strings([hz(n) for n in (74, 75)], 7, att=2, rel=3, bright=4000), 263.0, 0.06)
    stinger(m, 267.6, 0.42)
    m.add(drone(7.0, hz(D2), 0.6, 1.2), 267.6)
    # ---- VII · dawn: D major, at last
    pad(m, 275.2, ['D', 'Bm', 'G', 'A', 'D', 'Bm', 'G', 'A'], 3.5, 0.15, 1600)
    theme(m, 278.5, b, celesta, 0.05, notes=THEME_MAJ)
    m.add(glass(hz(86), 3), 292.6, 0.03)  # the pen
    m.add(strings([hz(n) for n in (50, 57, 62, 66)], 8, att=2, rel=3, bright=1400), 296.5, 0.12)
    m.add(strings([hz(n) for n in (38, 45, 51, 57)], 7, att=2, rel=3, bright=800), 304.3, 0.16)  # the cabin again
    theme(m, 305.0, b * 1.15, celesta, 0.035, upto=5, detune=0.03)
    m.add(drone(17.0, hz(D2), 0.45), 310.0)
    sparkle(m, 310.0, 324.0, 1.2, 0.02)
    theme(m, 315.5, b, glass, 0.05)
    m.add(strings([hz(n) for n in CH['Dm'] + [69, 74, 77]], 9, att=2.5, rel=5, bright=1800), 317.5, 0.2)
    m.add(bell(hz(62), 6), 320.8, 0.05)
    return m.x


# ------------------------------------------------------------------ sound effects
def wind(dur, level=1.0, fc=520, gust=0.09):
    n = int(dur * SR); t = t_axis(n)
    g = 0.55 + 0.45 * np.sin(2 * np.pi * gust * t + rng.random() * 6) * np.sin(2 * np.pi * gust * 1.7 * t + rng.random() * 6)
    x = np.vstack([bp(pink(n), fc * 0.4, fc * 2.2), bp(pink(n), fc * 0.4, fc * 2.2)]) * g
    howl = bp(noise(n), fc * 1.9, fc * 2.1, 2) * (0.5 + 0.5 * g) * 0.4
    x = x + np.vstack([howl, np.roll(howl, 900)])
    return x * env(n, [(0, 0), (min(1.0, dur / 3), 1), (dur - min(1.0, dur / 3), 1), (dur, 0)]) * 0.03 * level


def ice_ping(f0=3800, f1=220, dur=0.9):  # the dispersive "pew" of shifting sea ice
    n = int(dur * SR); t = t_axis(n)
    f = f1 + (f0 - f1) * np.exp(-t * 7)
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 4.5)
    return lp(x, 5000) * np.clip(t / 0.002, 0, 1)


def groan(dur=2.5, f0=70, f1=40):  # the pack ice grinding
    n = int(dur * SR); t = t_axis(n)
    f = np.interp(t, [0, dur], [f0, f1]) * (1 + 0.08 * np.sin(2 * np.pi * 4 * t))
    x = signal.sawtooth(2 * np.pi * np.cumsum(f) / SR) * 0.5
    x = bp(x, 50, 700) + lp(brown(n), 160) * 0.5
    return x * env(n, [(0, 0), (dur * 0.25, 1), (dur * 0.7, 0.8), (dur, 0)])


def crackle(dur=1.0, rate=60, lo=600, hi=7000):  # ice splitting: a train of sharp ticks
    n = int(dur * SR); x = np.zeros(n)
    idx = rng.integers(0, n, int(rate * dur)); x[idx] = rng.standard_normal(len(idx)) * (0.4 + rng.random(len(idx)))
    x = bp(x, lo, hi) * 6
    return x * env(n, [(0, 0), (0.05, 1), (dur * 0.7, 0.8), (dur, 0)])


def crunch(heavy=1.0):  # a boot in dry snow
    dur = 0.22; n = int(dur * SR); t = t_axis(n)
    grains = (rng.random(n) < 0.1) * rng.standard_normal(n)
    x = bp(grains, 1500, 8000) * np.exp(-t * 14) * 3.0 + lp(noise(n), 260) * np.exp(-t * 35) * 0.6 * heavy
    return x * np.clip(t / 0.006, 0, 1)


def deck_step(f=140):  # a boot on frozen planks
    a, b = thump(f, 0.2) * 0.6, crunch(0.3) * 0.5; n = max(len(a), len(b))
    return np.pad(a, (0, n - len(a))) + np.pad(b, (0, n - len(b)))


def slosh(dur=3.0, level=1.0):  # black water moving in the crack
    n = int(dur * SR); t = t_axis(n)
    x = lp(pink(n), 500) * (0.5 + 0.5 * np.sin(2 * np.pi * 0.45 * t) ** 2) + bp(noise(n), 300, 1400) * np.maximum(0, np.sin(2 * np.pi * 0.7 * t)) ** 8 * 0.6
    return x * env(n, [(0, 0), (0.5, 1), (dur - 0.5, 1), (dur, 0)]) * 0.12 * level


def tinkle(dur=1.2, count=14):  # small bits of ice falling
    out = np.zeros(int(dur * SR))
    for _ in range(count):
        c = bell(2500 + 3500 * rng.random(), 0.25, ((1, 1, 25), (2.7, 0.4, 40))); i = int(rng.random() * (len(out) - len(c)))
        out[i:i + len(c)] += c * (0.3 + 0.7 * rng.random())
    return out


def flame(dur=0.6):
    n = int(dur * SR); t = t_axis(n)
    return lp(noise(n), 900) * np.exp(-t * 5) * np.clip(t / 0.02, 0, 1) + crackle(dur, 40, 1500, 6000) * 0.15


def flap(dur=1.6):  # a sail filling
    n = int(dur * SR); t = t_axis(n)
    return lp(noise(n), 700) * (np.abs(np.sin(2 * np.pi * 2.1 * t)) ** 6) * np.exp(-t * 0.6)


def lantern_on():
    n = int(0.5 * SR); t = t_axis(n)
    return lp(noise(n), 600) * np.exp(-t * 9) * np.clip(t / 0.03, 0, 1)


def steps(a, t0, t1, every, fn, gain, pan=0.0, jitter=0.03):
    t = t0
    while t < t1:
        a.add(fn(), t + rng.random() * jitter, gain * (0.8 + 0.4 * rng.random()), pan=pan); t += every


def fx():
    a = Bus(); C = Bus()  # C: the cabin (small wooden room)
    # ---- exterior: wind under everything outside, singing ice
    for t0, t1, lv in ((0, 22.4, 1.0), (26.5, 33.0, 0.8), (33.0, 57.6, 0.8), (57.6, 88.94, 0.9), (88.94, 167.7, 1.0), (225.7, 274.7, 1.1), (310.0, DUR - 0.1, 0.9)):
        a.add(wind(t1 - t0, lv), t0)
    for tt in (4.5, 11.0, 15.5, 30.0, 42.0, 49.5, 64.0, 77.5, 86.0, 100.5, 108.0, 120.5, 131.0, 138.5, 150.5, 229.0, 312.5, 318.0, 323.0):
        a.add(ice_ping(3000 + 2500 * rng.random(), 180 + 120 * rng.random()), tt, 0.035, pan=rng.random() * 1.6 - 0.8)
    for tt in (9.0, 36.0, 53.0, 83.5, 104.0, 125.0, 147.0, 233.0, 314.0):
        a.add(groan(3.0, 60 + 20 * rng.random(), 35), tt, 0.09, pan=rng.random() - 0.5)
    for tt in (13.0, 19.0, 40.5, 46.5, 55.5, 142.0, 153.0): a.add(creak(1.6, 8, 16, 260), tt, 0.04, pan=0.3)  # frozen timbers
    a.add(hp(pink(int(12 * SR)), 5000) * env(int(12 * SR), [(0, 0), (3, 1), (9, 1), (12, 0)]) * 0.004, 58.0)  # the aurora's faint hiss
    # the cabin in the cold open
    n = int(4.2 * SR); C.add(lp(np.vstack([pink(n), pink(n)]), 250) * 0.025 * env(n, [(0, 0), (0.3, 1), (3.9, 1), (4.2, 0)]), 22.33)
    C.add(creak(1.4, 6, 12, 220), 23.5, 0.05)
    # ---- III · across the ice
    steps(a, 89.2, 91.8, 0.9, lambda: crunch(0.6), 0.04, pan=0.1)
    for i, (ph, pn) in enumerate(((0.0, -0.3), (0.2, 0.0), (0.39, 0.3))): steps(a, 97.92 + ph, 103.5, 0.58, crunch, 0.05, pan=pn)
    steps(a, 103.5, 106.48, 0.58, lambda: crunch(1.4), 0.16, pan=0.0)  # close on your boots
    for i, (ph, pn) in enumerate(((0.0, -0.3), (0.21, 0.0), (0.4, 0.3))): steps(a, 106.48 + ph, 111.5, 0.62, crunch, 0.06, pan=pn)
    a.add(groan(4.0, 55, 32), 104.6, 0.12)  # groaning under your feet
    for k in range(6): a.add(bp(noise(int(0.35 * SR)), 2500, 9000) * np.sin(np.pi * t_axis(int(0.35 * SR)) / 0.35) * 0.05, 112.6 + k * 0.48, 1.0, pan=-0.2)  # glove on frost
    a.add(tinkle(2.5, 10), 112.8, 0.02, pan=-0.2)
    # ---- IV · aboard
    steps(a, 133.7, 135.8, 0.55, lambda: crunch(1.2), 0.08, pan=0.1)
    a.add(thump(110, 0.3), 135.9, 0.2)
    steps(a, 136.3, 139.8, 0.7, deck_step, 0.07)
    steps(a, 147.6, 151.8, 0.62, deck_step, 0.08, pan=-0.1)
    steps(a, 152.0, 155.0, 0.65, deck_step, 0.07, pan=0.1)
    steps(a, 158.7, 162.6, 0.48, deck_step, 0.08, pan=-0.2)
    for tt in (164.0, 164.6, 165.0): a.add(creak(0.5, 30, 60, 500), tt, 0.12)  # the door straining
    a.add(thump(90, 0.4), 165.42, 0.6); a.add(crackle(0.6, 300, 800, 8000), 165.4, 0.12); a.add(tinkle(1.5, 24), 165.45, 0.06)  # it gives
    a.add(creak(1.6, 20, 6, 330), 165.6, 0.1)  # swinging open
    # ---- V · the cabin
    n = int(55.2 * SR); C.add(lp(np.vstack([pink(n), pink(n)]), 250) * 0.022, 167.6)
    C.add(wind(58.0, 0.25, 300), 167.6)  # outside, muffled
    steps(C, 167.8, 175.0, 0.7, lambda: deck_step(120), 0.08)
    C.add(creak(1.2, 12, 24, 400), 168.6, 0.06, pan=0.4)
    for k in range(7): C.add(creak(0.6, 30, 45, 900), 170.8 + k * 2.3, 0.025, pan=0.2)  # your lantern swinging
    C.add(paper(0.5), 188.0, 0.06)
    C.add(flame(0.8), 220.1, 0.25); C.add(whoosh(0.5, 200, 1200), 220.05, 0.08)  # the candle lights itself
    n = int(5.5 * SR); C.add(crackle(5.5, 18, 2000, 6000) * 0.08, 220.4)
    steps(C, 223.6, 225.6, 0.32, lambda: deck_step(130), 0.1)
    # ---- VI · run
    for k, tt in enumerate((226.9, 227.8, 228.6, 229.4, 230.2)): a.add(lantern_on(), tt, 0.25, pan=-0.4 + 0.2 * k)
    for i, (ph, pn) in enumerate(((0.0, -0.25), (0.11, 0.0), (0.2, 0.25))): steps(a, 226.5 + ph, 239.7, 0.31, lambda: crunch(1.2), 0.09, pan=pn)
    a.add(crackle(2.8, 70, 500, 6000), 235.8, 0.12); a.add(ice_ping(4500, 160, 1.2), 236.0, 0.08); a.add(ice_ping(3000, 140, 1.2), 237.1, 0.07)
    a.add(groan(4.5, 80, 30), 239.8, 0.4); a.add(crackle(4.0, 140, 300, 5000), 239.9, 0.22); a.add(boom(5, 32), 240.0, 0.35)
    a.add(slosh(35.0, 1.0), 240.5)
    for tt in (245.0, 246.7): a.add(crunch(1.5), tt, 0.14); a.add(whoosh(0.7, 300, 1500), tt + 0.1, 0.05)
    for tt in (245.75, 247.45): a.add(thump(110, 0.35), tt, 0.35); a.add(crunch(1.6), tt, 0.15)
    a.add(crunch(1.5), 249.4, 0.16); a.add(whoosh(1.6, 250, 2200), 249.5, 0.1)
    a.add(thump(100, 0.35), 251.3, 0.4)
    a.add(bp(noise(int(1.4 * SR)), 900, 5000) * env(int(1.4 * SR), [(0, 0), (0.1, 1), (1.2, 0.6), (1.4, 0)]) * 0.12, 252.2)  # your boot sliding
    a.add(tinkle(1.5, 20), 252.6, 0.07); a.add(slosh(2.0, 2.0), 252.8, 0.6)  # ice falling into the water
    a.add(thump(140, 0.2), 256.5, 0.3)  # his grip
    a.add(crunch(1.5), 258.0, 0.12); a.add(crunch(1.5), 258.6, 0.12)
    a.add(crackle(1.8, 25, 1500, 7000), 267.5, 0.05); a.add(creak(1.8, 6, 12, 300), 267.5, 0.08)  # frost cracking on his neck
    # ---- VII · dawn at sea
    a.add(calm_sea(274.7, 304.4, 0.9), 274.7); a.add(wind(29.7, 0.5, 700), 274.7)
    for tt in (276.0, 280.5, 286.0, 298.0): a.add(flap(1.6), tt, 0.06, pan=0.3)
    for tt in (277.5, 284.0, 295.0, 301.5): a.add(creak(1.6, 8, 18, 300), tt, 0.05, pan=-0.3)
    for tt in (282.0, 289.5): a.add(ice_ping(2200, 300, 0.8), tt, 0.02, pan=0.6)  # floes
    a.add(B.bell(3200, 0.5, ((1, 1, 9), (2.7, 0.5, 14))), 292.55, 0.12); a.add(B.bell(3400, 0.4, ((1, 1, 12), (2.7, 0.4, 18))), 292.95, 0.06)  # the pen hits the deck, bounces
    a.add(bp(noise(int(0.8 * SR)), 2000, 6000) * np.exp(-t_axis(int(0.8 * SR)) * 4) * 0.02, 293.0)  # and rolls
    n = int(5.7 * SR); C.add(lp(np.vstack([pink(n), pink(n)]), 250) * 0.02, 304.3); C.add(crackle(5.7, 15, 2000, 6000) * 0.06, 304.3)
    return a.x + C.x * 0.7 + convolve(C.x, reverb_ir(0.7, 0.01, 4000)) * 0.35


# ------------------------------------------------------------------ the voices
# narration: natural, warm, dry (am_michael)
VOICE_FX = ('highpass=f=60,'
            'equalizer=f=170:t=q:w=1.0:g=2.0,equalizer=f=420:t=q:w=1.0:g=-2,equalizer=f=2800:t=q:w=1.6:g=0.5,'
            'treble=g=-3:f=7000,deesser=i=0.4,'
            'acompressor=threshold=-22dB:ratio=2:attack=20:release=250:makeup=1.5')
# dialogue: warm and close; no pitch change (each character has his or her own voice)
DIALOGUE_FX = ('highpass=f=75,equalizer=f=220:t=q:w=1.0:g=1.5,equalizer=f=500:t=q:w=1.2:g=-1.5,equalizer=f=3200:t=q:w=1.5:g=1.2,'
               'treble=g=-2.5:f=8000,deesser=i=0.35,acompressor=threshold=-22dB:ratio=2.2:attack=15:release=200:makeup=1.2')
CABIN = (167.6, 225.7)


def narration(room=0.0):
    bus = Bus(); activity = np.zeros(N)
    nd = os.path.join(BUILD, 'narration')
    ice_room, cabin_room = reverb_ir(0.45, 0.03, 5000), reverb_ir(0.75, 0.008, 4200)
    for L in CFG['lines']:
        src = os.path.join(nd, L['id'] + '.trim.wav')
        if not os.path.exists(src): src = os.path.join(nd, L['id'] + '.wav')
        i = int(L['at'] * SR)
        if not L.get('who'):
            x = norm(ffmpeg_to_48k(src, VOICE_FX), 0.8); bus.add(x, L['at'])
        elif L.get('ghost'):  # the captain, very close and soft, then a long cold tail
            x = norm(ffmpeg_to_48k(src, DIALOGUE_FX + ',lowpass=f=6000'), 0.55)
            x = np.concatenate([x, np.zeros(int(4.5 * SR))])
            tail = convolve(x, reverb_ir(3.8, 0.05, 3200))
            bus.add(np.vstack([x, np.roll(x, 500)]) * 0.75 + tail * 0.55, L['at'])
        else:
            x = norm(ffmpeg_to_48k(src, DIALOGUE_FX), 0.72 if L['id'] != 'x_log' else 0.66)
            inside = CABIN[0] < L['at'] < CABIN[1]
            y = wet(np.concatenate([x, np.zeros(int(1.0 * SR))]), cabin_room if inside else ice_room, 0.16 if inside else 0.08)
            pan = {'jonas': 0.15, 'morrow': -0.1, 'mara': 0.1, 'ezra': -0.12, 'ashby': 0.0}.get(L['who'], 0)
            if pan: y = np.vstack([y[0] * (1 - pan), y[1] * (1 + pan)])
            bus.add(y, L['at'])
        activity[i:i + int((L['dur'] + 0.2) * SR)] = 1
    return bus.x, np.clip(signal.sosfiltfilt(B.sos('lowpass', 3), activity), 0, 1)


if __name__ == '__main__':
    B.VOICE_FX = VOICE_FX
    B.narration = narration
    B.extras = lambda: np.zeros((2, N))
    B.main(score=score, fx=fx, room=0.0)
