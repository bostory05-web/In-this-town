#!/usr/bin/env python3
"""LOST LEGENDS Ep. 001 soundtrack: Kokoro narration (see audio/tts.py), score, ambience and SFX,
sound effects, all synthesized offline. Output: build/soundtrack.wav (48 kHz stereo).

Timings mirror film/js/shots.js and script/narration.json.
Usage: python3 audio/tts.py && python3 audio/layout.py && python3 audio/build_audio.py
"""
import json, os, subprocess, sys, wave
import numpy as np
from scipy import signal
from scipy.linalg import solve_toeplitz

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
EP = os.environ.get('EP', '1'); SUB = [] if EP == '1' else [f'ep{EP}']
BUILD = os.path.join(ROOT, 'build', *SUB)
SR = 48000
CFG = json.load(open(os.path.join(ROOT, 'script', *SUB, 'narration.json')))
if 'duration' not in CFG:  # Ep8 on: the timing script writes the placed lines to build/epN/timeline.json instead
    CFG = json.load(open(os.path.join(BUILD, 'timeline.json')))
DUR = CFG['duration']
N = int(DUR * SR)
rng = np.random.default_rng(1718)

# ----------------------------------------------------------------- helpers
def t_axis(n): return np.arange(n) / SR
def sos(kind, f, order=2):
    return signal.butter(order, f, btype=kind, fs=SR, output='sos')
def lp(x, f, o=2): return signal.sosfilt(sos('lowpass', f, o), x, axis=-1)
def hp(x, f, o=2): return signal.sosfilt(sos('highpass', f, o), x, axis=-1)
def bp(x, lo, hi, o=2): return signal.sosfilt(sos('bandpass', [lo, hi], o), x, axis=-1)
def noise(n): return rng.standard_normal(n)
def pink(n):
    w = np.fft.rfft(noise(n)); f = np.arange(len(w)); f[0] = 1
    return np.fft.irfft(w / np.sqrt(f), n) * 30
def brown(n):
    x = np.cumsum(noise(n)); x = hp(x, 15); return x / (np.abs(x).max() + 1e-9)
def env(n, pts):
    """pts: [(time_s, gain), ...] relative to clip start"""
    t = t_axis(n); xs, ys = zip(*pts); return np.interp(t, xs, ys)
def norm(x, peak=1.0): return x / (np.abs(x).max() + 1e-9) * peak

class Bus:
    def __init__(self): self.x = np.zeros((2, N))
    def add(self, sig, t, gain=1.0, pan=0.0):
        sig = np.asarray(sig, dtype=np.float64)
        if sig.ndim == 1:
            l, r = np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)
            sig = np.vstack([sig * l * 1.414, sig * r * 1.414])
        i = int(round(t * SR))
        if i < 0: sig = sig[:, -i:]; i = 0
        m = min(sig.shape[1], N - i)
        if m > 0: self.x[:, i:i + m] += sig[:, :m] * gain

def reverb_ir(rt60=2.0, predelay=0.02, bright=6000, length=None):
    L = int((length or rt60 * 1.2) * SR)
    t = t_axis(L)
    ir = np.vstack([noise(L), noise(L)]) * np.exp(-6.9 * t / rt60)
    ir = lp(ir, bright)
    ir[:, :int(predelay * SR)] = 0
    return ir / np.sqrt((ir ** 2).sum(axis=1, keepdims=True))

def convolve(x, ir):
    if x.ndim == 1: x = np.vstack([x, x])
    return np.vstack([signal.fftconvolve(x[c], ir[c])[:x.shape[1]] for c in range(2)])

def wet(x, ir, mix):
    if x.ndim == 1: x = np.vstack([x, x])
    return x * (1 - mix) + convolve(x, ir) * mix * 2.5

# ----------------------------------------------------------------- instruments
def saw_voice(f, n, detune=0.0, vib=0.004, phase=0.0):
    t = t_axis(n)
    fm = f * (1 + detune) * (1 + vib * np.sin(2 * np.pi * 5.1 * t + phase))
    ph = 2 * np.pi * np.cumsum(fm) / SR
    out = np.zeros(n)
    H = max(1, min(18, int(7000 / f)))
    for h in range(1, H + 1): out += np.sin(h * ph + phase * h) / h
    return out

