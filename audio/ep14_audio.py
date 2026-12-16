#!/usr/bin/env python3
"""LOST LEGENDS Ep. 014 soundtrack: "What If MrBeast Challenged Our Pirate Crew?"
Every cue sits on the voice timeline (build/ep14/timeline.json, audio/ep14_timing.py) and on the beats and sound
effects in film/js/ep14/events.js, the same numbers the picture uses, so music and effects land on the action. The
ambience follows the shot list (build/ep14/shots.txt, written by `EP=14 node render/render.mjs shots`).

Voices (LOCKED, audio/voices/cast.json): the narrator, MrBeast (actor `host`, a fan-parody voice, NOT his real voice),
Bosun Haldor and Finn are the voicebank takes, trimmed and levelled by ep14_timing.py (build/ep14/aud), dry and close.

The sound is CALM (Dec 2026): one soft, even wash under the sea shots, nothing that rolls or moves left and right, one
soft gust when the squall hits. The squall's rain is one steady hiss (no gusting rhythm). The real sounds (the boat's
bump, the tackle, the chest landing, the lid, the coins, Haldor's stomach, the chest sliding) are single and centred.

The music: "Giveaway" (C major, 3/4, written for this episode), bright on celesta and xylophone for the day, slow on the
music box at night, on the accordion for the share-out and the end; "Squall" (D minor, 3/4) on low strings with a
pulse for the storm. The pirate history is the same tunes, low-passed like an old record.
Usage: voicebank say/report && cbenv python audio/ep14_timing.py && EP=14 node render/render.mjs shots > build/ep14/shots.txt
       && python3 audio/ep14_audio.py"""
import json, os, subprocess, sys
os.environ['EP'] = '14'
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
import build_audio as B
from build_audio import (SR, N, DUR, CFG, BUILD, ROOT, Bus, rng, t_axis, lp, hp, bp, noise, pink, brown, env, norm,
                         strings, celesta, creak, thump, coins)
from ep5_audio import hz, glass
from ep7_audio import pluck, pluck_bass, knock, scrape
from ep8_audio import (reed, stab, tuba, xylo, crash, slide, wood, CHORD, notes, tada, lay, voices, write, growl)
from ep9_audio import waltz, sparkle, music_box, uhoh, womp, pulse, still_wind, still_water, scatter
os.environ['EP'] = '14'

LINES = {L['id']: L for L in CFG['lines']}
def S(i, o=0.0): return LINES[i]['at'] + o
def E(i, o=0.0): return LINES[i]['at'] + LINES[i]['dur'] + o

