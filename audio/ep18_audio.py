#!/usr/bin/env python3
"""Ep18 "Granny Took Her Cat Back in Time": soundtrack. Every cue sits on the voice timeline (build/ep18/timeline.json
and film/js/ep18/timing.js from audio/ep18_timing.py), the same numbers the picture uses (film/js/ep18/shots.js).

Voice (LOCKED, audio/voices/cast.json): the channel narrator, dry and close.
Sound stays calm: steady, low beds (no swells, nothing panned or moving), a few soft whooshes.
Every time jump has the same cue, so the viewer learns it: a click on the button, the rocket's soft rumble, the portal's
rising shimmer, a hush in the tunnel, a soft swell into the white flash, a bell and the landing bump.
Music: "Granny's List" (the series tune from Ep17) on xylophone at the beach and in the true story, as sneaky plucks with
a soft drum in the jungle, on celesta in the Ice Age; a new tune on a plucked oud and a frame drum in Egypt; a rising
bell for every heart that comes back (two ... nine).
Usage: cbenv python audio/ep18_timing.py && python3 audio/ep18_audio.py"""
import json, os, re, subprocess, sys, wave
os.environ['EP'] = '18'
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from scipy import signal
import build_audio as B
from build_audio import (SR, N, DUR, CFG, BUILD, ROOT, Bus, rng, t_axis, lp, hp, bp, noise, pink, brown, env, norm,
                         strings, bell, celesta, boom, taiko, thump, whoosh, gull, ffmpeg_to_48k)
from ep5_audio import hz
from ep7_audio import pluck, pluck_bass, knock, CAST
from ep8_audio import stab, tuba, xylo, kick, roll, crash, slide, lay, bone
from ep9_audio import crack

NARR_FX = CAST['narrator']['fx']
LINES = {L['id']: L for L in CFG['lines']}
def S(i, f=0.0): return LINES[i]['at'] + f * LINES[i]['dur']
def E(i, o=0.0): return LINES[i]['at'] + LINES[i]['dur'] + o
def T(i): return LINES[i]['dur']
TJ = json.loads(subprocess.run(['node', '-e', "import('./film/js/ep18/timing.js').then(m => console.log(JSON.stringify({WT: m.WT})))"],
                               cwd=ROOT, capture_output=True, text=True, check=True).stdout)
WT = TJ['WT']
def Wd(i, pat, end=False):
    for w in WT[i]:
        if re.search(pat, w[0]): return w[2] if end else w[1]
    return S(i, 0.5)

# the time jumps, exactly as in shots.js
P_O4, P_M2, P_D12, P_I9, P_E1 = Wd('o4', 'wrong'), Wd('m2', 'presses'), Wd('d12', 'presses'), Wd('i9', 'presses'), Wd('e1', 'presses')
FI1, FO1 = P_M2 + 1.15, Wd('d1', '^The') - 0.12
FI2, FO2 = max(P_D12 + 1.0, Wd('d12', '^Just') + 0.2), Wd('i1', 'Twenty') - 0.12
FI3, FO3 = P_I9 + 1.0, Wd('g1', 'Ancient') - 0.12
FI4 = P_E1 + 1.1
TR_COLD = Wd('o1', 'Tyrann') + 0.1          # the cold-open roar
TR = Wd('d10', 'roars')                      # the roar
TW0, TW1 = S('d4'), S('d5', 0.3)             # the T-rex walks in (walk phase 2.6 rad/s)
TPOUNCE = Wd('i8', 'lunch') - 0.3            # the sabre-tooth pounces
NUMS = [w[1] for w in WT['g8']]              # two ... nine


# ------------------------------------------------------------------ instruments and sounds
def pizz(f, dur=0.35):
    return pluck(f, max(dur, 0.25)) * np.exp(-t_axis(int(max(dur, 0.25) * SR)) * 4)

def oud(f, dur=0.4):  # a plucked oud: a bright pluck with a quick bend into the note
    n = int(max(dur, 0.3) * SR); t = t_axis(n)
    ff = f * (1 - 0.03 * np.exp(-t * 30)); ph = 2 * np.pi * np.cumsum(ff) / SR
    x = sum(np.sin(k * ph) * (0.7 ** k) for k in range(1, 7))
    return bp(x, 120, 3200) * np.exp(-t * 5.5)

def chime_up(notes=(72, 76, 79, 84, 88), step=0.06):
    return lay(*[(celesta(hz(k), 1.4), i * step) for i, k in enumerate(notes)])

