#!/usr/bin/env python3
"""LOST LEGENDS Ep. 010 soundtrack: "What If a Giant Squid Grabbed Your Ship?"
Every cue sits on the voice timeline (build/ep10/timeline.json, audio/ep10_timing.py) and on the beats and sound
effects in film/js/ep10/events.js, the same numbers the picture uses, so music and effects land on the action.

Voices (LOCKED, audio/voices/cast.json): the narrator, Finn, Captain Crane and Bosun Haldor are the voicebank takes,
trimmed and levelled by ep10_timing.py (build/ep10/aud), dry and close: no room, no panning.

The sound is CALM (Dec 2026: Ep8's sea bed and its whooshes made the viewer feel sick). The wind dies in the first
minute and the sea is glassy, so the ambience is one soft, even wash under the shots that show water (none under the
pictures), a faint wind only at the start and when it comes back in the evening, and now and then a creak of the
still ship. No swells, no lapping rhythm, nothing that moves between left and right, no whooshes. The few real
sounds (the line, the arm, the splashes, the whale's blow and click, the sneeze) are single and centred.

The music: "Still Water" (G major, 3/4, written for this episode): on celesta in the calm, on a music box for the
sleeping whale, on strings and an accordion for the sunset. The same tune in E minor on a music box with record
crackle for the sepia history (Norway 1750s, the Alecton, Jules Verne, the Essex, the Brunswick); a light polka for
the tug of war and the mop; a low pulse and a cello drone for the dark water, the arm and the whale; silence before
the sneeze.
Usage: voicebank say/report && cbenv python audio/ep10_timing.py && python3 audio/ep10_audio.py"""
import json, os, subprocess, sys
os.environ['EP'] = '10'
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
os.environ['EP'] = '10'

LINES = {L['id']: L for L in CFG['lines']}
def S(i, o=0.0): return LINES[i]['at'] + o
def E(i, o=0.0): return LINES[i]['at'] + LINES[i]['dur'] + o

