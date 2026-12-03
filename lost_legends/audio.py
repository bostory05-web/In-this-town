"""Soundtrack for LOST LEGENDS 002: narration + synthesized orchestral bed + Foley, mixed to WAV.

usage: python3 audio.py OUT.wav NARR_DIR
NARR_DIR holds seg_0.wav .. seg_6.wav from narration.py (44.1 kHz mono).
Everything except the narrator is synthesized here (numpy/scipy), so the film has no third-party audio.
"""
import os
import sys
import numpy as np
from scipy.signal import butter, sosfilt, fftconvolve
import soundfile as sf

from film import DURATION, SEG_T

SR = 44100
N = int(DURATION * SR)
rng = np.random.default_rng(1726)


# ------------------------------------------------------------------ helpers
def tt(d):
    return np.arange(int(d * SR)) / SR


def noise(d):
    return rng.standard_normal(int(d * SR))


def env(n, a=0.005, r=0.1, curve=4.0):
    t = np.arange(n) / SR
    e = np.minimum(1, t / max(a, 1e-4))
    return e * np.exp(-curve * t / max(r, 1e-4))


def ramp(n, pts):
    """Piecewise-linear envelope; pts = [(sec, value), ...]."""
    xs, ys = zip(*pts)
    return np.interp(np.arange(n) / SR, xs, ys)


def bp(x, lo, hi, order=2):
    return sosfilt(butter(order, [lo, hi], btype="band", fs=SR, output="sos"), x)


def lp(x, f, order=2):
    return sosfilt(butter(order, f, btype="low", fs=SR, output="sos"), x)


def hp(x, f, order=2):
    return sosfilt(butter(order, f, btype="high", fs=SR, output="sos"), x)


def impulse(d, decay, lo=200, hi=6000, pre=0.012):
    """Synthetic room impulse response: early reflections + a diffuse noise tail."""
    n = int(d * SR)
    ir = rng.standard_normal(n) * np.exp(-np.arange(n) / SR / decay)
    ir = bp(ir, lo, hi)
    ir[: int(pre * SR)] = 0
    ir[0] = 1.0
    for dt, g in ((0.023, 0.5), (0.041, 0.38), (0.067, 0.3), (0.093, 0.22)):
        ir[int(dt * SR)] += g
    return ir / np.abs(ir).sum() * 18


CELLAR = impulse(2.6, 0.55, 150, 4000)
ROOM = impulse(0.7, 0.12, 300, 7000)
HALL = impulse(3.5, 0.9, 80, 2500)


def verb(x, ir, wet=0.35):
    y = fftconvolve(x, ir)[: len(x) + len(ir)]
    out = np.zeros(len(y))
    out[: len(x)] += x * (1 - wet)
    return out + y * wet / (np.abs(y).max() + 1e-9) * (np.abs(x).max() + 1e-9)


def midi(n):
    return 440.0 * 2 ** ((n - 69) / 12)


class Mix:
    def __init__(self):
        self.sfx = np.zeros(N + SR * 4)
        self.amb = np.zeros(N + SR * 4)
        self.music = np.zeros(N + SR * 4)
        self.voice = np.zeros(N + SR * 4)

    def add(self, bus, t, sig, gain=1.0):
        arr = getattr(self, bus)
        i = int(t * SR)
        if i < 0:
            sig, i = sig[-i:], 0
        j = min(len(arr), i + len(sig))
        if j > i:
            arr[i:j] += sig[: j - i] * gain


M = Mix()


# ------------------------------------------------------------------ ambience
def wind(d, base=380, gust_rate=0.18, seed=0):
    n = int(d * SR)
    r = np.random.default_rng(seed)
    x = r.standard_normal(n)
    t = np.arange(n) / SR
    g = 0.55 + 0.45 * np.sin(2 * np.pi * gust_rate * t + seed) * np.sin(2 * np.pi * gust_rate * 0.37 * t + 1.3)
    lo = lp(x, base) * 3 + bp(x, base * 1.5, base * 3.2) * 0.8 * g
    return lo * g


