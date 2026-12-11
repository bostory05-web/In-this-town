#!/usr/bin/env python3
"""LOST LEGENDS Ep. 012 soundtrack: "What If Doctor Doom Attacked Our Pirate Ship?"
Every cue sits on the voice timeline (build/ep12/timeline.json, audio/ep12_timing.py) and on the beats and sound
effects in film/js/ep12/events.js, the same numbers the picture uses, so music and effects land on the action. The
ambience follows the shot list (build/ep12/shots.txt, written by `EP=12 node render/render.mjs shots`): the sea only
under the shots that show the water, a hush under the sea, a low hum inside the submarine, the still room below deck.

Voices (LOCKED, audio/voices/cast.json): the narrator, Finn, Bosun Haldor and Doom (actor `villain`) are the voicebank
takes, trimmed and levelled by ep12_timing.py (build/ep12/aud), dry and close: no room, no panning.

The sound is CALM (Dec 2026: Ep8's sea bed and its whooshes made the viewer feel sick): one soft, even wash under the
sea shots, nothing that rolls or moves left and right, no whooshes at all. The real sounds (the iron monster surfacing,
the hinge squeak, the hatch clang, the scrapes, the drips, the oar, the ticks, the boom, the fish) are single and centred.

The music: "Calm Morning" (G major, 3/4, written for this episode) on celesta for the sea, xylophone for the facts, an
accordion when Haldor has a plan, strings when Finn swims the bomb away, and on the accordion again at sunset.
"Iron Eye", Doom's tune (E minor, 3/4, a sly villain's waltz), on a muted trombone and low strings, with a low pulse
for the tension; on a music box with record crackle for the sepia history (Drebbel, Bushnell, Newton, Ezra Lee).
Usage: voicebank say/report && cbenv python audio/ep12_timing.py && EP=12 node render/render.mjs shots > build/ep12/shots.txt
       && python3 audio/ep12_audio.py"""
import json, os, subprocess, sys
os.environ['EP'] = '12'
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
import build_audio as B
from build_audio import (SR, N, DUR, CFG, BUILD, ROOT, Bus, rng, t_axis, lp, hp, bp, noise, pink, brown, env, norm,
                         strings, celesta, boom, creak, thump, paper)
from ep5_audio import hz, glass, crackle
from ep7_audio import pluck, pluck_bass, splash, knock, clang, scrape
from ep8_audio import (reed, stab, tuba, xylo, bone, roll, crash, slide, wood, CHORD, notes, tada, sad_trombone,
                       lay, voices, write)
from ep9_audio import waltz, fills, sparkle, music_box, uhoh, womp, pulse, still_wind, still_water, room, scatter
os.environ['EP'] = '12'

LINES = {L['id']: L for L in CFG['lines']}
def S(i, o=0.0): return LINES[i]['at'] + o
def E(i, o=0.0): return LINES[i]['at'] + LINES[i]['dur'] + o

