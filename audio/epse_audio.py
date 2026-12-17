#!/usr/bin/env python3
"""THE SECOND ENVELOPE (anime short) soundtrack: score, sound effects, ambience and the 12 dialogue lines.
Every time comes from the film itself (film/js/epse/shots.js: SHOTS, CUES, SFX, MUSIC, AMB), so the sound lands on
the picture. The voices are the locked voicebank takes (Kaito = `hero`, Daichi = `buddy`, Saeki = `boss`), trimmed and
levelled by audio/epse_timing.py into build/epse/aud: dry and close, centred, no reverb.

The film is told mostly without words, so the music carries it. It is all original, written for this film:
  "Two Tickets" (D major; flute over koto-like plucked strings and a string pad): the brothers' theme, warm by day,
  on the music box when it is soft, on a lone flute in D minor when it is sad, on full strings and taiko at the end.
  "Envelope" (D minor): a low heartbeat pulse, cello holds and a few taiko hits for the gang and the hunt.
  "Tiptoe": plucked low strings and a woodblock for the comedy (the noodles, the cat, the barrel, the post).
Calm sound (CLAUDE.md, Dec 2026): ambience is steady and low (no rhythmic swells, nothing moving left and right),
rain is one even hiss, water only under the shots that show water, and only a couple of soft whooshes in the film.
Usage: cbenv python audio/epse_timing.py && python3 audio/epse_audio.py"""
import json, os, subprocess, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.environ['EP'] = 'se'
BUILD = os.path.join(ROOT, 'build', 'epse')

# ------------------------------------------------------------------ the film's numbers -> build/epse/timeline.json
FILM = json.loads(subprocess.run(['node', '-e', "import('./film/js/epse/shots.js').then(m => console.log(JSON.stringify({"
                                  "D: m.DURATION, SH: m.SHOTS.map(s => [s.t0, s.t1, s.set, s.name, s.tod || '', (s.fx && s.fx.rain) || 0]),"
                                  "CUES: m.CUES, SFX: m.SFX, MUSIC: m.MUSIC})))"], cwd=ROOT, capture_output=True, text=True, check=True).stdout)
TIMING = json.loads(subprocess.run(['node', '-e', "import('./film/js/epse/timing.js').then(m => console.log(JSON.stringify(m.LINES)))"],
                                   cwd=ROOT, capture_output=True, text=True, check=True).stdout)
if __name__ == '__main__':
    os.makedirs(BUILD, exist_ok=True)
    json.dump({'duration': FILM['D'], 'estimate': any('ESTIMATE' in l for l in open(os.path.join(ROOT, 'film/js/epse/timing.js')).readlines()[:1]),
               'lines': [{'id': c['id'], 'who': TIMING[c['id']]['who'], 'at': c['t'], 'dur': TIMING[c['id']]['dur'], 'text': TIMING[c['id']]['text']}
                         for c in FILM['CUES']]}, open(os.path.join(BUILD, 'timeline.json'), 'w'), indent=1)

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
import build_audio as B
from build_audio import (SR, N, DUR, CFG, Bus, rng, t_axis, lp, hp, bp, noise, pink, brown, env, norm, strings, celesta,
                         bell, taiko, boom, creak, thump, thunder, paper, babble, whoosh)
from ep5_audio import hz, glass
from ep7_audio import pluck, pluck_bass, knock, scrape, ship_bell, splash, clang, snore, clap, murmur, deck_step
from ep8_audio import stab, tuba, xylo, crash, slide, wood, notes, lay, voices, write
from ep9_audio import music_box, pulse, still_wind, still_water, room, scatter, run_deck
os.environ['EP'] = 'se'

SHOT = {}
for t0, t1, st, name, tod, rain in FILM['SH']: SHOT.setdefault(name, (t0, t1))
def T(name, o=0.0): return SHOT[name][0] + o          # a shot's start (+ offset)
def TE(name, o=0.0): return SHOT[name][1] + o         # ... and its end
LINES = {}
for L in CFG['lines']: LINES.setdefault(L['id'], L)
def S(i, o=0.0): return LINES[i]['at'] + o
def E(i, o=0.0): return LINES[i]['at'] + LINES[i]['dur'] + o


# ------------------------------------------------------------------ instruments
def flute(f, dur):  # a breathy bamboo flute: a soft sine with a little octave, breath noise and a late, gentle vibrato
    n = int(dur * SR); t = t_axis(n)
    vib = 1 + 0.006 * np.sin(2 * np.pi * 5.0 * t) * np.clip((t - 0.25) / 0.4, 0, 1)
    ph = 2 * np.pi * np.cumsum(f * vib) / SR
    x = np.sin(ph) + 0.18 * np.sin(2 * ph) + 0.05 * np.sin(3 * ph)
    br = bp(noise(n), f * 1.2, min(f * 5, 15000)) * 0.08
    e = env(n, [(0, 0), (min(0.09, dur * 0.3), 1), (max(0.1, dur - 0.12), 0.85), (dur, 0)])
    return (x + br) * e


