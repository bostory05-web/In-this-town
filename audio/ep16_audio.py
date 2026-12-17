#!/usr/bin/env python3
"""LOST LEGENDS Ep. 016 soundtrack: "We Sailed Into the Bermuda Triangle"
Every cue sits on the voice timeline (build/ep16/timeline.json, audio/ep16_timing.py) and on the beats, the lightning
strikes and the sound effects in film/js/ep16/events.js, the same numbers the picture uses, so the thunder lands on the
flash and the music on the action. The ambience follows the shot list (build/ep16/shots.txt).

Voices (LOCKED, audio/voices/cast.json): the narrator, Captain Crane, Bosun Haldor and Finn are the voicebank takes,
trimmed and levelled by ep16_timing.py (build/ep16/aud), dry and close.

The sound is scary but CALM (Dec 2026 rule): the storm is one steady rain hiss and an even wind (no gusting rhythm, no
left-right movement), one thunder for every flash on screen (a crack and a long low roll, centred), the fog is almost
silent. Nothing rolls like a swell.

The music: "Triangle" (D minor, 3/4, written for this episode): glass, a low heartbeat pulse and cello holds for the
night, the storm and the ghost ship; "Shortcut" (D major, 3/4), light on celesta for the sunny days and the warm
memory of the stars, big on strings when the fog tears open and Bermuda comes up at dawn. The history pictures are the
same tunes on the music box, low-passed like an old record.
Usage: voicebank say/report && cbenv python audio/ep16_timing.py && EP=16 node render/render.mjs shots > build/ep16/shots.txt
       && python3 audio/ep16_audio.py"""
import json, os, subprocess, sys
os.environ['EP'] = '16'
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
import build_audio as B
from build_audio import (SR, N, DUR, CFG, BUILD, ROOT, Bus, rng, t_axis, lp, hp, bp, noise, pink, brown, env, norm,
                         strings, celesta, creak, thump, bell)
from ep5_audio import hz, glass
from ep7_audio import pluck, pluck_bass, knock, splash
from ep8_audio import (reed, stab, tuba, xylo, crash, slide, CHORD, notes, tada, lay, voices, write)
from ep9_audio import waltz, sparkle, music_box, uhoh, womp, pulse, still_wind, still_water, scatter, room
os.environ['EP'] = '16'

LINES = {L['id']: L for L in CFG['lines']}
def S(i, o=0.0): return LINES[i]['at'] + o
def E(i, o=0.0): return LINES[i]['at'] + LINES[i]['dur'] + o

EV = json.loads(subprocess.run(['node', '-e', "import('./film/js/ep16/events.js').then(m => console.log(JSON.stringify("
                                "{B: m.B, SFX: m.SFX, WT: m.WT, STRIKES: m.STRIKES})))"], cwd=ROOT, capture_output=True, text=True, check=True).stdout)
BT, WT = EV['B'], EV['WT']
_n = lambda w: ''.join(c for c in w.lower() if c.isalnum() or c == "'")
def W(i, w, n=0, o=0.0):  # the n-th word of line i that starts with w: when it begins
    ws = [q for q in WT[i] if _n(q[0]).startswith(_n(w))]
    return (ws[min(n, len(ws) - 1)][1] if ws else S(i)) + o
def W1(i, w, n=0, o=0.0):  # ... and when it ends
    ws = [q for q in WT[i] if _n(q[0]).startswith(_n(w))]
    return (ws[min(n, len(ws) - 1)][2] if ws else E(i)) + o


# ------------------------------------------------------------------ harmony and tunes
CHORD.update({'D': (38, 45, (66, 69, 74)), 'G': (43, 38, (62, 67, 71)), 'A7': (33, 40, (64, 67, 73)), 'Em': (40, 35, (64, 67, 71))})
# "Shortcut" (D major, crotchets, 3 a bar, 8 bars): an easy sailing tune
SHORT = [(69, 1), (74, 1), (76, 1), (78, 2), (76, 1), (74, 1), (71, 1), (69, 1), (74, 3),
         (69, 1), (74, 1), (78, 1), (81, 2), (79, 1), (78, 1), (76, 1), (73, 1), (74, 3)]
