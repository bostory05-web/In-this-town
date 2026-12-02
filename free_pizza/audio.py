"""Soundtrack: synthesized cartoon SFX + music beds + TTS narrator, mixed to WAV.

usage: python3 audio.py OUT.wav [VOICE_DIR]
VOICE_DIR must contain kokoro.onnx + voices.bin (kokoro-onnx model files).
"""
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


# ------------------------------------------------------------------ narration
LINES = [
    (0.15, "Gus was hungry."),
    (5.05, "Gus had a plan."),
    (11.85, "Then he got... creative."),
    (18.85, "And then... the master plan."),
]


def narration(voice_dir, voice="bm_george"):
    from kokoro_onnx import Kokoro
    kk = Kokoro(os.path.join(voice_dir, "kokoro.onnx"), os.path.join(voice_dir, "voices.bin"))
    for t0, line in LINES:
        samples, sr = kk.create(line, voice=voice, speed=1.05, lang="en-gb" if voice.startswith("b") else "en-us")
        x = np.asarray(samples, dtype=np.float64)
        # trim leading silence
        nz = np.where(np.abs(x) > 0.01)[0]
        if len(nz):
            x = x[max(0, nz[0] - 200): nz[-1] + 2000]
        x = np.interp(np.arange(int(len(x) * SR / sr)) * sr / SR, np.arange(len(x)), x)
        x = x / (np.abs(x).max() + 1e-9) * 0.9
        print(f"  narration {t0:5.2f}s  {len(x) / SR:4.2f}s  {line}")
        M.add("voice", t0, x)


