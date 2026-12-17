"""Synth kit for the cartoon: instruments (pizzicato, celesta, reed, brass, strings, timpani, choir) and
cartoon sound effects, all generated with NumPy/SciPy. Mono float32 arrays at SR; mix.py places and pans them.
Every effect is a function name -> array; SFX[name](rng, **opts)."""
import numpy as np
from scipy import signal

SR = 48000


def t_(d):
    return np.arange(int(d * SR)) / SR


def env(n, a=0.005, d=0.1, s=0.0, r=0.05, sus_t=None):
    """ADSR envelope of n samples (a/d/r in seconds, s = sustain level)."""
    A, D, R = int(a * SR), int(d * SR), int(r * SR)
    S = max(0, n - A - D - R)
    e = np.concatenate([np.linspace(0, 1, max(A, 1)), np.linspace(1, s, max(D, 1)), np.full(S, s), np.linspace(s, 0, max(R, 1))])
    if len(e) < n:
        e = np.pad(e, (0, n - len(e)))
    return e[:n]


def expdec(n, tau):
    return np.exp(-np.arange(n) / (tau * SR))


def bp(x, lo, hi, order=2):
    sos = signal.butter(order, [max(lo, 20), min(hi, SR / 2 - 100)], 'bandpass', fs=SR, output='sos')
    return signal.sosfilt(sos, x)


def lp(x, f, order=2):
    return signal.sosfilt(signal.butter(order, min(f, SR / 2 - 100), 'lowpass', fs=SR, output='sos'), x)


def hp(x, f, order=2):
    return signal.sosfilt(signal.butter(order, f, 'highpass', fs=SR, output='sos'), x)


def phase(freq):
    """freq: array (Hz per sample) -> phase in radians."""
    return 2 * np.pi * np.cumsum(freq) / SR


def glide(f0, f1, n, curve='exp'):
    u = np.linspace(0, 1, n)
    return f0 * (f1 / f0) ** u if curve == 'exp' else f0 + (f1 - f0) * u


def saw(ph):
    return 2 * ((ph / (2 * np.pi)) % 1.0) - 1


def norm(x, peak=0.9):
    m = np.max(np.abs(x)) or 1
    return (x / m * peak).astype(np.float32)


def midi(n):
    return 440.0 * 2 ** ((n - 69) / 12)


# ------------------------------------------------------------------ instruments
def pluck(f, d=0.6, bright=0.5, rng=None):
    """Karplus-Strong string (pizzicato)."""
    rng = rng or np.random.default_rng(1)
    n = int(d * SR); P = max(2, int(SR / f))
    buf = rng.uniform(-1, 1, P) * 0.8
    buf = lp(buf, 1500 + bright * 6000, 1)
    out = np.zeros(n); b = buf.copy(); k = 0.5 * (0.996 + bright * 0.003)
    for i in range(0, n, P):
        m = min(P, n - i)
        out[i:i + m] = b[:m]
        b = k * (b + np.roll(b, 1))
    return out * expdec(n, d * 0.45) * env(n, 0.002, 0.01, 1, 0.03)


def celesta(f, d=1.6):
    t = t_(d); n = len(t)
    mod = np.sin(2 * np.pi * f * 3.5 * t) * 1.6 * expdec(n, 0.25)
    x = np.sin(2 * np.pi * f * t + mod) * expdec(n, d * 0.35) + 0.3 * np.sin(2 * np.pi * f * 4 * t) * expdec(n, 0.12)
    return x * env(n, 0.002, 0.01, 1, 0.08)


def reed(f, d=0.3, vib=0.0, bright=2600):
    """Bassoon/clarinet-ish: narrow pulse through a low-pass, a little breath."""
    t = t_(d); n = len(t)
    fr = f * (1 + vib * 0.012 * np.sin(2 * np.pi * 5.2 * t))
    ph = phase(fr)
    x = (signal.square(ph, 0.3) * 0.6 + saw(ph) * 0.4)
    x = lp(x, bright, 2) + np.random.default_rng(int(f)).normal(0, 0.02, n)
    return x * env(n, 0.015, 0.05, 0.8, 0.04)


def brass(f, d=0.5, bright=1.0):
    t = t_(d); n = len(t)
    ph = phase(f * (1 + 0.006 * np.sin(2 * np.pi * 5.5 * t)))
    x = saw(ph) + 0.5 * saw(ph * 1.003)
    cut = 500 + 3500 * bright * (0.3 + 0.7 * env(n, 0.04, 0.2, 0.6, 0.08))
    # time-varying lowpass: process in blocks
    out = np.zeros(n); B = 512; zi = None
    for i in range(0, n, B):
        sos = signal.butter(2, min(cut[i], SR / 2 - 100), 'lowpass', fs=SR, output='sos')
        if zi is None: zi = signal.sosfilt_zi(sos) * 0
        out[i:i + B], zi = signal.sosfilt(sos, x[i:i + B], zi=zi)
    return out * env(n, 0.03, 0.1, 0.8, 0.08)


def strings(freqs, d=2.0, a=0.4, trem=0.0):
    t = t_(d); n = len(t); x = np.zeros(n)
    for f in freqs:
        for det in (-0.004, 0.0, 0.005):
            x += saw(phase(f * (1 + det) * (1 + 0.004 * np.sin(2 * np.pi * 5 * t + f))))
    x = lp(x, 2600, 2)
    if trem: x *= 0.65 + 0.35 * np.sin(2 * np.pi * trem * t)
    return x / len(freqs) * env(n, a, 0.2, 0.85, min(0.4, d * 0.3))


