#!/usr/bin/env python3
"""Short "What If a Grandma Fell Into a Volcano?": soundtrack. Every cue sits on the voice timeline
(build/epgranny/timeline.json and film/js/epgranny/timing.js from audio/epgranny_timing.py), the same numbers the
picture uses, so music and effects land on the action.

Voice (LOCKED, audio/voices/cast.json): the Shorts narrator `teller` (the viewer's VOICE 2), dry and close.
Sound stays calm: no swells that roll, nothing panned or moving left and right; the lava rumble is one steady low bed
that only gets a little louder toward the eruption. The music: "Hot Knit" (C minor, sneaky pizzicato and a ticking
clock while the countdown runs, a snare roll into the blast), a short celesta waltz in the sky, the tune in C major on
xylophone for the beach, a ta-da when the chair lands.
Usage: cbenv python audio/epgranny_timing.py && python3 audio/epgranny_audio.py"""
import json, os, subprocess, sys, wave
os.environ['EP'] = 'granny'
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from scipy import signal
import build_audio as B
from build_audio import (SR, N, DUR, CFG, BUILD, ROOT, Bus, rng, t_axis, lp, hp, bp, noise, pink, brown, env, norm,
                         strings, bell, celesta, boom, taiko, thump, whoosh, gull, ffmpeg_to_48k)
from ep5_audio import hz
from ep7_audio import pluck, pluck_bass, knock, scrape, CAST
from ep8_audio import stab, tuba, xylo, kick, snare, roll, crash, wood, slide, lay
from ep9_audio import waltz, crack
os.environ['EP'] = 'granny'

NARR_FX = CAST['narrator']['fx']
LINES = {L['id']: L for L in CFG['lines']}
def S(i, f=0.0): return LINES[i]['at'] + f * LINES[i]['dur']
def E(i, o=0.0): return LINES[i]['at'] + LINES[i]['dur'] + o
TJ = json.loads(subprocess.run(['node', '-e', "import('./film/js/epgranny/timing.js').then(m => console.log(JSON.stringify({WT: m.WT})))"],
                               cwd=ROOT, capture_output=True, text=True, check=True).stdout)
WT = TJ['WT']
def Wd(i, k, end=False): w = WT[i][min(k, len(WT[i]) - 1)]; return w[2] if end else w[1]
TL = S('o2') + 0.06             # the chair lands on the island (as in shots.js)
TB = S('c3') + 0.08             # the volcano blows
TI = Wd('d1', 5)                # the chair hits the beach, on "Chair"


# ------------------------------------------------------------------ instruments and effects
def pizz(f, dur=0.35):  # a pizzicato string: a short pluck
    return pluck(f, max(dur, 0.25)) * np.exp(-t_axis(int(max(dur, 0.25) * SR)) * 4)

def kettle(dur=1.3):  # a kettle starting to whistle
    n = int(dur * SR); t = t_axis(n)
    f = 1900 + 500 * np.clip(t / 0.5, 0, 1) + 40 * np.sin(2 * np.pi * 7 * t)
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.clip((t - 0.1) / 0.4, 0, 1) + bp(noise(n), 1500, 6000) * 0.35
    return x * env(n, [(0, 0), (0.05, 0.6), (0.5, 1), (dur - 0.15, 1), (dur, 0)])

def boing(dur=0.7, f0=180):
    n = int(dur * SR); t = t_axis(n)
    f = f0 * (1 + 0.45 * np.sin(2 * np.pi * 14 * t) * np.exp(-t * 4)) * (1 + 0.5 * np.exp(-t * 12))
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 4.5)

def fwump(dur=0.25):  # the umbrella snapping open
    n = int(dur * SR); t = t_axis(n)
    return lay(bp(noise(n), 200, 1400) * np.exp(-t * 18), thump(110, 0.2) * 0.5)

def blub():  # one lava bubble
    n = int(0.35 * SR); t = t_axis(n)
    return np.sin(2 * np.pi * np.cumsum(140 + 380 * np.exp(-t * 18)) / SR) * np.exp(-t * 10) + lp(noise(n), 400) * np.exp(-t * 20) * 0.4

def pop_big():
    n = int(1.2 * SR); t = t_axis(n)
    return lay(thump(70, 0.5) * 1.2, lp(noise(n), 1400) * np.exp(-t * 6) * 0.7, (blub() * 0.8, 0.0))

