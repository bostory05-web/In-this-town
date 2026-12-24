#!/usr/bin/env python3
"""The Floor Is Lava: lay Adam's take on the film's timeline (extra silence at line ends only) and write timing.js + voice.wav."""
import json, re, numpy as np, soundfile as sf
B = 'build/eplava/aud/'
# id, captions (| = new caption, * = yellow), extra seconds of silence after the line
L = [l.split(' ;; ') for l in '''r1 ;; In this town, | at noon, | the floor | *is lava. ;; 0.15
r2 ;; Only for | one minute. ;; 0
r3 ;; But every | *single day. ;; 0.1
l1 ;; So we live | *on the furniture. ;; 0.05
l2 ;; The mailman | walks | *on stilts. ;; 0.15
l3 ;; The dogs wait | *on the mailboxes. ;; 0.15
l4 ;; My parents | got married | *on top of a bus. ;; 0.3
l5 ;; It was | *moving. ;; 0.45
n1 ;; I was nine, | and I had never | *touched the ground | at noon. ;; 0
n2 ;; Nobody had. ;; 0.05
n3 ;; Not for | *a hundred years. ;; 0.2
g1 ;; Then | *a new girl | moved in | across the street, ;; 0
g2 ;; and nobody | *told her. ;; 0.25
c1 ;; Eleven | *fifty-nine. ;; 0
c2 ;; I was up | on *the | *bakery roof. ;; 0
c3 ;; The whole town | *was climbing, ;; 0.05
c4 ;; and she was | standing | in the middle | *of the road, ;; 0.05
c5 ;; eating | *a sandwich. ;; 0.25
y1 ;; We all yelled, | *Get off | *the floor! ;; 0.1
y2 ;; She | *waved. ;; 0.45
t1 ;; The baker | threw her | *a chair. ;; 0.2
t2 ;; He | *missed. ;; 0.2
t3 ;; The mayor | threw her | *a ladder. ;; 0.2
t4 ;; He hit | *the bakery. ;; 0.25
t5 ;; My grandpa | threw | *his teeth. ;; 0.35
t6 ;; Nobody | knows why. ;; 0.3
b1 ;; Then | *the bell rang. ;; 0.3
b2 ;; *One. ;; 0.25
b3 ;; *Two. ;; 0.25
b4 ;; *Three. ;; 0.3
b5 ;; The street | *turned red, ;; 0.2
b6 ;; and nobody | *moved. ;; 0.35
j1 ;; So | *I jumped. ;; 0.55
j2 ;; I ran | *across the lava. ;; 0.2
j3 ;; I grabbed | *her hand, ;; 0
j4 ;; and I closed | *my eyes. ;; 0.45
q1 ;; It was | *quiet. ;; 0.15
q2 ;; My feet | *were cold. ;; 0.25
q3 ;; She looked down, | and she said, ;; 0.05
q4 ;; It's | *just a floor. ;; 0.45
s1 ;; The whole town | stared at | *my shoes. ;; 0.1
s2 ;; The mayor | put down | *one toe. ;; 0.25
s3 ;; Then he | put down | *the other one. ;; 0.3
k1 ;; So we opened | the old | *rule book. ;; 0
k2 ;; A hundred | years old. ;; 0
k3 ;; Locked in | *a golden box. ;; 0.2
k4 ;; It was written | *in crayon. ;; 0.35
u1 ;; Rule one. ;; 0
u2 ;; The floor | *is lava. ;; 0.2
u3 ;; Rule two. ;; 0.1
u4 ;; *No sisters. ;; 0.45
p1 ;; And at the back | of the crowd, | somebody | started | *to laugh. ;; 0.15
p2 ;; It was old | *Miss Penny. ;; 0
p3 ;; She was | *a hundred and six. ;; 0.05
p4 ;; She said, | *I was bored. ;; 0.6
e1 ;; The next day, | nobody | had to climb. ;; 0
e2 ;; Nobody | had to run. ;; 0
e3 ;; We all just stood there | in the street, | looking | *at the clock. ;; 0.35
e4 ;; And then | *the bell rang. ;; 0.5
e5 ;; And everybody | *jumped! ;; 0.75'''.split('\n')]
NUM = {'11': ['eleven'], '.59.': ['fifty-nine'], '106.': ['a', 'hundred', 'and', 'six']}
W = []
for w in json.load(open(B + 'words.json')):
    p = NUM.get(w[0], [w[0]]); q = (w[2] - w[1]) / len(p); W += [[n, round(w[1] + i * q, 3), round(w[1] + (i + 1) * q, 3)] for i, n in enumerate(p)]
x, sr = sf.read(B + 'adam125.wav', dtype='float32')
norm = lambda s: re.sub(r"[^a-z0-9]", '', s.lower())
env = np.convolve(np.abs(x), np.ones(480) / 480, 'same')
i = 0; at = 0.0; T = {}; CAP = []; WT = {}; out = []; spans = []
for id_, cap, ex in L:
    chunks = [c.strip() for c in cap.split('|')]; words = [(w.strip('*'), n) for n, c in enumerate(chunks) for w in c.split()]
    ws = W[i:i + len(words)]
    for (a, _), b in zip(words, ws): assert norm(a) == norm(b[0]), (id_, a, b)
    i += len(words); spans.append((id_, chunks, words, ws, float(ex)))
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
        CAP.append([chunks[c].replace('*', '').upper(), tw[idx[0]][1], 0, int(hot)])
    CAP[-1][2] = round(T[id_][0] + T[id_][1] + 0.35, 3); out += [seg, np.zeros(int(ex * sr), 'float32')]; at += len(seg) / sr + ex
for a, b in zip(CAP, CAP[1:]): a[2] = b[1] if not a[2] else min(a[2], b[1])
v = np.concatenate(out); sf.write(B + 'voice.wav', v, sr)
D = round(len(v) / sr, 2)
n60 = int(D * 60); lv = np.array([np.sqrt(np.mean(v[int(i * sr / 60):int(i * sr / 60) + 1200] ** 2) + 1e-12) for i in range(n60)]); lv = np.clip(lv / np.percentile(lv, 92), 0, 1)  # loudness, 60 a second: mouths follow it
open('film/js/eplava/timing.js', 'w').write(f'// generated by audio/lava_timing.py\nexport const ENV = {json.dumps([int(q * 99) for q in lv]).replace(" ", "")};\nexport const DURATION = {D};\nexport const T = {json.dumps(T)};\nexport const WT = {json.dumps(WT)};\nexport const CAP = {json.dumps(CAP)};\n')
json.dump({'D': D, 'T': T, 'WT': WT}, open(B + 'timing.json', 'w'))
print(D); print({k: v[0] for k, v in T.items()})
