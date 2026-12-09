#!/usr/bin/env python3
"""LOST LEGENDS Ep. 006 soundtrack: "Still Lit" (the lighthouse on Skerra Rock).
Every cue is placed from the line timings in script/ep6/narration.json (audio/ep6_timing.py), the same
numbers the picture uses (film/js/ep6/timing.js), so music and effects land on the cuts.

Voices (LOCKED, see audio/voices/cast.json): the narrator is Kokoro am_michael with the narrator chain from
cast.json; dialogue is the voicebank takes (captain = Reid, sailor = Joseph, elder = Donald), dry and close,
no room, no panning. Donald's line at the lamp (a dead man) gets only a short, soft tail.

The sound: the sea round the rock, wind, and the light itself. The lamp's clockwork ticks while it turns;
in the kitchen the clock has stopped, so the room is silent. The theme is a slow figure in A minor, the
"keeper's call": a rising fourth and a falling answer. In the lantern room it is played on glass, out of
tune; at the end, over the light that still comes on, it is played once more, whole.
Usage: EP=6 python3 audio/tts.py && python3 audio/ep6_timing.py && python3 audio/ep6_audio.py"""
import json, os, subprocess, sys, wave
os.environ['EP'] = '6'
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from scipy import signal
import build_audio as B
from build_audio import (SR, N, DUR, CFG, BUILD, Bus, rng, t_axis, lp, hp, bp, noise, pink, brown, env, norm, reverb_ir, convolve,
                         strings, bell, celesta, boom, creak, thump, whoosh, calm_sea, storm_sea, thunder, paper, gull, taiko, ffmpeg_to_48k)
import ep5_audio as A
from ep5_audio import hz, glass, drone, sparkle, heartbeat, wind, slosh, groan, crackle, flame, lantern_on, steps

CAST = json.load(open(os.path.join(B.ROOT, 'audio/voices/cast.json')))
NARR_FX = CAST['narrator'].get('legacy_kokoro', CAST['narrator'])['fx']  # this episode's (Kokoro) narrator
DLG_FX = CAST['dialogue']['fx'] if 'fx' in CAST.get('dialogue', {}) else (
    'highpass=f=80,equalizer=f=300:t=q:w=1.2:g=-1.0,equalizer=f=3200:t=q:w=1.5:g=1.0,deesser=i=0.3,'
    'acompressor=threshold=-21dB:ratio=2.2:attack=12:release=200:makeup=1.3')
LINES = {L['id']: L for L in CFG['lines']}
def S(i, o=0.0): return LINES[i]['at'] + o
def E(i, o=0.0): return LINES[i]['at'] + LINES[i]['dur'] + o

# A minor: the chords
A1, C2, D2, E2, F2, G2, A2 = 33, 36, 38, 40, 41, 43, 45
CH = {'Am': [33, 40, 45, 48, 52], 'F': [29, 41, 45, 48, 53], 'C': [36, 43, 48, 52, 55], 'G': [31, 43, 47, 50, 55],
      'Dm': [38, 45, 50, 53, 57], 'E': [28, 40, 44, 47, 52], 'A': [33, 40, 45, 49, 52], 'Fmaj7': [29, 41, 45, 48, 52, 57]}
# the keeper's call: (note, beat, length)
THEME = [(69, 0, 1), (74, 1, 1.5), (72, 2.5, 0.5), (71, 3, 0.5), (69, 3.5, 2.5), (64, 6, 1), (67, 7, 1), (69, 8, 3)]
THEME_END = [(69, 0, 1), (74, 1, 1.5), (72, 2.5, 0.5), (71, 3, 0.5), (69, 3.5, 1.5), (76, 5, 1), (74, 6, 1), (73, 7, 4)]


def pad(m, t0, chords, beat, gain, bright=1100, oct_=0):
    for i, c in enumerate(chords):
        m.add(strings([hz(n + oct_) for n in CH[c]], beat + 1.6, att=min(1.6, beat * 0.5), rel=1.6, bright=bright), t0 + i * beat, gain)


def theme(m, t0, beat, inst=celesta, gain=0.06, notes=THEME, upto=None, oct_=0, detune=0.0):
    for k, (n, b, d) in enumerate(notes[:upto]):
        m.add(inst(hz(n + oct_) * (1 + detune * (rng.random() - 0.5)), max(2.0, d * beat + 1.5)), t0 + b * beat, gain, pan=0.2 * np.sin(k))