def strings(freqs, dur, att=2.0, rel=2.0, bright=1800, trem=0.0):
    n = int(dur * SR)
    L = np.zeros(n); R = np.zeros(n)
    for k, f in enumerate(freqs):
        L += saw_voice(f, n, -0.003, phase=k * 1.3) + saw_voice(f, n, 0.002, phase=k * 2.1)
        R += saw_voice(f, n, 0.003, phase=k * 0.7) + saw_voice(f, n, -0.002, phase=k * 3.3)
    x = lp(np.vstack([L, R]), bright, 2)
    e = env(n, [(0, 0), (att, 1), (max(att, dur - rel), 1), (dur, 0)])
    if trem: e = e * (1 - 0.35 * (0.5 + 0.5 * np.sin(2 * np.pi * trem * t_axis(n))))
    return x * e / (len(freqs) * 3)

def bell(f, dur=3.0, partials=((1, 1, 1.6), (2.0, 0.45, 2.4), (3.01, 0.25, 4), (4.17, 0.18, 6), (5.43, 0.1, 9))):
    n = int(dur * SR); t = t_axis(n); out = np.zeros(n)
    for ratio, a, dec in partials: out += a * np.sin(2 * np.pi * f * ratio * t) * np.exp(-dec * t)
    out *= np.minimum(1, t / 0.003)
    return out

def celesta(f, dur=2.5): return bell(f, dur, ((1, 1, 2.2), (2, 0.3, 4), (4, 0.12, 7), (6.9, 0.04, 12)))

def harbor_bell(dur=6): return bell(196, dur, ((1, 1, 0.6), (2.0, 0.5, 0.9), (2.76, 0.4, 1.2), (5.4, 0.25, 1.8), (8.93, 0.12, 3)))

def taiko(dur=2.0, f0=62):
    n = int(dur * SR); t = t_axis(n)
    f = f0 * (1 + 0.6 * np.exp(-t * 18))
    body = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 2.6)
    skin = lp(noise(n), 900) * np.exp(-t * 30) * 0.5
    return body + skin

def boom(dur=5.0, f0=44):
    n = int(dur * SR); t = t_axis(n)
    f = f0 * (1 + 0.3 * np.exp(-t * 6))
    s = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 0.9)
    s += lp(noise(n), 200) * np.exp(-t * 3) * 0.6
    return s

def creak(dur=1.2, r0=25, r1=55, fres=420, gain_env=None):
    n = int(dur * SR); t = t_axis(n)
    rate = np.interp(t, [0, dur], [r0, r1]) * (1 + 0.25 * np.sin(2 * np.pi * 3.1 * t))
    ph = np.cumsum(rate) / SR
    clicks = np.zeros(n); idx = np.nonzero(np.diff(np.floor(ph)) > 0)[0]
    clicks[idx] = 1 + 0.5 * rng.random(len(idx))
    out = np.zeros(n)
    for fr, q, a in ((fres, 12, 1.0), (fres * 2.31, 10, 0.6), (fres * 3.7, 8, 0.3)):
        b, a2 = signal.iirpeak(fr, q, fs=SR); out += a * signal.lfilter(b, a2, clicks)
    e = env(n, gain_env or [(0, 0), (0.1 * dur, 1), (0.8 * dur, 0.8), (dur, 0)])
    return out * e

def thump(f=170, dur=0.25):
    n = int(dur * SR); t = t_axis(n)
    return np.sin(2 * np.pi * f * t) * np.exp(-t * 28) + lp(noise(n), 500) * np.exp(-t * 45) * 0.7

def gull(dur=0.45):
    n = int(dur * SR); t = t_axis(n)
    f = np.interp(t, [0, dur * 0.3, dur], [1500, 2100, 1150]) * (1 + 0.02 * np.sin(2 * np.pi * 28 * t))
    ph = 2 * np.pi * np.cumsum(f) / SR
    s = np.sin(ph) + 0.5 * np.sin(2 * ph) + 0.25 * np.sin(3 * ph)
    return s * np.sin(np.pi * t / dur) ** 1.5

def whoosh(dur=1.2, f0=200, f1=3000, rev=False):
    n = int(dur * SR); x = noise(n); out = np.zeros(n); blk = 1024
    for i in range(0, n, blk):
        k = i / n; fc = f0 * (f1 / f0) ** k
        seg = x[max(0, i - 4096): i + blk]
        y = bp(seg, fc * 0.7, min(fc * 1.4, 20000))
        out[i:i + blk] = y[-len(out[i:i + blk]):]
    e = env(n, [(0, 0), (dur * (0.85 if not rev else 0.1), 1), (dur, 0)])
    return out * e

