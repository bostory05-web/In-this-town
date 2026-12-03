#!/usr/bin/env python3
"""LOST LEGENDS Ep. 003 soundtrack: score and sound design for "Don't Answer the Voice in the Fog".
Narration, ducking and mastering come from build_audio.py; this file supplies the score, the FX
and the voices in the fog. Timings mirror film/js/ep3/shots.js and script/ep3/narration.json.
Usage: EP=3 python3 audio/tts.py && EP=3 python3 audio/layout.py && python3 audio/ep3_audio.py

The sound is cold and sparse: low bowed drones, a ship's bell, the water barely moving, and a
lullaby (the mother's song) that is the only melody in the film. It is hummed by a voice in the fog,
later played on a music box and, at the end, by nothing at all.
"""
import os, sys
os.environ['EP'] = '3'
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
import build_audio as B
from build_audio import (SR, N, DUR, CFG, BUILD, Bus, rng, t_axis, lp, hp, bp, noise, pink, brown, env, norm, reverb_ir, convolve, wet,
                         strings, bell, celesta, boom, creak, thump, whoosh, calm_sea, paper, ffmpeg_to_48k)

# D minor, with the raised sixth (B natural) for the lullaby's ache
D2, E2, F2, G2, A2 = 73.42, 82.41, 87.31, 98.0, 110.0
Bb2, C3, D3, E3, F3, G3, A3, Bb3, B3 = 116.54, 130.81, 146.83, 164.81, 174.61, 196.0, 220.0, 233.08, 246.94
D1, A1, Bb1, C2 = 36.71, 55.0, 58.27, 65.41
C4, D4, E4, F4, G4, A4, Bb4, B4, C5, Cs5, D5, E5, F5 = 261.63, 293.66, 329.63, 349.23, 392.0, 440.0, 466.16, 493.88, 523.25, 554.37, 587.33, 659.25, 698.46
CH = {'Dm': [D2, A2, D3, F3, A3], 'Bb': [Bb1, F2, Bb2, D3, F3], 'Gm': [G2, D3, G3, Bb3], 'A': [A1, E2, A2, 277.18, E3],
      'F': [F2, C3, F3, A3], 'C': [C2, G2, C3, E3, G3], 'Dsus': [D2, A2, D3, G3, A3]}
# the mother's song: 3/4, (note, start beat, beats)
LULLABY = [(A4, 0, 1), (D5, 1, 2), (C5, 3, 1), (A4, 4, 1), (F4, 5, 1), (G4, 6, 1.5), (A4, 7.5, 0.5), (E4, 8, 1),
           (F4, 9, 1), (A4, 10, 1), (D5, 11, 1), (Cs5, 12, 2), (E5, 14, 1), (D5, 15, 3)]


def prog(m, t0, chords, beat, gain, bright=1200, trem=0.0):
    for i, c in enumerate(chords):
        m.add(strings(CH[c], beat + 1.4, att=min(1.4, beat * 0.45), rel=1.4, bright=bright, trem=trem), t0 + i * beat, gain)


def musicbox(f, dur=2.2):
    return bell(f * 2, dur, ((1, 1, 3.0), (2.0, 0.18, 5), (3.01, 0.32, 7), (5.9, 0.06, 12)))


def lullaby_box(m, t0, beat=0.62, gain=0.06, pan=0.2, upto=None, detune=0.0):
    for i, (f, b, d) in enumerate(LULLABY[:upto]):
        m.add(musicbox(f * (1 + detune * np.sin(i * 1.7)), 2.0 + d * beat), t0 + b * beat, gain, pan=pan)


def hum_voice(f, dur, vib=5.2, att=0.25, vowel=(320, 820, 2600)):
    """A woman humming one note ("oo"): harmonics shaped by three formants, slow vibrato, breath."""
    n = int(dur * SR); t = t_axis(n)
    fr = f * (1 + 0.012 * np.sin(2 * np.pi * vib * t) * np.clip(t / 0.5, 0, 1))
    ph = 2 * np.pi * np.cumsum(fr) / SR; x = np.zeros(n)
    for h in range(1, 14):
        fh = f * h; g = sum(a * np.exp(-((fh - F) / bw) ** 2) for F, bw, a in ((vowel[0], 160, 1.0), (vowel[1], 220, 0.45), (vowel[2], 400, 0.12)))
        x += g * np.sin(h * ph) / h ** 0.3
    x += bp(noise(n), 800, 3500) * 0.02
    return x * env(n, [(0, 0), (att, 1), (dur - 0.3, 0.85), (dur, 0)])


