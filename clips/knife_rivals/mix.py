#!/usr/bin/env python3
"""Sound for the Knife Rivals clip: the voice on top, each shot's own game sound under it
(ducked while the voice talks), a trap beat made here in code (no licensed music), an impact
on the kill cuts and a whoosh on the knife throw. Loudness -14 LUFS, peaks under -1 dBTP.

  python clips/knife_rivals/mix.py      -> build/knife/mix.wav
"""
import json, os, subprocess
import numpy as np
import soundfile as sf
from scipy.signal import butter, sosfilt

HERE = os.path.dirname(os.path.abspath(__file__))
B = os.path.join(HERE, "..", "..", "build", "knife")
SR = 48000
TL = json.load(open(os.path.join(B, "data", "timeline.json")))
N = int(TL["dur"] * SR) + SR
rng = np.random.default_rng(7)


def filt(x, kind, f, order=2):
    return sosfilt(butter(order, f, kind, fs=SR, output="sos"), x)


def env(n, a, d):
    t = np.arange(n) / SR
    return np.minimum(1, t / max(a, 1e-4)) * np.exp(-t / d)


def put(buf, x, t, g=1.0):
    i = int(t * SR)
    if i >= len(buf):
        return
    x = x[: len(buf) - i]
    buf[i:i + len(x)] += x * g


# ---------- drums and bass ----------
BPM = 140
beat = 60 / BPM
s16 = beat / 4


def kick():
    n = int(0.45 * SR); t = np.arange(n) / SR
    f = 45 + 110 * np.exp(-t * 28)
    return np.tanh(2.2 * np.sin(2 * np.pi * np.cumsum(f) / SR) * env(n, 0.001, 0.18))


def b808(freq, dur):
    n = int(dur * SR); t = np.arange(n) / SR
    f = freq * (1 + 0.6 * np.exp(-t * 30))
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * env(n, 0.003, 0.45)
    x *= np.minimum(1, (n - np.arange(n)) / (0.02 * SR))
    return np.tanh(1.8 * x) * 0.8


def clap():
    n = int(0.25 * SR)
    x = rng.standard_normal(n)
    e = np.zeros(n)
    for k, o in enumerate([0, 0.011, 0.022]):
        i = int(o * SR); e[i:] += env(n - i, 0.0005, 0.012 if k < 2 else 0.09)
    return filt(x * e, "bandpass", [900, 3500]) * 0.9


def hat(open_=False):
    n = int((0.18 if open_ else 0.05) * SR)
    return filt(rng.standard_normal(n), "highpass", 7500) * env(n, 0.0005, 0.06 if open_ else 0.012) * 0.5


def pluck(freq, dur=0.32):
    n = int(dur * SR); t = np.arange(n) / SR
    saw = 2 * ((t * freq) % 1) - 1 + 0.5 * (2 * ((t * freq * 1.006) % 1) - 1)
    return filt(saw * env(n, 0.002, 0.12), "lowpass", 2400) * 0.25


def impact():
    n = int(1.2 * SR); t = np.arange(n) / SR
    boom = np.sin(2 * np.pi * np.cumsum(38 + 80 * np.exp(-t * 12)) / SR) * env(n, 0.001, 0.35)
    crack = filt(rng.standard_normal(n), "bandpass", [600, 6000]) * env(n, 0.0005, 0.05)
    return np.tanh(1.5 * (boom + 0.6 * crack)) * 0.9


def whoosh(d=0.5):
    n = int(d * SR); t = np.arange(n) / SR
    x = rng.standard_normal(n)
    out = np.zeros(n); hop = 512
    for i in range(0, n, hop):  # a band sweeping up
        f = 400 + 5000 * (i / n) ** 1.5
        seg = filt(x[max(0, i - 2048):i + hop], "bandpass", [f, f * 1.6])[-hop:]
        out[i:i + hop] = seg[: len(out[i:i + hop])]
    return out * np.sin(np.pi * t / d) ** 2 * 0.6