# ----------------------------------------------------------------- ambience & fx
def section(t0, t1, fade=0.3):
    n = int((t1 - t0) * SR); return n, env(n, [(0, 0), (fade, 1), (t1 - t0 - fade, 1), (t1 - t0, 0)])

def calm_sea(t0, t1, level=1.0):
    n, e = section(t0, t1, 0.5)
    t = t_axis(n)
    swell = 0.55 + 0.45 * np.sin(2 * np.pi * 0.11 * t + t0) ** 2
    L = lp(pink(n), 700) * swell; R = lp(pink(n), 700) * np.roll(swell, SR)
    lap = bp(noise(n), 250, 1600) * np.maximum(0, np.sin(2 * np.pi * 0.37 * t + t0)) ** 6
    return np.vstack([L + lap * 0.6, R + np.roll(lap, 3000) * 0.6]) * e * 0.18 * level

def storm_sea(t0, t1):
    n, e = section(t0, t1, 0.2)
    t = t_axis(n)
    roar = lp(np.vstack([brown(n), brown(n)]), 400) * 0.9
    surge = 0.6 + 0.4 * np.sin(2 * np.pi * 0.18 * t) ** 2
    wind = np.zeros((2, n))
    for c in range(2):
        x = noise(n); out = np.zeros(n); blk = 4800
        for i in range(0, n, blk):
            fc = 620 + 260 * np.sin(2 * np.pi * 0.07 * (i / SR) + c) + 130 * np.sin(2 * np.pi * 0.23 * (i / SR))
            seg = x[max(0, i - 4800): i + blk]; y = bp(seg, fc * 0.8, fc * 1.25)
            out[i:i + blk] = y[-len(out[i:i + blk]):]
        wind[c] = out
    rain = hp(np.vstack([noise(n), noise(n)]), 2500) * 0.25
    return (roar * surge * 0.5 + wind * 1.2 + rain) * e * 0.3

def thunder(dist=1.0):
    n = int(4.5 * SR); t = t_axis(n)
    crack = hp(noise(n), 800) * np.exp(-t * 14) * (1.0 / dist)
    rumble = lp(brown(n), 160) * (np.exp(-((t - 0.6) ** 2) / 0.3) + 0.7 * np.exp(-((t - 1.7) ** 2) / 0.6) + 0.3 * np.exp(-t * 0.6))
    return crack * 0.6 + rumble * 1.4

# ----------------------------------------------------------------- mix
def sidechain(bed, vo, act, margin_db=10, win=0.35):
    """Duck the bed so narration sits at least margin_db above it."""
    M = int(win * SR)
    def box(x):  # == np.convolve(x, ones(M)/M, 'same'), as a running sum: O(N) instead of O(N*M) (hours on a 9-min episode)
        n = len(x); c = np.concatenate(([0.0], np.cumsum(x, dtype=np.float64))); s = (M - 1) // 2; i = np.arange(n)
        return (c[np.clip(i + s + 1, 0, n)] - c[np.clip(i + s + 1 - M, 0, n)]) / M
    rms = lambda s: np.sqrt(np.maximum(box((s ** 2).mean(axis=0)), 0) + 1e-12)
    vo_r = np.maximum.accumulate(rms(vo)[::-1])[::-1] * 0 + rms(vo)
    need = (vo_r / 10 ** (margin_db / 20)) / rms(bed)
    g = np.where(act > 0.3, np.minimum(1.0, need), 1.0)
    g = np.maximum(g, 0.12)
    # fast attack, slow release, computed on a decimated envelope
    d = 240; gd = g[::d]; out = np.empty_like(gd); cur = 1.0
    for i, v in enumerate(gd):
        cur = v if v < cur else cur + (v - cur) * 0.04
        out[i] = cur
    gs = np.repeat(out, d)[:bed.shape[1]]
    gs = signal.sosfiltfilt(sos('lowpass', 8), gs)
    return bed * gs

def paper(dur=0.8):
    n = int(dur * SR); t = t_axis(n)
    x = bp(noise(n), 1500, 9000) * (0.4 + 0.6 * np.abs(np.sin(2 * np.pi * 9 * t + rng.random() * 3)))
    return x * env(n, [(0, 0), (0.1 * dur, 1), (0.7 * dur, 0.6), (dur, 0)])

def coins(dur=1.6, count=26):
    n = int(dur * SR); out = np.zeros(n)
    for _ in range(count):
        f = 2600 + rng.random() * 3500
        b = bell(f, 0.25, ((1, 1, 30), (1.48, 0.5, 40), (2.31, 0.3, 50)))
        i = int(rng.random() * (n - len(b)))
        out[i:i + len(b)] += b * (0.3 + rng.random() * 0.7)
    return out

