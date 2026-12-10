"""HE TRIED TO CANCEL HIS GYM MEMBERSHIP soundtrack: synthesized cartoon SFX + music beds, NO voice-over.

usage: python3 audio.py OUT.wav
The mix has no fade at either end so the video loops seamlessly.
"""
import math
import os
import sys
import numpy as np
from scipy.signal import butter, sosfilt
import soundfile as sf

from film import DURATION

SR = 44100
N = int(DURATION * SR) + SR
rng = np.random.default_rng(7)


def tt(d):
    return np.arange(int(d * SR)) / SR


def env(n, a=0.005, r=0.1, curve=4.0):
    t = np.arange(n) / SR
    e = np.minimum(1, t / max(a, 1e-4))
    e *= np.exp(-curve * t / max(r, 1e-4)) if r else 1
    return e


def adsr(n, a=0.01, d=0.05, s=0.7, r=0.08):
    t = np.arange(n) / SR
    dur = n / SR
    e = np.interp(t, [0, a, a + d, max(a + d, dur - r), dur], [0, 1, s, s, 0])
    return e


def fsweep(f0, f1, d, kind="exp"):
    t = tt(d)
    if kind == "exp":
        f = f0 * (f1 / f0) ** (t / d)
    else:
        f = f0 + (f1 - f0) * t / d
    return np.cumsum(f) / SR * 2 * np.pi


def bp(x, lo, hi, order=2):
    sos = butter(order, [lo, hi], btype="band", fs=SR, output="sos")
    return sosfilt(sos, x)


def lp(x, f, order=2):
    return sosfilt(butter(order, f, btype="low", fs=SR, output="sos"), x)


def hp(x, f, order=2):
    return sosfilt(butter(order, f, btype="high", fs=SR, output="sos"), x)


class Mix:
    def __init__(self):
        self.sfx = np.zeros(N)
        self.music = np.zeros(N)
        self.voice = np.zeros(N)

    def add(self, bus, t, sig, gain=1.0):
        arr = getattr(self, bus)
        i = int(t * SR)
        if i >= N:
            return
        j = min(N, i + len(sig))
        arr[i:j] += sig[: j - i] * gain


M = Mix()


# ------------------------------------------------------------------ SFX
def sm(*xs):
    """Sum signals of different lengths (zero-padded)."""
    n = max(len(x) for x in xs)
    out = np.zeros(n)
    for x in xs:
        out[: len(x)] += x
    return out


def step(pitch=1.0):
    d = 0.09
    t = tt(d)
    s = np.sin(fsweep(320 * pitch, 140 * pitch, d)) * env(len(t), 0.002, 0.05)
    s += bp(rng.standard_normal(len(t)), 900, 3000) * env(len(t), 0.001, 0.012) * 0.6
    return s


def tiptoe_step(pitch=1.0):
    d = 0.07
    t = tt(d)
    return np.sin(2 * np.pi * 1100 * pitch * t) * env(len(t), 0.001, 0.025) * 0.6 + \
        np.sin(2 * np.pi * 1650 * pitch * t) * env(len(t), 0.001, 0.015) * 0.3


def eye_pop():
    d = 0.35
    t = tt(d)
    pop = bp(rng.standard_normal(len(t)), 600, 4000) * env(len(t), 0.0005, 0.008) * 1.5
    ph = np.cumsum(500 + 900 * (1 - np.exp(-t * 30)) + 120 * np.sin(2 * np.pi * 22 * t) * np.exp(-t * 6)) / SR
    boing = np.sin(2 * np.pi * ph) * env(len(t), 0.002, 0.22)
    return pop + boing * 0.8


def boing(d=0.6, f=180):
    t = tt(d)
    fm = f * (1 + 0.6 * np.sin(2 * np.pi * 14 * t) * np.exp(-t * 4))
    ph = np.cumsum(fm) / SR
    x = np.sign(np.sin(2 * np.pi * ph)) * 0.3 + np.sin(2 * np.pi * ph)
    return lp(x, 2500) * env(len(t), 0.003, d * 0.6, 3)


def whoosh(d=0.35, f0=400, f1=3000, gain=1.0):
    t = tt(d)
    n = rng.standard_normal(len(t))
    out = np.zeros(len(t))
    seg = 512
    for i in range(0, len(t), seg):
        u = i / len(t)
        fc = f0 * (f1 / f0) ** u
        chunk = n[i:i + seg]
        out[i:i + seg] = bp(chunk, max(80, fc * 0.6), min(SR / 2 - 100, fc * 1.6), 1)
    e = np.sin(np.pi * np.clip(t / d, 0, 1)) ** 1.5
    return out * e * gain * 1.6


def click(freq=2500, d=0.05):
    t = tt(d)
    return np.sin(2 * np.pi * freq * t) * env(len(t), 0.0005, 0.012) + \
        bp(rng.standard_normal(len(t)), 2000, 8000) * env(len(t), 0.0005, 0.005)


def slap(d=0.18):
    t = tt(d)
    n = bp(rng.standard_normal(len(t)), 500, 2500) * env(len(t), 0.001, 0.04) * 1.2
    thump = np.sin(fsweep(160, 60, d)) * env(len(t), 0.001, 0.07)
    return n + thump


def thud(d=0.35, f=90):
    t = tt(d)
    return np.sin(fsweep(f, f * 0.45, d)) * env(len(t), 0.001, 0.12) * 1.2 + \
        lp(rng.standard_normal(len(t)), 600) * env(len(t), 0.001, 0.05) * 0.8


def squeak(d=0.16, f=2400):
    t = tt(d)
    fm = f + 500 * np.sin(2 * np.pi * 30 * t) + 300 * t / d
    x = np.sin(2 * np.pi * np.cumsum(fm) / SR)
    return x * adsr(len(t), 0.01, 0.02, 0.8, 0.04) * 0.5


def zip_off():
    d = 0.45
    t = tt(d)
    ph = np.cumsum(300 + 2400 * (t / d) ** 2) / SR
    x = np.sin(2 * np.pi * ph) * env(len(t), 0.005, 0.0) * (1 - t / d)
    return sm(x * 0.5, whoosh(d, 300, 5000, 0.8))


def record_scratch():
    d = 0.55
    t = tt(d)
    speed = np.interp(t, [0, 0.12, 0.2, 0.32, 0.4, 0.55], [1, 2.4, -1.8, 2.2, -0.5, 0])
    ph = np.cumsum(np.abs(speed) * 160) / SR
    saw = 2 * (ph % 1) - 1
    n = rng.standard_normal(len(t)) * np.abs(speed)
    out = bp(saw * 0.6 + n * 0.8, 300, 4500)
    return out * env(len(t), 0.002, 0.0) * np.clip(1.2 - t / d, 0, 1) * 1.3


def chirp(n=3):
    out = []
    for i in range(n):
        d = 0.09
        t = tt(d)
        ph = np.cumsum(2800 + 2200 * np.sin(np.pi * t / d) + 300 * i) / SR
        out.append(np.sin(2 * np.pi * ph) * np.sin(np.pi * t / d) ** 2)
        out.append(np.zeros(int(0.04 * SR)))
    return np.concatenate(out) * 0.7


def caw():
    d = 0.32
    t = tt(d)
    f = 700 - 250 * t / d
    ph = np.cumsum(f) / SR
    x = np.sign(np.sin(2 * np.pi * ph)) + 0.4 * np.sin(2 * np.pi * 3 * ph)
    x = bp(x + 0.5 * rng.standard_normal(len(t)), 600, 3200)
    return x * adsr(len(t), 0.02, 0.05, 0.8, 0.1) * 0.7