def fwump(dur=0.25):
    n = int(dur * SR); t = t_axis(n)
    return lay(bp(noise(n), 200, 1400) * np.exp(-t * 18), thump(110, 0.2) * 0.5)

def hiss(dur, lo=2500):
    n = int(dur * SR); return hp(noise(n), lo) * env(n, [(0, 0), (0.12, 1), (dur - 0.2, 0.8), (dur, 0)])

def roar(dur=2.0):  # the T-rex: a rough, low growl with a breathy top
    n = int(dur * SR); t = t_axis(n)
    f = 78 + 18 * np.sin(2 * np.pi * 5.5 * t) + 40 * np.exp(-t * 2.5)
    ph = 2 * np.pi * np.cumsum(f) / SR
    saw = sum(np.sin(k * ph) / k for k in range(1, 16)) * (1 + 0.45 * np.sin(2 * np.pi * 27 * t))
    x = bp(saw, 70, 2200) * 0.9 + bp(noise(n), 300, 2400) * 0.55 * (0.7 + 0.3 * np.sin(2 * np.pi * 11 * t))
    return x * env(n, [(0, 0), (0.18, 1), (dur * 0.65, 0.85), (dur, 0)])

def step_big():  # a T-rex footstep: a soft, deep thud
    return lay(boom(1.0, 38) * 0.7, thump(55, 0.45))

def chomp():
    return lay(knock(380) * 0.9, thump(140, 0.15) * 0.6, (knock(2100) * 0.4, 0.01))

def trumpet(dur=1.3):  # the mammoth: a brassy call that slides up and down
    n = int(dur * SR); t = t_axis(n)
    f = 260 + 300 * np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 0.7 + 8 * np.sin(2 * np.pi * 6 * t)
    ph = 2 * np.pi * np.cumsum(f) / SR
    x = sum(np.sin(k * ph) / k for k in range(1, 10))
    return bp(x, 250, 3000) * env(n, [(0, 0), (0.08, 1), (dur - 0.3, 0.8), (dur, 0)])

def growl(dur=0.9):  # the sabre-tooth: a low cat growl under a hiss
    n = int(dur * SR); t = t_axis(n); f = 120 + 15 * np.sin(2 * np.pi * 7 * t)
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * (1 + 0.6 * np.sin(2 * np.pi * 31 * t))
    return lay(bp(x, 90, 900) * env(n, [(0, 0), (0.1, 1), (dur - 0.2, 0.7), (dur, 0)]), hiss(dur, 2800) * 0.5)

def puff(dur=0.5, lo=300, hi=2500):  # snow or sand thrown up when the chair lands
    n = int(dur * SR); return bp(noise(n), lo, hi) * np.exp(-t_axis(n) * 7)

def vwoom(dur=0.9):  # the portal opening: a soft sine sweeping up
    n = int(dur * SR); t = t_axis(n); f = 110 * (4 ** (t / dur))
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * env(n, [(0, 0), (0.15, 1), (dur - 0.2, 0.7), (dur, 0)])

def swell(dur=1.0):  # a soft swell up into the flash
    n = int(dur * SR); return bp(noise(n), 800, 7000) * np.linspace(0, 1, n) ** 2.5

def sparkle():
    return lay(*[(celesta(hz(k), 1.0), i * 0.045) for i, k in enumerate((88, 91, 96))])

def bed(a, t0, t1, kind, gain):  # one steady bed between t0 and t1 (no swells, no movement)
    if t1 <= t0: return
    n = int((t1 - t0) * SR); f = min(1.0, (t1 - t0) / 3)
    e = env(n, [(0, 0), (f, 1), (t1 - t0 - f, 1), (t1 - t0, 0)])
    if kind == 'sea': x = lp(pink(n), 700) * 0.7 + bp(pink(n), 1500, 5000) * 0.12
    elif kind == 'jungle': x = bp(pink(n), 2500, 7000) * 0.35 + lp(brown(n), 300) * 0.5
    elif kind == 'wind': x = bp(pink(n), 250, 1600) * 0.8 + lp(brown(n), 200) * 0.4
    elif kind == 'hot': x = bp(pink(n), 400, 2200) * 0.5
    elif kind == 'room': x = lp(brown(n), 220) + bp(pink(n), 1500, 5000) * 0.05
    elif kind == 'tunnel': x = bp(pink(n), 400, 3500) * 0.6 + lp(brown(n), 120) * 0.6
    else: x = lp(pink(n), 500)
    a.add(norm(x, 1.0) * e, t0, gain)