def hiss(dur):
    n = int(dur * SR); return hp(noise(n), 2500) * env(n, [(0, 0), (0.3, 1), (dur - 0.2, 1), (dur, 0)])

def slurp(dur=0.6):
    n = int(dur * SR); t = t_axis(n); out = np.zeros(n); x = noise(n); blk = 512
    for i in range(0, n, blk):
        fc = 500 + 1400 * (i / n); seg = x[max(0, i - 2048): i + blk]; y = bp(seg, fc * 0.8, fc * 1.3); out[i:i + blk] = y[-len(out[i:i + blk]):]
    return out * (0.6 + 0.4 * np.sin(2 * np.pi * 9 * t) ** 2) * env(n, [(0, 0), (0.05, 1), (dur - 0.1, 1), (dur, 0)])

def chime_up(notes=(72, 76, 79, 84, 88)):
    return lay(*[(celesta(hz(k), 1.4), i * 0.06) for i, k in enumerate(notes)])


# ------------------------------------------------------------------ music
PH_MIN = [(60, 1), (0, 1), (63, 1), (0, 1), (65, 1), (66, 1), (67, 2), (70, 1), (0, 1), (67, 1), (0, 1), (66, 1), (65, 1), (63, 2),
          (60, 1), (0, 1), (63, 1), (0, 1), (65, 1), (66, 1), (67, 1), (72, 1), (71, 2), (67, 2), (63, 2), (62, 2)]
BASS_MIN = [36, 43, 36, 43, 32, 39, 31, 38]
PH_MAJ = [(60, 1), (0, 1), (64, 1), (0, 1), (67, 1), (69, 1), (72, 2), (76, 1), (0, 1), (72, 1), (0, 1), (69, 1), (67, 1), (64, 2),
          (65, 1), (0, 1), (69, 1), (0, 1), (72, 1), (69, 1), (67, 2), (64, 1), (67, 1), (62, 2), (60, 4)]
BASS_MAJ = [36, 43, 36, 43, 41, 36, 43, 36]

def tune(m, t0, t1, eighth, gain, ph, bass, inst=pizz, bass_gain=1.6, oct_=0):
    t, i = t0, 0
    while t < t1:
        k, l = ph[i % len(ph)]
        if k: m.add(inst(hz(k + oct_), l * eighth * 1.6), t, gain)
        if (i % len(ph)) == 0: pass
        t += l * eighth; i += 1
    tb, j = t0, 0
    while tb < t1:
        m.add(pluck_bass(hz(bass[j % len(bass)]), eighth * 2 * 0.95), tb, gain * bass_gain); tb += eighth * 2; j += 1

def ticks(m, t0, t1, step, gain):
    t, j = t0, 0
    while t < t1: m.add(wood(1100 if j % 2 == 0 else 820), t, gain); t += step; j += 1

def score():
    m = Bus(); E8 = 0.25  # an eighth note at 120 bpm
    # the opening: the tune at once, light (the fall), then on under the landing
    tune(m, 0.0, S('o3'), E8, 0.05, PH_MIN, BASS_MIN)
    # the countdown: the tune with a ticking clock, a little louder each phrase
    tune(m, S('o3'), S('c1'), E8, 0.055, PH_MIN, BASS_MIN)
    ticks(m, S('o3'), S('c1'), 0.5, 0.035)
    # ten seconds: the clock doubles, strings tremble and climb, a snare roll into the blast
    ticks(m, S('c1'), TB - 0.25, 0.25, 0.045)
    cc = TB - 0.25 - S('c1')
    for k in (48, 55, 60, 63): m.add(strings([hz(k)], cc, att=cc * 0.8, rel=0.05, bright=1600, trem=0.6), S('c1'), 0.03)
    m.add(roll(cc, 0.1, 1.0), S('c1'), 0.11)
    # the blast (a beat of silence before it, then the hit)
    m.add(kick(), TB, 0.5); m.add(crash(3.0), TB, 0.22); m.add(stab((48, 51, 55, 60), 0.8), TB, 0.12); m.add(tuba(hz(36), 1.2), TB, 0.25)
    # the sky: a light waltz
    waltz(m, S('c4', 0.4), TI - 0.9, 0.42, 0.045)
    # the beach: the tune in C major on xylophone and plucks, a ta-da on the landing
    m.add(stab((60, 64, 67, 72), 1.0), TI, 0.1); m.add(tuba(hz(36), 1.0), TI, 0.22); m.add(crash(2.0), TI, 0.1)
    for i, k in enumerate((72, 76, 79, 84)): m.add(xylo(hz(k), 1.0), TI + i * 0.05, 0.06)
    tune(m, TI + 0.6, DUR - 1.0, E8, 0.045, PH_MAJ, BASS_MAJ, inst=lambda f, d: xylo(f, max(d, 0.4)) * 0.8)
    # the button at the end
    tend = DUR - 0.9
    m.add(pizz(hz(60), 0.4), tend, 0.07); m.add(pizz(hz(67), 0.4), tend + 0.18, 0.07); m.add(pluck_bass(hz(36), 0.6), tend + 0.18, 0.1)
    return m.x


