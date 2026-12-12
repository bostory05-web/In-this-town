#!/usr/bin/env python3
"""LOST LEGENDS Ep. 013 soundtrack: "What If IShowSpeed Joined Our Pirate Crew?"
Every cue sits on the voice timeline (build/ep13/timeline.json, audio/ep13_timing.py) and on the beats and sound
effects in film/js/ep13/events.js, the same numbers the picture uses, so music and effects land on the action. The
ambience follows the shot list (build/ep13/shots.txt, written by `EP=13 node render/render.mjs shots`).

Voices (LOCKED, audio/voices/cast.json): the narrator, Speed (actor `streamer`, a fan-parody voice, NOT his real voice),
Bosun Haldor and Finn are the voicebank takes, trimmed and levelled by ep13_timing.py (build/ep13/aud), dry and close.
The barks heard without a line (the bark to the right) are Speed's own d3 take (the cold open's o3 bark); the echoes are the same take far off:
quieter, darker, a beat later (an effect on the bark, not a voice with a room on it).

The sound is CALM (Dec 2026): one soft, even wash under the sea shots, nothing that rolls or moves left and right, two
soft whooshes in the whole film (his jumps). The real sounds (the landing, the bucket, the bell, the gull, the reel, the
lead, the breakers in the fog, the barks, the wheel) are single and centred.

The music: "Speed Run" (G major, 3/4, written for this episode), bouncy on xylophone and celesta for the day, on the
accordion at the end; "Fog" (E minor, 3/4), slow on glass and low strings, with a low pulse for the tension. The music
stops for "Listen!" so the bark and its echo are heard alone.
Usage: voicebank say/report && cbenv python audio/ep13_timing.py && EP=13 node render/render.mjs shots > build/ep13/shots.txt
       && python3 audio/ep13_audio.py"""
import json, os, subprocess, sys
os.environ['EP'] = '13'
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
import build_audio as B
from build_audio import (SR, N, DUR, CFG, BUILD, ROOT, Bus, rng, t_axis, lp, hp, bp, noise, pink, brown, env, norm,
                         strings, celesta, boom, creak, thump, bell)
from ep5_audio import hz, glass
from ep7_audio import pluck, pluck_bass, splash, knock
from ep8_audio import (reed, stab, tuba, xylo, bone, crash, slide, wood, CHORD, notes, tada, lay, voices, write)
from ep9_audio import waltz, fills, sparkle, music_box, uhoh, womp, pulse, still_wind, still_water, scatter
os.environ['EP'] = '13'

LINES = {L['id']: L for L in CFG['lines']}
def S(i, o=0.0): return LINES[i]['at'] + o
def E(i, o=0.0): return LINES[i]['at'] + LINES[i]['dur'] + o

