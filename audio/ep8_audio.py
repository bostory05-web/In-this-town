#!/usr/bin/env python3
"""LOST LEGENDS Ep. 008 soundtrack: "KID CAPTAIN" (What if you became a pirate captain at 12?).
Every cue sits on the voice timeline (build/ep8/timeline.json, audio/ep8_timing.py) and on the beats and sound
effects in film/js/ep8/events.js, the same numbers the picture uses, so music and effects land on the action.

Voices (LOCKED, audio/voices/cast.json): the narrator and the crew (Finn, Captain Crane, Bosun Haldor) are the
voicebank takes, trimmed and levelled by ep8_timing.py (build/ep8/aud), dry and close: no room, no panning.

The sound: a happy comedy. A brass-band polka (tuba oom-pah, accordion, a whistle) carries Finn's own tune, "Kid
Captain" (F major); a tiptoe pizzicato for the facts; a snare roll and a "ta-da" for the vote; the old sailors'
song "Drunken Sailor" (traditional, public domain) for the party; a galop for the swim; a lazy version for the day
spent sailing "up"; a sad trombone for "a little bit"; and the tune slow and warm on celesta and strings for the
last vote, then the whole band again for cake on Fridays.
Usage: voicebank say/report && cbenv python audio/ep8_timing.py && python3 audio/ep8_audio.py"""
import json, os, subprocess, sys, wave
os.environ['EP'] = '8'
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from scipy import signal
import build_audio as B
from build_audio import (SR, N, DUR, CFG, BUILD, ROOT, Bus, rng, t_axis, lp, hp, bp, noise, pink, brown, env, norm,
                         strings, bell, celesta, boom, creak, thump, whoosh, paper, ffmpeg_to_48k)
from ep5_audio import hz, glass, sparkle, wind, steps, crackle
from ep7_audio import (pluck, pluck_bass, fiddle, splash, clang, knock, scrape, cheer, clap, murmur, sea, deck, deck_step, flap,
                       CAST)

NARR_FX = CAST['narrator']['fx']
DLG_FX = CAST['dialogue']['fx']
LINES = {L['id']: L for L in CFG['lines']}
def S(i, o=0.0): return LINES[i]['at'] + o
def E(i, o=0.0): return LINES[i]['at'] + LINES[i]['dur'] + o

# the beats, sound effects and word times, straight from the picture's own file
EV = json.loads(subprocess.run(['node', '-e', "import('./film/js/ep8/events.js').then(m => console.log(JSON.stringify("
                                "{B: m.B, SFX: m.SFX, WT: m.WT})))"], cwd=ROOT, capture_output=True, text=True, check=True).stdout)
BT, WT = EV['B'], EV['WT']
_n = lambda w: ''.join(c for c in w.lower() if c.isalnum() or c == "'")
def W(i, w, n=0, o=0.0):  # the n-th word of line i that starts with w: when it begins
    ws = [q for q in WT[i] if _n(q[0]).startswith(_n(w))]
    return (ws[min(n, len(ws) - 1)][1] if ws else S(i)) + o
def W1(i, w, n=0, o=0.0):  # ... and when it ends
    ws = [q for q in WT[i] if _n(q[0]).startswith(_n(w))]
    return (ws[min(n, len(ws) - 1)][2] if ws else E(i)) + o


# ------------------------------------------------------------------ the band
def reed(f, dur):  # an accordion reed: two saws a few cents apart (the musette wobble) and a little square
    n = int(dur * SR); t = t_axis(n)
    x = sum(2 * ((np.cumsum(np.full(n, f * (1 + d))) / SR + p) % 1) - 1 for d, p in ((-0.0035, 0.0), (0.004, 0.37)))
    x = hp(lp(x * 0.5 + 0.3 * np.sign(np.sin(2 * np.pi * f * t)), 2800), 140)
    return x * env(n, [(0, 0), (0.012, 1), (max(0.02, dur - 0.05), 0.8), (dur, 0)])


def stab(notes, dur=0.16):  # the "pah" of the oom-pah: a short accordion chord
    return sum(reed(hz(k), dur) for k in notes) / len(notes)


def tuba(f, dur):
    n = int(dur * SR); t = t_axis(n); br = 0.4 + 0.6 * np.exp(-t * 5)
    x = np.sin(2 * np.pi * f * t) + br * (0.55 * np.sin(4 * np.pi * f * t) + 0.28 * np.sin(6 * np.pi * f * t) + 0.12 * np.sin(8 * np.pi * f * t))
    return lp(x, 1000) * env(n, [(0, 0), (0.02, 1), (0.09, 0.85), (max(0.1, dur - 0.06), 0.7), (dur, 0)])