def bird(f0=3200):
    """Distant songbird: two or three quick chirps."""
    out = []
    for _ in range(rng.integers(2, 4)):
        d = rng.uniform(0.05, 0.11)
        t = tt(d)
        f = f0 * rng.uniform(0.85, 1.2) * (1 + 0.35 * np.sin(np.pi * t / d))
        s = np.sin(np.cumsum(f) / SR * 2 * np.pi) * np.sin(np.pi * t / d) ** 2
        out += [s, np.zeros(int(rng.uniform(0.03, 0.09) * SR))]
    return np.concatenate(out)


def crow():
    d = 0.32
    t = tt(d)
    f = 520 - 140 * t / d
    s = np.sign(np.sin(np.cumsum(f) / SR * 2 * np.pi)) * 0.4 + noise(d) * 0.3
    return bp(s, 500, 2400) * np.sin(np.pi * t / d) ** 0.6


def creak(d=0.6, f0=95, f1=140, seed=0, rough=0.8):
    """Wood creak: a stick-slip pulse train with a wandering rate, through wood resonances."""
    r = np.random.default_rng(seed)
    t = tt(d)
    rate = f0 + (f1 - f0) * np.sin(np.pi * t / d) + 18 * np.sin(2 * np.pi * 3.1 * t + seed)
    ph = np.cumsum(rate) / SR
    pulses = (np.diff(np.floor(ph), prepend=0) > 0).astype(float)
    pulses *= 1 + rough * r.standard_normal(len(t)) * 0.3
    s = bp(pulses, 300, 900) * 1.2 + bp(pulses, 1200, 2600) * 0.6 + bp(pulses, 140, 260) * 0.8
    return s * np.sin(np.pi * t / d) ** 0.7


def fire(d, seed=3):
    """Hearth: low roar + random crackles/pops."""
    r = np.random.default_rng(seed)
    n = int(d * SR)
    roar = lp(r.standard_normal(n), 300) * 1.4
    roar *= 0.7 + 0.3 * np.sin(np.arange(n) / SR * 2 * np.pi * 0.9)
    crack = np.zeros(n)
    for _ in range(int(d * 22)):
        i = r.integers(0, n - 2000)
        L = r.integers(60, 900)
        crack[i:i + L] += r.standard_normal(L) * np.exp(-np.arange(L) / (L / 5)) * r.uniform(0.2, 1.0)
    return roar + hp(crack, 1500) * 0.9


def candle_flutter(d):
    return lp(noise(d), 120) * 0.6


# ------------------------------------------------------------------ Foley
def step_dirt(gain=1.0):
    d = 0.16
    s = lp(noise(d), 900) * env(int(d * SR), 0.003, 0.06) + bp(noise(d), 1800, 5000) * env(int(d * SR), 0.001, 0.03) * 0.3
    return s * gain


def step_stone():
    d = 0.22
    n = int(d * SR)
    heel = np.sin(2 * np.pi * 110 * tt(d)) * env(n, 0.001, 0.03) * 0.8
    scuff = bp(noise(d), 700, 4000) * env(n, 0.002, 0.05) * 0.6
    tap = bp(noise(d), 2500, 7000) * env(n, 0.0005, 0.008)
    return heel + scuff + tap


def tick(f=3400, d=0.03, g=1.0):
    n = int(d * SR)
    return (bp(noise(d), f * 0.7, f * 1.3) * 0.8 + np.sin(2 * np.pi * f * 1.7 * tt(d)) * 0.3) * env(n, 0.0003, 0.006) * g


def clock_tock(f=1500):
    d = 0.25
    s = np.sin(2 * np.pi * f * tt(d)) * env(int(d * SR), 0.0005, 0.05) * 0.5
    s += np.sin(2 * np.pi * f * 2.76 * tt(d)) * env(int(d * SR), 0.0005, 0.02) * 0.3
    k = tick(f * 1.5, 0.04)
    s[: len(k)] += k
    return s


def bell_toll(f=196, d=3.0):
    t = tt(d)
    s = np.zeros(len(t))
    for ratio, g, dec in ((0.5, 0.5, 1.6), (1.0, 1.0, 1.1), (1.19, 0.45, 0.8), (1.5, 0.35, 0.7), (2.0, 0.3, 0.5),
                          (2.74, 0.2, 0.3)):
        s += np.sin(2 * np.pi * f * ratio * t) * np.exp(-t / dec) * g
    return s * np.minimum(1, t / 0.004)