# ------------------------------------------------------------------ music
PH_MIN = [(60, 1), (0, 1), (63, 1), (0, 1), (65, 1), (66, 1), (67, 2), (70, 1), (0, 1), (67, 1), (0, 1), (66, 1), (65, 1), (63, 2),
          (60, 1), (0, 1), (63, 1), (0, 1), (65, 1), (66, 1), (67, 1), (72, 1), (71, 2), (67, 2), (63, 2), (62, 2)]
BASS_MIN = [36, 43, 36, 43, 32, 39, 31, 38]
PH_MAJ = [(60, 1), (0, 1), (64, 1), (0, 1), (67, 1), (69, 1), (72, 2), (76, 1), (0, 1), (72, 1), (0, 1), (69, 1), (67, 1), (64, 2),
          (65, 1), (0, 1), (69, 1), (0, 1), (72, 1), (69, 1), (67, 2), (64, 1), (67, 1), (62, 2), (60, 4)]
BASS_MAJ = [36, 43, 36, 43, 41, 36, 43, 36]
# Egypt: a new phrase in the double harmonic scale (C Db E F G Ab B)
PH_EGY = [(60, 1), (61, 1), (64, 1), (65, 1), (67, 2), (65, 1), (64, 1), (61, 2), (60, 2),
          (60, 1), (61, 1), (64, 1), (67, 1), (68, 2), (67, 1), (65, 1), (64, 4),
          (65, 1), (67, 1), (68, 1), (71, 1), (72, 2), (71, 1), (68, 1), (67, 2), (65, 2),
          (64, 1), (65, 1), (64, 1), (61, 1), (60, 4)]
BASS_EGY = [36, 36, 41, 36, 41, 43, 36, 36]

def tune(m, t0, t1, eighth, gain, ph, bass, inst=pizz, bass_gain=1.6, tr=0, fade=0.8):
    if t1 - t0 < 0.5: return
    def g(t): return gain * min(1.0, (t - t0) / fade + 0.05, (t1 - t) / fade + 0.05)
    t, i = t0, 0
    while t < t1 - 0.05:
        k, l = ph[i % len(ph)]
        if k: m.add(inst(hz(k + tr), l * eighth * 1.6), t, g(t))
        t += l * eighth; i += 1
    tb, j = t0, 0
    while tb < t1 - 0.05 and bass:
        m.add(pluck_bass(hz(bass[j % len(bass)] + tr), eighth * 2 * 0.95), tb, g(tb) * bass_gain); tb += eighth * 2; j += 1

def drum(m, t0, t1, eighth, gain, egypt=False):  # a soft hand drum: doum . tek . doum doum tek .
    pat = [1, 0, 2, 0, 1, 1, 2, 0] if egypt else [1, 0, 0, 0, 2, 0, 0, 0]
    t, i = t0, 0
    while t < t1 - 0.05:
        k = pat[i % 8]; gg = gain * min(1.0, (t - t0) / 0.8 + 0.05, (t1 - t) / 0.8 + 0.05)
        if k == 1: m.add(thump(95, 0.25), t, gg)
        elif k == 2: m.add(knock(1500), t, gg * 0.35)
        t += eighth; i += 1

def pad(m, t0, t1, chord, gain, bright=1100, trem=0.0):  # a steady string chord, slow in and out
    d = t1 - t0
    if d < 0.4: return
    m.add(strings([hz(k) for k in chord], d, att=min(2.5, d * 0.3), rel=min(2.5, d * 0.3), bright=bright, trem=trem), t0, gain)

def shimmer(m, t0, t1, gain, up=True):  # the tunnel through time: a bright pad and celesta arpeggios
    pad(m, t0, t1, (60, 67, 71, 76) if up else (62, 69, 73, 78), gain * 0.8, 2400)
    arp = (72, 76, 79, 83, 84, 83, 79, 76) if up else (74, 78, 81, 85, 86, 85, 81, 78); t, i = t0 + 0.05, 0
    while t < t1 - 0.2:
        m.add(celesta(hz(arp[i % 8]), 1.0), t, gain * 0.9 * min(1.0, (t - t0) / 0.5 + 0.1, (t1 - t) / 0.5 + 0.1)); t += 0.11; i += 1

