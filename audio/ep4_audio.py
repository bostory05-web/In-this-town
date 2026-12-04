#!/usr/bin/env python3
"""LOST LEGENDS Ep. 004 soundtrack: "The Island That Only Appears at Low Tide".
Narration, ducking and mastering come from build_audio.py; this file supplies the score, the FX and
the in-world voices. Timings mirror film/js/ep4/shots.js and script/ep4/narration.json.
Usage: EP=4 python3 audio/tts.py && EP=4 python3 audio/layout.py && python3 audio/ep4_audio.py

A new sound for the series: sunny and bright. Marimba, steel pan, shakers and hand drums play an island
theme in G major. Under it a clock ticks, because the day is the deadline. When the tide comes back, the
theme turns to E minor and the drums drive the run. At the very end the theme comes back slightly out of
tune, from a beach a hundred years away.
"""
import os, sys
os.environ['EP'] = '4'
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
import build_audio as B
from build_audio import (SR, N, DUR, CFG, BUILD, Bus, rng, t_axis, lp, hp, bp, noise, pink, brown, env, norm, reverb_ir, convolve, wet,
                         strings, bell, celesta, boom, creak, thump, whoosh, calm_sea, paper, coins, gull, taiko, oar_stroke, ffmpeg_to_48k)

def hz(n): return 440.0 * 2 ** ((n - 69) / 12)
# MIDI note numbers
G2, A2, B2, C3, D3, E3, Fs3, G3, A3, B3 = 43, 45, 47, 48, 50, 52, 54, 55, 57, 59
C4, D4, E4, Fs4, G4, A4, B4, C5, D5, E5, Fs5, G5 = 60, 62, 64, 66, 67, 69, 71, 72, 74, 76, 78, 79
E2, D2, C2, B1 = 40, 38, 36, 35
CH = {'G': [G2, D3, G3, B3, D4], 'Em': [E2, B2, E3, G3, B3], 'C': [C3, G3, C4, E4], 'D': [D3, A3, D4, Fs4], 'Am': [A2, E3, A3, C4],
      'B': [B1, Fs3, B3, 63], 'Bm': [B1, Fs3, B3, D4], 'Dsus': [D3, A3, D4, G4], 'Cmaj7': [C3, G3, B3, E4]}
# the island theme: (note, beat, length), 16 beats
THEME = [(G4, 0, 1), (B4, 1, 0.5), (D5, 1.5, 1), (E5, 2.5, 0.5), (D5, 3, 1), (B4, 4, 1), (A4, 5, 0.5), (G4, 5.5, 0.5), (A4, 6, 1.5),
         (G4, 8, 1), (B4, 9, 0.5), (D5, 9.5, 1), (G5, 10.5, 0.5), (Fs5, 11, 0.5), (E5, 11.5, 0.5), (D5, 12, 1.5),
         (E5, 14, 0.5), (D5, 14.5, 0.5), (B4, 15, 0.5), (A4, 15.5, 0.5), (G4, 16, 2.5)]
THEME_CH = ['G', 'Em', 'C', 'D', 'G', 'Em', 'C', 'D']  # one chord every 2 beats


# ------------------------------------------------------------------ instruments
def marimba(f, dur=1.0):
    n = int(dur * SR); t = t_axis(n)
    x = np.sin(2 * np.pi * f * t) * np.exp(-t * 5.5) + 0.35 * np.sin(2 * np.pi * f * 3.93 * t) * np.exp(-t * 20)
    x += 0.08 * np.sin(2 * np.pi * f * 9.2 * t) * np.exp(-t * 40)
    x += lp(noise(n), 1500) * np.exp(-t * 140) * 0.12  # the mallet
    return x * np.clip(t / 0.002, 0, 1)


def steelpan(f, dur=1.6, bend=0.0):
    n = int(dur * SR); t = t_axis(n)
    fr = f * (1 + bend * np.exp(-t * 30) + 0.0015 * np.sin(2 * np.pi * 5 * t))
    ph = 2 * np.pi * np.cumsum(fr) / SR
    x = np.sin(ph) * np.exp(-t * 2.2) + 0.55 * np.sin(2 * ph) * np.exp(-t * 3.2) + 0.3 * np.sin(3.01 * ph) * np.exp(-t * 4.5)
    x += 0.12 * np.sin(4.02 * ph) * np.exp(-t * 8) + bp(noise(n), 1500, 6000) * np.exp(-t * 200) * 0.15
    return x * np.clip(t / 0.004, 0, 1)


def pluck_bass(f, dur=0.9):
    n = int(dur * SR); t = t_axis(n)
    x = np.sin(2 * np.pi * f * t) + 0.35 * np.sin(4 * np.pi * f * t) * np.exp(-t * 6) + 0.12 * np.sin(6 * np.pi * f * t) * np.exp(-t * 10)
    return lp(x, 900) * np.exp(-t * 3.0) * np.clip(t / 0.006, 0, 1)


def shaker(dur=0.12):
    n = int(dur * SR); t = t_axis(n)
    return hp(noise(n), 5000) * np.sin(np.pi * t / dur) ** 2


def conga(f=200, dur=0.35, slap=0.0):
    n = int(dur * SR); t = t_axis(n)
    ff = f * (1 + 0.25 * np.exp(-t * 40))
    return np.sin(2 * np.pi * np.cumsum(ff) / SR) * np.exp(-t * 11) + bp(noise(n), 800, 5000) * np.exp(-t * 90) * (0.25 + slap)