SHORT_CH = ['D', 'D', 'G', 'D', 'D', 'G', 'A7', 'D']
# "Triangle" (D minor, 8 bars): three notes that keep turning back on themselves, like the needle
TRI = [(62, 2), (65, 1), (69, 3), (68, 2), (65, 1), (62, 3), (62, 1), (65, 1), (70, 1), (69, 2), (65, 1), (64, 1), (61, 1), (64, 1), (62, 3)]
TRI_CH = ['Dm', 'Dm', 'Bb', 'Dm', 'Gm', 'Dm', 'A7', 'Dm']
D_PULSE = (38, 38, 45, 38)
SH = dict(mel=SHORT, chords=SHORT_CH)
TR = dict(mel=TRI, chords=TRI_CH)


def drone(m, t0, t1, gain, notes_=(26, 33, 38), bright=300):  # a low cello hold
    if t1 - t0 > 0.4: m.add(strings([hz(q) for q in notes_], t1 - t0, att=min(1.5, (t1 - t0) * 0.4), rel=1.2, bright=bright), t0, gain)


def hit(m, t, ch='Dm', g=0.06, low=26):  # a stab with a low tuba under it
    m.add(stab(CHORD[ch][2], 0.5), t, g); m.add(tuba(hz(low), 1.0), t, g * 1.8)


def rise(m, t0, t1, gain, ch=(50, 57, 62, 65), bright=1500):  # strings swelling up to a point (a cliffhanger)
    if t1 - t0 > 0.5: m.add(strings([hz(q) for q in ch], t1 - t0, att=(t1 - t0) * 0.9, rel=0.3, bright=bright), t0, gain)


def cliff(m, t, gain=0.06, ch='A7'):  # the act ends: a held chord with a cymbal
    m.add(stab(CHORD[ch][2] + (69,), 0.8), t, gain); m.add(crash(2.0), t, gain * 0.6); m.add(tuba(hz(33), 1.2), t, gain * 1.6)


def question(m, t, gain=0.022):  # a slide whistle going up (a puzzled "huh?")
    m.add(slide([(0, 500), (0.35, 1100)], 0.4), t, gain)


def warm(m, t0, t1, gain, ch=(38, 50, 57, 62, 66), bright=1400):  # warm open strings (D major)
    if t1 - t0 > 0.6: m.add(strings([hz(q) for q in ch], t1 - t0, att=min(2.0, (t1 - t0) * 0.4), rel=1.2, bright=bright), t0, gain)


def spooky(m, t, gain=0.03, a=74, b=80):  # two glass notes a tritone apart (the "ghost")
    m.add(glass(hz(a), 3.0), t, gain); m.add(glass(hz(b), 3.0), t + 0.25, gain * 0.8)


def tremolo(m, t0, t1, gain, ch=(38, 45, 50, 53), bright=900):  # trembling low strings (fear)
    if t1 - t0 > 0.5: m.add(strings([hz(q) for q in ch], t1 - t0, att=min(1.0, (t1 - t0) * 0.3), rel=0.6, bright=bright, trem=7), t0, gain)


