#!/usr/bin/env python3
"""Count to Ten: lay Adam's take on the film's timeline (extra silence at line ends only) and write timing.js + voice.wav."""
import json, re, numpy as np, soundfile as sf
B = 'build/epten/aud/'
# id, captions (| = new caption, * = yellow), extra seconds of silence after the line
L = [l.split(' ;; ') for l in '''r1 ;; In this town, | nobody is allowed | *to count to ten. ;; 0.1
r2 ;; At nine, | *everybody hides. ;; 0.3
r3 ;; Even the clock | *skips it. ;; 0.3
a1 ;; Then one day, | I counted | *my steps. ;; 0.3
a2 ;; And I said | *ten. ;; 0.65
a3 ;; Behind the forest, | *something stood up. ;; 0.45
a4 ;; And it said, | ready or not, | *here I come. ;; 0.45
b1 ;; I told my teacher. ;; 0
b2 ;; She was | *under her desk. ;; 0.1
b3 ;; I told the police. ;; 0
b4 ;; They were in | *a trash can. ;; 0.15
b5 ;; I told my grandpa. ;; 0.05
b6 ;; My grandpa was | *a bush. ;; 0.4
c1 ;; But now | I noticed things. ;; 0
c2 ;; Every morning, | the roofs were | *crooked. ;; 0.1
c3 ;; Every tree had | *fingerprints. ;; 0.1
c4 ;; And every night, | something big | *looked under my bed. ;; 0.5
d1 ;; So I | *stopped hiding. ;; 0.05
d2 ;; I stood in the middle | of the street. ;; 0.35
d3 ;; And the sky | *bent down. ;; 0.7
e1 ;; He said, | *found you. ;; 0.4
e2 ;; *He was a giant. ;; 0.1
e3 ;; *I screamed. ;; 0.45
e4 ;; He said, | *no. | Now you | help me look. ;; 0.4
f1 ;; He was playing | *hide and seek. ;; 0.05
f2 ;; He had been looking | *for seventy years. ;; 0.1
f3 ;; The other kids | just went home | *for dinner. ;; 0.1
f4 ;; And nobody | told him | *the game was over. ;; 0.5
g1 ;; The whole town said, | *tell him. ;; 0.15
g2 ;; My grandma said, | *don't you dare. ;; 0.4
h1 ;; Then he started | *lifting the houses. ;; 0.25
h2 ;; He found the baker. ;; 0.1
h3 ;; He found the police. ;; 0.1
h4 ;; He found the mayor, | *in the bath. ;; 0.25
h5 ;; The mayor said, | *best of three. ;; 0.45
i1 ;; But one was | *still missing. ;; 0.1
i2 ;; The girl | who started | *the game. ;; 0.15
i3 ;; He looked everywhere. ;; 0.35
i4 ;; And he started | *to cry, ;; 0.05
i5 ;; and the streets | filled up | *like rivers. ;; 0.6
j1 ;; Then my grandma | *opened her door. ;; 0.35
j2 ;; She put on | *her red shoes. ;; 0.45
j3 ;; And she said, | you never looked | *behind you. ;; 0.75
k1 ;; Now we play | every Sunday. ;; 0.05
k2 ;; He hides behind | one very | *small tree. ;; 0.25
k3 ;; We always say, | *where could he be? ;; 0.4
l1 ;; But last night, | I counted | for him. ;; 0.15
l2 ;; And in the dark, | somebody | *counted with me. ;; 0.35
l3 ;; I asked the giant, | *is that you? ;; 0.35
m1 ;; *He was already hiding. ;; 0.4
m2 ;; And he said, ;; 0.12'''.split('\n')]
NUM = {'70': ['seventy']}
W = []
for w in json.load(open(B + 'words.json')):
    p = NUM.get(re.sub(r'[^a-zA-Z0-9]', '', w[0]), [w[0]]); q = (w[2] - w[1]) / len(p); W += [[n, round(w[1] + i * q, 3), round(w[1] + (i + 1) * q, 3)] for i, n in enumerate(p)]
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
import os; os.makedirs('film/js/epten', exist_ok=True)
open('film/js/epten/timing.js', 'w').write(f'// generated by audio/ten_timing.py\nexport const ENV = {json.dumps([int(q * 99) for q in lv]).replace(" ", "")};\nexport const DURATION = {D};\nexport const T = {json.dumps(T)};\nexport const WT = {json.dumps(WT)};\nexport const CAP = {json.dumps(CAP)};\n')
json.dump({'D': D, 'T': T, 'WT': WT}, open(B + 'timing.json', 'w'))
print(D); print({k: (v[0], round(v[0] + v[1], 2)) for k, v in T.items()})