def tick(f=1900, dur=0.07):
    n = int(dur * SR); t = t_axis(n)
    return (np.sin(2 * np.pi * f * t) * 0.6 + bp(noise(n), f * 0.7, f * 1.5)) * np.exp(-t * 110)


def pad(notes, dur, gain=1.0, bright=1600, att=1.5, rel=2.0, trem=0.0):
    return strings([hz(x) for x in notes], dur, att=att, rel=rel, bright=bright, trem=trem) * gain


# ------------------------------------------------------------------ writing
def theme(m, t0, beat, inst='pan', gain=0.12, upto=None, detune=0.0, octave=0, pan=0.0):
    for i, (nn, b, d) in enumerate(THEME[:upto]):
        f = hz(nn + 12 * octave) * (1 + detune * np.sin(i * 2.3))
        if inst == 'pan': x = steelpan(f, 1.0 + d * beat * 1.2)
        elif inst == 'marimba': x = marimba(f, 0.9 + d * beat)
        else: x = celesta(f, 1.5 + d * beat)
        m.add(x, t0 + b * beat, gain, pan=pan)


def groove(m, t0, chords, beat, gain=1.0, per=2, arp=True, bass=True, perc=True, perc_gain=1.0, arp_oct=12):
    """Island groove: marimba eighths spelling the chord, a plucked bass, shaker eighths, a conga answer."""
    for ci, c in enumerate(chords):
        tc = t0 + ci * per * beat; notes = CH[c]
        if bass:
            m.add(pluck_bass(hz(notes[0])), tc, 0.33 * gain)
            m.add(pluck_bass(hz(notes[0] + 7 if notes[0] + 7 < 52 else notes[0])), tc + beat * 1.5, 0.22 * gain)
        if arp:
            seq = [notes[1], notes[2], notes[3], notes[2]] if len(notes) > 3 else notes[1:] + notes[1:2]
            for k in range(per * 2):
                m.add(marimba(hz(seq[k % len(seq)] + arp_oct - 12 + 12), 0.6), tc + k * beat / 2, (0.075 if k % 2 == 0 else 0.055) * gain, pan=0.25 * np.sin(k))
        if perc:
            for k in range(per * 2):
                m.add(shaker(0.1), tc + k * beat / 2 + 0.01, (0.05 if k % 2 else 0.03) * gain * perc_gain, pan=0.35)
            m.add(conga(210, 0.3), tc + beat * 0.5, 0.12 * gain * perc_gain, pan=-0.3)
            m.add(conga(160, 0.35), tc + beat * 1.0, 0.14 * gain * perc_gain, pan=-0.3)
            m.add(conga(210, 0.3, 0.4), tc + beat * 1.75, 0.10 * gain * perc_gain, pan=-0.3)


def ticks(m, t0, t1, every=1.0, gain=0.06, accel=0.0, pan=0.5):
    t, k = t0, 0
    while t < t1:
        m.add(tick(1900 if k % 2 == 0 else 1500), t, gain, pan=pan); k += 1
        t += max(0.22, every - accel * (t - t0))


def chase(m, t0, t1, beat=0.4545, gain=1.0):
    """E minor, driving: taiko on the downbeat, toms in eighths, a marimba ostinato in sixteenths, strings."""
    seq = [E3, B3, E4, B3, G3, B3, E4, G4]
    prog = ['Em', 'C', 'D', 'B']
    t, bar = t0, 0
    while t < t1 - 0.05:
        c = prog[bar % 4]; root = CH[c][0]
        m.add(taiko(1.4, 58), t, 0.55 * gain); m.add(taiko(1.0, 70), t + 2 * beat, 0.35 * gain)
        for k in range(8): m.add(conga(150 if k % 2 else 190, 0.25), t + k * beat / 2, (0.12 if k % 4 == 0 else 0.07) * gain, pan=-0.25)
        for k in range(8): m.add(shaker(0.08), t + k * beat / 2, 0.035 * gain, pan=0.4)
        shift = root - E2 if root - E2 < 6 else root - E2 - 12
        for k in range(16): m.add(marimba(hz(seq[k % 8] + shift), 0.35), t + k * beat / 4, 0.05 * gain, pan=0.2 * np.sin(k))
        m.add(pluck_bass(hz(root)), t, 0.35 * gain); m.add(pluck_bass(hz(root)), t + 1.5 * beat, 0.25 * gain); m.add(pluck_bass(hz(root + 12)), t + 3 * beat, 0.2 * gain)
        m.add(pad(CH[c][1:], 4 * beat + 0.6, 1.0, bright=1700, att=0.15, rel=0.6, trem=8), t, 0.16 * gain)
        t += 4 * beat; bar += 1
    return t


