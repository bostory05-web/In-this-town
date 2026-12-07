#!/usr/bin/env python3
"""LOST LEGENDS cartoon style test (10 s) soundtrack.
Voices (build/epst/aud, made from build/epst/aud/lines.json): the narrator is Kokoro am_fenrir at speed 1.3,
lifted 2 semitones with formants kept (quick, bright, storyteller); the bosun is Kokoro am_echo at 0.95, lifted
9 semitones with the formants moved too (thin and funny). Dry and close, centred.
Music: a bouncy comic oom-pah in G (tuba-ish bass, off-beat plucks, a staccato marimba tune) that stops dead
for the bosun's shout and comes back faster for the scrubbing; a slide whistle and a thud when Finn tips over.
Usage: EP=st python3 audio/epst_audio.py  ->  build/epst/soundtrack.wav"""
import json, os, subprocess, sys, wave
os.environ['EP'] = 'st'
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
import build_audio as B
from build_audio import SR, N, CFG, BUILD, Bus, rng, t_axis, lp, hp, bp, noise, pink, env, saw_voice, thump, gull, whoosh, calm_sea

AUD = os.path.join(BUILD, 'aud')
LINES = {L['id']: L for L in CFG['lines']}
hz = lambda n: 440.0 * 2 ** ((n - 69) / 12)


def read48(p):
    w = wave.open(p); n = w.getnframes(); ch = w.getnchannels(); sw = w.getsampwidth()
    raw = w.readframes(n); w.close()
    if sw == 2: x = np.frombuffer(raw, np.int16).astype(np.float64) / 32768
    else: x = np.frombuffer(raw, np.int32).astype(np.float64) / 2147483648
    x = x.reshape(-1, ch).mean(axis=1)
    assert w.getframerate() == SR, p
    return x


def pluck(f, dur=0.5, bright=2400, decay=9.0):
    n = int(dur * SR); t = t_axis(n)
    return lp(saw_voice(f, n, vib=0.0), bright) * np.exp(-t * decay) * np.clip(t / 0.002, 0, 1)


def tuba(f, dur=0.32):  # a short round brass-ish bass note
    n = int(dur * SR); t = t_axis(n)
    x = np.sin(2 * np.pi * f * t) + 0.5 * np.sin(4 * np.pi * f * t) + 0.25 * np.sin(6 * np.pi * f * t) + 0.1 * np.sin(8 * np.pi * f * t)
    return lp(x, 700) * env(n, [(0, 0), (0.015, 1), (dur * 0.6, 0.7), (dur, 0)])


def marimba(f, dur=0.35):
    n = int(dur * SR); t = t_axis(n)
    x = np.sin(2 * np.pi * f * t) * np.exp(-t * 11) + 0.25 * np.sin(2 * np.pi * f * 3.93 * t) * np.exp(-t * 40) + 0.08 * np.sin(2 * np.pi * f * 9.2 * t) * np.exp(-t * 80)
    return x * np.clip(t / 0.001, 0, 1)


def hat(dur=0.05):
    n = int(dur * SR); t = t_axis(n); return hp(noise(n), 7000) * np.exp(-t * 90)


def snare(dur=0.18):
    n = int(dur * SR); t = t_axis(n)
    return bp(noise(n), 1500, 7000) * np.exp(-t * 28) * 0.7 + np.sin(2 * np.pi * 190 * t) * np.exp(-t * 40) * 0.6


CHORDS = {'G': (43, [55, 59, 62]), 'C': (36, [55, 60, 64]), 'D': (38, [57, 62, 66]), 'Em': (40, [55, 59, 64])}
TUNE = [67, None, 71, 74, 71, None, 67, None, 72, None, 76, 79, 76, None, 72, None, 74, None, 78, 81, 78, 76, 74, 71, 67, 71, 74, 79, None, 74, 67, None]


