#!/usr/bin/env python3
"""LOST LEGENDS Ep. 015 soundtrack: "What If a Cat Took Over Our Pirate Ship?"
Every cue sits on the voice timeline (build/ep15/timeline.json, audio/ep15_timing.py) and on the beats and sound
effects in film/js/ep15/events.js, the same numbers the picture uses, so music and effects land on the action. The
ambience follows the shot list (build/ep15/shots.txt, written by `EP=15 node render/render.mjs shots`).

Voices (LOCKED, audio/voices/cast.json): the narrator, Captain Crane, Bosun Haldor and Finn are the voicebank takes,
trimmed and levelled by ep15_timing.py (build/ep15/aud), dry and close. The cat never talks: its meows, purrs, hiss
and the kittens' mews are synthesized sound effects, single and centred.

The sound is CALM (Dec 2026): one soft, even wash under the deck shots, a low still room below deck, nothing that
rolls or moves left and right. The storm is one steady rain hiss and an even wind (no gusting rhythm), one soft gust
when it hits and one big wave.

The music: "Ship's Cat" (G major, 3/4, written for this episode), light on celesta and xylophone for the day, on the
accordion when the cat joins the crew; "Prowl" (E minor, 3/4) on plucks and the music box for the night in the food
store; "Gale" (E minor) on low strings with a pulse for the storm. The history pictures are the same tunes on the
music box, low-passed like an old record.
Usage: voicebank say/report && cbenv python audio/ep15_timing.py && EP=15 node render/render.mjs shots > build/ep15/shots.txt
       && python3 audio/ep15_audio.py"""
import json, os, subprocess, sys
os.environ['EP'] = '15'
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
import build_audio as B
from build_audio import (SR, N, DUR, CFG, BUILD, ROOT, Bus, rng, t_axis, lp, hp, bp, noise, pink, brown, env, norm,
                         strings, celesta, creak, thump)
from ep5_audio import hz, glass
from ep7_audio import pluck, pluck_bass, knock, splash
from ep8_audio import (reed, stab, tuba, xylo, crash, slide, CHORD, notes, tada, lay, voices, write, squeak)
from ep9_audio import waltz, sparkle, music_box, uhoh, womp, pulse, still_wind, still_water, scatter, room
os.environ['EP'] = '15'

LINES = {L['id']: L for L in CFG['lines']}
def S(i, o=0.0): return LINES[i]['at'] + o
def E(i, o=0.0): return LINES[i]['at'] + LINES[i]['dur'] + o

EV = json.loads(subprocess.run(['node', '-e', "import('./film/js/ep15/events.js').then(m => console.log(JSON.stringify("
                                "{B: m.B, SFX: m.SFX, WT: m.WT})))"], cwd=ROOT, capture_output=True, text=True, check=True).stdout)
BT, WT = EV['B'], EV['WT']
_n = lambda w: ''.join(c for c in w.lower() if c.isalnum() or c == "'")
def W(i, w, n=0, o=0.0):  # the n-th word of line i that starts with w: when it begins
    ws = [q for q in WT[i] if _n(q[0]).startswith(_n(w))]
    return (ws[min(n, len(ws) - 1)][1] if ws else S(i)) + o
def W1(i, w, n=0, o=0.0):  # ... and when it ends
    ws = [q for q in WT[i] if _n(q[0]).startswith(_n(w))]
    return (ws[min(n, len(ws) - 1)][2] if ws else E(i)) + o


# ------------------------------------------------------------------ harmony and tunes
CHORD.update({'G': (43, 38, (62, 67, 71)), 'Em': (40, 35, (64, 67, 71)), 'D7': (38, 45, (62, 66, 72)),
              'B7': (35, 42, (63, 66, 69))})