def whistle(f, dur):  # a tin whistle
    n = int(dur * SR); t = t_axis(n)
    ph = np.cumsum(f * (1 + 0.0045 * np.sin(2 * np.pi * 5.6 * t) * np.clip((t - 0.15) / 0.2, 0, 1))) / SR
    x = np.sin(2 * np.pi * ph) + 0.08 * np.sin(6 * np.pi * ph) + bp(noise(n), f * 0.8, min(f * 1.7, 20000)) * 0.05
    return x * env(n, [(0, 0), (0.018, 1), (max(0.03, dur - 0.04), 0.9), (dur, 0)])


def xylo(f, dur=0.8):
    x = bell(f, dur, ((1, 1, 8), (3.93, 0.3, 22), (9.2, 0.07, 45)))
    n = len(x); return x + bp(noise(n), 2000, 7000) * np.exp(-t_axis(n) * 300) * 0.15


def bone(f, dur, wah=True):  # a muted trombone: harmonics through a lowpass that opens and closes ("wah")
    n = int(dur * SR); t = t_axis(n)
    vib = 1 + (0.012 * np.sin(2 * np.pi * 5.2 * t) * np.clip((t - 0.35) / 0.3, 0, 1) if dur > 0.8 else 0)
    ph = np.cumsum(f * vib) / SR
    fc = 260 + 1300 * (np.sin(np.pi * np.clip(t / min(dur, 0.6), 0, 1)) ** 1.5 if wah else 0.5)
    x = sum(np.sin(2 * np.pi * k * ph) / k / (1 + (k * f / fc) ** 4) for k in range(1, 15))
    return x * env(n, [(0, 0), (0.03, 1), (max(0.04, dur - 0.12), 0.85), (dur, 0)])


def kick():
    n = int(0.35 * SR); t = t_axis(n)
    return np.sin(2 * np.pi * np.cumsum(48 + 70 * np.exp(-t * 30)) / SR) * np.exp(-t * 9) + bp(noise(n), 1000, 4000) * np.exp(-t * 200) * 0.3


def snare(v=1.0):
    n = int(0.2 * SR); t = t_axis(n)
    return (bp(noise(n), 1500, 8000) * np.exp(-t * 22) + np.sin(2 * np.pi * 190 * t) * np.exp(-t * 30) * 0.6) * v


def roll(dur, g0=0.15, g1=1.0):  # a snare roll that grows
    n = int(dur * SR); x = np.zeros(n + int(0.2 * SR)); k = 0; t = 0.0
    while t < dur:
        i = int(t * SR); s = snare(g0 + (g1 - g0) * (t / dur) ** 1.5) * (0.75 + 0.25 * rng.random()); x[i:i + len(s)] += s; t += 1 / 30; k += 1
    return x * 0.5


def crash(dur=2.4):
    n = int(dur * SR); t = t_axis(n)
    return hp(noise(n), 4200) * np.exp(-t * 2.2) + bp(noise(n), 2500, 9000) * np.exp(-t * 1.3) * 0.4 + bp(noise(n), 800, 3000) * np.exp(-t * 30) * 0.5


def wood(f=900):  # a woodblock (tick-tock)
    n = int(0.15 * SR); t = t_axis(n)
    return np.sin(2 * np.pi * f * t) * np.exp(-t * 45) + 0.4 * np.sin(2 * np.pi * f * 2.7 * t) * np.exp(-t * 70)


def slide(pts, dur):  # a slide whistle along (time, Hz) points
    n = int(dur * SR); t = t_axis(n); ts, fs = zip(*pts)
    ph = np.cumsum(np.interp(t, ts, fs)) / SR
    x = np.sin(2 * np.pi * ph) + 0.1 * np.sin(4 * np.pi * ph) + bp(noise(n), 900, 4000) * 0.03
    return x * env(n, [(0, 0), (0.02, 1), (dur - 0.06, 0.9), (dur, 0)])


# chords: (tuba root, tuba fifth, the accordion's notes)
CHORD = {'F': (41, 36, (65, 69, 72)), 'C': (36, 43, (64, 67, 72)), 'C7': (36, 43, (64, 67, 70)), 'Bb': (34, 41, (65, 70, 74)),
         'Gm': (43, 38, (67, 70, 74)), 'Dm': (38, 45, (65, 69, 74)), 'Am': (33, 40, (64, 69, 72)), 'A': (33, 40, (64, 69, 73)),
         'Fm': (41, 36, (65, 68, 72)), 'Db': (37, 44, (65, 68, 73)), 'G7': (43, 38, (65, 71, 74))}

# Finn's tune, "Kid Captain" (eighths): A over F C Bb F F C7 C7 F, then B over Bb F C7 F Bb F C7 F
KID_A = [(72, 1), (69, 1), (72, 1), (77, 1), (76, 1), (74, 1), (72, 2), (70, 1), (74, 1), (72, 1), (70, 1), (69, 2), (65, 2),
         (72, 1), (69, 1), (72, 1), (77, 1), (79, 1), (77, 1), (76, 1), (74, 1), (72, 1), (76, 1), (79, 1), (76, 1), (77, 3), (0, 1)]