def ding(f=1760):
    d = 1.0
    t = tt(d)
    return (np.sin(2 * np.pi * f * t) + 0.5 * np.sin(2 * np.pi * f * 2.76 * t) + 0.3 * np.sin(2 * np.pi * f * 5.4 * t)) \
        * env(len(t), 0.001, 0.35) * 0.5


def question_bwip(f0=380, f1=900):
    d = 0.18
    t = tt(d)
    return np.sin(fsweep(f0, f1, d)) * adsr(len(t), 0.01, 0.03, 0.8, 0.05) * 0.6


def growl():
    d = 0.8
    t = tt(d)
    am = 0.5 + 0.5 * np.sin(2 * np.pi * (9 + 6 * t) * t)
    x = lp(rng.standard_normal(len(t)), 250) * 3 + np.sin(2 * np.pi * (70 + 20 * np.sin(2 * np.pi * 3 * t)) * t)
    return x * am * np.sin(np.pi * t / d) * 0.8


def crickets(d=1.2):
    t = tt(d)
    gate = (np.sin(2 * np.pi * 28 * t) > 0.3) * (np.sin(2 * np.pi * 1.6 * t) > -0.2)
    return np.sin(2 * np.pi * 4600 * t) * gate * 0.12


def hum_mm(d=1.1):
    """'hmmmm' suspicious low tone."""
    t = tt(d)
    f = 150 + 10 * np.sin(2 * np.pi * 4 * t)
    ph = np.cumsum(f) / SR
    x = sum(np.sin(2 * np.pi * h * ph) / h for h in range(1, 7))
    return lp(x, 900) * adsr(len(t), 0.08, 0.1, 0.8, 0.25) * 0.5


def fwump():
    return sm(thud(0.45, 70) * 0.9, whoosh(0.3, 2000, 300, 0.6))


def kablam():
    d = 1.0
    t = tt(d)
    boom = np.sin(fsweep(110, 35, d)) * env(len(t), 0.002, 0.35) * 1.4
    crash = hp(rng.standard_normal(len(t)), 1500) * env(len(t), 0.001, 0.25) * 0.6
    return boom + crash


def magic_tink():
    out = np.zeros(int(0.8 * SR))
    for i, f in enumerate((2093, 2637, 3136, 4186)):
        d = ding(f) * 0.4
        s = int(i * 0.06 * SR)
        out[s:s + len(d)] += d[: len(out) - s]
    return out


def tone(f, d, kind="saw", vib=0.0, vib_rate=5.5):
    t = tt(d)
    fm = f * (1 + vib * np.sin(2 * np.pi * vib_rate * t))
    ph = np.cumsum(fm) / SR
    if kind == "saw":
        x = 2 * (ph % 1) - 1
    elif kind == "square":
        x = np.sign(np.sin(2 * np.pi * ph))
    elif kind == "tri":
        x = 2 * np.abs(2 * (ph % 1) - 1) - 1
    else:
        x = np.sin(2 * np.pi * ph)
    return x


def brass(f, d, vib=0.0, wah=False):
    x = tone(f, d, "saw", vib)
    t = tt(d)
    if wah:
        out = np.zeros_like(x)
        seg = 256
        for i in range(0, len(x), seg):
            u = i / len(x)
            fc = 400 + 1800 * np.sin(np.pi * min(1, u * 1.2)) ** 2
            out[i:i + seg] = lp(x[i:i + seg], fc, 1)
        x = out
    else:
        x = lp(x, 2500)
    return x * adsr(len(t), 0.03, 0.05, 0.85, 0.08)


def sad_trombone():
    notes = [(392, 0.38), (370, 0.38), (349, 0.38), (330, 1.4)]
    out = []
    for i, (f, d) in enumerate(notes):
        out.append(brass(f / 2, d, vib=0.03 if i == 3 else 0.004, wah=True))
    return np.concatenate(out) * 0.6


def fanfare():
    seq = [(523, 0.12), (659, 0.12), (784, 0.12), (1047, 0.5)]
    out = []
    for f, d in seq:
        out.append(lp(tone(f, d, "square") * 0.5 + tone(f * 1.005, d, "saw") * 0.5, 3500)
                   * adsr(int(d * SR), 0.01, 0.03, 0.8, 0.05))
    return np.concatenate(out) * 0.35


def sting_dun():
    d = 1.1
    out = np.zeros(int(d * SR))
    for f in (98, 147, 196, 233):
        out += brass(f, d) * 0.3
    return sm(out * env(len(out), 0.005, 0.9, 1.5), thud(0.6, 60) * 0.8)


def evil_dundun():
    a = np.zeros(int(1.2 * SR))
    for k0, ff in ((0, (73, 110, 139)), (0.35, (69, 104, 131))):
        for f in ff:
            s = brass(f, 0.5 if k0 == 0 else 0.8) * 0.35
            i = int(k0 * SR)
            a[i:i + len(s)] += s
    return a


def reveal_chord():
    d = 1.4
    out = np.zeros(int(d * SR))
    t = tt(d)
    for f in (523, 659, 784, 1047, 1319):
        out += np.sin(2 * np.pi * f * t) * 0.18 + tone(f, d, "tri") * 0.08
    shimmer = magic_tink()
    out[: len(shimmer)] += shimmer
    return out * env(len(out), 0.02, 1.2, 1.5)


# ------------------------------------------------------------------ music
def pluck(f, d=0.4, bright=0.5):
    n = int(d * SR)
    period = max(2, int(SR / f))
    buf = rng.uniform(-1, 1, period)
    buf = lp(buf, 1000 + 6000 * bright, 1) if period > 20 else buf
    out = np.zeros(n)
    idx = 0
    for i in range(n):
        out[i] = buf[idx]
        nxt = (idx + 1) % period
        buf[idx] = 0.996 * 0.5 * (buf[idx] + buf[nxt])
        idx = nxt
    return out * env(n, 0.001, d * 0.9, 2.5)


_PLUCK_CACHE = {}


def pl(f, d=0.4, bright=0.5):
    key = (round(f, 1), d, bright)
    if key not in _PLUCK_CACHE:
        _PLUCK_CACHE[key] = pluck(f, d, bright)
    return _PLUCK_CACHE[key]


def midi(n):
    return 440 * 2 ** ((n - 69) / 12)