def timp(f=70, d=1.2, hit=1.0):
    t = t_(d); n = len(t)
    fr = f * (1 + 0.25 * np.exp(-t * 18))
    x = np.sin(phase(fr)) * expdec(n, 0.45) + 0.3 * np.sin(phase(fr * 1.5)) * expdec(n, 0.25)
    x += lp(np.random.default_rng(3).normal(0, 1, n), 900) * expdec(n, 0.03) * 0.4
    return x * hit


def choir(notes, d=1.8, vowel=(730, 1090, 2440)):
    """Breathy 'AAAH' choir: saw voices through vowel formants, vibrato, slow swell."""
    t = t_(d); n = len(t); x = np.zeros(n)
    rng = np.random.default_rng(7)
    for f in notes:
        for k in range(3):
            v = saw(phase(f * (1 + 0.006 * (k - 1)) * (1 + 0.01 * np.sin(2 * np.pi * (5 + k * 0.4) * t + rng.uniform(0, 6)))))
            x += v
    x += rng.normal(0, 0.3, n)
    y = sum(bp(x, f * 0.88, f * 1.12, 2) * g for f, g in zip(vowel, (1.0, 0.6, 0.25)))
    return y * env(n, 0.08, 0.3, 0.8, 0.6)


# ------------------------------------------------------------------ sound effects
def noise(n, rng, seed=None):
    return rng.normal(0, 1, n)


def sfx_crickets(rng, dur=8.0):
    n = int(dur * SR); x = np.zeros(n); t = t_(dur)
    for k, (f, rate, off) in enumerate([(4300, 0.9, 0.0), (4700, 1.3, 0.4), (3900, 0.7, 0.9)]):
        carrier = np.sin(2 * np.pi * f * t)
        chirp = (np.sin(2 * np.pi * 28 * t) > 0.2).astype(float)
        gate = (np.sin(2 * np.pi * rate * t + off * 6) > 0.55).astype(float)
        g = lp(chirp * gate, 300, 1)
        x += carrier * g * (0.5 if k else 0.7)
    return x * env(n, 0.5, 0.1, 1, 0.8) * 0.25


def sfx_shimmer(rng):
    out = np.zeros(int(1.3 * SR))
    for i, m in enumerate([84, 88, 91, 96, 100]):
        c = celesta(midi(m), 1.0) * (0.7 - i * 0.08)
        o = int(i * 0.09 * SR); out[o:o + len(c)] += c[:len(out) - o]
    return out


def sfx_pop_eyes(rng):
    out = np.zeros(int(0.45 * SR))
    for o, f0, f1 in [(0.0, 380, 1300), (0.07, 460, 1500)]:
        n = int(0.16 * SR); fr = glide(f0, f1, n)
        b = np.sin(phase(fr)) * expdec(n, 0.05)
        i = int(o * SR); out[i:i + n] += b
    return out


def sfx_hit(rng):
    # comic orchestral stab: low brass cluster + timpani
    d = 1.1; n = int(d * SR)
    x = sum(brass(midi(m), d, 1.0) for m in (38, 45, 50, 53)) * 0.35
    x = x * expdec(n, 0.25)
    return x + timp(55, d, 0.9)


def sfx_huff(rng):
    n = int(0.35 * SR)
    return bp(noise(n, rng), 500, 2200) * env(n, 0.01, 0.1, 0.4, 0.2) * 0.8


def sfx_rustle(rng):
    n = int(0.55 * SR)
    x = hp(noise(n, rng), 1500) * (0.4 + 0.6 * (rng.random(n) > 0.97).astype(float))
    return lp(x, 7000) * env(n, 0.05, 0.2, 0.6, 0.2) * 0.6


def sfx_zip(rng):
    n = int(0.2 * SR); fr = glide(500, 1900, n)
    return (np.sin(phase(fr)) * 0.6 + bp(noise(n, rng), 2000, 6000) * 0.2) * env(n, 0.005, 0.05, 0.6, 0.06)


def sfx_spring(rng):
    d = 0.7; t = t_(d); n = len(t)
    fr = 170 * (1 + 0.35 * np.sin(2 * np.pi * 14 * t) * np.exp(-t * 4))
    return (np.sin(phase(fr)) + 0.3 * np.sin(phase(fr * 2.7))) * expdec(n, 0.25)


def sfx_step(rng):
    n = int(0.18 * SR); t = t_(0.18)
    return (np.sin(2 * np.pi * 85 * t) * expdec(n, 0.03) + bp(noise(n, rng), 300, 1800) * expdec(n, 0.02) * 0.4)


def sfx_jump(rng):
    n = int(0.3 * SR); fr = glide(450, 1250, n)
    return np.sin(phase(fr * (1 + 0.02 * np.sin(np.arange(n) / SR * 2 * np.pi * 9)))) * env(n, 0.01, 0.1, 0.6, 0.1) * 0.7


def sfx_swish(rng):
    n = int(0.32 * SR); x = noise(n, rng); out = np.zeros(n); B = 256; zi = None
    for i in range(0, n, B):
        f = 700 + 2200 * np.sin(np.pi * i / n)
        sos = signal.butter(2, [f * 0.7, f * 1.3], 'bandpass', fs=SR, output='sos')
        if zi is None: zi = np.zeros((sos.shape[0], 2))
        out[i:i + B], zi = signal.sosfilt(sos, x[i:i + B], zi=zi)
    return out * np.sin(np.linspace(0, np.pi, n)) ** 2 * 0.7


def sfx_thud(rng):
    n = int(0.35 * SR); t = t_(0.35)
    return np.sin(phase(glide(110, 45, n))) * expdec(n, 0.08) + lp(noise(n, rng), 500) * expdec(n, 0.04) * 0.5