KID_B = [(74, 1), (77, 1), (74, 1), (70, 1), (69, 1), (72, 1), (69, 1), (65, 1), (67, 1), (70, 1), (76, 1), (70, 1), (69, 3), (0, 1),
         (74, 1), (77, 1), (74, 1), (70, 1), (69, 1), (72, 1), (77, 1), (76, 1), (74, 1), (72, 1), (70, 1), (67, 1), (65, 3), (0, 1)]
KID = KID_A + KID_B
KID_CH = ['F', 'C', 'Bb', 'F', 'F', 'C7', 'C7', 'F', 'Bb', 'F', 'C7', 'F', 'Bb', 'F', 'C7', 'F']
# "Drunken Sailor" (traditional), D dorian, in eighths: the verse and the chorus
SAILOR = ([(69, 2), (69, 1), (69, 1), (69, 2), (69, 1), (69, 1), (69, 2), (62, 2), (65, 2), (69, 2),
           (67, 2), (67, 1), (67, 1), (67, 2), (67, 1), (67, 1), (67, 2), (60, 2), (64, 2), (67, 2),
           (69, 2), (69, 1), (69, 1), (69, 2), (69, 1), (69, 1), (69, 2), (71, 2), (72, 2), (74, 2),
           (72, 2), (69, 2), (67, 2), (64, 2), (62, 2), (62, 2), (62, 2), (0, 2)] +
          [(69, 4), (69, 3), (69, 1), (69, 2), (62, 2), (65, 2), (69, 2), (67, 4), (67, 3), (67, 1), (67, 2), (60, 2), (64, 2), (67, 2),
           (69, 4), (69, 3), (69, 1), (69, 2), (71, 2), (72, 2), (74, 2), (72, 2), (69, 2), (67, 2), (64, 2), (62, 2), (62, 2), (62, 2), (0, 2)])
SAILOR_CH = ['Dm', 'Dm', 'C', 'C', 'Dm', 'Dm', 'Am', 'Dm'] * 2
SNEAK = [(62, 1), (0, 1), (65, 1), (0, 1), (69, 1), (0, 1), (68, 1), (0, 1), (67, 1), (0, 1), (65, 1), (0, 1), (64, 1), (0, 1), (62, 2)]