def score():
    m, old = Bus(), Bus()      # old: the history pictures, low-passed like an old record
    # ---- cold open: the storm (the pulse, a cello hold, trembling strings), Haldor (a hit), "never seen again" (glass),
    # "one page" (rise), "Every legend has a true story" (the Triangle tune, once, on celesta, and a held chord)
    drone(m, 0.0, E('o3', 0.2), 0.05)
    pulse(m, 0.2, S('o4', -0.2), 0.42, 0.045, seq=D_PULSE)
    tremolo(m, W('o1', 'compass', 0, -0.2), S('o2', 0.0), 0.03)
    hit(m, S('o2', -0.08), 'Dm', 0.05)
    spooky(m, W('o3', 'never', 0, 0.0), 0.03)
    rise(m, W('o3', 'one', 0, -0.2), E('o3', 0.0), 0.04)
    m.add(stab(CHORD['Dm'][2], 0.6), S('o4', -0.05), 0.04); m.add(tuba(hz(26), 1.6), S('o4', -0.05), 0.07)
    notes(m, S('o4', 0.1), TRI[:4], 0.36, celesta, 0.03)
    m.add(glass(hz(81), 3.0), W('o4', 'true', 0, 0.0), 0.03)
    # ---- act 1: the sunny morning ("Shortcut" on celesta), the plan, "the Triangle!" (a hit), the map (old record),
    # "no offence" (huh?), Columbus (the Triangle tune on the old record, glass on the flame and the candle), the gold
    # sea (warm strings, glints), "sea monster hair" (womp), the Sargasso (old record), the third night (a low hold and
    # the music box), the needle moving (glass, the pulse), "Captain!" (a hit), the candle on the water (cliffhanger)
    waltz(m, S('a1', -0.4), S('a4', -0.2), 0.42, 0.03, **SH, pad=0.6, button=True, bright=1500)
    hit(m, W('a4', 'Triangle', 0, -0.02), 'Dm', 0.045)
    waltz(old, S('a5', -0.1), E('a6', 0.0), 0.55, 0.032, **TR, inst=music_box, oct_=12, chord_inst=None, pad=0.5, button=True)
    m.add(glass(hz(81), 3.0), W('a6', 'vanished', 0, 0.0), 0.03)
    waltz(m, S('a7', -0.1), E('a8', 0.0), 0.42, 0.022, **SH, inst=xylo, chord_inst=pluck, button=False, start_bar=4)
    question(m, E('a8', 0.05))
    waltz(old, S('a9', -0.1), E('a11', 0.0), 0.55, 0.032, **TR, inst=music_box, oct_=12, chord_inst=None, pad=0.5, button=True, start_bar=4)
    m.add(glass(hz(79), 3.0), W('a10', 'compass', 0, 0.0), 0.03)
    spooky(m, W('a10', 'flame', 0, 0.0), 0.03)
    m.add(glass(hz(86), 3.0), W('a11', 'candle', 0, 0.0), 0.03)
    m.add(stab(CHORD['Dm'][2], 0.3), W('a12', 'Columbus', 0, 0.0), 0.035)
    warm(m, S('a13', -0.2), E('a13', 0.6), 0.04, bright=1700); sparkle(m, S('a13', 0.6), E('a13', 0.4), 2.0, 0.014)
    womp(m, E('a14', 0.1), 0.04)
    waltz(old, S('a15', -0.1), E('a15', 0.0), 0.5, 0.032, **SH, inst=music_box, oct_=12, chord_inst=None, pad=0.5, button=True)
    drone(m, S('a16', -0.4), B_needle - 0.2, 0.035, notes_=(38, 45))
    waltz(m, S('a16', -0.3), B_needle - 0.3, 0.62, 0.02, **TR, inst=music_box, oct_=12, chord_inst=None, pad=0.5, button=False, bright=900)
    m.add(celesta(hz(81), 2.0), W('a17', 'Good', 0, 0.0), 0.025)
    m.add(glass(hz(83), 3.0), B_needle, 0.035); pulse(m, B_needle + 0.3, S('a19', -0.1), 0.5, 0.04, seq=D_PULSE)
    tremolo(m, BT['turn'], S('a19', 0.0), 0.03)
    hit(m, S('a19', -0.06), 'Dm', 0.045)
    spooky(m, BT['candle'] + 0.2, 0.03); drone(m, BT['candle'], E('a20', 0.0), 0.05)
    rise(m, BT['candle'] + 0.4, E('a20', 0.1), 0.045); cliff(m, E('a20', 0.15), 0.05)
    # ---- act 2: the tap (a single low note), "iron" (low hold), "the Triangle!" (a hit), the stars going out (strings
    # rising to the storm), the storm (a hit and a cymbal, then a cello hold and the pulse under it all), the pictures
    # (old record, quieter), the blue fire (glass cluster, trembling), the rogue wave (a long rise), "hold on!" (a hit),
    # the lift and the drop (rise, crash), the silence, the fog (a low hold), the ship (glass), "nobody at the wheel"
    # (cliffhanger)
    m.add(tuba(hz(26), 1.2), BT['tap'] + 0.05, 0.05)
    drone(m, S('b2', -0.2), E('b3', 0.0), 0.035, notes_=(38, 45))
    hit(m, W('b3', 'Triangle', 0, -0.02), 'Dm', 0.045)
    rise(m, BT['starsOut'], BT['hit'], 0.05, ch=(38, 45, 50, 53, 57), bright=1100)
    hit(m, BT['hit'], 'Dm', 0.06); m.add(crash(2.4), BT['hit'], 0.035)
    drone(m, BT['hit'] + 0.2, BT['wave'], 0.055)
    pulse(m, BT['hit'] + 0.4, BT['elmo'], 0.34, 0.04, seq=D_PULSE)
    waltz(old, S('b6', -0.1), E('b6', 0.0), 0.45, 0.026, **TR, inst=music_box, oct_=12, chord_inst=None, pad=0.5, button=True)
    hit(m, S('b7', -0.05), 'Gm', 0.045, 31)
    waltz(old, S('b8', -0.1), E('b8', 0.0), 0.45, 0.026, **TR, inst=music_box, oct_=12, chord_inst=None, pad=0.5, button=True, start_bar=4)
    m.add(glass(hz(76), 3.0), BT['elmo'] + 0.2, 0.03); m.add(glass(hz(82), 3.0), BT['elmo'] + 0.45, 0.025); m.add(glass(hz(87), 3.0), BT['elmo'] + 0.7, 0.02)
    tremolo(m, BT['elmo'] + 0.5, E('b11', 0.0), 0.035, ch=(50, 56, 62))
    hit(m, S('b10', -0.05), 'Bb', 0.045, 34)
    waltz(old, S('b12', -0.1), E('b12', 0.0), 0.5, 0.026, **TR, inst=music_box, oct_=12, chord_inst=None, pad=0.5, button=True)
    womp(m, E('b13', 0.05), 0.035)
    rise(m, BT['wave'], E('b15', 0.2), 0.055, ch=(38, 45, 50, 56, 62), bright=1300)
    waltz(old, S('b16', -0.1), E('b17', 0.0), 0.5, 0.026, **TR, inst=music_box, oct_=12, chord_inst=None, pad=0.5, button=True, start_bar=4)
    hit(m, S('b18', -0.05), 'A7', 0.055, 33); pulse(m, S('b18', 0.0), BT['lift'], 0.3, 0.045, seq=D_PULSE)
    rise(m, BT['lift'], BT['drop'] + 0.1, 0.06, ch=(38, 45, 50, 57, 62, 69), bright=1600)
    hit(m, BT['drop'] + 0.1, 'Dm', 0.06); m.add(crash(2.4), BT['drop'] + 0.1, 0.04)
    m.add(glass(hz(81), 4.0), BT['calm'] + 0.6, 0.025)
    drone(m, S('b20', 0.0), S('c2', 0.0), 0.04, notes_=(26, 33))
    spooky(m, BT['ghost'] + 0.1, 0.035)
    m.add(glass(hz(74), 3.0), W('b21', 'nobody', 0, 0.0), 0.03)
    rise(m, W('b21', 'No', 0, 0.0), E('b21', 0.1), 0.045, ch=(38, 44, 50, 56)); cliff(m, E('b21', 0.15), 0.05, 'Dm')
    # ---- act 3: going aboard (the pulse, slow), the wheel (glass), the cabin (the Triangle tune slowly on the music box
    # over a low hold), the clock (glass), the grab (a hit), "never read a ghost's diary" (the pulse), "something you need
    # to know" (rise), the Cyclops and Flight 19 (old record), the compasses (glass), the creak and the bell (the music
    # stops dead; the bell is alone; then a hit), "back to the Kestrel!" (the pulse, fast), the run and the jump (rise),
    # the ghost ship sliding away (glass, a low hold, cliffhanger)
    pulse(m, S('c2', 0.0), S('c5', 0.0), 0.55, 0.035, seq=D_PULSE)
    hit(m, W('c3', 'ghost', 0, -0.02), 'Bb', 0.04, 34)
    drone(m, S('c5', -0.3), S('c9', 0.0), 0.04, notes_=(26, 33))
    spooky(m, BT['wheel'] + 0.1, 0.03)
    waltz(m, S('c6', -0.2), BT['clock'] - 0.1, 0.62, 0.02, **TR, inst=music_box, oct_=12, chord_inst=None, pad=0.5, button=False, bright=800)
    m.add(glass(hz(83), 3.0), BT['clock'] + 0.4, 0.03)
    m.add(glass(hz(77), 3.0), BT['book'], 0.025)
    tremolo(m, S('c9', 0.0), BT['grab'], 0.03)
    hit(m, BT['grab'], 'Dm', 0.05)
    pulse(m, S('c10', 0.0), E('c10', 0.0), 0.36, 0.04, seq=D_PULSE)
    rise(m, W('c11', 'Because', 0, -0.1), E('c11', 0.1), 0.035)
    waltz(old, S('c12', -0.1), E('c12', 0.0), 0.55, 0.03, **TR, inst=music_box, oct_=12, chord_inst=None, pad=0.5, button=True)
    waltz(old, S('c13', -0.1), E('c14', 0.0), 0.55, 0.03, **TR, inst=music_box, oct_=12, chord_inst=None, pad=0.5, button=True, start_bar=4)
    m.add(glass(hz(79), 3.0), W('c13', 'compasses', 0, 0.0), 0.03)
    m.add(glass(hz(74), 3.5), E('c14', -0.6), 0.025)
    drone(m, S('c15', -0.2), BT['creak'] - 0.3, 0.035, notes_=(26, 33))
    hit(m, BT['bell'] + 1.6, 'Dm', 0.05)
    pulse(m, S('c16', 0.0), BT['slide'], 0.26, 0.045, seq=D_PULSE)
    rise(m, BT['ran'], BT['jump'] + 0.2, 0.05, ch=(38, 45, 50, 53, 57))
    spooky(m, BT['slide'] + 0.2, 0.03); drone(m, BT['slide'], E('c17', 0.0), 0.05)
    cliff(m, E('c17', 0.15), 0.05, 'Dm')
    # ---- act 4: lost in the fog (a low hold, the pulse slow), "which way is north?" (trembling), Flight 19's mistake (a
    # hit), the memory (warm strings, "Shortcut" on the music box), the North Star (old record), waiting (a low hold rising
    # to...) the fog tearing open ("Shortcut" big on strings, celesta), "Hard to starboard!" (a stab), the needle
    # swinging back (celesta climbing), Bermuda at dawn (warm strings, "Shortcut" on celesta), the pink sand (old record),
    # "I'm going to live in a tree" (ta-da), "Good work, Finn" (warm)
    drone(m, S('d1', -0.3), S('d4', -0.2), 0.04, notes_=(26, 33))
    pulse(m, S('d1', 0.0), S('d3', 0.0), 0.6, 0.03, seq=D_PULSE)
    tremolo(m, S('d2', 0.0), E('d2', 0.2), 0.03)
    hit(m, W('d3', 'wrong', 0, -0.02), 'Dm', 0.04)
    warm(m, S('d4', -0.1), E('d4', 0.4), 0.035, bright=1200)
    waltz(m, W('d4', 'first', 0, -0.2), E('d4', 0.0), 0.5, 0.022, **SH, inst=music_box, oct_=12, chord_inst=None, pad=0.5, button=True)
    waltz(old, S('d5', -0.1), E('d5', 0.0), 0.5, 0.03, **SH, inst=music_box, oct_=12, chord_inst=None, pad=0.5, button=True, start_bar=4)
    drone(m, S('d6', -0.2), BT['tear'], 0.04, notes_=(26, 33)); rise(m, W('d6', 'waited', 0, 0.0), BT['tear'], 0.035)
    warm(m, BT['tear'], E('d7', 0.4), 0.055, ch=(38, 50, 57, 62, 66, 69), bright=1900)
    notes(m, BT['tear'] + 0.3, [(74, 1), (78, 1), (81, 1), (86, 2)], 0.2, celesta, 0.03)
    m.add(stab(CHORD['D'][2], 0.3), S('d8', -0.05), 0.04)
    notes(m, BT['swing'], [(62, 1), (66, 1), (69, 1), (74, 1), (78, 1), (81, 2)], 0.3, celesta, 0.026)
    warm(m, BT['sun'] - 0.4, E('d10', 0.6), 0.045, bright=1800)
    waltz(m, BT['sun'] + 0.2, E('d10', 0.0), 0.42, 0.028, **SH, inst=celesta, chord_inst=pluck, pad=0.6, button=True, bright=1600)
    waltz(old, S('d11', -0.1), E('d11', 0.0), 0.5, 0.032, **SH, inst=music_box, oct_=12, chord_inst=None, pad=0.5, button=True, start_bar=4)
    tada(m, E('d12', 0.05), 0.04, chord='D')
    warm(m, S('d13', -0.1), E('d13', 0.6), 0.035)
    # ---- act 5: the true story (glass, then the tunes on the old record under the pictures), "no curse" (warm), the
    # hammock (the Triangle tune slowly on the music box, a low hold), the last page (a low hold, glass), "That's me"
    # (trembling), the date (the sting is a sound effect; a hit after it), "I told you!" (a stab), the question (the
    # Triangle tune on celesta, soft), next time (a low hold, glass)
    m.add(glass(hz(81), 3.0), S('e1', 0.2), 0.028)
    waltz(old, S('e2', -0.1), E('e3', 0.0), 0.5, 0.03, **SH, inst=music_box, oct_=12, chord_inst=None, pad=0.5, button=True)
    waltz(old, S('e4', -0.1), E('e6', 0.0), 0.5, 0.03, **TR, inst=music_box, oct_=12, chord_inst=None, pad=0.5, button=True)
    warm(m, S('e7', -0.1), E('e7', 0.3), 0.035)
    drone(m, S('e8', -0.2), E('e9', 0.2), 0.035, notes_=(26, 33))
    waltz(m, S('e8', 0.0), S('e9', -0.3), 0.62, 0.02, **TR, inst=music_box, oct_=12, chord_inst=None, pad=0.5, button=False, bright=800)
    m.add(glass(hz(79), 3.0), W('e9', 'pirate', 0, 0.0), 0.025); m.add(glass(hz(84), 3.0), W('e9', 'boy', 0, 0.0), 0.028)
    tremolo(m, S('e10', 0.0), E('e10', 0.3), 0.03)
    hit(m, W1('e11', 'ago', 0, 0.1), 'Dm', 0.05); drone(m, W1('e11', 'ago', 0, 0.1), E('e12', 0.0), 0.045)
    m.add(stab(CHORD['Dm'][2], 0.3), S('e12', -0.05), 0.035)
    waltz(m, S('e13', -0.2), E('e13', 0.3), 0.5, 0.022, **TR, inst=celesta, chord_inst=pluck, pad=0.5, button=True, bright=1300)
    question(m, W('e13', 'trick', 0, 0.2), 0.018)
    drone(m, S('e14', -0.2), DUR - 0.5, 0.04, notes_=(26, 33)); spooky(m, W('e14', 'no', 0, 0.0), 0.03)
    m.add(glass(hz(74), 4.0), W('e14', 'Mary', 0, 0.0), 0.03)
    return m.x + lp(old.x, 2600)


