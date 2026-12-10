"""HE DECLARED WAR ON ONE MOSQUITO soundtrack: synthesized cartoon SFX + music beds, NO voice-over.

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


# ------------------------------------------------------------------ mosquito SFX
def crackle(d=0.6, density=60):
    n = int(d * SR)
    out = np.zeros(n)
    for _ in range(int(d * density)):
        i = rng.integers(0, max(1, n - 400))
        L = rng.integers(60, 400)
        out[i:i + L] += rng.standard_normal(L) * np.exp(-np.arange(L) / (L / 4)) * rng.uniform(0.3, 1.0)
    return hp(out, 1500) * 0.8


def power_up(d=0.6, f0=120, f1=1400):
    ph = fsweep(f0, f1, d)
    s = (np.sin(ph) * 0.6 + np.sign(np.sin(ph)) * 0.2) * adsr(int(d * SR), 0.02, 0.1, 0.8, 0.1)
    return lp(s, 4000)


def hum(d, f=60, gain=1.0):
    t = tt(d)
    s = np.sin(2 * np.pi * f * t) + 0.5 * np.sin(2 * np.pi * f * 2 * t) + 0.3 * np.sin(2 * np.pi * f * 3 * t)
    return s * adsr(len(t), 0.05, 0.05, 1.0, 0.05) * gain * 0.4


def kettle(d=1.0):
    t = tt(d)
    f = 1900 + 120 * np.sin(2 * np.pi * 5 * t)
    s = np.sin(np.cumsum(f) / SR * 2 * np.pi) * 0.5 + bp(rng.standard_normal(len(t)), 2500, 6000) * 0.4
    return s * adsr(len(t), 0.15, 0.1, 0.8, 0.1)


def whine(d, f=640, amp=None, seed=0, wob=1.0):
    """The mosquito: a thin buzzing saw with wing-beat flutter and drift. amp: (times, gains) keys for distance."""
    t = tt(d)
    r = np.random.default_rng(seed)
    drift = np.interp(t, np.linspace(0, d, max(2, int(d * 3) + 2)), r.uniform(-1, 1, max(2, int(d * 3) + 2)))
    fm = f * (1 + 0.035 * drift * wob + 0.012 * np.sin(2 * np.pi * 7.3 * t))
    ph = np.cumsum(fm) / SR
    x = 2 * (ph % 1) - 1
    x = bp(x, 450, 5000) * (0.8 + 0.2 * np.sin(2 * np.pi * 31 * t))
    if amp is not None:
        x *= np.interp(t, amp[0], amp[1])
    e = np.minimum(1, np.minimum(t / 0.03, (d - t) / 0.03))
    return x * e * 0.6


def swarm_buzz(d, n=9):
    out = np.zeros(int(d * SR))
    for i in range(n):
        out += whine(d, 480 + i * 47, seed=40 + i, wob=1.6) * (0.5 + 0.5 * (i % 3) / 2)
    return out / n * 2.2


def giggle(n=5, f=1300):
    """Tiny squeaky 'hehehe'."""
    out = np.zeros(int((n * 0.11 + 0.1) * SR))
    for i in range(n):
        d = 0.07
        t = tt(d)
        ff = f * (1.0 - 0.05 * i) * (1 + 0.15 * np.sin(np.pi * t / d))
        s = np.sign(np.sin(np.cumsum(ff) / SR * 2 * np.pi)) * 0.4 + np.sin(np.cumsum(ff) / SR * 2 * np.pi)
        s = bp(s, 900, 4500) * np.sin(np.pi * t / d) ** 2
        j = int(i * 0.11 * SR)
        out[j:j + len(s)] += s
    return out * 0.5


def cough(seed=0):
    d = 0.22
    t = tt(d)
    r = np.random.default_rng(seed)
    n = r.standard_normal(len(t))
    s = bp(n, 300, 2200) * env(len(t), 0.004, 0.09) + np.sin(2 * np.pi * 140 * t) * env(len(t), 0.003, 0.05) * 0.5
    return s * 1.2


def scratch(d=1.2, rate=11.0):
    t = tt(d)
    x = bp(rng.standard_normal(len(t)), 1500, 7000)
    return x * (0.5 + 0.5 * np.sign(np.sin(2 * np.pi * rate * t))) * adsr(len(t), 0.02, 0.05, 0.9, 0.05) * 0.8


def hiccup():
    d = 0.16
    t = tt(d)
    s = np.sin(fsweep(500, 1300, d)) * env(len(t), 0.002, 0.06)
    return sm(s, bp(rng.standard_normal(int(0.03 * SR)), 1000, 4000) * env(int(0.03 * SR), 0.001, 0.01) * 0.7)


def zipper(d=0.5, up=True):
    out = np.zeros(int(d * SR))
    t_, i = 0.0, 0
    while t_ < d - 0.01:
        g = bp(rng.standard_normal(int(0.008 * SR)), 2500, 8000) * env(int(0.008 * SR), 0.0003, 0.003)
        j = int(t_ * SR)
        out[j:j + len(g)] += g[: len(out) - j]
        u = t_ / d
        t_ += 0.012 - 0.004 * (u if up else 1 - u)
        i += 1
    return out * 1.2


def spray(d=0.9):
    t = tt(d)
    x = hp(rng.standard_normal(len(t)), 2500) * adsr(len(t), 0.01, 0.05, 0.85, 0.15)
    return x * 0.7 + bp(rng.standard_normal(len(t)), 600, 1500) * adsr(len(t), 0.01, 0.05, 0.6, 0.15) * 0.3


def can_shake(n=4):
    out = np.zeros(int(n * 0.12 * SR + 0.1 * SR))
    for i in range(n):
        s = sm(tap(2200) * 0.8, bp(rng.standard_normal(int(0.05 * SR)), 3000, 8000) * env(int(0.05 * SR), 0.001, 0.02))
        j = int(i * 0.12 * SR)
        out[j:j + len(s)] += s
    return out


def mask_breath(d=1.0):
    """Tiny gas-mask breathing: filtered in/out."""
    t = tt(d)
    lfo = np.sin(2 * np.pi * 2.0 * t) ** 2
    return bp(rng.standard_normal(len(t)), 800, 2500) * lfo * 0.6


def snore(d=1.6, f=90):
    t = tt(d)
    cyc = (t % 1.6) / 1.6
    inhale = np.clip(np.sin(np.pi * cyc / 0.55), 0, None) * (cyc < 0.55)
    rasp = np.sign(np.sin(2 * np.pi * f * t)) * (0.6 + 0.4 * np.sin(2 * np.pi * 30 * t))
    s = lp(rasp, 700) * inhale * 0.5 + lp(rng.standard_normal(len(t)), 900) * np.clip(np.sin(np.pi * (cyc - 0.55) / 0.45), 0, None) * (cyc >= 0.55) * 0.25
    return s


def tiny_snore(d=1.4):
    t = tt(d)
    cyc = (t % 0.7) / 0.7
    return np.sin(fsweep(1800, 2600, d) * 1.0) * np.clip(np.sin(np.pi * cyc), 0, None) ** 2 * 0.25


def scream(d=1.0, f=420):
    t = tt(d)
    fm = f * (1 + 0.3 * t / d + 0.03 * np.sin(2 * np.pi * 9 * t))
    x = 2 * ((np.cumsum(fm) / SR) % 1) - 1
    s = bp(x, 700, 1300) * 1.0 + bp(x, 2200, 3200) * 0.5 + bp(x, 300, 500) * 0.3
    return s * adsr(len(t), 0.03, 0.05, 0.9, 0.15) * 0.9


def big_zap(d=0.6):
    t = tt(d)
    buzz_ = np.sign(np.sin(2 * np.pi * 120 * t)) * (0.6 + 0.4 * np.sign(np.sin(2 * np.pi * 37 * t)))
    crack = hp(rng.standard_normal(len(t)), 2000) * (rng.random(len(t)) < 0.02) * 6
    s = lp(buzz_, 3000) * 0.5 + lp(crack, 9000) * 0.6
    return sm(s * env(len(t), 0.002, d * 0.8, 2.0), kablam() * 0.5)


def zapper_hum(d):
    t = tt(d)
    return (np.sin(2 * np.pi * 120 * t) * 0.6 + np.sign(np.sin(2 * np.pi * 60 * t)) * 0.1) * 0.35


def bonk():
    return sm(boing(0.25, 520) * 0.6, thud(0.15, 220) * 0.5, tap(1200) * 0.6)


def alarm_pattern(t0, t1, gain=0.4):
    t = t0
    while t < t1:
        for j in range(4):
            M.add("sfx", t + j * 0.09, alarm_beep(2100, 0.06), gain)
        t += 0.5


def music_box(t0, t1, gain=0.3, notes=(72, 76, 79, 76, 74, 77, 81, 77, 72, 76, 79, 84, 83, 79, 74, 71), beat=0.3):
    t, i = t0, 0
    while t < t1:
        n_ = notes[i % len(notes)]
        M.add("music", t, sm(pl(midi(n_), 0.8, 0.9), pl(midi(n_ + 12), 0.5, 0.95) * 0.3), gain)
        if i % 4 == 0:
            M.add("music", t, pl(midi(n_ - 24), 1.0, 0.3), gain * 0.6)
        t += beat
        i += 1


def night_bed(t0, t1, gain=0.3):
    """Sleepless 3 AM: soft low pad + a clock-like pluck pulse (minor)."""
    d = t1 - t0
    x = tt(d)
    pad = np.zeros(len(x))
    for nn in (45, 52, 57, 60):
        pad += np.sin(2 * np.pi * midi(nn) * x) + 0.3 * np.sin(2 * np.pi * midi(nn) * 2.003 * x)
    pad = lp(pad, 900) * (0.85 + 0.15 * np.sin(2 * np.pi * 0.5 * x)) / 4
    M.add("music", t0, pad, gain * 0.35)
    t, i = t0, 0
    while t < t1:
        M.add("music", t, pl(midi([57, 64, 60, 64][i % 4]), 0.5, 0.35), gain * 0.5)
        t += 0.5
        i += 1


# ------------------------------------------------------------------ cue sheet (no voice-over)
def build():
    D = DURATION
    # ---- A-C: the hook (3:00 AM, it's circling his ear)
    night_bed(0.0, 3.2, 0.42)
    M.add("sfx", 0.0, crickets(3.2), 0.18)
    orbit = np.linspace(0, 3.2, 40)
    near = 0.55 + 0.45 * np.cos(2 * np.pi * 22 * orbit / D)          # louder on the ear side of its loop
    M.add("sfx", 0.0, whine(2.0, 640, (orbit, near), seed=1), 0.5)
    M.add("sfx", 2.0, whine(1.25, 660, seed=2), 0.8)                  # close-up: RIGHT in his ear
    M.add("sfx", 2.05, whoosh(0.25, 500, 2400, 0.6), 0.25)
    M.add("sfx", 2.6, giggle(3, 1500), 0.25)
    M.add("sfx", 3.2, whoosh(0.2, 600, 2400, 0.6), 0.3)
    for i in range(7):
        M.add("sfx", 3.45 + i * 0.07, click(3200, 0.02), 0.28)       # eye twitch
    M.add("sfx", 3.95, sting_dun(), 0.6)
    M.add("sfx", 3.97, kettle(0.45), 0.3)
    # ---- D: ATTEMPT #1 -- the slap
    M.add("sfx", 4.4, whoosh(0.2, 300, 3000), 0.45)
    sneaky_bed(4.4, 5.5, 0.36, 120)
    M.add("sfx", 4.45, whine(0.42, 680, ([0, 0.42], [0.4, 1.0]), seed=3), 0.6)
    M.add("sfx", 4.86, tap(2600), 0.4)
    M.add("sfx", 4.95, creak(0.45), 0.25)
    M.add("sfx", 5.4, whine(0.25, 720, ([0, 0.25], [1.0, 0.3]), seed=4), 0.6)
    M.add("sfx", 5.4, whoosh(0.18, 600, 2600, 0.6), 0.3)
    M.add("sfx", 5.55, slap(0.25), 1.0)
    M.add("sfx", 5.55, thud(0.3, 110), 0.6)
    M.add("sfx", 5.6, eye_pop(), 0.45)
    # dazed, it laughs
    M.add("sfx", 6.0, chirp(4), 0.35)
    M.add("sfx", 6.0, whine(1.2, 700, seed=5, wob=2.0), 0.35)
    M.add("sfx", 6.3, giggle(6, 1400), 0.55)
    M.add("sfx", 6.9, giggle(3, 1550), 0.35)
    # CLICK: lamp on, search
    M.add("sfx", 7.3, click(1400, 0.05), 0.8)
    M.add("sfx", 7.32, hum(1.3, 120, 0.3), 0.1)
    for i in range(4):
        M.add("sfx", 7.42 + i * 0.32, whoosh(0.12, 900, 2200, 0.6), 0.25)
    sneaky_bed(7.3, 8.6, 0.46, 132)
    M.add("sfx", 8.2, question_bwip(380, 900), 0.3)
    # CLICK: dark ... bzzzz
    M.add("sfx", 8.7, click(1400, 0.05), 0.8)
    M.add("sfx", 8.75, crickets(1.0), 0.6)
    heartbeat(8.75, 9.8, 100, 0.55)
    M.add("sfx", 9.0, whine(0.8, 640, ([0, 0.8], [0.3, 1.0]), seed=6), 0.9)
    M.add("sfx", 9.4, eye_pop(), 0.35)
    # ---- E: ATTEMPT #2 -- bug spray
    M.add("sfx", 9.8, whoosh(0.2, 300, 3000), 0.45)
    M.add("sfx", 9.85, boing(0.4, 140), 0.4)                         # stands on the mattress
    chase_bed(9.8, 11.4, 0.3, 150)
    M.add("sfx", 10.15, can_shake(5), 0.6)
    M.add("sfx", 10.7, whine(0.6, 700, seed=7), 0.3)
    M.add("sfx", 10.8, spray(1.0), 0.45)
    M.add("sfx", 11.2, cough(1), 0.4)
    # the fog clears: gas mask
    M.add("sfx", 11.4, spray(0.5), 0.15)
    M.add("sfx", 11.4, slow_whoosh(1.2), 0.25)
    M.add("sfx", 11.65, mask_breath(1.1), 0.55)
    M.add("sfx", 12.0, magic_tink(), 0.3)
    M.add("sfx", 12.3, question_bwip(900, 380), 0.4)
    M.add("sfx", 12.32, record_scratch(), 0.35)
    # coughing ... it lands ... and drinks
    for i, tc in enumerate((12.85, 13.05, 13.3, 13.5)):
        M.add("sfx", tc, cough(i + 2), 0.55)
    M.add("sfx", 12.9, whine(0.42, 640, ([0, 0.42], [0.6, 1.0]), seed=8), 0.5)
    M.add("sfx", 13.32, tap(2600), 0.35)
    M.add("sfx", 13.4, slurp_sfx(0.75), 0.7)
    M.add("sfx", 13.45, np.sin(fsweep(300, 900, 0.7)) * adsr(int(0.7 * SR), 0.05, 0.1, 0.8, 0.1) * 0.4, 0.4)
    sneaky_bed(12.8, 14.2, 0.3, 112)
    # the bump. ITCH ITCH ITCH
    M.add("sfx", 14.25, boing(0.45, 220), 0.55)
    M.add("sfx", 14.25, np.sin(fsweep(200, 700, 0.3)) * env(int(0.3 * SR), 0.01, 0.25), 0.4)
    M.add("sfx", 14.35, scratch(1.25, 12), 0.6)
    chase_bed(14.2, 15.6, 0.3, 168)
    M.add("sfx", 14.5, growl(), 0.25)
    # fat, happy, it flies off. *hic*
    M.add("sfx", 15.6, whine(1.5, 430, seed=9, wob=0.6), 0.55)
    M.add("sfx", 15.65, kettle(1.4), 0.3)
    M.add("sfx", 16.3, hiccup(), 0.7)
    M.add("sfx", 16.75, hiccup(), 0.45)
    strut_bed(15.6, 17.2, 0.36)
    # ---- F: THE MASTER PLAN
    M.add("sfx", 17.2, whoosh(0.2, 300, 3000), 0.45)
    M.add("sfx", 17.35, magic_tink(), 0.5)
    M.add("sfx", 17.4, fwump(), 0.3)
    M.add("sfx", 17.6, evil_dundun(), 0.35)
    sneaky_bed(17.2, 18.8, 0.36, 120)
    happy_bed(18.8, 22.6, 0.38, 150)
    # + NET
    M.add("sfx", 18.95, whoosh(0.5, 1800, 300, 0.7), 0.4)
    M.add("sfx", 19.45, fwump(), 0.5)
    M.add("sfx", 19.48, ding(1568), 0.35)
    # + ZAPPER
    M.add("sfx", 20.55, click(1200, 0.05), 0.8)
    M.add("sfx", 20.57, power_up(0.35, 100, 1600), 0.35)
    M.add("sfx", 20.6, ding(1760), 0.35)
    M.add("sfx", 20.57, zapper_hum(33.4 - 20.57), 0.12)
    # ZIIIP
    M.add("sfx", 21.5, zipper(0.5, up=True), 0.8)
    M.add("sfx", 22.08, magic_tink(), 0.45)
    # BONK BONK BONK
    M.add("sfx", 22.6, whine(1.6, 660, ([0, 0.4, 1.6], [0.4, 1.0, 1.0]), seed=10, wob=1.5), 0.5)
    for i, h in enumerate((23.0, 23.45, 23.85)):
        M.add("sfx", h, bonk(), 0.6 + i * 0.1)
    M.add("sfx", 23.1, giggle(3, 900), 0.2)
    sneaky_bed(22.6, 24.2, 0.3, 120)
    # peace. Zzz.
    music_box(24.2, 26.05, 0.34)
    M.add("sfx", 24.2, snore(1.8), 0.45)
    M.add("sfx", 24.6, whine(1.3, 600, ([0, 1.3], [0.8, 0.1]), seed=11), 0.4)
    M.add("sfx", 24.9, fanfare()[: int(0.7 * SR)], 0.2)
    # ---- G: the twist
    M.add("sfx", 26.0, snore(1.4), 0.35)
    M.add("sfx", 26.1, whine(1.3, 760, seed=12), 0.3)
    M.add("sfx", 26.55, sting_dun(), 0.45)
    M.add("sfx", 26.6, giggle(3, 1100), 0.4)
    M.add("music", 26.0, slow_whoosh(1.4), 0.08)
    # unzip ... eyes snap open
    M.add("sfx", 27.45, whine(0.4, 760, seed=13), 0.4)
    M.add("sfx", 27.8, zipper(0.6, up=False), 0.9)
    M.add("sfx", 28.35, eye_pop(), 0.6)
    M.add("sfx", 28.4, evil_dundun(), 0.4)
    # THE SWARM
    M.add("sfx", 28.8, swarm_buzz(4.6) * np.interp(tt(4.6), [0, 1.0, 3.8, 4.6], [0.2, 1.0, 1.0, 0.3]), 0.85)
    M.add("sfx", 29.0, scream(1.3, 430), 0.6)
    chase_bed(28.8, 33.4, 0.32, 176)
    # chaos
    for i in range(7):
        M.add("sfx", 30.45 + i * 0.19, slap(0.12) if i % 2 else thud(0.15, 140), 0.45)
    M.add("sfx", 30.6, flutter(1.0), 0.4)
    M.add("sfx", 30.9, scream(0.8, 480), 0.4)
    # ZAP
    for i in range(3):
        M.add("sfx", 31.9 + i * 0.13, step(0.9), 0.45)
    M.add("sfx", 32.3, big_zap(0.6), 1.0)
    M.add("sfx", 32.32, crackle(0.5), 0.5)
    M.add("sfx", 32.9, cough(9), 0.45)
    M.add("sfx", 33.1, cough(10), 0.3)
    # ---- H: morning
    M.add("sfx", 33.4, whoosh(0.2, 300, 3000), 0.45)
    alarm_pattern(33.45, 34.3, 0.45)
    M.add("sfx", 33.5, chirp(5), 0.3)
    M.add("sfx", 34.3, thud(0.3, 120), 0.9)
    M.add("sfx", 34.32, clank(), 0.4)
    # the face. "HI".
    M.add("sfx", 34.4, chirp(3), 0.2)
    music_box(34.8, 36.4, 0.34, notes=(69, 72, 76, 72, 67, 71, 74, 71), beat=0.36)
    M.add("sfx", 35.75, ding(2093), 0.35)
    M.add("sfx", 35.8, giggle(2, 1500), 0.3)
    M.add("sfx", 35.9, sting_dun(), 0.3)
    # the fat one is asleep on his pillow. the swatter.
    M.add("sfx", 36.4, tiny_snore(1.6), 0.6)
    sneaky_bed(36.4, 38.2, 0.46, 100)
    M.add("sfx", 36.9, whoosh(0.7, 300, 1200, 0.5), 0.25)
    M.add("sfx", 37.3, creak(0.3), 0.3)
    # SWING ... THWACK
    M.add("sfx", 38.22, whoosh(0.2, 400, 3000), 0.6)
    M.add("sfx", 38.3, whine(1.2, 430, seed=14), 0.4)
    M.add("sfx", 38.4, slap(0.25), 1.0)
    M.add("sfx", 38.4, thud(0.35, 90), 0.8)
    M.add("sfx", 38.45, boing(0.5, 300), 0.4)
    M.add("sfx", 38.8, chirp(4), 0.3)
    M.add("sfx", 38.9, hiccup(), 0.4)
    M.add("sfx", 39.1, giggle(4, 1300), 0.3)
    # crying zoom
    sad_keys(39.6, 41.6, 0.4)
    M.add("music", 39.7, sad_trombone(), 0.12)
    # the day flies by ... 3:00 AM ... it's back
    M.add("sfx", 41.2, whoosh(0.3, 300, 2000, 0.5), 0.25)
    M.add("sfx", 41.3, time_lapse(1.9), 0.45)
    M.add("sfx", 41.3, slow_whoosh(2.0), 0.3)
    night_bed(42.4, D + 0.5, 0.42)
    M.add("sfx", 42.5, crickets(D + 0.5 - 42.5), 0.18)
    M.add("sfx", 42.4, whine(1.0, 640, ([0, 1.0], [0.1, 1.0]), seed=15), 0.45)
    t2 = np.linspace(43.4, D + 0.5, 40)
    near = 0.55 + 0.45 * np.cos(2 * np.pi * 22 * t2 / D)
    M.add("sfx", 43.4, whine(D + 0.5 - 43.4, 640, (t2 - 43.4, near), seed=16), 0.5)


def slurp_sfx(d=0.7):
    t = tt(d)
    n = rng.standard_normal(len(t))
    out = np.zeros(len(t))
    seg = 256
    for i in range(0, len(t), seg):
        u = i / len(t)
        fc = 700 + 1600 * u
        out[i:i + seg] = bp(n[i:i + seg], fc * 0.8, fc * 1.25, 1)
    return out * (0.55 + 0.45 * np.sign(np.sin(2 * np.pi * 17 * t))) * adsr(len(t), 0.03, 0.05, 0.9, 0.1) * 1.4


def sad_keys(t0, t1, gain=0.3):
    seq = [(57, [69, 72, 76]), (53, [69, 72, 77]), (50, [65, 69, 74]), (52, [68, 71, 76])]
    t, i = t0, 0
    while t < t1:
        root, ch = seq[(i // 4) % 4]
        if i % 4 == 0:
            M.add("music", t, pl(midi(root - 12), 1.0, 0.2), gain * 0.9)
        M.add("music", t, pl(midi(ch[i % 3] + (12 if i % 4 == 3 else 0)), 0.6, 0.8), gain * 0.5)
        t += 0.42
        i += 1


def time_lapse(d=1.4):
    out = np.zeros(int(d * SR))
    t, gap = 0.0, 0.22
    while t < d - 0.03:
        s = tick(3000 if int(t / 0.05) % 2 else 2200)
        j = int(t * SR)
        out[j:j + len(s)] += s[: len(out) - j]
        t += gap
        gap = max(0.035, gap * 0.85)
    return out + whoosh(d, 200, 2500, 0.5) * 0.4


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