# ------------------------------------------------------------------ sound effects (all centred, single events)
def fx():
    a = Bus()
    # the lava: one steady low rumble under the crater shots, a little louder as the eruption nears
    c0, c1 = 0.0, TB
    n = int((c1 - c0) * SR); t = t_axis(n)
    rum = lp(brown(n), 90) * (0.7 + 0.6 * np.clip((t + c0 - S('o3')) / (c1 - S('o3')), 0, 1) ** 2) * env(n, [(0, 0), (0.5, 1), (c1 - c0 - 0.05, 1), (c1 - c0, 0)])
    a.add(norm(rum, 1.0), c0, 0.16)
    # the fall: wind and a falling slide whistle, the landing thump
    n = int(TL * SR); a.add(bp(noise(n), 300, 2500) * env(n, [(0, 0), (0.4, 0.6), (TL - 0.1, 1), (TL, 0)]), 0.0, 0.05)
    a.add(slide([(0, 1700), (TL, 420)], TL), 0.0, 0.035)
    a.add(lay(thump(80, 0.5) * 1.3, boom(1.5, 48) * 0.6, crack(0.6) * 0.4), TL, 0.32)
    # bubbles here and there in the crater
    for tb in (S('o3', 0.3), S('o3', 0.8), S('o4', 0.6), S('a2', 0.5), S('b3', 0.2)): a.add(blub(), tb, 0.08)
    # the floor cracking and glowing
    a.add(crack(1.0), S('a1', 0.1), 0.12); a.add(crack(0.6), S('a1', 0.45), 0.08)
    # the big bubble swells and pops
    a.add(lp(brown(int(T_a3 * SR)), 160) * np.linspace(0, 1, int(T_a3 * SR)) ** 2, S('a3'), 0.25)
    a.add(pop_big(), S('a3', 0.78), 0.35)
    # her tea: a kettle whistle
    a.add(kettle(1.4), S('a4', 0.25), 0.05)
    # rocks: whistling down, landing in the lava
    for i, d in enumerate((0, 0.12, 0.25, 0.38, 0.5, 0.6)):
        th = S('b1') - 0.5 + d + 1.597
        a.add(slide([(0, 1300 - i * 80), (0.9, 450)], 0.9), th - 0.9, 0.012)
        a.add(lay(thump(90 + i * 10, 0.3), lp(noise(int(0.4 * SR)), 1500) * np.exp(-t_axis(int(0.4 * SR)) * 9) * 0.5), th, 0.12)
    # the umbrella: snaps open, a rock bounces off it
    a.add(fwump(), S('b2', 0.08), 0.22)
    a.add(lay(knock(300) * 0.8, boing(0.8, 170)), S('b2', 0.5), 0.2)
    # the yarn rolls off and lands on the slab
    a.add(scrape(T_b3 * 0.5, 200, 900), S('b3'), 0.04); a.add(thump(140, 0.2), S('b3', 0.85), 0.12)
    # angry: a dramatic hit
    tb4 = S('b4')
    for i, (k, d) in enumerate(((43, 0.0), (42, 0.22), (36, 0.44))): a.add(lay(tuba(hz(k), 0.3 if i < 2 else 0.9), stab((k + 12, k + 15, k + 19), 0.25 if i < 2 else 0.8) * 0.8), tb4 + d, 0.1)
    a.add(crash(1.6), tb4 + 0.44, 0.06)
    # the cane: a whoosh, the hook clinks, the yarn lands back in her lap
    tS, tH, tY = Wd('b5', 1), Wd('b5', 4, True), Wd('b5', 5, True)
    a.add(whoosh(0.45, 300, 3200), tS - 0.2, 0.12); a.add(lay(knock(1900), bell(1400, 0.4) * 0.3), tH, 0.1)
    a.add(whoosh(0.4, 2500, 400, rev=True), tH + 0.02, 0.07); a.add(thump(200, 0.15), tY, 0.1)
    for i, k in enumerate((72, 76, 79)): a.add(xylo(hz(k), 0.6), tY + 0.02 + i * 0.07, 0.05)
    # the chair rock-walks to the vent; the vent hisses into the blast
    for i in range(3): a.add(lay(knock(380) * 0.8, thump(120, 0.15) * 0.6), S('c2') + T_c2 * 0.5 * (0.15 + 0.85 * (i + 1) / 3) - 0.02, 0.12)
    a.add(hiss(TB - S('c2', 0.5)), S('c2', 0.5), 0.03)
    # the blast
    a.add(lay(boom(4.0, 36) * 1.2, taiko(2.0, 50) * 0.8, lp(brown(int(3 * SR)), 300) * np.exp(-t_axis(int(3 * SR)) * 1.2)), TB, 0.5)
    # the rise: a whoosh up, then quiet air; a gull, the needles clicking
    a.add(whoosh(1.0, 200, 2600), S('c4') - 0.1, 0.1)
    a.add(gull(0.5), S('c5', 0.45), 0.05); a.add(gull(0.4), S('c5', 0.62), 0.035)
    for tk0, tk1 in ((S('o4'), S('a1')), (S('c5'), S('d1'))):
        t = tk0 + 0.1
        while t < tk1 - 0.1: a.add(knock(2600 + 400 * rng.random()), t, 0.012); t += 0.17 + 0.05 * rng.random()
    # the beach: a falling whistle, the chair lands in the sand
    a.add(slide([(0, 1500), (1.1, 380)], 1.1), TI - 1.1, 0.04)
    a.add(lay(thump(70, 0.5) * 1.2, lp(noise(int(0.9 * SR)), 2500) * np.exp(-t_axis(int(0.9 * SR)) * 5) * 0.6), TI, 0.35)
    # one scarf, finished: a sparkle; the last sip
    a.add(chime_up(), Wd('d2', 2), 0.06)
    a.add(slurp(0.6), S('d3', 0.27), 0.05)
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


