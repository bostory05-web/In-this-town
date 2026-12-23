"""The sound of the "In this town..." Shorts after One Shadow: the shared tools. An episode is audio/ep<name>_audio.py: it imports everything from here, writes
score(m, P) (music; P = piano and strings with a little warm air) and fx(a) (one effect for everything that moves, put(a, sound, time, gain)), and calls main(score, fx).
Gains of put(): .10 far, .2 near, .35 important, .6-1.0 a hit in its own gap. Nothing panned, no swells, one steady quiet bed per place.
Usage: EP=knock cbenv/python audio/epknock_audio.py [--demo]"""
import os, subprocess, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from scipy import signal
from epshadow_audio import *
from epshadow_audio import B, rng, Bus, SR, DUR, CFG, BUILD
import epshadow_audio as _E
from ep15_audio import rain_bed
from ep9_audio import still_wind
from ep5_audio import heartbeat, crunch, flame

def bedx(a, x, t0, gain, f=.35):  # a steady bed: the same loudness from start to end
    n = len(x); d = n / SR; f = min(f, d / 4); a.add(norm(x) * env(n, [(0, 0), (f, 1), (d - f, 1), (d, 0)]), t0, gain)
def rain(a, t0, t1, gain, inside=False, f=.12):  # steady rain; from inside the house it is dull and far
    x = np.asarray(rain_bed(t1 - t0), float); x = x.mean(0) if x.ndim > 1 else x; bedx(a, lp(x, 900) if inside else x, t0, gain, f)
def cut(a, t, fade=.05):  # everything on this bus stops dead
    i, f = int(t * SR), int(fade * SR); a.x[:, i - f:i] *= np.linspace(1, 0, f); a.x[:, i:] = 0
def doorknock(big=1.0, f=150):  # knuckles on a wooden front door: a hollow body with a hard front
    n = int(.32 * SR); t = t_axis(n); return flat(lay(thump(f, .22) * 1.2, np.sin(2 * np.pi * f * 2.35 * t) * np.exp(-t * 34) * .7, bp(noise(int(.03 * SR)), 900, 4200) * np.exp(-t_axis(int(.03 * SR)) * 140) * .6), 1.2 + big)
def slam(size=1.0):  # a heavy door falling shut, the frame and the panes answer
    return flat(lay(thump(62, .55) * 1.7 * size, thump(128, .25), bp(noise(int(.25 * SR)), 250, 2600) * np.exp(-t_axis(int(.25 * SR)) * 26), (rattle(5, .3, 700, 1700) * .22, .05)), 2.2)
def clack(f=1250): return flat(lay(knock(f), (knock(f * .62) * .9, .045), (thump(210, .1) * .5, .045)), 1.6)  # a bolt turning home
def handle(k=6, dur=.6): return lay(*[(knock(1500 + 900 * rng.random()) * (.6 + .4 * rng.random()), dur * i / k + .02 * rng.random()) for i in range(k)])
def growl(dur=1.1, f=92):  # a small dog, deep in the throat
    n = int(dur * SR); t = t_axis(n); s = signal.sawtooth(2 * np.pi * np.cumsum(f * (1 + .1 * noise1(t * 14))) / SR) * (.6 + .4 * signal.sawtooth(2 * np.pi * 27 * t, .5)); return flat((bp(s, 180, 900) + bp(s, 1200, 2300) * .35 + bp(noise(n), 300, 1500) * .12) * env(n, [(0, 0), (.15, .7), (dur * .7, 1), (dur, 0)]), 1.6)
def whine(dur=.55, f=760): n = int(dur * SR); t = t_axis(n); return np.sin(2 * np.pi * np.cumsum(np.interp(t, (0, dur * .3, dur), (f * .8, f * 1.25, f * .7)) * (1 + .012 * np.sin(2 * np.pi * 7 * t))) / SR) * env(n, [(0, 0), (.08, 1), (dur * .7, .7), (dur, 0)])
def sob(dur=.5, f=300):  # a breath that breaks
    n = int(dur * SR); t = t_axis(n); g = np.abs(np.sin(2 * np.pi * 5.2 * t)) ** .6; return (bp(noise(n), 700, 3200) * .8 + bp(signal.sawtooth(2 * np.pi * np.cumsum(np.interp(t, (0, dur), (f * 1.15, f * .8))) / SR), 500, 1500) * .35) * g * env(n, [(0, 0), (.05, 1), (dur, 0)])