# "Ship's Cat" (crotchets, 3 a bar, 12 bars): a light, curious step-and-pounce tune
CAT = [(74, 1), (71, 1), (74, 1), (76, 2), (74, 1), (72, 1), (71, 1), (69, 1), (71, 3),
       (67, 1), (71, 1), (74, 1), (79, 2), (78, 1), (76, 1), (74, 1), (72, 1), (74, 3),
       (76, 1), (78, 1), (79, 1), (81, 2), (78, 1), (76, 1), (72, 1), (69, 1), (67, 3)]
CAT_CH = ['G', 'C', 'D7', 'G', 'G', 'Em', 'Am', 'D7', 'Em', 'D7', 'Am', 'G']
# "Prowl" (8 bars): the night in the food store, on tiptoe
PROWL = [(64, 1), (67, 1), (71, 1), (72, 2), (71, 1), (69, 1), (66, 1), (63, 1), (64, 3),
         (67, 1), (71, 1), (76, 1), (76, 2), (72, 1), (75, 1), (71, 1), (66, 1), (64, 3)]
PROWL_CH = ['Em', 'Am', 'B7', 'Em', 'Em', 'C', 'B7', 'Em']
# "Gale" (8 bars): the storm
GALE = [(64, 2), (66, 1), (67, 3), (69, 2), (67, 1), (66, 3), (64, 2), (67, 1), (71, 2), (69, 1), (67, 1), (66, 1), (63, 1), (64, 3)]
GALE_CH = ['Em', 'Em', 'Am', 'B7', 'Em', 'G', 'B7', 'Em']
E_PULSE = (40, 40, 47, 40)


def drone(m, t0, t1, gain, notes_=(28, 35, 40), bright=300):  # a low cello hold
    if t1 - t0 > 0.4: m.add(strings([hz(q) for q in notes_], t1 - t0, att=min(1.5, (t1 - t0) * 0.4), rel=1.2, bright=bright), t0, gain)


def hit(m, t, ch='Em', g=0.06, low=28):  # a stab with a low tuba under it
    m.add(stab(CHORD[ch][2], 0.5), t, g); m.add(tuba(hz(low), 1.0), t, g * 1.8)


def rise(m, t0, t1, gain, ch=(52, 59, 64, 67), bright=1500):  # strings swelling up to a point (a cliffhanger)
    if t1 - t0 > 0.5: m.add(strings([hz(q) for q in ch], t1 - t0, att=(t1 - t0) * 0.9, rel=0.3, bright=bright), t0, gain)


def cliff(m, t, gain=0.06, ch='B7'):  # the act ends: a held chord with a cymbal
    m.add(stab(CHORD[ch][2] + (71,), 0.8), t, gain); m.add(crash(2.0), t, gain * 0.6); m.add(tuba(hz(35), 1.2), t, gain * 1.6)


def question(m, t, gain=0.025):  # a slide whistle going up (a puzzled "huh?")
    m.add(slide([(0, 500), (0.35, 1100)], 0.4), t, gain)


def fall(m, t, dur=0.7, gain=0.025):  # a slide whistle going down (the jump)
    m.add(slide([(0, 1300), (dur, 420)], dur), t, gain)


def warm(m, t0, t1, gain, ch=(43, 55, 62, 67, 71), bright=1400):  # warm open strings (G major)
    if t1 - t0 > 0.6: m.add(strings([hz(q) for q in ch], t1 - t0, att=min(2.0, (t1 - t0) * 0.4), rel=1.2, bright=bright), t0, gain)


def spooky(m, t, gain=0.03):  # two glass notes a tritone apart (the "ghost")
    m.add(glass(hz(76), 3.0), t, gain); m.add(glass(hz(82), 3.0), t + 0.25, gain * 0.8)