EV = json.loads(subprocess.run(['node', '-e', "import('./film/js/ep12/events.js').then(m => console.log(JSON.stringify("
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
# "Calm Morning" (crotchets, 3 a bar)
CALM = [(71, 1), (74, 2), (79, 1), (78, 1), (76, 1), (74, 3), (72, 1), (71, 1), (69, 1), (71, 2), (67, 1), (69, 3),
        (71, 1), (74, 2), (79, 1), (81, 1), (83, 1), (81, 2), (79, 1), (78, 3), (76, 1), (74, 1), (72, 1), (71, 1), (69, 2),
        (67, 3), (71, 1), (74, 1), (79, 1), (78, 2), (76, 1), (79, 3)]
CALM_CH = ['G', 'C', 'G', 'Am', 'G', 'D', 'G', 'Em', 'D', 'D', 'C', 'D', 'G', 'G', 'D', 'G']
# "Iron Eye": Doom's sly waltz in E minor
IRON = [(64, 2), (67, 1), (71, 2), (70, 1), (69, 3), (72, 1), (71, 1), (69, 1), (67, 2), (66, 1), (64, 3), (63, 1), (66, 1), (71, 1), (64, 3)]
IRON_CH = ['Em', 'Em', 'Am', 'B7', 'C', 'Am', 'B7', 'Em']
E_PULSE = (40, 40, 47, 40)


def drone(m, t0, t1, gain, notes_=(28, 35, 40), bright=300):  # a low cello hold (the iron monster below)
    if t1 - t0 > 0.4: m.add(strings([hz(q) for q in notes_], t1 - t0, att=min(1.5, (t1 - t0) * 0.4), rel=1.2, bright=bright), t0, gain)


def hit(m, t, ch='Em', g=0.06, low=28):  # a stab with a low tuba under it
    m.add(stab(CHORD[ch][2], 0.5), t, g); m.add(tuba(hz(low), 1.0), t, g * 1.8)


def score():
    m, old = Bus(), Bus()      # old: the sepia cutaways, low-passed like an old record at the end
    # ---- cold open: the iron monster comes up (drone, pulse), a hit on Doom's first words, the promise on glass and celesta
    drone(m, 0.0, S('o3', 0.0), 0.08)
    pulse(m, 0.3, S('o3', -0.2), 0.62, 0.06, seq=E_PULSE)
    hit(m, S('o3', -0.05), 'Em', 0.07)
    m.add(strings([hz(40), hz(47), hz(52)], max(0.6, E('o3', 0.3) - S('o3', 0.2)), att=0.6, rel=0.8, bright=500), S('o3', 0.2), 0.06)
    hit(m, W('o4', 'doom', 0, 0.0), 'B7', 0.05, 35)
    fills(m, W('o4', 'and', 0, -0.1), W('o4', 'by', 0, -0.2), ['Em', 'C', 'B7'], 0.045, bright=900)
    m.add(glass(hz(83), 3.0), W('o4', 'by', 0, 0.0), 0.035)
    m.add(celesta(hz(79), 2.0), W('o4', 'something', 0, 0.0), 0.045); m.add(celesta(hz(83), 2.5), W('o4', 'day', 0, 0.0), 0.04)
    # ---- act 1: the calm morning ("Calm Morning" on celesta), Haldor fishing (xylophone), too calm (a hold)
    waltz(m, S('a1', -0.3), W('a3', 'too', 0, -0.2), 0.46, 0.045, mel=CALM, chords=CALM_CH, pad=0.7, button=True, bright=1500)
    m.add(glass(hz(79), 3.5), W('a3', 'too', 0, 0.0), 0.03)
    waltz(m, S('a4', -0.15), S('a8', -0.3), 0.4, 0.028, mel=CALM, chords=CALM_CH, inst=xylo, chord_inst=pluck, button=True, start_bar=4)
    # the bubbles: the pulse and the drone; "sea monster!" (a hit); the eye turns (glass); it sinks (uh-oh)
    drone(m, S('a8', -0.1), S('a13', -0.2), 0.08)
    pulse(m, BT['bubbles'], S('a10', -0.1), 0.62, 0.06, seq=E_PULSE)
    hit(m, S('a10', -0.05), 'Em', 0.06)
    m.add(glass(hz(88), 3.5), BT['turn'], 0.035); m.add(strings([hz(64), hz(70)], 2.5, att=0.8, rel=0.8, bright=900), BT['turn'], 0.04)
    uhoh(m, W('a12', 'stopped', 0, 0.1), 0.06)
    # the facts: "Calm Morning" lightly; Drebbel and Bushnell in sepia (music box); the teeth joke; the bulge and the rise
    waltz(m, S('a13', -0.2), S('a15', -0.3), 0.38, 0.03, mel=CALM, chords=CALM_CH, inst=xylo, chord_inst=pluck, button=True)
    waltz(old, S('a15', -0.2), S('a19', -0.3), 0.5, 0.045, mel=CALM, chords=CALM_CH, inst=music_box, oct_=12, chord_inst=None, pad=0.6, button=False)
    m.add(xylo(hz(84), 0.6), W1('a18', 'teeth', 0, 0.05), 0.04)
    drone(m, S('a19', -0.1), S('b1', -0.2), 0.09)
    pulse(m, BT['bulge'], BT['rise'], 0.5, 0.065, seq=E_PULSE)
    hit(m, BT['rise'] + 0.3, 'Em', 0.07, 26); m.add(crash(2.4), BT['rise'] + 0.3, 0.04)
    m.add(bone(hz(64), 1.0), S('a20', 0.2), 0.03); m.add(bone(hz(67), 1.0), S('a20', 1.2), 0.03); m.add(bone(hz(71), 1.6), S('a20', 2.2), 0.03)
    m.add(strings([hz(64), hz(71), hz(76)], max(0.6, E('a21', 0.2) - BT['squeak']), att=1.5, rel=0.3, bright=1300), BT['squeak'], 0.05)
    # ---- act 2: Doom (a hit, then his waltz on the muted trombone), the threat (the drone), the rude captain and the joke,
    # the slam and the sinking, how the Turtle worked (the facts), the foxfire, the quiet deck, the scrapes
    hit(m, S('b1', -0.05), 'Em', 0.07, 26)
    waltz(m, S('b2', -0.2), S('b4', -0.3), 0.5, 0.045, mel=IRON, chords=IRON_CH, inst=bone, chord_inst=pluck, pad=0.8, button=True, bright=900)
    drone(m, S('b4', -0.1), E('b4', 0.3), 0.09, notes_=(28, 35, 40, 47))
    notes(m, W('b5', 'well', 0, 0.0), [(79, 1), (78, 1), (76, 1), (74, 2)], 0.13, xylo, 0.035)
    m.add(slide([(0, 600), (0.25, 1400), (0.5, 500)], 0.5), W1('b5', 'video', 0, 0.05), 0.025)
    notes(m, W1('b6', 'paint', 0, 0.05), [(67, 1), (71, 1), (74, 2)], 0.13, pluck, 0.04)
    hit(m, W('b7', 'watch', 0, 0.0), 'B7', 0.06, 35)
    m.add(crash(2.0), BT['slam'], 0.035)
    for i in range(4): m.add(tuba(hz(40 - 3 * i), 0.7), BT['sink2'] + 0.1 + 0.5 * i, 0.05)
    fills(m, S('b9', -0.1), S('b10', -0.2), ['Am', 'B7'], 0.04, bright=900)
    waltz(m, S('b10', -0.2), S('b14', -0.3), 0.38, 0.03, mel=CALM, chords=CALM_CH, inst=xylo, chord_inst=pluck, button=True, start_bar=8)
    drone(m, S('b14', -0.1), S('b15', -0.2), 0.07, notes_=(28, 40))
    sparkle(m, W('b14', 'foxfire', 0, 0.0), S('b15', -0.3), rate=1.6, gain=0.02, notes=(76, 79, 83, 88, 91))
    womp(m, E('b15', 0.1), 0.06)
    m.add(stab(CHORD['Em'][2], 0.4), W('b16', 'thirty', 0, 0.0), 0.05)
    drone(m, S('b17', 0.0), BT['scrape'][0], 0.06, notes_=(28, 35))
    hit(m, BT['scrape'][2] + 0.05, 'Em', 0.05, 26)
    m.add(stab(CHORD['B7'][2] + (71,), 0.8), E('b19', -0.1), 0.07); m.add(crash(2.0), E('b19', -0.1), 0.04)
    # ---- act 3: down the ladder (the pulse), the drip (glass), Haldor's alarm, the drill and the bomb (the facts in
    # E minor), Doom drilling (his waltz low on tuba), his sub going down (womp), Haldor's oar (the accordion, then the
    # sad trombone), Finn's idea (ta-da), Newton (music box), the scraping stops, the bomb ticks: the cliffhanger
    pulse(m, S('c1', 0.0), S('c2', -0.2), 0.42, 0.06, seq=E_PULSE)
    drone(m, S('c2', -0.1), S('c4', -0.1), 0.08)
    m.add(glass(hz(86), 3.0), BT['drip'] + 0.2, 0.035)
    hit(m, S('c4', -0.05), 'Am', 0.06, 33)
    waltz(m, S('c5', -0.2), S('c7', -0.3), 0.4, 0.03, mel=IRON, chords=IRON_CH, inst=xylo, chord_inst=pluck, button=False)
    m.add(boom(2.5, 44), W('c7', 'boom', 0, 0.0), 0.05); m.add(stab(CHORD['Em'][2], 0.4), W('c7', 'boom', 0, 0.0), 0.05)
    waltz(m, S('c8', -0.2), S('c10', -0.3), 0.5, 0.045, mel=IRON, chords=IRON_CH, inst=tuba, chord_inst=pluck, pad=0.5, oct_=-12, button=False, bright=700)
    womp(m, E('c10', 0.1), 0.07)
    waltz(m, S('c11', -0.2), BT['shove'] + 0.1, 0.34, 0.04, mel=CALM, chords=CALM_CH, inst=reed, chord_inst=pluck, mel_gain=0.6, button=False)
    m.add(slide([(0, 1400), (0.6, 400)], 0.7), BT['drift'] + 0.2, 0.025)
    sad_trombone(m, E('c12', 0.1), 0.05)
    notes(m, S('c13', 0.0), [(74, 1), (72, 1), (74, 1), (72, 1)], 0.16, pluck, 0.035)
    tada(m, W1('c14', 'back', 0, 0.05), 0.05, chord='G')
    waltz(old, S('c15', -0.2), S('c16', -0.3), 0.5, 0.045, mel=CALM, chords=CALM_CH, inst=music_box, oct_=12, chord_inst=None, pad=0.6, button=True)
    waltz(m, S('c16', -0.2), S('c18', -0.3), 0.38, 0.03, mel=CALM, chords=CALM_CH, inst=xylo, chord_inst=pluck, button=True, start_bar=4)
    drone(m, W('c18', 'stopped', 0, 0.3), S('c20', -0.1), 0.08)
    hit(m, W('c19', 'go', 0, 0.0), 'Em', 0.06, 28)
    pulse(m, BT['pop'], BT['tick'][0] - 0.3, 0.5, 0.05, seq=E_PULSE)
    m.add(stab(CHORD['B7'][2] + (71,), 0.8), BT['tick'][2] + 0.6, 0.07); m.add(crash(2.0), BT['tick'][2] + 0.6, 0.04)
    # ---- act 4: Haldor's panic (the pulse), Finn's idea (strings rising), the dive (a crash), the pushes ("Calm Morning"
    # big on strings and celesta), "and stay away!", silence, the BOOM, the fish (xylophone, ta-da), Doom out of air
    # (womp), his threat (a hit), cranking away (his waltz, slow, on the trombone), the facts, Haldor's joke, the true
    # story in sepia, Washington, today, the sunset and the goodbye (the accordion)
    pulse(m, S('d1', 0.0), S('d3', -0.2), 0.42, 0.055, seq=E_PULSE)
    m.add(strings([hz(55), hz(62), hz(67), hz(71)], max(0.6, E('d3', 0.2) - S('d3', 0.0)), att=E('d3') - S('d3') - 0.2, rel=0.4, bright=1500), S('d3', 0.0), 0.05)
    m.add(crash(2.4), BT['dive'] + 0.5, 0.04)
    waltz(m, S('d5', -0.2), E('d7', 0.3), 0.4, 0.05, mel=CALM, chords=CALM_CH, pad=1.0, button=True, bright=1700)
    hit(m, S('d8', 0.0), 'G', 0.05, 31)
    m.add(boom(4.0, 34), BT['boom'] + 0.05, 0.06); m.add(stab(CHORD['Em'][2], 0.6), BT['boom'] + 0.05, 0.05)
    notes(m, BT['fish'] + 0.2, [(79, 1), (83, 1), (86, 1), (91, 2)], 0.14, xylo, 0.04)
    tada(m, E('d10', 0.05), 0.05, chord='G')
    drone(m, S('d11', 0.0), E('d12', 0.0), 0.07)
    womp(m, E('d12', 0.1), 0.06)
    hit(m, W('d13', 'doom', 0, 0.0), 'Em', 0.06, 28)
    waltz(m, S('d14', 0.2), S('d15', -0.2), 0.62, 0.04, mel=IRON, chords=IRON_CH, inst=bone, chord_inst=pluck, button=False)
    waltz(m, S('d15', -0.15), E('d16', 0.2), 0.62, 0.035, mel=IRON, chords=IRON_CH, inst=bone, chord_inst=pluck, button=True, start_bar=4)
    tada(m, E('d17', 0.05), 0.045, chord='G')
    waltz(old, S('d18', -0.2), S('d24', -0.3), 0.5, 0.045, mel=IRON, chords=IRON_CH, inst=music_box, oct_=12, chord_inst=None, pad=0.6, button=True)
    m.add(strings([hz(55), hz(62), hz(67), hz(71)], max(0.6, E('d24', 0.3) - S('d24', 0.0)), att=1.0, rel=1.2, bright=1500), S('d24', 0.0), 0.045)
    m.add(celesta(hz(79), 2.0), W('d24', 'genius', 0, 0.0), 0.045)
    fills(m, S('d25', -0.1), S('d26', -0.2), ['Em', 'C', 'G', 'D'], 0.04, bright=1300)
    waltz(m, S('d26', -0.2), DUR - 1.8, 0.46, 0.045, mel=CALM, chords=CALM_CH, inst=reed, chord_inst=pluck, pad=0.8, mel_gain=0.65, button=True, bright=1500)
    return m.x + lp(old.x, 2600)


# ------------------------------------------------------------------ sound effects (all single, still, centred)
def sweep(f0, f1, dur, decay=8.0):
    n = int(dur * SR); t = t_axis(n)
    return np.sin(2 * np.pi * np.cumsum(np.interp(t, [0, dur], [f0, f1])) / SR) * np.exp(-t * decay) * np.clip(t / 0.003, 0, 1)


def rumble(dur=3.0):  # something big moving below: felt more than heard
    n = int(dur * SR)
    return lp(brown(n), 110) * env(n, [(0, 0), (dur * 0.5, 1), (dur, 0)])


def pour(dur=1.8):  # water running off the iron
    n = int(dur * SR); t = t_axis(n)
    wet = bp(noise(n), 400, 2600) * (0.7 + 0.3 * np.sin(2 * np.pi * 13 * t)) * env(n, [(0, 0), (0.15, 1), (dur, 0)])
    return wet


def surface():  # the iron monster breaking the surface: a low heave, a wide splash, water pouring off
    return lay(rumble(1.6) * 0.8, (splash(1.4), 0.25), (pour(2.2) * 0.5, 0.5))


def hinge(dur=1.4):  # a long rusty squeak (the glass dome opening): a voice-like whine that catches and slips
    n = int(dur * SR); t = t_axis(n)
    f = 520 + 260 * t / dur + 40 * np.sin(2 * np.pi * 5.5 * t)
    catch = 0.6 + 0.4 * (np.sin(2 * np.pi * 31 * t) > -0.3)
    x = (np.sin(2 * np.pi * np.cumsum(f) / SR) + 0.4 * np.sin(4 * np.pi * np.cumsum(f) / SR) + 0.2 * np.sin(6 * np.pi * np.cumsum(f) / SR)) * catch
    return lp(x, 3000) * env(n, [(0, 0), (0.05, 1), (dur - 0.15, 0.8), (dur, 0)])


def bubbles(count=6):
    parts = []
    for i in range(count):
        f = 380 + 120 * i + 60 * rng.random(); parts.append((sweep(f, f * 1.6, 0.07, 30) * (0.5 + 0.5 * rng.random()), i * 0.13 + 0.05 * rng.random()))
    return lay(*parts)


def hatch_clang():  # the iron hatch slammed shut
    return lay(thump(90, 0.4), clang(260, 1.4) * 0.55)


def drill_scrape():  # the iron screw grinding on the planks: a rough scrape and a dull knock through the wood
    return lay(lp(scrape(0.9, 150, 1500), 1800), thump(110, 0.3) * 0.7)


def drips(dur=2.4, count=12):
    parts = []
    for i in range(count):
        f = 1400 + 900 * rng.random(); parts.append((sweep(f, f * 1.3, 0.04, 70) * (0.4 + 0.6 * rng.random()), dur * (i / count) + 0.1 * rng.random()))
    return lay(*parts)


def clunk():  # the oar's blade against the hull
    return lay(thump(150, 0.3), knock(420) * 0.5)


def tick():  # the bomb's clock
    return lay(wood(2300) * 0.6, knock(3200) * 0.3)


def explosion():  # the bomb going off out at sea: a deep thud, a roar of water going up
    return lay(boom(5.0, 36), thump(55, 0.9) * 0.9, (splash(1.6) * 0.8, 0.3), (pour(3.5) * 0.4, 0.8))


def plop():  # a fish landing on the water
    n = int(0.5 * SR); t = t_axis(n)
    return lay(sweep(900, 260, 0.14, 18), (bp(noise(n), 400, 2500) * np.exp(-t * 14) * 0.25, 0.02))


def flop():  # a fish slapping on the deck
    n = int(0.12 * SR); t = t_axis(n)
    slap = bp(noise(n), 700, 3500) * np.exp(-t * 45)
    return lay(slap, (slap * 0.6, 0.18), (slap * 0.4, 0.33), thump(180, 0.12) * 0.5)


def crank(dur=3.0):  # the submarine's crank going round, slowly: a squeaky turn and a ratchet click each time
    parts = []
    for i in range(int(dur / 0.75)):
        parts.append((creak(0.5, 30, 45, 600) * 0.6, i * 0.75)); parts.append((wood(1500) * 0.3, i * 0.75 + 0.45))
    return lay(*parts)


SND = {'surface': surface, 'pour': pour, 'squeak': hinge, 'bubble': bubbles, 'creak': lambda: creak(1.0, 20, 40, 380),
       'rumble': rumble, 'clang': hatch_clang, 'scrape': drill_scrape, 'drips': drips, 'clunk': clunk,
       'splash_s': lambda: splash(0.9)[:int(1.2 * SR)], 'tick': tick, 'splash_big': lambda: splash(1.6), 'boom': explosion,
       'plop': plop, 'flop': flop, 'crank': crank}


# ------------------------------------------------------------------ ambience: steady and low, nothing that rolls or moves
OLD_IDS = ('a15', 'a16', 'a17', 'a18', 'c15', 'd18', 'd19', 'd20', 'd21', 'd22', 'd23', 'd24', 'open: by')


def spans():  # (t0, t1, set, name) from the shot list, neighbours of one kind merged
    out = []
    for ln in open(os.path.join(BUILD, 'shots.txt')):
        p = ln.rstrip('\n').split('\t')
        if len(p) < 4: continue
        t0, t1, st, name = float(p[0]), float(p[1]), p[2], p[3]
        kind = st
        if st == 'pic' and name.startswith(OLD_IDS) and 'today' not in name and 'Hunley' not in name: kind = 'old'
        if st == 'sea' and name[:3] in ('a1:', 'a2:'): kind = 'sail'
        if out and out[-1][2] == kind and abs(out[-1][1] - t0) < 0.05: out[-1][1] = t1
        else: out.append([t0, t1, kind])
    return out


def hush(dur):  # under water: a soft low rumble of the sea, the same in both ears
    n = int(dur * SR)
    return lp(brown(n), 260) * env(n, [(0, 0), (min(0.4, dur / 3), 1), (dur - min(0.4, dur / 3), 1), (dur, 0)])


def hum(dur):  # inside the iron submarine: a close, low hum
    n = int(dur * SR); t = t_axis(n)
    x = lp(brown(n), 140) + 0.05 * np.sin(2 * np.pi * 55 * t)
    return x * env(n, [(0, 0), (min(0.3, dur / 3), 1), (dur - min(0.3, dur / 3), 1), (dur, 0)])


def fx():
    a = Bus()
    for t, name, db in EV['SFX']:
        a.add(norm(SND[name]()), t, 0.3 * 10 ** (db / 20))
    for t0, t1, kind in spans():
        d = t1 - t0
        if d < 0.3: continue
        if kind in ('sea', 'sail'):
            a.add(still_water(d), t0, 0.022)
            if kind == 'sail': a.add(still_wind(d), t0, 0.014)
            scatter(a, t0, t1, 14.0, lambda: creak(0.8, 16, 28, 300), 0.005)   # the still ship, now and then
        elif kind == 'uw':
            a.add(hush(d), t0, 0.05); scatter(a, t0, t1, 3.0, lambda: bubbles(3), 0.012)
        elif kind == 'sub':
            a.add(hum(d), t0, 0.05)
        elif kind == 'in':
            a.add(room(d), t0, 0.05); scatter(a, t0, t1, 6.0, lambda: creak(0.8, 16, 28, 300), 0.008)
        elif kind == 'old':
            a.add(crackle(d, 30, 900, 6000), t0, 0.008)
    return a.x


# ------------------------------------------------------------------ mix (as Ep9-11: voices on top, the bed ducked 11 dB under them)
if __name__ == '__main__':
    if CFG.get('estimate') and '--estimate' not in sys.argv:
        sys.exit('build/ep12/timeline.json is an estimate: run ep12_timing.py on the takes first (or pass --estimate to test)')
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