def happy_bed(t0, t1, gain=0.25, bpm=132):
    beat = 60 / bpm
    prog_ = [(48, [60, 64, 67]), (45, [57, 60, 64]), (41, [57, 60, 65]), (43, [59, 62, 67])]
    t = t0
    i = 0
    while t < t1:
        root, chord = prog_[(i // 4) % 4]
        b = i % 4
        M.add("music", t, pl(midi(root - 12 + (7 if b % 2 else 0)), 0.3, 0.3), gain * 0.9)
        if b in (1, 3):
            for j, c in enumerate(chord):
                M.add("music", t + j * 0.012, pl(midi(c), 0.25, 0.7), gain * 0.35)
        mel = [72, 74, 76, 79, 76, 74, 72, 67]
        if i % 2 == 0:
            M.add("music", t, pl(midi(mel[(i // 2) % 8]), 0.25, 0.8), gain * 0.4)
        t += beat
        i += 1


def sneaky_bed(t0, t1, gain=0.3, bpm=120, accel=0.0):
    """Tiptoe pizzicato in E minor."""
    pattern = [40, None, 43, None, 45, None, 46, None, 47, None, 46, None, 45, None, 43, None]
    hi = [None, 64, None, None, None, 67, None, None, None, 70, None, 69, None, None, 67, None]
    t = t0
    i = 0
    while t < t1:
        p = pattern[i % 16]
        if p:
            M.add("music", t, pl(midi(p), 0.22, 0.25), gain)
        h = hi[i % 16]
        if h:
            M.add("music", t, pl(midi(h), 0.15, 0.8), gain * 0.45)
        if i % 4 == 2:
            hat = hp(rng.standard_normal(int(0.03 * SR)), 6000) * env(int(0.03 * SR), 0.001, 0.01)
            M.add("music", t, hat, gain * 0.25)
        cur_bpm = bpm * (1 + accel * (t - t0) / max(0.1, t1 - t0))
        t += 60 / cur_bpm / 2
        i += 1


def strut_bed(t0, t1, gain=0.3):
    beat = 60 / 112
    bass = [36, 36, 43, 41, 36, 36, 43, 46]
    t, i = t0, 0
    while t < t1:
        M.add("music", t, pl(midi(bass[i % 8]), 0.3, 0.2), gain)
        if i % 2 == 1:
            for c in (64, 67, 70):
                M.add("music", t, pl(midi(c), 0.18, 0.9), gain * 0.25)
            hat = hp(rng.standard_normal(int(0.05 * SR)), 5000) * env(int(0.05 * SR), 0.001, 0.02)
            M.add("music", t, hat, gain * 0.3)
        t += beat / 2
        i += 1


# ------------------------------------------------------------------ office SFX
def keyclack(pitch=1.0):
    d = 0.05
    s = bp(rng.standard_normal(int(d * SR)), 1800 * pitch, 6000) * env(int(d * SR), 0.0005, 0.012)
    s += np.sin(2 * np.pi * 420 * pitch * tt(d)) * env(int(d * SR), 0.0005, 0.01) * 0.3
    return s


def typing(t0, t1, gain=0.5, rate=11.0):
    t = t0
    while t < t1:
        M.add("sfx", t, keyclack(0.85 + 0.3 * rng.random()), gain * (0.7 + 0.3 * rng.random()))
        t += (1 / rate) * (0.6 + 0.8 * rng.random())


def mouse_click(big=False):
    d = 0.06
    s = bp(rng.standard_normal(int(d * SR)), 2500, 9000) * env(int(d * SR), 0.0003, 0.006)
    s += np.sin(2 * np.pi * 1900 * tt(d)) * env(int(d * SR), 0.0003, 0.008) * 0.5
    if big:   # the click heard round the office: add a hall tail
        tail = np.zeros(int(1.2 * SR))
        for k_, g in enumerate((0.5, 0.35, 0.25, 0.16, 0.1, 0.06)):
            i = int((0.09 + k_ * 0.11) * SR)
            tail[i:i + len(s)] += s * g
        s = sm(s, lp(tail, 3000))
    return s


def notif(f=1318.5):
    """Two-note notification 'bloop-ding'."""
    a = np.sin(2 * np.pi * f * tt(0.09)) * env(int(0.09 * SR), 0.002, 0.06)
    b = np.sin(2 * np.pi * f * 1.5 * tt(0.25)) * env(int(0.25 * SR), 0.002, 0.15)
    b += np.sin(2 * np.pi * f * 3.0 * tt(0.25)) * env(int(0.25 * SR), 0.002, 0.06) * 0.25
    return sm(a, np.concatenate([np.zeros(int(0.07 * SR)), b]))


def buzz(d=0.18):
    t = tt(d)
    s = np.sign(np.sin(2 * np.pi * 180 * t)) * (0.5 + 0.5 * np.sin(2 * np.pi * 30 * t))
    return lp(s, 900) * adsr(len(t), 0.005, 0.02, 0.9, 0.03)


def printer_brrt(d=1.0):
    t = tt(d)
    motor = np.sign(np.sin(2 * np.pi * 95 * t)) * 0.5 + np.sin(2 * np.pi * 190 * t) * 0.3
    motor *= 0.6 + 0.4 * np.sign(np.sin(2 * np.pi * 14 * t))
    s = lp(motor, 1400) + bp(rng.standard_normal(len(t)), 2000, 6000) * 0.25
    return s * adsr(len(t), 0.01, 0.05, 0.9, 0.05)


def power_down(d=0.7):
    t = tt(d)
    s = np.sin(fsweep(900, 60, d)) * np.exp(-t / (d * 0.6))
    return s + bp(rng.standard_normal(len(t)), 3000, 8000) * env(len(t), 0.0005, 0.02) * 0.6


def splash():
    d = 0.5
    t = tt(d)
    s = bp(rng.standard_normal(len(t)), 600, 5000) * env(len(t), 0.003, 0.18)
    bl = np.sin(fsweep(500, 1400, 0.12)) * env(int(0.12 * SR), 0.001, 0.08)
    return sm(s, bl * 0.8)


def paper_rustle(d=0.5):
    n = int(d * SR)
    fl = lp(np.abs(rng.standard_normal(n)) ** 3, 50)
    fl /= fl.max() + 1e-9
    return bp(rng.standard_normal(n), 2000, 9000) * fl * np.sin(np.pi * np.arange(n) / n)


def slow_whoosh(d=2.4):
    n = int(d * SR)
    t = tt(d)
    x = rng.standard_normal(n)
    out = lp(x, 260) * 2.0 * np.sin(np.pi * t / d) ** 1.5
    return out + np.sin(fsweep(70, 45, d)) * 0.4 * np.sin(np.pi * t / d)


def heartbeat(t0, t1, bpm=50, gain=0.8):
    t = t0
    while t < t1:
        M.add("sfx", t, thud(0.25, 55), gain)
        M.add("sfx", t + 0.22, thud(0.2, 50), gain * 0.6)
        t += 60 / bpm


def tick(f=2600):
    d = 0.03
    return bp(rng.standard_normal(int(d * SR)), f * 0.7, f * 1.4) * env(int(d * SR), 0.0003, 0.006)


def whistle(t0, notes, dur=0.16, gain=0.4):
    """Smug little whistled tune (sine + vibrato + breath)."""
    t = t0
    for n_ in notes:
        f = midi(n_)
        x = tt(dur)
        s = np.sin(2 * np.pi * f * x + 0.004 * f * np.sin(2 * np.pi * 6 * x))
        s = s * adsr(len(x), 0.02, 0.03, 0.8, 0.04) + bp(rng.standard_normal(len(x)), f, f * 2) * 0.05
        M.add("sfx", t, s, gain)
        t += dur


def alarm_beep(f=1760, d=0.12):
    x = tt(d)
    return np.sign(np.sin(2 * np.pi * f * x)) * 0.4 * adsr(len(x), 0.003, 0.01, 0.9, 0.01)


def chase_bed(t0, t1, gain=0.3, bpm=152):
    """Frantic office chase: driving bass + stabs + hats."""
    beat = 60 / bpm
    bass = [40, 40, 52, 40, 43, 43, 55, 43, 45, 45, 57, 45, 47, 46, 45, 43]
    t, i = t0, 0
    while t < t1:
        M.add("music", t, pl(midi(bass[i % 16]), 0.18, 0.35), gain)
        if i % 4 == 2:
            for c in (64, 67, 71):
                M.add("music", t, pl(midi(c), 0.12, 0.9), gain * 0.25)
        hat = hp(rng.standard_normal(int(0.03 * SR)), 7000) * env(int(0.03 * SR), 0.0005, 0.01)
        M.add("music", t, hat, gain * (0.35 if i % 2 else 0.2))
        if i % 8 == 4:
            M.add("music", t, thud(0.18, 70), gain * 0.5)
        t += beat / 2
        i += 1


def slowmo_pad(t0, d, gain=0.35):
    """Dramatic slow-motion choir-ish pad (detuned saws, slow swell)."""
    for nn in (40, 47, 52, 55, 59):
        x = tt(d)
        s = sum(np.sin(2 * np.pi * midi(nn) * (1 + det) * x) for det in (-0.004, 0, 0.005))
        s = lp(s, 1200) * np.interp(x, [0, d * 0.4, d * 0.9, d], [0, 1, 1, 0])
        M.add("music", t0, s, gain / 5)


# ------------------------------------------------------------------ car + crowd SFX
def engine(d, rpm=1.0, gain=1.0, rev=None):
    """Little convertible engine: pulse train through a low resonance. rev: list of (t, rpm) keys."""
    n = int(d * SR)
    t = np.arange(n) / SR
    r = np.full(n, rpm) if rev is None else np.interp(t, [k_[0] for k_ in rev], [k_[1] for k_ in rev])
    f = 32 * r
    ph = np.cumsum(f) / SR
    pulses = (np.diff(np.floor(ph * 2), prepend=0) > 0).astype(float)
    s = lp(pulses, 400) * 6 + lp(rng.standard_normal(n), 300) * 0.4
    return s * gain


def reverse_beep(t0, t1, gain=0.25):
    t = t0
    while t < t1:
        M.add("sfx", t, np.sin(2 * np.pi * 1250 * tt(0.22)) * adsr(int(0.22 * SR), 0.005, 0.01, 0.9, 0.02), gain)
        t += 0.5


def car_alarm(d=1.6):
    t = tt(d)
    f = 900 + 500 * np.sign(np.sin(2 * np.pi * 2.5 * t))
    return np.sign(np.sin(np.cumsum(f) / SR * 2 * np.pi)) * 0.3


def honk(f=330, d=0.45):
    t = tt(d)
    s = sum(np.sign(np.sin(2 * np.pi * f * m * t)) * g for m, g in ((1, 1), (1.26, 0.7)))
    return lp(s, 1800) * adsr(len(t), 0.01, 0.03, 0.9, 0.05) * 0.4


def meep(f=880):
    return sm(honk(f, 0.12), np.concatenate([np.zeros(int(0.17 * SR)), honk(f, 0.14)]))


def screech(d=0.5):
    t = tt(d)
    s = np.sin(np.cumsum(2400 + 300 * np.sin(2 * np.pi * 9 * t)) / SR * 2 * np.pi) * 0.3
    return (s + bp(rng.standard_normal(len(t)), 2000, 7000) * 0.3) * adsr(len(t), 0.02, 0.05, 0.8, 0.1)


def geyser(d=1.0):
    t = tt(d)
    return bp(rng.standard_normal(len(t)), 400, 6000) * adsr(len(t), 0.01, 0.1, 0.8, 0.3)


def crowd(d, excite=0.5, seed=1):
    """Crowd bed: many band-passed noise 'voices' with syllable-rate wobble. excite 0 murmur .. 1 roar."""
    r = np.random.default_rng(seed)
    n = int(d * SR)
    t = np.arange(n) / SR
    out = np.zeros(n)
    for i in range(10):
        fc = r.uniform(300, 1100) * (1 + excite * 0.6)
        v = bp(r.standard_normal(n), fc, fc * 1.8)
        syl = 0.5 + 0.5 * np.sin(2 * np.pi * r.uniform(3, 6) * t + r.uniform(0, 6))
        out += v * syl
    return out * (0.25 + excite)


def firework_pop():
    d = 1.2
    t = tt(d)
    boom = lp(rng.standard_normal(len(t)), 300) * env(len(t), 0.002, 0.3) * 2
    crackle = np.zeros(len(t))
    for _ in range(40):
        i = rng.integers(int(0.2 * SR), len(t) - 400)
        crackle[i:i + 300] += rng.standard_normal(300) * np.exp(-np.arange(300) / 60)
    return boom + hp(crackle, 2500) * 0.4 * np.interp(t, [0, d], [1, 0])


def camera_click():
    return sm(click(3000, 0.03), np.concatenate([np.zeros(int(0.05 * SR)), click(2200, 0.04)]))


def pops(t0, t1, gain=0.15):
    t = t0
    while t < t1:
        M.add("sfx", t, click(1200 + 800 * rng.random(), 0.02), gain)
        t += 0.05 + 0.12 * rng.random()


def drumroll(t0, d, gain=0.4):
    t = t0
    i = 0
    while t < t0 + d:
        g = 0.4 + 0.6 * (t - t0) / d
        M.add("sfx", t, hp(rng.standard_normal(int(0.04 * SR)), 1500) * env(int(0.04 * SR), 0.0005, 0.02), gain * g)
        t += 0.045
        i += 1




# ------------------------------------------------------------------ cold-office SFX
def wind(d, gain=1.0, seed=3, gust=0.5):
    """Howling indoor wind: band-passed noise with a slowly wandering centre."""
    r = np.random.default_rng(seed)
    n = int(d * SR)
    t = np.arange(n) / SR
    x = r.standard_normal(n)
    lo = lp(x, 700) * 1.6
    howl = np.zeros(n)
    for fc in (420, 640):
        howl += bp(x, fc * 0.92, fc * 1.08) * (0.6 + 0.4 * np.sin(2 * np.pi * 0.31 * t + fc))
    swell = 0.7 + gust * 0.3 * np.sin(2 * np.pi * 0.4 * t) + 0.2 * np.sin(2 * np.pi * 0.13 * t + 1)
    return (lo + howl * 2.5) * swell * gain


def chatter(d, rate=17.0, gain=1.0):
    """Teeth chattering: fast little clicks."""
    n = int(d * SR)
    out = np.zeros(n)
    tt_ = 0.0
    while tt_ < d - 0.03:
        c = click(2600 + 600 * rng.random(), 0.018)
        i = int(tt_ * SR)
        out[i:i + len(c)] += c[: n - i]
        tt_ += 1 / rate * (0.8 + 0.4 * rng.random())
    return out * gain


def btn_beep(f=1500, d=0.08):
    t = tt(d)
    return np.sin(2 * np.pi * f * t) * adsr(len(t), 0.002, 0.01, 0.9, 0.02) * 0.6


def dryer(d):
    t = tt(d)
    x = rng.standard_normal(len(t))
    air = bp(x, 800, 7000) * 0.6
    motor = sum(np.sin(2 * np.pi * 295 * h * t) / h for h in range(1, 5)) * 0.15
    return (air + motor) * adsr(len(t), 0.08, 0.05, 0.9, 0.1)


def gust(d=1.8):
    t = tt(d)
    x = rng.standard_normal(len(t))
    body = bp(x, 200, 2500) * np.interp(t, [0, 0.15, d * 0.6, d], [0, 1.4, 1.0, 0])
    whistle_ = np.sin(fsweep(900, 1500, d)) * 0.15 * np.interp(t, [0, 0.3, d], [0, 1, 0])
    return body + whistle_


def laser_hum(d):
    t = tt(d)
    return (np.sin(2 * np.pi * 110 * t) * 0.5 + np.sign(np.sin(2 * np.pi * 220 * t)) * 0.08) * \
        (0.7 + 0.3 * np.sin(2 * np.pi * 7 * t)) * adsr(len(t), 0.05, 0.05, 0.9, 0.1)


def creak(d=0.45):
    t = tt(d)
    f = 300 + 120 * np.sin(2 * np.pi * 3 * t)
    ph = np.cumsum(f) / SR * 2 * np.pi
    s = np.sign(np.sin(ph)) * (0.5 + 0.5 * np.sin(2 * np.pi * 37 * t))
    return lp(s, 2500) * adsr(len(t), 0.02, 0.05, 0.8, 0.1) * 0.35


def clank():
    d = 0.8
    t = tt(d)
    out = np.zeros(len(t))
    for f, a in ((520, 1.0), (1370, 0.6), (2210, 0.4), (3300, 0.3)):
        out += np.sin(2 * np.pi * f * t) * a * np.exp(-t * (6 + f / 600))
    return sm(out * 0.5, slap(0.08) * 0.5)


def clatter():
    """Metal cover hitting the desk and rattling."""
    out = np.zeros(int(1.0 * SR))
    for i, (dt, g) in enumerate(((0.0, 1.0), (0.12, 0.6), (0.2, 0.45), (0.27, 0.3), (0.33, 0.2))):
        c = clank() * g
        j = int(dt * SR)
        out[j:j + len(c)] += c[: len(out) - j]
    return out


def thunder(d=1.6):
    t = tt(d)
    x = rng.standard_normal(len(t))
    rum = lp(x, 160, 4) * 6 * np.interp(t, [0, 0.05, 0.4, d], [0, 1, 0.7, 0])
    crack = hp(x, 1500) * env(len(t), 0.001, 0.08) * 0.6
    return rum + crack


def clink():
    d = 0.6
    t = tt(d)
    return (np.sin(2 * np.pi * 3150 * t) + 0.6 * np.sin(2 * np.pi * 4870 * t) + 0.3 * np.sin(2 * np.pi * 7100 * t)) * \
        np.exp(-t * 9) * 0.35


def steel(f, d=0.5):
    t = tt(d)
    return (np.sin(2 * np.pi * f * t) + 0.5 * np.sin(2 * np.pi * f * 2.0 * t) + 0.35 * np.sin(2 * np.pi * f * 3.98 * t)
            ) * np.exp(-t * 5) * env(len(t), 0.003, 0) * 0.4


def tropical_bed(t0, t1, gain=0.3, bpm=118):
    beat = 60 / bpm
    mel = [76, 79, 81, 79, 76, 72, 74, 76, 79, 76, 74, 72, 74, 76, 72, None]
    bass = [48, None, 55, None, 53, None, 55, None]
    t, i = t0, 0
    while t < t1:
        m = mel[i % 16]
        if m:
            M.add("music", t, steel(midi(m), 0.45), gain)
        b = bass[i % 8]
        if b:
            M.add("music", t, pl(midi(b), 0.3, 0.3), gain * 0.8)
        if i % 2 == 1:
            sh = hp(rng.standard_normal(int(0.05 * SR)), 6000) * env(int(0.05 * SR), 0.002, 0.03)
            M.add("music", t, sh, gain * 0.3)
        t += beat / 2
        i += 1


def brr_bed(t0, t1, gain=0.3, bpm=104):
    """Shivery tremolo pizzicato (cold, a bit sneaky)."""
    beat = 60 / bpm
    notes = [45, 48, 52, 48, 45, 47, 50, 47]
    t, i = t0, 0
    while t < t1:
        n_ = notes[(i // 2) % 8]
        M.add("music", t, pl(midi(n_), 0.18, 0.3), gain * (1.0 if i % 2 == 0 else 0.55))
        if i % 4 == 2:
            M.add("music", t, pl(midi(n_ + 24), 0.12, 0.9), gain * 0.3)
        t += beat / 2
        i += 1


# ------------------------------------------------------------------ café / phone SFX
def bzzt(d=0.35):
    t = tt(d)
    s = np.sign(np.sin(2 * np.pi * 150 * t)) * (0.5 + 0.5 * np.sign(np.sin(2 * np.pi * 22 * t)))
    return lp(s, 900) * adsr(len(t), 0.005, 0.02, 0.9, 0.03) * 0.5


def tap(f=1800):
    d = 0.03
    return bp(rng.standard_normal(int(d * SR)), f * 0.6, f * 1.6) * env(int(d * SR), 0.0005, 0.008) * 1.2


def flutter(d=1.0):
    t = tt(d)
    x = bp(rng.standard_normal(len(t)), 300, 1500)
    return x * (0.5 + 0.5 * np.sign(np.sin(2 * np.pi * 26 * t))) * np.interp(t, [0, 0.1, d], [0, 1, 0]) * 0.6


def boot_chime():
    out = np.zeros(int(0.9 * SR))
    for i, n_ in enumerate((60, 64, 67, 72)):
        p = pl(midi(n_), 0.5, 0.6)
        j = int(i * 0.08 * SR)
        out[j:j + len(p)] += p[: len(out) - j] * 0.6
    return out


def door_bell():
    return sm(ding(2093) * 0.8, np.concatenate([np.zeros(int(0.12 * SR)), ding(2637) * 0.7]))


def espresso_hiss(d=1.2):
    t = tt(d)
    return hp(rng.standard_normal(len(t)), 3000) * adsr(len(t), 0.05, 0.1, 0.7, 0.3) * 0.4


def cafe_bed(t0, t1, gain=0.3, bpm=108):
    """Breezy bossa-ish café loop (Am7 - D7 - Gmaj7 - E7)."""
    beat = 60 / bpm
    chords = [(45, [60, 64, 67, 71]), (50, [60, 62, 66, 69]), (43, [59, 62, 66, 69]), (40, [59, 62, 64, 68])]
    t, i = t0, 0
    while t < t1:
        root, ch = chords[(i // 8) % 4]
        b = i % 8
        if b in (0, 3, 4, 7):
            M.add("music", t, pl(midi(root - 12 + (7 if b in (3, 7) else 0)), 0.3, 0.3), gain * 0.8)
        if b in (1, 2, 5):
            for j, c in enumerate(ch):
                M.add("music", t + j * 0.01, pl(midi(c), 0.2, 0.5), gain * 0.22)
        if b % 2 == 0:
            sh = hp(rng.standard_normal(int(0.04 * SR)), 7000) * env(int(0.04 * SR), 0.002, 0.02)
            M.add("music", t, sh, gain * 0.2)
        t += beat / 2
        i += 1


# ------------------------------------------------------------------ gym SFX
def crunch(n=4):
    """Chip crunch: a few crackly grains."""
    out = np.zeros(int(0.32 * SR))
    for i in range(n):
        g = bp(rng.standard_normal(int(0.045 * SR)), 1200, 7000) * env(int(0.045 * SR), 0.0005, 0.02)
        j = int((i * 0.06 + rng.uniform(0, 0.02)) * SR)
        out[j:j + len(g)] += g[: len(out) - j] * (1 - i * 0.15)
    return out


def tv_murmur(d):
    """Muffled TV through the wall: babble + little laugh-track swells."""
    t = tt(d)
    s = lp(chatter(d, 13.0, 1.0), 1300)
    s += lp(rng.standard_normal(len(t)), 400) * 0.15
    return s * 0.6


def sad_coin():
    """Money leaving: a coin 'ding' that droops."""
    d = 0.7
    t = tt(d)
    ph = np.cumsum(1760 * (0.42 + 0.58 * np.exp(-t * 5)) * (1 + 0.01 * np.sin(2 * np.pi * 7 * t))) / SR
    s = np.sin(2 * np.pi * ph) + 0.3 * np.sin(4 * np.pi * ph)
    return s * env(len(t), 0.002, 0.5, 2.2) * 0.6


def ka_ching():
    """Cash register: drawer rattle + two bells."""
    rattle = bp(rng.standard_normal(int(0.12 * SR)), 1500, 6000) * env(int(0.12 * SR), 0.002, 0.06)
    b1 = ding(2637) * 0.7
    b2 = ding(3136) * 0.8
    return sm(rattle, np.concatenate([np.zeros(int(0.08 * SR)), b1]), np.concatenate([np.zeros(int(0.16 * SR)), b2]))


def rope_burn(d=0.32):
    """Zzzzip down the rope: friction hiss + a falling squeal."""
    t = tt(d)
    hiss = bp(rng.standard_normal(len(t)), 2500, 7000) * (0.6 + 0.4 * np.sin(2 * np.pi * 45 * t))
    squeal = np.sin(fsweep(2400, 900, d)) * 0.35
    return (hiss + squeal) * adsr(len(t), 0.01, 0.02, 0.9, 0.04)


def grunt(d=0.6, f=110, seed=0):
    """'Nnnngh' -- buzzy low voice through two formants (no words)."""
    t = tt(d)
    fm = f * (1 + 0.04 * np.sin(2 * np.pi * 7 * t) + 0.1 * t / d)
    ph = np.cumsum(fm) / SR
    x = 2 * (ph % 1) - 1
    s = bp(x, 250, 600) * 1.2 + bp(x, 900, 1400) * 0.6
    s *= 0.85 + 0.15 * np.sign(np.sin(2 * np.pi * 23 * t))
    return lp(s, 2500) * adsr(len(t), 0.03, 0.05, 0.8, 0.08)


def slurp(d=0.7):
    """Protein shake through a straw."""
    t = tt(d)
    n = rng.standard_normal(len(t))
    out = np.zeros(len(t))
    seg = 256
    for i in range(0, len(t), seg):
        u = i / len(t)
        fc = 700 + 1600 * u + 300 * np.sin(2 * np.pi * 11 * u * d)
        out[i:i + seg] = bp(n[i:i + seg], fc * 0.8, fc * 1.25, 1)
    gurgle = 0.55 + 0.45 * np.sign(np.sin(2 * np.pi * 17 * t))
    return out * gurgle * adsr(len(t), 0.03, 0.05, 0.9, 0.1) * 1.4


def treadmill(d, f0=90, f1=260):
    """Motor whine rising + belt slap."""
    t = tt(d)
    motor = np.sin(fsweep(f0, f1, d)) * 0.4 + np.sin(fsweep(f0 * 3, f1 * 3, d)) * 0.15
    belt = bp(rng.standard_normal(len(t)), 300, 1200) * (0.5 + 0.5 * np.sin(fsweep(6, 22, d)))
    return (motor + belt * 0.5) * adsr(len(t), 0.05, 0.05, 0.9, 0.05)


def splat():
    """Cartoon body-on-wall: wet slap + low thud."""
    return sm(slap(0.2) * 1.2, thud(0.35, 70), splash() * 0.6)


def slide_squeak(d=0.3):
    t = tt(d)
    return np.sin(fsweep(1500, 700, d)) * (0.7 + 0.3 * np.sign(np.sin(2 * np.pi * 30 * t))) * adsr(len(t), 0.01, 0.02, 0.8, 0.05) * 0.4


def big_stamp():
    """Rubber stamp on a desk: THWACK."""
    return sm(thud(0.4, 75) * 1.2, slap(0.18), clank() * 0.35)


def scribble(d=0.55):
    t = tt(d)
    wig = 0.5 + 0.5 * np.sign(np.sin(2 * np.pi * (9 + 5 * np.sin(2 * np.pi * 2.3 * t)) * t))
    return bp(rng.standard_normal(len(t)), 2500, 7000) * wig * adsr(len(t), 0.01, 0.02, 0.8, 0.05) * 0.8


def choir_aah(d=1.2, notes=(60, 64, 67, 72), gain=1.0):
    """Heavenly 'aaah': stacked harmonics shaped by an 'ah' formant, slow swell."""
    t = tt(d)
    out = np.zeros(len(t))
    for nn in notes:
        f0 = midi(nn)
        vib = 1 + 0.006 * np.sin(2 * np.pi * 5.2 * t + nn)
        ph = np.cumsum(f0 * vib) / SR
        for h in range(1, 12):
            fh = f0 * h
            if fh > 5000:
                break
            w = np.exp(-((fh - 800) / 350) ** 2) + 0.5 * np.exp(-((fh - 1200) / 400) ** 2) + 0.25 / h
            out += np.sin(2 * np.pi * h * ph) * w
    out /= len(notes) * 2.0
    return out * np.interp(t, [0, d * 0.25, d * 0.8, d], [0, 1, 1, 0]) * gain


def wah_wobble(d=0.9):
    """Sad muted-trumpet 'waaah' with a shaky lip."""
    return brass(midi(55), d, vib=0.035, wah=True) * 0.45


def rope_slap():
    return sm(slap(0.1) * 0.6, tap(900) * 0.8)


def gym_bed(t0, t1, gain=0.3, bpm=128):
    """Montage pump: four-on-the-floor kick, claps, offbeat hats, saw bass (Am - F - C - G) and brass stabs."""
    beat = 60 / bpm
    roots = [45, 41, 48, 43]
    stabs = [(57, 60, 64), (57, 60, 65), (55, 60, 64), (55, 59, 62)]
    t, i = t0, 0
    while t < t1:
        bar = (i // 8) % 4
        b = i % 8
        if b % 2 == 0:       # kick
            k = np.sin(fsweep(130, 42, 0.18)) * env(int(0.18 * SR), 0.001, 0.12)
            M.add("music", t, k, gain * 1.2)
        else:                # offbeat hat + bass
            hat = hp(rng.standard_normal(int(0.035 * SR)), 7000) * env(int(0.035 * SR), 0.0005, 0.015)
            M.add("music", t, hat, gain * 0.35)
        if b in (2, 6):      # clap
            cl = bp(rng.standard_normal(int(0.09 * SR)), 900, 3500) * env(int(0.09 * SR), 0.001, 0.04)
            M.add("music", t, cl, gain * 0.55)
        bass = lp(tone(midi(roots[bar] - 12), beat / 2 * 0.9, "saw"), 600) * adsr(int(beat / 2 * 0.9 * SR), 0.005, 0.05, 0.7, 0.03)
        M.add("music", t, bass, gain * (0.45 if b % 2 else 0.3))
        if b in (0, 3) and (i // 8) % 2 == 0 or b == 6:
            for c in stabs[bar]:
                M.add("music", t, brass(midi(c), beat * 0.4) * 0.5, gain * 0.22)
        t += beat / 2
        i += 1


def couch_bed(t0, t1, gain=0.3, bpm=84):
    """Lazy couch lo-fi: sleepy bass + soft chords (Dm7 - G7 - Cmaj7 - A7)."""
    beat = 60 / bpm
    chords = [(38, [60, 65, 69, 72]), (43, [59, 62, 65, 69]), (36, [59, 64, 67, 71]), (45, [61, 64, 67, 69])]
    t, i = t0, 0
    while t < t1:
        root, ch = chords[(i // 4) % 4]
        b = i % 4
        if b in (0, 2):
            M.add("music", t, pl(midi(root - 12 + (7 if b == 2 else 0)), 0.5, 0.2), gain * 0.9)
        if b in (1, 3):
            for j, c in enumerate(ch):
                M.add("music", t + j * 0.02, pl(midi(c), 0.45, 0.35), gain * 0.18)
        if b == 1:
            sn = lp(rng.standard_normal(int(0.08 * SR)), 2500) * env(int(0.08 * SR), 0.002, 0.04)
            M.add("music", t + beat / 2, sn, gain * 0.25)
        t += beat
        i += 1


def sad_keys(t0, t1, gain=0.3):
    """Slow sad music-box over Am - F - Dm - E."""
    seq = [(57, [69, 72, 76]), (53, [69, 72, 77]), (50, [65, 69, 74]), (52, [68, 71, 76])]
    t, i = t0, 0
    beat = 0.42
    while t < t1:
        root, ch = seq[(i // 4) % 4]
        if i % 4 == 0:
            M.add("music", t, pl(midi(root - 12), 1.0, 0.2), gain * 0.9)
        M.add("music", t, pl(midi(ch[i % 3] + (12 if i % 4 == 3 else 0)), 0.6, 0.8), gain * 0.5)
        t += beat
        i += 1


def time_lapse(d=1.4):
    """Clock ticking faster and faster with a rising whoosh."""
    out = np.zeros(int(d * SR))
    t, gap = 0.0, 0.22
    while t < d - 0.03:
        s = tick(3000 if int(t / 0.05) % 2 else 2200)
        j = int(t * SR)
        out[j:j + len(s)] += s[: len(out) - j]
        t += gap
        gap = max(0.035, gap * 0.82)
    return out + whoosh(d, 200, 2500, 0.5) * 0.4


# ------------------------------------------------------------------ cue sheet (no voice-over)
def build():
    D = DURATION
    # ---- A-C: the hook (couch, -$60, chip falls, determined)
    couch_bed(0.0, 4.4, 0.55)
    M.add("sfx", 0.0, tv_murmur(4.4), 0.3)
    M.add("sfx", 0.03, bzzt(0.3), 0.5)
    M.add("sfx", 0.15, notif(), 0.45)
    M.add("sfx", 0.45, sad_coin(), 0.5)
    M.add("sfx", 1.2, crunch(3), 0.5)
    M.add("sfx", 1.75, crunch(4), 0.4)
    M.add("sfx", 2.0, whoosh(0.25, 400, 2600), 0.4)
    M.add("sfx", 2.1, bzzt(0.25), 0.35)
    M.add("sfx", 2.55, squeak(0.2, 1600), 0.35)       # red marker circle
    M.add("sfx", 2.7, sad_coin(), 0.4)
    M.add("sfx", 3.25, whoosh(0.55, 1800, 300, 0.6), 0.3)     # chip falls
    M.add("sfx", 3.85, tick(2600), 0.5)
    for i in range(5):
        M.add("sfx", 3.6 + i * 0.07, click(3200, 0.02), 0.25)     # eye twitch
    M.add("sfx", 3.95, sting_dun(), 0.6)
    # ---- D: ATTEMPT #1 -- the app
    M.add("sfx", 4.4, whoosh(0.2, 300, 3000), 0.45)
    sneaky_bed(4.4, 6.0, 0.42, 132)
    for i in range(10):
        M.add("sfx", 4.6 + i * 0.09, tick(2200 + 100 * (i % 3)), 0.25)       # scrolling
    M.add("sfx", 5.25, magic_tink(), 0.25)
    M.add("sfx", 5.25, question_bwip(900, 1500), 0.25)
    M.add("sfx", 5.6, tap(1800), 0.8)
    M.add("sfx", 5.62, click(2600, 0.03), 0.5)
    # pop-ups x8: ARE YOU SURE?
    for k_ in range(8):
        M.add("sfx", 6.0 + k_ * 0.17, notif(1046.5 * 2 ** (k_ / 12)), 0.22)
    tt_ = 6.0
    while tt_ < 7.5:
        M.add("sfx", tt_, tap(1700 + 200 * ((int(tt_ * 12)) % 3)), 0.7)
        tt_ += 1 / 6
    chase_bed(6.0, 7.6, 0.36, 160)
    # "VISIT US IN PERSON :)"
    M.add("sfx", 7.62, boot_chime(), 0.35)
    M.add("sfx", 8.1, record_scratch(), 0.5)
    M.add("sfx", 8.12, eye_pop(), 0.55)
    # springs off the couch
    M.add("sfx", 8.85, boing(0.5, 160), 0.55)
    M.add("sfx", 8.9, whoosh(0.4, 500, 2600), 0.4)
    M.add("sfx", 9.35, thud(0.25, 110), 0.35)          # phone lands somewhere
    M.add("sfx", 9.4, sting_dun(), 0.35)
    # ---- E: ATTEMPT #2 -- the gym, in person
    M.add("sfx", 9.8, whoosh(0.2, 300, 3000), 0.45)
    M.add("sfx", 9.85, clank(), 0.2)
    M.add("sfx", 10.3, clank(), 0.12)
    for i in range(4):
        M.add("sfx", 9.85 + i * 0.26, step(1.0), 0.45)
    strut_bed(9.8, 12.8, 0.42)
    M.add("sfx", 10.9, question_bwip(380, 900), 0.35)
    # tilt up ... up ... UP
    M.add("sfx", 11.45, slow_whoosh(1.2), 0.35)
    for i, nn in enumerate((60, 64, 67, 72, 76, 79, 84)):
        M.add("sfx", 11.45 + i * 0.14, pl(midi(nn), 0.3, 0.8), 0.35)
    M.add("sfx", 12.5, ding(2093), 0.3)
    M.add("sfx", 12.55, hum_mm(0.3), 0.2)
    # grab + strain: +4 cm
    M.add("sfx", 12.95, rope_slap(), 0.5)
    M.add("sfx", 13.05, grunt(0.85, 105), 0.45)
    M.add("sfx", 13.05, creak(0.45), 0.35)
    M.add("sfx", 13.5, question_bwip(600, 700), 0.3)
    M.add("sfx", 13.6, grunt(0.5, 125, 1), 0.4)
    # rope burn ... THUD
    M.add("sfx", 14.25, rope_burn(0.32), 0.55)
    M.add("sfx", 14.57, thud(0.45, 65), 1.0)
    M.add("sfx", 14.58, slap(0.18), 0.5)
    M.add("sfx", 14.6, boing(0.35, 120), 0.3)
    M.add("sfx", 15.0, crickets(0.6), 0.45)
    sneaky_bed(15.2, 17.2, 0.36, 112)
    # her protein shake
    M.add("sfx", 15.65, slurp(0.7), 0.5)
    M.add("sfx", 16.4, pl(midi(76), 0.3, 0.8), 0.3)
    M.add("sfx", 16.5, honk(220, 0.4), 0.3)
    M.add("sfx", 16.5, wah_wobble(0.6), 0.5)
    # ---- F: THE MASTER PLAN
    M.add("sfx", 17.2, whoosh(0.2, 300, 3000), 0.45)
    M.add("sfx", 17.35, magic_tink(), 0.5)
    M.add("sfx", 17.4, fwump(), 0.3)
    M.add("sfx", 17.6, choir_aah(1.1, (62, 66, 69, 74)), 0.25)
    strut_bed(17.2, 18.8, 0.36)
    # montage
    gym_bed(18.8, 26.0, 0.24, 128)
    for tw in (18.8, 20.2, 21.4, 22.6):
        M.add("sfx", tw, whoosh(0.2, 400, 2600), 0.3)
        M.add("sfx", tw + 0.1, ding(1568), 0.25)
    # WEEK 1: treadmill launch -> SPLAT
    M.add("sfx", 18.85, treadmill(0.75, 90, 300), 0.4)
    t_, gap = 18.85, 0.16
    while t_ < 19.55:
        M.add("sfx", t_, step(1.2), 0.3)
        t_ += gap
        gap = max(0.07, gap * 0.85)
    M.add("sfx", 19.25, grunt(0.3, 140, 2), 0.3)
    M.add("sfx", 19.55, boing(0.35, 220), 0.5)
    M.add("sfx", 19.55, whoosh(0.35, 600, 3000), 0.45)
    M.add("sfx", 19.9, splat(), 0.9)
    M.add("sfx", 19.95, slide_squeak(0.25), 0.4)
    # WEEK 4: pink dumbbells
    for i in range(int(1.2 / 0.349) + 1):
        M.add("sfx", 20.25 + i * 0.349, squeak(0.1, 2600), 0.18)
    M.add("sfx", 20.45, grunt(0.4, 120, 3), 0.3)
    M.add("sfx", 20.95, grunt(0.4, 128, 4), 0.3)
    # WEEK 8: jumping jacks (lands when sin(T*14) == 0)
    n0 = int(21.4 * 14 / math.pi) + 1
    while n0 * math.pi / 14 < 22.6:
        M.add("sfx", n0 * math.pi / 14, thud(0.12, 120), 0.3)
        n0 += 1
    # WEEK 12: the mirror *ping*
    M.add("sfx", 22.9, whoosh(0.25, 300, 1800, 0.7), 0.3)
    M.add("sfx", 23.2, ding(3136), 0.5)
    M.add("sfx", 23.25, magic_tink(), 0.55)
    M.add("sfx", 23.3, ding(3520), 0.35)
    # one-hand climb, faster and faster
    t_, gap = 24.35, 0.2
    while t_ < 25.7:
        M.add("sfx", t_, rope_slap(), 0.45)
        t_ += gap
        gap = max(0.07, gap * 0.85)
    M.add("sfx", 24.4, whoosh(1.3, 200, 3500, 0.7), 0.35)
    M.add("sfx", 25.7, fanfare(), 0.45)
    # BAM: CANCELLED
    M.add("sfx", 26.2, whoosh(0.2, 600, 2000, 0.6), 0.3)
    M.add("sfx", 26.55, big_stamp(), 1.0)
    M.add("sfx", 26.56, kablam(), 0.4)
    M.add("sfx", 26.8, whoosh(0.2, 800, 2400, 0.5), 0.25)
    M.add("sfx", 26.95, reveal_chord(), 0.4)
    # victory
    M.add("sfx", 27.4, fanfare(), 0.55)
    M.add("sfx", 27.5, firework_pop(), 0.3)
    pops(27.5, 28.6, 0.14)
    happy_bed(27.4, 28.8, 0.32, 150)
    # ---- G: the twist -- he LOVES the gym now
    M.add("sfx", 28.85, whoosh(0.3, 1800, 600), 0.3)
    M.add("sfx", 29.2, magic_tink(), 0.3)
    M.add("sfx", 29.5, eye_pop(), 0.5)
    heartbeat(29.5, 30.4, 140, 0.5)
    M.add("sfx", 29.55, choir_aah(0.85, (64, 67, 71, 76)), 0.22)
    M.add("sfx", 30.4, choir_aah(0.75, (60, 64, 67, 72, 79)), 0.6)
    M.add("sfx", 30.45, magic_tink(), 0.2)
    M.add("sfx", 31.0, record_scratch(), 0.45)
    M.add("sfx", 31.1, wah_wobble(0.7), 0.55)
    # the 5-YEAR PLAN
    M.add("sfx", 31.85, whoosh(0.35, 1200, 500), 0.3)
    M.add("sfx", 31.9, paper_rustle(0.4), 0.6)
    sneaky_bed(31.8, 33.4, 0.32, 104)
    M.add("sfx", 32.6, ding(4186), 0.35)
    M.add("sfx", 32.62, evil_dundun(), 0.5)
    # he signs. APPROVED.
    M.add("sfx", 33.45, scribble(0.55), 0.6)
    happy_bed(33.4, 34.2, 0.24, 150)
    M.add("sfx", 34.2, big_stamp(), 0.9)
    M.add("sfx", 34.25, ka_ching(), 0.5)
    M.add("sfx", 34.35, evil_dundun(), 0.4)
    # ---- H: 5 YEARS LATER...
    M.add("sfx", 34.8, whoosh(0.2, 300, 3000), 0.45)
    M.add("sfx", 34.9, time_lapse(1.3), 0.5)
    M.add("sfx", 35.0, slow_whoosh(1.2), 0.3)
    M.add("sfx", 35.9, ding(1318.5), 0.3)
    # the couch again
    couch_bed(36.2, 38.0, 0.55)
    M.add("sfx", 36.2, tv_murmur(3.4), 0.32)
    M.add("sfx", 36.91, crunch(4), 0.45)
    M.add("sfx", 37.96, crunch(4), 0.45)
    M.add("sfx", 37.2, crickets(0.6), 0.15)
    # BZZT: -$60.00 (still)
    M.add("sfx", 38.1, bzzt(0.4), 0.6)
    M.add("sfx", 38.45, notif(), 0.5)
    M.add("sfx", 38.7, eye_pop(), 0.55)
    M.add("sfx", 38.75, sad_coin(), 0.6)
    M.add("sfx", 39.1, sting_dun(), 0.4)
    # crying zoom
    sad_keys(39.6, 41.9, 0.42)
    M.add("music", 39.7, sad_trombone(), 0.12)
    for i in range(6):
        M.add("sfx", 39.75 + i * 0.25, tick(1800), 0.12)       # tear drips
    # pull back to frame 0
    M.add("sfx", 41.3, whoosh(0.8, 1200, 300, 0.4), 0.2)
    couch_bed(41.5, D + 0.5, 0.55)
    M.add("sfx", 42.3, crunch(4), 0.4)
    M.add("sfx", 41.5, tv_murmur(D + 0.5 - 41.5), 0.3)
    M.add("sfx", 42.9, crunch(3), 0.45)
    M.add("sfx", 43.9, crunch(4), 0.45)


def finish(out):
    mix = M.sfx * 0.85 + M.music * 2.4
    mix = mix[: int(DURATION * SR)]
    fade = int(0.005 * SR)
    mix[:fade] *= np.linspace(0, 1, fade)
    mix[-fade:] *= np.linspace(1, 0, fade)
    mix = mix / np.percentile(np.abs(mix), 99.9) * 0.8
    mix = np.tanh(mix) * 0.95
    sf.write(out, np.stack([mix, mix], axis=1), SR, subtype="PCM_16")
    print("wrote", out, f"{len(mix) / SR:.2f}s")


if __name__ == "__main__":
    build()
    finish(sys.argv[1])