def paper(d=0.5, bright=1.0, seed=5):
    """Paper handling: band-limited crackle with fast random amplitude flutter."""
    r = np.random.default_rng(seed)
    n = int(d * SR)
    x = r.standard_normal(n)
    flutter = lp(np.abs(r.standard_normal(n)) ** 3, 60)
    flutter /= flutter.max() + 1e-9
    s = bp(x, 1500, 9000) * flutter * bright + bp(x, 300, 1500) * flutter * 0.4
    return s * np.sin(np.pi * np.arange(n) / n) ** 0.5


def page_turn():
    d = 0.75
    n = int(d * SR)
    t = tt(d)
    sweep = bp(noise(d), 800, 7000) * ramp(n, [(0, 0), (0.15, 0.6), (0.5, 1.0), (0.62, 0.2), (0.75, 0)])
    snap = bp(noise(0.06), 2000, 9000) * env(int(0.06 * SR), 0.001, 0.02)
    out = sweep + paper(d, 0.6, seed=11) * 0.6
    out[int(0.52 * SR): int(0.52 * SR) + len(snap)] += snap * 1.4
    return out * (1 + 0 * t)


def pencil(d=2.2, seed=8):
    """Quick sketching strokes (the drawing is being 'revealed')."""
    r = np.random.default_rng(seed)
    n = int(d * SR)
    s = np.zeros(n)
    i = 0
    while i < n - SR // 4:
        L = int(r.uniform(0.08, 0.28) * SR)
        stroke = bp(r.standard_normal(L), 2500, 8000) * np.sin(np.pi * np.arange(L) / L) ** 0.8
        stroke *= 1 + 0.5 * np.sin(np.arange(L) / SR * 2 * np.pi * r.uniform(25, 45))
        s[i:i + L] += stroke * r.uniform(0.5, 1.0)
        i += L + int(r.uniform(0.02, 0.12) * SR)
    return s


def wood_pry():
    d = 1.3
    s = creak(1.0, 60, 220, seed=4, rough=1.2) * 1.2
    out = np.zeros(int(d * SR))
    out[: len(s)] += s
    crack = bp(noise(0.25), 400, 5000) * env(int(0.25 * SR), 0.001, 0.07) * 1.6
    crack += lp(noise(0.25), 200) * env(int(0.25 * SR), 0.001, 0.12) * 2
    i = int(0.95 * SR)
    out[i:i + len(crack)] += crack
    return out


def thump(f=48, d=1.6, g=1.0):
    t = tt(d)
    f_t = f * (1 + 0.8 * np.exp(-t / 0.05))
    body = np.sin(np.cumsum(f_t) / SR * 2 * np.pi) * np.exp(-t / 0.45)
    knock = lp(noise(d), 600) * np.exp(-t / 0.08) * 0.8
    rattle = bp(noise(d), 1500, 6000) * np.exp(-t / 0.4) * (0.5 + 0.5 * np.sin(2 * np.pi * 23 * t)) * 0.15
    return (body + knock + rattle) * g


def rumble(d, f=35):
    t = tt(d)
    return lp(noise(d), 80) * 4 + np.sin(2 * np.pi * f * t) * 0.3


def debris(d=1.2):
    """Dust and grit trickling down after the impact."""
    n = int(d * SR)
    s = np.zeros(n)
    for _ in range(90):
        i = rng.integers(0, n - 400)
        L = rng.integers(40, 300)
        s[i:i + L] += rng.standard_normal(L) * np.exp(-np.arange(L) / (L / 4)) * rng.uniform(0.1, 0.6)
    return hp(s, 2000) * ramp(n, [(0, 1), (d, 0)])


def metal_creak(d=0.45, seed=2):
    """Lantern bail swinging on its ring."""
    t = tt(d)
    f = 1900 + 500 * np.sin(np.pi * t / d + seed)
    s = np.sin(np.cumsum(f) / SR * 2 * np.pi) * 0.25 + bp(noise(d), 2500, 6000) * 0.25
    return s * np.sin(np.pi * t / d) ** 2