def babble(dur):
    n = int(dur * SR); t = t_axis(n)
    syl = np.maximum(0, np.sin(2 * np.pi * 4.3 * t + 3 * np.sin(2 * np.pi * 0.7 * t))) ** 2
    return lp(bp(noise(n), 300, 2200) * syl, 1800) * (0.6 + 0.4 * np.sin(2 * np.pi * 0.11 * t))

def oar_stroke():
    n = int(0.9 * SR); t = t_axis(n)
    splash = bp(noise(n), 400, 4000) * np.exp(-t * 7) * 0.7
    c = creak(0.4, 30, 50, 520); splash[:len(c)] += c * 0.2
    return splash

# ----------------------------------------------------------------- narration
def read_wav(p):
    w = wave.open(p); x = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float64) / 32768
    return x, w.getframerate()

def ffmpeg_to_48k(src, af):
    out = src.replace('.wav', '.48k.wav')
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', src, '-af', af + ',aresample=48000', '-ac', '1', '-c:a', 'pcm_s16le', out], check=True)
    x, sr = read_wav(out); assert sr == SR
    return x

VOICE_FX = ('rubberband=pitch=0.93:formant=preserved:pitchq=quality,highpass=f=55,'
            'equalizer=f=130:t=q:w=1.0:g=3,equalizer=f=350:t=q:w=1.2:g=-1.5,equalizer=f=3200:t=q:w=1.4:g=2,'
            'acompressor=threshold=-20dB:ratio=2.5:attack=10:release=160:makeup=2')

def whisperize(x, sr):
    """LPC vocoder with a noise source: keeps the words, removes the voicing."""
    frame, hop, order = 1024, 256, 22
    win = np.hanning(frame); out = np.zeros(len(x) + frame); norm_ = np.zeros(len(x) + frame)
    xp = np.concatenate([x, np.zeros(frame)])
    pre = signal.lfilter([1, -0.9], [1], xp)
    for i in range(0, len(x), hop):
        seg = pre[i:i + frame] * win
        r = np.correlate(seg, seg, 'full')[frame - 1:frame + order]
        if r[0] < 1e-8: continue
        r[0] *= 1.0001
        a = solve_toeplitz(r[:order], r[1:order + 1])
        err = max(r[0] - np.dot(a, r[1:order + 1]), 1e-10)
        exc = rng.standard_normal(frame) * np.sqrt(err / frame)
        y = signal.lfilter([1], np.concatenate([[1], -a]), exc)
        out[i:i + frame] += y * win; norm_[i:i + frame] += win ** 2
    out = out[:len(x)] / np.maximum(norm_[:len(x)], 1e-3)
    out = signal.lfilter([1], [1, -0.9], out)
    return norm(hp(out, 300), np.abs(x).max())

def narration(room=0.1):
    bus = Bus(); activity = np.zeros(N)
    nd = os.path.join(BUILD, 'narration')
    for L in CFG['lines']:
        src = os.path.join(nd, L['id'] + '.trim.wav')
        if not os.path.exists(src): src = os.path.join(nd, L['id'] + '.wav')
        if L.get('whisper'):
            plain = ffmpeg_to_48k(src, 'anull')
            w = whisperize(plain, SR)
            dry = ffmpeg_to_48k(src, VOICE_FX)[:len(w)]
            x = norm(w * 0.85 + np.pad(dry, (0, len(w) - len(dry))) * 0.15, 0.55)
        else:
            x = norm(ffmpeg_to_48k(src, VOICE_FX), 0.8)
        bus.add(x, L['at'])
        i = int(L['at'] * SR); activity[i:i + len(x)] = 1
    out = bus.x * 0.92 + convolve(bus.x[0], reverb_ir(1.2, 0.025, 5000)) * room
    for w0 in [L for L in CFG['lines'] if L.get('whisper')][:1]:
        i0, i1 = int(w0['at'] * SR), int((w0['at'] + 3.2) * SR)
        seg = np.zeros(N); seg[i0:i1] = bus.x[0, i0:i1]
        out += convolve(seg, reverb_ir(3.5, 0.04, 3500)) * 0.35
    return out, np.clip(signal.sosfiltfilt(sos('lowpass', 3), activity), 0, 1)