def sfx_creak(rng):
    d = 0.55; t = t_(d); n = len(t)
    fr = 95 + 25 * np.cumsum(rng.normal(0, 1, n)) / np.sqrt(n) + 20 * np.sin(2 * np.pi * 3 * t)
    pulses = (np.sin(phase(np.abs(fr))) > 0.92).astype(float)
    x = bp(pulses, 400, 1800, 2) + bp(pulses, 2200, 3200, 2) * 0.5
    return x * env(n, 0.05, 0.2, 0.8, 0.15) * 2.0


def sfx_pop(rng):
    n = int(0.12 * SR)
    return (np.sin(phase(glide(1400, 500, n))) * 0.7 + bp(noise(n, rng), 1500, 5000) * 0.4) * expdec(n, 0.015)


def metal(partials, d, rng, decays=None):
    t = t_(d); n = len(t); x = np.zeros(n)
    for i, f in enumerate(partials):
        x += np.sin(2 * np.pi * f * t + rng.uniform(0, 6)) * expdec(n, (decays[i] if decays else d * 0.4 / (1 + i * 0.4))) / (1 + i * 0.5)
    return x


def sfx_clang(rng):
    x = metal([523, 1311, 2208, 3407, 4800], 1.2, rng)
    th = sfx_thud(rng); x[:len(th)] += th * 0.8
    return x


def sfx_blink(rng):
    n = int(0.06 * SR)
    return np.sin(phase(glide(2400, 3200, n))) * expdec(n, 0.012) * 0.5


def sfx_sting_determined(rng):
    # "dun ... dun ... DUN!" low brass + timpani (G2, G2, C3 with a minor third on top)
    out = np.zeros(int(1.4 * SR))
    for o, ms, d, g in [(0.0, (43, 50), 0.18, 0.6), (0.22, (43, 50), 0.18, 0.6), (0.45, (48, 51, 55), 0.9, 1.0)]:
        x = sum(brass(midi(m), d, 0.9) for m in ms) / len(ms) * g
        tm = timp(midi(ms[0]), d + 0.3, 0.6 * g)
        i = int(o * SR); out[i:i + len(x)] += x; out[i:i + len(tm)] += tm[:len(out) - i]
    return out


def sfx_glint(rng):
    t = t_(0.8); n = len(t)
    return (np.sin(2 * np.pi * 2637 * t) + 0.5 * np.sin(2 * np.pi * 5274 * t) + 0.3 * np.sin(2 * np.pi * 7902 * t)) * expdec(n, 0.18) * 0.4


def sfx_window(rng):
    k = sfx_thud(rng) * 0.8
    g = metal([2900, 4100, 5600, 7200], 0.4, rng) * 0.25
    n = max(len(k), len(g)); out = np.zeros(n); out[:len(k)] += k; out[:len(g)] += g
    return out


def sfx_owl(rng):
    out = np.zeros(int(1.2 * SR))
    for o, d in [(0.0, 0.25), (0.45, 0.5)]:
        n = int(d * SR); fr = glide(420, 360, n)
        x = np.sin(phase(fr)) * env(n, 0.06, 0.05, 0.8, 0.15) + bp(noise(n, rng), 300, 600) * 0.1
        i = int(o * SR); out[i:i + n] += x
    return lp(out, 1500) * 0.6


def sfx_tile(rng):
    out = np.zeros(int(0.5 * SR))
    for k in range(5):
        o = int(rng.uniform(0, 0.35) * SR)
        c = metal([1700 + rng.uniform(-300, 300), 3100 + rng.uniform(-400, 400)], 0.08, rng) * rng.uniform(0.4, 1)
        out[o:o + len(c)] += c[:len(out) - o]
    return out


def sfx_hop(rng):
    n = int(0.15 * SR)
    return np.sin(phase(glide(600, 1100, n))) * env(n, 0.005, 0.05, 0.5, 0.05) * 0.6


def slide_whistle(f0, f1, d):
    t = t_(d); n = len(t)
    fr = glide(f0, f1, n) * (1 + 0.015 * np.sin(2 * np.pi * 7 * t))
    return (np.sin(phase(fr)) + 0.05 * np.sin(phase(fr * 2))) * env(n, 0.03, 0.05, 0.9, 0.08) * 0.7


def sfx_whistle_down(rng): return slide_whistle(1500, 380, 0.6)
def sfx_whistle_up(rng): return slide_whistle(380, 1500, 0.5)


def breath(rng, d, lo0, lo1, hi0, hi1, shape):
    n = int(d * SR); x = noise(n, rng); out = np.zeros(n); B = 256; zi = None
    for i in range(0, n, B):
        u = i / n; lo = lo0 + (lo1 - lo0) * u; hi = hi0 + (hi1 - hi0) * u
        sos = signal.butter(2, [lo, hi], 'bandpass', fs=SR, output='sos')
        if zi is None: zi = np.zeros((sos.shape[0], 2))
        out[i:i + B], zi = signal.sosfilt(sos, x[i:i + B], zi=zi)
    return out * shape(np.linspace(0, 1, n))


def sfx_phew(rng): return breath(rng, 0.6, 900, 400, 2600, 1300, lambda u: np.sin(np.pi * u) ** 0.6) * 0.8
def sfx_inhale(rng): return breath(rng, 0.95, 500, 1500, 1500, 4500, lambda u: u ** 1.5 * (1 - u ** 8)) * 0.9
def sfx_sigh(rng): return breath(rng, 1.1, 900, 350, 2400, 1000, lambda u: np.sin(np.pi * u ** 0.6) ** 1.2) * 0.8
def sfx_wind_soft(rng): return breath(rng, 1.4, 300, 500, 900, 1400, lambda u: np.sin(np.pi * u) ** 2) * 0.5