def score():
    m = Bus(); b = 60 / 108  # the island tempo
    # ---- cold open: an empty sea at dawn; the island rises
    m.add(pad([E3, B3, E4], 8.0, att=3.5, rel=2.5, bright=1200), 0.2, 0.16)
    m.add(pad([G4, B4], 7.5, att=3.0, rel=2.0, bright=3200, trem=5), 3.0, 0.05)
    m.add(pad([C3, G3, C4, E4], 5.0, att=2.5, rel=1.2, bright=1400), 7.0, 0.2)
    m.add(pad([D3, A3, D4, Fs4], 5.0, att=1.5, rel=1.5, bright=1800), 11.2, 0.24)
    for k in range(14): m.add(marimba(hz([D5, A4, Fs4, D4][k % 4] + 12 * (k // 8)), 0.8), 11.5 + k * 0.3, 0.03 + k * 0.004, pan=0.3 * np.sin(k))
    m.add(boom(5, 40), 15.7, 0.5); m.add(whoosh(1.5, 300, 6000), 14.4, 0.06)
    # white sand, green palms, gold: the theme, first time, on the pan
    groove(m, 16.0, ['G', 'Em'], b, 0.8)
    theme(m, 16.0, b, 'pan', 0.1, upto=9)
    m.add(pad([G3, B3, D4, G4], 2.6, att=0.3, rel=1.5, bright=2800, trem=6), 19.4, 0.1)
    m.add(celesta(hz(G5), 2.0), 19.5, 0.05); m.add(celesta(hz(D5 + 12), 2.0), 19.8, 0.04)
    # the rule: the groove stops, a clock starts
    m.add(pad([E2, B2, E3, G3], 10.4, att=1.0, rel=2.5, bright=900), 21.6, 0.3)
    ticks(m, 21.7, 31.0, 1.0, 0.05)
    m.add(pad([C3, G3, B3, E4], 4.0, att=1.2, rel=1.0, bright=1200, trem=3), 26.3, 0.18)
    m.add(boom(6, 36), 30.2, 0.75); m.add(pad([B1, Fs3, B2], 2.2, att=0.05, rel=1.2, bright=700), 30.2, 0.35)
    # ---- title: the full theme
    groove(m, 32.0, THEME_CH, b * 0.95, 1.0)
    theme(m, 32.0, b * 0.95, 'pan', 0.12)
    theme(m, 32.0, b * 0.95, 'marimba', 0.05, octave=-1, pan=-0.3)
    m.add(boom(4, 46), 32.0, 0.3)
    # ---- I · the sea goes out: soft wonder
    m.add(pad([G3, D4, G4], 7.5, att=2.0, rel=2.0, bright=1500), 40.6, 0.14)
    groove(m, 44.2, ['G', 'C', 'G', 'D'], b * 1.1, 0.55, perc=False)
    m.add(pad([E3, B3, E4, G4], 8.0, att=2.5, rel=2.0, bright=1300, trem=4), 51.7, 0.16)
    for k in range(12): m.add(celesta(hz([E5, B4, G4, B4][k % 4]), 1.6), 52.0 + k * 0.55, 0.025, pan=0.4 * np.sin(k))
    m.add(pad([C3, G3, C4, E4], 4.0, att=1.5, rel=1.5, bright=1600), 55.6, 0.14)
    m.add(pad([D3, A3, D4, Fs4, A4], 4.5, att=1.0, rel=2.0, bright=2400), 59.4, 0.18)
    theme(m, 59.6, b, 'pan', 0.07, upto=5)
    groove(m, 62.8, ['G', 'Em'], b, 0.6, perc=False)
    # the Black Gull: the first minor turn
    m.add(pad([E2, B2, E3], 12.0, att=0.6, rel=2.0, bright=700), 66.2, 0.3)
    for k in range(8): m.add(taiko(1.2, 52), 69.9 + k * 1.0, 0.18 + 0.02 * k)
    m.add(pad([C3, E3, G3, B3], 4.0, att=0.3, rel=1.5, bright=900, trem=6), 74.2, 0.22)
    m.add(boom(4, 38), 74.3, 0.4)
    # she looks at the island, the sun, the crew: the clock
    ticks(m, 78.2, 83.0, 0.6, 0.06)
    m.add(pad([D3, A3, D4], 4.8, att=0.8, rel=0.6, bright=1500, trem=4), 78.2, 0.18)
    # "Row!": the race
    groove(m, 83.0, ['G', 'D', 'Em', 'C'], 0.44, 1.0, per=2)
    m.add(taiko(1.4, 60), 83.0, 0.4); m.add(taiko(1.0, 70), 84.76, 0.3); m.add(taiko(1.4, 60), 86.52, 0.4)
    theme(m, 83.4, 0.44, 'pan', 0.08, upto=9)
    # ---- II · the island up close: curious, light
    m.add(pad([G3, B3, D4, Fs4], 6.0, att=1.5, rel=2.0, bright=2200), 88.7, 0.14)
    groove(m, 91.7, ['Cmaj7', 'G', 'Cmaj7', 'D', 'Em', 'C', 'G', 'D'], b * 1.05, 0.55, perc_gain=0.6)
    m.add(pad([C3, G3, C4, E4], 5.5, att=1.5, rel=2.0, bright=1500), 103.1, 0.14)
    theme(m, 103.4, b * 1.1, 'marimba', 0.06, upto=9)
    m.add(pad([E3, G3, B3, E4], 3.2, att=1.0, rel=1.5, bright=1300), 108.6, 0.14)
    # three lines on the back: mystery
    m.add(pad([A2, E3, A3, C4], 8.5, att=1.2, rel=2.5, bright=1100, trem=4), 113.5, 0.2)
    for k, nn in enumerate([E5, C5, A4, E5, B4, G4, A4, E4]): m.add(celesta(hz(nn), 2.0), 113.8 + k * 0.62, 0.04, pan=0.3)
    m.add(pad([Fs3, A3, C4, E4], 4.0, att=1.0, rel=2.0, bright=1100), 121.8, 0.18)
    # over the jungle: the theme opens up
    groove(m, 125.3, ['G', 'Em', 'C', 'D'], b, 0.9)
    theme(m, 125.3, b, 'pan', 0.1, upto=9)
    # ---- III · turtle, jungle, bells: adventure
    groove(m, 130.9, ['Em', 'C', 'G', 'D', 'Em', 'C', 'D', 'D'], b, 0.75)
    m.add(pad([E3, B3, E4], 4.0, att=1.0, rel=1.5, bright=1200), 138.5, 0.15)
    m.add(pad([A2, E3, A3, C4], 7.5, att=1.2, rel=2.0, bright=1000, trem=3), 142.4, 0.18)
    m.add(pad([D3, A3, D4, Fs4], 4.0, att=1.5, rel=1.5, bright=1500), 149.6, 0.14)
    for k in range(10): m.add(marimba(hz([D5, B4, A4, Fs4, A4][k % 5]), 0.7), 150.0 + k * 0.4, 0.035, pan=0.3)
    m.add(pad([G3, B3, D4, G4], 6.0, att=1.0, rel=1.5, bright=2600, trem=5), 153.9, 0.16)
    # "Eight bells!": the music holds its breath for the bells
    m.add(pad([D3, A3, D4], 2.2, att=0.2, rel=0.6, bright=2000), 158.3, 0.2)
    m.add(pad([E2, B2, E3], 7.0, att=2.0, rel=2.0, bright=600), 160.3, 0.12)
    # under their feet: a boom; at noon, the clock
    m.add(boom(6, 34), 167.2, 0.8)
    m.add(pad([B1, Fs3, B2, D4], 4.0, att=0.3, rel=1.0, bright=800, trem=5), 167.3, 0.25)
    ticks(m, 171.1, 179.3, 0.5, 0.05, accel=0.02)
    m.add(pad([C3, G3, C4, E4], 4.3, att=1.0, rel=0.6, bright=1500, trem=4), 171.1, 0.15)
    m.add(pad([D3, A3, D4, Fs4, A4], 4.0, att=0.5, rel=0.6, bright=2000, trem=6), 175.3, 0.2)
    groove(m, 179.3, ['G', 'D', 'Em', 'D', 'C'], b, 0.8, perc_gain=1.2)
    for k in range(4): m.add(taiko(1.1, 60), 179.3 + k * 2 * b, 0.25)
    # ---- IV · the vault: awe, then Crowe
    m.add(whoosh(2.0, 2000, 200, rev=True), 184.8, 0.08)
    m.add(pad([C3, G3, C4, E4, G4], 7.5, att=2.5, rel=2.5, bright=2400, trem=3), 185.0, 0.18)
    m.add(pad([G3, D4, G4, B4, D5], 12.0, att=1.0, rel=3.0, bright=4200, trem=6), 191.5, 0.12)
    for k in range(24): m.add(celesta(hz([G5, D5, B4, G5, E5, D5][k % 6] + (12 if k % 7 == 0 else 0)), 2.0), 191.8 + k * 0.33, 0.03, pan=0.5 * np.sin(k * 1.3))
    m.add(boom(5, 48), 191.75, 0.35)
    theme(m, 196.0, b * 1.2, 'celesta', 0.06, upto=9, octave=1)
    m.add(pad([C3, G3, C4, E4, G4, B4], 5.0, att=1.0, rel=2.0, bright=3000), 199.8, 0.18)
    m.add(pad([G3, D4, G4, B4], 2.8, att=0.6, rel=1.0, bright=2400), 204.3, 0.12)
    # someone behind them: Crowe's motif (low, slinking marimba in E minor)
    m.add(pad([E2, B2, E3], 15.0, att=0.2, rel=2.0, bright=600), 206.7, 0.35)
    m.add(boom(4, 40), 206.75, 0.5)
    crowe = [E3, G3, Fs3, 51, E3, B2, C3, B2]
    for rep in range(4):
        for k, nn in enumerate(crowe): m.add(marimba(hz(nn), 0.6), 207.0 + rep * 3.6 + k * 0.45, 0.06, pan=-0.2)
    m.add(pad([C3, E3, G3, B3], 4.0, att=0.5, rel=1.5, bright=900, trem=4), 217.8, 0.22)
    # ---- V · the tide: the clock speeds up
    ticks(m, 221.7, 237.6, 0.6, 0.05, accel=0.022)
    m.add(pad([A2, E3, A3, C4], 6.6, att=1.5, rel=1.0, bright=1000, trem=4), 221.7, 0.18)
    m.add(pad([B1, Fs3, B2, D4], 4.1, att=0.5, rel=0.8, bright=1200, trem=7), 228.3, 0.22)
    m.add(pad([C3, G3, C4, E4], 5.3, att=0.6, rel=0.8, bright=1500, trem=8), 232.4, 0.22)
    for k in range(10): m.add(taiko(0.9, 55), 232.4 + k * 0.53, 0.12 + 0.02 * k)
    # she ran: the chase
    m.add(boom(4, 42), 237.7, 0.5)
    end = chase(m, 237.7, 256.6, 0.4545, 1.0)
    # they reached the boat as the sun touched the sea: the theme, broad and urgent, over the rowing
    m.add(pad([G2, D3, G3, B3, D4], 8.5, att=0.3, rel=2.0, bright=2400), 256.6, 0.24)
    groove(m, 256.6, ['G', 'Em', 'C', 'D', 'G'], 0.47, 1.0)
    theme(m, 256.6, 0.47, 'pan', 0.11, upto=16)
    for k in range(4): m.add(taiko(1.2, 58), 256.6 + k * 0.94, 0.28)
    # ---- VI · nothing there; then the coin
    m.add(pad([C3, G3, C4, E4], 5.0, att=0.6, rel=2.0, bright=1100), 264.7, 0.2)
    m.add(pad([E3, B3, E4, G4], 9.0, att=2.0, rel=3.0, bright=900), 267.6, 0.16)
    theme(m, 268.6, 0.75, 'pan', 0.045, upto=5, detune=0.004)
    m.add(pad([G3, B3, D4], 8.0, att=3.0, rel=2.0, bright=1000), 275.2, 0.12)
    for k, nn in enumerate([B4, D5, G4, A4, B4, D5, E5, D5]): m.add(steelpan(hz(nn), 1.8), 276.0 + k * 0.9, 0.04, pan=0.2)
    m.add(pad([C3, G3, C4, E4], 6.5, att=1.5, rel=2.0, bright=1400, trem=3), 281.2, 0.15)
    m.add(pad([A2, E3, A3, C4], 3.5, att=1.0, rel=0.4, bright=1100, trem=5), 284.4, 0.16)
    m.add(boom(6, 36), 287.75, 0.8); m.add(pad([B1, Fs3, B2, D3], 4.5, att=0.05, rel=2.0, bright=800), 287.75, 0.35)
    m.add(pad([E2, B2, E3, G3], 5.0, att=1.0, rel=2.0, bright=900), 291.9, 0.2)
    ticks(m, 292.2, 296.0, 1.0, 0.035)
    # ---- VII · the beach, a hundred years on: the theme, hazy and slightly out of tune
    m.add(pad([G3, D4, G4], 17.0, att=3.0, rel=3.0, bright=1200, trem=2), 296.3, 0.13)
    theme(m, 297.0, 0.7, 'pan', 0.05, upto=9, detune=0.008, pan=-0.2)
    m.add(pad([E3, G3, B3, D4], 8.0, att=2.0, rel=3.0, bright=1000, trem=3), 303.9, 0.14)
    m.add(boom(4, 44), 313.35, 0.35); m.add(steelpan(hz(G4), 2.5), 313.4, 0.06); m.add(steelpan(hz(G4) * 1.01, 2.5), 315.35, 0.06)
    m.add(boom(4, 44), 315.3, 0.3)
    # next summer: the theme, bright for one moment
    groove(m, 317.3, ['G', 'Em', 'C'], b, 0.8)
    theme(m, 317.3, b, 'pan', 0.1, upto=9)
    # be off the island: down to the low E, the ghost, the clock
    m.add(pad([E2, B2, E3, G3], 11.5, att=1.0, rel=3.0, bright=800), 322.8, 0.25)
    ticks(m, 323.0, 331.0, 1.0, 0.04)
    m.add(boom(5, 36), 327.5, 0.4)
    m.add(pad([C3, G3, B3, E4], 4.5, att=2.0, rel=2.0, bright=900, trem=4), 330.5, 0.14)
    # end card: the theme's last phrase on the pan, and one final low note
    for nn, bb in ((E5, 0), (D5, 0.5), (B4, 1.0), (A4, 1.5), (G4, 2.0)): m.add(steelpan(hz(nn), 3.0), 334.6 + bb * 0.5, 0.08)
    m.add(pad([G2, D3, G3, B3], 3.6, att=0.1, rel=2.0, bright=1500), 335.6, 0.2); m.add(boom(4, 46), 335.6, 0.3)
    return m.x * 0.75 + convolve(m.x, reverb_ir(2.2, 0.02, 6000)) * 0.32


# ------------------------------------------------------------------ sound design
def surf(t0, t1, level=1.0):
    """Small waves breaking on a beach: the bright sea, every few seconds."""
    n = int((t1 - t0) * SR); out = np.zeros((2, n)); t = 0.3
    while t < t1 - t0 - 1.0:
        d = 2.6 + rng.random() * 1.2; k = int(d * SR); tb = t_axis(k)
        e = np.interp(tb, [0, 0.4, 0.9, d], [0, 1, 0.55, 0])
        w = bp(noise(k), 300, 6000) * e + lp(brown(k), 250) * e * 0.5
        p = rng.random() * 0.6 - 0.3; i = int(t * SR); m = min(k, n - i)
        out[0, i:i + m] += w[:m] * (1 - p); out[1, i:i + m] += w[:m] * (1 + p)
        t += 3.5 + rng.random() * 2.5
    return out * env(n, [(0, 0), (0.6, 1), (t1 - t0 - 0.6, 1), (t1 - t0, 0)]) * 0.05 * level


def birds(dur, rate=1.2):
    """Tropical birds: whistles, trills and the odd parrot squawk."""
    n = int(dur * SR); out = np.zeros(n)
    for _ in range(int(dur * rate)):
        kind = rng.random(); i = int(rng.random() * max(1, n - SR))
        if kind < 0.5:  # a two-note whistle
            for j in range(2):
                d = 0.12 + rng.random() * 0.1; k = int(d * SR); tb = t_axis(k); f = 2200 + rng.random() * 1800
                s = np.sin(2 * np.pi * np.cumsum(f * (1 + (0.2 if j else -0.1) * tb / d)) / SR) * np.sin(np.pi * tb / d)
                ii = i + int(j * 0.2 * SR); out[ii:ii + k] += s[:max(0, min(k, n - ii))] * 0.5
        elif kind < 0.85:  # a trill
            d = 0.5; k = int(d * SR); tb = t_axis(k); f = 3200 + rng.random() * 1500
            s = np.sin(2 * np.pi * np.cumsum(f * (1 + 0.06 * np.sin(2 * np.pi * 24 * tb))) / SR) * np.sin(np.pi * tb / d) * (0.5 + 0.5 * np.sin(2 * np.pi * 24 * tb))
            out[i:i + k] += s[:max(0, min(k, n - i))] * 0.3
        else:  # a parrot, far off
            d = 0.25; k = int(d * SR); tb = t_axis(k)
            s = bp(np.sign(np.sin(2 * np.pi * np.cumsum(np.interp(tb, [0, d], [900, 700])) / SR)) + noise(k) * 0.3, 700, 3000) * np.sin(np.pi * tb / d)
            out[i:i + k] += s[:max(0, min(k, n - i))] * 0.25
    return out


def insects(dur, level=1.0):
    n = int(dur * SR); t = t_axis(n)
    x = bp(noise(n), 5500, 7500) * (0.6 + 0.4 * np.sin(2 * np.pi * 31 * t)) * (0.7 + 0.3 * np.sin(2 * np.pi * 0.2 * t))
    return x * env(n, [(0, 0), (1, 1), (dur - 1, 1), (dur, 0)]) * 0.012 * level


def palms(t0, t1, level=1.0):
    n = int((t1 - t0) * SR); t = t_axis(n)
    g = 0.6 + 0.4 * np.sin(2 * np.pi * 0.1 * t + t0) * np.sin(2 * np.pi * 0.17 * t)
    x = np.vstack([bp(noise(n), 1500, 6000), bp(noise(n), 1500, 6000)]) * g
    return x * env(n, [(0, 0), (0.8, 1), (t1 - t0 - 0.8, 1), (t1 - t0, 0)]) * 0.025 * level


def bronze(f, dur=5.0):
    return bell(f, dur, ((0.5, 0.6, 0.6), (1, 1, 0.9), (1.19, 0.5, 1.2), (1.5, 0.35, 1.6), (2.0, 0.4, 2.0), (2.66, 0.2, 3.0), (4.1, 0.08, 5)))


def grind(dur, level=1.0, fc=180):
    """Stone moving on stone: low rumble plus a gritty scrape."""
    n = int(dur * SR); t = t_axis(n)
    r = lp(brown(n), fc) * (0.7 + 0.3 * np.sin(2 * np.pi * 7 * t)); s = bp(noise(n), 600, 3500) * (0.4 + 0.6 * np.abs(np.sin(2 * np.pi * 11 * t + 3 * np.sin(2 * np.pi * 1.3 * t))))
    return norm(r + s * 0.35, 1.0) * env(n, [(0, 0), (0.3, 1), (dur - 0.5, 0.9), (dur, 0)]) * level


def water_rush(dur, a=0.0, b=1.0, fc0=400, fc1=2200):
    """Water pouring down the stairs: from a trickle to a roar."""
    n = int(dur * SR); t = t_axis(n); out = np.zeros((2, n)); blk = 4800
    x = np.vstack([noise(n), noise(n)])
    for i in range(0, n, blk):
        k = i / n; fc = fc0 + (fc1 - fc0) * k; seg = x[:, max(0, i - 4096): i + blk]
        y = bp(seg, fc * 0.3, min(fc * 2.5, 18000)); out[:, i:i + blk] = y[:, -out[:, i:i + blk].shape[1]:]
    g = a + (b - a) * np.clip(t / dur, 0, 1) ** 1.5
    return out * g * env(n, [(0, 0), (0.4, 1), (dur - 0.4, 1), (dur, 0)])


def drips(dur, rate=2.0):
    out = np.zeros(int(dur * SR))
    for _ in range(int(dur * rate)):
        f = 900 + rng.random() * 1200; d = 0.05; k = int(d * SR); tb = t_axis(k)
        s = np.sin(2 * np.pi * np.cumsum(f * (1 + 1.2 * tb / d)) / SR) * np.exp(-tb * 60)
        i = int(rng.random() * (len(out) - k)); out[i:i + k] += s * (0.3 + 0.7 * rng.random())
    return out


def step(f=150, wet_=0.0):
    x = thump(f, 0.18) * 0.8
    if wet_: n = len(x); x = x + bp(noise(n), 500, 5000) * np.exp(-t_axis(n) * 18) * wet_
    return x


def splashy(dur=0.6):
    n = int(dur * SR); t = t_axis(n)
    return bp(noise(n), 300, 6000) * np.exp(-t * 9) + lp(brown(n), 300) * np.exp(-t * 6) * 0.5


def flop():
    n = int(0.12 * SR); t = t_axis(n)
    return bp(noise(n), 800, 4000) * np.exp(-t * 50) + np.sin(2 * np.pi * 300 * t) * np.exp(-t * 60) * 0.4


def fx():
    a = Bus(); V = Bus()  # V: the vault (stone room reverb)
    # ---- cold open
    a.add(calm_sea(0, 6.9, 0.8), 0)
    a.add(calm_sea(6.9, 16.0, 0.8), 6.9)
    a.add(water_rush(9.0, 0.15, 0.9, 300, 1600) * 0.06, 6.9)  # the sea pouring off the rising island
    a.add(lp(brown(int(8 * SR)), 90) * env(int(8 * SR), [(0, 0), (3, 1), (7, 0.6), (8, 0)]) * 0.5, 7.5)
    for tt in (12.5, 14.0, 15.2): a.add(gull(), tt, 0.02, pan=0.4)
    a.add(surf(16.0, 21.6, 1.0), 16.0); a.add(palms(16.0, 21.6), 16.0); a.add(birds(5.5, 1.5), 16.0, 0.02, pan=0.2)
    V.add(coins(2.0, 18), 19.6, 0.05)
    a.add(surf(21.6, 32.0, 0.7), 21.6); a.add(palms(21.6, 32.0, 0.6), 21.6)
    a.add(gull(), 23.0, 0.02, pan=-0.4)
    # title
    a.add(surf(32.0, 40.6, 0.6), 32.0); a.add(gull(), 34.5, 0.015, pan=0.5); a.add(gull(), 37.2, 0.015, pan=-0.3)
    # ---- I · the Marigold at anchor; the sea goes out
    a.add(calm_sea(40.6, 66.2, 0.9), 40.6)
    for tt in (41.5, 45.0, 49.5, 56.0, 61.0): a.add(creak(1.4, 12, 24, 360), tt, 0.06, pan=0.3 * np.sin(tt))
    a.add(water_rush(14.0, 0.5, 0.2, 500, 300) * 0.04, 47.7)  # the water drawing back over the reef
    for tt in (44.0, 52.5, 58.5, 64.0): a.add(gull(), tt, 0.015, pan=0.5 * np.sin(tt))
    a.add(calm_sea(66.2, 83.0, 0.9), 66.2)
    for k in range(6): a.add(oar_stroke(), 70.2 + k * 0.65, 0.05, pan=0.6)  # the Black Gull's boats, far
    a.add(creak(1.6, 10, 20, 300), 74.6, 0.05)
    # Row! The race
    a.add(calm_sea(83.0, 88.7, 1.0), 83.0)
    for k in range(9): a.add(oar_stroke(), 83.4 + k * 0.6, 0.11, pan=-0.2 + 0.4 * (k % 2))
    # ---- II · on the island
    a.add(surf(88.7, 130.9, 1.0), 88.7); a.add(palms(88.7, 130.9, 0.8), 88.7); a.add(birds(42, 0.8), 88.7, 0.02, pan=0.3)
    for tt in (89.5, 93.0, 101.0, 118.0, 127.0): a.add(gull(), tt, 0.015, pan=0.4 * np.sin(tt))
    a.add(drips(4.0, 3.0), 91.8, 0.02, pan=-0.3)  # seaweed dripping from the palms
    for k in range(9): a.add(flop(), 95.8 + k * 0.38 + rng.random() * 0.15, 0.06, pan=0.2)  # little fish in the pools
    for k in range(4): a.add(splashy(0.3), 99.4 + k * 0.9, 0.03, pan=0.1)
    a.add(paper(1.2), 103.4, 0.12); a.add(paper(0.9), 113.6, 0.1)  # the map, unrolled, then turned over
    # ---- III · the turtle, the jungle, the tower
    a.add(surf(130.9, 134.6, 0.7), 130.9)
    a.add(insects(49.4, 1.0), 134.6); a.add(birds(49.4, 1.3), 134.6, 0.025, pan=-0.2); a.add(palms(134.6, 184.7, 0.7), 134.6)
    for k in range(10): a.add(step(170 + 30 * rng.random()), 134.8 + k * 0.38, 0.06, pan=0.2)
    for k, n_ in enumerate((60, 64, 67)): a.add(bronze(hz(n_), 4.0), 142.8 + k * 0.35, 0.01, pan=-0.2 + 0.2 * k)  # a breath of wind in the bells
    a.add(creak(1.0, 10, 18, 240), 159.6, 0.08)  # the rope taken up
    # the bells: two, two, two and two (BELL_HITS in shots.js)
    for k, tt in enumerate((160.3, 160.75, 161.65, 162.1, 163.0, 163.45, 164.35, 164.8)):
        for j, n_ in enumerate((60, 64, 67)): a.add(bronze(hz(n_) * (1 + 0.002 * j), 5.5), tt + 0.012 * j, 0.11 - 0.01 * j, pan=-0.3 + 0.3 * j)
    # under their feet
    a.add(grind(3.6, 0.35, 120), 167.3); a.add(boom(5, 30), 167.3, 0.3)
    for k in range(3): a.add(lp(brown(int(0.6 * SR)), 300) * 0.15, 168.0 + k * 0.7, 1.0)
    a.add(grind(5.0, 0.28, 200), 179.6)  # the slab slides
    a.add(thump(90, 0.4), 184.3, 0.4)
    # ---- IV · down into the vault
    n = int(52 * SR); V.add(lp(np.vstack([pink(n), pink(n)]), 300) * 0.03, 184.7)  # room tone
    V.add(drips(52, 0.8), 184.7, 0.02)
    for k in range(12): V.add(step(150 + 20 * rng.random()), 187.8 + k * 0.33, 0.06, pan=-0.2)
    V.add(coins(1.4, 14), 192.2, 0.05); V.add(coins(1.0, 8), 196.5, 0.04); V.add(coins(1.4, 10), 201.0, 0.035)
    for k in range(8): V.add(step(130), 206.8 + k * 0.42, 0.1, pan=0.4)  # Crowe on the stairs
    for k in range(14): V.add(step(140 + 30 * rng.random()), 214.2 + k * 0.27, 0.07, pan=0.5)  # his men
    for k in range(3): V.add(step(140), 218.2 + k * 0.6, 0.08, pan=0.1)
    # ---- V · the tide
    V.add(coins(3.0, 40), 221.8, 0.1, pan=-0.3)  # Crowe's hands in the gold
    V.add(drips(3.0, 4.0), 225.4, 0.06, pan=0.4)
    V.add(water_rush(8.0, 0.05, 0.7, 500, 1800), 224.8, 0.1, pan=0.3)
    a.add(surf(232.4, 237.7, 1.4), 232.4); a.add(water_rush(5.3, 0.3, 1.0, 200, 900), 232.4, 0.06)  # the sea comes back over the reef
    V.add(water_rush(9.6, 0.7, 1.0, 1200, 2000), 232.8, 0.12, pan=0.3)
    for k in range(14): V.add(step(160, 0.6), 238.0 + k * 0.3, 0.09, pan=0.2)  # running, splashing
    V.add(coins(3.0, 40), 244.0, 0.08, pan=-0.4); V.add(paper(1.5), 245.0, 0.05)
    # out on the island: running through rising water
    a.add(water_rush(9.3, 0.5, 1.0, 300, 1200), 247.3, 0.08)
    a.add(surf(247.3, 260.0, 1.6), 247.3)
    for k in range(22): a.add(splashy(0.35), 247.5 + k * 0.29, 0.06 + 0.002 * k, pan=0.3 * np.sin(k))
    a.add(lp(brown(int(4 * SR)), 120) * env(int(4 * SR), [(0, 0), (1.5, 1), (4, 0)]) * 0.35, 253.4)  # the island going under
    # the boat
    a.add(calm_sea(256.6, 275.2, 1.0), 256.6)
    for k in range(13): a.add(oar_stroke(), 256.9 + k * 0.62, 0.13, pan=-0.2 + 0.4 * (k % 2))
    a.add(whoosh(3.0, 600, 120), 264.4, 0.04)
    for k in range(4): a.add(oar_stroke(), 267.8 + k * 1.6, 0.04)
    # ---- VI · night on the Marigold
    a.add(calm_sea(275.2, 296.3, 0.7), 275.2)
    for k in range(7): a.add(creak(0.9, 25, 40, 900), 275.6 + k * 2.8, 0.03, pan=-0.4)  # the lantern
    for tt in (277.0, 283.0, 290.0): a.add(creak(1.6, 8, 16, 300), tt, 0.05, pan=0.3)
    a.add(B.bell(2900, 0.6, ((1, 1, 6), (2.3, 0.4, 9))), 279.6, 0.02)  # the coin in his palm
    a.add(insects(21, 0.25), 275.2)
    # ---- VII · the beach, a hundred years on
    a.add(surf(296.3, 334.2, 0.9), 296.3); a.add(palms(296.3, 334.2, 0.7), 296.3); a.add(birds(38, 0.5), 296.3, 0.012)
    for tt in (299.0, 306.0, 318.5, 324.0): a.add(gull(), tt, 0.012, pan=0.4 * np.sin(tt))
    a.add(whoosh(2.0, 300, 3000), 312.0, 0.03); a.add(whoosh(2.0, 300, 3000), 314.1, 0.03)
    a.add(surf(334.2, DUR - 0.1, 0.5), 334.2)
    return a.x + V.x * 0.6 + convolve(V.x, reverb_ir(2.4, 0.03, 4500)) * 0.5


# ------------------------------------------------------------------ in-world voices
def extras():
    bus = Bus()
    src = lambda X: os.path.join(BUILD, 'narration', X['id'] + '.wav')
    for X in CFG.get('extras', []):
        if X.get('ghost'):  # Crowe on the beach: close, then smeared into the wind
            x = norm(ffmpeg_to_48k(src(X), 'highpass=f=200,lowpass=f=5000,acompressor=threshold=-24dB:ratio=3'), 0.8)
            x *= 0.85 + 0.15 * np.sin(2 * np.pi * 2.7 * t_axis(len(x)))
            pad_ = np.concatenate([x, np.zeros(int(4 * SR))])
            tail = convolve(pad_, reverb_ir(4.0, 0.05, 3500))
            dry = np.vstack([pad_, np.roll(pad_, 700)])
            bus.add(dry * 0.5 + tail[:, :dry.shape[1]] * 0.8, X['at'], X['gain'], pan=X.get('pan', 0.0))
        else:
            f = 'highpass=f=120,lowpass=f=7000,acompressor=threshold=-22dB:ratio=3'
            if X.get('child'): f = 'rubberband=pitch=1.18:formant=preserved,' + f
            x = norm(ffmpeg_to_48k(src(X), f), 0.8)
            room = reverb_ir(1.6, 0.03, 4500) if 206 < X['at'] < 222 else reverb_ir(0.6, 0.01, 7000)
            bus.add(wet(x, room, 0.3 if 206 < X['at'] < 222 else 0.12), X['at'], X['gain'], pan=X.get('pan', 0.0))
    return bus.x


#  Natural, relaxed, dry narration (as Episodes 002 and 003).
VOICE_FX = ('highpass=f=60,'
            'equalizer=f=170:t=q:w=1.0:g=2.5,equalizer=f=420:t=q:w=1.0:g=-2,equalizer=f=2800:t=q:w=1.6:g=0.5,'
            'treble=g=-3:f=7000,deesser=i=0.4,'
            'acompressor=threshold=-22dB:ratio=2:attack=20:release=250:makeup=1.5')

if __name__ == '__main__':
    B.VOICE_FX = VOICE_FX
    B.extras = extras
    B.main(score=score, fx=fx, room=0.0)