def koto(f, dur=1.2):  # a plucked silk string: bright attack, quick decay, a slight pitch bend down at the start
    n = int(dur * SR); t = t_axis(n)
    ff = f * (1 + 0.012 * np.exp(-t * 30))
    ph = 2 * np.pi * np.cumsum(ff) / SR
    x = sum(a * np.sin(k * ph) * np.exp(-t * (3.5 + k * 1.8)) for k, a in ((1, 1), (2, 0.5), (3, 0.3), (4, 0.15), (5, 0.08)))
    return x * np.clip(t / 0.002, 0, 1) + bp(noise(n), 2000, 6000) * np.exp(-t * 200) * 0.1


def piano(f, dur=2.0): return bell(f, dur, ((1, 1, 1.4), (2.0, 0.35, 2.2), (3.0, 0.12, 3.5), (4.0, 0.05, 5)))


def pad(m, t0, t1, ch, gain, bright=1300, att=1.5, trem=0.0):  # a string chord held over a span
    if t1 - t0 > 0.5: m.add(strings([hz(q) for q in ch], t1 - t0, att=min(att, (t1 - t0) * 0.4), rel=min(1.5, (t1 - t0) * 0.4), bright=bright, trem=trem), t0, gain)


CH = {'D': (38, 50, 57, 62, 66), 'Bm': (35, 47, 54, 59, 62), 'G': (31, 43, 55, 59, 62), 'A': (33, 45, 52, 57, 61),
      'Dm': (38, 50, 57, 62, 65), 'Bb': (34, 46, 53, 58, 62), 'Gm': (31, 43, 55, 58, 62), 'A7': (33, 45, 52, 55, 61),
      'F': (29, 41, 53, 57, 60), 'C': (36, 48, 55, 60, 64), 'Em': (28, 40, 52, 55, 59)}
# "Two Tickets": (midi, beats); 8 bars of 4, chords one a bar
TT = [(69, 1), (74, 1), (76, 1), (78, 1), (78, 2), (76, 1), (74, 1), (76, 3), (69, 1),
      (71, 1), (74, 1), (76, 1), (81, 1), (78, 3), (76, 1), (74, 2), (76, 1), (71, 1), (74, 4)]
TT_CH = ['D', 'Bm', 'G', 'A', 'D', 'Bm', 'G', 'D']
TTm = [(q - 1 if q in (78, 71) else q, l) for q, l in TT]       # the same tune in D minor (F, Bb)
TTm_CH = ['Dm', 'Bb', 'Gm', 'A7', 'Dm', 'Bb', 'Gm', 'Dm']


def theme(m, t0, t1, beat, gain, mel=TT, chords=TT_CH, inst=flute, arp=koto, arp_gain=0.5, pad_gain=0.6, bright=1400, oct_=0, bass=True):
    """The tune with its chords, looped from t0 and cut (with a short fade) at t1."""
    part = Bus.__new__(Bus); part.x = np.zeros((2, N)); bar = 4 * beat; t, k = t0, 0
    while t < t1 - 0.3:
        ch = CH[chords[k % len(chords)]]
        if pad_gain: part.add(strings([hz(q) for q in ch[1:]], bar + 0.4, att=0.5, rel=0.5, bright=bright), t, gain * pad_gain)
        if bass: part.add(pluck_bass(hz(ch[0]), bar * 0.9), t, gain * 0.8)
        if arp:
            for j in range(8): part.add(arp(hz(ch[1 + (0, 1, 2, 3, 2, 1, 2, 3)[j]] + 12), 1.0), t + j * beat / 2, gain * arp_gain * (1.0 if j % 2 == 0 else 0.7))
        t += bar; k += 1
    if inst:
        t, k = t0, 0
        while t < t1 - 0.3:
            q, l = mel[k % len(mel)]
            if t + l * beat > t1 + 0.2: break
            part.add(inst(hz(q + oct_), l * beat * 0.95), t, gain); t += l * beat; k += 1
    i1 = int(t1 * SR); f = int(0.6 * SR)
    if i1 < N:
        part.x[:, i1:min(N, i1 + f)] *= np.linspace(1, 0, min(N, i1 + f) - i1); part.x[:, i1 + f:] = 0
    m.x += part.x


def drums(m, t0, t1, step, gain, pat='x..x..x.', f0=64):  # taiko: x = hit, o = soft hit, . = rest
    t, k = t0, 0
    while t < t1 - 0.05:
        c = pat[k % len(pat)]
        if c == 'x': m.add(taiko(1.6, f0), t, gain)
        elif c == 'o': m.add(taiko(1.0, f0 * 1.4), t, gain * 0.45)
        t += step; k += 1


def ostinato(m, t0, t1, seq, step, gain, inst=koto):
    t, k = t0, 0
    while t < t1 - 0.05: m.add(inst(hz(seq[k % len(seq)]), step * 2.5), t, gain); t += step; k += 1