def lullaby_hum(t0, beat=0.7, upto=None, pitch=1.0):
    out = np.zeros(int((LULLABY[-1][1] + 4) * beat * SR) + SR * 2)
    for f, b, d in LULLABY[:upto]:
        x = hum_voice(f * pitch, d * beat + 0.35); i = int(b * beat * SR); out[i:i + len(x)] += x
    return out


def ghostly(x, rt=4.5, pre=1.5):
    """Far away, everywhere at once: each word swells in out of its own reversed echo and leaves a long tail."""
    x = np.concatenate([np.zeros(int(pre * SR)), x, np.zeros(int(rt * 1.2 * SR))])
    tail = convolve(x, reverb_ir(rt, 0.06, 3200))
    sw = convolve(x[::-1], reverb_ir(pre * 1.2, 0.0, 3000))[:, ::-1]
    return np.vstack([x, np.roll(x, 900)]) * 0.35 + tail * 0.9 + sw * 0.4, pre


def splash(big=1.0):
    n = int(1.6 * SR); t = t_axis(n)
    x = bp(noise(n), 150, 4500) * np.exp(-t * 6) + lp(brown(n), 300) * np.exp(-t * 4) * 0.8
    for _ in range(26):
        f0 = 500 + rng.random() * 1600; d = 0.04; k = int(d * SR); tb = t_axis(k); i = int((0.15 + rng.random() * 1.1) * SR)
        if i + k < n: x[i:i + k] += np.sin(2 * np.pi * np.cumsum(f0 * (1 + 1.8 * tb / d)) / SR) * np.exp(-tb * 50) * 0.3
    return norm(x, big)


def snap():
    n = int(0.25 * SR); t = t_axis(n)
    return norm(hp(noise(n), 900) * np.exp(-t * 60) + bp(noise(n), 300, 1500) * np.exp(-t * 25) * 0.6, 1.0)


def click(f=2200, dur=0.06):
    n = int(dur * SR); t = t_axis(n)
    return bp(noise(n), f * 0.6, f * 1.6) * np.exp(-t * 90) + np.sin(2 * np.pi * f * 0.5 * t) * np.exp(-t * 120) * 0.4


def ship_bell(f=392.0, dur=6.0):
    return bell(f, dur, ((1, 1, 0.7), (2.0, 0.45, 1.0), (2.76, 0.35, 1.4), (5.4, 0.2, 2), (8.93, 0.1, 3.5)))


def fogsea(t0, t1, level=1.0):
    """The sea in fog: almost nothing. Slow, low swell; the odd lap against the hull."""
    return calm_sea(t0, t1, 0.55 * level)


def drip(dur, rate=2.0):
    out = np.zeros(int(dur * SR))
    for _ in range(int(dur * rate)):
        f = 900 + rng.random() * 900; d = 0.05; k = int(d * SR); tb = t_axis(k)
        s = np.sin(2 * np.pi * np.cumsum(f * (1 + 1.2 * tb / d)) / SR) * np.exp(-tb * 60)
        i = int(rng.random() * (len(out) - k)); out[i:i + k] += s * (0.3 + 0.7 * rng.random())
    return out


def wind(t0, t1, level=1.0, fc=500):
    n = int((t1 - t0) * SR); t = t_axis(n)
    g = 0.6 + 0.4 * np.sin(2 * np.pi * 0.08 * t + t0) * np.sin(2 * np.pi * 0.13 * t)
    x = np.vstack([bp(noise(n), fc * 0.6, fc * 1.6), bp(noise(n), fc * 0.6, fc * 1.6)]) * g
    return x * env(n, [(0, 0), (0.8, 1), (t1 - t0 - 0.8, 1), (t1 - t0, 0)]) * 0.12 * level


