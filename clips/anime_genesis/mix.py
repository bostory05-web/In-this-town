"""Sound for the Anime Genesis clip: an original anime-phonk track made in code (150 BPM, the drop as the game's
name lands) and the sound pack (clips/sfx.py), all ducked under the viewer's voice. -> build/anime_genesis/mix.wav (-13 LUFS)"""
import json, os, subprocess, sys
import numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt
H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(H, ".."))
import sfx
B = os.path.join(H, "../../build/anime_genesis"); TL = json.load(open(B + "/data/timeline.json")); SR = sfx.SR
N = int(TL["dur"] * SR); BT = 60 / TL["bpm"]; END = TL["end"]; DROP = TL["drop"]; rng = np.random.default_rng(5)
F = lambda x, k, f, o=2: sosfilt(butter(o, f, k, fs=SR, output="sos"), x)
T = lambda d: np.arange(int(d * SR)) / SR
def put(b, x, t, g=1.0):
    i = int(round(t * SR))
    if i < 0: x = x[-i:]; i = 0
    if i < len(b): x = x[:len(b) - i]; b[i:i + len(x)] += x * g
mid = lambda n: 440 * 2 ** ((n - 69) / 12)
def saw(f, d, det=0.0):
    t = T(d); return 2 * ((f * (1 + det) * t + rng.random()) % 1) - 1
def fade(x, a=0.004, r=0.03):
    n = len(x); return x * np.minimum(1, np.minimum(np.arange(n) / (a * SR), (n - np.arange(n)) / (r * SR)))
def kick():
    t = T(0.32); return np.tanh(3 * np.sin(2 * np.pi * np.cumsum(47 + 170 * np.exp(-t * 38)) / SR) * np.exp(-t / 0.13))
def clap():
    t = T(0.25); return F(rng.standard_normal(len(t)), "bandpass", [900, 5200]) * (np.exp(-t / 0.09) + 0.6 * np.exp(-((t - 0.012) / 0.004) ** 2))
def hat(o): t = T(0.18 if o else 0.05); return F(rng.standard_normal(len(t)), "highpass", 8000) * np.exp(-t / (0.06 if o else 0.013))
def bass(n, d):
    t = T(d); f = mid(n); return fade(np.tanh(2.5 * (np.sin(2 * np.pi * f * t) + 0.35 * F(saw(f, d), "lowpass", 700))))
def pad(ns, d, cut): return fade(F(sum(saw(mid(n), d, x) for n in ns for x in (-.006, 0, .006)), "lowpass", cut), 0.01, 0.05) / (3 * len(ns))
def lead(n, d):
    t = T(d); f = mid(n) * (1 + 0.004 * np.sin(2 * np.pi * 6 * t) * np.minimum(1, t / 0.15))
    ph = np.cumsum(f) / SR; x = np.sign(np.sin(2 * np.pi * ph)) * 0.5 + (2 * (ph * 1.004 % 1) - 1) * 0.5 + (2 * (ph * .996 % 1) - 1) * 0.5
    return fade(F(x, "lowpass", 5200) * (0.35 + 0.65 * np.exp(-t / 0.2)), 0.003, 0.03)
# F minor: Db Eb Fm Cm | one bar each
CH = [([61, 65, 68], 37), ([63, 67, 70], 39), ([65, 68, 72], 41), ([60, 63, 67], 36)]
MEL = [[(0, 80, 1), (1, 77, .5), (1.5, 80, .5), (2, 84, 1), (3, 82, .5), (3.5, 80, .5)], [(0, 82, 1), (1, 79, .5), (1.5, 82, .5), (2, 87, 1), (3, 84, 1)],
       [(0, 84, 1.5), (1.5, 80, .5), (2, 77, 1), (3, 80, .5), (3.5, 82, .5)], [(0, 79, 1), (1, 80, .5), (1.5, 79, .5), (2, 75, 1), (3, 72, 1)]]
