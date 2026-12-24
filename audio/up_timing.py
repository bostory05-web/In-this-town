#!/usr/bin/env python3
"""Don't Look Up: lay Adam's take on the film's timeline (extra silence at line ends only) and write timing.js + voice.wav."""
import json, re, numpy as np, soundfile as sf
B = 'build/epup/aud/'
# id, captions (| = new caption, * = yellow), extra seconds of silence after the line
L = [l.split(' ;; ') for l in '''r1 ;; In this town, | nobody | is allowed | *to look up. ;; 0.1
r2 ;; Not even when | something huge | *walks over us. ;; 0.5
a1 ;; So we all | look at | *our shoes. ;; 0.1
a2 ;; Then one day, | I let go of | *my balloon. ;; 0.25
a3 ;; *And I looked. ;; 0.35
a4 ;; Something | *looked back. ;; 0.7
b1 ;; I told my mom. ;; 0
b2 ;; She closed | the curtains. ;; 0.05
b3 ;; I told the mayor. ;; 0
b4 ;; He put a | *lampshade | on my head. ;; 0.4
b5 ;; I told | the birds. ;; 0.15
b6 ;; In this town, | the birds | *walk. ;; 0.6
c1 ;; But now | I noticed things. ;; 0
c2 ;; Every morning, | the sun goes | *click. ;; 0.3
c3 ;; Every Sunday, | it rains | *soap. ;; 0.3
c4 ;; And every night, | the thunder | *snores. ;; 0.65
d1 ;; So I climbed | the clock tower, | all the way | to the top. ;; 0.2
d2 ;; And the sky | *had a handle. ;; 0.7
d3 ;; *I pushed. ;; 0.7
e1 ;; It was | *a girl. ;; 0.1
e2 ;; She was as big | *as a mountain. ;; 0.2
e3 ;; *I screamed. ;; 0.45
e4 ;; *She screamed too. ;; 0.7
f1 ;; Our whole town | was in a box, | *under her bed. ;; 0.3
f2 ;; The sun was | *her flashlight. ;; 0.1
f3 ;; The soap was her, | washing our streets | with a | *toothbrush. ;; 0.2
f4 ;; And the thunder | was just | *her nose. ;; 0.5
g1 ;; I asked her, | why can't we | *look up? ;; 0.1
g2 ;; She said, | because my mom | said | *no pets. ;; 0.8
h1 ;; Then | *the floor shook. ;; 0.3
h2 ;; Her mom | *was coming. ;; 0.1
h3 ;; I ran down | and I yelled, | everybody, | *look up! | And don't move! ;; 0.25
h4 ;; So the whole town | pretended to be | *toys. ;; 0.25
h5 ;; The baker held | his breath. ;; 0.1
h6 ;; The mayor | had | *an itch. ;; 0.4
h7 ;; Then | *a bird | walked by. ;; 0.7
i1 ;; Her mom | looked at us | for a very | long time. ;; 0.5
i2 ;; Then | *she smiled. ;; 0.1
i3 ;; She said, | okay. | But you have to | *feed them. ;; 0.4
j1 ;; The next morning, | *a pancake | landed on | the school. ;; 0.45
j2 ;; Best day | *of my life. ;; 0.4
k1 ;; Now we look up | every day, | *and we wave. ;; 0.3
k2 ;; But last night, | I asked her, | what's | *above you? ;; 0.5
k3 ;; She stopped | *smiling. ;; 0.1
k4 ;; She looked at | *her shoes. ;; 0.3
k5 ;; And she said, ;; 0.12'''.split('\n')]
NUM = {'notice': ['noticed'], 'OK,': ['okay.'], 'OK': ['okay.'], 'okay,': ['okay.']}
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
open('film/js/epup/timing.js', 'w').write(f'// generated by audio/up_timing.py\nexport const ENV = {json.dumps([int(q * 99) for q in lv]).replace(" ", "")};\nexport const DURATION = {D};\nexport const T = {json.dumps(T)};\nexport const WT = {json.dumps(WT)};\nexport const CAP = {json.dumps(CAP)};\n')
json.dump({'D': D, 'T': T, 'WT': WT}, open(B + 'timing.json', 'w'))
print(D); print({k: v[0] for k, v in T.items()})