def riser(d):
    n = int(d * SR); t = np.arange(n) / SR
    return filt(rng.standard_normal(n), "highpass", 2000) * (t / d) ** 2.5 * 0.35


music = np.zeros(N)
lines = TL["lines"]
quiet0, quiet1 = lines[5]["start"] - 0.05, lines[6]["start"] - 0.05   # "But careful..." the beat drops out
end_t = TL["shots"][-1]["t0"]
root = [43.65, 43.65, 51.91, 38.89]                     # F1 F1 Ab1 Eb1, a bar each
arp = [349.2, 415.3, 523.3, 622.3, 523.3, 415.3, 349.2, 311.1]
t, step = 0.0, 0
while t < TL["dur"] + 0.5:
    bar, pos = divmod(step, 16)
    drop = quiet0 <= t < quiet1
    g = 0.15 if drop else 1.0
    if pos in (0, 10) and not drop:
        put(music, kick(), t, 0.9)
        put(music, b808(root[bar % 4], beat * (2.5 if pos == 0 else 1.5)), t, 0.55)
    if pos in (8,):
        put(music, clap(), t, 0.55 * g)
    if pos % 2 == 0 or (bar % 2 == 1 and pos >= 12):
        put(music, hat(pos == 6), t, 0.32 * g)
    if pos % 2 == 0:
        put(music, pluck(arp[(pos // 2 + bar) % 8]), t, 0.5 * (0.5 if drop else 1))
    t += s16; step += 1
put(music, riser(quiet1 - quiet0), quiet0, 1.0)  # tension under "everyone else has a knife too"
music = music[:N]
music[int(end_t * SR):] *= np.linspace(1, 0.35, N - int(end_t * SR))
put(music, impact(), end_t, 1.0)                 # the logo lands

sfx = np.zeros(N)
for s in TL["shots"]:
    if "flash" in s.get("fx", []):
        put(sfx, impact(), s["t0"], 0.55)
put(sfx, whoosh(0.55), lines[2]["start"] - 0.05, 0.9)   # the knife is thrown
put(sfx, whoosh(0.4), max(0, lines[1]["start"] - 0.42), 0.3)  # it flies in, ending before "Just"

# ---------- game sound ----------
game = np.zeros((N, 2))
for s in TL["shots"]:
    a, sr = sf.read(os.path.join(B, "data", s["dir"], "game.wav"), dtype="float32")
    a = a[: int((s["t1"] - s["t0"]) * SR)]
    pk = np.abs(a).max()
    if pk > 1e-4:
        a = a / pk * 0.7
    fade = np.minimum(1, np.minimum(np.arange(len(a)), len(a) - np.arange(len(a))) / (0.008 * SR))[:, None]
    i = int(s["t0"] * SR)
    game[i:i + len(a)] += (a * fade)[: N - i]

# ---------- voice and ducking ----------
vo, _ = sf.read(os.path.join(B, "vo", "vo.wav"), dtype="float32")
voice = np.zeros(N); voice[: len(vo)] = vo[:N]
voice = filt(voice, "highpass", 80)
lvl = np.sqrt(np.convolve(voice ** 2, np.ones(2400) / 2400, "same"))
duck = 1 - 0.55 * np.clip(lvl / 0.05, 0, 1)
duck = np.convolve(duck, np.ones(4800) / 4800, "same")

mono = lambda x: np.stack([x, x], 1)
mix = mono(voice) * 1.0 + game * (0.30 * duck)[:, None] + mono(music) * (0.34 * duck)[:, None] + mono(sfx) * 0.5
raw = os.path.join(B, "mix_raw.wav")
sf.write(raw, np.clip(mix / max(1e-6, np.abs(mix).max()) * 0.9, -1, 1), SR)
out = os.path.join(B, "mix.wav")
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", raw, "-af",
                "acompressor=threshold=-18dB:ratio=2.5:attack=5:release=120,loudnorm=I=-14:TP=-1.2:LRA=7",
                "-ar", "48000", out], check=True)
print("wrote", out)