def extras():
    """In-world voices (guard's call, captain's orders): distant, reverberant, under the narration."""
    bus = Bus()
    for X in CFG.get('extras', []):
        x = ffmpeg_to_48k(os.path.join(BUILD, 'narration', X['id'] + '.wav'), 'rubberband=pitch=0.9:formant=preserved,highpass=f=200,lowpass=f=4500,acompressor=threshold=-24dB:ratio=4')
        x = wet(norm(x, 0.8), reverb_ir(1.8, 0.05, 4000), 0.35)
        bus.add(x, X['at'], X['gain'], pan=X.get('pan', 0.0))
    return bus.x

# ----------------------------------------------------------------- score
D2, E2, F2, Fs2, G2, A2, B2 = 73.42, 82.41, 87.31, 92.5, 98.0, 110.0, 123.47
G1, A1, Bb1, B1, C2 = 49.0, 55.0, 58.27, 61.74, 65.41
Bb2, C3, Cs3, D3, E3, F3, Fs3, G3, A3 = 116.54, 130.81, 138.59, 146.83, 164.81, 174.61, 185.0, 196.0, 220.0
CH = {'Dm': [D2, A2, D3, F3, A3], 'Bb': [Bb1, F2, Bb2, D3, F3], 'Gm': [G1, D2, G2, Bb2, D3], 'A': [A1, E2, A2, Cs3, E3],
      'D': [D2, A2, D3, Fs3, A3], 'Bm': [B1, Fs2, B2, D3, Fs3], 'G': [G1, D2, G2, B2, D3], 'C': [C2, G2, C3, E3, G3], 'F': [F2, C3, F3, A3]}
MOTIF = [(440, 0), (587.33, 0.55), (698.46, 1.1), (659.25, 1.65), (587.33, 2.6)]

def progression(m, t0, chords, beat, gain, bright=1500, trem=0.0):
    for i, c in enumerate(chords):
        m.add(strings(CH[c], beat + 1.2, att=min(1.2, beat * 0.4), rel=1.2, bright=bright, trem=trem), t0 + i * beat, gain)

def ostinato(m, t0, t1, notes, step, gain, cutoff=900):
    t, i = t0, 0
    while t < t1:
        n = int(step * 0.9 * SR); tt = t_axis(n)
        m.add(lp(saw_voice(notes[i % len(notes)], n), cutoff) * np.exp(-tt * 8), t, gain * (1 if i % 2 == 0 else 0.7), pan=-0.2)
        t += step; i += 1