def hold(m, t0, t1, ch, gain, bright=500, trem=0.0): pad(m, t0, t1, ch, gain, bright, att=1.2, trem=trem)
def hit(m, t, gain=0.08, low=38): m.add(taiko(2.0, 58), t, gain * 1.5); m.add(boom(3.0, hz(low) / 2 if low else 44), t, gain); m.add(stab((62, 65, 69), 0.5), t, gain * 0.5)
def swell(m, t0, t1, ch, gain, bright=1600): (t1 - t0 > 0.5) and m.add(strings([hz(q) for q in ch], t1 - t0, att=(t1 - t0) * 0.9, rel=0.2, bright=bright), t0, gain)
def sting(m, t, gain=0.05): m.add(crash(2.2), t, gain * 0.6); m.add(stab(CH['A7'][2:], 0.6), t, gain); m.add(tuba(hz(33), 1.2), t, gain * 1.5)
def tiptoe(m, t0, t1, gain, step=0.32):  # sneaking: low plucks up and down, a woodblock on the off-beat
    seq = (38, 45, 41, 45, 38, 45, 43, 45); t, k = t0, 0
    while t < t1 - 0.1:
        m.add(pluck_bass(hz(seq[k % 8] + 12), step * 1.2), t, gain)
        if k % 2: m.add(wood(1100), t, gain * 0.25)
        t += step; k += 1