B_needle = BT['needle']


# ------------------------------------------------------------------ sound effects (all single, still, centred)
def rumble(dur, fc=160, seed=0):  # the long low roll of thunder: brown noise, its loudness wandering slowly
    n = int(dur * SR); t = t_axis(n); r = np.random.default_rng(seed)
    x = lp(brown(n), fc)
    wob = np.ones(n)
    for k in range(5): wob += 0.5 * r.random() * np.sin(2 * np.pi * (0.4 + 1.6 * r.random()) * t + 6 * r.random())
    return x * np.clip(wob, 0.2, None) * env(n, [(0, 0), (0.12, 1), (dur * 0.35, 0.8), (dur, 0)])


def thunder(seed=0):  # close: a hard crack, then the roll
    crack = bp(noise(int(0.35 * SR)), 900, 7000) * env(int(0.35 * SR), [(0, 0), (0.005, 1), (0.05, 0.5), (0.35, 0)])
    return lay(norm(crack) * 0.9, (norm(rumble(4.5, 220, seed)) * 1.0, 0.04), (norm(lp(brown(int(1.2 * SR)), 90)) * 0.7, 0.02))


def thunder_far(seed=0):  # further off: no crack, a softer, lower roll
    return norm(rumble(4.0, 130, seed + 50)) * 0.8


