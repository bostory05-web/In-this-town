#!/usr/bin/env python3
"""Sound for Knife Rivals video 2 (style v2): the voice on top, a hard trap beat made in code,
the game sound, and a sound effect on every moment that matters (clips/sfx.py, made in code):
whoosh/swoosh on cuts, hit + boom on kills, pops on hot words and pop-ins, glitch on 1V1/4V4,
ticks + riser on the timer, rush on the throw, shing on the explode, typing clicks and a ding
on the end card. The music and game sound duck ~12 dB under the voice. -13 LUFS, -1.2 dBTP.

  python clips/knife_rivals2/mix2.py   (build/knife_rivals2/data/timeline.json + vo/vo.wav)
"""
import json, os, subprocess, sys
import numpy as np
import soundfile as sf
from scipy.signal import butter, sosfilt

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, ".."))
import sfx  # noqa: E402

B = os.path.join(HERE, "..", "..", "build", "knife_rivals2")
SR = sfx.SR
TL = json.load(open(os.path.join(B, "data", "timeline.json")))
N = int((TL["dur"] + 1.0) * SR)
rng = np.random.default_rng(3)
filt = lambda x, k, f: sosfilt(butter(2, f, k, fs=SR, output="sos"), x)


def put(buf, x, t, g=1.0):
    i = int(max(0, t) * SR)
    if i < len(buf):
        x = x[: len(buf) - i]; buf[i:i + len(x)] += x * g


def env(n, a, d):
    t = np.arange(n) / SR
    return np.minimum(1, t / max(a, 1e-4)) * np.exp(-t / d)


# ---------- beat (hard trap, 140 BPM) ----------
def kick():
    n = int(0.5 * SR); t = np.arange(n) / SR
    return np.tanh(2.6 * np.sin(2 * np.pi * np.cumsum(42 + 120 * np.exp(-t * 30)) / SR) * env(n, 0.001, 0.2))


def b808(f, d):
    n = int(d * SR); t = np.arange(n) / SR
    x = np.sin(2 * np.pi * np.cumsum(f * (1 + 0.5 * np.exp(-t * 25))) / SR) * env(n, 0.003, 0.6)
    return np.tanh(2.4 * x * np.minimum(1, (n - np.arange(n)) / (0.02 * SR))) * 0.8


def clap():
    n = int(0.25 * SR); e = np.zeros(n)
    for k, o in enumerate([0, 0.011, 0.022]):
        i = int(o * SR); e[i:] += env(n - i, 0.0005, 0.012 if k < 2 else 0.1)
    return filt(rng.standard_normal(n) * e, "bandpass", [900, 3800])


def hat(o=False):
    n = int((0.16 if o else 0.045) * SR)
    return filt(rng.standard_normal(n), "highpass", 7500) * env(n, 0.0005, 0.05 if o else 0.011) * 0.5


def bell(f, d=0.28):  # phonk-style cowbell lead
    n = int(d * SR); t = np.arange(n) / SR
    x = np.sign(np.sin(2 * np.pi * f * t)) * 0.5 + np.sign(np.sin(2 * np.pi * f * 1.48 * t)) * 0.5
    return filt(x, "bandpass", [500, 3000]) * env(n, 0.001, 0.07) * 0.3


lines, shots, words = TL["lines"], TL["shots"], TL["words"]
music = np.zeros(N)
beat = 60 / 140; s16 = beat / 4
root = [43.65, 43.65, 51.91, 38.89]
mel = [698.5, 0, 830.6, 698.5, 0, 622.3, 698.5, 0, 523.3, 0, 622.3, 0, 698.5, 830.6, 0, 0]
t, step = 0.0, 0
end_t = shots[-1]["t0"]
while t < TL["dur"] + 0.5:
    bar, pos = divmod(step, 16)
    if pos in (0, 7, 10):
        put(music, kick(), t, 0.9)
        put(music, b808(root[bar % 4], beat * (1.7 if pos == 0 else 0.8)), t, 0.6)
    if pos in (4, 12):
        put(music, clap(), t, 0.5)
    if pos % 2 == 0 or (bar % 2 and pos >= 12):
        put(music, hat(pos == 14), t, 0.3)
    if mel[pos]:
        put(music, bell(mel[pos] * (1 if bar % 2 == 0 else 1.122)), t, 0.6)
    t += s16; step += 1
music = music[:N]

# ---------- sound effects ----------
S = {k: f().astype(np.float64) for k, f in sfx.ALL.items()}
fxb = np.zeros(N)
word_t = lambda line, key: next((w["s"] for w in words if w["line"] == line and w["w"].lower().startswith(key)), None)