def drone(dur, f=D1, level=1.0, beat=0.17):
    """A low bowed drone with a slow beating second voice: the fog itself."""
    n = int(dur * SR); t = t_axis(n)
    x = lp(B.saw_voice(f, n) + B.saw_voice(f * 1.5 * (1 + beat / 100), n) * 0.5 + B.saw_voice(f * 2.003, n) * 0.35, 380)
    e = env(n, [(0, 0), (min(4, dur * 0.3), 1), (dur - min(3, dur * 0.3), 1), (dur, 0)])
    return np.vstack([x, np.roll(x, 700)]) * e * 0.5 * level


def score():
    m = Bus()
    # ---- cold open: the rule
    m.add(drone(17.5, D1, 0.8), 0.0, 0.8)
    m.add(ship_bell(), 1.2, 0.05, pan=-0.4)
    m.add(strings([A3, D4], 9.0, att=3.0, rel=2.5, bright=2600, trem=4), 5.6, 0.12)
    m.add(strings([D2, A2, D3, F3], 3.8, att=0.1, rel=2.5, bright=900), 13.4, 0.5); m.add(boom(5, 34), 14.9, 0.6)
    prog(m, 17.2, ['Dm', 'Bb', 'Gm', 'A'], 2.6, 0.38, bright=1100)
    m.add(strings([D2, A2, D3, F3, A3], 4.0, att=0.6, rel=2.5, bright=900), 26.5, 0.5)
    # title: the lullaby once, on a music box, slightly out of tune
    m.add(drone(9.0, D1, 0.7), 29.8, 0.8); m.add(boom(7, 32), 31.0, 1.0)
    lullaby_box(m, 31.6, beat=0.42, gain=0.07, upto=None, detune=0.006)
    # ---- II · the ship, the rule, the fog
    prog(m, 38.6, ['Dm', 'F', 'C', 'Dm'], 3.3, 0.3, bright=1500)
    prog(m, 51.8, ['Bb', 'F'], 2.8, 0.28, bright=1400)
    m.add(strings([D3, F3, A3], 6.0, att=1.5, rel=2.5, bright=900), 57.3, 0.18)
    lullaby_box(m, 57.8, beat=0.5, gain=0.04, upto=8, detune=0.0)
    m.add(strings([D2, A2, Bb2, E3], 8.0, att=3.5, rel=1.0, bright=700, trem=3), 64.0, 0.35)
    m.add(drone(18.0, D1, 1.0), 67.6, 0.9); m.add(whoosh(4.0, 150, 2500), 67.8, 0.15)
    m.add(strings([E4, F4], 7.0, att=3.0, rel=2.5, bright=3200, trem=6), 75.4, 0.08)
    # ---- III · the first night
    m.add(drone(41.0, D1, 0.85), 85.3, 0.9)
    m.add(strings([D3, A3], 5.0, att=2.5, rel=2.5, bright=700), 95.5, 0.2)
    m.add(strings([A2, Bb2, D3, E3], 6.0, att=2.0, rel=1.0, bright=1000, trem=5), 106.0, 0.35)
    m.add(boom(4, 36), 112.9, 0.3)
    m.add(strings([D2, A2, D3, F3, A3], 6.5, att=1.0, rel=4.0, bright=700), 116.8, 0.4)
    m.add(ship_bell(392, 5), 120.0, 0.03, pan=0.4)
    # ---- IV · the second night
    m.add(drone(50.0, D1 * 0.94, 1.0, beat=0.4), 126.3, 0.9)
    m.add(strings([A3, Bb3, D4, E4], 10.0, att=3.0, rel=2.0, bright=3000, trem=8), 128.0, 0.08)
    prog(m, 138.5, ['Dm', 'Bb', 'Gm', 'A'], 2.4, 0.35, bright=1300, trem=3)
    t = 148.3
    while t < 166.0:  # a heartbeat, quickening
        m.add(thump(50, 0.4), t, 0.45); m.add(thump(45, 0.4), t + 0.27, 0.3); t += max(0.62, 1.05 - (t - 148.3) * 0.025)
    m.add(boom(4, 40), 160.2, 0.4)
    m.add(strings([D4, A4], 7.0, att=0.5, rel=4.0, bright=2400), 166.2, 0.1)
    lullaby_box(m, 166.6, beat=0.55, gain=0.035, upto=6, detune=0.012)
    # ---- V · one by one
    m.add(drone(28.0, D1, 0.8), 175.8, 0.8)
    for k, tt in enumerate((178.9, 182.3, 185.6, 189.6)): m.add(ship_bell(392 * [1, 0.94, 0.89, 0.84][k], 4), tt, 0.04, pan=-0.3 + k * 0.2)
    prog(m, 194.2, ['Dm', 'Bb', 'Gm', 'A'], 2.35, 0.32, bright=1000)
    # ---- VI · the locked door
    m.add(strings([D2, A2, D3], 12.0, att=3.0, rel=2.0, bright=600), 203.6, 0.4)
    lullaby_box(m, 204.6, beat=0.6, gain=0.035, upto=None, detune=0.0)
    m.add(strings([A2, D3, E3], 6.0, att=1.5, rel=2.0, bright=800), 215.8, 0.25)
    m.add(boom(4, 38), 223.4, 0.3)
    m.add(strings([D2, A2, Bb2, D3], 8.0, att=0.8, rel=3.5, bright=900, trem=3), 223.6, 0.45)
    m.add(strings([E4, F4], 6.0, att=2.0, rel=2.5, bright=3000, trem=7), 229.4, 0.07)
    # ---- VII · nine days later: warm, finally, and then not
    prog(m, 237.8, ['F', 'C', 'Bb', 'F'], 2.2, 0.35, bright=1800)
    m.add(strings([D2, A2, D3, F3], 6.0, att=1.5, rel=3.0, bright=900), 246.6, 0.3)
    m.add(strings([D3, F3, A3], 13.6, att=3.0, rel=2.0, bright=1000), 252.3, 0.25)
    lullaby_box(m, 253.0, beat=0.65, gain=0.04, upto=None)
    m.add(drone(9.0, D1, 0.8), 266.1, 0.8)
    m.add(strings([Bb2, D3, E3, A3], 4.5, att=0.05, rel=3.0, bright=2600), 272.5, 0.45); m.add(boom(5, 34), 273.8, 0.7)
    m.add(strings([D2, A2, D3, F3, A3], 8.4, att=2.5, rel=3.0, bright=900), 275.7, 0.35)
    m.add(drone(7.0, D1, 0.9), 284.2, 0.85)
    m.add(strings([A3, D4], 6.4, att=3.0, rel=0.3, bright=2600, trem=4), 284.4, 0.1)
    m.add(boom(7, 30), 292.4, 0.9)
    m.add(strings([D2, A2, D3, F3, A3], 9.0, att=0.2, rel=6.0, bright=800), 296.0, 0.35)
    # the last notes of the song, from nowhere
    lullaby_box(m, 297.0, beat=0.55, gain=0.03, upto=4, detune=0.02)
    return m.x * 0.7 + convolve(m.x, reverb_ir(3.6, 0.03, 4500)) * 0.5