def score():
    m = Bus(); E8 = 0.25
    # cold open: a low string chord under Biscuit, a stab on the T-rex
    pad(m, 0.0, S('o2') - 0.1, (36, 43, 48, 51), 0.03, 900, trem=0.3)
    m.add(stab((36, 43, 48, 51), 0.5), TR_COLD, 0.07); m.add(tuba(hz(31), 1.0), TR_COLD, 0.15)
    # the beach: the series tune on xylophone; a little fall on "the wrong button"; hits on the preview cuts
    tune(m, S('o2'), P_O4 - 0.1, 0.27, 0.04, PH_MAJ, BASS_MAJ, inst=lambda f, d: xylo(f, max(d, 0.4)) * 0.8)
    for i, k in enumerate((84, 79, 76, 72, 67)): m.add(xylo(hz(k), 0.6), P_O4 + 0.1 + i * 0.07, 0.05)
    m.add(bone(hz(48), 0.6), P_O4 + 0.5, 0.05)
    for tt in (Wd('o5', 'dinosaur') - 0.15, Wd('o5', 'woolly') - 0.15, Wd('o5', 'whole') - 0.15): m.add(stab((60, 64, 67, 72), 0.25), tt, 0.05)
    tune(m, S('o6'), P_M2 - 0.2, 0.27, 0.04, PH_MAJ, BASS_MAJ, inst=lambda f, d: xylo(f, max(d, 0.4)) * 0.8)
    # jump 1 and the tunnel
    shimmer(m, P_M2 + 0.1, FO1, 0.03)
    # the jungle: sneaky plucks and a soft drum; low strings under the T-rex; quiet for the roar; strings rise to the escape
    tune(m, FO1 + 0.4, S('d5'), E8, 0.045, PH_MIN, BASS_MIN)
    drum(m, FO1 + 0.4, S('d5'), E8, 0.08)
    pad(m, S('d5'), S('d10') - 0.2, (31, 38, 43, 46), 0.035, 900)
    tune(m, S('d5', 0.5), S('d10') - 0.4, 0.3, 0.035, PH_MIN, None, inst=lambda f, d: pizz(f, d) * 0.9, tr=-5)
    m.add(stab((31, 38, 43, 46), 0.6), TR, 0.06)
    cc = P_D12 - S('d11')
    for k in (43, 50, 55, 58): m.add(strings([hz(k)], cc + 0.6, att=cc * 0.7, rel=0.4, bright=1600, trem=0.5), S('d11'), 0.022)
    m.add(roll(min(cc, 3.0), 0.1, 0.8), P_D12 - min(cc, 3.0), 0.05)
    shimmer(m, P_D12 + 0.1, FO2, 0.03)
    # the Ice Age: the tune on celesta, slow; the sabre-tooth: sneaky low plucks
    tune(m, FO2 + 0.4, S('i7'), 0.3, 0.04, PH_MAJ, BASS_MAJ, inst=lambda f, d: celesta(f, max(d, 0.6)) * 0.9, tr=2)
    m.add(lay(*[(tuba(hz(k), 0.5), i * 0.32) for i, k in enumerate((38, 45, 50))]), S('i4', 0.1), 0.05)
    tune(m, S('i7'), TPOUNCE, 0.22, 0.04, PH_MIN, BASS_MIN, tr=-2)
    m.add(stab((46, 50, 53, 58), 0.4), TPOUNCE + 0.2, 0.06)
    shimmer(m, P_I9 + 0.1, FO3, 0.03)
    # Egypt: the oud tune and the frame drum; a harp-like run and a choir pad for Bastet
    tune(m, FO3 + 0.4, S('g7'), 0.24, 0.045, PH_EGY, BASS_EGY, inst=lambda f, d: oud(f, d) * 0.9)
    drum(m, FO3 + 0.4, S('g7'), 0.24, 0.08, egypt=True)
    tb = Wd('g3', 'there')
    for i, k in enumerate((60, 61, 64, 65, 67, 68, 71, 72, 76, 77, 79)): m.add(pluck(hz(k), 0.9), tb - 0.3 + i * 0.045, 0.035)
    pad(m, tb, S('g4', 0.5), (48, 55, 60, 64), 0.03, 1500)
    # the lives come back: a glow pad, a rising bell for every number, a ta-da on nine
    pad(m, S('g7'), E('g8') + 1.0, (60, 64, 67, 72), 0.03, 2200)
    for i, tn in enumerate(NUMS): m.add(bell(hz((62, 64, 65, 67, 69, 71, 72, 76)[i]), 1.6), tn, 0.05)
    m.add(stab((60, 64, 67, 72), 0.7), NUMS[-1] + 0.2, 0.08); m.add(crash(2.0), NUMS[-1] + 0.2, 0.06)
    # the true story: the tune on xylophone, gentle
    tune(m, S('r1'), S('e1') - 0.2, 0.27, 0.035, PH_MAJ, BASS_MAJ, inst=lambda f, d: xylo(f, max(d, 0.4)) * 0.8)
    # the Moon button... forward in time: the shimmer turned up a step, the tune on celesta, the last bell
    shimmer(m, P_E1 + 0.1, DUR - 0.6, 0.03, up=False)
    tune(m, FI4 + 0.6, DUR - 1.0, 0.3, 0.03, PH_MAJ, BASS_MAJ, inst=lambda f, d: celesta(f, max(d, 0.6)) * 0.8, tr=2)
    m.add(bell(hz(72), 3.0), DUR - 0.25, 0.04)
    return m.x