def score():
    m, old = Bus(), Bus()      # old: the history pictures, low-passed like an old record
    G = dict(mel=CAT, chords=CAT_CH)
    P = dict(mel=PROWL, chords=PROWL_CH)
    # ---- cold open: the dark store (a low pulse), the glowing eyes (glass), Haldor's ghost (a hit), "it wasn't a ghost"
    # (the tune bursts in, bright), "much more trouble" (huh?), "running the whole ship" (ta-da), the twist (glass)
    pulse(m, 0.3, BT['eyes'] - 0.1, 0.6, 0.04, seq=E_PULSE)
    spooky(m, BT['eyes'] + 0.1, 0.035); drone(m, BT['eyes'], S('o2', 0.0), 0.05)
    hit(m, S('o2', -0.08), 'Em', 0.045, 28)
    waltz(m, S('o3', -0.1), W('o3', 'by', 0, -0.1), 0.4, 0.03, **G, inst=celesta, chord_inst=pluck, button=False, bright=1500)
    question(m, W1('o3', 'trouble', 0, 0.05), 0.022)
    tada(m, W1('o3', 'ship', 0, 0.15), 0.04, chord='G')
    m.add(glass(hz(83), 3.0), W('o3', 'twist', 0, 0.0), 0.035); drone(m, W('o3', 'twist', 0, 0.0), E('o3', 0.4), 0.045, notes_=(40, 47))
    # ---- act 1: the morning ("Ship's Cat" on celesta), the food going missing ("Prowl" on plucks), the bones (uh-oh),
    # "a ghost did this" (spooky), "a thief" (a stab), the food history (old record), the six toes (glass, huh?), the
    # superstitions (old record), the job (xylophone), "I'll catch it tonight" (ta-da), the night trap (music box, low
    # hold), the string (a hit), the eyes (glass), the eye science (old record), "bring the lantern!" (the pulse), the
    # thief in the light (cliffhanger)
    waltz(m, S('a1', -0.3), S('a3', -0.3), 0.42, 0.032, **G, pad=0.6, button=True, bright=1500)
    waltz(m, S('a3', -0.1), E('a4', -0.6), 0.42, 0.026, **P, inst=xylo, chord_inst=pluck, button=False)
    uhoh(m, E('a4', -0.3), 0.06)
    spooky(m, W('a5', 'ghost', 0, 0.0), 0.025)
    m.add(stab(CHORD['Em'][2], 0.3), W('a6', 'thief', 0, 0.0), 0.04)
    waltz(old, S('a7', -0.1), E('a7', 0.0), 0.5, 0.035, **G, inst=music_box, oct_=12, chord_inst=None, pad=0.5, button=True)
    pulse(m, S('a8', 0.0), W('a8', 'six', 0, -0.1), 0.5, 0.04, seq=E_PULSE)
    m.add(glass(hz(83), 3.0), W('a8', 'six', 0, 0.0), 0.035)
    question(m, E('a9', 0.05), 0.022)
    waltz(old, S('a10', -0.1), E('a10', 0.0), 0.5, 0.035, **P, inst=music_box, oct_=12, chord_inst=None, pad=0.5, button=True)
    waltz(m, S('a11', -0.1), E('a11', 0.0), 0.42, 0.024, **G, inst=xylo, chord_inst=pluck, button=False, start_bar=4)
    m.add(stab(CHORD['G'][2], 0.3), W('a11', 'catch', 0, 0.0), 0.035)
    tada(m, E('a12', 0.05), 0.035, chord='G')
    drone(m, S('a13', -0.3), BT['tight'], 0.04, notes_=(40, 47))
    waltz(m, S('a13', -0.2), BT['tight'] - 0.2, 0.6, 0.024, **P, inst=music_box, oct_=12, chord_inst=None, pad=0.5, button=False, bright=900)
    hit(m, BT['tight'], 'Em', 0.045, 28)
    spooky(m, BT['eyes2'] + 0.1, 0.035); drone(m, BT['eyes2'], E('a14', 0.5), 0.055)
    waltz(old, S('a15', -0.1), E('a16', 0.0), 0.55, 0.032, **P, inst=music_box, oct_=12, chord_inst=None, pad=0.5, button=True, start_bar=4)
    pulse(m, S('a17', -0.1), BT['lamp'], 0.4, 0.05, seq=E_PULSE)
    rise(m, BT['lamp'], E('a18', 0.1), 0.05, ch=(52, 59, 64, 67)); cliff(m, E('a18', 0.15), 0.05, 'B7')
    # ---- act 2: "it was a cat" (celesta glints), "a cat?" (huh?), the stowaway ("Ship's Cat" on plucks), "no cats on
    # my ship" (a stab), the chase (xylophone, quick), the jump (a slide down) and the landing (ta-da), the falling-cat
    # pictures (old record), "can we keep him?" (warm), "absolutely not" (womp), the pounce (the pulse, a hit), the rat
    # at the boots (ta-da), the rats (uh-oh), the rat history (old record), eleven rats (xylophone), acting strange
    # (huh?), the frisky cat (the pulse), "a storm coming" (uh-oh), "not a cloud" (a stab), "not yet" (cliffhanger)
    notes(m, W1('b1', 'cat', 0, 1.1), [(79, 1), (83, 1), (86, 1), (91, 2)], 0.12, celesta, 0.03)
    warm(m, S('b1', 0.0), E('b1', 0.4), 0.03)
    question(m, E('b2', 0.05))
    waltz(m, S('b3', -0.2), S('b4', -0.2), 0.42, 0.026, **G, inst=celesta, chord_inst=pluck, button=True, start_bar=4)
    m.add(stab(CHORD['Em'][2], 0.3), W('b4', 'stowaway', 0, 0.0), 0.04)
    waltz(m, BT['run1'] - 0.3, BT['jump'] - 0.15, 0.3, 0.026, **G, inst=xylo, chord_inst=pluck, button=False)
    notes(m, BT['run3'], [(67, 1), (71, 1), (74, 1), (79, 1), (83, 1)], 0.14, xylo, 0.025)
    fall(m, BT['jump'] + 0.05, 0.8, 0.025)
    tada(m, BT['land'] + 0.15, 0.045, chord='G')
    waltz(old, S('b8', -0.1), E('b9', 0.0), 0.5, 0.034, **G, inst=music_box, oct_=12, chord_inst=None, pad=0.5, button=True, start_bar=8)
    warm(m, S('b10', -0.1), E('b10', 0.3), 0.035)
    womp(m, E('b11', 0.1), 0.045)
    pulse(m, BT['freeze'], BT['pounce'] - 0.1, 0.45, 0.045, seq=E_PULSE)
    hit(m, BT['pounce'], 'G', 0.04, 31)
    tada(m, W1('b13', 'present', 0, 0.1), 0.04, chord='G')
    m.add(glass(hz(83), 3.0), S('b14', 0.0), 0.03); uhoh(m, BT['rats'] + 0.6, 0.06)
    waltz(old, S('b15', -0.1), E('b16', 0.0), 0.5, 0.034, **P, inst=music_box, oct_=12, chord_inst=None, pad=0.5, button=True)
    waltz(m, S('b17', -0.2), W('b17', 'strange', 0, -0.4), 0.42, 0.024, **G, inst=xylo, chord_inst=pluck, button=True, start_bar=4)
    question(m, E('b17', 0.05))
    pulse(m, S('b18', 0.0), E('b18', 0.0), 0.32, 0.04, seq=(40, 47, 40, 47))
    m.add(slide([(0, 600), (0.5, 1500)], 0.55), W('b18', 'fluffy', 0, 0.0), 0.022)
    uhoh(m, E('b19', 0.05), 0.06)
    m.add(stab(CHORD['G'][2], 0.3), W('b20', 'nonsense', 0, 0.0), 0.035)
    rise(m, S('b21', -0.2), E('b21', 0.1), 0.05, ch=(52, 59, 64, 67)); cliff(m, E('b21', 0.15), 0.055, 'B7')
    # ---- act 3: the cat's weather (old record), the storm ("Gale" on low strings and the pulse), the wave (a hit), "so was
    # the cat" (glass), "the cat's in the water!" (the pulse), swimming (trembling strings), the rope (strings rising),
    # the climb (xylophone climbing), on deck (ta-da), Trim (old record), "let's get you dry" (warm), the sunrise and
    # land (celesta), "the cat goes ashore" (cliffhanger)
    waltz(old, S('c1', -0.1), E('c2', 0.0), 0.55, 0.03, mel=GALE, chords=GALE_CH, inst=music_box, oct_=12, chord_inst=None, pad=0.5, button=True)
    hit(m, BT['storm'] + 0.2, 'Em', 0.05, 28); drone(m, BT['storm'] + 0.2, BT['wave'], 0.065)
    waltz(m, BT['storm'] + 0.3, BT['wave'] - 0.2, 0.5, 0.025, mel=GALE, chords=GALE_CH, inst=celesta, chord_inst=None, bass=pluck_bass, pad=0.8, button=False, bright=900)
    hit(m, BT['wave'] + 0.3, 'B7', 0.05, 35)
    m.add(glass(hz(83), 3.0), BT['gone'], 0.035); drone(m, BT['gone'], S('c8', 0.0), 0.05)
    pulse(m, S('c7', -0.1), S('c8', 0.0), 0.4, 0.05, seq=E_PULSE)
    m.add(strings([hz(40), hz(47), hz(52), hz(55)], max(0.6, BT['rope'] - S('c8')), att=0.8, rel=0.3, bright=800, trem=6), S('c8', 0.0), 0.05)
    rise(m, BT['rope'] - 0.2, BT['grab'], 0.045, ch=(52, 59, 64, 71), bright=1100)
    notes(m, BT['climb'], [(64, 1), (67, 1), (71, 1), (76, 1), (79, 1), (83, 1)], max(0.12, (BT['onDeck'] - BT['climb']) / 6), xylo, 0.026)
    tada(m, BT['onDeck'] + 0.1, 0.04, chord='G')
    waltz(old, S('c11', -0.1), E('c12', 0.0), 0.5, 0.034, **G, inst=music_box, oct_=12, chord_inst=None, pad=0.5, button=True)
    warm(m, S('c13', -0.1), E('c13', 0.4), 0.035)
    warm(m, BT['dawn'] + 0.2, E('c14', 0.6), 0.045, bright=1700)
    m.add(celesta(hz(79), 2.5), W('c14', 'land', 0, 0.0), 0.035); m.add(celesta(hz(86), 2.5), W('c14', 'land', 0, 0.3), 0.035)
    rise(m, S('c15', 0.0), E('c15', 0.1), 0.05, ch=(52, 59, 64, 67)); cliff(m, E('c15', 0.15), 0.055, 'B7')
    # ---- act 4: to the rail ("Ship's Cat" slow on the music box, a low hold), the pleas, the luck (old record), the
    # stare (the pulse), "he can stay" (ta-da), "not in my cabin" (huh?), the cat's week ("Ship's Cat" on the accordion),
    # the hat missing (uh-oh), the search (the pulse), the find (glass, warm), five kittens (ta-da, music box glints),
    # "she was a she" (a hit, glass), the three colours (old record), five ghost catchers (ta-da), "my hat" (womp)
    drone(m, S('d1', -0.2), S('d4', -0.2), 0.04, notes_=(43, 50))
    waltz(m, S('d1', -0.1), S('d4', -0.3), 0.6, 0.022, **G, inst=music_box, oct_=12, chord_inst=None, pad=0.6, button=True, bright=900)
    waltz(old, S('d4', -0.1), E('d4', 0.0), 0.5, 0.034, **G, inst=music_box, oct_=12, chord_inst=None, pad=0.5, button=True, start_bar=4)
    pulse(m, S('d5', 0.0), E('d5', 0.2), 0.5, 0.04, seq=(43, 43, 50, 43))
    tada(m, W1('d6', 'stay', 0, 0.15), 0.045, chord='G')
    question(m, E('d6', 0.05), 0.022)
    waltz(m, S('d7', -0.2), E('d7', 0.0), 0.4, 0.032, **G, inst=reed, chord_inst=pluck, pad=0.5, mel_gain=0.65, button=True, bright=1500)
    uhoh(m, W1('d8', 'missing', 0, 0.1), 0.06)
    m.add(stab(CHORD['Em'][2], 0.3), W('d8', 'hat', 0, 0.0), 0.04)
    pulse(m, S('d9', 0.0), BT['found'], 0.42, 0.045, seq=E_PULSE)
    m.add(glass(hz(83), 3.0), BT['found'] + 0.1, 0.035); warm(m, BT['found'] + 0.1, S('d12', 0.0), 0.035, bright=1200)
    tada(m, BT['kits'] + 0.9, 0.04, chord='G'); sparkle(m, BT['kits'] + 1.2, E('d11', 1.2), 2.0, 0.016)
    hit(m, S('d12', 0.05), 'C', 0.04, 36); m.add(glass(hz(86), 3.0), W('d12', 'she', 0, 0.0), 0.035)
    m.add(xylo(hz(79), 0.5), W1('d12', 'six', 0, 0.05), 0.03); m.add(xylo(hz(84), 0.5), W1('d12', 'six', 0, 0.2), 0.03)
    waltz(old, S('d13', -0.1), E('d13', 0.0), 0.5, 0.034, **G, inst=music_box, oct_=12, chord_inst=None, pad=0.5, button=True, start_bar=8)
    tada(m, E('d14', 0.05), 0.04, chord='G')
    womp(m, E('d15', 0.1), 0.045)
    # ---- act 5: the true part (glass, then "Ship's Cat" soft on celesta), the question (huh?), the goodbye (accordion)
    m.add(glass(hz(79), 3.0), S('e1', 0.2), 0.03)
    waltz(m, S('e2', -0.1), E('e4', 0.0), 0.5, 0.022, **G, inst=celesta, chord_inst=pluck, pad=0.5, button=True, start_bar=4)
    waltz(m, S('e5', -0.2), DUR - 1.8, 0.42, 0.036, **G, inst=reed, chord_inst=pluck, pad=0.7, mel_gain=0.65, button=True, bright=1500)
    question(m, E('e6', -0.6), 0.018)
    return m.x + lp(old.x, 2600)


