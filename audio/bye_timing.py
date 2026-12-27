#!/usr/bin/env python3
"""Nobody Says Goodbye: lay Adam's take on the film's timeline (extra silence at line ends only) and write timing.js + voice.wav."""
import json, re, numpy as np, soundfile as sf
B = 'build/epbye/aud/'
# id, captions (| = new caption, * = yellow), extra seconds of silence after the line
L = [l.split(' ;; ') for l in '''r1 ;; In this town, | nobody is allowed | *to say goodbye. ;; 0.05
r2 ;; Because when | you say it, | *they're gone. ;; 0.25
b1 ;; So nobody | *ever goes home. ;; 0.15
b2 ;; The mayor's | birthday party | *is forty years old. ;; 0.2
b3 ;; And the plumber | still sleeps | *in my bed. ;; 0.3
c1 ;; Then one day, | I got off | the school bus. ;; 0.1
c2 ;; And I said, | *bye. ;; 0.45
d1 ;; The driver | *was gone. ;; 0.2
d2 ;; The bus | *was not. ;; 0.55
e1 ;; I told my teacher. ;; 0
e2 ;; She gave me | *tape. ;; 0.05
e3 ;; I told the police. ;; 0
e4 ;; They gave me | *more tape. ;; 0.1
e5 ;; I told the plumber. ;; 0.05
e6 ;; He asked | *what's for dinner. ;; 0.35
f1 ;; But now | I noticed things. ;; 0.05
f2 ;; Every house had | *one empty chair. ;; 0.2
f3 ;; Every night, | the doorbells rang, | *and nobody was there. ;; 0.25
f4 ;; And every morning, | my grandpa made | *two cups of tea. ;; 0.45
g1 ;; So I followed | *the empty bus. ;; 0.1
g2 ;; It stopped at | *a little blue door, ;; 0.05
g3 ;; in the middle | of nowhere. ;; 0.2
g4 ;; And behind it, | *somebody coughed. ;; 0.4
h1 ;; It was | *a waiting room. ;; 0.15
h2 ;; *Everybody was in it. ;; 0.15
h3 ;; My bus driver. ;; 0.05
h4 ;; *Eleven mailmen. ;; 0.2
h5 ;; And a lady | with a cold | cup of tea. ;; 0.3
i1 ;; I asked, | what are you | waiting for? ;; 0.1
i2 ;; She said, | *for somebody | *to say hello. ;; 0.4
j1 ;; So I said | *hello. ;; 0.1
j2 ;; And pop, | *he was home. ;; 0.15
j3 ;; *Hello, | *hello, | *hello. ;; 0.15
j4 ;; We got | forty years | *of mail. ;; 0.45
k1 ;; But the lady | *stayed. ;; 0.2
k2 ;; She said, | *not from you. ;; 0.5
l1 ;; Then the | *school bell rang. ;; 0.15
l2 ;; Two hundred kids | turned around | *to wave. ;; 0.1
l3 ;; Two hundred | *mouths opened. ;; 0.1
l4 ;; And I yelled, | *see you tomorrow! ;; 0.55
m1 ;; And everybody | *was still there. ;; 0.35
n1 ;; That night, | I took my grandpa | to the blue door. ;; 0.15
n2 ;; He had practiced | *for forty years. ;; 0.3
n3 ;; He said, | *hello. ;; 0.35
n4 ;; She said, | *you're late. ;; 0.6
o1 ;; Now the plumber | has his own bed. ;; 0.25
o2 ;; But in the | waiting room, | *one man is | *still sitting there. ;; 0.25
o3 ;; *He has my shoes. ;; 0.4
o4 ;; I asked him, | who said | *goodbye to you? ;; 0.3
o5 ;; And he said, ;; 0.1'''.split('\n')]
NUM = {'40': ['forty'], '11': ['eleven'], 'mailman': ['mailmen']}
W = []
for w in json.load(open(B + 'words.json')):
    p = NUM.get(re.sub(r'[^a-zA-Z0-9]', '', w[0]), [w[0]]); q = (w[2] - w[1]) / len(p); W += [[n, round(w[1] + i * q, 3), round(w[1] + (i + 1) * q, 3)] for i, n in enumerate(p)]