EV = json.loads(subprocess.run(['node', '-e', "import('./film/js/ep10/events.js').then(m => console.log(JSON.stringify("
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
CHORD.update({'G': (43, 38, (62, 67, 71)), 'C': (36, 43, (64, 67, 72)), 'D': (38, 45, (62, 66, 69)), 'D7': (38, 45, (60, 66, 69)),
              'Em': (40, 35, (64, 67, 71)), 'Am': (45, 40, (64, 69, 72)), 'B7': (35, 42, (63, 66, 69)), 'Bm': (35, 42, (62, 66, 71)),
              'F': (41, 36, (65, 69, 72)), 'Cm': (36, 43, (63, 67, 72))})
# "Still Water" (crotchets, 3 a bar): A over G C G D Em C D7 G, B over C G Am D Em C D7 G
STILL = [(71, 1), (74, 2), (76, 1), (74, 1), (72, 1), (71, 2), (67, 1), (69, 3),
         (71, 1), (74, 2), (79, 1), (78, 1), (76, 1), (74, 2), (72, 1), (71, 3),
         (72, 1), (76, 2), (74, 1), (71, 1), (67, 1), (69, 1), (72, 2), (74, 3),
         (76, 1), (79, 2), (76, 1), (74, 1), (72, 1), (69, 2), (78, 1), (79, 3)]
STILL_CH = ['G', 'C', 'G', 'D', 'Em', 'C', 'D7', 'G', 'C', 'G', 'Am', 'D', 'Em', 'C', 'D7', 'G']
# the same tune in E minor, for the deep and the old stories
DEEP = [(71, 1), (72, 2), (71, 1), (69, 1), (67, 1), (66, 2), (64, 1), (63, 3),
        (64, 1), (67, 2), (71, 1), (72, 1), (69, 1), (71, 2), (66, 1), (64, 3)]
DEEP_CH = ['Em', 'Am', 'Em', 'B7', 'Em', 'Am', 'B7', 'Em']
# the tug-of-war polka (quavers, 4 a bar): G C G D G C D7 G
TUG = [(67, 1), (71, 1), (74, 1), (71, 1), (72, 1), (76, 1), (74, 2), (71, 1), (67, 1), (69, 1), (71, 1), (69, 2), (62, 2),
       (67, 1), (71, 1), (74, 1), (79, 1), (78, 1), (76, 1), (74, 2), (72, 1), (69, 1), (66, 1), (69, 1), (67, 4)]
TUG_CH = ['G', 'C', 'G', 'D', 'G', 'C', 'D7', 'G']


def drone(m, t0, t1, gain, notes_=(28, 35, 40), bright=300):  # a low cello hold (the deep water)
    if t1 - t0 > 0.4: m.add(strings([hz(q) for q in notes_], t1 - t0, att=min(1.5, (t1 - t0) * 0.4), rel=1.2, bright=bright), t0, gain)


def score():
    m, old = Bus(), Bus()      # old: the sepia cutaways, low-passed like an old record at the end
    # ---- cold open: Haldor's tall tale (the squid takes the crew). A low E pulse as the arms come up, a hit on "ate",
    # Finn's shout; a soft womp on the truth ("that's just how Haldor tells it"), warm chords at sunset, a hit on the
    # real "grab", then the promise on glass and celesta
    drone(m, 0.0, S('o2b', -0.4), 0.07)
    pulse(m, 0.3, W('o1', 'ate', 0, -0.1), 0.62, 0.06, seq=(40, 40, 47, 40))
    m.add(stab(CHORD['Em'][2], 0.5), W('o1', 'ate', 0, 0.0), 0.06); m.add(pluck_bass(hz(40), 1.2), W('o1', 'ate', 0, 0.0), 0.12)
    m.add(stab(CHORD['B7'][2], 0.4), S('o2', -0.05), 0.06)
    womp(m, S('o2b', -0.3), 0.07)
    fills(m, S('o2b', 0.3), S('o2c', -0.2), ['G', 'C', 'D', 'G'], 0.04, bright=1000)
    m.add(stab(CHORD['Em'][2], 0.5), W('o2c', 'grab', 0, 0.0), 0.06); m.add(pluck_bass(hz(40), 1.2), W('o2c', 'grab', 0, 0.0), 0.1)
    fills(m, S('o3', -0.1), S('a1', -0.3), ['Em', 'C', 'Am', 'B7'], 0.05, bright=1100)
    m.add(glass(hz(83), 3.0), W('o3', 'eye', 0, 0.0), 0.04)
    m.add(celesta(hz(76), 2.0), W('o3', 'scares', 0, 0.0), 0.04); m.add(celesta(hz(71), 2.5), W('o3', 'scares', 0, 0.35), 0.035)
    # ---- act 1: a calm, sunny sea (the tune on celesta), then the wind stops: one held chord
    waltz(m, S('a1', -0.3), W('a3', 'stopped', 0, -0.2), 0.46, 0.045, mel=STILL, chords=STILL_CH, pad=0.7, button=False, bright=1500)
    m.add(strings([hz(q) for q in (55, 62, 67, 71)], 4.0, att=0.2, rel=2.5, bright=1200), W('a3', 'stopped', 0, -0.1), 0.07)
    fills(m, S('a3b', -0.1), S('a4', -0.2), ['G', 'C', 'G', 'D'], 0.04, bright=1000)
    # Haldor fishing: the tune on tiptoe (xylophone and plucks)
    waltz(m, S('a5', -0.1), S('a6', -0.3), 0.36, 0.03, mel=STILL, chords=STILL_CH, inst=xylo, chord_inst=pluck, button=True)
    # the Kraken story: spooky but fun, then the bishop's book in sepia on a music box
    fills(m, S('a6', -0.1), S('a7', -0.2), ['Em', 'Am', 'B7'], 0.05, bright=900)
    m.add(glass(hz(76), 3.0), W('a6', 'island', 0, 0.0), 0.03)
    waltz(old, S('a7', -0.2), E('a8', 0.2), 0.5, 0.045, mel=DEEP, chords=DEEP_CH, inst=music_box, oct_=12, chord_inst=None, pad=0.6, button=True)
    m.add(stab(CHORD['Em'][2], 0.5), W('a9', 'grabs', 0, 0.0), 0.06); m.add(tuba(hz(40), 0.6), W('a9', 'grabs', 0, 0.0), 0.1)
    womp(m, E('a10', 0.1), 0.07)
    m.add(xylo(hz(79), 0.5), W1('a11', 'island', 0, 0.05), 0.035)
    waltz(old, S('a12', -0.2), W('a12', 'some', 0, -0.25), 0.5, 0.04, mel=DEEP, chords=DEEP_CH, inst=music_box, oct_=12, chord_inst=None, button=False)
    drone(m, W('a12', 'some', 0, -0.25), S('a13', -0.1), 0.08)
    # the line goes tight: a pulse; the tug of war: a polka; snap: nothing but the thud
    pulse(m, S('a13', 0.1), S('a14', -0.1), 0.55, 0.06, seq=(43, 43, 50, 43))
    band(m, S('a14', -0.05), BT['snap'] - 0.15, 0.2, 0.035, mel=TUG, chords=TUG_CH, insts=(reed, xylo), mel_gain=0.75, button=False)
    uhoh(m, W1('a16', 'through', 0, 0.1), 0.09)
    # the water turns dark: a cello drone and a slow pulse; nothing in the sky (glass); the arm: a big hit
    drone(m, W('a18', 'water', 0, -0.3), BT['armUp'], 0.1)
    pulse(m, W('a18', 'water', 0, 0.2), BT['armUp'] - 0.3, 0.9, 0.06, seq=(40, 40, 47, 40))
    m.add(glass(hz(83), 3.5), W('a19', 'cloud', 0, 0.0), 0.035)
    m.add(roll(BT['armUp'] - W('a20', 'enormous', 0, 0.0), 0.04, 0.6), W('a20', 'enormous', 0, 0.0), 0.05)
    m.add(crash(2.4), BT['armUp'], 0.06); m.add(stab(CHORD['Em'][2] + (76,), 0.7), BT['armUp'], 0.08)
    m.add(tuba(hz(28), 1.2), BT['armUp'], 0.12)
    m.add(stab(CHORD['B7'][2], 0.4), S('a21', -0.05), 0.06)
    pulse(m, S('a22', 0.0), S('b1', -0.2), 0.45, 0.07, seq=(40, 40, 47, 40))
    # ---- act 2: the arm (low strings), the facts on tiptoe in E minor, the history in sepia, the mop polka, the eye
    fills(m, S('b1', -0.1), S('b2', -0.2), ['Em', 'C', 'B7'], 0.06, bright=800)
    womp(m, E('b2', 0.1), 0.08)
    m.add(stab(CHORD['Em'][2], 0.4), W('b3', 'giant', 0, 0.0), 0.05)
    waltz(m, S('b4', -0.2), S('b7', -0.3), 0.36, 0.028, mel=DEEP, chords=DEEP_CH, inst=xylo, chord_inst=pluck, button=True)
    notes(m, W1('b7', 'beak', 0, 0.05), [(71, 1), (76, 1), (79, 2)], 0.13, xylo, 0.04)
    m.add(celesta(hz(76), 1.5), W('b8', 'three', 0, 0.0), 0.04); m.add(celesta(hz(71), 1.5), W('b8', 'blue', 0, 0.0), 0.04)
    sad_trombone(m, E('b9', 0.15), 0.06)
    waltz(old, S('b10', -0.2), S('b13', -0.2), 0.5, 0.04, mel=DEEP, chords=DEEP_CH, inst=music_box, oct_=12, chord_inst=None, pad=0.6, button=True)
    sparkle(m, S('b13', 0.0), S('b15', -0.3), rate=1.4, gain=0.018, notes=(76, 79, 83, 86, 88, 91))
    fills(m, S('b13', -0.1), S('b15', -0.3), ['Em', 'C', 'G', 'D'], 0.04, bright=1300)
    m.add(stab(CHORD['G'][2], 0.3), W('b15', 'mop', 0, 0.0), 0.05); m.add(tuba(hz(43), 0.4), W('b15', 'mop', 0, 0.0), 0.08)
    for i, tp in enumerate(BT['mop']): m.add(pluck(hz(67 + 5 * i), 0.4), tp, 0.05)          # three careful pokes, a note higher each
    m.add(slide([(0, 900), (0.8, 300)], 0.9), BT['letGo'] + 0.1, 0.03)
    tada(m, S('b18', 0.05), 0.05, chord='G')
    # the eye: the music stops for a glass note and a low hold
    drone(m, W('b18', 'didn', 0, 0.2), E('b21', 0.4), 0.08, notes_=(28, 40, 47))
    m.add(glass(hz(88), 3.5), BT['eye'] + 0.3, 0.04)
    m.add(stab(CHORD['Em'][2], 0.5), W('b20', 'eye', 0, 0.0), 0.05); m.add(glass(hz(83), 3.5), W('b20', 'plate', 0, 0.0), 0.035)
    m.add(celesta(hz(71), 2.5), E('b21', 0.1), 0.04)
    # ---- act 3: the biggest eyes (celesta, slow), the trembling (strings), the whale (big, slow chords), the Essex
    waltz(m, S('c1', -0.2), S('c4', -0.3), 0.55, 0.035, mel=DEEP, chords=DEEP_CH, inst=celesta, chord_inst=None, pad=0.6, button=False, bright=1000)
    m.add(stab(CHORD['B7'][2], 0.4), W('c4', 'scared', 0, 0.0), 0.05)
    pad(m, S('c5', -0.1), ['Em', 'Am', 'B7', 'Em'], max(1.0, (S('c7') - S('c5', -0.1)) / 4), 0.05, bright=900, trem=0.5)
    m.add(stab(CHORD['Em'][2], 0.4), W('c7', 'what', 0, 0.0), 0.05)
    drone(m, W('c8', 'tall', 0, -0.3), S('c9', -0.1), 0.09, notes_=(24, 31, 36))
    m.add(strings([hz(q) for q in (36, 43, 48, 55, 64)], 5.0, att=0.4, rel=2.5, bright=700), W('c9', 'sperm', 0, -0.1), 0.15)   # the whale
    m.add(tuba(hz(24), 2.0), W('c9', 'sperm', 0, -0.1), 0.12)
    pad(m, S('c10', -0.2), ['C', 'G', 'Am', 'Em', 'F', 'C', 'G', 'C'], max(1.0, (S('c13') - S('c10', -0.2)) / 8), 0.05, bright=900, oct_=-12)
    notes(m, S('c10', 0.3), [(60, 2), (67, 1), (72, 3), (71, 1), (67, 1), (64, 4)], 0.45, pluck_bass, 0.08, oct_=-12)
    womp(m, E('c13', 0.1), 0.08)
    fills(m, S('c14', -0.1), S('c15', -0.1), ['Am', 'Em', 'F', 'C'], 0.05, bright=900)
    pulse(m, S('c15', 0.0), S('c17', -0.2), 0.7, 0.07, seq=(36, 36, 43, 36))
    waltz(old, S('c17', -0.2), E('c17', 0.2), 0.5, 0.04, mel=DEEP, chords=DEEP_CH, inst=music_box, oct_=12, chord_inst=None, pad=0.6, button=False)
    m.add(stab(CHORD['Em'][2], 0.4), S('c18', -0.05), 0.06)
    pulse(m, S('c19', 0.0), E('c19', -0.4), 0.45, 0.07, seq=(40, 40, 47, 40))
    m.add(roll(1.6, 0.03, 0.6), E('c19', -1.9), 0.05)
    m.add(stab(CHORD['B7'][2] + (75,), 0.8), E('c19', -0.3), 0.07); m.add(crash(2.0), E('c19', -0.3), 0.04)
    # ---- act 4: the whale stops (a low hold), it is ASLEEP (the tune on a music box, a lullaby), the squid slips away,
    # the itch (plucks climbing), silence, the sneeze; the click, the blow, Haldor soaked; the tail; the sunset; the fish
    drone(m, S('d1', -0.1), S('d3', 0.0), 0.08, notes_=(31, 36, 43))
    m.add(stab(CHORD['Am'][2], 0.3), E('d3', 0.05), 0.04)
    waltz(m, S('d4', -0.15), S('d9', -0.2), 0.62, 0.035, mel=STILL, chords=STILL_CH, inst=music_box, oct_=12, chord_inst=None, bass=None,
          pad=0.5, button=False, bright=1000)
    m.add(slide([(0, 700), (1.4, 200)], 1.5), W('d8', 'down', 0, 0.0), 0.025)
    itch = W('d9', 'itch', 0, 0.0)
    notes(m, itch, [(67, 1), (69, 1), (71, 1), (72, 1)], 0.35, pluck, 0.04)
    for i in range(2): m.add(strings([hz(74 + 2 * i), hz(79 + 2 * i)], 0.9, att=0.3, rel=0.2, bright=1600), W('d10', 'held', i, 0.0), 0.04)
    m.add(strings([hz(78), hz(83)], max(0.3, BT['sneeze'] - W('d10', 'then', 0, 0.0)), att=0.2, rel=0.05, bright=1800), W('d10', 'then', 0, 0.0), 0.05)
    m.add(stab(CHORD['Em'][2], 0.5), W('d11', 'looked', 0, 0.0), 0.05)
    pulse(m, S('d12', 0.2), S('d13', -0.2), 0.75, 0.05, seq=(40, 47, 40, 52))
    uhoh(m, W1('d13', 'nothing', 0, 0.05), 0.08)
    waltz(m, S('d14', -0.2), S('d15', -0.2), 0.34, 0.028, mel=STILL, chords=STILL_CH, inst=xylo, chord_inst=pluck, button=False)
    m.add(stab(CHORD['G'][2], 0.25), W('d15', 'haldor', 0, 0.0), 0.06); m.add(tuba(hz(43), 0.25), W('d15', 'haldor', 0, 0.0), 0.1)
    m.add(stab(CHORD['G'][2], 0.25), W('d15', 'haldor', 0, 0.3), 0.06); m.add(tuba(hz(38), 0.5), W('d15', 'haldor', 0, 0.3), 0.1)
    sad_trombone(m, E('d16', 0.15), 0.06)
    end = waltz(m, S('d17', -0.2), S('d18', -0.2), 0.46, 0.045, mel=STILL, chords=STILL_CH, inst=celesta, chord_inst=pluck, pad=0.8, button=False, bright=1500)
    waltz(m, S('d18', -0.2), S('d21', -0.3), 0.46, 0.045, mel=STILL, chords=STILL_CH, inst=reed, chord_inst=pluck, pad=0.8, mel_gain=0.65,
          button=True, bright=1600, start_bar=8)
    tada(m, W('d19', 'fish', 1, 0.05), 0.05, chord='G')
    notes(m, E('d20', 0.05), [(79, 1), (83, 1), (86, 2)], 0.14, xylo, 0.04)
    waltz(old, S('d21', -0.2), S('d22', -0.2), 0.5, 0.04, mel=DEEP, chords=DEEP_CH, inst=music_box, oct_=12, chord_inst=None, pad=0.6, button=False)
    waltz(m, S('d22', -0.2), DUR - 1.8, 0.46, 0.045, mel=STILL, chords=STILL_CH, inst=celesta, chord_inst=pluck, pad=0.8, button=True, bright=1600)
    return m.x + lp(old.x, 2600)


# ------------------------------------------------------------------ sound effects (all single, still, centred)
def sweep(f0, f1, dur, decay=8.0):
    n = int(dur * SR); t = t_axis(n)
    return np.sin(2 * np.pi * np.cumsum(np.interp(t, [0, dur], [f0, f1])) / SR) * np.exp(-t * decay) * np.clip(t / 0.003, 0, 1)


def plop():  # the hook and sinker going in
    n = int(0.5 * SR); t = t_axis(n)
    return lay(sweep(900, 260, 0.14, 18), (bp(noise(n), 400, 2500) * np.exp(-t * 14) * 0.25, 0.02))


def luff():  # the sails flapping once and falling slack (soft canvas, no wind noise)
    return lay(paper(0.35) * 0.8, (paper(0.3) * 0.55, 0.4), (paper(0.45) * 0.35, 0.85), (thump(95, 0.3) * 0.3, 1.1))


def snap():  # the line bitten through: a crack and a twang
    n = int(0.6 * SR); t = t_axis(n)
    tw = np.sin(2 * np.pi * np.cumsum(260 * (1 + 0.04 * np.sin(2 * np.pi * 22 * t))) / SR) * np.exp(-t * 7)
    return lay(bp(noise(n), 1500, 8000) * np.exp(-t * 60) * 1.2, tw * 0.35)


def rumble(dur=3.0):  # something big moving far below: felt more than heard
    n = int(dur * SR)
    return lp(brown(n), 110) * env(n, [(0, 0), (dur * 0.5, 1), (dur, 0)])


def squelch():  # a wet sucker: a low blorp and a little suck
    n = int(0.45 * SR); t = t_axis(n)
    wet = bp(noise(n), 300, 1600) * np.exp(-t * 10) * (0.6 + 0.4 * np.sin(2 * np.pi * 31 * t))
    return lay(sweep(220, 85, 0.4, 6) * 0.7, wet * 0.5)


def bubbles(count=6):  # a few bubbles rising from the eye
    parts = []
    for i in range(count):
        f = 380 + 120 * i + 60 * rng.random(); parts.append((sweep(f, f * 1.6, 0.07, 30) * (0.5 + 0.5 * rng.random()), i * 0.13 + 0.05 * rng.random()))
    return lay(*parts)


def blow(dur=1.8):  # a whale breathing out: a soft, low exhale (no hiss sweep)
    n = int(dur * SR); t = t_axis(n)
    x = lp(pink(n), 900) + bp(noise(n), 900, 2600) * 0.12
    return x * env(n, [(0, 0), (0.12, 1), (0.5, 0.8), (dur, 0)])


def sneeze():  # "louder than a cannon": a sharp CHOO and a cannon's low boom under it
    n = int(0.3 * SR); t = t_axis(n)
    choo = bp(noise(n), 900, 4500) * np.exp(-t * 13) * np.clip(t / 0.004, 0, 1)
    return lay(choo, (boom(2.5, 40) * 1.1, 0.01))


def click():  # the sperm whale's click: one hard knock you feel in the deck
    return lay(knock(900), thump(55, 0.4) * 0.8, (thump(48, 0.5) * 0.4, 0.02))


def drips(dur=2.4, count=12):  # water dripping off Haldor
    parts = []
    for i in range(count):
        f = 1400 + 900 * rng.random(); parts.append((sweep(f, f * 1.3, 0.04, 70) * (0.4 + 0.6 * rng.random()), dur * (i / count) + 0.1 * rng.random()))
    return lay(*parts)


def flop():  # a fish slapping on the deck
    return lay(thump(180, 0.15), paper(0.08) * 0.5, (thump(170, 0.12) * 0.6, 0.22), (paper(0.06) * 0.3, 0.22))


SND = {'sail_luff': luff, 'plop': plop,
       'creak_s': lambda: creak(0.9, 18, 35, 360), 'creak_l': lambda: lay(creak(2.2, 10, 22, 240), groan(2.2, 60, 45) * 0.2),
       'rope': lambda: lay(creak(0.8, 30, 50, 500) * 0.6, bp(noise(int(0.7 * SR)), 1200, 4000) * 0.08),
       'snap': snap, 'thud': lambda: lay(thump(85, 0.45), (thump(130, 0.3) * 0.6, 0.08)),
       'rumble': rumble, 'splash_big': lambda: splash(1.6), 'squelch': squelch, 'squish': lambda: squelch()[:int(0.3 * SR)] * 0.8,
       'splash_s': lambda: splash(0.9)[:int(1.2 * SR)], 'cheer': lambda: cheer(2.0), 'bubble': bubbles,
       'blow': blow, 'boom': sneeze, 'click': click, 'drips': drips, 'flop': flop}


# ------------------------------------------------------------------ ambience: steady and low, nothing that rolls or moves
def pictures():  # the cutaways (no sea under them); the sepia ones get a faint record crackle
    return [(W('o3', 'find', 0, -0.2), S('a1', -0.4), 0), (W('a2', 'over', 0, -0.2), S('a3', -0.1), 0),
            (S('a7', -0.1), S('a9', -0.15), 1), (S('a12', -0.1), W('a12', 'some', 0, -0.2), 1),
            (S('a20', -0.1), W('a20', 'then', 0, -0.15), 0), (S('b3', -0.1), S('b7', -0.15), 0), (S('b8', -0.1), S('b9', -0.15), 0),
            (S('b10', -0.1), S('b13', -0.1), 1), (S('b13', -0.1), S('b15', -0.15), 0), (S('c2', -0.1), S('c4', -0.15), 0),
            (S('c5', -0.1), S('c7', -0.15), 0), (S('c11', -0.1), S('c13', -0.15), 0), (S('c17', -0.1), S('c18', -0.15), 1),
            (S('d5', -0.1), S('d7', -0.15), 0), (W('d8', 'let', 0, -0.2), S('d9', -0.1), 0), (S('d12', -0.1), S('d13', -0.1), 0),
            (S('d21', -0.1), S('d22', -0.15), 1)]


def fx():
    a = Bus()
    for t, name, db in EV['SFX']:
        a.add(norm(SND[name]()), t, 0.3 * 10 ** (db / 20))
    calm0, wind1 = W('a3', 'stopped', 0, 0.0), W('d18', 'wind', 0, 0.0)
    pics = sorted(pictures()); t = 0.0; spans = []
    for p0, p1, old in pics:
        if p0 - t > 0.3: spans.append((t, p0, 0))
        spans.append((p0, p1, 1 + old)); t = max(t, p1)
    spans.append((t, DUR, 0))
    for t0, t1, kind in spans:
        if t1 - t0 < 0.3: continue
        if kind == 2: a.add(crackle(t1 - t0, 30, 900, 6000), t0, 0.008)
        if kind: continue
        a.add(still_water(t1 - t0), t0, 0.026)
        for w0, w1 in ((t0, min(t1, calm0)), (max(t0, wind1), t1)):         # the breeze: only before the calm and after it comes back
            if w1 - w0 > 0.5: a.add(still_wind(w1 - w0), w0, 0.016)
        if calm0 < t0 < wind1: scatter(a, t0, t1, 11.0, lambda: creak(0.8, 16, 28, 300), 0.006)   # the still ship, now and then
    return a.x


# ------------------------------------------------------------------ mix (as Ep9: voices on top, the bed ducked 11 dB under them)
if __name__ == '__main__':
    if CFG.get('estimate') and '--estimate' not in sys.argv:
        sys.exit('build/ep10/timeline.json is an estimate: run ep10_timing.py on the takes first (or pass --estimate to test)')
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