def score():
    m = Bus(); D = DUR
    # ---- cold open (v2): the chase over the rooftops (taiko under a low hold), the leap, the landing; Daichi's back,
    # "Took you long enough", the blade drawn; Kaito trembling; Saeki's order (a hit); the swing, the white-out
    hold(m, T('open run'), T('valley day'), (26, 38, 45), 0.055)
    drums(m, T('open run'), T('open land', 0.4), 0.32, 0.05, pat='x.xox.xo')
    ostinato(m, T('open run'), T('open land', 0.2), (50, 53, 57, 53), 0.16, 0.022, inst=pluck)
    hit(m, T('open land', 0.15), 0.07)
    pulse(m, T('open h1'), T('open h2'), 0.75, 0.05, seq=(38, 38, 45, 38))
    swell(m, T('open tremble'), T('open h2'), (50, 57, 62, 65, 69), 0.05)
    hit(m, T('open h2', 0.1), 0.08)
    swell(m, T('open swing'), T('open swing', 2.3), (50, 57, 62, 65, 70), 0.07)
    m.add(crash(2.2), T('open swing', 2.3), 0.03)
    # ---- act 1: the village by day (the theme), the kids by the river (music box), the hands (glass), the sparring and
    # the ramen stand (comedy: xylophone, "Tiptoe" for the cat), the chase, the splash, the sunset meal (the theme, soft)
    theme(m, T('valley day', 0.2), T('river kids'), 0.5, 0.045)
    theme(m, T('river kids'), T('kids hands clasp'), 0.55, 0.04, inst=music_box, oct_=12, arp=None, pad_gain=0.5)
    m.add(glass(hz(81), 3.5), T('kids hands clasp', 1.4), 0.045); m.add(glass(hz(86), 3.0), T('adult hands clasp', 0.1), 0.035)
    ostinato(m, T('spar charge'), T('spar up', 1.0), (62, 69, 74, 69), 0.2, 0.025, inst=pluck)
    m.add(tuba(hz(31), 0.5), T('spar charge', 2.6), 0.05); m.add(tuba(hz(26), 1.0), T('spar charge', 2.95), 0.05)
    theme(m, T('spar up', 1.0), T('noodle toss', 1.0), 0.42, 0.032, inst=xylo, oct_=0, arp=pluck, arp_gain=0.4, pad_gain=0.3)
    notes(m, T('noodle toss', 1.0), [(74, 1), (78, 1), (81, 1), (86, 2)], 0.12, xylo, 0.04)
    m.add(slide([(0, 1400), (0.6, 400)], 0.7), T('noodle toss', 2.2), 0.025)
    m.add(tuba(hz(31), 0.5), T('noodle toss', 3.3), 0.06); m.add(tuba(hz(30), 1.0), T('noodle toss', 3.7), 0.06)   # womp womp
    theme(m, T('kaito r2'), T('cat steals'), 0.42, 0.025, inst=None, arp=pluck, arp_gain=0.4, pad_gain=0.3)
    tiptoe(m, T('cat steals', 0.3), T('cat steals', 3.4), 0.04)
    sting(m, T('cat steals', 3.4), 0.05)
    ostinato(m, T('daichi r4'), T('bridge leap', 3.0), (62, 69, 74, 69, 65, 69, 74, 77), 0.2, 0.028, inst=pluck)
    drums(m, T('chase'), T('bridge leap', 3.0), 0.4, 0.04, pat='xoxo')
    m.add(slide([(0, 600), (0.9, 1500), (1.5, 300)], 1.6), T('bridge leap', 1.6), 0.025)
    m.add(tuba(hz(26), 1.4), T('bridge leap', 3.2), 0.06)
    theme(m, T('kaito r5'), T('pull out', 3.8), 0.42, 0.028, inst=xylo, arp=pluck, arp_gain=0.35, pad_gain=0.3)
    theme(m, T('sunset r7'), T('guards arrive', 1.0), 0.6, 0.035, inst=flute, arp=koto, arp_gain=0.35, pad_gain=0.6, bright=1100)
    # ---- the guards: the tune stops, a low hold; "we promised" (strings, piano), the walk away (the theme in minor)
    hold(m, T('guards arrive', 1.2), T('promise'), (26, 38, 44), 0.05)
    pad(m, T('promise'), T('walk away'), CH['Bm'][1:], 0.035, bright=1100)
    m.add(piano(hz(74), 3), S('d2', 0.1), 0.04); m.add(piano(hz(78), 3), S('d2', 0.8), 0.03)
    theme(m, T('walk away'), T('gate shuts', 2.0), 0.7, 0.035, mel=TTm, chords=TTm_CH, inst=flute, arp=None, pad_gain=0.55, bright=900)
    m.add(boom(4, 40), T('gate shuts', 2.0), 0.06)
    # ---- act 2: the gang house (pulse and cello), tea, the bow, b1 and b5, the envelope, the target (hit), the station
    # (the pulse quickening), the train, black, the empty platform, the hands, the mirror, Daichi with ramen (music box),
    # the second cup, the second envelope, Daichi's photo (impact), Kaito's face, b7 (cliffhanger)
    hold(m, T('gang house night'), T('station'), (26, 38, 45), 0.05)
    pulse(m, T('gang house night', 1.0), T('envelope slides'), 0.9, 0.04)
    m.add(taiko(1.6, 58), T('envelope slides', 0.5), 0.06)
    pulse(m, T('envelope slides', 1.0), T('station'), 0.75, 0.045)
    hit(m, T('photo target', 0.05), 0.06)
    pulse(m, T('station'), T('train passes'), 0.6, 0.05, seq=(38, 38, 41, 38, 38, 38, 45, 38))
    drums(m, T('target tie'), T('train passes'), 0.6, 0.035, pat='x.o.')
    swell(m, T('train coming'), T('train passes', 1.8), (50, 57, 62, 65, 70), 0.06)
    hold(m, T('empty platform'), T('daichi d3'), (38, 45, 50, 53), 0.04, bright=700)
    m.add(piano(hz(69), 3), T('washing hands', 0.8), 0.035); m.add(piano(hz(65), 3), T('washing hands', 2.8), 0.03); m.add(piano(hz(62), 4), T('mirror', 0.4), 0.035)
    theme(m, S('d3', -0.2), T('second cup'), 0.6, 0.03, inst=music_box, oct_=12, arp=koto, arp_gain=0.3, pad_gain=0.5)
    hold(m, T('second cup'), T('photo daichi'), (26, 38, 45), 0.05)
    pulse(m, T('second cup', 0.5), T('photo daichi'), 0.6, 0.05)
    swell(m, T('kaito opens 2'), T('photo daichi'), (50, 57, 62, 65, 69), 0.07)
    hit(m, T('photo daichi', 0.05), 0.1)
    m.add(strings([hz(q) for q in (50, 56, 62, 65)], TE('kaito shock') - T('kaito shock'), att=0.05, rel=0.6, bright=2000, trem=7), T('kaito shock'), 0.05)
    hold(m, T('boss b7'), T('kaito on roof edge'), (26, 38, 44), 0.05)
    sting(m, T('kaito fist', 0.3), 0.05)
    # ---- act 3: following Daichi ("Tiptoe"), the post (comedy), the cat (the theme, warm), the harbour (the pulse),
    # the handover (a hit), the guards (cliffhanger), the koi (low), the bridge at night (minor), the flashback, the climb
    tiptoe(m, T('kaito on roof edge', 0.3), T('feeding d9'), 0.035)
    m.add(xylo(hz(86), 0.4), T('following d7', 3.6), 0.04); m.add(xylo(hz(81), 0.4), T('following d7', 3.75), 0.04)
    m.add(slide([(0, 900), (0.3, 1800)], 0.35), T('thin post', 1.0), 0.02)
    theme(m, T('feeding d9'), T('to the harbour'), 0.55, 0.032, inst=flute, arp=koto, arp_gain=0.35, pad_gain=0.5)
    hold(m, T('to the harbour'), T('koi b8'), (26, 38, 45), 0.045)
    pulse(m, T('harbour meeting'), T('handover', 3.0), 0.75, 0.045)
    hit(m, T('handover', 3.2), 0.06)
    pulse(m, T('kaito k5'), T('guards watching', 2.6), 0.55, 0.05)
    swell(m, T('guards watching'), T('guards watching', 2.8), (50, 57, 62, 65, 69), 0.06); sting(m, T('guards watching', 2.8), 0.05)
    hold(m, T('koi b8'), T('bridge night'), (26, 38, 44), 0.05)
    theme(m, T('bridge night', 0.3), T('flashback'), 0.75, 0.033, mel=TTm, chords=TTm_CH, inst=flute, arp=None, pad_gain=0.5, bright=900)
    theme(m, T('flashback'), T('climbing to the roof', 0.5), 0.55, 0.03, inst=music_box, oct_=12, arp=None, pad_gain=0.4)
    drums(m, T('climbing to the roof'), T('roof d10'), 0.75, 0.04, pat='x.o.')
    # ---- act 4: the roof (cello, the pulse), k1 (a hit), the palm (glass), the offer and the tickets (piano), d4/d5 (the
    # theme, minor), the blade (silence, the clatter), the guards (taiko), b3/b4 (low), "together" (the theme on full
    # strings over taiko), the scuffle and the kick, the lanterns (the turn), the boss's face, b9, the high five (warm),
    # the dawn train and the valley (the finale)
    hold(m, T('roof d10'), T('blade shakes'), (26, 38, 45), 0.05)
    pulse(m, T('roof d10', 0.6), T('daichi palm'), 0.75, 0.045)
    hit(m, S('k1', LINES['k1']['dur'] * 0.6), 0.06)
    m.add(glass(hz(81), 3.5), T('daichi palm', 1.0), 0.045)
    pad(m, T('daichi offers'), T('daichi d4'), CH['Dm'][1:], 0.035, bright=1000)
    m.add(piano(hz(69), 3), T('tickets', 0.4), 0.035); m.add(piano(hz(74), 3), T('tickets', 1.4), 0.035)
    theme(m, T('daichi d4'), T('blade shakes', 0.3), 0.6, 0.035, mel=TTm, chords=['Dm', 'Bb', 'F', 'A7'], inst=None, arp=koto, arp_gain=0.3, pad_gain=0.7, bright=1000)
    m.add(flute(hz(74), 1.6), S('d5', 0.2), 0.03); m.add(flute(hz(76), 1.0), S('d5', 1.9), 0.03); m.add(flute(hz(78), 2.6), S('d5', 3.0), 0.035)
    hold(m, T('guards climb'), T('kaito k2'), (26, 38, 45), 0.05)
    drums(m, T('kaito k2'), T('boss arrives'), 0.5, 0.045, pat='x.x.xoxo')
    hold(m, T('boss arrives'), T('together'), (26, 38, 44), 0.05)
    hit(m, S('k3', 0.1), 0.08)
    theme(m, S('k3', 0.1), T('kick', 3.2), 0.45, 0.04, inst=flute, oct_=0, arp=koto, arp_gain=0.45, pad_gain=0.9, bright=2200)
    drums(m, S('k3', 0.1), T('kick', 3.0), 0.45, 0.05, pat='x.xox.xo')
    for at in (2.4, 5.2, 7.4): m.add(tuba(hz(28), 0.6), T('scuffle', at), 0.05)
    pad(m, T('lanterns below'), T('boss shock'), CH['D'][1:], 0.045, bright=1800)
    notes(m, T('lanterns below', 0.5), [(62, 1), (66, 1), (69, 1), (74, 2), (78, 3)], 0.3, flute, 0.035)
    hit(m, T('boss shock', 0.1), 0.07)
    m.add(tuba(hz(31), 0.6), TE('arrest b9', -1.6), 0.04); m.add(tuba(hz(26), 1.2), TE('arrest b9', -1.1), 0.04)
    pad(m, T('high five'), T('dawn train'), CH['G'][1:], 0.035, bright=1300)
    m.add(celesta(hz(81), 3), T('high five', 1.2), 0.035)
    theme(m, T('dawn train'), D - 1.0, 0.55, 0.045, inst=flute, arp=koto, arp_gain=0.4, pad_gain=0.8, bright=1500)
    m.add(glass(hz(86), 4), T('two hands', 0.5), 0.03)
    return m.x


