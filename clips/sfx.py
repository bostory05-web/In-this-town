#!/usr/bin/env python3
"""Sound effects made in code for the clipping videos (no licensed or meme files, so no claims):
click, pop, whoosh, swoosh_down, rush (anime dash), shing (blade), boom (deep impact), hit,
riser, glitch, ding. Each is a function returning mono float audio at 48 kHz.

  python clips/sfx.py <out_dir>   writes one WAV per effect and demo.wav (all in a row)
"""
import os, sys
import numpy as np
from scipy.signal import butter, sosfilt

SR = 48000
rng = np.random.default_rng(11)


def _t(d):
    return np.arange(int(d * SR)) / SR


def _f(x, kind, f, order=2):
    return sosfilt(butter(order, f, kind, fs=SR, output="sos"), x)


def _env(n, a, d):
    t = np.arange(n) / SR
    return np.minimum(1, t / max(a, 1e-4)) * np.exp(-t / d)


def _norm(x, peak=0.9):
    return x / max(1e-9, np.abs(x).max()) * peak


def _sweep_noise(d, f0, f1, q=1.5, curve=1.5):
    """Noise through a band that slides from f0 to f1 (the core of every whoosh)."""
    n = int(d * SR); x = rng.standard_normal(n + 4096); out = np.zeros(n); hop = 256
    for i in range(0, n, hop):
        f = f0 + (f1 - f0) * (i / n) ** curve
        lo, hi = max(40, f / q), min(SR / 2 - 100, f * q)
        seg = _f(x[i:i + hop + 2048], "bandpass", [lo, hi])[2048:2048 + hop]
        out[i:i + hop] = seg[: len(out[i:i + hop])]
    return out


def click():
    n = int(0.03 * SR)
    x = _f(rng.standard_normal(n), "bandpass", [1500, 7000]) * _env(n, 0.0002, 0.003)
    x += np.sin(2 * np.pi * 2200 * _t(0.03)) * _env(n, 0.0002, 0.004) * 0.5
    return _norm(x, 0.8)


def pop():
    t = _t(0.09)
    f = 300 + 900 * np.exp(-t * 60)
    return _norm(np.sin(2 * np.pi * np.cumsum(f) / SR) * _env(len(t), 0.001, 0.025), 0.8)


def whoosh(d=0.45):
    x = _sweep_noise(d, 300, 4500)
    return _norm(x * np.sin(np.pi * _t(d) / d) ** 2)


def swoosh_down(d=0.35):
    x = _sweep_noise(d, 5000, 400, curve=0.7)
    return _norm(x * np.sin(np.pi * _t(d) / d) ** 1.5)


def rush(d=0.7):
    """Anime dash: a fast airy sweep up, a shimmer on top, a snap at the end."""
    t = _t(d); n = len(t)
    air = _sweep_noise(d, 200, 7000, q=1.8, curve=2.2) * (t / d) ** 1.2
    shim = sum(np.sin(2 * np.pi * np.cumsum(f * (1 + 2.5 * (t / d) ** 2)) / SR) for f in (900, 1350, 2025)) * 0.12 * (t / d) ** 2
    snap = np.zeros(n); k = int(0.04 * SR)
    snap[-k:] = _f(rng.standard_normal(k), "highpass", 3000) * np.linspace(1, 0, k) * 0.8
    return _norm(air + shim + snap)


def shing(d=1.1):
    """A blade being drawn / hitting: metallic inharmonic ring with a scrape attack."""
    t = _t(d); n = len(t)
    ring = sum(a * np.sin(2 * np.pi * f * t + p) * np.exp(-t / dc) for f, a, dc, p in
               [(2793, 1, 0.45, 0), (3517, 0.7, 0.35, 1), (4911, 0.5, 0.25, 2), (6340, 0.35, 0.18, 3), (8150, 0.25, 0.1, 4)])
    scrape = _sweep_noise(0.12, 2500, 9000) * np.hanning(int(0.12 * SR))
    x = ring * 0.5; x[: len(scrape)] += scrape
    return _norm(x)


def boom(d=1.6):
    """Deep cinematic impact (the 'boom' after a big moment)."""
    t = _t(d); n = len(t)
    body = np.sin(2 * np.pi * np.cumsum(32 + 90 * np.exp(-t * 14)) / SR) * _env(n, 0.001, 0.55)
    thump = _f(rng.standard_normal(n), "lowpass", 400) * _env(n, 0.0005, 0.04)
    return _norm(np.tanh(2.0 * (body + 0.8 * thump)))


def hit():
    """Punchy hit for kills: click + body + crack."""
    t = _t(0.5); n = len(t)
    body = np.sin(2 * np.pi * np.cumsum(55 + 180 * np.exp(-t * 35)) / SR) * _env(n, 0.0005, 0.12)
    crack = _f(rng.standard_normal(n), "bandpass", [1200, 8000]) * _env(n, 0.0003, 0.02)
    return _norm(np.tanh(1.8 * (body + 0.9 * crack)))


def riser(d=1.5):
    t = _t(d)
    tone = np.sin(2 * np.pi * np.cumsum(220 * 2 ** (2.5 * t / d)) / SR) * 0.3
    air = _sweep_noise(d, 500, 9000, curve=2.5) * 0.8
    return _norm((tone + air) * (t / d) ** 2.2)


def glitch(d=0.35):
    t = _t(d); n = len(t)
    x = np.sign(np.sin(2 * np.pi * 180 * t)) * 0.4 + _f(rng.standard_normal(n), "bandpass", [800, 5000])
    gate = (np.floor(t * 40) % 3 != 1).astype(float)
    x = np.round(x * 6) / 6 * gate                       # bit-crush + stutter
    return _norm(x * np.minimum(1, (n - np.arange(n)) / (0.02 * SR)), 0.7)


def ding():
    t = _t(0.9)
    x = sum(a * np.sin(2 * np.pi * f * t) * np.exp(-t / dc) for f, a, dc in [(1568, 1, 0.35), (3136, 0.4, 0.2), (4704, 0.2, 0.12)])
    return _norm(x * np.minimum(1, t / 0.002), 0.7)


ALL = {k: v for k, v in globals().items() if k in
       "click pop whoosh swoosh_down rush shing boom hit riser glitch ding".split()}


if __name__ == "__main__":
    import soundfile as sf
    out = sys.argv[1]; os.makedirs(out, exist_ok=True)
    demo = []
    for name, fn in ALL.items():
        x = fn().astype(np.float32)
        sf.write(os.path.join(out, f"{name}.wav"), x, SR)
        demo += [x, np.zeros(int(0.45 * SR), np.float32)]
        print(name, f"{len(x) / SR:.2f}s")
    sf.write(os.path.join(out, "demo.wav"), np.concatenate(demo), SR)