def stinger(m, t, gain=0.3):
    m.add(strings([hz(n) for n in (45, 46, 52, 57, 58)], 3.5, att=0.02, rel=2.8, bright=3000), t, gain * 0.8)
    m.add(boom(5.0, 38), t, gain)


# ------------------------------------------------------------------ sounds of the rock
def foghorn(dur=3.0, f=82):  # the Kittiwake's horn: a low reed, two partials beating
    n = int(dur * SR); t = t_axis(n)
    x = (np.sign(np.sin(2 * np.pi * f * t)) * 0.4 + np.sin(2 * np.pi * f * 2.01 * t) * 0.5 + np.sin(2 * np.pi * f * 3.0 * t) * 0.2)
    return lp(x, 900) * env(n, [(0, 0), (0.25, 1), (dur - 0.6, 0.9), (dur, 0)])


def stone_step(heavy=1.0):  # a boot on a cut stone step
    n = int(0.2 * SR); t = t_axis(n)
    return (lp(noise(n), 300) * np.exp(-t * 40) * heavy + bp(noise(n), 1500, 6000) * np.exp(-t * 60) * 0.35) * np.clip(t / 0.003, 0, 1)


def iron_step():  # a boot on an iron tread of the spiral: a thud with a short ring
    n = int(0.6 * SR); t = t_axis(n)
    ring = sum(a * np.sin(2 * np.pi * f * t) * np.exp(-t * d) for f, a, d in ((420, 0.5, 9), (1130, 0.3, 14), (2370, 0.15, 22)))
    return lp(noise(n), 260) * np.exp(-t * 35) * 0.9 + ring * 0.25


def tick(f=2400):  # the lamp's clockwork
    n = int(0.08 * SR); t = t_axis(n)
    return (bp(noise(n), 2000, 7000) * np.exp(-t * 160) + np.sin(2 * np.pi * f * t) * np.exp(-t * 90) * 0.3)


def clockwork(a, t0, t1, gain=0.05, pan=0.0):
    t, k = t0, 0
    while t < t1:
        a.add(tick(2400 if k % 2 else 2050), t, gain * (1.0 if k % 2 else 0.8), pan=pan); t += 0.5; k += 1


def lamp_hum(dur, level=1.0):  # the burner's low roar + the lens room's ring
    n = int(dur * SR); t = t_axis(n)
    x = lp(pink(n), 220) * (0.85 + 0.15 * np.sin(2 * np.pi * 3.1 * t)) + np.sin(2 * np.pi * 110 * t) * 0.02
    return np.vstack([x, np.roll(x, 600)]) * env(n, [(0, 0), (0.6, 1), (dur - 0.6, 1), (dur, 0)]) * 0.06 * level


def room(dur, level=1.0, fc=240):  # an empty room: almost nothing
    n = int(dur * SR)
    return lp(np.vstack([pink(n), pink(n)]), fc) * env(n, [(0, 0), (0.2, 1), (dur - 0.2, 1), (dur, 0)]) * 0.02 * level