def score():
    m = Bus()
    # I — the ship that should not exist
    m.add(strings([36.71, D2, A2], 26.5, att=5, rel=2, bright=700), 0, 1.0)
    for f, dt in MOTIF: m.add(celesta(f), 3.0 + dt, 0.1, pan=0.3)
    progression(m, 8.9, ['Dm', 'Bb', 'Gm', 'A'], 4.4, 0.55)
    m.add(boom(6, 38), 27.0, 1.0)
    m.add(strings(CH['Dm'] + [293.66, 440.0], 6.8, att=0.4, rel=3.0, bright=2600), 26.9, 0.9)
    for f, dt in MOTIF: m.add(celesta(f * 2, 3.0), 28.2 + dt * 0.9, 0.07, pan=-0.3)
    # II — the arrival: gentle, curious
    progression(m, 33.0, ['Dm', 'F', 'C', 'Dm', 'Bb', 'F', 'Gm', 'A'], 4.4, 0.45, bright=1700)
    for f, dt in MOTIF: m.add(celesta(f), 54.4 + dt, 0.08, pan=0.4)
    progression(m, 62.8, ['Dm', 'Gm'], 2.9, 0.4, bright=1200)
    # III — the cabin: suspense
    m.add(strings([D2, 77.78, A2], 32.0, att=3, rel=2, bright=600), 68.4, 0.8)
    for k in range(8): m.add(celesta([1174.66, 1396.91, 1318.51, 1108.73][k % 4], 4.0) * 0.5, 71.0 + k * 3.6, 0.05, pan=-0.5 + (k % 3) * 0.5)
    m.add(strings([587.33, 622.25, 880.0, 932.33], 5.5, att=1.0, rel=2.0, bright=3500, trem=6.5), 99.8, 0.3)
    m.add(boom(5, 36), 100.45, 0.7)
    # IV — adventure turning dark
    progression(m, 105.6, ['D', 'Bm', 'G', 'A', 'D', 'Bm', 'G', 'A'], 2.0, 0.5, bright=2200)
    ostinato(m, 106.0, 121.6, [D2, A2, D3, A2], 0.5, 0.22, 1200)
    progression(m, 121.6, ['Dm', 'Bb', 'Gm', 'A', 'Dm', 'Bb', 'Gm', 'A'], 1.95, 0.5, bright=1400)
    ostinato(m, 121.6, 137.0, [D2, D2, F2, D2], 0.5, 0.2, 800)
    for base in (122.6, 127.0, 131.0):
        for f, dt in MOTIF: m.add(celesta(f), base + dt, 0.08, pan=0.3)
    # V — the night everything changed
    m.add(strings([36.71, D2, 77.78], 31.2, att=2, rel=0.05, bright=700), 137.0, 1.0)
    ostinato(m, 144.0, 168.0, [D2, D2, F2, D2, D2, E2, D2, 69.3], 0.36, 0.3, 900)
    for s in (146.2, 150.4, 153.9, 157.6, 161.0, 164.6): m.add(taiko(), s, 0.5)
    m.add(boom(4, 34), 148.7, 0.8)
    m.add(strings([D3, 155.56, F3, 185.0, A3, 233.08], 5.0, att=4.6, rel=0.05, bright=4000, trem=9), 163.1, 0.6)
    n = int(4.9 * SR); m.add(lp(brown(n), 90) * env(n, [(0, 0), (4.8, 1), (4.9, 0)]), 163.2, 1.4)
    # VI — investigation
    m.add(strings([D2, A2], 15.0, att=3, rel=2, bright=600), 171.0, 0.7)
    for k in range(9): b = 177.6 + k * 1.0; m.add(thump(52, 0.4), b, 0.6); m.add(thump(48, 0.4), b + 0.24, 0.45)
    m.add(strings([D2, 77.78, A2, D3, 155.56], 4.0, att=0.1, rel=3.6, bright=1200), 182.9, 0.8)
    m.add(boom(4.0, 38), 182.95, 0.6)
    progression(m, 186.6, ['Dm', 'Bb', 'Gm', 'Dm'], 3.6, 0.45, bright=1100)
    m.add(strings([D2, A2], 6.0, att=0.5, rel=3, bright=500), 197.0, 0.5)
    # VII — the final legend
    m.add(strings([D2, A2, D3, F3], 21.0, att=3, rel=2, bright=1200, trem=6), 201.0, 0.5)
    for base in (204.0, 212.0):
        for f, dt in MOTIF: m.add(celesta(f), base + dt, 0.08, pan=-0.3)
    m.add(boom(6, 32), 209.6, 0.6)
    progression(m, 222.4, ['Bb', 'Gm', 'A', 'Dm'], 3.5, 0.5, bright=1500)
    m.add(strings(CH['Dm'] + [329.63], 7.6, att=1.0, rel=5.5, bright=1600), 236.2, 0.95)
    m.add(boom(7, 34), 237.0, 1.0)
    for f, dt in MOTIF: m.add(celesta(f, 3.0), 237.8 + dt * 1.2, 0.1, pan=0.2)
    return m.x * 0.7 + convolve(m.x, reverb_ir(3.2, 0.03, 5000)) * 0.45