EV = json.loads(subprocess.run(['node', '-e', "import('./film/js/ep13/events.js').then(m => console.log(JSON.stringify("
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
CHORD.update({'G': (43, 38, (62, 67, 71)), 'D': (38, 45, (62, 66, 69)), 'C': (36, 43, (64, 67, 72)), 'Am': (45, 40, (64, 69, 72)),
              'Em': (40, 35, (64, 67, 71)), 'B7': (47, 42, (63, 66, 69)), 'D7': (38, 45, (60, 66, 69))})
# "Speed Run" (crotchets, 3 a bar, 12 bars)
RUN = [(67, 1), (71, 1), (74, 1), (79, 2), (78, 1), (76, 1), (74, 1), (71, 1), (72, 3),
       (74, 1), (76, 1), (78, 1), (79, 2), (74, 1), (71, 1), (72, 1), (74, 1), (67, 3),
       (76, 1), (74, 1), (72, 1), (71, 2), (69, 1), (66, 1), (67, 1), (69, 1), (67, 3)]
RUN_CH = ['G', 'D', 'Em', 'C', 'D', 'G', 'C', 'G', 'C', 'G', 'D', 'G']
# "Fog" (8 bars, slow)
FOG = [(64, 3), (67, 2), (66, 1), (64, 3), (59, 3), (60, 3), (62, 2), (64, 1), (59, 3), (0, 3)]
FOG_CH = ['Em', 'C', 'Em', 'B7', 'Am', 'Em', 'B7', 'Em']
E_PULSE = (40, 40, 47, 40)


def drone(m, t0, t1, gain, notes_=(28, 35, 40), bright=300):  # a low cello hold
    if t1 - t0 > 0.4: m.add(strings([hz(q) for q in notes_], t1 - t0, att=min(1.5, (t1 - t0) * 0.4), rel=1.2, bright=bright), t0, gain)


def hit(m, t, ch='Em', g=0.06, low=28):  # a stab with a low tuba under it
    m.add(stab(CHORD[ch][2], 0.5), t, g); m.add(tuba(hz(low), 1.0), t, g * 1.8)


def rise(m, t0, t1, gain, ch=(55, 62, 67, 71), bright=1500):  # strings swelling up to a point (a cliffhanger)
    if t1 - t0 > 0.5: m.add(strings([hz(q) for q in ch], t1 - t0, att=(t1 - t0) * 0.9, rel=0.3, bright=bright), t0, gain)


def cliff(m, t, gain=0.06, ch='B7'):  # the act ends: a held chord with a cymbal
    m.add(stab(CHORD[ch][2] + (71,), 0.8), t, gain); m.add(crash(2.0), t, gain * 0.6); m.add(tuba(hz(35), 1.2), t, gain * 1.6)


def question(m, t, gain=0.025):  # a slide whistle going up (a puzzled "huh?")
    m.add(slide([(0, 500), (0.35, 1100)], 0.4), t, gain)


def score():
    m, old = Bus(), Bus()      # old: James Lind's 1747 test, low-passed like an old record
    # ---- cold open: the fog (drone, a slow pulse), the bark (a hit), "that's IShowSpeed" (ta-da), the promise (glass)
    drone(m, 0.0, S('o3', 0.0), 0.08)
    pulse(m, 0.4, S('o3', -0.3), 0.7, 0.05, seq=E_PULSE)
    m.add(xylo(hz(79), 0.5), W('o1', 'joined', 0, 0.0), 0.03); m.add(xylo(hz(83), 0.5), W('o1', 'joined', 0, 0.15), 0.03)
    hit(m, S('o3', -0.05), 'Em', 0.06)
    tada(m, W('o4', 'cartoon', 0, 0.3), 0.04, chord='G')
    m.add(glass(hz(83), 3.0), W('o4', 'by', 0, 0.0), 0.035); drone(m, W('o4', 'by', 0, 0.0), E('o4', 0.4), 0.05, notes_=(40, 47))
    # ---- act 1: the harbour morning ("Speed Run" on celesta), the jump (a crash), "let's go" (ta-da), "who's Chat?"
    waltz(m, S('a1', -0.3), BT['jump'] - 0.2, 0.42, 0.04, mel=RUN, chords=RUN_CH, pad=0.6, button=False, bright=1500)
    m.add(slide([(0, 500), (0.6, 1500)], 0.7), BT['jump'], 0.02); m.add(crash(1.6), BT['land'], 0.03)
    tada(m, W('a4', 'let', 0, 0.1), 0.045, chord='G')
    question(m, E('a5', 0.05))
    waltz(m, S('a6', -0.1), S('a10', -0.3), 0.42, 0.03, mel=RUN, chords=RUN_CH, inst=xylo, chord_inst=pluck, button=True, start_bar=4)
    m.add(stab(CHORD['G'][2], 0.3), W('a7', 'nodded', 0, 0.0), 0.04)
    # the facts (light), the swab run (a fast run of notes), the slip (a slide down), the nap, the bells, the gull
    waltz(m, S('a10', -0.2), S('a11', -0.2), 0.42, 0.025, mel=RUN, chords=RUN_CH, inst=celesta, chord_inst=pluck, button=False)
    for i in range(int((E('a11') - BT['swab']) / 0.5)):
        notes(m, BT['swab'] + 0.5 * i, [(67 + (i % 4) * 2, 1), (71 + (i % 4) * 2, 1), (74 + (i % 4) * 2, 1), (79, 1)], 0.11, xylo, 0.025)
    m.add(slide([(0, 1500), (0.6, 300)], 0.7), BT['slip'], 0.03)
    womp(m, E('a13', 0.0), 0.05)
    tada(m, E('a14', 0.0), 0.035, chord='G')
    waltz(m, S('a15', 0.0), S('a18', -0.3), 0.5, 0.026, mel=RUN, chords=RUN_CH, inst=music_box, oct_=12, chord_inst=None, pad=0.5, button=True)
    tada(m, W('a20', 'party', 0, 0.0), 0.04, chord='C')
    notes(m, BT['gull'], [(76, 1), (0, 1), (76, 1), (79, 2)], 0.18, pluck, 0.03)
    hit(m, W('a22', 'woof', 0, -0.05), 'D', 0.04, 38)
    question(m, E('a24', 0.05))
    waltz(m, S('a25', -0.1), S('a26', -0.3), 0.42, 0.025, mel=RUN, chords=RUN_CH, inst=xylo, chord_inst=pluck, button=True, start_bar=8)
    hit(m, W('a27', 'prove', 0, 0.2), 'D', 0.05, 38)
    notes(m, S('a29', 0.1), [(71, 1), (74, 1), (79, 2)], 0.16, xylo, 0.03)
    womp(m, W1('a29', 'usually', 1, 0.15), 0.05)
    rise(m, S('a30', 0.0), E('a30', 0.1), 0.05); cliff(m, E('a30', 0.15), 0.05, 'D')
    # ---- act 2: the chip log ("Speed Run" on xylophone), the count (a quiet pulse), "six knots!" (ta-da), the race (a
    # fast pulse), "I told you, chat!" (ta-da), the celebration (a crash on the landing), Bolt, the catch (womp), the nap,
    # lunch and the lime (a sour slide), Lind in 1747 (music box), the mast race (the pulse), the cliffhanger
    waltz(m, S('b1', -0.3), S('b6', -0.2), 0.42, 0.03, mel=RUN, chords=RUN_CH, inst=xylo, chord_inst=pluck, pad=0.4, button=False)
    pulse(m, S('b6', 0.0), E('b8', 0.0), 0.45, 0.05, seq=(43, 43, 50, 43))
    for i in range(int((E('b7') - BT['reel']) / 0.4)): m.add(wood(1800 + 200 * (i % 2)), BT['reel'] + 0.4 * i, 0.012)
    tada(m, W('b9', 'knots', 0, 0.2), 0.045, chord='G')
    waltz(m, S('b10', -0.2), S('b12', -0.2), 0.42, 0.025, mel=RUN, chords=RUN_CH, inst=celesta, chord_inst=pluck, button=True, start_bar=4)
    pulse(m, BT['run'] - 0.3, BT['run'] + 4.2, 0.25, 0.05, seq=(43, 50, 43, 50))
    m.add(stab(CHORD['G'][2], 0.4), W('b14', 'fifteen', 0, 0.0), 0.05)
    tada(m, W('b15', 'told', 1, 0.3), 0.05, chord='G')
    m.add(slide([(0, 400), (0.7, 1600)], 0.8), BT['celeb'] + 0.3, 0.02); hit(m, BT['celeb'] + 1.25, 'G', 0.06, 31)
    m.add(celesta(hz(79), 2.0), W('b17', 'usain', 0, 0.0), 0.04); m.add(celesta(hz(83), 2.0), W('b17', 'twenty', 0, 0.0), 0.04)
    womp(m, E('b18', 0.1), 0.05)
    waltz(m, S('b19', -0.2), BT['lie'] - 0.1, 0.42, 0.025, mel=RUN, chords=RUN_CH, inst=xylo, chord_inst=pluck, button=False, start_bar=8)
    m.add(slide([(0, 1200), (0.9, 250)], 1.0), BT['lie'], 0.025)
    waltz(m, S('b22', 0.0), S('b25', -0.2), 0.42, 0.026, mel=RUN, chords=RUN_CH, inst=reed, chord_inst=pluck, mel_gain=0.6, button=True)
    m.add(slide([(0, 900), (0.25, 1300), (0.7, 350)], 0.8), BT['sip'] + 0.9, 0.025)
    waltz(old, S('b27', -0.1), S('b29', -0.3), 0.5, 0.04, mel=RUN, chords=RUN_CH, inst=music_box, oct_=12, chord_inst=None, pad=0.5, button=True)
    pulse(m, S('b30', 0.0), BT['go'], 0.45, 0.045, seq=(43, 43, 50, 43))
    hit(m, BT['go'] + 0.05, 'G', 0.05, 31)
    pulse(m, BT['go'] + 0.3, S('b34', 0.0), 0.25, 0.05, seq=(43, 50, 43, 50))
    rise(m, S('b34', 0.0), W('b34', 'stop', 0, 0.1), 0.05, ch=(52, 59, 64, 67)); cliff(m, W('b34', 'stop', 0, 0.15), 0.06, 'B7')
    m.add(glass(hz(88), 3.5), E('b34', 0.1), 0.03)
    # ---- act 3: the fog ("Fog" slow on glass and strings, the drone), the facts (soft), the lead (a slow pulse), "it's
    # getting shallow" (a hit), the rock chips (a low hit), the breakers (strings trembling), the cliffhanger
    drone(m, S('c1', -0.4), E('c3', 0.3), 0.07)
    m.add(glass(hz(76), 3.5), S('c1', 0.4), 0.03); m.add(glass(hz(79), 3.5), S('c2', 0.2), 0.025)
    waltz(m, S('c4', -0.2), S('c6', -0.2), 0.6, 0.025, mel=FOG, chords=FOG_CH, inst=celesta, chord_inst=None, bass=pluck_bass, pad=0.7, button=False, bright=900)
    drone(m, S('c6', -0.2), E('c7', 0.4), 0.08, notes_=(28, 35, 40, 47))
    waltz(m, S('c8', -0.2), S('c11', -0.2), 0.6, 0.025, mel=FOG, chords=FOG_CH, inst=glass_n, chord_inst=None, pad=0.6, button=False, bright=800)
    pulse(m, S('c11', 0.0), S('c16', -0.3), 0.6, 0.05, seq=E_PULSE)
    hit(m, W('c13', 'shallow', 0, 0.0), 'Em', 0.05, 28)
    hit(m, W('c14', 'rock', 0, 0.0), 'B7', 0.045, 35)
    m.add(strings([hz(40), hz(47), hz(52), hz(55)], max(0.6, E('c17', 0.3) - BT['surf']), att=1.0, rel=0.4, bright=700, trem=6), BT['surf'], 0.05)
    cliff(m, E('c17', 0.15), 0.06, 'B7')
    # ---- act 4: "Listen!" (nothing: only the fog), the bark and its echo alone, "another one of him?" (a puzzled slide), the
    # echo explained (soft), the tests (a glass ping on each echo), "turn right!" (a hit and the pulse), the wheel (rising
    # strings), nothing comes back (a held breath), open water (the strings open into G), the rocks at dawn (celesta and
    # strings), "I saved the whole ship!" (ta-da), "who is Chat?" (womp)
    question(m, E('d5', 0.05), 0.02)
    waltz(m, S('d6', -0.1), S('d9', -0.2), 0.6, 0.022, mel=FOG, chords=FOG_CH, inst=celesta, chord_inst=None, pad=0.6, button=False, bright=900)
    for t in (BT['echo2'], BT['echo3']): m.add(glass(hz(88), 2.5), t + 0.4, 0.03)
    drone(m, S('d9', -0.1), S('d15', 0.0), 0.06, notes_=(28, 35))
    hit(m, W('d15', 'turn', 0, 0.0), 'Em', 0.06, 28)
    pulse(m, W('d15', 'turn', 1, 0.0), BT['wheel'] + 0.5, 0.3, 0.05, seq=E_PULSE)
    rise(m, BT['wheel'], E('d16', 0.2), 0.05, ch=(52, 59, 64, 67), bright=1100)
    drone(m, BT['bark4'] + 1.4, S('d18', 0.0), 0.05, notes_=(40, 47))
    m.add(strings([hz(43), hz(55), hz(62), hz(67), hz(71)], max(0.6, E('d18', 0.3) - S('d18', 0.0)), att=2.0, rel=1.0, bright=1400), S('d18', 0.0), 0.05)
    m.add(strings([hz(43), hz(55), hz(62), hz(67), hz(71)], max(0.6, E('d19', 0.4) - BT['dawn']), att=1.5, rel=1.2, bright=1700), BT['dawn'], 0.045)
    m.add(celesta(hz(79), 2.5), W('d19', 'black', 0, 0.0), 0.035); m.add(celesta(hz(83), 2.5), W('d19', 'right', 0, 0.0), 0.035)
    m.add(celesta(hz(86), 3.0), W1('d20', 'ship', 0, 0.05), 0.035)
    tada(m, W('d21', 'let', 0, 0.2), 0.05, chord='G')
    womp(m, E('d22', 0.1), 0.05)
    # ---- act 5: the twist (glass, then "Speed Run" on celesta for the facts), the goodbye (on the accordion to the end)
    m.add(glass(hz(83), 3.0), S('e1', 0.2), 0.035)
    waltz(m, S('e2', -0.1), S('e5', -0.3), 0.45, 0.026, mel=RUN, chords=RUN_CH, inst=celesta, chord_inst=pluck, pad=0.5, button=True)
    waltz(m, S('e5', -0.2), DUR - 1.8, 0.42, 0.04, mel=RUN, chords=RUN_CH, inst=reed, chord_inst=pluck, pad=0.7, mel_gain=0.65, button=True, bright=1500)
    return m.x + lp(old.x, 2600)


def glass_n(f, dur):  # the glass as a waltz instrument (shorter)
    return glass(f, min(3.0, dur + 1.0))


# ------------------------------------------------------------------ sound effects (all single, still, centred)
def sweep(f0, f1, dur, decay=8.0):
    n = int(dur * SR); t = t_axis(n)
    return np.sin(2 * np.pi * np.cumsum(np.interp(t, [0, dur], [f0, f1])) / SR) * np.exp(-t * decay) * np.clip(t / 0.003, 0, 1)


def whoosh(dur=0.5):  # a soft swish (his jumps only)
    n = int(dur * SR); t = t_axis(n)
    return bp(noise(n), 500, 2200) * env(n, [(0, 0), (dur * 0.45, 1), (dur, 0)]) * 0.6


def ship_bell():  # one stroke of the ship's bell (bronze: inharmonic partials, a long ring)
    x = bell(740, 2.2, ((1, 1, 1.4), (2.0, 0.5, 2.0), (2.76, 0.35, 2.6), (5.4, 0.2, 4.0), (8.93, 0.08, 6.0))); k = thump(400, 0.05) * 0.3
    x[:len(k)] += k; return x


def gull():  # a herring gull's "kee-ow": a rising then falling squeal, rough
    dur = 0.55; n = int(dur * SR); t = t_axis(n)
    f = np.interp(t, [0, 0.12, 0.3, dur], [1500, 2300, 2000, 1300])
    ph = np.cumsum(f) / SR; rough = 0.7 + 0.3 * np.sin(2 * np.pi * 70 * t)
    x = (np.sin(2 * np.pi * ph) + 0.5 * np.sin(4 * np.pi * ph) + 0.25 * np.sin(6 * np.pi * ph)) * rough
    return lp(x, 5000) * env(n, [(0, 0), (0.03, 1), (dur - 0.1, 0.7), (dur, 0)])


def flap(count=5):  # wing beats
    parts = []
    for i in range(count):
        n = int(0.09 * SR); t = t_axis(n); parts.append((bp(noise(n), 300, 1800) * np.exp(-t * 30), i * 0.11))
    return lay(*parts)


def reel(dur=3.0):  # the log reel running out: a fast ratchet, slowing a little
    parts, t = [], 0.0
    while t < dur: parts.append((wood(2600) * 0.5, t)); t += 0.035 + 0.02 * t / dur
    x = lay(*parts); n = len(x)
    return x * env(n, [(0, 1), (n / SR - 0.2, 1), (n / SR, 0)])


def bucket():  # a wooden bucket set down, water sloshing in it
    n = int(0.6 * SR); t = t_axis(n)
    return lay(thump(140, 0.2), knock(380) * 0.4, (bp(noise(n), 300, 1500) * np.exp(-t * 6) * 0.35, 0.05))


def plop():  # the lead going into the water
    n = int(0.5 * SR); t = t_axis(n)
    return lay(sweep(700, 200, 0.16, 16), (bp(noise(n), 300, 2200) * np.exp(-t * 12) * 0.3, 0.02))


def breakers(dur=4.0):  # waves crashing on rocks somewhere in the fog: three slow, far booms of white water (not a bed)
    parts = []
    for i, o in enumerate((0.0, 1.5, 2.8)):
        n = int(1.6 * SR); t = t_axis(n)
        parts.append((lp(pink(n), 900) * env(n, [(0, 0), (0.25, 1), (1.6, 0)]) * (1 - 0.2 * i) + lp(brown(n), 160) * env(n, [(0, 0), (0.1, 1), (1.0, 0)]) * 0.5, o))
    return lay(*parts)


def wheel():  # the wheel spun hard: a wooden creak and the tiller ropes clicking
    return lay(creak(1.2, 18, 30, 300), *[(wood(1300) * 0.25, 0.1 + 0.12 * i) for i in range(8)])


def wind():  # the fog coming in: one soft breath of air
    return still_wind(4.0, 380)


def take(i):  # a voice take as a sound effect (mono)
    import soundfile as sf
    f = os.path.join(BUILD, 'aud', i + '.wav')
    if not os.path.exists(f) and '--estimate' in sys.argv: return np.zeros(int(0.9 * SR))   # test mix before the takes exist
    y, sr = sf.read(f)
    if y.ndim > 1: y = y.mean(1)
    return y


def echo():  # the bark coming back from the cliffs: far off, darker, softer (two close reflections)
    y = lp(hp(take('d3'), 300), 1800)
    return lay(y, (y * 0.35, 0.09)) * 0.6


SND = {'whoosh': whoosh, 'thump': lambda: thump(120, 0.3), 'bucket': bucket, 'splash_s': lambda: splash(0.8)[:int(1.2 * SR)],
       'bell': ship_bell, 'gull': gull, 'flap': flap, 'reel': lambda: reel(3.2), 'plop': plop, 'breakers': breakers,
       'wind': wind, 'echo': echo, 'bark': lambda: take('d3'), 'wheel': wheel}
RAW = {'bark', 'echo'}           # levelled like the voices, not normalised to the peak


# ------------------------------------------------------------------ ambience: steady and low, nothing that rolls or moves
def spans():  # (t0, t1, kind) from the shot list, neighbours of one kind merged
    out = []
    for ln in open(os.path.join(BUILD, 'shots.txt')):
        p = ln.rstrip('\n').split('\t')
        if len(p) < 4: continue
        try: t0, t1 = float(p[0]), float(p[1])
        except ValueError: continue
        st = p[2]; kind = st
        if st == 'sea':
            if S('a1', -0.5) <= t0 < S('a10', -0.5) or t0 >= S('e5', -0.5): kind = 'harbour'
            elif S('c6', -0.5) <= t0 < S('d19', -0.5) or t0 < S('a1', -0.5): kind = 'fog'
        if st == 'pic' and S('b27', -0.5) <= t0 < S('b29', -0.5): kind = 'old'
        if out and out[-1][2] == kind and abs(out[-1][1] - t0) < 0.05: out[-1][1] = t1
        else: out.append([t0, t1, kind])
    return out


def fx():
    a = Bus()
    for t, name, db in EV['SFX']:
        x = SND[name](); x = x if name in RAW else norm(x)
        a.add(x, t, (0.6 if name in RAW else 0.3) * 10 ** (db / 20))
    for t0, t1, kind in spans():
        d = t1 - t0
        if d < 0.3: continue
        if kind in ('sea', 'harbour'):
            a.add(still_water(d), t0, 0.02); a.add(still_wind(d), t0, 0.01)
            scatter(a, t0, t1, 14.0, lambda: creak(0.8, 16, 28, 300), 0.005)    # the ship, now and then
            if kind == 'harbour': scatter(a, t0, t1, 9.0, gull, 0.004)          # gulls far off over the town
        elif kind == 'fog':
            a.add(still_wind(d, 300), t0, 0.012); a.add(still_water(d), t0, 0.008)
            scatter(a, t0, t1, 16.0, lambda: creak(0.8, 16, 28, 300), 0.005)
    return a.x


# ------------------------------------------------------------------ mix (as Ep9-12: voices on top, the bed ducked 11 dB under them)
if __name__ == '__main__':
    if CFG.get('estimate') and '--estimate' not in sys.argv:
        sys.exit('build/ep13/timeline.json is an estimate: run ep13_timing.py on the takes first (or pass --estimate to test)')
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
