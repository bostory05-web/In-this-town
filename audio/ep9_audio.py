#!/usr/bin/env python3
"""LOST LEGENDS Ep. 009 soundtrack: "What If the Sea Froze Overnight?"
Every cue sits on the voice timeline (build/ep9/timeline.json, audio/ep9_timing.py) and on the beats and sound
effects in film/js/ep9/events.js, the same numbers the picture uses, so music and effects land on the action.

Voices (LOCKED, audio/voices/cast.json): the narrator, Finn, Captain Crane and Bosun Haldor are the voicebank takes,
trimmed and levelled by ep9_timing.py (build/ep9/aud), dry and close: no room, no panning.

The sound is CALM (Dec 2026: Ep8's sea bed, a swell every few seconds and a lap moving left and right, made the
viewer feel sick). So: no swell or lap loops, nothing that moves between left and right, no whooshes at all. Outside
there is one steady, low wind; water only under the shots that show open water, as a soft even wash; single
sounds (ice pings, hooves, creaks) sit still in the middle.

The music: "Frost Waltz" (D major, 3/4, written for this episode) on celesta and pizzicato for the cold, on an
accordion for the fishing village, on strings when the ship is free; tiptoe pizzicato for the facts; an old music
box with record crackle for the sepia history (London 1814, the Endurance, Sweden 1658, the Dutch fleet 1795, with a
fife and drum for the armies); a polka for "sallying ship"; a sad trombone for "next spring"; silence for the ice
groan, then a crash on the crack and the waltz again on the open water.
Usage: voicebank say/report && cbenv python audio/ep9_timing.py && python3 audio/ep9_audio.py"""
import json, os, subprocess, sys
os.environ['EP'] = '9'
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
import build_audio as B
from build_audio import (SR, N, DUR, CFG, BUILD, ROOT, Bus, rng, t_axis, lp, hp, bp, noise, pink, brown, env, norm,
                         strings, celesta, boom, creak, thump, paper, saw_voice)
from ep5_audio import hz, glass, crackle, crunch, ice_ping, groan, tinkle
from ep7_audio import pluck, pluck_bass, splash, knock, scrape, cheer, murmur, deck_step
from ep8_audio import (reed, stab, tuba, whistle, xylo, bone, kick, snare, roll, crash, slide, CHORD, band, notes, tada,
                       sad_trombone, lay, voices, write)

LINES = {L['id']: L for L in CFG['lines']}
def S(i, o=0.0): return LINES[i]['at'] + o
def E(i, o=0.0): return LINES[i]['at'] + LINES[i]['dur'] + o