# ----------------------------------------------------------------- fx
def fx():
    a = Bus()
    # I
    a.add(calm_sea(0, 8.9, 1.0), 0); a.add(calm_sea(11.4, 13.5, 0.8), 11.4); a.add(calm_sea(16.2, 33.0, 1.0), 16.2)
    a.add(harbor_bell(), 0.6, 0.12, pan=-0.6); a.add(harbor_bell(), 5.2, 0.08, pan=-0.6)
    for tt, p in ((1.4, 0.5), (2.0, 0.4), (17.5, -0.5), (19.0, 0.6)): a.add(lp(gull(), 4000), tt, 0.03, pan=p)
    for tt, d in ((3.0, 1.6), (6.5, 1.4), (17.0, 1.8), (21.5, 1.6), (24.5, 1.2)): a.add(creak(d, 18, 40, 330), tt, 0.15, pan=-0.2)
    n = int(7.3 * SR); a.add(lp(np.vstack([pink(n), pink(n)]), 220) * 0.05, 8.9)
    a.add(coins(2.2), 9.0, 0.12); a.add(creak(0.8, 14, 24, 480), 9.0, 0.12)
    a.add(thump(90, 0.5), 11.5, 0.4); a.add(bell(420, 1.2, ((1, 1, 5), (2.7, 0.4, 8))), 11.52, 0.05)
    for k in range(20): a.add(hp(noise(200), 2000) * np.hanning(200), 13.6 + rng.random() * 2.5, 0.04, pan=rng.random() - 0.5)
    # II
    a.add(calm_sea(33.0, 62.8, 1.0), 33.0)
    a.add(babble(10.4) * env(int(10.4 * SR), [(0, 0), (1, 1), (9.4, 1), (10.4, 0)]), 33.0, 0.035, pan=0.3)
    for tt, p in ((33.8, 0.6), (35.2, -0.4), (39.0, 0.5), (44.0, -0.6), (51.0, 0.4)): a.add(lp(gull(), 3500), tt, 0.03, pan=p)
    a.add(harbor_bell(), 36.0, 0.07, pan=-0.7)
    for k in range(22): a.add(thump(140 + (k % 3) * 15, 0.2), 33.4 + k * 0.45, 0.07, pan=0.1 * (k % 5 - 2))
    for k in range(3): a.add(oar_stroke(), 49.9 + k * 1.96, 0.3, pan=0.2)
    for k in range(3): a.add(oar_stroke(), 50.0 + k * 1.96, 0.25, pan=-0.2)
    for k in range(10): a.add(creak(0.35, 30, 45, 600), 55.3 + k * 0.42, 0.08, pan=0.3)
    for k in range(6): a.add(thump(160, 0.2), 55.4 + k * 0.6, 0.15)
    a.add(creak(1.2, 12, 20, 700), 60.4, 0.12); a.add(creak(1.1, 12, 18, 760), 61.6, 0.1)
    n = int(5.6 * SR); a.add(lp(np.vstack([pink(n), pink(n)]), 220) * 0.05, 62.8)
    for k in range(3): a.add(creak(1.4, 8, 14, 350), 65.3 + k * 1.1, 0.1, pan=-0.4)
    # III
    n = int(37.2 * SR); a.add(lp(np.vstack([pink(n), pink(n)]), 200) * 0.05, 68.4)
    a.add(creak(1.9, 14, 46, 610, [(0, 0), (0.3, 1), (1.4, 0.9), (1.9, 0)]), 68.6, 0.3)
    for k in range(6): a.add(thump(130, 0.25), 70.6 + k * 0.5, 0.18)
    for k in range(int(2.2 * 8)):
        b, a2 = signal.iirpeak(4200 + rng.random() * 600, 30, fs=SR); click = np.zeros(1200); click[0] = 1
        a.add(signal.lfilter(b, a2, click), 76.4 + k / 8, 0.04)
    a.add(paper(1.2), 83.2, 0.12); a.add(paper(0.9), 95.9, 0.1); a.add(paper(1.3), 96.8, 0.12)
    a.add(whoosh(1.4, 150, 5000), 104.3, 0.4)
    # IV — calm night sea
    a.add(calm_sea(105.6, 137.0, 0.55), 105.6)
    for tt in (108.0, 115.0, 119.5, 124.0, 130.5, 134.5): a.add(creak(1.6, 14, 30, 320), tt, 0.12, pan=-0.2)
    n = int(14 * SR); a.add(lp(bp(noise(n), 60, 300) * 0.4, 200) * env(n, [(0, 0), (3, 1), (13, 1), (14, 0)]), 122.6, 0.4)
    # V
    n = int(7.0 * SR); a.add(bp(np.vstack([noise(n), noise(n)]), 300, 900) * env(n, [(0, 0), (7, 1)]) * 0.15, 137.0)
    amp_t = lambda t: min(1, max(0, (t - 139.5) / 1.5))
    t = 139.95
    while t < 144.0: a.add(bell(523.25, 2.5, ((1, 1, 1.4), (2.0, 0.45, 2), (2.76, 0.35, 3), (5.4, 0.2, 5))), t, 0.22 * amp_t(t)); t += 0.555
    a.add(storm_sea(144.0, 148.6), 144.0)
    ss = storm_sea(152.0, 168.1); a.add(ss * env(ss.shape[1], [(0, 1), (16.0, 1), (16.1, 0)]), 152.0)
    for s, d in ((146.2, 0.35), (150.4, 0.6), (153.9, 0.3), (157.6, 0.4), (161.0, 0.7), (164.6, 0.5)): a.add(thunder(1 + d), s + d, 0.4)
    for tt in (144.5, 147.0, 156.0, 159.5): a.add(creak(1.5, 20, 55, 300), tt, 0.22)
    n = int(3.4 * SR); tt = t_axis(n)
    under = lp(np.vstack([brown(n), brown(n)]), 250) * 0.5
    gf = np.interp(tt, [0, 3.4], [118, 74]) * (1 + 0.01 * np.sin(2 * np.pi * 4 * tt)); ph = 2 * np.pi * np.cumsum(gf) / SR
    groan = (np.sin(ph) + 0.6 * np.sin(2 * ph) + 0.3 * np.sin(3.01 * ph)) * env(n, [(0, 0), (0.8, 1), (3.4, 0.7)])
    a.add(wet(under, reverb_ir(2.5, 0.05, 1500), 0.5) * env(n, [(0, 0), (0.1, 1), (3.3, 1), (3.4, 0)]), 148.6, 0.45)
    a.add(wet(lp(groan, 900), reverb_ir(3.5, 0.08, 1200), 0.6), 148.8, 0.3)
    a.add(whoosh(0.9, 300, 2500), 152.3, 0.4)
    n = int(2.5 * SR); a.add(bp(np.vstack([noise(n), noise(n)]), 200, 6000) * np.exp(-t_axis(n) * 1.6) * 0.8, 153.0)
    a.add(thump(70, 0.6), 153.0, 0.7)
    # VI
    a.add(calm_sea(171.0, 177.4, 0.9), 171.0); a.add(lp(gull(), 3000), 172.2, 0.025, pan=0.6)
    a.add(creak(1.4, 15, 35, 360), 172.8, 0.14)
    n = int(9.2 * SR); a.add(lp(np.vstack([pink(n), pink(n)]), 200) * 0.05, 177.4)
    for k in range(7): a.add(thump(130, 0.25), 177.6 + k * 0.5, 0.1)
    a.add(calm_sea(186.6, 194.4, 0.8), 186.6); a.add(harbor_bell(7), 187.5, 0.06, pan=-0.6)
    for k in range(10): a.add(thump(150, 0.2), 186.8 + k * 0.7, 0.07, pan=0.3)
    n = int(6.6 * SR); a.add(lp(np.vstack([pink(n), pink(n)]), 200) * 0.05, 194.4)
    m_ = int(0.35 * SR); a.add(bp(noise(m_), 600, 3500) * np.exp(-t_axis(m_) * 14), 196.65, 0.2)
    # VII
    a.add(calm_sea(201.0, 236.4, 0.7), 201.0)
    for tt in (203.5, 219.0, 226.0): a.add(creak(1.1, 12, 26, 480), tt, 0.1, pan=-0.3)
    for tt, g in ((213.6, 0.05), (214.8, 0.04), (216.0, 0.035)): a.add(wet(harbor_bell(6), reverb_ir(4, 0.1, 3000), 0.6), tt, g, pan=0.7)
    n = int(6 * SR); a.add(lp(brown(n), 80) * env(n, [(0, 0), (5, 1), (6, 0)]), 216.4, 0.8)
    a.add(calm_sea(236.4, DUR, 0.4), 236.4)
    return a.x