# ------------------------------------------------------------------ sound effects (single, still, centred)
def chirp():  # a small bird: two quick upward whistles
    n = int(0.25 * SR); t = t_axis(n); f = 3200 + 1800 * (t / 0.25) ** 0.5
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * np.clip(t / 0.11, 0, 1)) * (t < 0.11)
    x += np.sin(2 * np.pi * np.cumsum(f * 1.1) / SR) * np.sin(np.pi * np.clip((t - 0.13) / 0.1, 0, 1)) * (t > 0.13)
    return x


def plop():  # a stone skipping on water
    n = int(0.18 * SR); t = t_axis(n); f = 900 * np.exp(-t * 9) + 300
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 25) + bp(noise(n), 1500, 6000) * np.exp(-t * 80) * 0.3


def meow(dur=0.7, f0=520):  # a cartoon cat: a voiced tone through an opening and closing vowel
    n = int(dur * SR); t = t_axis(n); u = t / dur
    f = f0 * (1 + 0.35 * np.sin(np.pi * u)) * (1 + 0.01 * np.sin(2 * np.pi * 7 * t))
    ph = 2 * np.pi * np.cumsum(f) / SR; x = sum(np.sin(k * ph) / k for k in range(1, 9))
    fc = 700 + 1800 * np.sin(np.pi * np.clip(u * 1.2, 0, 1))
    out = np.zeros(n); blk = 1024
    for i in range(0, n, blk):
        c = fc[min(i, n - 1)]; out[i:i + blk] = bp(x[max(0, i - 2048):i + blk], c * 0.6, c * 1.6)[-len(out[i:i + blk]):]
    return out * env(n, [(0, 0), (0.05, 1), (dur * 0.7, 0.8), (dur, 0)])


def slurp(dur=0.6):
    n = int(dur * SR); t = t_axis(n); out = np.zeros(n); blk = 1024; x = noise(n)
    for i in range(0, n, blk):
        fc = 400 + 2500 * (i / n); out[i:i + blk] = bp(x[max(0, i - 2048):i + blk], fc * 0.8, fc * 1.25)[-len(out[i:i + blk]):]
    return out * env(n, [(0, 0), (0.05, 1), (dur * 0.8, 0.8), (dur, 0)]) * (0.7 + 0.3 * np.sin(2 * np.pi * 30 * t))


def pour(dur=3.5):  # tea into a cup: a gurgle that rises as the cup fills
    n = int(dur * SR); t = t_axis(n); out = np.zeros(n); blk = 512; x = noise(n)
    for i in range(0, n, blk):
        fc = 700 + 900 * (i / n) + 150 * rng.random(); out[i:i + blk] = bp(x[max(0, i - 2048):i + blk], fc * 0.85, fc * 1.2)[-len(out[i:i + blk]):]
    return out * env(n, [(0, 0), (0.15, 1), (dur - 0.3, 1), (dur, 0)])