def sfx_blow(rng):
    x = breath(rng, 1.15, 900, 700, 3800, 3000, lambda u: np.minimum(1, u * 20) * (1 - u ** 3))
    t = np.arange(len(x)) / SR
    return x * (0.75 + 0.25 * np.sin(2 * np.pi * 31 * t)) * 0.9  # the moustache flapping


def sfx_twinkle(rng):
    out = np.zeros(int(1.0 * SR))
    for i, m in enumerate([96, 103, 108]):
        c = celesta(midi(m), 0.7) * 0.5
        o = int(i * 0.06 * SR); out[o:o + len(c)] += c[:len(out) - o]
    return out


def sfx_clink(rng): return metal([1830, 4130, 6050], 0.6, rng, [0.25, 0.12, 0.07]) * 0.7


def sfx_ripple(rng):
    out = np.zeros(int(0.6 * SR))
    for k, o in enumerate([0.0, 0.12, 0.27]):
        n = int(0.08 * SR); b = np.sin(phase(glide(500 + k * 120, 1300 + k * 200, n))) * expdec(n, 0.025)
        i = int(o * SR); out[i:i + n] += b * (0.7 - k * 0.15)
    return out


def sfx_ding(rng):
    t = t_(1.8); n = len(t); f = 1046.5
    return (np.sin(2 * np.pi * f * t) + 0.5 * np.sin(2 * np.pi * f * 2.0 * t) * expdec(n, 0.5) + 0.25 * np.sin(2 * np.pi * f * 3.01 * t) * expdec(n, 0.25)) * expdec(n, 0.7) * 0.6


def sfx_slam(rng):
    x = metal([310, 760, 1290, 2050, 3300], 1.0, rng) * 0.9
    th = sfx_thud(rng) * 1.2; x[:len(th)] += th
    nz = lp(noise(int(0.25 * SR), rng), 4000) * expdec(int(0.25 * SR), 0.04); x[:len(nz)] += nz * 0.6
    return x


def sfx_fwomp(rng):
    n = int(1.0 * SR)
    return np.sin(phase(glide(140, 32, n))) * env(n, 0.01, 0.2, 0.6, 0.6) + lp(noise(n, rng), 250) * expdec(n, 0.25) * 0.6


def sfx_chuckle(rng):
    out = np.zeros(int(0.7 * SR))
    for i, m in enumerate([62, 60, 57]):
        x = reed(midi(m - 12), 0.1, 0, 1800) * 0.7
        o = int(i * 0.14 * SR); out[o:o + len(x)] += x
    return out


def sfx_yawn(rng):
    d = 1.3; t = t_(d); n = len(t)
    f0 = 150 * (1 + 0.25 * np.sin(np.pi * t / d)) * np.where(t > d * 0.6, 1 - 0.3 * (t - d * 0.6) / (d * 0.4), 1)
    src = saw(phase(f0)) * 0.5 + rng.normal(0, 0.6, n)
    v = bp(src, 650, 850) + 0.6 * bp(src, 1050, 1300) + 0.2 * bp(src, 2300, 2600)
    return v * np.sin(np.pi * np.linspace(0, 1, n)) ** 1.2 * 0.9


def sfx_purr(rng, dur=3.0):
    n = int(dur * SR); t = t_(dur)
    x = lp(noise(n, rng), 280) * (0.55 + 0.45 * np.sin(2 * np.pi * 24 * t)) * (0.6 + 0.4 * np.sin(2 * np.pi * 0.45 * t))
    return x * env(n, 0.3, 0.1, 1, 0.5) * 1.6


def sfx_snore(rng):
    d = 1.0; t = t_(d); n = len(t)
    x = bp(noise(n, rng), 180, 700) * (0.6 + 0.4 * np.sign(np.sin(2 * np.pi * 38 * t)))
    return lp(x, 900) * np.sin(np.pi * np.linspace(0, 1, n)) ** 2 * 0.8


def sfx_tweet(rng):
    out = np.zeros(int(0.5 * SR))
    for k in range(3):
        n = int(0.06 * SR); f0 = rng.uniform(2600, 3200)
        b = np.sin(phase(glide(f0, f0 * 1.45, n))) * np.sin(np.pi * np.linspace(0, 1, n))
        o = int(k * 0.09 * SR); out[o:o + n] += b * 0.6
    return out


def sfx_birds(rng, dur=4.0):
    out = np.zeros(int(dur * SR))
    for k in range(int(dur * 2.2)):
        b = sfx_tweet(rng) * rng.uniform(0.25, 0.6)
        o = int(rng.uniform(0, dur - 0.5) * SR); out[o:o + len(b)] += b
    return out


def sfx_choir(rng):
    x = choir([midi(m) for m in (60, 64, 67, 72, 76)], 2.0) * 1.0
    x[:int(0.6 * SR)] += norm(sfx_shimmer(rng), 0.4)[:int(0.6 * SR)]
    return x


def sfx_twitch(rng):
    n = int(0.12 * SR); t = t_(0.12)
    return np.sin(phase(1800 * (1 + 0.3 * np.sin(2 * np.pi * 60 * t)))) * expdec(n, 0.03) * 0.5


def sfx_iris(rng):
    n = int(0.8 * SR)
    return np.sin(phase(glide(900, 220, n))) * env(n, 0.01, 0.1, 0.7, 0.3) * 0.4


# ------------------------------------------------------------------ Episode 2: the flock, the night, the roof
VOW = {'aa': (730, 1090, 2440), 'eh': (530, 1840, 2480), 'oo': (300, 870, 2240), 'uh': (640, 1190, 2390), 'ee': (270, 2290, 3010), 'mm': (250, 900, 2200)}