# ------------------------------------------------------------------ sound effects (all single, still, centred)
def _voice(n, f0, formants, h=14):
    """a little animal voice: harmonics of the pitch curve f0 (Hz, per sample), each weighted by a moving formant
    filter (formants: list of (centre Hz curve, width Hz))"""
    ph = 2 * np.pi * np.cumsum(f0) / SR; x = np.zeros(n)
    for k in range(1, h + 1):
        fk = f0 * k; g = np.zeros(n)
        for fc, bw in formants: g += np.exp(-((fk - fc) / bw) ** 2)
        x += np.sin(k * ph) * g / k ** 0.4 * (fk < SR / 2 - 500)
    return x


def meow(dur=0.75, f=560, muffled=False):  # "mi-aa-ow": the pitch rises and falls, the mouth opens then closes
    n = int(dur * SR); t = t_axis(n); u = t / dur
    f0 = f * (0.85 + 0.45 * np.sin(np.pi * np.clip(u * 1.2, 0, 1)) ** 1.5) * (1 + 0.012 * np.sin(2 * np.pi * 6 * t))
    f1 = np.interp(u, [0, 0.25, 0.6, 1], [450, 950, 900, 420]); f2 = np.interp(u, [0, 0.25, 0.6, 1], [2600, 1700, 1500, 900])
    x = _voice(n, f0, [(f1, 260), (f2, 450)])
    x = x + bp(noise(n), 2000, 6000) * 0.04            # a little breath
    x = x * env(n, [(0, 0), (0.05, 1), (dur * 0.7, 0.9), (dur, 0)])
    return lp(x, 900) * 1.6 if muffled else x


