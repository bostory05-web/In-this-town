#!/usr/bin/env python3
"""LOST LEGENDS Ep. 011 soundtrack: "What If a Megalodon Was Still Alive?"
Every cue sits on the voice timeline (build/ep11/timeline.json, audio/ep11_timing.py) and on the beats and sound
effects in film/js/ep11/events.js, the same numbers the picture uses, so music and effects land on the action.

Voices (LOCKED, audio/voices/cast.json): the narrator, Finn, Captain Crane and Bosun Haldor are the voicebank takes,
trimmed and levelled by ep11_timing.py (build/ep11/aud), dry and close: no room, no panning.

The sound is CALM (Dec 2026: Ep8's sea bed and its whooshes made the viewer feel sick). A warm, glassy Caribbean sea:
one soft, even wash under the shots that show the water (none under the pictures), a faint breeze while the Kestrel
sails, under the sea a low, muffled hush with a few bubbles. No swells, no lapping rhythm, nothing that moves between
left and right. The fin cutting the water is a soft hiss, four times in the whole film. The few real sounds (the
scraps, the bucket, the slip, the splash, the gulps, the rope, the drips) are single and centred.

The music: "Star" (D major, 3/4, written for this episode): on celesta in the sun, on xylophone for the facts, on a
music box and strings when Finn swims beside the whale shark, on an accordion at sunset. "Big Tooth", the same shape in
D minor, for the megalodon: a low pulse and a cello drone for the shadow and the fin, on a music box with record
crackle for the sepia history (the tongue stones, Steno 1666, Australia 1918, the Challenger 1875).
Usage: voicebank say/report && cbenv python audio/ep11_timing.py && python3 audio/ep11_audio.py"""
import json, os, subprocess, sys
os.environ['EP'] = '11'
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
import build_audio as B
from build_audio import (SR, N, DUR, CFG, BUILD, ROOT, Bus, rng, t_axis, lp, hp, bp, noise, pink, brown, env, norm,
                         strings, celesta, boom, creak, thump, paper)
from ep5_audio import hz, glass, crackle, groan
from ep7_audio import pluck, pluck_bass, splash, knock, cheer
from ep8_audio import (reed, stab, tuba, xylo, bone, kick, roll, crash, slide, CHORD, band, notes, tada, sad_trombone,
                       lay, voices, write)
from ep9_audio import waltz, pad, fills, sparkle, music_box, uhoh, womp, pulse, still_wind, still_water, scatter
os.environ['EP'] = '11'

LINES = {L['id']: L for L in CFG['lines']}
def S(i, o=0.0): return LINES[i]['at'] + o
def E(i, o=0.0): return LINES[i]['at'] + LINES[i]['dur'] + o