def lantern_set():
    d = 0.5
    t = tt(d)
    clank = sum(np.sin(2 * np.pi * f * t) * np.exp(-t / dc) * g
                for f, dc, g in ((820, 0.12, 0.5), (1910, 0.07, 0.35), (3270, 0.04, 0.2)))
    return clank + lp(noise(d), 500) * env(int(d * SR), 0.001, 0.04) * 1.5


def hiss_out(d=0.4):
    n = int(d * SR)
    s = bp(noise(d), 2500, 9000) * ramp(n, [(0, 0.4), (0.08, 1), (d, 0)])
    puff = lp(noise(d), 400) * ramp(n, [(0, 0), (0.25, 0.6), (d, 0)])
    return s + puff


def golden_hum(d):
    """The thing behind the door: a deep, beating, slightly 'choral' hum."""
    t = tt(d)
    s = np.zeros(len(t))
    for f, g in ((55, 1.0), (55.7, 0.8), (110.3, 0.5), (164.8, 0.25), (221, 0.12)):
        s += np.sin(2 * np.pi * f * t + rng.uniform(0, 6)) * g
    s *= 0.75 + 0.25 * np.sin(2 * np.pi * 0.7 * t)
    return s + bp(noise(d), 600, 1400) * 0.05


def heartbeat(d, bpm=62):
    out = np.zeros(int(d * SR))
    per = 60 / bpm
    b = thump(40, 0.35, 0.6)
    t = 0.0
    while t < d - 0.4:
        for off, g in ((0, 1.0), (0.24, 0.6)):
            i = int((t + off) * SR)
            j = min(len(out), i + len(b))
            out[i:j] += b[: j - i] * g
        t += per
    return lp(out, 120)


def impact():
    """Final hit: sub drop + low brass/orch 'boom' + a reversed tail cut dead."""
    d = 2.0
    t = tt(d)
    sub = np.sin(np.cumsum(60 * (0.5 + 0.5 * np.exp(-t / 0.3))) / SR * 2 * np.pi) * np.exp(-t / 0.9)
    boom = lp(noise(d), 160) * np.exp(-t / 0.35) * 3
    brass = sum(np.sign(np.sin(2 * np.pi * midi(nn) * t)) for nn in (26, 33, 38, 41)) * 0.08
    brass = lp(brass, 700) * np.exp(-t / 0.7)
    return sub * 1.4 + boom + brass


def riser(d):
    n = int(d * SR)
    t = tt(d)
    x = noise(d)
    out = np.zeros(n)
    hops = 24
    for i in range(hops):
        a, b = i * n // hops, (i + 1) * n // hops
        fc = 300 * (12 ** (i / hops))
        out[a:b] = bp(x, fc, fc * 2.2)[a:b]
    sw = np.sin(np.cumsum(70 + 160 * (t / d) ** 2) / SR * 2 * np.pi) * 0.5
    return (out * 0.6 + sw) * (t / d) ** 2


# ------------------------------------------------------------------ orchestral bed
def strings(notes, d, attack=1.2, release=1.4, bright=1400, vib=4.6, trem=0.0):
    """Ensemble string pad: detuned saws with vibrato, low-passed (bowed body)."""
    t = tt(d)
    s = np.zeros(len(t))
    for nn in notes:
        f = midi(nn)
        for det in (-0.12, 0.0, 0.13):
            fv = f * 2 ** (det / 12) * (1 + 0.004 * np.sin(2 * np.pi * (vib + det) * t + nn))
            ph = np.cumsum(fv) / SR
            s += (2 * (ph % 1) - 1) / (1 + 0.15 * (nn > 60))
    s = lp(s, bright, order=2)
    s = hp(s, 45)
    if trem:
        s *= 0.55 + 0.45 * np.abs(np.sin(2 * np.pi * trem * t))
    e = ramp(len(t), [(0, 0), (attack, 1), (max(attack, d - release), 1), (d, 0)])
    return s * e / (len(notes) * 3)