def ticks(a, t0, t1, gain, every=.5):  # the clock on the wall
    t, i = t0, 0
    while t < t1: put(a, wood(1500 if i % 2 else 1250), t, gain); t += every; i += 1
def bubble(a, t0, t1, gain):  # a pot simmering
    t = t0
    while t < t1: put(a, pop(260 + 260 * rng.random()), t, gain * (.5 + .5 * rng.random())); t += .07 + .1 * rng.random()
def scratch(dur=.22): n = int(dur * SR); return bp(noise(n), 2400, 7200) * np.hanning(n) * (.6 + .4 * np.sin(2 * np.pi * 38 * t_axis(n)))  # a crayon on paper
def spoon(): return lay(bell(hz(93), .5) * .5, knock(2100) * .6)
def thunder_(near=1.0): x = np.asarray(B.thunder(1.0 / near), float); return flat(x.mean(0) if x.ndim > 1 else x, 1.6)
def drip(f=1500): n = int(.07 * SR); t = t_axis(n); return np.sin(2 * np.pi * np.cumsum(f * (1 + 5 * t)) / SR) * np.exp(-t * 70)
def ring(k=2, f=(1180, 1460)):  # an old telephone: two small bells hit by a hammer, twenty times a second
    n = int(.9 * SR); t = t_axis(n); h = .45 + .55 * (signal.square(2 * np.pi * 21 * t) > 0); x = sum(np.sin(2 * np.pi * q * t) + .4 * np.sin(2 * np.pi * q * 2.71 * t) + .2 * np.sin(2 * np.pi * q * 4.1 * t) for q in f) * lp(h, 160) * env(n, [(0, 0), (.01, 1), (.62, 1), (.9, 0)]); return x
def tick_(f=1500): return wood(f)
def fade_out(a, t0, t1): i, j = int(t0 * SR), min(int(t1 * SR), a.x.shape[1]); a.x[:, i:j] *= np.linspace(1, 0, j - i); a.x[:, j:] = 0

def motor(d, f0, f1):  # an old engine: a growl whose turns climb or fall
    n = int(d * SR); t = t_axis(n); ph = 2 * np.pi * np.cumsum(np.interp(t, (0, d), (f0, f1))) / SR; x = lp(signal.sawtooth(ph) + .7 * signal.sawtooth(ph * 2.01) + .5 * signal.square(ph * .5), 520) + lp(noise(n), 300) * .5; return x * np.minimum(1, np.minimum(t / .06, (d - t) / .16).clip(0))