def oompah(m, t0, t1, beat, prog, gain=1.0, tune=True):
    k, t = 0, t0
    while t < t1 - 0.05:
        bass, ch = CHORDS[prog[(k // 4) % len(prog)]]
        if k % 2 == 0: m.add(tuba(hz(bass + (7 if k % 4 == 2 else 0)), beat * 0.8), t, 0.34 * gain)
        else:
            for i, nn in enumerate(ch): m.add(pluck(hz(nn), beat * 0.9, 2600, 14), t, 0.06 * gain, pan=-0.3 + 0.3 * i)
            m.add(snare(), t, 0.05 * gain)
        m.add(hat(), t, 0.05 * gain, pan=0.3); m.add(hat(), t + beat / 2, 0.03 * gain, pan=0.3)
        if tune:
            for h in range(2):
                nn = TUNE[(2 * k + h) % len(TUNE)]
                if nn: m.add(marimba(hz(nn)), t + h * beat / 2, 0.11 * gain, pan=0.15)
        t += beat; k += 1


def slide_whistle(dur=0.55, f0=1900, f1=420):
    n = int(dur * SR); t = t_axis(n)
    f = f0 * (f1 / f0) ** (t / dur) * (1 + 0.012 * np.sin(2 * np.pi * 7 * t))
    ph = 2 * np.pi * np.cumsum(f) / SR
    return (np.sin(ph) + 0.05 * noise(n)) * env(n, [(0, 0), (0.03, 1), (dur * 0.8, 0.9), (dur, 0)])


def scrape(dur=0.2):
    n = int(dur * SR); t = t_axis(n)
    return bp(noise(n), 500, 3800) * np.sin(np.pi * t / dur) ** 1.2 * (0.7 + 0.3 * rng.random(n // 150 + 1).repeat(150)[:n])


def step():
    n = int(0.16 * SR); t = t_axis(n)
    return thump(140, 0.16) * 0.8 + bp(noise(n), 700, 3500) * np.exp(-t * 70) * 0.25


def slosh(dur=0.35):
    n = int(dur * SR); t = t_axis(n)
    return bp(noise(n), 300, 1400) * np.sin(np.pi * t / dur) ** 2 * (0.6 + 0.4 * np.sin(2 * np.pi * 9 * t))


def pop():
    n = int(0.04 * SR); t = t_axis(n); f = np.interp(t, [0, 0.04], [900, 2400])
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 120)


def music():
    m = Bus(); beat = 60 / 140
    oompah(m, 0.0, 4.36, beat, ['G', 'C', 'D', 'G'])
    m.add(slide_whistle(0.22, 700, 1500), 4.24, 0.05)  # a quick rising "huh?" into the shout
    oompah(m, 6.3, 9.38, 60 / 160, ['G', 'Em', 'C', 'D'], 0.95)
    m.add(slide_whistle(0.6), 9.36, 0.07)
    return m.x


def fx():
    a = Bus()
    a.add(calm_sea(0, 10, 1.0), 0, 0.9); a.add(gull(0.5), 0.5, 0.03, pan=-0.4); a.add(gull(0.45), 1.0, 0.02, pan=0.5)
    for c in (1.25, 4.3, 6.3, 8.15): a.add(whoosh(0.35, 400, 4000), c - 0.3, 0.035)
    # Finn's steps and the water slopping in his buckets (a step at every half stride)
    t = 1.25 + 0.06
    while t < 4.3: a.add(step(), t, 0.16, pan=-0.1); a.add(slosh(), t + 0.05, 0.05, pan=0.1); t += np.pi / 6.2
    # the bosun's point and his "AGAIN!"
    a.add(whoosh(0.25, 600, 3000), 4.78, 0.05); a.add(thump(90, 0.4), 5.68, 0.35); a.add(snare(0.3), 5.68, 0.1)
    # the brick on the planks, both ways, 2.3 times a second; soap bubbles popping; the bosun's tapping foot
    t = 6.3
    while t < 8.15: a.add(scrape(0.2), t, 0.09, pan=-0.15); t += 1 / 4.6
    for i in range(7): a.add(pop(), 6.5 + i * 0.23 + 0.05 * np.sin(i), 0.03, pan=-0.2 + 0.05 * i)
    t = 6.3
    while t < 8.15: a.add(thump(260, 0.08), t, 0.05, pan=0.35); t += 2 * np.pi / 11
    a.add(thump(70, 0.5), 9.92, 0.5)  # he tips over
    return a.x


def voices():
    v, act = Bus(), np.zeros(N)
    for L in CFG['lines']:
        x = read48(os.path.join(AUD, L['id'] + '.wav')); x = x / (np.sqrt((x ** 2).mean()) + 1e-9) * 0.09
        v.add(x, L['at'], 1.6 if L['id'] == 'p1' else 1.0)
        i = int(L['at'] * SR); act[i:i + len(x)] = 1
    return v.x, act


def write(path, x):
    pcm = (np.clip(x.T, -1, 1) * 32767).astype(np.int16)
    w = wave.open(path, 'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes()); w.close()


if __name__ == '__main__':
    vo, act = voices(); mus = music(); amb = fx()
    bed = mus * 0.5 + amb
    mix = vo + B.sidechain(bed, vo, act, margin_db=9, win=0.15)
    mix = np.tanh(mix * 1.1) / 1.1
    f = int(0.08 * SR); mix[:, -f:] *= np.linspace(1, 0, f)
    raw = os.path.join(BUILD, 'soundtrack_raw.wav'); write(raw, mix)
    final = os.path.join(BUILD, 'soundtrack.wav')
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', raw, '-af', 'loudnorm=I=-14:TP=-1.5:LRA=11', '-ar', str(SR), final], check=True)
    print('wrote', final)
