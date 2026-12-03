#!/usr/bin/env python3
"""LOST LEGENDS Ep. 002 soundtrack: score and sound design for "The Island That Wasn't on Any Map".
Narration, ducking and mastering come from build_audio.py; this file supplies the score and FX.
Timings mirror film/js/ep2/shots.js and script/ep2/narration.json.
Usage: EP=2 python3 audio/tts.py && EP=2 python3 audio/layout.py && python3 audio/ep2_audio.py
"""
import os, sys
os.environ['EP'] = '2'
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
import build_audio as B
from build_audio import (SR, N, DUR, Bus, rng, t_axis, lp, hp, bp, noise, pink, brown, env, norm, reverb_ir, convolve, wet,
                         strings, bell, celesta, boom, creak, thump, gull, whoosh, calm_sea, paper, oar_stroke, saw_voice)

# A minor, with the Phrygian Bb for the island's wrongness
A1, B1, C2, D2, E2, F2, G2 = 55.0, 61.74, 65.41, 73.42, 82.41, 87.31, 98.0
A2, Bb2, B2, C3, D3, E3, F3, G3, Gs3, A3, B3 = 110.0, 116.54, 123.47, 130.81, 146.83, 164.81, 174.61, 196.0, 207.65, 220.0, 246.94
C4, D4, E4, F4, A4, B4, C5, D5, E5, A5 = 261.63, 293.66, 329.63, 349.23, 440.0, 493.88, 523.25, 587.33, 659.25, 880.0
CH = {'Am': [A1, E2, A2, C3, E3], 'F': [F2, C3, F3, A3, C4], 'C': [C2, G2, C3, E3, G3], 'G': [G2, D3, G3, B3, D4],
      'E': [E2, B2, E3, Gs3, B3], 'Dm': [D2, A2, D3, F3, A3], 'Em': [E2, B2, E3, G3, B3], 'Bb': [58.27, F2, Bb2, D3, F3]}
MOTIF = [(A4, 0), (C5, 0.5), (E5, 1.0), (D5, 1.5), (B4, 2.3)]  # the island's theme


def prog(m, t0, chords, beat, gain, bright=1500, trem=0.0):
    for i, c in enumerate(chords):
        m.add(strings(CH[c], beat + 1.2, att=min(1.2, beat * 0.4), rel=1.2, bright=bright, trem=trem), t0 + i * beat, gain)


def motif(m, t0, gain=0.08, oct_=1.0, stretch=1.0, pan=0.3):
    for f, dt in MOTIF: m.add(celesta(f * oct_, 3.0), t0 + dt * stretch, gain, pan=pan)


def pluck(f, dur=1.2):
    n = int(dur * SR); t = t_axis(n)
    return lp(saw_voice(f, n), 1800) * np.exp(-t * 5)


def hum(dur, f0=55.0, f1=62.0, rise=1.0):
    """The island's hum: a low, beating tone that slowly rises."""
    n = int(dur * SR); t = t_axis(n)
    f = np.interp(t, [0, dur], [f0, f1]); ph = 2 * np.pi * np.cumsum(f) / SR
    x = np.sin(ph) + 0.5 * np.sin(2 * ph + 0.3) + 0.25 * np.sin(3.01 * ph) + 0.12 * np.sin(5.02 * ph)
    beat = 0.75 + 0.25 * np.sin(2 * np.pi * 0.9 * t)
    e = env(n, [(0, 0), (dur * 0.7, 0.6 * rise), (dur - 0.05, rise), (dur, 0)])
    return np.vstack([x * beat, np.roll(x, 400) * beat]) * e


def surf(t0, t1, level=1.0):
    n = int((t1 - t0) * SR); t = t_axis(n)
    wash = np.maximum(0, np.sin(2 * np.pi * t / 6.5 + t0)) ** 3
    x = np.vstack([bp(noise(n), 300, 5000), bp(noise(n), 300, 5000)]) * (0.25 + wash)
    x += lp(np.vstack([pink(n), pink(n)]), 500) * 0.6
    return x * env(n, [(0, 0), (0.4, 1), (t1 - t0 - 0.4, 1), (t1 - t0, 0)]) * 0.11 * level