T_a3, T_b3, T_c2 = LINES['a3']['dur'], LINES['b3']['dur'], LINES['c2']['dur']
if __name__ == '__main__':
    if CFG.get('estimate'): sys.exit('build/epgranny/timeline.json is an estimate: run epgranny_timing.py on the takes first')
    print('voices…'); vo, act = voices()
    print('score…'); mus = score()
    print('fx…'); amb = fx()
    bed = mus * 0.7 * (1 - 0.25 * act) + amb * 0.9
    mix = vo + B.sidechain(bed, vo, act, margin_db=10)
    mix = np.tanh(mix * 1.1) / 1.1
    f = int(0.6 * SR); mix[:, -f:] *= np.linspace(1, 0, f)
    raw = os.path.join(BUILD, 'soundtrack_raw.wav'); write(raw, mix)
    final = os.path.join(BUILD, 'soundtrack.wav')
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', raw, '-af', 'loudnorm=I=-14:TP=-1.5:LRA=11', '-ar', str(SR), final], check=True)
    db = lambda s: 20 * np.log10(np.sqrt((s ** 2).mean()) + 1e-9)
    sc = B.sidechain(bed, vo, act, margin_db=10); worst = (99, '')
    for Ln in CFG['lines']:
        i = int(Ln['at'] * SR); j = i + int(min(1.5, Ln['dur']) * SR)
        worst = min(worst, (db(vo[:, i:j]) - db(sc[:, i:j]), Ln['id']))
    print('wrote', final, f"{mix.shape[1] / SR:.2f}s | worst voice-over-bed margin {worst[0]:.1f} dB ({worst[1]})")