def squeal(d): n = int(d * SR); t = t_axis(n); return bp(np.sin(2 * np.pi * np.cumsum(np.interp(t, (0, d), (1900, 1450)) * (1 + .01 * np.sin(2 * np.pi * 31 * t))) / SR) + noise(n) * .5, 1200, 2600) * np.hanning(n)
def hiss(d): n = int(d * SR); return bp(noise(n), 2500, 8000) * env(n, [(0, 0), (.02, 1), (.2, .5), (d, 0)])
def splash_(): n = int(.9 * SR); return flat(lay(bp(noise(n), 700, 6500) * env(n, [(0, 0), (.02, 1), (.25, .45), (.9, 0)]), lp(noise(n), 500) * env(n, [(0, 0), (.01, 1), (.15, .2), (.9, 0)]) * 1.2), 1.4)
def horn_(): n = int(.5 * SR); t = t_axis(n); return lp(signal.sawtooth(2 * np.pi * 349 * t) + signal.sawtooth(2 * np.pi * 440 * t), 1800) * env(n, [(0, 0), (.03, 1), (.4, .9), (.5, 0)])
def gulp_(): n = int(.16 * SR); t = t_axis(n); return np.sin(2 * np.pi * np.cumsum(np.interp(t, (0, .06, .16), (190, 420, 150))) / SR) * np.hanning(n)
def hum_(d, f0, f1): n = int(d * SR); t = t_axis(n); return lp(signal.sawtooth(2 * np.pi * np.cumsum(np.interp(t, (0, d), (f0, f1))) / SR), 700) * np.hanning(n)
def sigh_(): n = int(.8 * SR); return bp(noise(n), 400, 1700) * env(n, [(0, 0), (.12, 1), (.8, 0)])
def gasp_(): n = int(.38 * SR); return bp(noise(n), 900, 3800) * env(n, [(0, 0), (.3, 1), (.38, 0)])
def whisper_(d): n = int(d * SR); x = bp(noise(n), 1800, 6000); return x * (.35 + .65 * np.abs(lp(noise(n), 7)) / (np.abs(lp(noise(n), 7)).max() + 1e-9) * 1.4) * env(n, [(0, 0), (.05, 1), (max(.06, d - .1), 1), (d, 0)])
def chalk_(d): n = int(d * SR); t = t_axis(n); return bp(noise(n), 1500, 5200) * np.hanning(n) * (.55 + .45 * np.sin(2 * np.pi * 47 * t)) + np.sin(2 * np.pi * 2350 * t) * np.hanning(n) * .03
def poof_(): n = int(.5 * SR); return flat(lay(bp(noise(n), 250, 2400) * env(n, [(0, 0), (.015, 1), (.14, .4), (.5, 0)]), thump(120, .16) * .6), 1.4)
def crunch_(): return flat(lay(*[(knock(1500 + 1500 * rng.random()) * rng.random(), .16 * rng.random()) for _ in range(9)]), 1.5)
def giggle(k=1.0):  # a child's laugh, no words
    out = np.zeros(int(.75 * SR))
    for i in range(5):
        d = .075; n = int(d * SR); t = t_axis(n); f = (520 - 32 * i) * k; s = signal.sawtooth(2 * np.pi * np.cumsum(f * (1 + .18 * np.sin(np.pi * t / d))) / SR); x = (bp(s, 700, 1500) + bp(s, 2300, 3300) * .4 + bp(noise(n), 900, 4000) * .15) * np.hanning(n); j = int(i * .125 * SR); out[j:j + n] += x * (1 - .12 * i)
    return out
def crack_(): return flat(lay(crack(.25) * .8, knock(1500), (rattle(5, .25, 1800, 3400) * .35, .03)), 1.5)  # a cookie in two
def still_(d): x = np.asarray(still_wind(d), float); return x.mean(0) if x.ndim > 1 else x
def heart(): return lay(thump(56, .28), (thump(52, .24) * .7, .17))
def breath(): n = int(.9 * SR); return bp(noise(n), 300, 1300) * np.hanning(n)

def main(score, fx, music=.9, margin=11.0):
    m, P, a = Bus(), Bus(), Bus(); score(m, P); fx(a); mus = m.x + wet(P.x, reverb_ir(1.5, 0.012, 4200), 0.16); amb = a.x
    if '--demo' in sys.argv: write(os.path.join(BUILD, 'demo.wav'), np.tanh(mus + amb)); return
    vo, act = voices(); sm = B.sidechain(mus * music * (1 - 0.25 * act), vo, act, margin_db=margin); sf = under(amb * float(os.environ.get('FXG', 1.0)), vo, 4.5); sc = sm + sf; mix = np.tanh((vo + sc) * 1.1) / 1.1; f = int(0.25 * SR); mix[:, -f:] *= np.linspace(1, 0, f)
    raw, final = os.path.join(BUILD, 'soundtrack_raw.wav'), os.path.join(BUILD, 'soundtrack.wav'); write(raw, mix); write(os.path.join(BUILD, 'fx_only.wav'), sf); write(os.path.join(BUILD, 'music_only.wav'), sm)
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', raw, '-af', 'loudnorm=I=-14:TP=-1.5:LRA=11', '-ar', str(SR), final], check=True)
    db = lambda s: 20 * np.log10(np.sqrt((s ** 2).mean()) + 1e-9); L = [(db(vo[:, int(l['at'] * SR):int((l['at'] + min(1.5, l['dur'])) * SR)]) - db(sc[:, int(l['at'] * SR):int((l['at'] + min(1.5, l['dur'])) * SR)]), l['id']) for l in CFG['lines']]
    print('wrote', final, f'{mix.shape[1] / SR:.2f}s | weakest voice over music and effects: ' + ', '.join(f'{i} {d:.1f} dB' for d, i in sorted(L)[:4]))
    r = np.sqrt((mix ** 2).mean(0)); print('level per second (dB):', ' '.join(f'{20 * np.log10(np.sqrt((r[i:i + SR] ** 2).mean()) + 1e-9):.0f}' for i in range(0, len(r) - SR // 2, SR)))