k = next(i for i, w in enumerate(W) if w[0] == 'But' and 53 < w[1] < 54); W[k][1] = 54.0; W[k:k] = [['of', 53.2, 53.36], ['mail', 53.36, 53.66]]  # Whisper drops these two; they are spoken (checked)
x, sr = sf.read(B + 'adam125.wav', dtype='float32')
norm = lambda s: re.sub(r"[^a-z0-9]", '', s.lower())
env = np.convolve(np.abs(x), np.ones(480) / 480, 'same')
i = 0; at = 0.0; T = {}; CAP = []; WT = {}; out = []; spans = []
for id_, cap, ex in L:
    chunks = [c.strip() for c in cap.split('|')]; words = [(w.strip('*'), n) for n, c in enumerate(chunks) for w in c.split()]
    ws = W[i:i + len(words)]
    for (a, _), b in zip(words, ws): assert norm(a) == norm(b[0]), (id_, a, b)
    i += len(words); spans.append((id_, chunks, words, ws, float(ex)))
assert i == len(W), (i, len(W))
cuts = [0.0]
for a, b in zip(spans, spans[1:]):  # cut in the quietest place between two lines
    lo, hi = a[3][-1][1] + 0.1, b[3][0][2] - 0.05; s = slice(int(lo * sr), int(hi * sr)); q = env[s]; th = max(q.min() * 2, 10 ** (-46 / 20)); z = np.flatnonzero(q <= th)
    runs = np.split(z, np.flatnonzero(np.diff(z) > 1) + 1); r = max(runs, key=len); cuts.append(lo + (r[0] + r[-1]) / 2 / sr)
cuts.append(len(x) / sr)
for n, (id_, chunks, words, ws, ex) in enumerate(spans):
    seg = x[int(cuts[n] * sr):int(cuts[n + 1] * sr)].copy(); f = 240; seg[:f] *= np.linspace(0, 1, f); seg[-f:] *= np.linspace(1, 0, f)
    e = np.flatnonzero(np.abs(seg) > 10 ** (-38 / 20)); off = at - cuts[n]; T[id_] = [round(at + e[0] / sr, 3), round((e[-1] - e[0]) / sr, 3)]
    tw = [[a, round(b[1] + off, 3), round(b[2] + off, 3)] for (a, _), b in zip(words, ws)]; tw[0][1] = min(tw[0][1], T[id_][0] + 0.02) if n else tw[0][1]; WT[id_] = tw
    for c in range(len(chunks)):
        idx = [k for k, (_, m) in enumerate(words) if m == c]; hot = '*' in chunks[c]
        CAP.append([chunks[c].replace('*', '').upper(), tw[idx[0]][1] if c or not n else max(tw[0][1], round(T[id_][0] - 0.04, 3)), 0, int(hot)])  # never before the voice
    CAP[-1][2] = round(T[id_][0] + T[id_][1] + 0.35, 3); out += [seg, np.zeros(int(ex * sr), 'float32')]; at += len(seg) / sr + ex
for a, b in zip(CAP, CAP[1:]): a[2] = b[1] if not a[2] else min(a[2], b[1])
v = np.concatenate(out); e = np.flatnonzero(np.abs(v) > 10 ** (-40 / 20))[-1]; v = v[:min(len(v), e + int(0.14 * sr))]; sf.write(B + 'voice.wav', v, sr)
D = round(len(v) / sr, 2)
n60 = int(D * 60); lv = np.array([np.sqrt(np.mean(v[int(i * sr / 60):int(i * sr / 60) + 1200] ** 2) + 1e-12) for i in range(n60)]); lv = np.clip(lv / np.percentile(lv, 92), 0, 1)  # loudness, 60 a second: mouths follow it
import os; os.makedirs('film/js/epbye', exist_ok=True)
open('film/js/epbye/timing.js', 'w').write(f'// generated by audio/bye_timing.py\nexport const ENV = {json.dumps([int(q * 99) for q in lv]).replace(" ", "")};\nexport const DURATION = {D};\nexport const T = {json.dumps(T)};\nexport const WT = {json.dumps(WT)};\nexport const CAP = {json.dumps(CAP)};\n')
json.dump({'D': D, 'T': T, 'WT': WT}, open(B + 'timing.json', 'w'))
print(D); print({k: (v[0], round(v[0] + v[1], 2)) for k, v in T.items()})