def fx():
    a = Bus()
    # cold open
    a.add(fogsea(0, 17.2, 0.7), 0)
    a.add(creak(1.6, 10, 20, 300), 7.5, 0.08, pan=0.3)
    a.add(creak(0.8, 25, 40, 900), 9.0, 0.04)  # the lantern
    a.add(calm_sea(17.2, 30.2, 0.8), 17.2); a.add(wind(17.2, 30.2, 0.5, 600), 17.2)
    for tt in (18.0, 21.0, 24.5): a.add(creak(1.4, 12, 24, 340), tt, 0.08, pan=-0.3)
    a.add(fogsea(30.2, 38.6, 0.6), 30.2)
    # II
    a.add(calm_sea(38.6, 57.3, 1.0), 38.6); a.add(wind(38.6, 57.3, 0.8, 650), 38.6)
    for tt in (40.0, 44.5, 49.0, 53.5): a.add(creak(1.5, 12, 26, 360), tt, 0.09, pan=0.3 * np.sin(tt))
    n = int(6.6 * SR); a.add(lp(np.vstack([pink(n), pink(n)]), 220) * 0.05, 57.3)  # the fo'c'sle
    a.add(creak(2.0, 6, 12, 260), 57.6, 0.06); a.add(creak(2.0, 6, 12, 280), 61.0, 0.06)
    a.add(calm_sea(63.9, 75.4, 0.6), 63.9); a.add(wind(63.9, 72.0, 0.6, 550), 63.9)
    a.add(whoosh(5.0, 120, 1800), 67.6, 0.12)
    a.add(fogsea(72.0, 85.3, 0.5), 72.0)
    n = int(5.0 * SR); a.add(bp(noise(n), 120, 700) * env(n, [(0, 1), (4.5, 0.2), (5, 0)]) * 0.12, 75.6)  # sails emptying
    for tt in (78.0, 80.2, 82.6): a.add(creak(1.8, 6, 14, 300), tt, 0.1, pan=-0.2)
    # III · the first night
    a.add(fogsea(85.3, 126.3, 0.6), 85.3)
    for k in range(10): a.add(creak(0.9, 25, 40, 900), 86.0 + k * 2.4, 0.03, pan=-0.4)  # the lantern on its hook
    a.add(creak(1.2, 10, 20, 420), 108.0, 0.12, pan=-0.2)  # leaning on the rail
    a.add(splash(1.0), 112.97, 0.5, pan=-0.5)
    for k in range(14): a.add(thump(140 + 30 * rng.random(), 0.12), 113.3 + k * 0.23 + rng.random() * 0.05, 0.22, pan=0.4 - k * 0.04)  # running feet
    for k in range(5): a.add(creak(0.7, 30, 45, 950), 116.8 + k * 1.15, 0.06, pan=-0.3)  # still swinging
    a.add(drip(6.0, 3.0), 119.6, 0.03, pan=-0.3)
    # IV · the second night
    a.add(fogsea(126.3, 175.8, 0.6), 126.3)
    n = int(12.0 * SR); a.add(lp(np.vstack([pink(n), pink(n)]), 400) * 0.03, 138.5)
    for k in range(10): a.add(click(1400, 0.05), 139.2 + k * 0.33, 0.08, pan=0.3 * np.sin(k))  # wax pressed in
    for k in range(6): a.add(creak(0.5, 30, 50, 500), 143.6 + k * 0.6, 0.1)  # rope drawn tight round the mast
    a.add(creak(2.0, 6, 14, 300), 150.0, 0.08)
    for k, tt in enumerate((160.2, 160.45, 160.62)): a.add(snap(), tt, 0.5 - k * 0.1, pan=0.1 * k)
    for k in range(16): a.add(thump(120 + 40 * rng.random(), 0.15), 160.9 + k * 0.32, 0.25, pan=-0.2)  # struggling feet
    a.add(creak(1.2, 12, 24, 380), 166.3, 0.12, pan=-0.3)  # onto the rail
    # no splash for Haldor: the sea closed over him without a sound. Only a faint ring of water.
    a.add(drip(4.0, 1.2), 170.0, 0.015, pan=-0.3)
    # V
    n = int(3.0 * SR); a.add(lp(np.vstack([pink(n), pink(n)]), 220) * 0.04, 175.8)
    for tt in (176.2, 177.8): a.add(creak(1.6, 5, 10, 240), tt, 0.08)  # empty hammocks
    a.add(fogsea(178.8, 203.6, 0.6), 178.8)
    n = int(6.0 * SR); a.add(bp(noise(n), 400, 2500) * (0.5 + 0.5 * np.sin(2 * np.pi * 1.7 * t_axis(n))) * 0.03, 178.8)  # cloth flapping
    for tt in (186.5, 188.5): a.add(click(900, 0.08), tt, 0.05)
    # VI
    n = int(20.0 * SR); a.add(lp(np.vstack([pink(n), pink(n)]), 200) * 0.045, 203.6)
    a.add(paper(1.4), 205.4, 0.1)  # the logbook slides across
    a.add(creak(1.0, 8, 16, 260), 210.8, 0.05)
    for k in range(5): a.add(thump(110, 0.12), 216.3 + k * 0.42, 0.18)  # to the door
    a.add(click(1800, 0.07), 217.6, 0.25); a.add(click(1100, 0.1), 218.35, 0.35)  # key in, the lock turns
    a.add(click(2600, 0.04), 221.6, 0.1)  # the key into Finn's hand
    a.add(fogsea(223.4, 237.8, 0.35), 223.4)
    a.add(click(1100, 0.1), 224.6, 0.15)  # the door tried: still locked
    a.add(creak(2.6, 4, 9, 220), 226.6, 0.14, pan=-0.3)  # the open casement, moving
    a.add(wind(226.4, 237.8, 0.5, 800), 226.4)
    a.add(drip(6.0, 1.0), 231.5, 0.02)
    # VII
    a.add(calm_sea(237.8, 252.3, 0.9), 237.8); a.add(wind(237.8, 252.3, 0.4, 700), 237.8)
    a.add(ship_bell(523, 4), 241.0, 0.04, pan=-0.6); a.add(ship_bell(523, 4), 242.2, 0.03, pan=-0.6)
    for tt in (240.0, 244.5): a.add(B.gull(), tt, 0.015, pan=0.5)
    n = int(32.0 * SR); a.add(lp(np.vstack([pink(n), pink(n)]), 180) * 0.035, 252.3)
    for tt in (253.0, 259.4, 266.4): a.add(paper(1.3), tt, 0.1)
    a.add(fogsea(284.2, 291.0, 0.6), 284.2)
    return a.x