# ------------------------------------------------------------------ sound effects (all centred, single events)
def jump_cue(a, tp, tin, tout=None, ground='grass'):
    """The same every time: click, rocket, portal, the dive in, the swell into the flash, the bell, the landing."""
    a.add(knock(2300), tp, 0.08)
    a.add(fwump(), tp + 0.05, 0.12)
    d = tin - tp; n = int((d + 0.3) * SR)
    a.add(lp(brown(n), 260) * env(n, [(0, 0), (0.2, 1), (d, 1), (d + 0.3, 0)]), tp + 0.05, 0.1)   # the rocket's rumble
    a.add(vwoom(0.9), tp + 0.05, 0.05); a.add(chime_up((76, 79, 84, 88, 91), 0.07), tp + 0.1, 0.04)
    a.add(whoosh(max(0.6, d - 0.25), 300, 2600), tp + 0.3, 0.05)
    if tout is None: return
    bed(a, tin, tout, 'tunnel', 0.05)
    a.add(swell(1.0), tout - 1.0, 0.04)
    a.add(bell(hz(84), 2.2), tout, 0.05); a.add(boom(1.5, 46), tout, 0.08)
    tl = tout + 0.5
    if ground == 'snow': a.add(lay(thump(80, 0.35), puff(0.6, 500, 4000) * 0.7), tl, 0.22)
    elif ground == 'sand': a.add(lay(thump(80, 0.35), puff(0.5, 250, 2500) * 0.6), tl, 0.22)
    else: a.add(lay(thump(80, 0.35), puff(0.4, 200, 1500) * 0.4), tl, 0.22)