def mews():  # the kittens: three tiny high mews, one after another
    return lay(meow(0.32, 1050), (meow(0.28, 1200) * 0.8, 0.38), (meow(0.36, 980) * 0.9, 0.8))


def purr(dur=2.2):  # a soft low rumble, breathing in and out (no tune)
    n = int(dur * SR); t = t_axis(n)
    buzz = (np.sin(2 * np.pi * np.cumsum(26 + 2 * np.sin(2 * np.pi * 0.7 * t)) / SR) > 0.6).astype(float)
    x = lp(bp(noise(n), 80, 900) * buzz, 700)
    breath = 0.55 + 0.45 * np.sin(2 * np.pi * t / 1.1 - np.pi / 2) ** 2
    return x * breath * env(n, [(0, 0), (0.25, 1), (dur - 0.4, 1), (dur, 0)])


def hiss(dur=0.85):  # a cross wet cat: a sharp "khhh" with a spit at the start
    n = int(dur * SR); t = t_axis(n)
    x = bp(noise(n), 2200, 8500) * env(n, [(0, 0), (0.03, 1), (dur * 0.6, 0.7), (dur, 0)])
    spit = bp(noise(int(0.05 * SR)), 1000, 5000) * 1.5
    return lay(x, spit)


def twang():  # the fishing string snapping tight on Finn's finger
    n = int(0.45 * SR); t = t_axis(n)
    tone = np.sin(2 * np.pi * np.cumsum(190 + 90 * (1 - np.exp(-t * 30))) / SR) * np.exp(-t * 9)
    return lay(tone, bp(noise(int(0.02 * SR)), 1500, 6000) * 0.5)