def chirps(dur, n_=8):
    """Tropical bird calls."""
    out = np.zeros(int(dur * SR))
    for _ in range(n_):
        f0 = 2200 + rng.random() * 2200; d = 0.08 + rng.random() * 0.1; k = int(d * SR); t = t_axis(k)
        f = f0 * (1 + 0.35 * np.sin(2 * np.pi * (14 + rng.random() * 10) * t))
        s = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * t / d) ** 2
        for r in range(1 + int(rng.random() * 3)):
            i = int(rng.random() * (len(out) - k)); out[i:i + k] += s * (0.4 + 0.6 * rng.random())
    return out


def step_sand():
    n = int(0.18 * SR); t = t_axis(n)
    return lp(bp(noise(n), 200, 2500) * np.exp(-t * 28), 1800)


def trickle(dur):
    n = int(dur * SR); out = np.zeros(n)
    for _ in range(int(dur * 22)):
        f = 900 + rng.random() * 1800; d = 0.03 + rng.random() * 0.04; k = int(d * SR); t = t_axis(k)
        f_ = f * (1 + 1.5 * t / d); s = np.sin(2 * np.pi * np.cumsum(f_) / SR) * np.exp(-t * 60)
        i = int(rng.random() * (n - k)); out[i:i + k] += s * rng.random()
    return out + bp(noise(n), 1500, 6000) * 0.08


def wind(t0, t1, level=1.0, fc=500):
    n = int((t1 - t0) * SR); t = t_axis(n)
    g = 0.6 + 0.4 * np.sin(2 * np.pi * 0.08 * t + t0) * np.sin(2 * np.pi * 0.13 * t)
    x = np.vstack([bp(noise(n), fc * 0.6, fc * 1.6), bp(noise(n), fc * 0.6, fc * 1.6)]) * g
    return x * env(n, [(0, 0), (0.8, 1), (t1 - t0 - 0.8, 1), (t1 - t0, 0)]) * 0.12 * level


def shimmer(dur, density=6, lo=1200, hi=3600):
    out = np.zeros(int(dur * SR)); t_ = 0.0
    while t_ < dur - 2:
        b = bell(lo + rng.random() * (hi - lo), 2.0, ((1, 1, 2.5), (2.76, 0.3, 5)))
        i = int(t_ * SR); m = min(len(b), len(out) - i); out[i:i + m] += b[:m] * (0.3 + 0.7 * rng.random())
        t_ += rng.exponential(1 / (density * (0.3 + t_ / dur)))
    return out