def fx():
    a = Bus()
    # cold open in the jungle: insects and birds, low; the roar
    bed(a, 0.0, S('o2') - 0.1, 'jungle', 0.04)
    a.add(roar(2.0), TR_COLD - 0.15, 0.22)
    # the beach: a calm sea; the teaser press; the preview cuts; the real press and jump 1
    bed(a, S('o2') - 0.1, FI1, 'sea', 0.045)
    for tg in (S('o2', 0.4), S('m1', 0.5)): a.add(gull(0.45), tg, 0.03)
    a.add(knock(2300), P_O4, 0.08); a.add(vwoom(0.7), P_O4 + 0.05, 0.04)
    a.add(roar(1.0) * 0.6, Wd('o5', 'dinosaur') - 0.1, 0.08); a.add(trumpet(0.9), Wd('o5', 'woolly') - 0.05, 0.05); a.add(sparkle(), Wd('o5', 'whole'), 0.04)
    jump_cue(a, P_M2, FI1, FO1, 'grass')
    # the jungle
    bed(a, FO1, FI2, 'jungle', 0.04)
    for k in range(12):  # the footsteps, where the feet land (walk phase pi/2 + k pi)
        ts = TW0 + (np.pi / 2 + k * np.pi) / 2.6
        if ts > TW1: break
        a.add(step_big(), ts, 0.12 + 0.08 * (ts - TW0) / (TW1 - TW0))
    a.add(step_big(), S('d8') + (np.pi / 2) / 3, 0.18)
    a.add(lay(*[(chomp(), k * 0.53) for k in (1, 2, 3)]), S('d6', 0.15) - 0.02, 0.18)
    a.add(knock(2400) * 0.5, Wd('d5', 'teeth'), 0.03)
    n = int(T('d8') * 0.4 * SR); a.add(bp(noise(n), 300, 1200) * (0.5 + 0.5 * np.sin(2 * np.pi * 2.2 * t_axis(n)) ** 2) * env(n, [(0, 0), (0.3, 1), (n / SR - 0.2, 1), (n / SR, 0)]), S('d8', 0.45), 0.05)  # sniff sniff
    a.add(roar(2.2), TR - 0.15, 0.25)
    n = int((FI2 - S('d11', 0.25)) * SR); a.add(lp(brown(n), 180) * np.linspace(0, 1, n) ** 1.5, S('d11', 0.25), 0.16)  # the rock from space, closer
    a.add(whoosh(2.0, 1500, 250, rev=True), Wd('d11', 'rock'), 0.04)
    jump_cue(a, P_D12, FI2, FO2, 'snow')
    # the Ice Age: steady wind, the mammoth, the sabre-tooth
    bed(a, FO2, FI3, 'wind', 0.05)
    t = S('i4')
    while t < S('i5', 0.05): a.add(thump(60, 0.35), t, 0.07); t += 0.65
    a.add(trumpet(1.4), S('i5', 0.15), 0.08)
    a.add(growl(0.9), S('i7', 0.65), 0.08)
    a.add(lay(growl(0.5), hiss(0.5, 2500) * 0.6), TPOUNCE, 0.12); a.add(lay(thump(110, 0.3), puff(0.5, 500, 4000) * 0.6), TPOUNCE + 0.55, 0.16)
    jump_cue(a, P_I9, FI3, FO3, 'sand')
    # Egypt: hot wind outside; the temple's low hush; the gifts; the glow
    bed(a, FO3, S('g3'), 'hot', 0.035)
    bed(a, S('g3'), S('r2'), 'room', 0.05)
    for w in ('collar', 'cushion', 'fish', 'god'): a.add(sparkle(), Wd('g6', w), 0.04)
    # the true story: the dig, the wildcat in the desert, the mummies
    bed(a, S('r2'), S('r4'), 'hot', 0.035)
    bed(a, S('r4'), FI4, 'room', 0.05)
    jump_cue(a, P_E1, FI4, None)
    bed(a, FI4, DUR - 0.3, 'tunnel', 0.05)
    a.add(swell(1.0), DUR - 1.0, 0.04)
    return a.x


def voices():
    vo = np.zeros((2, N)); act = np.zeros(N)
    for L in CFG['lines']:
        src = os.path.join(BUILD, 'aud', L['id'] + '.wav'); i = int(round(L['at'] * SR))
        x = norm(ffmpeg_to_48k(src, NARR_FX), 0.8)
        m = min(len(x), N - i); vo[:, i:i + m] += x[:m]
        act[i:i + int((L['dur'] + 0.15) * SR)] = 1
    return vo, np.clip(signal.sosfiltfilt(B.sos('lowpass', 3), act), 0, 1)


def write(path, x):
    pcm = (np.clip(x.T, -1, 1) * 32767).astype(np.int16)
    w = wave.open(path, 'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes()); w.close()


if __name__ == '__main__':
    dry = os.environ.get('DRY')  # DRY=1: score and effects only (a test before the takes exist)
    if CFG.get('estimate') and not dry: sys.exit('build/ep18/timeline.json is an estimate: run ep18_timing.py on the takes first')
    print('voices…'); vo, act = (np.zeros((2, N)), np.zeros(N)) if dry else voices()
    print('score…'); mus = score()
    print('fx…'); amb = fx()
    bedx = mus * 0.7 * (1 - 0.25 * act) + amb * 0.9
    mix = vo + B.sidechain(bedx, vo, act, margin_db=10)
    mix = np.tanh(mix * 1.1) / 1.1
    f = int(0.6 * SR); mix[:, -f:] *= np.linspace(1, 0, f)
    raw = os.path.join(BUILD, 'soundtrack_raw.wav'); write(raw, mix)
    final = os.path.join(BUILD, 'soundtrack.wav')
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', raw, '-af', 'loudnorm=I=-14:TP=-1.5:LRA=11', '-ar', str(SR), final], check=True)
    db = lambda s: 20 * np.log10(np.sqrt((s ** 2).mean()) + 1e-9)
    sc = B.sidechain(bedx, vo, act, margin_db=10); worst = (99, '')
    for Ln in CFG['lines']:
        i = int(Ln['at'] * SR); j = i + int(min(1.5, Ln['dur']) * SR)
        worst = min(worst, (db(vo[:, i:j]) - db(sc[:, i:j]), Ln['id']))
    print('wrote', final, f"{mix.shape[1] / SR:.2f}s | worst voice-over-bed margin {worst[0]:.1f} dB ({worst[1]})")