def band(m, t0, t1, unit, gain, mel=KID, chords=KID_CH, insts=(reed,), bar=4, oct_=0, bass=True, stabs=True, drums=False,
         button=True, mel_gain=1.0, pan=-0.15, start_bar=0, bass_inst=tuba):
    """Play `mel` over `chords` (one a bar) from t0, whole bars only, until t1; then a button on the home chord.
    bar=4 eighths: a polka (oom on the beats, pah on the off-beats); bar=8: a march (oom on 1 and 3, pah on 2 and 4)."""
    ev, u = [], 0
    for k, l in mel: ev.append((k, u, l)); u += l
    loop = u; nb = max(0, int((t1 - t0 + 1e-6) // (bar * unit)))
    for j in range(nb):
        k = j + start_bar; tb = t0 + j * bar * unit; root, fifth, tri = CHORD[chords[k % len(chords)]]
        beats = [(0, root), (2, fifth)] if bar == 4 else [(0, root), (4, fifth)]
        pahs = [1, 3] if bar == 4 else [2, 6]
        if bass:
            for b, r in beats: m.add(bass_inst(hz(r), unit * 1.5), tb + b * unit, gain * 1.6)
        if stabs:
            for p in pahs: m.add(stab(tri, unit * 0.75), tb + p * unit, gain * 0.9, pan=0.25)
        if drums:
            for b, _ in beats: m.add(kick(), tb + b * unit, gain * 1.2)
            for p in pahs: m.add(snare(0.5), tb + p * unit, gain * 0.6, pan=0.1)
        u0 = (k * bar) % loop
        for note, uu, l in ev:
            if note and u0 <= uu < u0 + bar:
                for q, inst in enumerate(insts):
                    m.add(inst(hz(note + oct_ + (12 if q == 1 and inst is xylo else 0)), max(0.08, l * unit * 0.92)), tb + (uu - u0) * unit,
                          gain * mel_gain * (1.0 if q == 0 else 0.55), pan=pan * (1 if q == 0 else -1))
    end = t0 + nb * bar * unit
    if button and nb:
        home = chords[0]; root, _, tri = CHORD[home]
        m.add(stab(tri + (tri[0] + 12,), 0.9), end, gain * 1.3); m.add(tuba(hz(root), 0.9), end, gain * 2.0)
        m.add(kick(), end, gain * 1.4); m.add(crash(1.8), end, gain * 0.6)
    return end


def warm(m, t0, chords, beat, gain, bright=1500):  # a string pad, one chord a beat
    for i, c in enumerate(chords):
        root, _, tri = CHORD[c]
        m.add(strings([hz(root + 12)] + [hz(k) for k in tri], beat + 1.4, att=min(1.2, beat * 0.4), rel=1.4, bright=bright), t0 + i * beat, gain)


def notes(m, t0, seq, unit, inst, gain, oct_=0, pan=0.0):
    t = t0
    for k, l in seq:
        if k: m.add(inst(hz(k + oct_), max(0.08, l * unit * 0.92)), t, gain, pan=pan)
        t += l * unit
    return t


def tada(m, t, gain=0.12, chord='F'):  # the cartoon "ta-da"
    root, _, tri = CHORD[chord]
    m.add(stab(tri, 0.12), t - 0.16, gain * 0.9)
    m.add(stab(tri + (tri[0] + 12,), 1.1), t, gain * 1.4); m.add(tuba(hz(root), 1.1), t, gain * 2.0)
    m.add(kick(), t, gain * 1.5); m.add(crash(2.2), t, gain * 0.8)
    for k, d in ((tri[0] + 12, 0), (tri[1] + 12, 0.05), (tri[2] + 12, 0.1)): m.add(xylo(hz(k), 1.0), t + d, gain * 0.5)


def sad_trombone(m, t, gain=0.1):
    for i, k in enumerate((58, 57, 56)): m.add(bone(hz(k), 0.42), t + i * 0.45, gain)
    m.add(bone(hz(55), 1.5), t + 1.35, gain)


def score():
    m = Bus(); P = 0.21  # the polka's eighth (a quarter of 0.42 s)
    # ---- cold open: "What if..." on tiptoe; a roll into the crew's "Aye aye... Captain."; the band kicks in
    notes(m, S('o1', 0.15), [(72, 1), (69, 1), (72, 1), (77, 3), (0, 2), (76, 1), (74, 1), (72, 2)], 0.3, xylo, 0.05)
    for i in range(int((W('o1', 'ship') - S('o1')) / 0.6)): m.add(pluck(hz([41, 48][i % 2] + 12), 0.4), S('o1', 0.15 + i * 0.6), 0.05)
    m.add(roll(E('o1') - W('o1', 'ship', 0, -0.2), 0.1, 1.0), W('o1', 'ship', 0, -0.2), 0.12)
    m.add(crash(2.0), E('o1', 0.05), 0.06); m.add(tuba(hz(41), 0.6), E('o1', 0.05), 0.12)
    end = band(m, E('o2', 0.12), W('r3', 'big', 0, -0.1), P, 0.07, insts=(reed, xylo), drums=True, button=False)
    # "Big hat. Big beard. Big rules." three tuba stomps
    for i, k in enumerate((41, 45, 48)):
        m.add(tuba(hz(k), 0.5), W('r3', 'big', i, -0.02), 0.2); m.add(kick(), W('r3', 'big', i, -0.02), 0.1)
    # Crane's rules: a grumpy tuba march in F minor between the hammer and "my hat"
    t = BT['bang'][2] + 0.5; k = 0
    while t < S('r5', -0.3): m.add(tuba(hz([41, 36][k % 2]), 0.35), t, 0.14); m.add(pluck(hz([65, 68, 72][k % 3]), 0.3), t + 0.25, 0.03); t += 0.5; k += 1
    for w in ('touches', 'hat'): m.add(pluck_bass(hz(36)), W('r5', w, 0, -0.02), 0.12)
    m.add(tuba(hz(34), 0.5), E('r6', 0.1), 0.12); m.add(tuba(hz(33), 0.8), E('r6', 0.55), 0.12)  # a "womp womp" after Haldor
    # ---- the real rule book: tiptoe pizzicato and the tune on xylophone, softly
    t0 = S('r7', -0.3); t1 = S('r10', -0.4)
    band(m, t0, t1, 0.25, 0.04, insts=(xylo,), bass_inst=lambda f, d: pluck(f * 2, 0.4), stabs=False, button=False, mel_gain=0.8)
    # Charles Vane, 1718 (the sepia cutaway): an old music-box version, then "voted out" falls
    band(m, S('r10', -0.3), W('r10', 'voted', 0, -0.05), 0.3, 0.035, mel=KID_A, chords=['Dm', 'Am', 'Gm', 'Dm'] * 2, insts=(celesta,),
         bass_inst=lambda f, d: pluck(f * 2, 0.5), stabs=False, button=False, oct_=-3)
    m.add(slide([(0, 1200), (0.6, 350)], 0.65), W('r10', 'voted', 0, 0.1), 0.05)
    t = W('r10', 'gave', 0, -0.1)
    notes(m, t, [(74, 1), (72, 1), (70, 1), (69, 3)], 0.28, celesta, 0.04, oct_=-12)
    # "That's it. I call a vote!" a stab, then a roll into the vote
    m.add(stab(CHORD['Dm'][2], 0.5), E('r11', 0.05), 0.1); m.add(kick(), E('r11', 0.05), 0.08)
    # ---- the vote: sneaky pizzicato while everyone writes; the sting on "the captain's hat"
    t = S('v1', 0.2)
    while t < E('v1', -0.5): t = notes(m, t, SNEAK, 0.22, pluck, 0.04, pan=-0.1)
    m.add(strings([hz(k) for k in (48, 55, 60, 63)], 1.4, att=0.01, rel=1.0, bright=3000), S('v2', -0.05), 0.22); m.add(boom(2.5, 44), S('v2', -0.05), 0.2)
    # what everybody was thinking: tick-tock and little thoughts on the xylophone
    t = S('v3', 0.1); k = 0
    while t < E('v4', 0.2): m.add(wood(900 if k % 2 == 0 else 700), t, 0.03, pan=0.3 * (1 if k % 2 else -1)); t += 0.5; k += 1
    notes(m, W('v4', 'finn', 0, 0.3), [(77, 1), (81, 1), (84, 2)], 0.15, xylo, 0.05)
    warm(m, S('v5', 0.5), ['Bb', 'F'], 1.6, 0.08)  # "because somebody should"
    # the count: each Finn a step higher on the xylophone, each Crane a low tuba
    for i, t in enumerate(BT['finns']): m.add(xylo(hz([72, 74, 76, 77, 79][i])), t, 0.07)
    for t in BT['cranes']: m.add(tuba(hz(36), 0.5), t, 0.14)
    m.add(roll(S('v10') - W('v9', 'when', 0, 0), 0.08, 1.0), W('v9', 'when', 0, 0), 0.1)
    tada(m, W('v10', 'wins', 0, 0.05), 0.1)
    for i, k in enumerate((60, 64, 67, 71)): m.add(pluck(hz(k), 0.5), E('v12', 0.05 + i * 0.12), 0.05)  # "I'm the captain?"
    # ---- Captain Finn: the band, full
    band(m, E('v12', 0.6), E('k1', 0.1), P, 0.07, insts=(reed, xylo), drums=True)
    tada(m, W('k2', 'cake', 0, 0.0), 0.08)  # "cake!"
    end = band(m, E('k2', 0.15), S('k4', -0.2), P, 0.07, insts=(whistle, reed), drums=True, button=False)
    band(m, S('k4', -0.2), S('k5', -0.2), 0.25, 0.035, insts=(xylo,), bass_inst=lambda f, d: pluck(f * 2, 0.4), stabs=False, button=False)
    band(m, S('k5', -0.1), S('k6', -0.1), P, 0.06, insts=(reed,), drums=True, button=False, start_bar=8)
    m.add(roll(E('k6') - W('k6', 'everybody', 0, -0.3), 0.08, 0.9), W('k6', 'everybody', 0, -0.3), 0.11)
    m.add(crash(1.5), E('k6', 0.05), 0.05)
    # the party: "Drunken Sailor" on the fiddle with the band, until "Day one. Perfect."
    end = band(m, BT['party'], E('k9', 0.2), 0.13, 0.075, mel=SAILOR, chords=SAILOR_CH, insts=(fiddle, reed), oct_=12, bar=8, drums=True,
               button=True, mel_gain=0.9)
    # ---- day two: sticky; Haldor slips (a slide whistle down)
    t = S('d1', 0.1); k = 0
    while t < BT['slip'] - 0.2: m.add(tuba(hz([41, 40, 39, 38][k % 4]), 0.6), t, 0.09); t += 0.8; k += 1
    m.add(slide([(0, 1500), (0.45, 380)], 0.5), BT['slip'], 0.05)
    # everybody swims: a galop through the jumps; it stops dead on "the ship"
    band(m, E('d2', 0.1), W('d3', 'even', 0, -0.1), 0.16, 0.075, insts=(whistle, reed), drums=True, button=True)
    for i, t in enumerate(BT['jumps']): m.add(xylo(hz([84, 86, 88, 89, 91][i])), t + 0.5, 0.04)
    m.add(slide([(0, 700), (0.5, 1800), (0.9, 300)], 1.0), BT['helm'] - 0.3, 0.05)  # the helmsman, too
    m.add(stab(CHORD['G7'][2], 0.4), S('d4', -0.25), 0.1); m.add(kick(), S('d4', -0.25), 0.1)
    # Crane hauls them in, one by one (heave ... heave); then nothing at all
    t = S('d5', -0.3); k = 0
    while t < W('d5', 'didn', 0, -0.4): m.add(tuba(hz([36, 41][k % 2]), 0.7), t, 0.12); m.add(snare(0.6), t, 0.03); t += 0.95; k += 1
    # ---- day three: lost. A jaunty start, the map, "up!", a lazy whole day, then nothing; the trombone
    band(m, S('l1', -0.2), S('l2', -0.1), 0.23, 0.05, insts=(reed,), drums=False, button=False, start_bar=8)
    m.add(slide([(0, 500), (0.7, 2200)], 0.75), W('l2', 'up', 1, -0.05), 0.06)
    band(m, S('l3', -0.4), S('l4', -0.3), 0.42, 0.045, mel=KID_A, insts=(reed,), drums=False, button=False, stabs=True)
    sad_trombone(m, E('l5', 0.2), 0.1)
    t = S('l6', 0.4); k = 0
    while t < E('l6', 0.4): m.add(pluck(hz([50, 53, 57, 56][k % 4]), 0.5), t, 0.035); t += 0.6; k += 1
    # ---- the last vote: the tune slow and warm
    warm(m, S('e1', -0.4), ['F', 'Dm', 'Bb', 'C'], (S('e2') - S('e1', -0.4)) / 4, 0.08, 1300)
    warm(m, S('e2', 0.2), ['F', 'Dm'], (S('e3') - S('e2', 0.2)) / 2, 0.09, 1200)
    t = notes(m, S('e3'), KID_A[:14], 0.36, celesta, 0.045)  # four bars of Finn's tune, slow
    warm(m, S('e3'), KID_CH[:4], 1.44, 0.09, 1200)
    if E('e4', 0.3) > t: warm(m, t, ['Gm', 'C7', 'F'], (E('e4', 0.3) - t) / 3, 0.09, 1200)
    for i, k in enumerate((72, 65)): m.add(pluck(hz(k), 0.5), E('e5', 0.12 + i * 0.22), 0.05)  # upside down
    # sunset: Crane fishes for the crew; the last vote
    t = notes(m, S('e6', 0.3), KID_A, 0.3, celesta, 0.04)
    warm(m, S('e6', 0.3), KID_CH[:8], 1.2, 0.09, 1500)
    if BT['hands'] - 0.3 > t: warm(m, t, ['Bb', 'C'], (BT['hands'] - t) / 2, 0.09, 1500)
    m.add(roll(BT['hands'] - W('e7', 'hands', 0, -0.3), 0.05, 0.6), W('e7', 'hands', 0, -0.3), 0.07)
    m.add(strings([hz(k) for k in (53, 60, 65, 69, 72, 77)], 3.0, att=0.05, rel=2.0, bright=2600), BT['hands'], 0.18)
    m.add(crash(2.0), BT['hands'], 0.05)
    m.add(strings([hz(k) for k in (58, 62, 65)], E('e9') - S('e9', -0.2) + 1.0, att=0.5, rel=1.2, bright=1000), S('e9', -0.2), 0.07)
    m.add(celesta(hz(77), 3.0), W('e10', 'captain', 0, 0.05), 0.06); m.add(celesta(hz(81), 3.0), W('e10', 'captain', 0, 0.35), 0.05)
    warm(m, W('e10', 'captain', 0, 0.0), ['F'], 2.6, 0.1, 1800)
    # ---- "cake for breakfast!": the whole band, Finn's Friday; stop for the hat; then the tune to the end
    tada(m, BT['cheer'] - 0.1, 0.1)
    band(m, E('e11', 0.15), S('e13', -0.25), P, 0.075, insts=(whistle, reed, xylo), drums=True, button=True)
    for w in ('touches', 'hat'): m.add(pluck_bass(hz(36)), W('e13', w, 0, -0.02), 0.1)
    t0 = E('e13', 0.4)
    u = (S('e16', -0.2) - t0) / 64  # the whole tune, slow, under the moral
    notes(m, t0, KID, u, celesta, 0.04); warm(m, t0, KID_CH, 4 * u, 0.08, 1400)
    band(m, S('e16', -0.2), DUR - 2.3, 0.25, 0.05, insts=(xylo, reed), drums=False, button=True)
    return m.x


# ------------------------------------------------------------------ sound effects
def lay(*parts):  # sum sounds of different lengths: each part is a signal or (signal, start s)
    parts = [p if isinstance(p, tuple) else (p, 0.0) for p in parts]
    n = max(int(o * SR) + len(x) for x, o in parts); out = np.zeros(n)
    for x, o in parts: i = int(o * SR); out[i:i + len(x)] += x
    return out


def hammer():
    return lay(clang(1700, 0.35) * 0.3, thump(150, 0.22), knock(600) * 0.7)


def plop():
    n = int(0.3 * SR); t = t_axis(n)
    return lay(np.sin(2 * np.pi * np.cumsum(250 + 500 * np.exp(-t * 25)) / SR) * np.exp(-t * 14), thump(120, 0.15) * 0.5)


def squeak():
    n = int(0.2 * SR); t = t_axis(n)
    ph = np.cumsum(1500 + 350 * np.sin(2 * np.pi * 22 * t) + 1500 * t) / SR
    return (np.sin(2 * np.pi * ph) + 0.3 * np.sin(4 * np.pi * ph)) * env(n, [(0, 0), (0.02, 1), (0.15, 0.8), (0.2, 0)])


def skitter():
    n = int(0.9 * SR); x = np.zeros(n)
    for _ in range(16):
        k = knock(2600 + rng.random() * 1400) * (0.2 + 0.3 * rng.random()); i = int(rng.random() * (n - len(k))); x[i:i + len(k)] += k
    return x


def growl(dur=1.8):  # an empty stomach
    n = int(dur * SR); t = t_axis(n)
    f = 58 + 30 * np.sin(2 * np.pi * 0.7 * t + 1) + 9 * np.sin(2 * np.pi * 3.1 * t)
    x = 2 * ((np.cumsum(f) / SR) % 1) - 1
    am = 0.5 + 0.5 * np.sin(2 * np.pi * np.cumsum(17 + 7 * np.sin(2 * np.pi * 0.9 * t)) / SR)
    x = lp(x * am, 420) + lp(brown(n), 220) * 0.25
    for _ in range(5):
        i = int(rng.random() * (n - 0.1 * SR)); k = int(0.08 * SR); tb = t_axis(k)
        x[i:i + k] += np.sin(2 * np.pi * np.cumsum(220 + 300 * tb / 0.08) / SR) * np.exp(-tb * 40) * 0.4
    return x * env(n, [(0, 0), (0.15, 1), (dur * 0.6, 0.8), (dur, 0)])


def cricket(dur=1.8):
    n = int(dur * SR); x = np.zeros(n); t = 0.05
    while t < dur - 0.2:
        for j in range(3):
            k = int(0.025 * SR); tb = t_axis(k); i = int((t + j * 0.04) * SR)
            x[i:i + k] += np.sin(2 * np.pi * 4600 * tb) * np.sin(np.pi * tb / 0.025)
        t += 0.45
    return x


def splash_n(size):
    if size == 's': return splash(1.0)[:int(0.9 * SR)]
    return lay(splash(1.0), boom(1.6, 50) * (0.5 if size == 'm' else 0.9))


SND = {'hammer': hammer, 'sting': None, 'paper': lambda: paper(0.45), 'rustle': lambda: lay(paper(1.2), (paper(0.8), 0.3)),
       'plop': plop, 'squeak': squeak, 'knock': lambda: lay(knock(420), thump(200, 0.12) * 0.5), 'skitter': skitter,
       'whoosh': lambda: whoosh(0.5, 300, 2500), 'splash_s': lambda: splash_n('s'), 'splash_m': lambda: splash_n('m'),
       'splash_l': lambda: splash_n('l'), 'slide': lambda: scrape(0.45, 700, 3000), 'thud': lambda: lay(thump(85, 0.45), (thump(130, 0.3) * 0.6, 0.08)),
       'whee': lambda: slide([(0, 800), (0.35, 1700), (0.6, 1300)], 0.6), 'growl': growl, 'cricket': cricket, 'cheer': lambda: cheer(2.6),
       'tap': lambda: knock(1100) * 0.6}


def fx():
    a = Bus()
    for t, name, db in EV['SFX']:
        if SND.get(name) is None: continue  # the sting is in the score
        a.add(norm(SND[name]()), t, 0.3 * 10 ** (db / 20), pan=(rng.random() - 0.5) * 0.4)
    # ---- the ship: a sunny sea, wind, rigging, gulls; the crew around
    deck(a, 0, S('r10', -0.4), 1.0, crew=0.5)
    a.add(sea(S('r10', -0.4), E('r10', 0.3), 0.5), S('r10', -0.4))  # 1718, in sepia: an old record
    a.add(crackle(E('r10', 0.3) - S('r10', -0.4), 40, 800, 6000), S('r10', -0.4), 0.012)
    deck(a, E('r10', 0.3), S('d2', 0), 1.0, crew=0.8)
    a.add(murmur(E('v8') - S('v1'), 1.0), S('v1'), 0.03)
    a.add(cheer(3.0), E('k2', 0.05), 0.06)  # the crew went wild
    a.add(cheer(2.0), E('k5', 0.05), 0.035); a.add(cheer(1.6), E('k7', 0.05), 0.04)
    # the party: clapping on the beat, the crew singing along (a murmur), feet on the deck
    t = BT['party']
    while t < E('k9', -0.3): a.add(clap(), t + 0.26, 0.035, pan=0.3); a.add(clap(), t + 0.78, 0.03, pan=-0.25); t += 1.04
    a.add(murmur(E('k9') - BT['party'], 1.3), BT['party'], 0.04)
    steps(a, BT['party'], E('k9', -0.3), 0.26, deck_step, 0.03, pan=0.1)
    # the swim: the sea louder, everyone splashing about until they're aboard
    deck(a, S('d2'), S('l1', -0.3), 1.1, crew=0.0)
    t = BT['jumps'][0] + 1.4
    while t < W('d5', 'didn', 0, -0.5): a.add(splash(0.3)[:int(0.5 * SR)], t, 0.02, pan=rng.random() - 0.5); t += 0.35 + rng.random() * 0.5
    a.add(murmur(W('d5', 'didn') - BT['jumps'][0], 1.0), BT['jumps'][0] + 1.0, 0.03)
    k = 0; t = S('d5', -0.3)
    while t < W('d5', 'didn', 0, -0.4): a.add(creak(0.8, 20, 40, 500), t, 0.05); a.add(splash(0.4)[:int(0.6 * SR)], t + 0.3, 0.03); t += 0.95; k += 1
    # lost: a quiet sea, a slack sail, no gulls
    a.add(sea(S('l1', -0.3), S('e6', -0.3), 0.8), S('l1', -0.3)); a.add(wind(S('e6', -0.3) - S('l1', -0.3), 0.6, 500), S('l1', -0.3))
    a.add(flap(S('e6', -0.3) - S('l1', -0.3), 0.01), S('l1', -0.3))
    for i in range(int((S('e6') - S('l1')) / 3.0)): a.add(creak(1.2, 8, 16, 320), S('l1', 1.0 + i * 3.0), 0.02, pan=0.3 * np.sin(i))
    a.add(paper(0.6), S('l1', 4.5), 0.03)
    # sunset and the ending: a calm sea, gulls, the crew again
    deck(a, S('e6', -0.3), DUR - 0.2, 0.85, crew=0.5)
    a.add(murmur(E('e8', 0.5) - S('e7'), 1.0), S('e7'), 0.03)
    a.add(cheer(3.0), BT['cheer'], 0.05); a.add(murmur(S('e13') - BT['cheer'], 1.2), BT['cheer'], 0.04)
    return a.x


# ------------------------------------------------------------------ voices: dry and close
def voices():
    nar, dlg = np.zeros((2, N)), np.zeros((2, N)); act = np.zeros(N)
    for L in CFG['lines']:
        src = os.path.join(BUILD, 'aud', L['id'] + '.wav'); i = int(round(L['at'] * SR))
        x = norm(ffmpeg_to_48k(src, NARR_FX if L['who'] == 'narrator' else DLG_FX), 0.8 if L['who'] == 'narrator' else 0.76)
        bus = nar if L['who'] == 'narrator' else dlg
        m = min(len(x), N - i); bus[:, i:i + m] += x[:m]
        act[i:i + int((L['dur'] + 0.2) * SR)] = 1
    return nar, dlg, np.clip(signal.sosfiltfilt(B.sos('lowpass', 3), act), 0, 1)


def write(path, x):
    pcm = (np.clip(x.T, -1, 1) * 32767).astype(np.int16)
    w = wave.open(path, 'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes()); w.close()


if __name__ == '__main__':
    if CFG.get('estimate'): sys.exit('build/ep8/timeline.json is an estimate: run ep8_timing.py on the takes first')
    print('voices…'); nar, dlg, act = voices()
    print('score…'); mus = score()
    print('fx…'); amb = fx()
    bed = mus * 0.6 * (1 - 0.3 * act) + amb * 0.8
    vo = nar + dlg
    mix = vo + B.sidechain(bed, vo, act, margin_db=11)
    mix = np.tanh(mix * 1.1) / 1.1
    f = int(2.0 * SR); mix[:, -f:] *= np.linspace(1, 0, f)
    raw = os.path.join(BUILD, 'soundtrack_raw.wav'); write(raw, mix)
    write(os.path.join(BUILD, 'music_fx_only.wav'), np.tanh(bed * 1.1) / 1.1)
    final = os.path.join(BUILD, 'soundtrack.wav')
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', raw, '-af', 'loudnorm=I=-14:TP=-1.5:LRA=13', '-ar', str(SR), final], check=True)
    db = lambda s: 20 * np.log10(np.sqrt((s ** 2).mean()) + 1e-9)
    sc = B.sidechain(bed, vo, act, margin_db=11); worst = (99, '')
    for Ln in CFG['lines']:
        i = int(Ln['at'] * SR); j = i + int(1.5 * SR)
        worst = min(worst, (db(vo[:, i:j]) - db(sc[:, i:j]), Ln['id']))
    print('wrote', final, f"{mix.shape[1] / SR:.2f}s | worst voice-over-bed margin {worst[0]:.1f} dB ({worst[1]})")