def voice(rng, d, f0, vowel='aa', breath=0.25, trem=0.0, tdepth=0.45, a=0.03, r=0.12, bright=1.0):
    """A voiced cartoon sound: saw source along the pitch curve f0 (array or fn(u)), through vowel formants."""
    t = t_(d); n = len(t); u = np.linspace(0, 1, n)
    fr = f0(u) if callable(f0) else np.full(n, f0)
    src = saw(phase(fr)) * 0.7 + rng.normal(0, breath, n)
    F = VOW[vowel] if isinstance(vowel, str) else vowel
    y = sum(bp(src, f * 0.85, f * 1.15, 2) * g for f, g in zip(F, (1.0, 0.55 * bright, 0.22 * bright)))
    if trem: y *= (1 - tdepth) + tdepth * np.sin(2 * np.pi * trem * t)
    return y * env(n, a, 0.1, 0.85, r)


def bleat(rng, d, f0, f1, trem=24, vowel='eh', vib=0.03):
    return voice(rng, d, lambda u: (f0 + (f1 - f0) * u) * (1 + vib * np.sin(2 * np.pi * 6 * u * d)), vowel, 0.15, trem, 0.55, 0.04, d * 0.35)


def sfx_baa(rng): return bleat(rng, 0.8, 330, 285)
def sfx_baa_soft(rng): return lp(bleat(rng, 0.5, 300, 270, 20), 2200) * 0.7
def sfx_baa_low(rng): return bleat(rng, 0.9, 185, 160, 14, 'aa')
def sfx_baa_lamb(rng): return bleat(rng, 0.6, 540, 480, 30)


def sfx_baa_yawn(rng):
    d = 1.3
    x = voice(rng, d, lambda u: 290 + 120 * np.sin(np.pi * np.clip(u * 1.4, 0, 1)) - 80 * u, 'aa', 0.3, 18, 0.35, 0.08, 0.5)
    return x


def sfx_baa_laugh(rng):
    out = np.zeros(int(0.8 * SR))
    for i in range(4):
        x = bleat(rng, 0.15, 420 - i * 15, 380 - i * 15, 0, 'aa'); o = int(i * 0.17 * SR); out[o:o + len(x)] += x
    return out


def sfx_chuckle_sheep(rng):
    out = np.zeros(int(0.6 * SR))
    for i in range(3):
        x = bleat(rng, 0.13, 260 - i * 20, 240 - i * 20, 0, 'uh'); o = int(i * 0.16 * SR); out[o:o + len(x)] += x
    return out