def tick():  # the compass card ticking round in its brass bowl
    return lay(knock(2800) * 0.6, (knock(3300) * 0.35, 0.09))


def tap():  # Crane's finger tapping the compass glass, twice
    t1 = lay(knock(2400) * 0.7, glass(hz(98), 0.4) * 0.12)
    return lay(t1, (t1 * 0.8, 0.2))


def gust():  # the storm arriving: one soft rush of air (not a whoosh across the stereo)
    n = int(2.4 * SR)
    return bp(pink(n), 250, 1600) * env(n, [(0, 0), (0.9, 1), (2.4, 0)])


def buzz():  # Saint Elmo's fire: a thin electric hum and crackle, like a swarm of bees
    n = int(3.5 * SR); t = t_axis(n)
    hum = np.sin(2 * np.pi * 240 * t + 0.3 * np.sin(2 * np.pi * 7 * t)) * 0.4 + np.sin(2 * np.pi * 480 * t) * 0.2
    crackle = bp(noise(n), 2500, 9000) * (rng.random(n) < 0.004).astype(float) * 6
    sw = bp(noise(n), 300, 1400) * (0.6 + 0.4 * np.sin(2 * np.pi * 11 * t))
    return (hum + lp(crackle, 9000) + sw * 0.5) * env(n, [(0, 0), (0.6, 1), (2.8, 0.8), (3.5, 0)])