# ------------------------------------------------------------------ cue sheet
def build(voice_dir):
    # SCENE 1 — hook
    happy_bed(0.0, 2.55, 0.22)
    for i, ts in enumerate(np.arange(0.05, 1.1, 0.24)):
        M.add("sfx", ts, step(1.0 if i % 2 else 1.18), 0.5)
    M.add("sfx", 0.35, growl(), 0.6)
    M.add("sfx", 1.12, record_scratch()[: int(0.18 * SR)], 0.35)
    for ts in np.arange(1.15, 1.45, 0.07):
        M.add("sfx", ts, step(1.4), 0.3)
    M.add("sfx", 1.55, whoosh(0.3, 300, 4000), 0.6)
    M.add("sfx", 1.62, magic_tink(), 0.4)
    M.add("sfx", 2.58, eye_pop(), 0.9)
    M.add("sfx", 3.27, click(1800), 0.5)
    M.add("sfx", 3.69, click(2200), 0.5)
    M.add("sfx", 4.15, evil_dundun(), 0.8)

    # SCENE 2 — the plan
    sneaky_bed(5.0, 18.7, 0.24, 118)
    M.add("sfx", 5.15, slap(), 0.5)            # box slides
    M.add("sfx", 5.6, click(900, 0.06), 0.5)
    M.add("sfx", 5.85, zip_off(), 0.7)
    M.add("sfx", 6.62, whoosh(0.2, 800, 3000), 0.3)
    M.add("sfx", 6.95, click(3200), 0.6)
    M.add("sfx", 7.45, boing(0.55, 170), 0.6)
    for ts in np.arange(8.2, 9.0, 0.2):
        M.add("sfx", ts, step(0.9), 0.45)
    M.add("sfx", 9.55, hum_mm(1.2), 0.7)

    # SCENE 3 — things get worse
    M.add("sfx", 10.85, slap(), 0.5)
    M.add("sfx", 11.35, zip_off(), 0.7)
    M.add("sfx", 12.05, whoosh(0.3, 600, 4000), 0.6)
    M.add("sfx", 12.75, boing(0.35, 320), 0.5)
    for ts in (13.35, 13.55, 13.78):
        M.add("sfx", ts, squeak(0.15, 2400 + 300 * (ts > 13.5)), 0.5)
    for ts in np.arange(15.0, 15.8, 0.2):
        M.add("sfx", ts, step(0.95), 0.45)
    for ts in (16.5, 16.75, 17.0):
        M.add("sfx", ts, question_bwip(380 + (ts - 16.5) * 300, 900 + (ts - 16.5) * 400), 0.6)
    M.add("sfx", 17.82, ding(2093), 0.7)

    # SCENE 4 — master plan
    M.add("sfx", 19.15, whoosh(0.3, 3000, 300), 0.5)
    M.add("sfx", 19.45, fwump(), 0.8)
    M.add("sfx", 19.9, boing(0.3, 260), 0.35)
    for i, ts in enumerate((20.25, 20.45, 20.6, 20.75, 20.9, 21.05, 21.2, 21.35)):
        M.add("sfx", ts, sm(click(700 + i * 90, 0.08) * 0.7, thud(0.15, 120) * 0.4), 0.5)
    sneaky_bed(21.6, 26.65, 0.32, 132, accel=0.35)
    for ts in np.arange(21.65, 24.0, 60 / 132):
        M.add("sfx", ts, tiptoe_step(1.0 + 0.1 * np.sin(ts * 7)), 0.35)
    M.add("sfx", 24.2, boing(0.9, 90), 0.4)
    M.add("sfx", 24.85, sm(thud(0.3, 140), slap(0.1) * 0.5), 0.7)
    M.add("sfx", 25.55, sm(thud(0.3, 130), slap(0.1) * 0.5), 0.7)
    M.add("sfx", 26.1, boing(0.6, 70), 0.5)
    M.add("sfx", 26.7, kablam(), 0.8)
    for i in range(26):
        ts = 27.0 + (i % 9) * 0.05 + (i // 9) * 0.12 + 0.15 * rng.random()
        M.add("sfx", ts, sm(slap(0.12) * 0.6, thud(0.2, 110 + 40 * rng.random()) * 0.5), 0.35)

    # SCENE 5 — the twist
    M.add("sfx", 28.8, record_scratch(), 1.0)
    M.add("music", 29.3, lp(rng.standard_normal(int(1.1 * SR)), 120) * 0.15, 1.0)  # room tone
    M.add("sfx", 31.55, magic_tink(), 0.5)
    M.add("sfx", 32.68, whoosh(0.3, 400, 2500), 0.4)
    M.add("sfx", 33.05, whoosh(0.9, 200, 1200), 0.4)
    M.add("sfx", 33.95, sting_dun(), 0.9)
    M.add("sfx", 33.98, reveal_chord(), 0.6)
    M.add("sfx", 35.82, whoosh(0.15, 1500, 5000), 0.5)
    M.add("sfx", 36.75, whoosh(0.2, 4000, 600), 0.4)
    M.add("sfx", 37.0, slap(0.12), 0.4)
    M.add("sfx", 37.3, thud(0.25, 100), 0.4)
    M.add("sfx", 37.85, crickets(1.0), 1.0)

    # SCENE 6 — punchline
    M.add("sfx", 38.9, whoosh(0.3, 300, 2000), 0.4)
    M.add("sfx", 39.4, fanfare(), 0.9)
    M.add("sfx", 39.45, magic_tink(), 0.4)
    happy_bed(40.4, 41.85, 0.3, 150)
    for ts in np.arange(40.45, 41.8, 0.68):
        M.add("sfx", ts + 0.33, thud(0.2, 120), 0.35)
    strut_bed(41.8, 44.3, 0.3)
    for ts in np.arange(41.85, 43.9, 60 / 112):
        M.add("sfx", ts, step(1.0), 0.35)
    M.add("sfx", 42.6, chirp(2), 0.35)
    M.add("sfx", 43.9, whoosh(0.45, 300, 3500), 0.7)
    M.add("sfx", 44.3, caw(), 0.7)
    M.add("sfx", 44.32, slap(0.1), 0.5)
    M.add("sfx", 44.4, chirp(4), 0.45)
    M.add("sfx", 44.45, whoosh(0.6, 3000, 600), 0.4)
    # dramatic silence ... then the sad trombone
    M.add("sfx", 46.75, sad_trombone(), 1.0)
    M.add("sfx", 47.15, crickets(1.4), 0.5)

    narration(voice_dir)


def finish(out):
    # duck music under narration
    venv = np.abs(M.voice)
    venv = lp(venv, 8, 1)
    vk = np.clip(venv / 0.05, 0, 1)
    music = M.music * (1 - 0.6 * vk)
    sfx = M.sfx * (1 - 0.45 * vk)
    mix = sfx * 0.85 + music * 2.4 + M.voice * 1.7
    mix = mix[: int(DURATION * SR)]
    # gentle fades + soft limiter
    fade = int(0.02 * SR)
    mix[:fade] *= np.linspace(0, 1, fade)
    mix[-int(0.3 * SR):] *= np.linspace(1, 0, int(0.3 * SR))
    mix = mix / np.percentile(np.abs(mix), 99.9) * 0.8   # normalise ignoring rare transients
    mix = np.tanh(mix) * 0.95                            # soft-clip the KA-BLAM peaks
    stereo = np.stack([mix, mix], axis=1)
    sf.write(out, stereo, SR, subtype="PCM_16")
    print("wrote", out, f"{len(mix) / SR:.2f}s")


if __name__ == "__main__":
    out = sys.argv[1]
    vd = sys.argv[2] if len(sys.argv) > 2 else "voice"
    build(vd)
    finish(out)