def sfx_aww(rng):
    d = 1.4; out = np.zeros(int(d * SR) + SR // 2)
    for k in range(6):
        f = 300 + 70 * rng.random()
        x = voice(rng, d, lambda u, f=f: f * (1.15 - 0.3 * u), 'aa', 0.2, 0, 0, 0.15, 0.5) * (0.6 + 0.4 * rng.random())
        o = int(rng.random() * 0.12 * SR); out[o:o + len(x)] += x
    return out


def sfx_swoon(rng):
    x = slide_whistle(1300, 500, 0.7) * 0.6
    y = voice(rng, 0.9, lambda u: 420 - 150 * u, 'oo', 0.2, 0, 0, 0.05, 0.4)
    out = np.zeros(int(1.0 * SR)); out[:len(x)] += x; out[int(0.1 * SR):int(0.1 * SR) + len(y)] += y * 0.8
    return out


def sfx_meow(rng):
    return voice(rng, 0.55, lambda u: 520 + 260 * np.sin(np.pi * u) - 120 * u, (850, 1650, 3100), 0.1, 0, 0, 0.03, 0.15)


def sfx_oof(rng): return voice(rng, 0.28, lambda u: 210 - 70 * u, 'oo', 0.5, 0, 0, 0.005, 0.12) * 1.2
def sfx_groan(rng): return voice(rng, 1.1, lambda u: 125 - 25 * u + 6 * np.sin(2 * np.pi * 4 * u), 'uh', 0.3, 0, 0, 0.12, 0.4)
def sfx_hmm(rng): return lp(voice(rng, 0.75, lambda u: 140 + 30 * np.sin(np.pi * u * 1.5), 'mm', 0.1, 0, 0, 0.05, 0.2), 900) * 1.5
def sfx_yelp(rng): return voice(rng, 0.32, lambda u: 480 + 420 * np.sin(np.pi * u * 0.8), 'eh', 0.2, 0, 0, 0.01, 0.12)
def sfx_yell(rng): return voice(rng, 0.95, lambda u: 330 - 60 * u + 8 * np.sin(2 * np.pi * 5.5 * u), 'aa', 0.25, 0, 0, 0.03, 0.3, 1.3)
def sfx_strain(rng): return voice(rng, 1.1, lambda u: 150 + 40 * u + 10 * np.sin(2 * np.pi * 9 * u), 'eh', 0.7, 11, 0.3, 0.2, 0.2) * env(int(1.1 * SR), 0.6, 0.1, 1, 0.2)


def sfx_gasp(rng):
    n = int(0.4 * SR); x = bp(noise(n, rng), 700, 3500) * np.sin(np.pi * np.linspace(0, 1, n) ** 0.4) ** 2
    return x * 0.9


def sfx_sneeze(rng):
    n = int(0.45 * SR)
    burst = bp(noise(n, rng), 1500, 7000) * expdec(n, 0.08)
    v = voice(rng, 0.45, lambda u: 260 - 80 * u, 'oo', 0.4, 0, 0, 0.005, 0.2)
    return burst * 1.2 + v * 0.7


def sfx_gulp(rng):
    n = int(0.3 * SR)
    x = np.sin(phase(glide(380, 140, n))) * env(n, 0.005, 0.05, 0.7, 0.1)
    return x + lp(noise(n, rng), 600) * expdec(n, 0.03) * 0.3


def sfx_chew(rng):
    out = np.zeros(int(0.9 * SR))
    for i in range(4):
        n = int(0.1 * SR); x = bp(noise(n, rng), 700, 2600) * expdec(n, 0.025); o = int(i * 0.2 * SR); out[o:o + n] += x * (0.7 + 0.3 * rng.random())
    return out


def sfx_spit(rng):
    n = int(0.25 * SR)
    return np.pad(sfx_pop(rng), (0, n))[:n] * 0.6 + hp(noise(n, rng), 2000) * env(n, 0.01, 0.06, 0.3, 0.1) * 0.6


def sfx_rub(rng):
    d = 0.9; t = t_(d); n = len(t)
    return lp(noise(n, rng), 1200) * (0.5 + 0.5 * np.sin(2 * np.pi * 6 * t)) ** 2 * env(n, 0.05, 0.1, 1, 0.1) * 0.7


def sfx_boing(rng):
    d = 0.65; t = t_(d); n = len(t)
    fr = glide(140, 300, n) * (1 + 0.28 * np.sin(2 * np.pi * 13 * t) * np.exp(-t * 3))
    return (np.sin(phase(fr)) + 0.25 * np.sin(phase(fr * 2.01))) * expdec(n, 0.3)


def sfx_step_hoof(rng):
    n = int(0.09 * SR); t = t_(0.09)
    return (bp(noise(n, rng), 1400, 3200) * 0.6 + np.sin(2 * np.pi * 900 * t) * 0.5) * expdec(n, 0.012)


def sfx_patter(rng):
    out = np.zeros(int(1.4 * SR))
    for i in range(7):
        n = int(0.06 * SR); x = lp(noise(n, rng), 900) * expdec(n, 0.012); o = int(i * 0.19 * SR); out[o:o + n] += x
    return out


def sfx_tap(rng):
    n = int(0.08 * SR); return bp(noise(n, rng), 1200, 4000) * expdec(n, 0.01)


def sfx_clap(rng):
    n = int(0.15 * SR); return bp(noise(n, rng), 800, 3500) * expdec(n, 0.02) * 1.2


def sfx_applause(rng):
    d = 2.2; n = int(d * SR); out = np.zeros(n)
    for i in range(160):
        o = int(rng.random() * (n - SR // 4)); m = int(0.05 * SR)
        f = 900 + rng.random() * 2500
        out[o:o + m] += bp(noise(m, rng), f * 0.6, f * 1.4) * expdec(m, 0.01) * (0.4 + 0.6 * rng.random())
    return out * env(n, 0.15, 0.2, 1, 0.8)


def sfx_thump(rng):
    n = int(0.5 * SR)
    return np.sin(phase(glide(90, 38, n))) * expdec(n, 0.12) * 1.2 + lp(noise(n, rng), 400) * expdec(n, 0.05) * 0.6


def sfx_bonk(rng):
    n = int(0.3 * SR); t = t_(0.3); fr = glide(620, 420, n)
    return (np.sin(phase(fr)) + 0.4 * np.sin(phase(fr * 2.4))) * expdec(n, 0.06)


def sfx_clonk(rng): return metal([380, 1010, 1930], 0.45, rng, [0.12, 0.06, 0.04]) + np.pad(sfx_thud(rng), (0, SR))[:int(0.45 * SR)] * 0.4
def sfx_clunk(rng): return np.pad(sfx_thud(rng), (0, SR // 4)) * 0.8 + np.pad(sfx_bonk(rng), (0, int(0.3 * SR)))[:int(0.35 * SR) + SR // 4] * 0.5


def sfx_clatter(rng):
    out = np.zeros(int(0.9 * SR))
    for i in range(10):
        o = int((i * 0.07 + rng.random() * 0.04) * SR); x = sfx_tap(rng) * (1 - i * 0.07); out[o:o + len(x)] += x
    return out


def sfx_crash(rng):
    d = 1.3; n = int(d * SR)
    x = bp(noise(n, rng), 300, 6000) * expdec(n, 0.25)
    x[:int(0.5 * SR)] += sfx_thump(rng)[:int(0.5 * SR)]
    c = np.pad(sfx_clatter(rng), (int(0.25 * SR), n))[:n]
    return x + c * 0.8


def sfx_crash_pot(rng):
    d = 1.0; n = int(d * SR)
    x = metal([2100, 3400, 5200], d, rng, [0.08, 0.05, 0.03]) * 0.8 + hp(noise(n, rng), 2000) * expdec(n, 0.05)
    x += np.pad(sfx_clatter(rng), (int(0.12 * SR), n))[:n] * 0.6
    return x


def sfx_scrape(rng):
    d = 0.65; t = t_(d); n = len(t)
    return bp(noise(n, rng), 400, 1600) * (0.6 + 0.4 * np.sin(2 * np.pi * 31 * t)) * env(n, 0.05, 0.1, 0.8, 0.2)


def sfx_slide(rng):
    n = int(0.9 * SR); x = noise(n, rng); out = np.zeros(n); B = 256; zi = None
    for i in range(0, n, B):
        f = 1400 - 900 * i / n
        sos = signal.butter(2, [f * 0.6, f * 1.4], 'bandpass', fs=SR, output='sos')
        if zi is None: zi = np.zeros((sos.shape[0], 2))
        out[i:i + B], zi = signal.sosfilt(sos, x[i:i + B], zi=zi)
    return out * env(n, 0.03, 0.1, 0.8, 0.3) * 0.7


def sfx_scrabble(rng):
    out = np.zeros(int(0.9 * SR))
    for i in range(14):
        n = int(0.04 * SR); o = int((i * 0.06 + rng.random() * 0.02) * SR); out[o:o + n] += bp(noise(n, rng), 1500, 5000) * expdec(n, 0.012)
    return out


def sfx_snatch(rng):
    s = sfx_swish(rng); n = int(0.25 * SR); out = np.zeros(n)
    out[:min(n, len(s))] += s[:n] * 0.6; p = sfx_pop(rng); o = int(0.12 * SR); out[o:o + len(p)] += p[:n - o]
    return out


def sfx_slap(rng):
    n = int(0.25 * SR)
    return hp(noise(n, rng), 900) * expdec(n, 0.018) * 1.3 + np.sin(phase(glide(160, 70, n))) * expdec(n, 0.04) * 0.4


def sfx_pat_head(rng):
    out = np.zeros(int(0.6 * SR))
    for i in range(3):
        n = int(0.07 * SR); o = int(i * 0.16 * SR); out[o:o + n] += lp(noise(n, rng), 1100) * expdec(n, 0.015)
    return out


def sfx_poke(rng):
    n = int(0.14 * SR); return np.sin(phase(glide(650, 950, n))) * env(n, 0.005, 0.04, 0.5, 0.06)


def sfx_poof(rng):
    n = int(0.6 * SR)
    return lp(noise(n, rng), 1400) * env(n, 0.02, 0.15, 0.3, 0.3) + np.sin(phase(glide(220, 120, n))) * expdec(n, 0.1) * 0.3


def sfx_float(rng):
    d = 1.6; t = t_(d); n = len(t)
    x = np.sin(phase(glide(330, 660, n) * (1 + 0.01 * np.sin(2 * np.pi * 5 * t)))) * 0.35 * np.sin(np.pi * np.linspace(0, 1, n))
    out = x.copy()
    for i, mm in enumerate([79, 83, 86, 91]):
        c = celesta(midi(mm), 0.8) * 0.4; o = int(i * 0.25 * SR); out[o:o + len(c)] += c[:n - o]
    return out


def sfx_feather(rng):
    n = int(0.7 * SR); return hp(noise(n, rng), 3000) * np.sin(np.pi * np.linspace(0, 1, n)) ** 2 * 0.25


def sfx_climb(rng):
    out = np.zeros(int(1.2 * SR))
    for i in range(4):
        x = sfx_scrape(rng)[:int(0.2 * SR)] * 0.6; o = int(i * 0.28 * SR); out[o:o + len(x)] += x
        st = sfx_step(rng); out[o:o + len(st)] += st * 0.7
    return out


def sfx_catch(rng):
    n = int(0.25 * SR); return lp(noise(n, rng), 700) * expdec(n, 0.05) + np.sin(phase(glide(140, 80, n))) * expdec(n, 0.05) * 0.5


def sfx_tinkle(rng):
    out = np.zeros(int(1.0 * SR))
    for i, mm in enumerate([96, 91, 100]):
        c = celesta(midi(mm), 0.7) * 0.6; o = int(i * 0.09 * SR); out[o:o + len(c)] += c[:len(out) - o]
    return out


def sfx_tick(rng):
    n = int(0.05 * SR); t = t_(0.05)
    return (np.sin(2 * np.pi * 3200 * t) * 0.6 + bp(noise(n, rng), 2000, 6000) * 0.3) * expdec(n, 0.006)


def sfx_tock(rng):
    n = int(0.06 * SR); t = t_(0.06)
    return (np.sin(2 * np.pi * 2300 * t) * 0.6 + bp(noise(n, rng), 1500, 4000) * 0.3) * expdec(n, 0.008)


def sfx_alarm(rng):
    d = 0.8; t = t_(d); n = len(t)
    x = metal([2350, 3900, 5600], d, rng, [0.5, 0.3, 0.2]) * (0.5 + 0.5 * np.sign(np.sin(2 * np.pi * 24 * t)))
    return x * env(n, 0.005, 0.05, 1, 0.08)


def sfx_tada(rng):
    out = np.zeros(int(1.4 * SR))
    a = brass(midi(67), 0.14, 1.0); out[:len(a)] += a * 0.8
    o = int(0.2 * SR)
    for mm in (60, 64, 67, 72):
        b = brass(midi(mm), 1.0, 1.0); out[o:o + len(b)] += b * 0.4
    return out


def sfx_rev(rng):
    d = 1.0; t = t_(d); n = len(t)
    fr = glide(35, 95, n)
    return lp(saw(phase(fr)) * (0.6 + 0.4 * np.sign(np.sin(phase(fr * 0.5)))), 1200) * env(n, 0.05, 0.1, 0.9, 0.15) * 0.8


def sfx_zoom(rng):
    s = sfx_swish(rng) * 0.6; w = slide_whistle(500, 1400, 0.35) * 0.4
    out = np.zeros(max(len(s), len(w))); out[:len(s)] += s; out[:len(w)] += w
    return out


def sfx_sting_uhoh(rng):
    out = np.zeros(int(1.0 * SR))
    a = reed(midi(64), 0.22, 0, 1800); out[:len(a)] += a
    b = reed(midi(60), 0.5, 0.5, 1800); o = int(0.28 * SR); out[o:o + len(b)] += b
    return out


def sfx_sting_shock(rng):
    d = 0.9; n = int(d * SR)
    x = strings([midi(m) for m in (73, 74, 80)], d, 0.01, 16) * expdec(n, 0.4)
    return x + sum(brass(midi(m), d, 1.0) for m in (49, 55)) * 0.3 * expdec(n, 0.2)


def sfx_wobble(rng):
    d = 0.8; t = t_(d); n = len(t)
    fr = 210 * (1 + 0.18 * np.sin(2 * np.pi * 9 * t) * np.exp(-t * 2.5))
    return np.sin(phase(fr)) * expdec(n, 0.35) * 0.8


def sfx_squeeze(rng):
    n = int(0.35 * SR); u = np.linspace(0, 1, n)
    fr = 850 + 450 * np.sin(np.pi * u)
    ph = phase(fr); return (np.sin(ph) + 0.3 * np.sin(2 * ph)) * env(n, 0.02, 0.05, 0.7, 0.08) * 0.7


# ------------------------------------------------------------------ Episode 3: the attic of old things
def sfx_cough_cat(rng):
    out = np.zeros(int(0.8 * SR))
    for i in range(3):
        n = int(0.14 * SR); x = bp(noise(n, rng), 600, 3000) * env(n, 0.005, 0.04, 0.4, 0.06) + voice(rng, 0.14, 420 - i * 30, (850, 1650, 3100), 0.6) * 0.4
        o = int(i * 0.2 * SR); out[o:o + n] += x[:n]
    return out


def sfx_static(rng, dur=0.6):
    n = int(dur * SR); return lp(hp(noise(n, rng), 300), 7000) * env(n, 0.01, 0.05, 0.8, 0.05) * 0.5


def sfx_tv_on(rng):
    n = int(0.6 * SR); t = t_(0.6)
    thunk = lp(noise(n, rng), 400) * expdec(n, 0.03)
    whine = np.sin(2 * np.pi * 15600 * t) * 0.04 + np.sin(phase(glide(60, 120, n))) * expdec(n, 0.2) * 0.5
    return thunk + whine


def sfx_click(rng):
    n = int(0.05 * SR); t = t_(0.05)
    return (bp(noise(n, rng), 2000, 6000) * 0.6 + np.sin(2 * np.pi * 1800 * t) * 0.4) * expdec(n, 0.005)


def square(f, d, duty=0.5):
    t = t_(d); return np.sign(np.sin(2 * np.pi * f * t) - np.cos(np.pi * duty)) * env(len(t), 0.003, 0.02, 0.7, 0.02)


def sfx_chip_start(rng):
    out = np.zeros(int(0.8 * SR))
    for i, mm in enumerate([72, 76, 79, 84]):
        x = square(midi(mm), 0.09) * 0.5; o = int(i * 0.09 * SR); out[o:o + len(x)] += x
    x = square(midi(88), 0.3) * 0.5; o = int(0.36 * SR); out[o:o + len(x)] += x
    return out


def sfx_tape_wind(rng):
    d = 3.2; n = int(d * SR); out = np.zeros(n)
    tt = 0.0
    while tt < d - 0.05:  # clicks speeding up (the reel), then a whirr
        rate = 4 + 40 * (tt / d) ** 2
        x = sfx_click(rng) * 0.5; o = int(tt * SR); out[o:o + len(x)] += x[:n - o]
        tt += 1 / rate
    u = np.linspace(0, 1, n)
    out += lp(noise(n, rng), 1500) * u ** 2 * 0.25
    return out


def sfx_charge(rng):
    n = int(0.6 * SR); return np.sin(phase(glide(1500, 6000, n))) * env(n, 0.05, 0.1, 0.6, 0.05) * 0.25


def sfx_shutter(rng):
    out = np.zeros(int(0.35 * SR)); a = sfx_click(rng); out[:len(a)] += a
    b = lp(noise(int(0.08 * SR), rng), 2500) * expdec(int(0.08 * SR), 0.015); o = int(0.06 * SR); out[o:o + len(b)] += b
    return out * 1.3


def sfx_eject(rng):
    d = 0.7; t = t_(d); n = len(t)
    return (saw(phase(np.full(n, 140.0))) * 0.4 + bp(noise(n, rng), 800, 2500) * 0.3) * (0.7 + 0.3 * np.sin(2 * np.pi * 30 * t)) * env(n, 0.03, 0.05, 0.8, 0.08) * 0.6


def sfx_shake_paper(rng):
    d = 2.0; t = t_(d); n = len(t)
    return bp(noise(n, rng), 1500, 6000) * np.abs(np.sin(2 * np.pi * 6 * t)) ** 3 * env(n, 0.05, 0.1, 1, 0.2) * 0.8


def sfx_flicker(rng):
    d = 0.7; t = t_(d); n = len(t)
    return bp(noise(n, rng), 2000, 7000) * (np.sin(2 * np.pi * 17 * t) > 0.2) * 0.4 + np.sin(2 * np.pi * 100 * t) * 0.15 * (np.sin(2 * np.pi * 9 * t) > 0)


def sfx_fuse(rng):
    n = int(0.6 * SR)
    return np.pad(sfx_pop(rng), (0, n))[:n] * 1.2 + bp(noise(n, rng), 1000, 6000) * expdec(n, 0.08) * 0.8


def sfx_power_down(rng):
    d = 1.3; n = int(d * SR)
    return (saw(phase(glide(240, 30, n))) * 0.4 + np.sin(phase(glide(120, 20, n))) * 0.5) * env(n, 0.005, 0.1, 0.8, 0.4) * 0.8


def sfx_tablet_on(rng):
    out = np.zeros(int(0.9 * SR))
    for i, mm in enumerate([84, 91]):
        c = celesta(midi(mm), 0.7) * 0.5; o = int(i * 0.12 * SR); out[o:o + len(c)] += c[:len(out) - o]
    return out


SFX = {k[4:]: v for k, v in list(globals().items()) if k.startswith('sfx_')}