def cello_pulse(note, t0, t1, per, gain):
    """Low, bowed staccato pulse (suspense ostinato)."""
    t = t0
    while t < t1:
        d = per * 0.8
        x = strings([note, note - 12], d, attack=0.04, release=d * 0.6, bright=700, vib=0)
        M.add("music", t, x, gain)
        t += per


def build_score():
    # (start, dur, notes, gain, kwargs) -- D minor colour, darker as he goes down
    cues = [
        (0.0, 7.6, [38, 45, 50, 53], 0.55, {}),                  # Dm: wide open aerial
        (6.8, 7.6, [34, 41, 50, 53], 0.5, {}),                   # Bb: arrival
        (13.4, 6.4, [43, 50, 55, 58], 0.5, {"bright": 1100}),    # Gm: the clocks
        (20.4, 8.6, [38, 45, 50, 53, 57], 0.45, {"bright": 1000}),  # Dm add9: the diary
        (28.6, 6.6, [37, 44, 49, 52], 0.5, {"bright": 900}),     # C#dim colour: descent
        (34.4, 5.4, [34, 41, 46, 50, 53], 0.55, {"bright": 1300}),  # Bbmaj: the chamber, awe
    ]
    for t0, d, notes, g, kw in cues:
        M.add("music", t0, strings(notes, d, attack=1.0, release=1.6, **kw), g)
    # low drone under everything until the end card
    M.add("music", 0.0, strings([26, 33], 43.0, attack=2.5, release=0.05, bright=400, vib=0.0), 0.5)
    # high, thin harmonics for unease
    M.add("music", 7.4, strings([81], 6.0, attack=2.0, release=2.0, bright=5000, vib=5.5), 0.12)
    M.add("music", 20.6, strings([86, 87], 8.0, attack=2.5, release=2.0, bright=6000, vib=6.0), 0.07)
    # suspense ostinato from the floorboards on; quickens on the stairs
    cello_pulse(38, 21.0, 28.6, 0.6, 0.35)
    cello_pulse(37, 28.6, 32.4, 0.42, 0.45)
    cello_pulse(37, 32.4, 33.9, 0.3, 0.5)
    # tremolo strings building at the door
    M.add("music", 31.4, strings([61, 64, 67], 3.0, attack=2.4, release=0.4, bright=3500, trem=9), 0.4)
    # the map: a held, uneasy cluster that thins into the pause before the last line
    M.add("music", 37.0, strings([46, 49, 52, 53], 3.2, attack=0.6, release=1.4, bright=1800), 0.45)
    M.add("music", 38.95, bell_toll(98, 3.2), 0.22)
    # last line: one low chord, then dread rising into the shadow
    M.add("music", 40.5, strings([26, 37, 41, 44], 2.6, attack=0.3, release=0.1, bright=700), 0.6)
    M.add("music", 41.6, strings([73, 74, 75], 1.4, attack=1.3, release=0.02, bright=6000, trem=13), 0.3)
    # end card: a single soft low tone under the question
    M.add("music", 43.9, strings([38, 45], 1.1, attack=0.6, release=0.5, bright=500, vib=0), 0.25)