def steps(dur=2.0, rate=1.8, f=420):  # footsteps (sandals on packed earth / boards)
    n = int(dur * SR); x = np.zeros(n); t = 0.05
    while t < dur - 0.2:
        s = lay(knock(f * (0.9 + 0.2 * rng.random())) * 0.6, lp(noise(int(0.08 * SR)), 900) * np.exp(-t_axis(int(0.08 * SR)) * 50) * 0.5)
        i = int(t * SR); m_ = min(len(s), n - i); x[i:i + m_] += s[:m_]; t += 1 / rate * (0.9 + 0.2 * rng.random())
    return x


def splat():  # wet noodles landing on a head
    n = int(0.5 * SR); t = t_axis(n)
    return lay(lp(noise(n), 1800) * np.exp(-t * 18), thump(150, 0.3) * 0.5)


def rain_bed(dur):  # steady rain: an even hiss and a soft patter (no rhythm, no gusting), as Ep14
    n = int(dur * SR)
    x = bp(noise(n), 1200, 7000) * 0.5 + lp(pink(n), 900) * 0.5
    drops = np.zeros(n); k = 0
    while k < n - 400:
        dl = int(0.003 * SR); tb = t_axis(dl); drops[k:k + dl] += np.sin(2 * np.pi * (2000 + 2500 * rng.random()) * tb) * np.exp(-tb * 900) * rng.random()
        k += int(SR * (0.004 + 0.02 * rng.random()))
    x = x + bp(drops, 1500, 6000) * 0.6
    return x * env(n, [(0, 0), (min(1.0, dur / 3), 1), (dur - min(1.0, dur / 3), 1), (dur, 0)])


def pots():  # the stall's pots and ladles knocked over
    return lay(clang(700, 1.0), (clang(950, 0.8) * 0.7, 0.12), (clang(520, 1.0) * 0.6, 0.25), (lp(noise(int(0.4 * SR)), 2500) * 0.4, 0.0))


def rumble(dur, f=55):
    n = int(dur * SR); return lp(brown(n), f * 3) + np.sin(2 * np.pi * f * t_axis(n)) * 0.2


def chug(dur, rate=3.0, level=1.0):  # a steam engine: puffs on a low rumble, clacks of the rails
    n = int(dur * SR); t = t_axis(n)
    puff = bp(noise(n), 300, 2500) * np.maximum(0, np.sin(2 * np.pi * rate * t)) ** 4
    x = puff * 0.6 + rumble(dur) * 0.7
    k = 0.2
    while k < dur - 0.2:
        s = knock(300) * 0.5; i = int(k * SR); m_ = min(len(s), n - i); x[i:i + m_] += s[:m_]; k += 0.55
    return x * level


def train_pass():  # a train going through: rumble up, clacks, rush of air, away
    n = int(3.0 * SR); t = t_axis(n)
    x = chug(3.0, 5.0) * env(n, [(0, 0.2), (0.4, 1), (2.0, 1), (3.0, 0)]) + bp(noise(n), 400, 5000) * env(n, [(0, 0), (0.5, 0.8), (1.8, 0.8), (3.0, 0)]) * 0.6
    return x


def train_whistle(dur=1.4):
    n = int(dur * SR); t = t_axis(n)
    x = sum(np.sin(2 * np.pi * f * t) for f in (466, 554, 698)) + bp(noise(n), 400, 3000) * 0.3
    return x * env(n, [(0, 0), (0.08, 1), (dur - 0.3, 0.9), (dur, 0)])


def police_whistle(dur=1.0):
    n = int(dur * SR); t = t_axis(n)
    f = 2600 * (1 + 0.05 * np.sign(np.sin(2 * np.pi * 26 * t)))
    return (np.sin(2 * np.pi * np.cumsum(f) / SR) + bp(noise(n), 2000, 4000) * 0.3) * env(n, [(0, 0), (0.03, 1), (dur - 0.1, 1), (dur, 0)])


def clatter():  # the knife on wet tiles: a ring, two bounces, a slide
    return lay(clang(2400, 0.8) * 0.7, (clang(2600, 0.5) * 0.4, 0.22), (clang(2500, 0.3) * 0.2, 0.38), (scrape(0.4, 2000, 7000) * 0.3, 0.45))


def tap(dur=6.0):  # a tap running into a basin
    n = int(dur * SR); return bp(noise(n), 1500, 7000) * 0.5 * env(n, [(0, 0), (0.2, 1), (dur - 0.5, 1), (dur, 0)]) + bp(noise(n), 300, 900) * 0.2


def crickets(dur):
    n = int(dur * SR); t = t_axis(n)
    return np.sin(2 * np.pi * 4300 * t) * (np.maximum(0, np.sin(2 * np.pi * 14 * t)) ** 8) * (np.sin(2 * np.pi * 0.5 * t) > 0.2) * 0.3


def slip():  # a foot skidding on wet tiles: a squeak sliding up, then a slide whistle down
    n = int(0.35 * SR); t = t_axis(n)
    sq = np.sin(2 * np.pi * np.cumsum(900 + 1500 * t / 0.35) / SR) * env(n, [(0, 0), (0.02, 1), (0.35, 0)])
    return lay(sq * 0.6, (slide([(0, 1600), (0.5, 500)], 0.55) * 0.5, 0.25))


