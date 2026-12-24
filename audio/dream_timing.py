#!/usr/bin/env python3
"""The Shared Dream: lay Adam's take on the film's timeline (extra silence at line ends only) and write timing.js + voice.wav."""
import json, re, numpy as np, soundfile as sf
B = 'build/epdream/aud/'
# id, captions (| = new caption, * = yellow), extra seconds of silence after the line
L = [l.split(' ;; ') for l in '''r1 ;; In this town, | everybody has | *the same dream. ;; 0
r2 ;; And there's | a girl in it | that | *nobody knows. ;; 0.35
a1 ;; Every night, | we all fall asleep, | and we all | meet there. ;; 0
a2 ;; The mayor comes | *in his underwear. ;; 0.45
a3 ;; My teacher rides | *a giant chicken. ;; 0.55
a4 ;; At breakfast, | nobody looks | *at each other. ;; 0.6
b1 ;; But the girl | just stands by | *a yellow door. ;; 0.1
b2 ;; And every night, | she asks me | the same thing. ;; 0
b3 ;; *Is it morning yet? ;; 0.3
c1 ;; I always | said no. ;; 0
c2 ;; Then I always | woke up. ;; 0
c3 ;; *She never did. ;; 0.7
d1 ;; So I | looked for her. ;; 0
d2 ;; I asked | the baker. ;; 0
d3 ;; I asked | the bus driver. ;; 0
d4 ;; I asked | *the chicken. ;; 0
d5 ;; The chicken | *knew nothing. ;; 0.55
e1 ;; Then I drew | the yellow door, | and I showed | my mom. ;; 0
e2 ;; She | *stopped smiling. ;; 0.1
e3 ;; She said, | that door is | *on our street. ;; 0.45
f1 ;; I ran there. ;; 0
f2 ;; I knocked. ;; 0.4
f3 ;; An old man | opened it, | and he was holding | *her picture. ;; 0.35
g1 ;; Her name was | *Lily. ;; 0
g2 ;; She fell asleep | *one year ago, | and she never | woke up. ;; 0.2
g3 ;; The dreams started | *one year ago. ;; 0.25
g4 ;; It wasn't | our dream. ;; 0
g5 ;; *It was hers. ;; 0.75
h1 ;; So I asked him, | why us? ;; 0.1
h2 ;; He said, | she was new here. ;; 0
h3 ;; She only wanted | somebody | *to play with. ;; 0.35
i1 ;; She had lived | on my street | all summer. ;; 0
i2 ;; And nobody | *ever knocked. ;; 0.85
j1 ;; So I woke up | *the whole town. ;; 0
j2 ;; We ran to | the hospital | in our pajamas. ;; 0
j3 ;; The mayor came | *in his underwear. ;; 0.15
j4 ;; Somebody brought | *a real chicken. ;; 0.45
k1 ;; I held | her hand. ;; 0.1
k2 ;; Nothing | happened. ;; 0.2
k3 ;; We waited | all night. ;; 0.65
k4 ;; Then her | *fingers moved. ;; 0.15
k5 ;; She said, | *is it morning yet? ;; 0.3
l1 ;; And this time, | *I said yes. ;; 2.3
m1 ;; Today, | a new boy | moved in | across the street. ;; 0
m2 ;; So we all | *knocked on his door. ;; 0.25
m3 ;; He asked me, | what's it like here? ;; 0
m4 ;; And I said, ;; 0.12'''.split('\n')]
NUM = {}
W = []
for w in json.load(open(B + 'words.json')):
    p = NUM.get(w[0], [w[0]]); q = (w[2] - w[1]) / len(p); W += [[n, round(w[1] + i * q, 3), round(w[1] + (i + 1) * q, 3)] for i, n in enumerate(p)]
for i, w in enumerate(W):  # Whisper starts this line on the pause before it
    if w[0] == 'Then' and W[i + 2][0] == 'drew': w[1:] = [29.25, 29.42]; W[i + 1][1:] = [29.45, 29.54]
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
open('film/js/epdream/timing.js', 'w').write(f'// generated by audio/dream_timing.py\nexport const ENV = {json.dumps([int(q * 99) for q in lv]).replace(" ", "")};\nexport const DURATION = {D};\nexport const T = {json.dumps(T)};\nexport const WT = {json.dumps(WT)};\nexport const CAP = {json.dumps(CAP)};\n')
json.dump({'D': D, 'T': T, 'WT': WT}, open(B + 'timing.json', 'w'))
print(D); print({k: v[0] for k, v in T.items()})