EV = json.loads(subprocess.run(['node', '-e', "import('./film/js/ep11/events.js').then(m => console.log(JSON.stringify("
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
CHORD.update({'G': (43, 38, (62, 67, 71)), 'D': (38, 45, (62, 66, 69)), 'A': (45, 40, (64, 69, 73)), 'A7': (45, 40, (67, 69, 73)),
              'Em': (40, 35, (64, 67, 71)), 'Bm': (35, 42, (62, 66, 71)), 'Dm': (38, 45, (62, 65, 69)), 'Gm': (43, 38, (62, 67, 70)),
              'Bb': (46, 41, (65, 70, 74)), 'C': (36, 43, (64, 67, 72)), 'F': (41, 36, (65, 69, 72))})
# "Star" (crotchets, 3 a bar): D G D A Bm G A D, G D Em A Bm G A7 D
STAR = [(78, 1), (81, 2), (83, 1), (81, 1), (79, 1), (78, 2), (74, 1), (76, 3),
        (74, 1), (78, 1), (83, 1), (81, 2), (79, 1), (76, 1), (78, 1), (76, 1), (74, 3),
        (79, 1), (83, 2), (81, 1), (78, 1), (74, 1), (76, 2), (79, 1), (81, 3),
        (83, 1), (86, 2), (83, 1), (81, 1), (79, 1), (78, 1), (76, 2), (74, 3)]
STAR_CH = ['D', 'G', 'D', 'A', 'Bm', 'G', 'A', 'D', 'G', 'D', 'Em', 'A', 'Bm', 'G', 'A7', 'D']
# "Big Tooth": the same shape in D minor, for the megalodon and the old stories
TOOTH = [(74, 1), (77, 2), (79, 1), (77, 1), (76, 1), (74, 2), (69, 1), (73, 3),
         (74, 1), (77, 1), (82, 1), (81, 2), (79, 1), (76, 1), (77, 1), (76, 1), (74, 3)]
TOOTH_CH = ['Dm', 'Gm', 'Dm', 'A', 'Bb', 'Gm', 'A', 'Dm']


def drone(m, t0, t1, gain, notes_=(26, 33, 38), bright=300):  # a low cello hold (the deep water)
    if t1 - t0 > 0.4: m.add(strings([hz(q) for q in notes_], t1 - t0, att=min(1.5, (t1 - t0) * 0.4), rel=1.2, bright=bright), t0, gain)


def hit(m, t, ch='Dm', g=0.06, low=26):  # a stab with a low tuba under it
    m.add(stab(CHORD[ch][2], 0.5), t, g); m.add(tuba(hz(low), 1.0), t, g * 1.8)


def score():
    m, old = Bus(), Bus()      # old: the sepia cutaways, low-passed like an old record at the end
    # ---- cold open: the fin (a low D pulse and the drone), a hit on "Megalodon!", the promise on glass and celesta
    drone(m, 0.0, S('o3', 0.0), 0.08)
    pulse(m, 0.3, S('o2', -0.2), 0.62, 0.06, seq=(38, 38, 45, 38))
    hit(m, S('o2', -0.05), 'Dm', 0.07)
    m.add(roll(1.0, 0.04, 0.5), E('o2', -1.0), 0.04)
    fills(m, S('o3', -0.1), W('o3', 'by', 0, -0.2), ['Dm', 'Bb', 'A'], 0.05, bright=900)
    m.add(glass(hz(81), 3.0), W('o3', 'water', 0, 0.0), 0.035)
    m.add(celesta(hz(78), 2.0), W('o3', 'purpose', 0, 0.0), 0.045); m.add(celesta(hz(83), 2.5), W('o3', 'purpose', 0, 0.3), 0.04)
    # ---- act 1: a warm, blue sea ("Star" on celesta); Haldor's treasure on tiptoe (xylophone); the tongue stones in sepia
    waltz(m, S('a1', -0.3), S('a4', -0.3), 0.46, 0.045, mel=STAR, chords=STAR_CH, pad=0.7, button=True, bright=1500)
    waltz(m, S('a4', -0.15), S('a8', -0.3), 0.36, 0.03, mel=STAR, chords=STAR_CH, inst=xylo, chord_inst=pluck, button=True)
    m.add(xylo(hz(86), 0.6), W1('a7', 'tooth', 0, 0.05), 0.04)
    fills(m, S('a8', -0.1), S('a9', -0.2), ['Dm', 'A'], 0.04, bright=900)
    waltz(old, S('a9', -0.2), S('a13', -0.3), 0.5, 0.045, mel=TOOTH, chords=TOOTH_CH, inst=music_box, oct_=12, chord_inst=None, pad=0.6, button=True)
    m.add(stab(CHORD['D'][2], 0.3), W('a12', 'shark', 0, 0.0), 0.05)
    hit(m, W('a13', 'enormous', 0, 0.0), 'Dm', 0.05)
    womp(m, E('a15', 0.1), 0.07)
    # the facts: "Big Tooth" lightly, on xylophone and plucks
    waltz(m, S('a16', -0.2), S('a19', -0.3), 0.38, 0.03, mel=TOOTH, chords=TOOTH_CH, inst=xylo, chord_inst=pluck, button=True)
    m.add(celesta(hz(86), 2.0), W('a18', 'trees', 0, 0.0), 0.04)
    sad_trombone(m, E('a20', 0.15), 0.05)
    fills(m, S('a21', -0.1), S('a23', -0.2), ['Dm', 'Bb', 'Gm', 'A', 'Dm', 'Gm', 'A', 'Dm'], 0.04, bright=1000)
    m.add(stab(CHORD['A'][2], 0.4), E('a23', 0.05), 0.04)
    # "or at least, that's what everybody thought": a hold; the scraps (plucks); the swirl and the shadow: the pulse and a big low hit
    drone(m, W('a24', 'or', 0, -0.2), S('a25', -0.1), 0.08)
    notes(m, BT['throw'] + 0.2, [(74, 1), (78, 1), (81, 1)], 0.16, pluck, 0.04)
    drone(m, S('a26', -0.1), S('b1', -0.2), 0.09)
    pulse(m, S('a26', 0.2), BT['shadow'], 0.7, 0.06, seq=(38, 38, 45, 38))
    hit(m, BT['shadow'] + 0.2, 'Dm', 0.07, 24); m.add(boom(3.0, 38), BT['shadow'] + 0.2, 0.05)
    pulse(m, BT['shadow'] + 1.2, E('a28', -0.3), 0.55, 0.06, seq=(38, 38, 45, 38))
    m.add(stab(CHORD['A'][2] + (73,), 0.8), E('a28', -0.1), 0.07); m.add(crash(2.0), E('a28', -0.1), 0.04)
    # ---- act 2: the fin (a hit), the facts in D minor, a joke, the circling (pulse), the sepia stories, the slip
    hit(m, BT['fin'] + 0.3, 'Dm', 0.07)
    hit(m, S('b2', -0.05), 'Bb', 0.05, 34)
    fills(m, S('b3', -0.1), S('b4', -0.2), ['Dm', 'A'], 0.05, bright=900)
    pulse(m, S('b4', 0.0), S('b6', -0.2), 0.62, 0.06, seq=(38, 38, 45, 38))
    notes(m, S('b4', 0.2), [(74, 2), (77, 1), (79, 2), (81, 3)], 0.42, xylo, 0.035)
    m.add(stab(CHORD['Dm'][2], 0.4), W('b5', 'whales', 0, 0.0), 0.05)
    womp(m, E('b7', 0.1), 0.07)
    fills(m, S('b8', -0.1), S('b9', -0.1), ['Gm', 'A'], 0.04, bright=900)
    drone(m, S('b9', -0.1), S('b10', -0.1), 0.09)
    pulse(m, S('b9', 0.1), S('b10', -0.2), 0.8, 0.06, seq=(38, 45, 38, 44))
    waltz(old, S('b10', -0.2), S('b13', -0.3), 0.5, 0.045, mel=TOOTH, chords=TOOTH_CH, inst=music_box, oct_=12, chord_inst=None, pad=0.6, button=True)
    m.add(stab(CHORD['Dm'][2], 0.4), S('b13', -0.05), 0.05)
    m.add(celesta(hz(74), 2.0), W('b14', 'old', 1, 0.0), 0.04)
    drone(m, S('b15', -0.1), BT['splash'], 0.09)
    pulse(m, BT['turn'], S('b17', -0.1), 0.5, 0.065, seq=(38, 38, 45, 38))
    m.add(strings([hz(74), hz(77)], max(0.5, E('b16', 0.0) - W('b16', 'just', 0, 0.0)), att=0.4, rel=0.2, bright=1500), W('b16', 'just', 0, 0.0), 0.04)
    hit(m, S('b17', -0.05), 'A', 0.06, 33)
    m.add(slide([(0, 1200), (0.5, 300)], 0.6), BT['slip'] + 0.1, 0.03)
    m.add(crash(2.4), BT['splash'], 0.05)
    # under the water: a low hold and glass; the mouth opens (a cello swell), "and then..." the music stops
    drone(m, S('b19', 0.0), E('c1', -0.4), 0.1, notes_=(26, 33, 38, 45))
    m.add(glass(hz(86), 3.5), W('b19', 'saw', 0, 0.0), 0.035)
    hit(m, BT['mouth'] + 0.2, 'Dm', 0.06, 24)
    m.add(strings([hz(62), hz(65), hz(69)], max(0.6, E('c1', -0.5) - S('c1', 0.5)), att=2.0, rel=0.1, bright=1200), S('c1', 0.5), 0.05)
    # ---- act 3: it drinks (a comic tuba), the spots like stars (celesta), Finn's "it's got spots!" (ta-da), the whale
    # shark ("Star" big, strings and celesta), the facts (xylophone), Finn swims beside it (music box and strings)
    for i in range(3): m.add(tuba(hz(38 - 2 * i), 0.5), BT['drink'] + 0.2 + 1.4 * i, 0.07)
    sparkle(m, S('c3', 0.3), E('c3', 0.0), rate=1.6, gain=0.02, notes=(74, 78, 81, 86, 90, 93))
    tada(m, W1('c4', 'spots', 0, 0.05), 0.05, chord='D')
    waltz(m, S('c5', -0.2), S('c6', -0.2), 0.5, 0.05, mel=STAR, chords=STAR_CH, pad=0.9, button=False, bright=1600)
    waltz(m, S('c6', -0.15), S('c8', -0.3), 0.38, 0.03, mel=STAR, chords=STAR_CH, inst=xylo, chord_inst=pluck, button=True, start_bar=2)
    fills(m, S('c8', -0.1), S('c9', -0.1), ['A', 'Bm'], 0.04, bright=1000)
    notes(m, W1('c9', 'shrimp', 0, 0.05), [(78, 1), (81, 1), (86, 2)], 0.14, xylo, 0.04)
    waltz(m, S('c10', -0.3), S('c11', -0.3), 0.55, 0.05, mel=STAR, chords=STAR_CH, inst=music_box, oct_=12, chord_inst=None, pad=0.9, button=True, bright=1400)
    waltz(m, S('c11', -0.15), S('c13', -0.3), 0.36, 0.028, mel=STAR, chords=STAR_CH, inst=xylo, chord_inst=pluck, button=True, start_bar=8)
    m.add(celesta(hz(86), 1.5), W('c12', 'eyeballs', 0, 0.0), 0.04)
    womp(m, E('c14', 0.1), 0.07)
    sparkle(m, S('c15', 0.0), S('c16', -0.3), rate=1.4, gain=0.018, notes=(74, 78, 81, 83, 86, 90))
    fills(m, S('c15', -0.1), S('c16', -0.3), ['D', 'G', 'A', 'D'], 0.04, bright=1300)
    # more fins: the pulse back, a stab on each "another", a big hold on "ten more", the cliffhanger
    pulse(m, BT['turn2'], E('c17', -0.3), 0.5, 0.06, seq=(38, 38, 45, 38))
    for i, tm in enumerate(BT['more']): m.add(stab(CHORD['Dm' if i < 2 else 'A'][2], 0.4), tm + 0.1, 0.05 + 0.01 * i)
    m.add(stab(CHORD['A'][2] + (73,), 0.8), E('c17', -0.2), 0.07); m.add(crash(2.0), E('c17', -0.2), 0.04)
    # ---- act 4: dozens of whale sharks ("Star" in full: strings and celesta), the facts, Haldor's rope, the question,
    # "Big Tooth" for the end of the megalodon, the twist, Haldor's ta-da, the sunset (accordion), the goodbye, the end
    waltz(m, S('d1', -0.3), S('d3', -0.3), 0.5, 0.05, mel=STAR, chords=STAR_CH, pad=1.0, button=True, bright=1700)
    womp(m, E('d3', 0.1), 0.06)
    fills(m, S('d4', -0.1), S('d6', -0.2), ['D', 'Bm', 'G', 'A'], 0.04, bright=1000)
    waltz(m, S('d6', -0.2), S('d9', -0.3), 0.5, 0.04, mel=TOOTH, chords=TOOTH_CH, inst=music_box, oct_=12, chord_inst=None, pad=0.6, button=True)
    m.add(stab(CHORD['A'][2], 0.3), E('d9', 0.05), 0.04)
    m.add(strings([hz(62), hz(69), hz(74)], max(0.5, W('d10', 'megalodon', 0, -0.1) - W('d10', 'twist', 0, 0.0)), att=0.3, rel=0.8, bright=1200),
          W('d10', 'twist', 0, 0.0), 0.05)
    m.add(glass(hz(86), 3.5), W('d10', 'twist', 0, 0.0), 0.035)
    fills(m, W('d10', 'megalodon', 0, -0.1), S('d11', -0.1), ['Dm', 'Bb', 'A'], 0.04, bright=900)
    tada(m, W1('d11', 'pay', 0, 0.05), 0.06, chord='D')
    waltz(m, S('d12', -0.2), E('d14', 0.6), 0.46, 0.045, mel=STAR, chords=STAR_CH, inst=reed, chord_inst=pluck, pad=0.8, mel_gain=0.65, button=True, bright=1500)
    waltz(m, S('d15', -0.2), DUR - 1.8, 0.46, 0.045, mel=STAR, chords=STAR_CH, inst=celesta, chord_inst=pluck, pad=0.8, button=True, bright=1600)
    return m.x + lp(old.x, 2600)


# ------------------------------------------------------------------ sound effects (all single, still, centred)
def sweep(f0, f1, dur, decay=8.0):
    n = int(dur * SR); t = t_axis(n)
    return np.sin(2 * np.pi * np.cumsum(np.interp(t, [0, dur], [f0, f1])) / SR) * np.exp(-t * decay) * np.clip(t / 0.003, 0, 1)


def plop():  # the scraps going in
    n = int(0.5 * SR); t = t_axis(n)
    return lay(sweep(900, 260, 0.14, 18), (bp(noise(n), 400, 2500) * np.exp(-t * 14) * 0.25, 0.02))


def swish(dur=1.6):  # the fin cutting the glassy water: a soft, even hiss (not a whoosh)
    n = int(dur * SR)
    return bp(pink(n), 900, 3800) * env(n, [(0, 0), (0.5, 1), (dur - 0.5, 0.8), (dur, 0)])


def rumble(dur=3.0):  # something big moving below: felt more than heard
    n = int(dur * SR)
    return lp(brown(n), 110) * env(n, [(0, 0), (dur * 0.5, 1), (dur, 0)])


def bubbles(count=6):
    parts = []
    for i in range(count):
        f = 380 + 120 * i + 60 * rng.random(); parts.append((sweep(f, f * 1.6, 0.07, 30) * (0.5 + 0.5 * rng.random()), i * 0.13 + 0.05 * rng.random()))
    return lay(*parts)


def clink():  # Haldor taps his stone tooth with a fingernail
    return lay(sweep(2600, 2500, 0.25, 30), (sweep(3100, 3000, 0.2, 35) * 0.5, 0.09))


def pour(dur=0.9):  # the fish scraps sliding out of the bucket
    n = int(dur * SR); t = t_axis(n)
    wet = bp(noise(n), 500, 2500) * (0.6 + 0.4 * np.sin(2 * np.pi * 17 * t)) * env(n, [(0, 0), (0.1, 1), (dur, 0)])
    return lay(wet * 0.7, paper(0.3) * 0.3)


def clank():  # the wooden bucket put down hard (with its iron hoop)
    n = int(0.9 * SR); t = t_axis(n)
    hoop = (np.sin(2 * np.pi * 640 * t) * 0.6 + np.sin(2 * np.pi * 1530 * t) * 0.3) * np.exp(-t * 9)
    return lay(thump(120, 0.35), hoop * 0.35)


def squeak():  # a bare foot sliding on the wet deck
    n = int(0.35 * SR); t = t_axis(n)
    f = np.interp(t, [0, 0.35], [1100, 1900]) * (1 + 0.03 * np.sin(2 * np.pi * 38 * t))
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * env(n, [(0, 0), (0.03, 1), (0.25, 0.7), (0.35, 0)])


def gulp():  # a whale shark swallowing a mouthful of sea: a low wet "glunk"
    n = int(0.7 * SR); t = t_axis(n)
    wet = lp(noise(n), 700) * np.exp(-t * 7) * (0.6 + 0.4 * np.sin(2 * np.pi * 23 * t))
    return lay(sweep(170, 60, 0.6, 4) * 0.9, wet * 0.5)


def drips(dur=2.4, count=12):  # water dripping off Finn
    parts = []
    for i in range(count):
        f = 1400 + 900 * rng.random(); parts.append((sweep(f, f * 1.3, 0.04, 70) * (0.4 + 0.6 * rng.random()), dur * (i / count) + 0.1 * rng.random()))
    return lay(*parts)


SND = {'swish': swish, 'rumble': rumble, 'clink': clink, 'pour': pour, 'plop': plop, 'bubble': bubbles,
       'splash_s': lambda: splash(0.9)[:int(1.2 * SR)], 'splash_big': lambda: splash(1.6), 'clank': clank, 'squeak': squeak,
       'gulp': gulp, 'rope': lambda: lay(creak(0.8, 30, 50, 500) * 0.6, bp(noise(int(0.7 * SR)), 1200, 4000) * 0.08), 'drips': drips}


# ------------------------------------------------------------------ ambience: steady and low, nothing that rolls or moves
def pictures():  # the drawn cutaways (no sea under them); the sepia ones get a faint record crackle
    return [(S('o3', -0.1), W('o3', 'by', 0, -0.2), 0), (W('a2', 'off', 0, -0.2), S('a3', -0.1), 0),
            (S('a9', -0.1), S('a13', -0.15), 1), (S('a16', -0.15), S('a19', -0.15), 0), (S('a21', -0.1), S('a23', -0.15), 0),
            (S('b3', -0.1), S('b6', -0.15), 0), (S('b10', -0.1), S('b13', -0.15), 1), (S('c6', -0.1), S('c8', -0.15), 0),
            (S('c11', -0.1), S('c13', -0.15), 0), (S('c15', -0.1), S('c16', -0.15), 0), (S('d2', -0.1), S('d3', -0.15), 0),
            (S('d6', -0.1), S('d9', -0.15), 0), (W('d10', 'megalodon', 0, -0.2), S('d11', -0.2), 0), (S('d15', -0.1), W('d15', 'so', 0, -0.2), 0)]


def underwater():  # the shots under the sea: a low, muffled hush instead of the wash
    return [(W('o3', 'by', 0, -0.2), S('a1', -0.4)), (BT['mouth'], S('c4', -0.2)), (S('c5', -0.15), S('c6', -0.1)),
            (S('c10', -0.15), S('c11', -0.1)), (W('d1', 'feeding', 0, -0.2), S('d2', -0.1))]


def hush(dur):  # under water: a soft low rumble of the sea, the same in both ears
    n = int(dur * SR)
    return lp(brown(n), 260) * env(n, [(0, 0), (min(0.4, dur / 3), 1), (dur - min(0.4, dur / 3), 1), (dur, 0)])


def fx():
    a = Bus()
    for t, name, db in EV['SFX']:
        a.add(norm(SND[name]()), t, 0.3 * 10 ** (db / 20))
    sail1 = S('a3', -0.2)                                   # the breeze: only while the Kestrel sails (a1-a2), and at the very end
    marks = [(p0, p1, 1 + old) for p0, p1, old in pictures()] + [(u0, u1, 3) for u0, u1 in underwater()]
    marks.sort(); t = 0.0; spans = []
    for p0, p1, kind in marks:
        if p0 - t > 0.3: spans.append((t, p0, 0))
        spans.append((max(t, p0), p1, kind)); t = max(t, p1)
    spans.append((t, DUR, 0))
    for t0, t1, kind in spans:
        if t1 - t0 < 0.3: continue
        if kind == 2: a.add(crackle(t1 - t0, 30, 900, 6000), t0, 0.008)
        if kind == 3:
            a.add(hush(t1 - t0), t0, 0.05); scatter(a, t0, t1, 4.0, lambda: bubbles(3), 0.012); continue
        if kind: continue
        a.add(still_water(t1 - t0), t0, 0.024)
        for w0, w1 in ((t0, min(t1, sail1)), (max(t0, W('d15', 'so', 0, -0.2)), t1)):
            if w1 - w0 > 0.5: a.add(still_wind(w1 - w0), w0, 0.014)
        scatter(a, t0, t1, 14.0, lambda: creak(0.8, 16, 28, 300), 0.005)   # the still ship, now and then
    return a.x


# ------------------------------------------------------------------ mix (as Ep9/10: voices on top, the bed ducked 11 dB under them)
if __name__ == '__main__':
    if CFG.get('estimate') and '--estimate' not in sys.argv:
        sys.exit('build/ep11/timeline.json is an estimate: run ep11_timing.py on the takes first (or pass --estimate to test)')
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