def lantern():  # the lantern held up: its wire handle creaks, the glass chimney ticks
    return lay(creak(0.35, 40, 60, 1400) * 0.5, (glass(hz(98), 0.6) * 0.15, 0.25), (knock(2400) * 0.3, 0.27))


def patter(dur=1.1, steps=9):  # small soft paws running on the planks
    n = int(dur * SR); x = np.zeros(n)
    for i in range(steps):
        k = lp(knock(600 + 300 * rng.random()), 1800) * (0.5 + 0.5 * rng.random())
        j = int((i / steps + 0.03 * rng.random()) * (n - len(k))); x[j:j + len(k)] += k
    return x


def pat():  # one soft landing on four paws
    return lay(lp(thump(220, 0.12), 1200) * 0.8, (lp(knock(700), 1500) * 0.4, 0.03))


def squeaks():  # the rats running out of the sacks: squeaks over a scurry
    out = [(lp(patter(1.6, 22), 3000) * 0.6, 0.0)]
    for i in range(5): out.append((squeak() * (0.5 + 0.4 * rng.random()), 0.1 + i * 0.28 + 0.1 * rng.random()))
    return lay(*out)


def gust():  # the storm arriving: one soft rush of air (not a whoosh across the stereo)
    n = int(2.4 * SR)
    return bp(pink(n), 250, 1600) * env(n, [(0, 0), (0.9, 1), (2.4, 0)])