def score():
    m = Bus()
    # I — the island waiting
    m.add(strings([A1, E2, A2], 18.6, att=4, rel=2, bright=650), 0, 0.9)
    motif(m, 3.2, 0.07)
    m.add(strings([E4, A4, B4], 7.0, att=2.5, rel=2, bright=2500, trem=5), 12.0, 0.18)
    prog(m, 18.4, ['Am', 'F'], 2.4, 0.5, bright=1400); motif(m, 18.8, 0.08, pan=-0.3)
    prog(m, 23.2, ['C', 'E'], 2.5, 0.5, bright=1600)
    m.add(strings([A1, E2, A2, C3, 155.56], 5.4, att=0.6, rel=2.5, bright=900), 28.2, 0.6)
    m.add(boom(5, 36), 31.0, 0.8)
    # title
    m.add(strings(CH['Am'] + [A3, E4], 7.6, att=0.5, rel=3.5, bright=2400), 33.6, 0.85)
    m.add(boom(6, 34), 34.2, 1.0); motif(m, 35.2, 0.1, 2.0, 1.2, pan=-0.2)
    # II — the calm: windless, glassy, hot
    m.add(strings([E3, A3, B3], 9.0, att=3.5, rel=3, bright=1400), 41.4, 0.3)
    for k, f in enumerate([E5, B4, A4, E5, C5]): m.add(celesta(f, 3.0), 43.0 + k * 1.7, 0.035, pan=-0.5 + k * 0.25)
    prog(m, 50.0, ['Am', 'F', 'Am', 'Dm'], 3.15, 0.3, bright=900)
    m.add(strings([A2, Bb2, E3], 4.2, att=1, rel=1.5, bright=800), 60.2, 0.25)
    # seventh dawn → "Land!"
    prog(m, 62.6, ['C', 'G'], 2.4, 0.35, bright=1800)
    m.add(strings(CH['F'] + [A4], 3.2, att=0.2, rel=2, bright=3000), 67.6, 0.55); m.add(boom(4, 44), 67.6, 0.5)
    prog(m, 69.6, ['F', 'C', 'G', 'Am', 'F', 'C', 'E', 'E'], 1.74, 0.5, bright=2200)
    motif(m, 70.4, 0.09); motif(m, 76.0, 0.07, 2.0, pan=-0.4)
    for k in range(28): m.add(pluck([A2, E3, A3, C4][k % 4]), 69.8 + k * 0.5, 0.06, pan=0.25)
    # III — ashore
    prog(m, 83.5, ['Am', 'F', 'C', 'G'], 3.4, 0.38, bright=1700)
    for k in range(26): m.add(pluck([A3, E4, C4, E4][k % 4]), 83.7 + k * 0.5, 0.045, pan=-0.3)
    m.add(strings([E3, B3], 10.0, att=1.5, rel=2.5, bright=700), 97.0, 0.22)  # the jungle: almost nothing
    m.add(strings([A2, E3, A3], 4.6, att=1.5, rel=2, bright=1200), 103.2, 0.22); motif(m, 103.8, 0.05, 2.0)
    m.add(strings([A1, Bb2, E3], 8.4, att=1.2, rel=2.5, bright=700, trem=4), 107.8, 0.45)
    m.add(boom(5, 38), 107.9, 0.5)
    m.add(strings([A1, E2], 11.8, att=3, rel=0.1, bright=500), 115.9, 0.5)
    # IV — the darkening
    m.add(strings([A1, E2, A2, C3], 5.0, att=1.5, rel=2, bright=800), 127.6, 0.4)
    m.add(boom(5, 36), 129.6, 0.6)
    prog(m, 132.6, ['Am', 'F', 'Dm', 'Bb'], 2.0, 0.42, bright=1100, trem=5)
    m.add(strings([E3, F3, Bb2], 4.5, att=0.8, rel=2, bright=2000, trem=8), 140.6, 0.3)
    m.add(strings([A1, D2, Bb2, E3], 2.0, att=0.05, rel=1.5, bright=2600), 144.4, 0.6); m.add(boom(3, 40), 144.4, 0.7)
    t = 145.0
    while t < 164.2:  # the search: a heartbeat pulse
        m.add(thump(52, 0.4), t, 0.5); m.add(thump(47, 0.4), t + 0.28, 0.35); t += 1.05
    m.add(strings([A1, E2, A2], 15.0, att=2, rel=1, bright=600, trem=3), 149.6, 0.45)
    m.add(strings([E4, F4], 4.0, att=1.0, rel=1.5, bright=2400, trem=7), 153.2, 0.15)
    prog(m, 164.4, ['Am', 'F', 'Dm', 'E'], 2.6, 0.45, bright=1300)
    m.add(strings(CH['Am'], 3.2, att=0.8, rel=2.4, bright=900), 174.8, 0.25)
    # V — the lights
    m.add(strings([A1, E2], 17.0, att=3, rel=2, bright=500), 175.0, 0.55)
    for k, tt in enumerate([181.0, 184.2, 187.4, 190.6]): m.add(celesta([E5, D5][k % 2], 3.0), tt, 0.04, pan=-0.3)
    m.add(strings([E4, A4, B4, E5], 12.4, att=4.0, rel=0.3, bright=4000, trem=7), 192.0, 0.25)
    m.add(strings([A1, Bb2, E3, A3], 4.4, att=1.0, rel=0.3, bright=1200), 200.0, 0.55)
    m.add(boom(5, 32), 200.3, 0.8)
    # it made no sound at all: everything falls away to one high, thin tone
    m.add(strings([A5], 8.6, att=1.0, rel=3.0, bright=6000), 204.4, 0.05)
    # VI — first light
    prog(m, 213.2, ['Am', 'F', 'C', 'G'], 3.4, 0.33, bright=1300)
    m.add(strings([A1, E2, A2], 4.3, att=0.5, rel=1.5, bright=400), 227.4, 0.4)
    motif(m, 232.0, 0.07, 1.0, 1.4)
    m.add(strings([A2, E3, A3], 6.0, att=2, rel=2, bright=900), 231.6, 0.2)
    prog(m, 237.8, ['F', 'C', 'E', 'Am'], 2.3, 0.4, bright=1400)
    # VII — the map
    m.add(strings([A1, E2, A2, C3], 7.2, att=2.5, rel=2, bright=900), 247.0, 0.4)
    motif(m, 254.4, 0.07)
    prog(m, 258.8, ['Am', 'F', 'C', 'E'], 2.4, 0.45, bright=1600)
    m.add(strings([A1, Bb2, E3, A3], 5.6, att=0.4, rel=2.5, bright=1600, trem=5), 268.0, 0.5); m.add(boom(5, 36), 268.1, 0.8)
    prog(m, 273.6, ['Am', 'F', 'Dm', 'E'], 2.5, 0.5, bright=1700)
    prog(m, 283.6, ['Am'], 3.0, 0.4, bright=1200)
    m.add(strings(CH['Am'] + [A3, E4], 9.0, att=0.3, rel=6, bright=1800), 286.6, 0.9); m.add(boom(7, 34), 286.6, 1.0)
    motif(m, 289.2, 0.1, 1.0, 1.25, pan=0.2)
    return m.x * 0.7 + convolve(m.x, reverb_ir(3.2, 0.03, 5000)) * 0.45


