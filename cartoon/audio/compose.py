"""Score for the cartoon: each music section kind from the episode's MUSIC plan becomes a few bars for the
synth orchestra (synth.py). Returns events: (start_seconds, mono_array, pan, gain).
Silence between sections is deliberate: cartoon comedy lives in the pauses."""
import numpy as np
from synth import SR, midi, pluck, celesta, reed, brass, strings, timp, env

N = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}


def m(name):
    """'F#4' -> midi number."""
    n = N[name[0]]; i = 1
    while i < len(name) and name[i] in '#b':
        n += 1 if name[i] == '#' else -1; i += 1
    return n + 12 * (int(name[i:]) + 1)


def seq(t0, bpm, notes, fn, pan=0.0, gain=1.0, t_end=None):
    """notes: [(beat, 'A4', beats), ...] -> events with fn(freq, seconds)."""
    b = 60.0 / bpm; ev = []
    for beat, nm, dur in notes:
        s = t0 + beat * b
        if t_end is not None and s >= t_end: continue
        d = dur * b
        if t_end is not None: d = min(d, t_end - s + 0.02)
        ev.append((s, fn(midi(m(nm)), max(0.05, d)), pan, gain))
    return ev


def cut(ev, t1, fade=0.04):
    """Hard stop at t1 with a tiny fade (a cartoon 'record stop')."""
    out = []
    for s, x, p, g in ev:
        if s >= t1: continue
        n = int((t1 - s) * SR)
        if n < len(x):
            x = x[:n].copy(); f = min(len(x), int(fade * SR)); x[-f:] *= np.linspace(1, 0, f)
        out.append((s, x, p, g))
    return out


def sec_night(t0, t1):
    ev = seq(t0, 120, [(0, 'F5', 1), (0.5, 'A5', 1), (1, 'C6', 1), (1.5, 'A5', 1)], lambda f, d: celesta(f, 1.4), 0.1, 0.5)
    ev.append((t0, strings([midi(m(x)) for x in ('F3', 'C4', 'A4')], 1.4, 0.3), 0, 0.18))
    return cut(ev, t1, 0.03)


def sec_grumpy(t0, t1):
    bpm = 132
    phrase = [(0, 'D3', .5), (1, 'F3', .5), (1.5, 'E3', .5), (2, 'D3', .5), (3, 'A2', .9),
              (4, 'Bb2', .5), (5, 'A2', .5), (5.5, 'G2', .5), (6, 'A2', 1.2),
              (8, 'D3', .5), (9, 'F3', .5), (9.5, 'G3', .5), (10, 'A3', .5), (11, 'F3', .9),
              (12, 'E3', .5), (13, 'C#3', .5), (14, 'D3', 1.4)]
    mel = phrase + [(b + 16, n, d) for b, n, d in phrase]
    ev = seq(t0, bpm, mel, lambda f, d: reed(f, d * 0.85, 0.2, 2000), -0.15, 0.55, t1)
    # second time round a clarinet doubles an octave up
    ev += seq(t0, bpm, [(b + 16, n[:-1] + str(int(n[-1]) + 1), d) for b, n, d in phrase], lambda f, d: reed(f, d * 0.8, 0.4, 3200), 0.25, 0.22, t1)
    bass = []
    for bar in range(8):
        root = ['D2', 'D2', 'A1', 'D2', 'G1', 'A1', 'D2', 'A1'][bar]
        fifth = {'D2': 'A2', 'A1': 'E2', 'G1': 'D2'}[root]
        bass += [(bar * 4, root, 1), (bar * 4 + 1, fifth, 1), (bar * 4 + 2, root, 1), (bar * 4 + 3, fifth, 1)]
    ev += seq(t0, bpm, bass, lambda f, d: pluck(f, 0.5, 0.3), 0.0, 0.7, t1)
    return cut(ev, t1, 0.03)


def sec_resolve(t0, t1):
    d = t1 - t0
    x = strings([midi(m(n)) for n in ('D2', 'A2', 'D3', 'F3')], d, a=d * 0.6)
    return [(t0, x * env(len(x), 0.01, 0.1, 1, d * 0.3), 0, 0.35)]


def sec_tiptoe(t0, t1):
    bpm = 120
    mel = [(0, 'E4', .5), (0.5, 'G4', .5), (1, 'B4', .5), (1.5, 'G4', .5), (2, 'A#4', .5), (2.5, 'B4', .5), (3.5, 'E4', .5),
           (4, 'D4', .5), (4.5, 'F#4', .5), (5, 'A4', .5), (5.5, 'F#4', .5), (6, 'G#4', .5), (6.5, 'A4', .5), (7.5, 'D4', .5)]
    mel = mel + [(b + 8, n, d) for b, n, d in mel]
    ev = seq(t0, bpm, mel, lambda f, d: pluck(f, 0.35, 0.7), 0.2, 0.55, t1)
    bass = [(b, n, 1) for i in range(4) for b, n in [(i * 4, 'E2'), (i * 4 + 2, 'B1')]]
    ev += seq(t0, bpm, bass, lambda f, d: pluck(f, 0.5, 0.25), -0.1, 0.8, t1)
    # a bassoon sneaks in for the second half
    ev += seq(t0, bpm, [(b + 8, n[:-1] + str(int(n[-1]) - 1), d) for b, n, d in mel[:14]], lambda f, d: reed(f, d * 0.7, 0, 1800), -0.25, 0.3, t1)
    return cut(ev, t1, 0.05)


def sec_wobble(t0, t1):
    d = t1 - t0
    x = strings([midi(m(n)) for n in ('E4', 'F4', 'B4')], d, a=0.1, trem=14)
    return [(t0, x * np.sin(np.linspace(0, np.pi, len(x))) ** 0.5, 0.0, 0.3)]