# ------------------------------------------------------------------ cue sheet
def build_sfx():
    # --- A/B/C: the empty village (wind, birds, creaking wood, sign, laundry)
    M.add("amb", 0.0, wind(7.6, 420, seed=1), 0.09)
    for t in (0.6, 1.5, 2.3, 3.4, 4.1, 5.6, 6.6):
        M.add("amb", t, bird(rng.uniform(2600, 4200)), 0.035)
    M.add("amb", 1.9, crow(), 0.04)
    for i, t in enumerate((2.9, 3.85, 4.5)):
        M.add("sfx", t, creak(0.55, 110 + 20 * i, 160, seed=10 + i), 0.12)   # the swinging sign
    M.add("sfx", 3.0, paper(1.5, 0.3, seed=20), 0.04)                         # flapping laundry
    M.add("amb", 4.7, candle_flutter(2.6), 0.08)
    M.add("amb", 4.7, wind(2.65, 250, seed=2), 0.03)                          # wind outside, muffled
    # --- D/E/F: the traveler arrives
    M.add("amb", 7.35, wind(4.0, 400, seed=3), 0.08)
    t = 7.45
    while t < 10.2:
        M.add("sfx", t, step_dirt(rng.uniform(0.8, 1.1)), 0.22)
        t += np.pi / 11.5
    M.add("sfx", 10.35, creak(1.15, 70, 170, seed=21, rough=1.0), 0.32)     # door creak
    M.add("sfx", 10.3, tick(1200, 0.05), 0.4)                                  # latch
    M.add("amb", 10.6, fire(3.6, seed=4), 0.12)                                # warmth spills out
    t = 11.75 - 0.3
    while t < 13.9:                                                            # chair rocks at its extremes
        M.add("sfx", t, creak(0.42, 130, 190, seed=int(t * 10)), 0.14)
        t += np.pi / 2.2
    M.add("sfx", 13.0, heartbeat(1.3), 0.4)
    # --- G: every clock frozen. No ticking -- just a dull 'tock' accent on each cut.
    for t, f in ((14.2, 1400), (15.3, 1100), (16.4, 700)):
        M.add("sfx", t, clock_tock(f), 0.32)
    M.add("sfx", 16.4, bell_toll(130, 1.6), 0.10)
    M.add("amb", 14.2, wind(3.3, 220, seed=5), 0.035)
    # --- H: his pocket watch ticks ... then stops. Silence.
    t = 17.5
    while t < 19.66 + 1e-6:
        M.add("sfx", t, tick(4200, 0.03), 0.42)
        t += 0.24
    M.add("sfx", 19.66, tick(2300, 0.05), 0.5)                                 # the last, slightly 'wrong' tick
    # --- J: the floorboard
    M.add("amb", 20.9, wind(3.2, 200, seed=6), 0.03)
    M.add("sfx", 21.1, wood_pry(), 0.35)
    M.add("sfx", 22.55, step_dirt(1.0), 0.25)                                  # board set aside
    M.add("sfx", 23.0, paper(0.8, 0.5, seed=12), 0.12)                         # hand finds the diary
    M.add("sfx", 23.6, lp(noise(0.3), 400) * env(int(0.3 * SR), 0.003, 0.08), 0.25)   # lifted out
    # --- K/L: pages
    M.add("sfx", 24.15, paper(0.4, 0.8, seed=13), 0.18)
    M.add("sfx", 24.55, page_turn(), 0.30)
    M.add("sfx", 25.2, page_turn(), 0.26)
    M.add("sfx", 26.55, pencil(2.2), 0.08)
    # --- M/N: stone stairs and tunnel, with echo
    steps = np.zeros(int(4.0 * SR))
    for t0, t1, per in ((29.0, 31.2, np.pi / 8.5), (31.2, 32.5, np.pi / 9)):
        t = t0
        while t < t1:
            i = int((t - 28.9) * SR)
            s = step_stone() * rng.uniform(0.8, 1.05)
            steps[i:i + len(s)] += s
            t += per
    M.add("sfx", 28.9, verb(steps, CELLAR, 0.5), 0.40)
    for t in (29.3, 30.4, 31.5):
        M.add("sfx", t, verb(metal_creak(0.45, seed=int(t)), CELLAR, 0.4), 0.10)
    M.add("amb", 28.9, lp(noise(6.0), 160) * 0.8, 0.05)                        # underground air
    for t in (29.8, 31.0, 32.1):                                               # water drips
        d = tt(0.12)
        drip = np.sin(np.cumsum(1400 + 900 * d / 0.12) / SR * 2 * np.pi) * np.exp(-d / 0.03)
        M.add("sfx", t, verb(drip, CELLAR, 0.6), 0.08)
    # --- O: the massive door; something behind it moves
    M.add("sfx", 32.3, golden_hum(5.0) * ramp(int(5.0 * SR), [(0, 0), (1.2, 1), (4.0, 1), (5.0, 0)]), 0.13)
    M.add("sfx", 33.25, riser(0.7), 0.10)
    M.add("sfx", 33.95, verb(thump(42, 1.8), HALL, 0.45), 0.85)
    M.add("sfx", 33.95, rumble(1.4) * ramp(int(1.4 * SR), [(0, 1), (1.4, 0)]), 0.18)
    M.add("sfx", 34.05, debris(1.3), 0.12)
    # --- P/Q: chamber, lantern down, the map
    M.add("amb", 34.9, lp(noise(6.0), 140) * 0.8, 0.05)
    M.add("sfx", 35.95, verb(lantern_set(), CELLAR, 0.35), 0.35)
    M.add("sfx", 37.05, paper(0.6, 0.4, seed=14), 0.10)
    M.add("sfx", 38.95, verb(paper(0.25, 0.8, seed=15), ROOM, 0.2), 0.10)      # match-cut swish
    M.add("sfx", 39.45, verb(paper(0.25, 0.8, seed=16), ROOM, 0.2), 0.10)
    # --- R/S: the name; the shadow; the lantern dies; impact; nothing.
    M.add("sfx", 40.55, verb(thump(36, 1.4, 0.7), HALL, 0.4), 0.55)
    M.add("sfx", 41.7, riser(1.3), 0.14)
    M.add("sfx", 42.3, heartbeat(0.7, 90), 0.5)
    M.add("sfx", 42.6, hiss_out(0.4), 0.22)
    M.add("sfx", 43.0, verb(impact(), HALL, 0.35), 1.0)