def sputter(dur=2.0):  # the flame failing
    n = int(dur * SR); t = t_axis(n)
    g = (rng.random(n // 480 + 1) < 0.3).repeat(480)[:n] * 1.0
    return lp(noise(n), 900) * signal.sosfiltfilt(B.sos('lowpass', 30), g) * 0.6 + crackle(dur, 30, 800, 5000) * 0.2


def beam_pass(dur=1.6):  # the beam going over: a soft air swell
    return whoosh(dur, 160, 1400) * 0.6


def sea(t0, t1, level=1.0):
    return calm_sea(t0, t1, level)


# ------------------------------------------------------------------ the score
def score():
    m = Bus(); b = 60 / 64
    # ---- cold open: a drone, the call on glass; the door, the table, the light coming on, "your story"
    m.add(drone(S('c2a') + 1.0, hz(A2 - 12) * 2, 0.5), 0)
    theme(m, 0.8, b, glass, 0.05, upto=5)
    m.add(strings([hz(n) for n in (45, 52, 57, 60)], 7.0, att=2.5, rel=2.5, bright=700), S('c1b'), 0.13)
    m.add(boom(5, 36), S('c1c', 1.75), 0.3); m.add(bell(hz(57), 6), S('c1c', 1.75), 0.05)  # the light comes on
    m.add(strings([hz(n) for n in CH['Am'] + [64, 69]], 5.5, att=0.6, rel=3.0, bright=2000), S('c1d'), 0.22)  # this is your story
    # ---- the Kittiwake: the call on strings, a walking pad
    pad(m, S('c2a'), ['Am', 'F', 'C', 'G', 'Am', 'F', 'Dm', 'E'], 3.2, 0.14, 1000)
    theme(m, S('c2a', 2.0), b, celesta, 0.045, upto=5)
    theme(m, S('c2b', 0.5), b * 0.9, glass, 0.04, upto=5, oct_=12)  # the photograph
    # the harbour: the light you watched every night, warm
    m.add(strings([hz(n) for n in CH['Fmaj7'] + [64]], 10, att=3, rel=3, bright=1800), S('c2c'), 0.16)
    sparkle(m, S('c2c', 1.0), S('c2d', -1.0), 0.8, 0.018, (69, 72, 76, 77, 81, 84))
    # round the rock: the music thins to a drone and a held minor second
    m.add(drone(S('c2e') - S('c2d') + 1.0, hz(A2 - 12) * 2, 0.5, 0.4), S('c2d'))
    m.add(strings([hz(n) for n in (57, 58)], 9, att=3, rel=3, bright=3000), S('c2d', 2.0), 0.05)
    # "Nothing." -> silence; then Reid
    m.add(drone(E('x_joseph1') - S('x_reid1') + 1, hz(A2 - 12) * 2, 0.3, 0.3, 300), S('x_reid1', -0.5))
    # ---- the climb: a walking pulse
    pad(m, S('c3a'), ['Am', 'Am', 'F', 'F', 'Dm', 'Dm', 'E', 'E'], 1.25, 0.10, 900)
    A.ostinato(m, S('c3a', 0.5), S('c3b', -0.3), [57, 60, 64, 60, 57, 60, 65, 60], 0.47, 0.02)
    # inside: almost nothing (the clock has stopped)
    m.add(strings([hz(n) for n in (69, 70)], S('c4a') - S('c3b', 4.0), att=3, rel=3, bright=4000), S('c3b', 4.0), 0.035)
    m.add(glass(hz(64), 4), S('c3c', 5.4), 0.04)  # the fallen chair
    m.add(glass(hz(57), 4.5), S('c3d', 2.6), 0.05)  # the one coat
    # the search
    m.add(drone(S('c4b') - S('c4a') + 1, hz(A2 - 12) * 2, 0.4), S('c4a'))
    # the log: the call, softly; then that night (a storm cue)
    theme(m, S('c4b', 0.6), b, celesta, 0.04, upto=5, oct_=-12)
    m.add(drone(E('x_donald1') - S('x_donald1') + 1.5, hz(A2 - 12) * 2, 0.55, 0.6, 320), S('x_donald1', -0.2))
    heartbeat(m, S('x_donald1', 3.4), S('c4c', -0.2), 64, 0.11)
    stinger(m, S('c4e'), 0.24)  # who has been lighting it?
    # ---- the boat leaves: lonely; sundown
    pad(m, S('c5a'), ['Am', 'F', 'C', 'G', 'F', 'E'], 2.6, 0.12, 900)
    theme(m, S('c5a', 1.5), b, glass, 0.04, upto=5)
    m.add(strings([hz(n) for n in CH['Dm'] + [62]], S('c5c') - S('c5b') + 1, att=2, rel=2, bright=700), S('c5b'), 0.11)
    # the light comes on by itself
    m.add(boom(6, 34), S('c5c', 1.15), 0.34); m.add(bell(hz(45), 7), S('c5c', 1.15), 0.06)
    m.add(strings([hz(n) for n in (45, 52, 58, 63)], 7, att=1.5, rel=3, bright=1600), S('c5c', 1.2), 0.16)
    # Joseph goes up; you follow: a heartbeat that quickens
    m.add(drone(S('c6a') - S('x_joseph3', -0.3) + 1, hz(A2 - 12) * 2, 0.5, 0.6), S('x_joseph3', -0.3))
    heartbeat(m, S('c5d'), S('c5d', 3.6), 58, 0.12)
    heartbeat(m, S('c5d', 3.6), S('c6a', 0.2), 78, 0.15)
    # ---- the lantern room: glass, out of tune; a high cluster
    m.add(strings([hz(n) for n in (81, 82, 87)], S('c6c', 2.6) - S('c6a') + 1, att=3, rel=2, bright=5000), S('c6a'), 0.04)
    theme(m, S('c6a', 0.6), b * 1.15, glass, 0.045, upto=6, detune=0.03)
    m.add(drone(E('c6e') - S('c6a') + 0.5, hz(A2 - 12) * 2, 0.55, 0.9, 260), S('c6a'))
    stinger(m, S('c6c', 2.6), 0.26)  # the oldest one turns
    m.add(strings([hz(n) for n in (45, 46)], E('x_donald2') - S('x_donald2') + 1, att=1.5, rel=2, bright=500), S('x_donald2', -0.2), 0.10)
    # the thing in the water
    m.add(boom(6, 30), S('c6d', 1.5), 0.3); heartbeat(m, S('c6d', 2.0), S('c6e'), 70, 0.13)
    # the flicker: everything rises, then cuts to black
    n = int((S('c7a', -0.3) - S('c6e')) * SR)
    rise = strings([hz(n_) for n_ in (45, 46, 52, 57, 58, 63, 64)], n / SR, att=n / SR * 0.8, rel=0.05, bright=3500)
    m.add(rise[:, :n] if rise.ndim == 2 else rise[:n], S('c6e'), 0.2)
    # ---- dawn: A major, gentle
    pad(m, S('c7a', 0.6), ['A', 'Fmaj7', 'C', 'G'], 2.8, 0.12, 1400)
    m.add(drone(E('c7b') - S('x_reid2'), hz(A2 - 12) * 2, 0.35), S('x_reid2'))
    # the log: "Light kept."
    theme(m, S('c7c', 0.5), b, celesta, 0.04, upto=5)
    m.add(glass(hz(69), 5), S('c7d', 0.1), 0.06); m.add(boom(5, 40), S('c7d', 0.1), 0.18)
    m.add(glass(hz(70), 4), S('c7e', 0.2), 0.04)  # you don't remember writing it
    # ---- still lit: the call, whole, on strings and glass
    pad(m, S('c7f'), ['Am', 'F', 'C', 'E'], 2.0, 0.15, 1600)
    theme(m, S('c7f', 0.2), b * 0.85, glass, 0.05, notes=THEME_END)
    m.add(strings([hz(n) for n in CH['Am'] + [64, 69, 72]], DUR - S('c7g') + 0.5, att=1.0, rel=3.0, bright=1800), S('c7g'), 0.2)
    m.add(boom(6, 33), S('c7g', 2.6), 0.3); m.add(bell(hz(45), 8), S('c7g', 2.6), 0.06)
    return m.x


# ------------------------------------------------------------------ effects
def fx():
    a = Bus()
    # ---- cold open: night, sea, wind; the beam goes over us
    a.add(sea(0, S('c1b'), 1.3), 0); a.add(wind(S('c1b'), 0.9, 600), 0)
    a.add(beam_pass(1.8), 1.0, 0.06)
    a.add(hp(np.vstack([noise(int(4 * SR)), noise(int(4 * SR))]), 3000) * env(int(4 * SR), [(0, 0), (0.5, 1), (3.5, 1), (4, 0)]) * 0.012, 0)  # rain
    a.add(wind(S('c1c') - S('c1b'), 0.5, 500), S('c1b'))           # the door: wind round a wall
    a.add(room(S('c1c') - S('c1b', 1.75), 1.0), S('c1b', 1.75))  # the table: an empty room
    a.add(sea(S('c1c'), S('c2a'), 1.0), S('c1c'))
    a.add(flame(0.8), S('c1c', 1.6), 0.18); a.add(lantern_on(), S('c1c', 1.6), 0.25)  # the lamp lights
    clockwork(a, S('c1c', 2.0), S('c1d'), 0.03)
    # ---- the Kittiwake in a grey sea
    a.add(storm_sea(S('c2a'), S('c2b')) * 0.55, S('c2a')); a.add(wind(S('c2b') - S('c2a'), 1.0, 550), S('c2a'))
    for k in range(5): a.add(creak(1.2, 10, 20, 300), S('c2a', 1.5 + k * 2.1), 0.03, pan=0.2)  # the boat working
    a.add(sea(S('c2b'), S('c2c'), 0.6), S('c2b'))  # the photograph: distant
    # the harbour at night: still water, a bell far off
    a.add(sea(S('c2c'), S('c2d'), 0.5), S('c2c')); a.add(B.harbor_bell(6), S('c2c', 1.0), 0.03, pan=-0.4)
    # round the rock
    a.add(storm_sea(S('c2d'), S('x_reid1')) * 0.45, S('c2d')); a.add(wind(S('c3a') - S('c2d'), 1.0, 600), S('c2d'))
    for tt in (S('c2d', 1.0), S('c2d', 4.0), S('c2e', 0.4)): a.add(gull(0.5), tt, 0.03, pan=rng.random() - 0.5)
    a.add(foghorn(2.6, 82), S('c2d', 7.3), 0.12)  # the Kittiwake's horn
    a.add(sea(S('x_reid1'), S('c3a'), 1.2), S('x_reid1'))
    # ---- the climb: boots on stone, wind growing with height
    a.add(sea(S('c3a'), S('c3b'), 1.0), S('c3a')); a.add(wind(S('c3b') - S('c3a'), 1.2, 650), S('c3a'))
    steps(a, S('c3a', 0.2), S('c3a', 4.6), 0.55, lambda: stone_step(0.6), 0.05)
    steps(a, S('c3a', 4.6), S('c3b'), 0.5, stone_step, 0.12)
    a.add(creak(1.4, 8, 22, 900), S('c3b', 0.9), 0.08)  # the gate: iron hinges
    a.add(wind(2.0, 0.8, 600), S('c3b'))
    a.add(B.creak(1.2, 14, 30, 420), S('c3b', 2.0 + 0.95), 0.08)  # the door
    a.add(room(S('c4a') - S('c3b', 3.9), 1.0), S('c3b', 3.9))  # inside: silence (the clock has stopped)
    a.add(wind(S('c4a') - S('c3b', 3.9), 0.18, 300), S('c3b', 3.9))  # outside, muffled
    steps(a, S('c3c', 5.4), S('c3c', 7.0), 0.6, lambda: thump(140, 0.2), 0.03)  # floorboards
    # ---- the search
    a.add(sea(S('c4a'), S('c4b'), 1.2), S('c4a')); a.add(wind(S('c4b') - S('c4a'), 1.0, 600), S('c4a'))
    for tt in (S('c4a', 0.5), S('c4a', 3.4)): a.add(gull(0.45), tt, 0.025, pan=0.4)
    # the log
    a.add(room(S('x_donald1', 3.4) - S('c4b'), 1.0), S('c4b')); a.add(paper(0.6), S('c4b', 1.0), 0.07); a.add(paper(0.5), S('x_donald1', 0.4), 0.05)
    # that night: a storm at the landing, and something in the water
    t0, t1 = S('x_donald1', 3.4), S('c4c', -0.1)
    a.add(storm_sea(t0, t1) * 1.0, t0)
    a.add(groan(3.5, 50, 26), t0 + (t1 - t0) * 0.35, 0.14)
    a.add(thunder(1.0), t0 + (t1 - t0) * 0.62, 0.35)
    a.add(room(S('c4e') - S('c4c', -0.1), 1.0), S('c4c', -0.1)); a.add(paper(0.4), S('c4c', 0.2), 0.04)
    a.add(wind(S('c5a') - S('c4e'), 0.8, 600), S('c4e'))
    # ---- the boat leaves; sundown; the kitchen at night
    a.add(sea(S('c5a'), S('c5b', 2.6), 1.0), S('c5a')); a.add(wind(S('c5b', 2.6) - S('c5a'), 0.8, 550), S('c5a'))
    a.add(foghorn(2.2, 82), S('c5a', 0.8), 0.05, pan=0.3)
    for tt in (S('c5a', 2.5), S('c5b', 0.8)): a.add(gull(0.5), tt, 0.02, pan=-0.3)
    a.add(room(S('c5c') - S('c5b', 2.6), 1.0), S('c5b', 2.6)); a.add(wind(S('c5c') - S('c5b', 2.6), 0.3, 300), S('c5b', 2.6))
    a.add(crackle(S('c5c') - S('c5b', 2.6), 4, 1500, 5000), S('c5b', 2.6), 0.03)  # the oil lamp
    # the tower lights itself
    a.add(sea(S('c5c'), S('c5c', 2.9), 0.8), S('c5c')); a.add(wind(2.9, 0.7, 600), S('c5c'))
    a.add(flame(1.0), S('c5c', 1.05), 0.25); a.add(lantern_on(), S('c5c', 1.05), 0.3)
    clockwork(a, S('c5c', 1.4), S('c5c', 2.9), 0.035)
    a.add(room(S('c5d') - S('c5c', 2.9), 1.0), S('c5c', 2.9)); a.add(wind(S('c5d') - S('c5c', 2.9), 0.3, 300), S('c5c', 2.9))
    a.add(beam_pass(1.4), S('c5c', 5.0), 0.05)
    # the stair: iron treads ringing above, then your own, close; the clockwork above
    a.add(room(S('c6a') - S('c5d'), 1.2, 400), S('c5d'))
    steps(a, S('c5d'), S('c5d', 3.6), 0.62, iron_step, 0.05, pan=0.1)
    steps(a, S('c5d', 3.6), S('c6a'), 0.66, iron_step, 0.1)
    clockwork(a, S('c5d'), S('c6a'), 0.02)
    # ---- the lantern room
    a.add(creak(0.9, 12, 26, 500), S('c6a', 0.05), 0.07)  # the hatch
    a.add(lamp_hum(S('c6e') - S('c6a') + 0.5, 1.0), S('c6a'))
    clockwork(a, S('c6a', 0.3), S('c6e'), 0.045)
    a.add(wind(S('c6e') - S('c6a'), 0.5, 800), S('c6a'))  # wind on the glass
    a.add(sea(S('c6a'), S('c6e'), 0.4), S('c6a'))
    # the thing in the water: a groan under the sea, a great slow wash
    a.add(sea(S('c6d'), S('c6e'), 1.0), S('c6d')); a.add(groan(5.0, 46, 24), S('c6d', 1.2), 0.2)
    a.add(slosh(5.0, 1.4), S('c6d', 2.0), 1.0)
    # the flicker; then nothing
    a.add(sputter(S('c7a', -0.3) - S('c6e')), S('c6e'), 0.25)
    # ---- dawn
    a.add(sea(S('c7a'), S('c7c'), 0.6), S('c7a')); a.add(wind(S('c7c') - S('c7a'), 0.4, 500), S('c7a'))
    for tt in (S('c7a', 1.0), S('c7a', 4.0), S('c7b', 1.5)): a.add(gull(0.5), tt, 0.03, pan=rng.random() - 0.5)
    a.add(creak(1.6, 8, 16, 300), S('c7a', 2.5), 0.03, pan=0.3)  # the Kittiwake's timbers
    a.add(room(S('c7e') - S('c7c'), 1.0), S('c7c')); a.add(paper(0.5), S('c7c', 0.3), 0.05)
    a.add(sea(S('c7e'), S('c7f'), 0.6), S('c7e'))
    # still lit: night, the sea, the beam going over, the clockwork far up
    a.add(sea(S('c7f'), DUR - 0.2, 1.0), S('c7f')); a.add(wind(DUR - 0.2 - S('c7f'), 0.8, 600), S('c7f'))
    a.add(beam_pass(1.8), S('c7f', 2.0), 0.05); a.add(beam_pass(1.8), S('c7g', 1.6), 0.06)
    clockwork(a, S('c7g'), DUR - 1.0, 0.025)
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
            x = norm(ffmpeg_to_48k(src, DLG_FX), 0.74 if L['id'] != 'x_donald1' else 0.68)
            if L['id'] == 'x_donald2':  # the dead keeper at the lamp: close and soft, a short cold tail
                x = np.concatenate([x * 0.85, np.zeros(int(1.6 * SR))])
                y = np.vstack([x, x]) + convolve(np.vstack([x, x]), reverb_ir(1.3, 0.02, 3500)) * 0.12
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
    # the black after the flicker: everything out for a beat
    k0, k1 = int(S('c7a', -0.35) * SR), int(S('c7a', 0.25) * SR)
    g = np.ones(N); g[k0:k1] = 0.0; g = signal.sosfiltfilt(B.sos('lowpass', 25), g)
    mix = vo + (mix - vo) * g
    mix = np.tanh(mix * 1.1) / 1.1
    f = int(1.5 * SR); mix[:, -f:] *= np.linspace(1, 0, f)
    raw = os.path.join(BUILD, 'soundtrack_raw.wav'); write(raw, mix)
    final = os.path.join(BUILD, 'soundtrack.wav')
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', raw, '-af', 'loudnorm=I=-14:TP=-1.5:LRA=13', '-ar', str(SR), final], check=True)
    db = lambda s: 20 * np.log10(np.sqrt((s ** 2).mean()) + 1e-9)
    sc = B.sidechain(bed, vo, act, margin_db=11); worst = (99, '')
    for Ln in CFG['lines']:
        i = int(Ln['at'] * SR); j = i + int(1.5 * SR)
        worst = min(worst, (db(vo[:, i:j]) - db(sc[:, i:j]), Ln['id']))
    print('wrote', final, f"{mix.shape[1] / SR:.2f}s | worst voice-over-bed margin {worst[0]:.1f} dB ({worst[1]})")