def roar():  # the rogue wave rising out of the dark: a low rush that grows and brightens
    n = int(3.2 * SR); t = t_axis(n); x = brown(n)
    lo, hi = lp(x, 250), lp(x, 900)
    k = np.clip(t / 3.0, 0, 1)
    return (lo * (1 - k) + hi * k) * env(n, [(0, 0), (2.6, 1), (3.2, 0.2)])


def wave():  # the wave crashing down: one heavy crash of water and a long fizz
    n = int(3.0 * SR)
    body = lp(brown(n), 400) * env(n, [(0, 0), (0.15, 1), (0.8, 0.6), (3.0, 0)])
    fizz = bp(noise(n), 1500, 7000) * env(n, [(0, 0), (0.2, 0.4), (1.2, 0.25), (3.0, 0)])
    return lay(norm(body) + fizz * 0.6, splash(1.0) * 0.8)


def tock():  # the stopped clock: one last dull tock
    return lp(knock(900), 2500) * 0.8


def ship_bell():  # a ship's bell rung once, down in the dark below (muffled through the deck)
    x = bell(hz(76), 4.0) + 0.5 * bell(hz(76) * 1.003, 4.0)
    return lp(x, 1800)


def steps():  # three people running on wet planks
    n = int(1.6 * SR); x = np.zeros(n)
    for i in range(11):
        k = lp(thump(140 + 60 * rng.random(), 0.12), 1600) * (0.6 + 0.4 * rng.random())
        j = int((i * 0.14 + 0.03 * rng.random()) * SR); x[j:j + len(k)] += k[:max(0, min(len(k), n - j))]
    return x