def wave():  # the big wave over the side: one heavy crash of water and a long fizz
    n = int(3.0 * SR); t = t_axis(n)
    body = lp(brown(n), 400) * env(n, [(0, 0), (0.15, 1), (0.8, 0.6), (3.0, 0)])
    fizz = bp(noise(n), 1500, 7000) * env(n, [(0, 0), (0.2, 0.4), (1.2, 0.25), (3.0, 0)])
    return lay(norm(body) + fizz * 0.6, splash(1.0) * 0.8)


def rain_bed(dur):  # steady rain on the deck and the sea: an even hiss and a soft patter (no rhythm, no gusting)
    n = int(dur * SR)
    x = bp(noise(n), 1200, 7000) * 0.5 + lp(pink(n), 900) * 0.5
    drops = np.zeros(n); k = 0
    while k < n - 400:
        dl = int(0.003 * SR); tb = t_axis(dl); drops[k:k + dl] += np.sin(2 * np.pi * (2000 + 2500 * rng.random()) * tb) * np.exp(-tb * 900) * rng.random()
        k += int(SR * (0.004 + 0.02 * rng.random()))
    x = x + bp(drops, 1500, 6000) * 0.6
    return x * env(n, [(0, 0), (min(1.5, dur / 3), 1), (dur - min(1.5, dur / 3), 1), (dur, 0)])