EV = json.loads(subprocess.run(['node', '-e', "import('./film/js/ep9/events.js').then(m => console.log(JSON.stringify("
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
CHORD.update({'D': (38, 45, (62, 66, 69)), 'A7': (33, 40, (61, 64, 67)), 'G': (43, 38, (62, 67, 71)), 'Bm': (35, 42, (62, 66, 71)),
              'Em': (40, 35, (64, 67, 71)), 'Dm': (38, 45, (62, 65, 69)), 'Gm': (43, 38, (62, 67, 70)), 'Bb': (34, 41, (62, 65, 70))})
# "Frost Waltz" (crotchets, 3 a bar): A over D A7 G D Bm Em A7 D, B over G D Em A7 D G A7 D
FROST = [(66, 1), (69, 1), (74, 1), (73, 2), (69, 1), (71, 1), (74, 1), (79, 1), (78, 2), (74, 1),
         (74, 1), (71, 1), (66, 1), (67, 2), (71, 1), (69, 1), (67, 1), (64, 1), (66, 3),
         (71, 1), (74, 1), (79, 1), (78, 2), (74, 1), (76, 1), (71, 1), (67, 1), (69, 2), (73, 1),
         (74, 1), (78, 1), (81, 1), (79, 2), (76, 1), (73, 1), (76, 1), (73, 1), (74, 3)]
FROST_CH = ['D', 'A7', 'G', 'D', 'Bm', 'Em', 'A7', 'D', 'G', 'D', 'Em', 'A7', 'D', 'G', 'A7', 'D']
FROST_MIN = [(k - 4 if k % 12 in (6, 11) else k, l) for k, l in FROST[:19]]          # the A part darkened (D minor colour)
FROST_MIN_CH = ['Dm', 'A7', 'Gm', 'Dm', 'Bb', 'Gm', 'A7', 'Dm']
# the sallying polka (quavers, 4 a bar): D A7 D A7 D G A7 D
POLKA = [(69, 1), (66, 1), (69, 1), (74, 1), (73, 1), (69, 1), (64, 2), (66, 1), (62, 1), (66, 1), (69, 1), (67, 1), (64, 1), (61, 2),
         (69, 1), (66, 1), (69, 1), (74, 1), (71, 1), (74, 1), (79, 2), (76, 1), (73, 1), (69, 2), (74, 4)]
POLKA_CH = ['D', 'A7', 'D', 'A7', 'D', 'G', 'A7', 'D']
# the armies' fife tune (quavers, 8 a bar): Dm A7 Dm A7
MARCH = [(62, 2), (62, 1), (64, 1), (65, 2), (62, 2), (69, 2), (67, 1), (65, 1), (64, 4), (65, 2), (65, 1), (67, 1), (69, 2), (65, 2),
         (64, 2), (61, 2), (62, 4)]
MARCH_CH = ['Dm', 'A7', 'Dm', 'A7']


def waltz(m, t0, t1, beat, gain, mel=FROST, chords=FROST_CH, inst=celesta, bass=pluck_bass, chord_inst=pluck, pad=0.0,
          mel_gain=1.0, oct_=0, start_bar=0, button=True, bright=1300):
    """oom-pah-pah: the bass on 1 (root, then fifth), two soft chords on 2 and 3, the tune on top; whole bars until t1."""
    ev, u = [], 0
    for k, l in mel: ev.append((k, u, l)); u += l
    loop = u; nb = max(0, int((t1 - t0 + 1e-6) // (3 * beat)))
    for j in range(nb):
        k = j + start_bar; tb = t0 + j * 3 * beat; root, fifth, tri = CHORD[chords[k % len(chords)]]
        if bass: m.add(bass(hz(root if j % 2 == 0 else fifth), beat * 2.5), tb, gain * 1.5)
        if chord_inst:
            for b in (1, 2): m.add(sum(chord_inst(hz(q), beat * 0.9) for q in tri) / 3, tb + b * beat, gain * 0.7)
        if pad: m.add(strings([hz(root + 12)] + [hz(q) for q in tri], 3 * beat + 0.9, att=min(0.6, beat), rel=0.9, bright=bright), tb, gain * pad)
        u0 = (k * 3) % loop
        for note, uu, l in ev:
            if note and u0 <= uu < u0 + 3:
                m.add(inst(hz(note + oct_), max(0.35, l * beat * 1.5)), tb + (uu - u0) * beat, gain * mel_gain)
    end = t0 + nb * 3 * beat
    if button and nb:
        root, _, tri = CHORD[chords[0]]
        m.add(inst(hz(tri[0] + 12 + oct_), 2.5), end, gain * mel_gain)
        if bass: m.add(bass(hz(root), 1.5), end, gain * 1.5)
        if pad: m.add(strings([hz(root + 12)] + [hz(q) for q in tri], 2.4, att=0.05, rel=1.8, bright=bright), end, gain * pad)
    return end


def pad(m, t0, chords, beat, gain, bright=1100, oct_=0, trem=0.0):  # a string pad, one chord a beat
    for i, c in enumerate(chords):
        root, _, tri = CHORD[c]
        m.add(strings([hz(root + 12 + oct_)] + [hz(q + oct_) for q in tri], beat + 1.4, att=min(1.4, beat * 0.45), rel=1.4, bright=bright, trem=trem),
              t0 + i * beat, gain)


def fills(m, t0, t1, chords, gain, bright=1100, oct_=0):  # the pad spread evenly over a span
    if t1 - t0 > 0.6: pad(m, t0, chords, (t1 - t0) / len(chords), gain, bright, oct_)


def sparkle(m, t0, t1, rate=1.5, gain=0.02, notes=(74, 76, 78, 81, 83, 86, 88, 90, 93)):  # frost glints (near the middle, not panned about)
    t = t0
    while t < t1:
        m.add(celesta(hz(notes[rng.integers(len(notes))]), 2.5), t, gain * (0.5 + rng.random()), pan=0.15 * (rng.random() - 0.5))
        t += rng.exponential(1 / rate)


def music_box(f, dur=1.5):  # a small comb: celesta, a little brighter and drier
    return lay(celesta(f, dur) * 0.8, celesta(f * 2, dur * 0.5) * 0.12)


def uhoh(m, t, gain=0.12):  # two low plucks going down
    m.add(pluck_bass(hz(38), 0.6), t, gain); m.add(pluck_bass(hz(37), 1.0), t + 0.3, gain)


def womp(m, t, gain=0.1):  # a soft tuba "womp womp"
    m.add(tuba(hz(34), 0.4), t, gain); m.add(tuba(hz(33), 0.8), t + 0.42, gain)


def pulse(m, t0, t1, step, gain, seq=(38, 38, 45, 38)):  # a quiet low heartbeat-like ostinato (tension, never fast)
    t, k = t0, 0
    while t < t1 - 0.2: m.add(pluck_bass(hz(seq[k % len(seq)]), step * 1.6), t, gain); t += step; k += 1


def score():
    m, old = Bus(), Bus()      # old: the sepia cutaways, low-passed like an old record at the end
    # ---- cold open: wonder (strings and glass), Finn's shout, then the waltz on tiptoe; a fife for the army, a pluck for the hat
    pad(m, 0.0, ['D', 'G', 'D'], max(1.0, S('o2', -0.1) / 3), 0.07, bright=1500)
    for k, (q, d) in enumerate(((81, 0.4), (86, 1.6), (78, 3.2), (85, 4.8), (86, 6.4))): m.add(glass(hz(q), 3.0), d, 0.035)
    sparkle(m, 0.3, S('o2', -0.3), rate=1.2, gain=0.018)
    m.add(stab(CHORD['A7'][2], 0.3), S('o2', -0.05), 0.06)
    waltz(m, S('o3', -0.1), W('o3', 'army', 0, -0.3), 0.4, 0.045, inst=music_box, oct_=12, button=False)
    band(old, W('o3', 'army', 0, -0.25), W('o3', 'watch', 0, -0.2), 0.16, 0.05, mel=MARCH, chords=MARCH_CH, insts=(whistle,), bar=8,
         stabs=False, drums=True, button=False, oct_=12, bass_inst=tuba)
    notes(m, W('o3', 'watch', 0, -0.1), [(74, 1), (78, 1), (81, 1), (0, 1), (79, 1), (78, 1), (76, 2)], 0.2, xylo, 0.05)
    m.add(pluck(hz(74), 0.6), W1('o3', 'hat', 0, 0.05), 0.06); m.add(pluck(hz(62), 0.9), W1('o3', 'hat', 0, 0.3), 0.06)
    # ---- act 1: a quiet bay at dusk (the waltz, slow and warm), Haldor's bad feeling
    waltz(m, S('a1', -0.3), W('a3', 'except', 0, -0.1), 0.5, 0.045, pad=0.8, button=True)
    uhoh(m, W('a3', 'except', 0, 0.35), 0.1)
    fills(m, S('a4', -0.1), S('a6', -0.4), ['Dm', 'Bb', 'Gm', 'A7'], 0.05, bright=900)
    # the night: a music-box lullaby in the hammock, then the sea changes (glass and celesta, slow strings)
    waltz(m, S('a6', -0.1), W('a6', 'while', 0, -0.2), 0.62, 0.03, inst=music_box, oct_=12, chord_inst=None, bass=None, button=False)
    fills(m, W('a6', 'while', 0, -0.2), S('a9', -0.2), ['Bm', 'G', 'Em', 'A7', 'Bm', 'G'], 0.05, bright=1000)
    t = W('a6', 'while', 0, 0.3)
    while t < S('a9', -0.5): m.add(glass(hz([74, 78, 81, 83, 86][int(t * 7) % 5]), 3.0), t, 0.02); t += 1.7
    sparkle(m, S('a8', 0.3), S('a9', -0.3), rate=1.5, gain=0.015)
    pad(m, S('a9', -0.2), ['D', 'A', 'D'], max(1.0, (S('a10') - S('a9', -0.2)) / 3), 0.07, bright=1800)       # dawn: frozen
    m.add(glass(hz(86), 3.5), W('a9', 'frozen', 0, 0.0), 0.04)
    # morning: Finn's shout, the captain's "impossible", the "almost"
    notes(m, S('a10', 0.05), [(62, 1), (66, 1), (69, 1), (74, 2)], 0.12, xylo, 0.05)
    m.add(stab(CHORD['Dm'][2], 0.4), W('a11', 'impossible', 0, -0.02), 0.06); m.add(pluck_bass(hz(38), 1.0), W('a11', 'impossible', 0, -0.02), 0.12)
    m.add(xylo(hz(81), 0.6), W1('a12', 'almost', 0, 0.02), 0.04); m.add(xylo(hz(79), 0.8), W1('a12', 'right', 0, 0.05), 0.04)
    # the facts: tiptoe pizzicato, xylophone tune, soft
    end = waltz(m, S('a13', -0.2), S('a16', -0.4), 0.36, 0.03, inst=xylo, chord_inst=pluck, button=True)
    m.add(glass(hz(81), 3.0), W1('a15', 'can', 0, 0.05), 0.04)
    uhoh(m, E('a17', 0.05), 0.08)
    womp(m, E('a18', 0.1), 0.09)                                       # "every job nobody else wants"
    # the ice test: careful, a slow pulse under a cold pad; nothing on the taps; a held note for the step
    fills(m, S('a19', -0.2), BT['step'], ['Dm', 'Bb', 'Gm', 'A7', 'Dm', 'A7'], 0.04, bright=900)
    pulse(m, S('a19', 0.3), BT['taps'][0] - 0.3, 1.1, 0.06)
    m.add(glass(hz(81), 4.0), BT['step'], 0.04)
    tada(m, W('a21', 'holding', 0, 0.0), 0.06, chord='D')
    # the worst ice skaters in the world: the waltz on the accordion, bright
    waltz(m, E('a21', 0.1), S('a25', -0.5), 0.34, 0.045, inst=reed, chord_inst=pluck, mel_gain=0.7, button=True)
    m.add(slide([(0, 1400), (0.6, 600)], 0.7), BT['slide'] + 0.2, 0.03)
    # London, 1814 (sepia): the frost fair on a music box and an old accordion
    waltz(old, S('a25', -0.3), E('a26', 0.2), 0.4, 0.045, inst=music_box, oct_=12, chord_inst=reed, mel_gain=1.0, button=True)
    m.add(xylo(hz(86), 0.5), E('a27', 0.05), 0.04)
    # the sound under the ice: music stops, a low drone, then tension for the hull
    m.add(strings([hz(26), hz(33), hz(38)], E('a30', 0.6) - W('a28', 'sound', 0, -0.2), att=1.5, rel=1.0, bright=300), W('a28', 'sound', 0, -0.2), 0.12)
    m.add(stab(CHORD['Dm'][2], 0.5), W('a30', 'squeezing', 0, 0.0), 0.05)
    # ---- act 2: the squeeze (low pads, booms on the crashes), the Endurance in sepia, the saws, a long night
    fills(m, S('b1', -0.2), S('b3', -0.3), ['Dm', 'Bb', 'Gm', 'A7', 'Dm', 'Bb'], 0.05, bright=800)
    m.add(boom(3.0, 40), W('b1', 'crash', 0, 0.0), 0.12); m.add(boom(3.0, 36), W('b2', 'taller', 0, 0.0), 0.08)
    waltz(old, S('b3', -0.2), W('b5', 'then', 0, -0.2), 0.55, 0.04, mel=FROST_MIN, chords=FROST_MIN_CH, inst=music_box, oct_=12, chord_inst=None, pad=0.6, button=False)
    old.add(boom(3.0, 36), W('b4', 'sank', 0, 0.0), 0.12)
    pad(m, W('b5', 'then', 0, -0.2), ['D', 'G', 'D'], max(1.0, (S('b6') - W('b5', 'then', 0, -0.2)) / 3), 0.06, bright=1500)
    m.add(glass(hz(86), 3.0), W('b5', 'found', 0, 0.0), 0.035)
    m.add(stab(CHORD['D'][2], 0.6), W('b7', 'cutting', 0, 0.0), 0.06); m.add(kick(), W('b7', 'cutting', 0, 0.0), 0.05)
    # the saws: a light working pizzicato polka (stops for the gunpowder and for Shackleton's men)
    band(m, S('b8', -0.1), BT['powder'] - 0.3, 0.2, 0.03, mel=POLKA, chords=POLKA_CH, insts=(xylo,), bass_inst=lambda f, d: pluck(f * 2, 0.4), stabs=False, button=False)
    m.add(slide([(0, 500), (0.35, 1300)], 0.4), BT['powder'] + 0.05, 0.03)
    waltz(old, S('b9', -0.2), E('b9', 0.2), 0.5, 0.035, mel=FROST_MIN, chords=FROST_MIN_CH, inst=music_box, oct_=12, chord_inst=None, button=False)
    band(m, S('b10', -0.1), E('b11', 0.05), 0.2, 0.03, mel=POLKA, chords=POLKA_CH, insts=(xylo,), bass_inst=lambda f, d: pluck(f * 2, 0.4), stabs=False, button=False)
    sad_trombone(m, E('b11', 0.15), 0.07)
    fills(m, S('b12', -0.2), S('b13', -0.2), ['Dm', 'Bb', 'Gm', 'A7'], 0.04)
    waltz(m, S('b13', -0.2), BT['lie'] - 0.1, 0.55, 0.04, pad=0.8, chord_inst=None, button=False)          # sunset
    notes(m, E('b14', 0.05), [(74, 1), (79, 1), (83, 2)], 0.14, xylo, 0.04)
    m.add(strings([hz(38), hz(45), hz(50)], E('b15', 0.3) - S('b15', -0.2), att=1.0, rel=1.0, bright=350), S('b15', -0.2), 0.08)   # the night
    pad(m, S('b16', -0.2), ['D', 'G', 'D'], max(1.0, (S('b17') - S('b16', -0.2)) / 3), 0.06, bright=1600)                       # sunrise
    # riders far out: a quiet pulse that builds, then Finn's shout
    pulse(m, S('b17', 0.2), S('b18', -0.1), 0.6, 0.07)
    m.add(roll(S('b18') - W('b17', 'heading', 0, 0.0), 0.04, 0.4), W('b17', 'heading', 0, 0.0), 0.05)
    m.add(stab(CHORD['Dm'][2], 0.5), S('b18', -0.05), 0.07)
    # ---- act 3: armies on frozen seas (fife and drum, sepia), a fleet caught by horsemen, the village comes to help
    fills(m, S('c1', -0.1), S('c3', -0.3), ['Dm', 'A7', 'Dm'], 0.05, bright=900)
    pulse(m, S('c2', 0.1), S('c3', -0.3), 0.6, 0.06)
    band(old, W('c3', 'sixteen', 0, -0.2), BT['fell'] - 0.2, 0.16, 0.045, mel=MARCH, chords=MARCH_CH, insts=(whistle,), bar=8, stabs=False, drums=True,
         button=False, oct_=12, bass_inst=tuba)
    band(old, W('c4', 'denmark', 0, -0.2), E('c4', 0.2), 0.16, 0.045, mel=MARCH, chords=MARCH_CH, insts=(whistle,), bar=8, stabs=False, drums=True,
         button=True, oct_=12, bass_inst=tuba, start_bar=2)
    womp(m, E('c5', 0.05), 0.08)
    notes(m, S('c6', 0.1), [(74, 1), (77, 1), (81, 2)], 0.25, celesta, 0.05)
    band(old, W('c7', 'seventeen', 0, -0.2), S('c9', -0.2), 0.15, 0.04, mel=MARCH, chords=MARCH_CH, insts=(whistle,), bar=8, stabs=False, drums=True,
         button=True, oct_=12, bass_inst=tuba)
    m.add(pluck(hz(69), 0.5), E('c9', 0.05), 0.05); m.add(pluck(hz(62), 0.8), E('c9', 0.3), 0.05)
    m.add(stab(CHORD['D'][2], 0.5), W('c10', 'swords', 0, 0.0), 0.06); m.add(stab(CHORD['G'][2], 0.6), W('c10', 'hat', 0, 0.0), 0.06)
    notes(m, S('c11', 0.4), [(50, 1), (49, 1), (48, 1), (47, 3)], 0.3, pluck_bass, 0.09)                 # into the barrel
    pulse(m, S('c12', -0.1), BT['jump'], 0.55, 0.06)
    m.add(strings([hz(q) for q in (50, 57, 62, 66, 69)], 3.5, att=0.8, rel=2.0, bright=1600), W('c13', 'warm', 0, -0.4), 0.14)
    # the village: the waltz on the accordion, gentle
    waltz(m, S('c14', -0.1), E('c17', 0.2), 0.45, 0.04, inst=reed, chord_inst=pluck, mel_gain=0.6, pad=0.5, button=True)
    # the walk along the line: tiptoe; she stops; the pop
    notes(m, BT['walk'], [(62, 1), (0, 1), (66, 1), (0, 1), (69, 1), (0, 1), (68, 1), (0, 1), (67, 1), (0, 1), (66, 1), (0, 1)] * 2,
          (BT['halt'] - BT['walk']) / 24, pluck, 0.04)
    m.add(strings([hz(57), hz(62), hz(64)], 2.8, att=0.3, rel=0.5, bright=1200), BT['halt'], 0.08)
    # ---- act 4: Mum. The plan, sallying ship (a polka), the groan, the crack, free; the bow and the hat
    notes(m, E('d1', 0.05), [(79, 1), (76, 1), (72, 2)], 0.16, xylo, 0.045)
    m.add(stab(CHORD['Dm'][2], 0.5), W('d2', 'fisherman', 0, 0.0), 0.06); m.add(pluck_bass(hz(38), 1.0), W('d2', 'fisherman', 0, 0.0), 0.1)
    m.add(pluck(hz(74), 0.5), E('d3', 0.05), 0.04); m.add(pluck(hz(73), 0.7), E('d3', 0.3), 0.04)
    m.add(stab(CHORD['D'][2], 0.4), W('d4', 'first', 0, 0.0), 0.06); m.add(kick(), W('d4', 'first', 0, 0.0), 0.05)
    end = band(m, S('d5', -0.1), BT['groan2'] - 0.4, 0.2, 0.05, mel=POLKA, chords=POLKA_CH, insts=(reed, xylo), drums=False, button=False, mel_gain=0.8)
    m.add(strings([hz(26), hz(33)], BT['crack'] - BT['groan2'] + 0.2, att=0.6, rel=0.2, bright=250), BT['groan2'], 0.12)   # silence but a low hold
    m.add(crash(2.4), BT['crack'], 0.07); m.add(boom(4.0, 38), BT['crack'], 0.16)
    m.add(roll(BT['open'] - BT['split'], 0.05, 0.7), BT['split'], 0.06)
    waltz(m, BT['open'], E('d11', 0.2), 0.42, 0.055, inst=reed, chord_inst=pluck, pad=0.9, mel_gain=0.7, button=True, bright=1700)
    tada(m, W('d11', 'free', 0, 0.05), 0.06, chord='D')
    waltz(m, S('d12', -0.2), BT['bite'] - 1.2, 0.55, 0.035, inst=celesta, chord_inst=None, pad=0.6, button=False)
    uhoh(m, W('d13', 'mistake', 0, 0.2), 0.09)
    m.add(slide([(0, 1200), (0.5, 450)], 0.6), BT['bite'] + 0.15, 0.035)
    for i in range(3): m.add(tuba(hz(41 - i), 0.25), W('d14', 'no', i, 0.0), 0.07)
    # free at last: the whole waltz, strings and celesta, to the end
    end = waltz(m, S('d15', -0.2), S('d17', -0.3), 0.48, 0.05, inst=celesta, chord_inst=pluck, pad=0.9, button=False, bright=1600)
    m.add(xylo(hz(86), 0.8), W('d16', 'happy', 0, 0.0), 0.04); m.add(xylo(hz(90), 0.8), W('d16', 'horse', 0, 0.0), 0.04)
    waltz(m, end, S('d18', -0.2), 0.48, 0.035, inst=music_box, oct_=12, chord_inst=None, pad=0.7, button=False, start_bar=4)
    waltz(m, S('d18', -0.2), DUR - 1.8, 0.46, 0.05, inst=reed, chord_inst=pluck, pad=0.8, mel_gain=0.65, button=True)
    return m.x + lp(old.x, 2600)


# ------------------------------------------------------------------ sound effects (all single, still, centred)
def hoof(f=800):  # a hoof on hard snow-covered ice: a hollow knock and a little crunch
    return lay(knock(f) * 0.7, crunch(0.15) * 0.5)


def hooves(dur, horses=6, rate=2.3, far=0.0):  # a group of horses trotting (four feet each, never in step)
    n = int(dur * SR); x = np.zeros(n)
    for h in range(horses):
        f0 = 450 + 450 * rng.random(); t = rng.random() / rate
        while t < dur - 0.4:
            for k, d in enumerate((0.0, 0.11, 0.23, 0.33)):
                s = hoof(f0 * (1 + 0.08 * k)); i = int((t + d + 0.012 * rng.random()) * SR)
                if i + len(s) < n: x[i:i + len(s)] += s * (0.6 + 0.4 * rng.random())
            t += 1 / rate
    x = lp(x, 4500 - 3000 * far)
    return x * env(n, [(0, 0), (min(1.2, dur * 0.35), 1), (dur - 0.5, 1), (dur, 0)])


def snort():
    n = int(0.45 * SR); t = t_axis(n)
    return lp(noise(n), 1300) * (np.exp(-t * 9) + 0.5 * np.exp(-((t - 0.18) * 18) ** 2)) * np.clip(t / 0.01, 0, 1)


def neigh(dur=1.3):  # a cartoon whinny: a voice that jumps up and trills down
    n = int(dur * SR); t = t_axis(n)
    f = np.interp(t, [0, 0.12, 0.5, dur], [500, 980, 720, 430]) * (1 + 0.06 * np.sin(2 * np.pi * 11 * t) * np.clip(t / 0.3, 0, 1))
    ph = 2 * np.pi * np.cumsum(f) / SR
    x = sum(np.sin(h * ph) / h for h in range(1, 9))
    x = bp(x, 400, 3500) + bp(noise(n), 1500, 4000) * 0.15
    return x * env(n, [(0, 0), (0.05, 1), (dur * 0.6, 0.8), (dur, 0)])


def trumpet(dur=1.3):  # an elephant's trumpet, far off and old
    n = int(dur * SR); t = t_axis(n)
    f = np.interp(t, [0, 0.15, 0.6, dur], [260, 640, 560, 470]) * (1 + 0.04 * np.sin(2 * np.pi * 7 * t))
    ph = 2 * np.pi * np.cumsum(f) / SR
    x = sum(np.sin(h * ph) / h ** 0.8 for h in range(1, 12))
    x = bp(x, 300, 3000) + bp(noise(n), 800, 3000) * 0.2 * np.exp(-t * 3)
    return x * env(n, [(0, 0), (0.06, 1), (dur * 0.7, 0.85), (dur, 0)])


def belly_slide(dur):  # Haldor on his belly across the ice: a long soft hiss with a bit of squeak
    n = int(dur * SR); t = t_axis(n)
    x = bp(noise(n), 1200, 6000) * (0.8 + 0.2 * np.sin(2 * np.pi * 0.9 * t)) + bp(noise(n), 200, 700) * 0.3
    sq = np.sin(2 * np.pi * np.cumsum(900 + 200 * np.sin(2 * np.pi * 3 * t)) / SR) * (np.sin(2 * np.pi * 0.7 * t) > 0.92) * 0.08
    return (x + sq) * env(n, [(0, 0), (0.3, 1), (dur - 0.4, 0.8), (dur, 0)])


def crack(big=1.0):  # ice splitting: a sharp snap, a train of ticks and a low thud
    n = int(0.15 * SR); t = t_axis(n)
    snap = bp(noise(n), 1500, 9000) * np.exp(-t * 40)
    return lay(snap * 1.2, crackle(0.5 + 0.7 * big, 120, 900, 8000) * 0.5, thump(80, 0.5) * 0.6 * big)


def crack_run(dur=3.0):  # a crack racing away to the open water: ticks that get further and further off
    n = int(dur * SR); t = t_axis(n)
    x = crackle(dur, 150, 600, 7500) * np.exp(-t * 0.9)
    for k in range(9):
        s = crack(0.3) * 0.5 * np.exp(-k * 0.3); i = int((0.15 + k * dur / 10) * SR)
        if i + len(s) < n: x[i:i + len(s)] += lp(s, 7000 - 600 * k)
    return x


def chomp():  # a horse biting into a felt hat: three crunchy bites
    out = []
    for i in range(3):
        n = int(0.14 * SR); t = t_axis(n)
        b = lp(noise(n), 2200) * np.exp(-t * 26) + crackle(0.14, 300, 700, 4000) * 0.4
        out.append((b * (1 - 0.2 * i), i * 0.27))
    return lay(*out)


def pop():  # Haldor out of the barrel: a cork
    n = int(0.12 * SR); t = t_axis(n)
    return lay(np.sin(2 * np.pi * np.cumsum(500 + 1300 * t / 0.12) / SR) * np.exp(-t * 30), bp(noise(n), 1000, 6000) * np.exp(-t * 90) * 0.5)


def pfft():  # a little gunpowder puff and the keg hopping (a soft boing)
    n = int(0.6 * SR); t = t_axis(n)
    puff = lp(noise(n), 1600) * np.exp(-t * 9) * np.clip(t / 0.005, 0, 1)
    spring = np.sin(2 * np.pi * np.cumsum(180 * (1 + 0.25 * np.sin(2 * np.pi * 14 * t) * np.exp(-t * 4))) / SR) * np.exp(-t * 5)
    return lay(puff, (spring * 0.4, 0.08))


def run_deck(dur=1.0, feet=14):  # the whole crew running across the deck
    n = int(dur * SR); x = np.zeros(n)
    for _ in range(feet):
        s = deck_step(); i = int(rng.random() * (n - len(s))); x[i:i + len(s)] += s * (0.5 + 0.5 * rng.random())
    return x


def march(dur=7.0, men=12):  # boots crunching on the ice in step (left, right), a little ragged
    n = int(dur * SR); x = np.zeros(n); t = 0.1
    while t < dur - 0.3:
        for _ in range(men):
            s = crunch(0.6); i = int((t + 0.04 * rng.random()) * SR)
            if i + len(s) < n: x[i:i + len(s)] += s * (0.3 + 0.3 * rng.random())
        t += 0.55
    return x * env(n, [(0, 0), (0.8, 1), (dur - 0.8, 1), (dur, 0)])


SND = {'hatch': lambda: lay(creak(0.6, 15, 30, 300) * 0.5, (thump(110, 0.3), 0.45), (knock(280) * 0.6, 0.47)),
       'tap_ice': lambda: lay(knock(2200) * 0.7, ice_ping(5200, 900, 0.35) * 0.25),
       'step_ice': lambda: lay(crunch(0.8), creak(0.3, 40, 60, 900) * 0.15),
       'creak_s': lambda: creak(0.9, 18, 35, 360), 'creak_l': lambda: lay(creak(2.2, 10, 22, 240), groan(2.2, 60, 45) * 0.25),
       'slide': lambda: belly_slide(BT['bump'] - BT['slide']),
       'thud': lambda: lay(thump(85, 0.45), (thump(130, 0.3) * 0.6, 0.08)),
       'trumpet': lambda: lp(trumpet(), 3000), 'groan': lambda: groan(2.6, 70, 40),
       'crunch': lambda: lay(crackle(0.6, 80, 800, 7000), groan(0.7, 90, 70) * 0.4),
       'crack_s': lambda: crack(0.6), 'boing': pfft,
       'hooves_far': lambda: hooves(5.0, 10, far=1.0), 'march': lambda: lp(march(), 3000),
       'splash_s': lambda: lay(crack(0.4) * 0.6, (splash(0.9)[:int(1.2 * SR)], 0.12)),
       'hooves': lambda: hooves(3.0, 6, far=0.3), 'pop': pop, 'run_deck': run_deck,
       'crack_l': lambda: lay(crack(1.5) * 1.3, crackle(1.4, 220, 600, 8000), boom(3.5, 36) * 1.2, groan(2.2, 55, 35) * 0.5),
       'crack_run': crack_run, 'ice_bump': lambda: lay(thump(70, 0.5), crunch(1.2) * 0.6, crackle(0.3, 100, 1000, 6000) * 0.4),
       'rustle': lambda: paper(0.5) * 0.6, 'chomp': chomp, 'neigh': neigh}


# ------------------------------------------------------------------ ambience: steady and low, nothing that rolls or moves
def still_wind(dur, fc=420):  # one even breath of cold air (mono: the same in both ears)
    n = int(dur * SR); t = t_axis(n)
    x = bp(pink(n), fc * 0.35, fc * 2.0) * (1 + 0.06 * np.sin(2 * np.pi * 0.023 * t + 1.3))
    return x * env(n, [(0, 0), (min(1.0, dur / 3), 1), (dur - min(1.0, dur / 3), 1), (dur, 0)])


def still_water(dur):  # a calm sea against the hull: an even, soft wash; no swell, no lapping rhythm
    n = int(dur * SR)
    x = lp(pink(n), 650) * 0.7 + bp(noise(n), 900, 2800) * 0.04
    return x * env(n, [(0, 0), (min(1.0, dur / 3), 1), (dur - min(1.0, dur / 3), 1), (dur, 0)])


def room(dur):  # below deck at night: a low still room
    n = int(dur * SR)
    return lp(brown(n), 180) * env(n, [(0, 0), (0.5, 1), (dur - 0.5, 1), (dur, 0)])


def scatter(a, t0, t1, every, fn, gain):  # single sounds now and then, at random (never on a beat), in the middle
    t = t0 + rng.random() * every
    while t < t1 - 1.0: a.add(fn(), t, gain * (0.6 + 0.4 * rng.random()), pan=0.15 * (rng.random() - 0.5)); t += every * (0.6 + 0.8 * rng.random())


def saw_stroke(d=0.42):
    n = int(d * SR); t = t_axis(n)
    return bp(noise(n), 1800, 6500) * (0.6 + 0.4 * np.sin(2 * np.pi * 70 * t)) * np.sin(np.pi * t / d) ** 1.2


def fx():
    a = Bus()
    for t, name, db in EV['SFX']:
        a.add(norm(SND[name]()), t, 0.3 * 10 ** (db / 20))
    # the places: (t0, t1, wind, water, room, crackle)
    cuts = [(0, S('a1', -0.25), 1.0, 0, 0, 0),
            (S('a1', -0.25), S('a6', -0.2), 0.7, 0.8, 0, 0),                       # dusk on the open bay
            (S('a6', -0.2), W('a6', 'while', 0, -0.15), 0, 0, 1, 0),              # the hammock
            (W('a6', 'while', 0, -0.15), S('a9', -0.1), 0.5, 0.55, 0, 0),         # the night water freezing
            (S('a9', -0.1), W('a25', 'london', 0, -0.25), 1.0, 0, 0, 0),
            (W('a25', 'london', 0, -0.25), S('a27', -0.15), 0, 0, 0, 1),          # London 1814
            (S('a27', -0.15), W('b3', 'nineteen', 0, -0.2), 1.0, 0, 0, 0),
            (W('b3', 'nineteen', 0, -0.2), S('b5', -0.1), 0.6, 0, 0, 1),          # the Endurance
            (S('b5', -0.1), S('b6', -0.15), 0, 0, 1.6, 0),                        # the wreck, deep down
            (S('b6', -0.15), S('b9', -0.1), 1.0, 0, 0, 0),
            (S('b9', -0.1), S('b10', -0.15), 0.6, 0, 0, 1),
            (S('b10', -0.15), S('b15', -0.2), 1.0, 0, 0, 0),
            (S('b15', -0.2), S('b16', -0.1), 0, 0, 1, 0),                         # the creaking night
            (S('b16', -0.1), W('c3', 'sixteen', 0, -0.2), 1.0, 0, 0, 0),
            (W('c3', 'sixteen', 0, -0.2), S('c5', -0.15), 0.6, 0, 0, 1),          # Sweden 1658
            (S('c5', -0.15), S('c6', -0.1), 1.0, 0, 0, 0),
            (S('c6', -0.1), S('c10', -0.15), 0.6, 0, 0, 1),                       # the Dutch fleet 1795
            (S('c10', -0.15), BT['open'], 1.0, 0, 0, 0),
            (BT['open'], DUR, 0.9, 0.5, 0, 0)]                                    # the lane of open water to the end
    for t0, t1, wv, wa, rm, cr in cuts:
        if t1 - t0 < 0.3: continue
        if wv: a.add(still_wind(t1 - t0), t0, 0.022 * wv)
        if wa: a.add(still_water(t1 - t0), t0, 0.03 * wa)
        if rm: a.add(room(t1 - t0), t0, 0.05 * rm)
        if cr: a.add(crackle(t1 - t0, 30, 900, 6000), t0, 0.008)
        if wv and not cr and S('a9', -0.2) <= t0: scatter(a, t0, t1, 9.0, lambda: ice_ping(3600 + 800 * rng.random(), 260, 0.9), 0.006)
    # the freezing night: slush, then the pancake plates nudging each other (soft knocks, at random)
    scatter(a, S('a8', 0.2), S('a9', -0.2), 0.7, lambda: lay(knock(350 + 200 * rng.random()) * 0.5, crunch(0.2) * 0.3), 0.02)
    a.add(tinkle(2.0, 10), W('a9', 'frozen', 0, 0.0), 0.012)
    # crew on the ice: skating scrapes now and then; the fair's crowd; the saws; the village riders' murmur and snorts
    scatter(a, S('a22', 0.5), S('a25', -0.4), 1.6, lambda: scrape(0.5, 1500, 6000), 0.012)
    a.add(murmur(E('a26') - S('a25'), 1.0), S('a25'), 0.025)
    for t0, t1 in ((S('b8', -0.1), BT['powder'] - 0.2), (S('b10', -0.1), S('b13', -0.2))):
        t, k = t0, 0
        while t < t1 - 0.5: a.add(saw_stroke(), t + 0.05 * rng.random(), 0.012); t += 0.48; k += 1
    a.add(murmur(E('c17') - S('c13'), 0.8), S('c13'), 0.018)
    scatter(a, S('c12', 2.0), E('d16'), 7.0, snort, 0.012)
    # sallying: the ship creaks as it rocks; free: everybody cheers, the village too
    a.add(cheer(2.6), W('d11', 'free', 0, 0.1), 0.035); a.add(cheer(3.0), E('d11', 0.1), 0.025)
    a.add(murmur(E('d14') - S('d12'), 0.7), S('d12'), 0.015)
    return a.x


# ------------------------------------------------------------------ mix (as Ep8: voices on top, the bed ducked 11 dB under them)
if __name__ == '__main__':
    if CFG.get('estimate') and '--estimate' not in sys.argv:
        sys.exit('build/ep9/timeline.json is an estimate: run ep9_timing.py on the takes first (or pass --estimate to test)')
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