def chime():  # the fog tearing open: a few high glass notes, like starlight
    return lay(glass(hz(86), 3.0) * 0.6, (glass(hz(90), 3.0) * 0.5, 0.2), (glass(hz(93), 3.0) * 0.4, 0.45))


def gulls():  # gulls over Bermuda at dawn: three cries, far off
    def cry(d=0.42, f=1250):
        n = int(d * SR); t = t_axis(n); u = t / d
        f0 = f * (1.15 - 0.4 * u + 0.25 * np.sin(np.pi * u))
        ph = 2 * np.pi * np.cumsum(f0) / SR
        x = sum(np.sin(k * ph) / k ** 0.8 for k in range(1, 7))
        return bp(x, 700, 4500) * env(n, [(0, 0), (0.04, 1), (d * 0.6, 0.7), (d, 0)])
    return lay(cry(), (cry(0.35, 1400) * 0.7, 0.55), (cry(0.5, 1150) * 0.8, 1.3))


def page():  # a stiff old page turned
    n = int(0.5 * SR)
    return bp(noise(n), 1800, 8000) * env(n, [(0, 0), (0.08, 0.7), (0.2, 1), (0.5, 0)])


def sting():  # the date: a horror sting (a cluster of high strings, struck, and a glass ring)
    s = strings([hz(74), hz(75), hz(80), hz(81)], 2.8, att=0.03, rel=1.6, bright=3000, trem=8)
    s = s.mean(axis=0) if s.ndim == 2 else s
    return lay(norm(s), (glass(hz(87), 3.0) * 0.5, 0.0), (tuba(hz(26), 1.6) * 0.6, 0.0))


SND = {'tick': tick, 'tap': tap, 'gust': gust, 'buzz': buzz, 'roar': roar, 'wave': wave,
       'creak': lambda: creak(1.3, 12, 22, 300), 'tock': tock, 'bell': ship_bell, 'steps': steps, 'chime': chime,
       'gulls': gulls, 'page': page, 'sting': sting}


# ------------------------------------------------------------------ ambience: steady and low, nothing that rolls or moves
def rain_bed(dur):  # steady rain on the deck and the sea: an even hiss and a soft patter (no rhythm, no gusting)
    n = int(dur * SR)
    x = bp(noise(n), 1200, 7000) * 0.5 + lp(pink(n), 900) * 0.5
    drops = np.zeros(n); k = 0
    while k < n - 400:
        dl = int(0.003 * SR); tb = t_axis(dl); drops[k:k + dl] += np.sin(2 * np.pi * (2000 + 2500 * rng.random()) * tb) * np.exp(-tb * 900) * rng.random()
        k += int(SR * (0.004 + 0.02 * rng.random()))
    x = x + bp(drops, 1500, 6000) * 0.6
    return x * env(n, [(0, 0), (min(1.0, dur / 3), 1), (dur - min(1.0, dur / 3), 1), (dur, 0)])