# ----------------------------------------------------------------- mix
def main(score=score, fx=fx, room=0.1):
    print('narration…'); vo, act = narration(room)
    print('voices…'); ex = extras()
    print('score…'); mus = score()
    print('fx…'); amb = fx()
    bed = mus * 0.55 * (1 - 0.3 * act) + amb * 0.8 + ex
    mix = vo + sidechain(bed, vo, act, margin_db=11)
    mix = np.tanh(mix * 1.1) / 1.1
    mix *= env(N, [(0, 1), (DUR - 1.0, 1), (DUR, 0)])
    raw = os.path.join(BUILD, 'soundtrack_raw.wav')
    pcm = (np.clip(mix.T, -1, 1) * 32767).astype(np.int16)
    w = wave.open(raw, 'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes()); w.close()
    final = os.path.join(BUILD, 'soundtrack.wav')
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', raw, '-af', 'loudnorm=I=-16:TP=-1.5:LRA=14', '-ar', str(SR), final], check=True)
    # report narration clarity
    def db(s): return 20 * np.log10(np.sqrt((s ** 2).mean()) + 1e-9)
    sc = sidechain(bed, vo, act, margin_db=11)
    worst = min((db(vo[:, int(L['at'] * SR):int((L['at'] + 1.5) * SR)]) - db(sc[:, int(L['at'] * SR):int((L['at'] + 1.5) * SR)]), L['id']) for L in CFG['lines'])
    print('wrote', final, '| worst voice-over-bed margin: %.1f dB (%s)' % worst)

if __name__ == '__main__':
    main()