put(fxb, S["hit"], 0.0, 0.5); put(fxb, S["boom"], 0.0, 0.45)                   # the hook lands
for k, s in enumerate(shots[1:], 1):                                            # every cut
    if "flash" in s.get("fx", []):
        put(fxb, S["hit"], s["t0"] - 0.01, 0.42)
    else:
        put(fxb, S["whoosh"] if k % 2 else S["swoosh_down"], s["t0"] - 0.2, 0.32)
for tt in TL["title"]:                                                          # hook title words
    put(fxb, S["pop"], tt["t"] - 0.02, 0.4)
for w in words:                                                                 # hot caption words
    if w["c"] != "#FFFFFF" and w["line"] > 0 and w["s"] < shots[-1]["t0"]:
        put(fxb, S["pop"], w["s"] - 0.02, 0.22)
for st in TL["stickers"]:                                                       # pop-ins
    k = st.get("kind")
    if k == "vs":
        put(fxb, S["glitch"], st["t"] - 0.02, 0.32); put(fxb, S["hit"], st["t"], 0.3)
    elif k == "timer":
        for i in range(5):
            put(fxb, S["click"], st["t"] + i * 0.14, 0.35)
        tw = word_t(3, "wins") or (st["t"] + 1.2)
        r = sfx.riser(max(0.4, tw - st["t"]))
        put(fxb, r, st["t"], 0.35); put(fxb, S["boom"], tw, 0.4)
    elif k == "tag":
        put(fxb, S["pop"], st["t"], 0.4); put(fxb, S["ding"], st["t"] + 0.05, 0.18)
    else:
        put(fxb, S["pop"], st["t"], 0.4)
put(fxb, S["rush"], lines[1]["start"] - 0.25, 0.5)                              # the knife is thrown
te = word_t(1, "explode")
if te:
    put(fxb, S["shing"], te - 0.05, 0.28); put(fxb, S["boom"], te, 0.38)
for key in ("double", "triple"):
    tk = word_t(2, key)
    if tk:
        put(fxb, S["boom"], tk, 0.35); put(fxb, S["shing"], tk + 0.02, 0.2)
logo = next(s for s in shots if s.get("fit") and s["line"] == len(lines) - 2)
put(fxb, S["boom"], logo["t0"], 0.45); put(fxb, S["shing"], logo["t0"] + 0.03, 0.25)
put(fxb, S["whoosh"], end_t - 0.22, 0.35)                                       # the end card
ts = word_t(len(lines) - 1, "search") or end_t
for i in range(12):
    put(fxb, S["click"], ts + 0.1 + i * 0.046, 0.16)
tp = word_t(len(lines) - 1, "play")
if tp:
    put(fxb, S["click"], tp - 0.02, 0.35); put(fxb, S["ding"], tp + 0.05, 0.3)

# ---------- game sound ----------
game = np.zeros((N, 2))
for s in shots:
    a, _ = sf.read(os.path.join(B, "data", s["dir"], "game.wav"), dtype="float64")
    a = a[: int((s["t1"] - s["t0"]) * SR)]
    if np.abs(a).max() > 1e-4:
        a = a / np.abs(a).max() * 0.7
    f = np.minimum(1, np.minimum(np.arange(len(a)), len(a) - np.arange(len(a))) / (0.008 * SR))[:, None]
    i = int(s["t0"] * SR); game[i:i + len(a)] += (a * f)[: N - i]

# ---------- voice first ----------
vo, _ = sf.read(os.path.join(B, "vo", "vo.wav"), dtype="float64")
if vo.ndim > 1:
    vo = vo.mean(1)
voice = np.zeros(N); voice[: min(N, len(vo))] = vo[:N]
voice = filt(voice, "highpass", 80)
voice = voice / max(1e-9, np.abs(voice).max())
lvl = np.sqrt(np.convolve(voice ** 2, np.ones(2400) / 2400, "same"))
duck = 1 - 0.75 * np.clip(lvl / 0.04, 0, 1)                 # ~ -12 dB under the voice
duck = np.convolve(duck, np.ones(3600) / 3600, "same")
mono = lambda x: np.stack([x, x], 1)
mix = mono(voice) * 1.0 + game * (0.22 * duck)[:, None] + mono(music) * (0.42 * duck)[:, None] + mono(fxb) * (0.55 + 0.25 * duck)[:, None]
raw = os.path.join(B, "mix_raw.wav")
sf.write(raw, np.clip(mix / np.abs(mix).max() * 0.9, -1, 1).astype(np.float32), SR)
out = os.path.join(B, "mix.wav")
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", raw, "-af",
                "acompressor=threshold=-18dB:ratio=2.5:attack=5:release=120,loudnorm=I=-13:TP=-1.2:LRA=7",
                "-ar", "48000", out], check=True)
print("wrote", out)