def body_drop(): return lay(thump(90, 0.5), (lp(noise(int(0.3 * SR)), 600) * 0.5, 0.0))
def barrel_splash(): return lay(knock(240) * 0.8, (thump(120, 0.4) * 0.7, 0.03), (splash(0.6), 0.05))
def impact(): return lay(taiko(2.0, 50), boom(3.0, 40) * 0.7, crash(2.0) * 0.4)
def door_slam(): return lay(thump(80, 0.6), knock(200) * 0.7, (creak(0.3, 40, 60, 300) * 0.3, 0.0))
def door_open(): return creak(0.7, 25, 45, 500)
def glint(): return lay(celesta(hz(100), 1.5), (celesta(hz(105), 1.2) * 0.6, 0.06))
def umbrella_drop(): return lay(thump(160, 0.25) * 0.6, (scrape(0.3, 800, 4000) * 0.4, 0.05), (thump(200, 0.2) * 0.3, 0.3))


SND = {'thunder': lambda: thunder(1.3), 'plop': plop, 'chime': lambda: celesta(hz(93), 2.0), 'clasp': lambda: lay(thump(200, 0.2), clap() * 0.6),
       'pot': lambda: clang(880, 0.5) * 0.3, 'chop': lambda: knock(1000), 'whoosh': lambda: whoosh(0.7, 300, 2600), 'splat': splat,
       'meow': meow, 'meow_happy': lambda: meow(0.5, 620), 'crash': pots, 'run': lambda: steps(4.0, 5.0, 500), 'jump': lambda: whoosh(0.5, 400, 2000),
       'splash': lambda: splash(1.0), 'spit': lambda: lay(splash(0.25)[:int(0.4 * SR)], plop() * 0.4), 'water_out': lambda: splash(0.5),
       'slurp': slurp, 'steps': lambda: steps(3.0, 1.8), 'door_slam': door_slam, 'pour': pour, 'slide': lambda: scrape(0.9, 2000, 8000) * 0.6,
       'paper': lambda: paper(0.8), 'bell': lambda: ship_bell(660, 3.0), 'train_far': lambda: chug(4.0, 2.4) * env(int(4 * SR), [(0, 0), (4, 1)]),
       'train_pass': train_pass, 'tap': lambda: tap(6.5), 'door_open': door_open, 'impact': impact, 'shock_small': lambda: xylo(hz(88), 0.4),
       'freeze': lambda: glass(hz(98), 1.0) * 0.4, 'shrug': lambda: lay(pluck(hz(55), 0.4), (pluck(hz(50), 0.5), 0.25)), 'glint': glint,
       'fist': lambda: creak(0.5, 40, 70, 900) * 0.5, 'steps_roof': lambda: steps(2.5, 2.2, 1400), 'clatter': clatter, 'clap': lambda: clap(0.08),
       'clasp_big': lambda: lay(thump(160, 0.3), clap(0.08) * 0.8), 'run_roof': lambda: steps(4.0, 5.5, 1300), 'slip': slip, 'thud': body_drop,
       'splash_barrel': barrel_splash, 'whistles': lambda: lay(police_whistle(1.0), (police_whistle(0.8) * 0.7, 1.1), (police_whistle(1.2) * 0.5, 2.0)),
       'umbrella_drop': umbrella_drop, 'train_leave': lambda: lay(train_whistle(1.6), (chug(6.0, 2.0), 0.6)), 'snore': lambda: snore(2.5, 0.4),
       'hit': lambda: knock(500) * 0.3, 'draw': lambda: lay(scrape(0.5, 3000, 9000) * 0.6, (glint() * 0.4, 0.3)),
       'whoosh_soft': lambda: whoosh(0.6, 300, 1500), 'sip': lambda: slurp(0.3), 'bowl_down': lambda: lay(knock(700) * 0.5, thump(220, 0.15) * 0.5),
       'nom': lambda: lay(knock(420) * 0.4, (knock(380) * 0.4, 0.18), (knock(400) * 0.3, 0.36)), 'koi': plop, 'push': lambda: thump(120, 0.3)}
LEVEL = {'thunder': 0.5, 'chime': 0.25, 'clasp': 0.5, 'whoosh': 0.25, 'jump': 0.25, 'meow': 0.35, 'meow_happy': 0.3, 'crash': 0.45, 'run': 0.4,
         'splash': 0.5, 'slurp': 0.18, 'steps': 0.35, 'pour': 0.22, 'slide': 0.4, 'paper': 0.3, 'bell': 0.18, 'train_far': 0.28, 'train_pass': 0.5,
         'tap': 0.12, 'impact': 0.55, 'clatter': 0.6, 'whistles': 0.18, 'train_leave': 0.3, 'snore': 0.25, 'glint': 0.2, 'freeze': 0.3, 'clap': 0.5,
         'steps_roof': 0.3, 'run_roof': 0.3, 'shock_small': 0.25, 'shrug': 0.3, 'door_slam': 0.5, 'plop': 0.35, 'chop': 0.35, 'splat': 0.45, 'draw': 0.35, 'whoosh_soft': 0.18, 'sip': 0.15, 'bowl_down': 0.3,
         'nom': 0.25, 'koi': 0.2, 'push': 0.35, 'hit': 0.4}