# ------------------------------------------------------------------ voices in the fog
def extras():
    """In-world voices. Ghosts: thin, far, reverberant, everywhere; a child higher; Pike and the captain closer and drier."""
    bus = Bus()
    src = lambda X: os.path.join(BUILD, 'narration', X['id'] + '.wav')
    for X in CFG.get('extras', []):
        if X.get('ghost'):
            f = 'highpass=f=260,lowpass=f=4200,acompressor=threshold=-26dB:ratio=3'
            if X.get('child'): f = 'rubberband=pitch=1.32:formant=shifted,' + f
            x = norm(ffmpeg_to_48k(src(X), f), 0.8)
            # a slow tremolo, as if the fog itself were breathing
            x *= 0.8 + 0.2 * np.sin(2 * np.pi * 3.3 * t_axis(len(x)))
            y, lead = ghostly(x, rt=5.0 if X['id'] != 'x_finn' else 3.0)
            bus.add(y, X['at'] - lead, X['gain'], pan=X.get('pan', 0.0))
        else:
            x = norm(ffmpeg_to_48k(src(X), 'highpass=f=120,lowpass=f=6000,acompressor=threshold=-22dB:ratio=3'), 0.8)
            bus.add(wet(x, reverb_ir(1.2, 0.03, 5000), 0.25), X['at'], X['gain'], pan=X.get('pan', 0.0))
    # the woman singing (c3b at 88.95), far out in the fog, a little before she calls his name
    s = lullaby_hum(0, beat=0.66, upto=10)
    y, lead = ghostly(norm(s, 0.7), rt=5.5)
    bus.add(y, 89.6 - lead, 0.14, pan=-0.35)
    # the crowd of voices on the second night: the names, doubled, pitched and smeared into a murmur
    for k, (pitch, off, pan) in enumerate(((0.92, 0.0, 0.6), (1.08, 0.7, -0.6), (0.85, 1.5, 0.2), (1.15, 2.4, -0.2), (1.0, 3.1, 0.8))):
        X = CFG['extras'][[e['id'] for e in CFG['extras']].index('x_names' if k % 2 == 0 else 'x_names2')]
        x = norm(ffmpeg_to_48k(src(X), f'rubberband=pitch={pitch}:formant=shifted,highpass=f=300,lowpass=f=3500'), 0.6)
        y, lead = ghostly(x, rt=6.0)
        bus.add(y, 128.6 + off - lead, 0.06, pan=pan)
    # the very end: the song hummed once more, very low, under "don't answer"
    s = lullaby_hum(0, beat=0.75, upto=4, pitch=1.0)
    y, lead = ghostly(norm(s, 0.6), rt=6.0)
    bus.add(y, 285.0 - lead, 0.06, pan=0.3)
    return bus.x


#  Natural, relaxed, dry narration (as Episode 002).
VOICE_FX = ('highpass=f=60,'
            'equalizer=f=170:t=q:w=1.0:g=2.5,equalizer=f=420:t=q:w=1.0:g=-2,equalizer=f=2800:t=q:w=1.6:g=0.5,'
            'treble=g=-3:f=7000,deesser=i=0.4,'
            'acompressor=threshold=-22dB:ratio=2:attack=20:release=250:makeup=1.5')

if __name__ == '__main__':
    B.VOICE_FX = VOICE_FX
    B.extras = extras
    B.main(score=score, fx=fx, room=0.0)