def build_voice(narr_dir):
    for i, t0 in enumerate(SEG_T):
        x, sr = sf.read(os.path.join(narr_dir, f"seg_{i}.wav"))
        assert sr == SR, sr
        if x.ndim > 1:
            x = x.mean(axis=1)
        # documentary voice chain: rumble cut, gentle low-mid warmth, de-harsh, light compression, small room
        x = hp(x, 70)
        x = x + lp(x, 220) * 0.35 - bp(x, 3500, 6000) * 0.15
        a = np.abs(x)
        lvl = np.maximum(lp(a, 12), 0) + 1e-4
        thr = np.percentile(lvl, 70)
        gain = np.where(lvl > thr, (thr / lvl) ** 0.45, 1.0)
        x = x * gain
        x = verb(x, ROOM, 0.12)
        x /= np.abs(x).max() + 1e-9
        M.add("voice", t0, x, 0.85)


def mixdown():
    n = N
    v = M.voice[:n]
    venv = lp(np.abs(v), 6) * 4
    venv = np.clip(venv / (venv.max() + 1e-9) * 3, 0, 1)
    duck = 1 - 0.5 * venv
    music = M.music[:n] * duck
    amb = M.amb[:n] * (1 - 0.35 * venv)
    sfx = M.sfx[:n] * (1 - 0.2 * venv)
    t = np.arange(n) / SR
    # the silence after the watch stops: everything but the voice falls away 19.66 -> 20.6
    gap = np.interp(t, [19.6, 19.7, 20.4, 21.2], [1, 0.06, 0.06, 1])
    music *= gap
    amb *= gap
    # the pause before the last line: the bed thins out
    music *= np.interp(t, [39.6, 40.0, 40.45, 40.55], [1, 0.35, 0.35, 1])
    # hard silence after the impact tail, then the soft end-card tone only
    after = np.interp(t, [43.0, 44.2, 44.9], [1, 0.25, 0.0])
    sfx *= after
    amb *= np.where(t < 43.0, 1, 0)
    music *= np.where(t < 43.0, 1, np.interp(t, [43.0, 43.9, 44.9], [0, 1, 0]))
    out = v * 1.0 + music * 0.55 + amb * 2.6 + sfx * 1.0
    # fade-in, soft limiter
    out *= np.interp(t, [0, 0.4], [0, 1])
    out = np.tanh(out * 1.2) / np.tanh(1.2)
    out /= np.abs(out).max() + 1e-9
    return (out * 0.89).astype(np.float32)


def main(out, narr_dir):
    build_score()
    build_sfx()
    build_voice(narr_dir)
    mix = mixdown()
    sf.write(out, mix, SR)
    print("audio ->", out, f"{len(mix) / SR:.2f}s")


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