EV = json.loads(subprocess.run(['node', '-e', "import('./film/js/ep14/events.js').then(m => console.log(JSON.stringify("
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
CHORD.update({'G': (43, 38, (62, 67, 71)), 'Em': (40, 35, (64, 67, 71)), 'A7': (33, 40, (61, 64, 67)),
              'Dm': (38, 45, (62, 65, 69)), 'Bb': (34, 41, (62, 65, 70))})
# "Giveaway" (crotchets, 3 a bar, 12 bars)
GIVE = [(72, 1), (76, 1), (79, 1), (79, 2), (77, 1), (76, 1), (74, 1), (72, 1), (74, 3),
        (72, 1), (76, 1), (79, 1), (81, 2), (79, 1), (77, 1), (76, 1), (74, 1), (72, 3),
        (77, 1), (76, 1), (74, 1), (76, 2), (72, 1), (74, 1), (71, 1), (67, 1), (72, 3)]
GIVE_CH = ['C', 'G', 'Am', 'F', 'C', 'F', 'G', 'C', 'F', 'C', 'G', 'C']
# "Squall" (8 bars)
SQ = [(62, 2), (65, 1), (69, 3), (67, 2), (65, 1), (64, 3), (62, 2), (65, 1), (70, 2), (69, 1), (67, 1), (65, 1), (64, 1), (62, 3)]
SQ_CH = ['Dm', 'Dm', 'C', 'A7', 'Dm', 'Bb', 'A7', 'Dm']
D_PULSE = (38, 38, 45, 38)


def drone(m, t0, t1, gain, notes_=(26, 33, 38), bright=300):  # a low cello hold
    if t1 - t0 > 0.4: m.add(strings([hz(q) for q in notes_], t1 - t0, att=min(1.5, (t1 - t0) * 0.4), rel=1.2, bright=bright), t0, gain)


def hit(m, t, ch='Dm', g=0.06, low=26):  # a stab with a low tuba under it
    m.add(stab(CHORD[ch][2], 0.5), t, g); m.add(tuba(hz(low), 1.0), t, g * 1.8)


def rise(m, t0, t1, gain, ch=(48, 55, 60, 64), bright=1500):  # strings swelling up to a point (a cliffhanger)
    if t1 - t0 > 0.5: m.add(strings([hz(q) for q in ch], t1 - t0, att=(t1 - t0) * 0.9, rel=0.3, bright=bright), t0, gain)


def cliff(m, t, gain=0.06, ch='A7'):  # the act ends: a held chord with a cymbal
    m.add(stab(CHORD[ch][2] + (69,), 0.8), t, gain); m.add(crash(2.0), t, gain * 0.6); m.add(tuba(hz(33), 1.2), t, gain * 1.6)


def question(m, t, gain=0.025):  # a slide whistle going up (a puzzled "huh?")
    m.add(slide([(0, 500), (0.35, 1100)], 0.4), t, gain)


def warm(m, t0, t1, gain, ch=(36, 48, 55, 64, 67), bright=1400):  # warm open strings (C major)
    if t1 - t0 > 0.6: m.add(strings([hz(q) for q in ch], t1 - t0, att=min(2.0, (t1 - t0) * 0.4), rel=1.2, bright=bright), t0, gain)


def score():
    m, old = Bus(), Bus()      # old: the pirate history (Kidd, the articles, Vane, the shares), low-passed like an old record
    G = dict(mel=GIVE, chords=GIVE_CH)
    # ---- cold open: a soft pulse under the question, MrBeast's challenge (a hit on the slam), "that's MrBeast" (ta-da),
    # the promise (glass)
    pulse(m, 0.3, S('o2', -0.2), 0.55, 0.04, seq=(36, 36, 43, 36))
    m.add(xylo(hz(79), 0.5), W('o1', 'gold', 0, 0.0), 0.03); m.add(xylo(hz(84), 0.5), W('o1', 'gold', 0, 0.15), 0.03)
    hit(m, E('o2', -0.1), 'C', 0.06, 24)
    tada(m, W('o3', 'cartoon', 0, 0.3), 0.04, chord='C')
    m.add(glass(hz(84), 3.0), W('o3', 'by', 0, 0.0), 0.035); drone(m, W('o3', 'by', 0, 0.0), E('o3', 0.4), 0.05, notes_=(36, 43))
    # ---- act 1: the morning ("Giveaway" on celesta), the bump, "it's really heavy", the three tries (plucks going down,
    # then womp), gold is heavy (light), the tackle (xylophone climbing as it comes up), the landing (a hit), the count
    # (a pulse), the lid (ta-da and sparkles), the map (huh?), "we spend it" (a stab), the history (old record), the
    # challenge (a pulse), four hands (a hit), "somebody still had to sail the ship" (cliffhanger)
    waltz(m, S('a1', -0.3), S('a4', -0.2), 0.42, 0.035, **G, pad=0.6, button=False, bright=1500)
    question(m, E('a3', 0.05), 0.02)
    waltz(m, S('a5', -0.1), BT['try1'] - 0.1, 0.42, 0.025, **G, inst=xylo, chord_inst=pluck, button=False, start_bar=4)
    for i, b in enumerate(('try1', 'try2', 'try3')): m.add(tuba(hz(31 - 2 * i), 0.5), BT[b] + 0.35, 0.05)
    womp(m, E('a6', 0.05), 0.05)
    waltz(m, S('a7', -0.2), S('a8', -0.2), 0.42, 0.025, **G, inst=celesta, chord_inst=pluck, button=True)
    waltz(m, S('a8', -0.1), BT['hoist'] - 0.1, 0.42, 0.025, **G, inst=xylo, chord_inst=pluck, button=False, start_bar=4)
    notes(m, BT['hoist'], [(60, 1), (64, 1), (67, 1), (72, 1), (76, 1), (79, 1)], (BT['over'] - BT['hoist']) / 6, xylo, 0.03)
    hit(m, BT['land'], 'C', 0.05, 24)
    pulse(m, BT['count'], BT['open'] - 0.2, 0.4, 0.05, seq=(36, 43, 36, 43))
    tada(m, BT['open'] + 0.3, 0.05, chord='C'); sparkle(m, BT['open'] + 0.6, E('a11', 0.3), 2.0, 0.018)
    warm(m, BT['open'] + 0.3, E('a11', 0.5), 0.035)
    question(m, E('a13', 0.05))
    m.add(stab(CHORD['G'][2], 0.3), W('a14', 'spend', 0, 0.0), 0.04)
    waltz(old, S('a15', -0.1), S('a18', -0.3), 0.5, 0.035, **G, inst=music_box, oct_=12, chord_inst=None, pad=0.5, button=True)
    pulse(m, S('a18', 0.0), E('a19', -0.5), 0.45, 0.045, seq=(36, 36, 43, 36))
    tada(m, W('a19', 'gold', 0, 0.1), 0.045, chord='C')
    waltz(m, S('a20', -0.1), BT['hands'] - 0.2, 0.42, 0.022, **G, inst=celesta, chord_inst=pluck, button=False, start_bar=8)
    hit(m, BT['hands'] + 0.55, 'C', 0.05, 24)
    rise(m, S('a21', 0.0), E('a21', 0.1), 0.05, ch=(50, 57, 62, 65)); cliff(m, E('a21', 0.15), 0.05, 'A7')
    # ---- act 2: the offers ("Giveaway" on xylophone), the chicken (huh?), the stomach (womp), the biscuit and the
    # weevils (on the accordion), "I'm staying right here" (a stab), the telescope (huh?), Finn says no (ta-da), the eye
    # (uh-oh), the articles (old record), "insurance? amazing!" (ta-da), the sky goes dark (the drone and a hit), the
    # squall coming (the pulse), four pirates who can't let go (cliffhanger)
    waltz(m, S('b1', -0.3), S('b2', -0.2), 0.42, 0.03, **G, inst=xylo, chord_inst=pluck, pad=0.4, button=False)
    question(m, E('b2', 0.05))
    womp(m, BT['growl'] + 1.6, 0.045)
    waltz(m, S('b4', -0.1), S('b6', -0.2), 0.42, 0.024, **G, inst=reed, chord_inst=pluck, mel_gain=0.6, button=True, start_bar=4)
    m.add(stab(CHORD['C'][2], 0.3), W('b6', 'staying', 0, 0.0), 0.04)
    question(m, E('b7', 0.05))
    tada(m, E('b8', 0.0), 0.035, chord='C')
    uhoh(m, E('b10', 0.05), 0.06)
    waltz(old, S('b12', -0.1), S('b15', -0.3), 0.5, 0.035, **G, inst=music_box, oct_=12, chord_inst=None, pad=0.5, button=True, start_bar=4)
    tada(m, W('b15', 'amazing', 0, 0.2), 0.045, chord='C')
    warm(m, S('b16', -0.1), BT['dark'] - 0.2, 0.03)
    question(m, E('b16b', 0.05), 0.03)                  # ... sailing in big, slow circles (huh?)
    hit(m, BT['dark'] + 0.2, 'Dm', 0.05, 26); drone(m, BT['dark'] + 0.2, S('b19', 0.0), 0.07)
    pulse(m, BT['squall'], E('b19', -0.2), 0.45, 0.05, seq=D_PULSE)
    rise(m, S('b19', 0.0), E('b19', 0.1), 0.05, ch=(50, 57, 62, 65)); cliff(m, E('b19', 0.15), 0.06, 'A7')
    # ---- act 3: the squall ("Squall" on low strings and the pulse), Crane lets go (a hit), "the captain is out!" (a stab),
    # Vane (old record), Crane at the wheel (strings rising), Ruth up the rigging (xylophone climbing), "two left" (a hit),
    # the slide (trembling strings to the stop), calm (the strings open into C), "now I'm making it harder" (uh-oh),
    # "his biggest offer yet" (cliffhanger)
    drone(m, S('c1', -0.4), BT['crane'], 0.07)
    waltz(m, S('c1', -0.3), BT['crane'] - 0.2, 0.5, 0.025, mel=SQ, chords=SQ_CH, inst=celesta, chord_inst=None, bass=pluck_bass, pad=0.8, button=False, bright=900)
    hit(m, BT['crane'] + 0.1, 'Dm', 0.05, 26)
    m.add(stab(CHORD['A7'][2], 0.3), W('c3', 'walked', 0, 0.0), 0.04)
    waltz(old, S('c4', -0.1), S('c6', -0.2), 0.55, 0.03, mel=SQ, chords=SQ_CH, inst=music_box, oct_=12, chord_inst=None, pad=0.5, button=True)
    rise(m, S('c6', 0.0), E('c6', 0.1), 0.045, ch=(50, 57, 62, 69), bright=1100)
    notes(m, BT['ruth'] + 0.3, [(62, 1), (65, 1), (69, 1), (74, 1), (77, 1), (81, 1)], 0.16, xylo, 0.028)
    drone(m, S('c7b', -0.1), S('c8', 0.0), 0.04)          # reefing, up in the rain
    hit(m, W('c8', 'two', 1, 0.0), 'Dm', 0.045, 26)
    pulse(m, S('c9', -0.1), BT['slide'], 0.45, 0.05, seq=D_PULSE)
    m.add(strings([hz(38), hz(45), hz(50), hz(53)], max(0.6, BT['stop'] - BT['slide']), att=0.8, rel=0.2, bright=800, trem=6), BT['slide'], 0.055)
    drone(m, S('c10', -0.2), BT['stop'], 0.05)
    hit(m, BT['stop'] + 0.05, 'A7', 0.05, 33)
    warm(m, BT['calm'] + 0.2, E('c13', 0.6), 0.045, bright=1700)
    m.add(celesta(hz(79), 2.5), W('c13', 'sunshine', 0, 0.0), 0.035); m.add(celesta(hz(84), 2.5), W('c13', 'sunshine', 0, 0.3), 0.035)
    tada(m, W('c14', 'insane', 0, 0.3), 0.045, chord='C')
    uhoh(m, E('c14', 0.05), 0.06)
    rise(m, S('c15', 0.0), E('c15', 0.1), 0.05, ch=(48, 55, 60, 64)); cliff(m, E('c15', 0.15), 0.055, 'A7')
    # ---- act 4: the night ("Giveaway" slow on the music box, a low hold), the ship offer (glass), Haldor decides (warm
    # strings), "and he let go" (one celesta note), Finn wins (ta-da), the twist (glass, a hit), Finn shares it (warm),
    # "the best thing I've ever seen" (ta-da), the shares (old record), "the pirate way!" (ta-da), the share-out ("Giveaway"
    # on the accordion)
    drone(m, BT['night'], S('d2', 0.0), 0.05, notes_=(36, 43))
    waltz(m, BT['night'] + 0.2, S('d2', -0.2), 0.6, 0.026, **G, inst=music_box, oct_=12, chord_inst=None, pad=0.6, button=False, bright=900)
    m.add(celesta(hz(84), 2.5), W('d1b', 'nap', 0, 0.05), 0.03); m.add(celesta(hz(79), 2.5), W('d1b', 'nap', 0, 0.4), 0.03)   # a little nap (twinkle)
    m.add(glass(hz(81), 3.0), W('d2', 'ship', 0, 0.0), 0.03)
    waltz(m, S('d3', -0.1), S('d5', -0.2), 0.6, 0.022, **G, inst=music_box, oct_=12, chord_inst=None, pad=0.6, button=False, bright=900, start_bar=4)
    warm(m, S('d5', 0.0), E('d5', 0.4), 0.035, ch=(41, 53, 60, 65, 69), bright=1100)
    m.add(celesta(hz(76), 3.0), BT['letgo'] + 0.3, 0.04)
    tada(m, BT['win'] + 0.3, 0.05, chord='C')
    m.add(glass(hz(84), 3.0), S('d8', 0.1), 0.035); hit(m, W('d8', 'keep', 0, 0.0), 'Am', 0.04, 33)
    warm(m, S('d9', -0.1), E('d9', 0.4), 0.04, bright=1500)
    tada(m, W('d10', 'best', 0, 0.0), 0.045, chord='C')
    waltz(old, S('d11', -0.1), S('d14', -0.3), 0.45, 0.035, **G, inst=music_box, oct_=12, chord_inst=None, pad=0.5, button=True, start_bar=8)
    tada(m, W('d14', 'pirate', 0, 0.1), 0.045, chord='C')
    waltz(m, S('d15', -0.2), S('e1', -0.3), 0.42, 0.034, **G, inst=reed, chord_inst=pluck, pad=0.6, mel_gain=0.65, button=True, bright=1500)
    # ---- act 5: the true part (glass, then "Giveaway" soft on celesta), the question (huh?), the goodbye (accordion)
    m.add(glass(hz(79), 3.0), S('e1', 0.2), 0.03)
    waltz(m, S('e2', -0.1), S('e4', -0.3), 0.5, 0.024, **G, inst=celesta, chord_inst=pluck, pad=0.5, button=True, start_bar=4)
    question(m, E('e4', 0.0), 0.02)
    waltz(m, S('e5', -0.2), DUR - 1.8, 0.42, 0.04, **G, inst=reed, chord_inst=pluck, pad=0.7, mel_gain=0.65, button=True, bright=1500)
    return m.x + lp(old.x, 2600)


# ------------------------------------------------------------------ sound effects (all single, still, centred)
def boat_knock():  # the rowing boat bumping the hull: a hollow wooden knock
    return lay(thump(180, 0.25), knock(320) * 0.6, (knock(260) * 0.3, 0.12))


def strain():  # a rope and wood straining under a weight that will not move
    return creak(1.1, 12, 22, 260)


def lid():  # the heavy lid: a hinge creak, then it falls back with a soft clunk
    return lay(creak(0.6, 30, 50, 700) * 0.7, (thump(160, 0.2) * 0.6, 0.55))


def gust():  # the squall arriving: one soft rush of air (not a whoosh across the stereo)
    n = int(2.4 * SR); t = t_axis(n)
    return bp(pink(n), 250, 1600) * env(n, [(0, 0), (0.9, 1), (2.4, 0)])


def rain_bed(dur):  # steady rain on the deck and the sea: an even hiss and a soft patter (no rhythm, no gusting)
    n = int(dur * SR)
    x = bp(noise(n), 1200, 7000) * 0.5 + lp(pink(n), 900) * 0.5
    drops = np.zeros(n); k = 0
    while k < n - 400:
        dl = int(0.003 * SR); tb = t_axis(dl); drops[k:k + dl] += np.sin(2 * np.pi * (2000 + 2500 * rng.random()) * tb) * np.exp(-tb * 900) * rng.random()
        k += int(SR * (0.004 + 0.02 * rng.random()))
    x = x + bp(drops, 1500, 6000) * 0.6
    return x * env(n, [(0, 0), (min(1.5, dur / 3), 1), (dur - min(1.5, dur / 3), 1), (dur, 0)])


SND = {'knock': boat_knock, 'strain': strain, 'creak': lambda: creak(1.4, 14, 26, 320), 'thump': lambda: thump(110, 0.35),
       'lid': lid, 'coins': lambda: coins(1.2, 22), 'growl': lambda: growl(1.8), 'gust': gust,
       'scrape': lambda: scrape(2.0, 200, 1800)}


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
            if BT['dark'] - 0.3 <= t0 < BT['calm'] - 0.3: kind = 'squall'
            elif BT['night'] - 0.3 <= t0 < S('d11', -0.5): kind = 'night'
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
            a.add(still_water(d), t0, 0.02); a.add(still_wind(d), t0, 0.01)
            scatter(a, t0, t1, 14.0, lambda: creak(0.8, 16, 28, 300), 0.005)    # the ship, now and then
        elif kind == 'squall':
            a.add(rain_bed(d), t0, 0.022 if t0 >= BT['squall'] - 1.0 else 0.006); a.add(still_wind(d, 300), t0, 0.016)
            scatter(a, t0, t1, 9.0, lambda: creak(1.0, 12, 22, 280), 0.006)
        elif kind == 'night':
            a.add(still_water(d), t0, 0.012); a.add(still_wind(d, 300), t0, 0.006)
            scatter(a, t0, t1, 16.0, lambda: creak(0.8, 16, 28, 300), 0.004)
    return a.x


# ------------------------------------------------------------------ mix (as Ep9-13: voices on top, the bed ducked 11 dB under them)
if __name__ == '__main__':
    if CFG.get('estimate') and '--estimate' not in sys.argv:
        sys.exit('build/ep14/timeline.json is an estimate: run ep14_timing.py on the takes first (or pass --estimate to test)')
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