def fx():
    a = Bus()
    # I
    a.add(calm_sea(0, 12.0, 0.8), 0); a.add(creak(1.4, 15, 30, 330), 4.0, 0.1); a.add(creak(1.2, 15, 28, 360), 8.5, 0.08)
    a.add(calm_sea(12.0, 18.4, 0.5), 12.0); a.add(wind(12.0, 18.4, 0.5, 700), 12.0)
    a.add(calm_sea(18.4, 23.0, 0.5), 18.4); a.add(chirps(4.0, 3), 18.8, 0.01, pan=-0.3)
    a.add(calm_sea(23.0, 33.5, 0.8), 23.0)
    for k in range(2): a.add(oar_stroke(), 23.3 + k * 1.96, 0.28, pan=0.15)
    for k in range(2): a.add(oar_stroke(), 25.9 + k * 2.4, 0.22, pan=-0.15)
    a.add(calm_sea(33.5, 41.4, 0.5), 33.5)
    # II — the calm: barely any sea at all
    a.add(calm_sea(41.4, 50.0, 0.3), 41.4)
    for tt in (42.0, 45.5, 48.0): a.add(creak(1.6, 8, 16, 300), tt, 0.1, pan=-0.3)
    n = int(12.6 * SR); a.add(lp(np.vstack([pink(n), pink(n)]), 200) * 0.05, 50.0)
    for tt in (51.5, 55.0, 58.8): a.add(paper(0.8), tt, 0.06)
    for k in range(6): a.add(bp(noise(1800), 3000, 9000) * np.hanning(1800), 57.0 + k * 0.7, 0.025)  # dividers on paper
    a.add(calm_sea(62.6, 83.5, 0.7), 62.6); a.add(creak(1.4, 12, 22, 340), 63.5, 0.1)
    a.add(chirps(13.5, 14), 69.8, 0.02, pan=0.2)
    for tt, p in ((71.0, 0.5), (73.5, -0.4), (77.4, 0.6)): a.add(lp(gull(), 3800), tt, 0.025, pan=p)
    for k in range(4): a.add(creak(0.5, 30, 50, 520), 80.2 + k * 0.7, 0.1, pan=-0.3)
    a.add(thump(90, 0.4), 81.4, 0.3)
    # III — ashore
    a.add(calm_sea(83.5, 88.7, 0.7), 83.5); a.add(surf(83.5, 88.7, 0.6), 83.5)
    for k in range(3): a.add(oar_stroke(), 83.9 + k * 1.96, 0.3, pan=0.2)
    a.add(chirps(13.0, 10), 84.0, 0.018, pan=-0.3)
    a.add(surf(88.7, 103.0, 1.0), 88.7)
    a.add(thump(80, 0.5), 89.0, 0.2)  # the bow grounds on sand
    for k in range(26): a.add(step_sand(), 93.2 + k * 0.34 + rng.random() * 0.05, 0.1, pan=0.2 * np.sin(k))
    for k in range(16): a.add(step_sand(), 97.3 + k * 0.38, 0.07, pan=0.1)
    a.add(wind(97.0, 128.0, 0.25, 350), 97.0)  # no insects, no birds: only air
    a.add(trickle(4.6), 103.2, 0.05, pan=-0.2)
    a.add(hum(11.6, 54.0, 61.0, 1.0), 115.9, 0.22)
    # IV — the darkening
    a.add(hum(4.0, 61.0, 63.0, 0.4), 127.5, 0.12)
    a.add(wind(132.6, 140.6, 1.2, 450), 132.6); a.add(whoosh(3.0, 200, 3000, rev=True), 137.4, 0.2)
    a.add(surf(132.6, 140.6, 0.4), 132.6)
    a.add(wind(140.6, 175.0, 0.8, 380), 140.6)
    for k in range(16): a.add(step_sand(), 145.3 + k * 0.22, 0.12, pan=0.3 * np.sin(k * 1.3))
    a.add(surf(149.8, 153.2, 0.6), 149.8)
    for tt in (157.0, 159.8, 162.6): a.add(creak(0.6, 20, 35, 700), tt, 0.06, pan=0.3)  # lantern handles
    a.add(calm_sea(164.4, 175.0, 0.6), 164.4)
    for k in range(5): a.add(oar_stroke(), 164.6 + k * 2.09, 0.3, pan=0.1)
    # V — the lights
    a.add(calm_sea(175.0, 204.4, 0.5), 175.0)
    for tt in (176.0, 179.5, 183.0): a.add(creak(1.4, 10, 20, 300), tt, 0.1, pan=-0.3)
    for k in range(3): a.add(creak(0.7, 25, 40, 900), 186.3 + k * 2.09, 0.05)  # the lantern swinging
    a.add(surf(185.2, 192.0, 0.5), 185.2)
    a.add(shimmer(12.0, 4), 192.0, 0.025)
    a.add(hum(4.4, 50.0, 47.0, 1.0), 200.0, 0.18)
    # silence while it sinks; just the faintest water
    a.add(calm_sea(204.4, 213.0, 0.12), 204.4)
    # VI — first light
    a.add(calm_sea(213.0, 227.4, 0.75), 213.0); a.add(lp(gull(), 3000), 216.5, 0.02, pan=0.5)
    for k in range(5): a.add(creak(0.4, 40, 60, 800), 224.8 + k * 0.5, 0.08)  # line running out
    n = int(4.2 * SR); tt = t_axis(n)
    a.add(lp(np.vstack([brown(n), brown(n)]), 220) * 0.4 * env(n, [(0, 0), (0.3, 1), (3.9, 1), (4.2, 0)]), 227.4)
    for k in range(18):
        f0 = 300 + rng.random() * 700; d = 0.05; m_ = int(d * SR); tb = t_axis(m_)
        a.add(np.sin(2 * np.pi * np.cumsum(f0 * (1 + 2 * tb / d)) / SR) * np.exp(-tb * 40), 227.5 + rng.random() * 3.8, 0.04)
    a.add(calm_sea(231.6, 237.8, 0.6), 231.6)
    n = int(4.6 * SR); a.add(lp(np.vstack([pink(n), pink(n)]), 200) * 0.05, 237.8)
    for k in range(20): a.add(bp(noise(1500), 2500, 8000) * np.hanning(1500), 238.0 + k * 0.21 + rng.random() * 0.05, 0.03)  # quill
    a.add(calm_sea(242.4, 247.0, 0.7), 242.4); a.add(creak(1.5, 12, 26, 380), 243.0, 0.1)
    n = int(4.0 * SR); a.add(bp(noise(n), 150, 900) * env(n, [(0, 0), (0.5, 1), (3.5, 1), (4, 0)]) * 0.15, 242.6)  # sails fill
    # VII — the study
    n = int(26.6 * SR); a.add(lp(np.vstack([pink(n), pink(n)]), 180) * 0.04, 247.0)
    for k in range(26): a.add(thump(2400, 0.02) * 0.4, 247.2 + k * 1.0, 0.03, pan=0.6)  # a clock
    a.add(creak(0.9, 10, 18, 500), 254.4, 0.08); a.add(paper(1.4), 255.0, 0.12); a.add(paper(1.6), 258.4, 0.14)
    a.add(calm_sea(273.6, 279.1, 0.6), 273.6); a.add(creak(1.6, 10, 22, 320), 275.0, 0.1)
    a.add(surf(279.1, 283.3, 0.6), 279.1)
    a.add(hum(12.1, 55.0, 58.0, 0.6), 283.3, 0.14)
    return a.x


#  Natural, relaxed, dry narration: no pitch shifting (its artefacts read as robotic), no room reverb,
#  warmer low-mids, softer top and sibilance, gentle compression.
VOICE_FX = ('highpass=f=60,'
            'equalizer=f=170:t=q:w=1.0:g=2.5,equalizer=f=420:t=q:w=1.0:g=-2,equalizer=f=2800:t=q:w=1.6:g=0.5,'
            'treble=g=-3:f=7000,deesser=i=0.4,'
            'acompressor=threshold=-22dB:ratio=2:attack=20:release=250:makeup=1.5')

if __name__ == '__main__':
    B.VOICE_FX = VOICE_FX
    B.main(score=score, fx=fx, room=0.0)