mus = np.zeros(N + SR); drm = np.zeros(N + SR); sc = np.ones(N + SR)
nb = int(np.ceil((TL["dur"] - DROP) / (4 * BT))) + 2
for b in range(nb):
    t0 = DROP + (b - 2) * 4 * BT; ns, r = CH[(b - 2) % 4]; intro = t0 < DROP - .01; end = t0 >= END - .01
    put(mus, pad(ns, 4 * BT, 900 + 900 * b if intro else 4200), t0, 0.55 if intro else 0.75)
    for st, n, d in MEL[(b - 2) % 4]: put(mus, lead(n - (12 if intro else 0), d * BT), t0 + st * BT, 0.16 if intro else 0.3)
    if intro:
        for k in range(4):
            if b == 0 or k < 3: put(drm, kick(), t0 + k * BT, 0.35)
        for k in range(8): put(drm, hat(False), t0 + k * BT / 2, 0.12)
        continue
    for k in range(8): put(mus, bass(r + (12 if k in (3, 6) else 0), BT / 2 * .95), t0 + k * BT / 2, 0.5)
    for k in range(4):
        put(drm, kick(), t0 + k * BT, 0.95); i = int((t0 + k * BT) * SR); d = 1 - 0.75 * np.exp(-T(BT) / 0.11); sc[i:i + len(d)] = d[:max(0, len(sc) - i)]
        if k % 2: put(drm, clap(), t0 + k * BT, 0.55)
        put(drm, hat(True), t0 + (k + .5) * BT, 0.3)
        for q in (0, .25, .75): put(drm, hat(False), t0 + (k + q) * BT, 0.2)
for k in range(8): put(drm, clap(), DROP - .8 + k * .1 if k < 6 else DROP - .2 + (k - 6) * .05, 0.12 + 0.04 * k)   # snare roll into the drop
mus = np.tanh(mus * 1.1)[:N] * sc[:N]; drm = np.tanh(drm * 1.1)[:N]
gap = np.ones(N); gap[int((DROP - .1) * SR):int(DROP * SR)] = 0.15; gap[:int((DROP - .1) * SR)] = 1.9; mus *= gap; drm *= gap                          # a breath before the drop
S = {k: f().astype(float) for k, f in sfx.ALL.items()}; fx = np.zeros(N)
SH = TL["shots"]; W = TL["words"]
for i, s in enumerate(SH[1:], 1):
    f = s["fx"]; t = s["t0"]
    put(fx, S["whoosh" if i % 2 else "swoosh_down"], t - .24, .4)
    if "slash" in f: put(fx, S["shing"], t - .01, .4); put(fx, S["hit"], t, .4)
    elif "flash" in f: put(fx, S["hit"], t, .45); put(fx, S["boom"], t, .4)
put(fx, S["boom"], 0, .5); put(fx, sfx.riser(1.4).astype(float), DROP - 1.45, .35); put(fx, S["shing"], DROP, .35)
for c in TL["caps"]:
    for w in c["words"]:
        if w["hot"]: put(fx, S["pop"], w["t"], .35)
hot = lambda li, k: W[li][k]["s"]
put(fx, S["boom"], hot(0, 8), .6); put(fx, S["rush"], SH[2]["t0"] + .2, .45); put(fx, S["boom"], hot(1, 13), .55)
for k in range(9): put(fx, S["click"], SH[5]["t0"] + k * .13, .35)                                                   # the spin ticks
put(fx, S["ding"], hot(3, 10), .35); put(fx, S["ding"], hot(4, 5), .35); put(fx, S["boom"], hot(5, 5) - .12, .22); put(fx, S["shing"], hot(6, 2), .35)
for k in range(13): put(fx, S["click"], END + .3 + k * .054, .3)
put(fx, S["click"], END + 1.75, .7); put(fx, S["ding"], END + 1.8, .45)
v, _ = sf.read(B + "/vo/vo.wav"); vo = np.zeros(N); vo[:len(v)] = v[:N]
rms = lambda x, w: np.sqrt(np.convolve(x ** 2, np.ones(w) / w, "same"))
vo /= np.percentile(rms(vo, 4800), 90); vo = np.tanh(vo * .19 * .9) / .9                                                # steady speech level
talk = np.convolve(np.clip(rms(vo, 4800) / .03, 0, 1), np.hanning(7200) / np.hanning(7200).sum(), "same")              # 0..1 while speaking
bed = mus * .5 + drm * .5; g = 10 ** (-(3 + 9 * talk) / 20); e = 10 ** (-5 * talk / 20)
bed = bed * g * .75; fxs = fx * .8 * e
m = vo * 1.25 + bed + fxs; m[-int(.25 * SR):] *= np.linspace(1, 0, int(.25 * SR))
sf.write(B + "/raw.wav", (m / np.abs(m).max() * .9).astype(np.float32), SR)
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", B + "/raw.wav", "-af", "acompressor=threshold=-16dB:ratio=2:attack=8:release=120,loudnorm=I=-13:TP=-1.2:LRA=7,alimiter=limit=0.75:level=0:attack=2:release=40", "-ar", "48000", B + "/mix.wav"], check=True)
for l in TL["lines"]:
    q = lambda x: 20 * np.log10(np.sqrt(np.mean(x[int(l["start"] * SR):int(l["end"] * SR)] ** 2)) + 1e-9)
    print(l["i"], "voice %.1f  music %.1f  effects %.1f dB" % (q(vo * 1.25), q(bed), q(fxs)))