BEDS = {'rain', 'birds', 'river', 'street', 'night', 'room_tone', 'station', 'wind', 'rain_in', 'lake', 'river_night', 'train_in', 'drone',
        'sigh', 'laugh_silent', 'crowd', 'shock'}  # these are ambiences (laid from the shot list below) or silent beats


def ambience(a):
    """One steady, low bed a shot (merged with the next shot of the same kind); no rhythmic swells, nothing panned about."""
    spans = []
    for t0, t1, st, name, tod, rain in FILM['SH']:
        if st in ('mood', 'tabletop', 'black'):
            prev = spans[-1] if spans else None
            kind = prev[2] if prev and abs(prev[1] - t0) < 0.05 and prev[2] in ('rain', 'roofrain') else 'none'
        elif rain: kind = 'roofrain'
        elif st == 'tiles': kind = 'roofrain'
        elif st in ('river',): kind = 'river_night' if tod == 'night' else 'river'
        elif st in ('street', 'ramen', 'valley'): kind = 'town_night' if tod in ('night', 'dusk') else 'town'
        elif st == 'harbour': kind = 'lake'
        elif st in ('office',): kind = 'room'
        elif st == 'room': kind = 'room_rain'
        elif st == 'station': kind = 'station'
        elif st in ('traincar',): kind = 'train_in'
        else: kind = 'none'
        if spans and spans[-1][2] == kind and abs(spans[-1][1] - t0) < 0.05: spans[-1][1] = t1
        else: spans.append([t0, t1, kind])
    for t0, t1, kind in spans:
        d = t1 - t0
        if d < 0.4 or kind == 'none': continue
        if kind == 'roofrain':
            a.add(rain_bed(d), t0, 0.03)
        elif kind == 'river': a.add(still_water(d), t0, 0.02); scatter(a, t0, t1, 3.0, chirp, 0.006)
        elif kind == 'river_night': a.add(still_water(d), t0, 0.015); a.add(crickets(d), t0, 0.004)
        elif kind == 'town': a.add(babble(d), t0, 0.006); a.add(still_wind(d, 600), t0, 0.006); scatter(a, t0, t1, 4.0, chirp, 0.005)
        elif kind == 'town_night': a.add(still_wind(d, 400), t0, 0.006); a.add(crickets(d), t0, 0.004)
        elif kind == 'lake': a.add(still_water(d), t0, 0.014); a.add(still_wind(d, 400), t0, 0.006)
        elif kind == 'room': a.add(room(d), t0, 0.02)
        elif kind == 'room_rain':
            a.add(lp(rain_bed(d), 1200), t0, 0.02); a.add(room(d), t0, 0.015)
        elif kind == 'station': a.add(babble(d), t0, 0.005); a.add(still_wind(d, 500), t0, 0.008)
        elif kind == 'train_in': a.add(chug(d, 2.0, 1.0) * 0.5, t0, 0.02)


def fx():
    a = Bus()
    for e in FILM['SFX']:
        k = e['k']
        if k in BEDS: continue
        a.add(norm(SND[k]()), e['t'], LEVEL.get(k, 0.35) * 0.6)
    ambience(a)
    # the birds over the valley, at dawn too
    for nm in ('valley day', 'farewell valley'): scatter(a, T(nm), TE(nm), 1.6, chirp, 0.008)
    return a.x


# ------------------------------------------------------------------ mix: voices on top, the bed ducked under them
if __name__ == '__main__':
    if CFG.get('estimate') and '--estimate' not in sys.argv:
        sys.exit('film/js/epse/timing.js is an estimate: run epse_timing.py on the takes first')
    print('voices…'); nar, dlg, act = voices()
    print('score…'); mus = score()
    print('fx…'); amb = fx()
    bed = mus * 0.7 * (1 - 0.3 * act) + amb * 0.8
    vo = nar + dlg
    mix = vo + B.sidechain(bed, vo, act, margin_db=11)
    mix = np.tanh(mix * 1.1) / 1.1
    f = int(2.0 * SR); mix[:, -f:] *= np.linspace(1, 0, f)
    raw = os.path.join(BUILD, 'soundtrack_raw.wav'); write(raw, mix)
    final = os.path.join(BUILD, 'soundtrack.wav')
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', raw, '-af', 'loudnorm=I=-14:TP=-1.5:LRA=13', '-ar', str(SR), final], check=True)
    db = lambda s: 20 * np.log10(np.sqrt((s ** 2).mean()) + 1e-9)
    print(f'levels (dBFS, whole film): music {db(mus * 0.7):.1f}  fx/ambience {db(amb * 0.8):.1f}  voices {db(vo):.1f}')
    sc = B.sidechain(bed, vo, act, margin_db=11); worst = (99, '')
    for Ln in CFG['lines']:
        i = int(Ln['at'] * SR); j = i + int(min(1.5, Ln['dur']) * SR)
        worst = min(worst, (db(vo[:, i:j]) - db(sc[:, i:j]), Ln['id']))
    print('wrote', final, f"{mix.shape[1] / SR:.2f}s | worst voice-over-bed margin {worst[0]:.1f} dB ({worst[1]})")