def sec_swell(t0, t1):
    d = t1 - t0
    x = strings([midi(m(n)) for n in ('C3', 'G3', 'E4')], d + 0.05, a=d * 0.95, trem=11)
    return cut([(t0, x, 0, 0.45)], t1, 0.02)


def sec_sad(t0, t1):
    ev = []
    for i, (n, d) in enumerate([('G3', .45), ('F#3', .45), ('F3', .45), ('E3', 1.3)]):
        x = brass(midi(m(n)), d, 0.6)
        if i == 3:  # the wah-wah wobble on the last note
            tt = np.arange(len(x)) / SR; x *= 0.6 + 0.4 * np.sin(2 * np.pi * 6 * tt)
        ev.append((t0 + i * 0.47, x, -0.1, 0.45))
    return ev


def sec_idea(t0, t1):
    ev = []
    for i, n in enumerate(['C4', 'E4', 'G4', 'C5', 'E5', 'G5', 'C6']):
        ev.append((t0 + i * 0.07, pluck(midi(m(n)), 0.6, 0.8), 0.2 - i * 0.05, 0.5))
        ev.append((t0 + i * 0.07, celesta(midi(m(n)) * 2, 0.8), 0.2, 0.15))
    x = strings([midi(m(n)) for n in ('C4', 'E4', 'G4')], t1 - t0 - 0.5, a=0.2)
    ev.append((t0 + 0.5, x, 0, 0.18))
    return ev


def sec_tense(t0, t1):
    ev = []; d = t1 - t0; steps = int(d / 0.27) + 1
    for i in range(steps):
        s = t0 + i * 0.27
        x = strings([midi(48 + i), midi(49 + i), midi(60 + i)], 0.32, a=0.03, trem=16) * (0.35 + 0.65 * i / steps)
        ev.append((s, x, 0, 0.4))
    return cut(ev, t1, 0.015)


def sec_fanfare(t0, t1):
    ev = []
    for o, n, d in [(0, 'G3', .11), (0.12, 'C4', .11), (0.24, 'E4', .11), (0.36, 'G4', .55)]:
        ev.append((t0 + o, brass(midi(m(n)), d, 1.0), 0.1, 0.5))
        ev.append((t0 + o, brass(midi(m(n)) / 2, d, 0.8), -0.1, 0.3))
    for n in ('C4', 'E4', 'G4', 'C5'):
        ev.append((t0 + 1.0, brass(midi(m(n)), 1.4, 0.9), 0, 0.28))
    ev.append((t0 + 0.36, timp(midi(m('G2')), 0.6, 0.8), 0, 0.6))
    ev.append((t0 + 1.0, timp(midi(m('C2')) * 1.5, 1.2, 1.0), 0, 0.7))
    return ev


def sec_lullaby(t0, t1):
    bpm = 84
    mel = [(0, 'A5', 1), (1, 'G5', 1), (2, 'F5', 1), (3, 'C5', 2), (5, 'D5', 1), (6, 'E5', 1), (7, 'F5', 1), (8, 'G5', 2)]
    ev = seq(t0, bpm, mel, lambda f, d: celesta(f, 1.8), 0.15, 0.28, t1)
    ev += seq(t0, bpm, [(0, 'F2', 3), (3, 'C2', 3), (6, 'F2', 3)], lambda f, d: pluck(f, 1.2, 0.2), -0.1, 0.32, t1)
    d = t1 - t0
    pad = strings([midi(m(n)) for n in ('F3', 'A3', 'C4')], d, a=1.0)
    ev.append((t0, pad, 0, 0.14))
    return cut(ev, t1, 0.05)


def sec_march(t0, t1):
    bpm = 120; b = 0.5; ev = []
    for i in range(8):  # timpani on the beat, accent on 1
        ev.append((t0 + i * b, timp(midi(m('C2')) * (1.5 if i % 4 == 2 else 1), 0.5, 0.9 if i % 4 == 0 else 0.5), 0, 0.6))
    mot = [(0, 'C3', .3), (0.5, 'C3', .3), (1, 'Eb3', .3), (1.5, 'F3', .3), (2, 'G3', .9), (3, 'Eb3', .3), (3.5, 'C3', .3), (4, 'G3', .3), (4.5, 'G3', .3), (5, 'Ab3', .3), (5.5, 'B3', .3), (6, 'C4', .7)]
    ev += seq(t0, bpm, mot, lambda f, d: brass(f, d, 0.8), 0.05, 0.5, t1 - 0.6)
    ev += seq(t0, bpm, [(x, n[:-1] + str(int(n[-1]) - 1), d) for x, n, d in mot], lambda f, d: brass(f, d, 0.6), -0.05, 0.3, t1 - 0.6)
    # final button on the iris: "ta-DA!"
    tb = t1 - 0.22
    ev.append((tb - 0.16, brass(midi(m('G3')), 0.12, 1.0), 0, 0.5))
    for n in ('C3', 'C4', 'E4', 'G4'):
        ev.append((tb, brass(midi(m(n)), 0.22, 1.0), 0, 0.35))
    ev.append((tb, timp(midi(m('C2')), 0.22, 1.0), 0, 0.8))
    return ev


SECTIONS = {k[4:]: v for k, v in list(globals().items()) if k.startswith('sec_')}


def score(music):
    ev = []
    for s in music:
        fn = SECTIONS.get(s['kind'])
        if fn is None:
            print('  (no music for kind', s['kind'], ')'); continue
        ev += fn(s['t0'], s['t1'])
    return ev