def spans():  # (t0, t1, kind) from the shot list, neighbours of one kind merged
    out = []
    for ln in open(os.path.join(BUILD, 'shots.txt')):
        p = ln.rstrip('\n').split('\t')
        if len(p) < 4: continue
        try: t0, t1 = float(p[0]), float(p[1])
        except ValueError: continue
        st = p[2]; kind = st
        storm = t0 < S('a1', -0.8) or BT['hit'] - 1.0 <= t0 < BT['calm'] - 0.2
        if st == 'sea':
            if storm: kind = 'storm'
            elif S('a16', -0.8) <= t0 < BT['hit'] - 1.0: kind = 'night'
            elif BT['calm'] - 0.2 <= t0 < BT['sun'] - 0.6: kind = 'fog'
            elif S('e13', -0.5) <= t0 < S('e14', -0.5): kind = 'night'
            elif t0 >= S('e14', -0.5): kind = 'fog'
        elif st == 'pic' and storm: kind = 'stormpic'
        elif st == 'in' and S('e8', -0.6) <= t0: kind = 'berth'
        if out and out[-1][2] == kind and abs(out[-1][1] - t0) < 0.05: out[-1][1] = t1
        else: out.append([t0, t1, kind])
    return out


def fx():
    a = Bus()
    for i, (t, name, db) in enumerate(EV['SFX']):
        if name == 'thunder': s = thunder(i)
        elif name == 'thunderFar': s = thunder_far(i)
        else: s = SND[name]()
        a.add(norm(s), t, 0.3 * 10 ** (db / 20))
    for t0, t1, kind in spans():
        d = t1 - t0
        if d < 0.3: continue
        if kind == 'sea':                    # a sunny day: a soft even wash
            a.add(still_water(d), t0, 0.016); a.add(still_wind(d), t0, 0.007)
            scatter(a, t0, t1, 14.0, lambda: creak(0.8, 16, 28, 300), 0.005)
        elif kind == 'night':                # the clear night: quieter, a breath of wind
            a.add(still_water(d), t0, 0.011); a.add(still_wind(d, 300), t0, 0.006)
            scatter(a, t0, t1, 11.0, lambda: creak(0.8, 16, 28, 300), 0.005)
        elif kind == 'storm':                # the storm: one steady rain, an even wind, the sea (no swell)
            a.add(rain_bed(d), t0, 0.024); a.add(still_wind(d, 300), t0, 0.017); a.add(still_water(d), t0, 0.014)
            scatter(a, t0, t1, 8.0, lambda: creak(1.0, 12, 22, 280), 0.006)
        elif kind == 'stormpic':             # a picture in the middle of the storm: the rain carries on, further off
            a.add(lp(rain_bed(d), 2500), t0, 0.012)
        elif kind == 'fog':                  # the fog: almost nothing; the water, and a creak now and then
            a.add(still_water(d), t0, 0.007)
            scatter(a, t0, t1, 10.0, lambda: creak(1.1, 12, 22, 260), 0.005)
        elif kind == 'in':                   # the ghost ship's cabin: a low still room, her timbers creaking
            a.add(room(d), t0, 0.04); scatter(a, t0, t1, 7.0, lambda: creak(1.0, 14, 24, 280), 0.006)
        elif kind == 'berth':                # the berth deck at night: a low still room
            a.add(room(d), t0, 0.035); scatter(a, t0, t1, 12.0, lambda: creak(0.8, 16, 28, 300), 0.004)
    return a.x


# ------------------------------------------------------------------ mix (as Ep9-15: voices on top, the bed ducked 11 dB under them)
if __name__ == '__main__':
    if CFG.get('estimate') and '--estimate' not in sys.argv:
        sys.exit('build/ep16/timeline.json is an estimate: run ep16_timing.py on the takes first (or pass --estimate to test)')
    print('voices…'); nar, dlg, act = voices() if '--estimate' not in sys.argv else (np.zeros((2, N)), np.zeros((2, N)), np.zeros(N))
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
    print(f'levels (dBFS, whole film): music {db(mus * 0.6):.1f}  fx/ambience {db(amb * 0.8):.1f}  voices {db(vo):.1f}')
    sc = B.sidechain(bed, vo, act, margin_db=11); worst = (99, '')
    for Ln in CFG['lines']:
        i = int(Ln['at'] * SR); j = i + int(1.5 * SR)
        worst = min(worst, (db(vo[:, i:j]) - db(sc[:, i:j]), Ln['id']))
    print('wrote', final, f"{mix.shape[1] / SR:.2f}s | worst voice-over-bed margin {worst[0]:.1f} dB ({worst[1]})")