SND = {'purr': purr, 'twang': twang, 'lantern': lantern, 'meowfish': lambda: meow(0.7, 520, muffled=True),
       'patter': patter, 'pat': pat, 'meow': meow, 'thump': lambda: lp(thump(130, 0.3), 1500), 'squeak': squeak,
       'squeaks': squeaks, 'gust': gust, 'wave': wave, 'splash': lambda: splash(0.5), 'hiss': hiss, 'mews': mews}


# ------------------------------------------------------------------ ambience: steady and low, nothing that rolls or moves
def spans():  # (t0, t1, kind) from the shot list, neighbours of one kind merged
    out = []
    for ln in open(os.path.join(BUILD, 'shots.txt')):
        p = ln.rstrip('\n').split('\t')
        if len(p) < 4: continue
        try: t0, t1 = float(p[0]), float(p[1])
        except ValueError: continue
        st = p[2]; kind = st
        if st == 'sea' and BT['storm'] - 0.3 <= t0 < BT['dawn'] - 0.3: kind = 'storm'
        elif st == 'in' and (t0 < S('o3', -0.3) or S('a13', -0.5) <= t0 < S('b5', -0.3)): kind = 'night'
        if out and out[-1][2] == kind and abs(out[-1][1] - t0) < 0.05: out[-1][1] = t1
        else: out.append([t0, t1, kind])
    return out


def fx():
    a = Bus()
    for t, name, db in EV['SFX']:
        a.add(norm(SND[name]()), t, 0.3 * 10 ** (db / 20))
    for t0, t1, kind in spans():
        d = t1 - t0
        if d < 0.3: continue
        if kind == 'sea':
            a.add(still_water(d), t0, 0.018); a.add(still_wind(d), t0, 0.009)
            scatter(a, t0, t1, 14.0, lambda: creak(0.8, 16, 28, 300), 0.005)    # the ship, now and then
        elif kind == 'storm':
            a.add(rain_bed(d), t0, 0.022 if t0 >= BT['storm'] - 1.0 else 0.006); a.add(still_wind(d, 300), t0, 0.016)
            a.add(still_water(d), t0, 0.014)
            scatter(a, t0, t1, 9.0, lambda: creak(1.0, 12, 22, 280), 0.006)
        elif kind == 'night':                # below deck at night: a low still room, a creak now and then
            a.add(room(d), t0, 0.04); scatter(a, t0, t1, 9.0, lambda: creak(0.8, 16, 28, 300), 0.006)
        elif kind == 'in':                   # below deck or the cabin by day
            a.add(room(d), t0, 0.03); scatter(a, t0, t1, 12.0, lambda: creak(0.8, 16, 28, 300), 0.004)
    return a.x


# ------------------------------------------------------------------ mix (as Ep9-14: voices on top, the bed ducked 11 dB under them)
if __name__ == '__main__':
    if CFG.get('estimate') and '--estimate' not in sys.argv:
        sys.exit('build/ep15/timeline.json is an estimate: run ep15_timing.py on the takes first (or pass --estimate to test)')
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
