#!/usr/bin/env python3
"""Tomorrow's Newspaper: lay Adam's take on the film's timeline (extra silence at line ends only) and write timing.js + voice.wav."""
import json, re, numpy as np, soundfile as sf
B = 'build/eppaper/aud/'
# id, captions (| = new caption, * = yellow), extra seconds of silence after the line
L = [l.split(' ;; ') for l in '''r1 ;; In this town, | the newspaper | tells you | what happens | *tomorrow. ;; 0.1
r2 ;; And it's | *never wrong. ;; 0.55
a1 ;; Page two said | the mailman | would fall | *in the fountain. ;; 0
a2 ;; So he wore | *a swimsuit. ;; 1.0
a3 ;; Page four said | a cow | would land | *on the bank. ;; 0
a4 ;; Nobody | *asked how. ;; 0.7
a5 ;; It landed | *at three. ;; 0.75
d1 ;; My dad read | that he would | *fall in love | at the | bus stop. ;; 0
d2 ;; He waited there | for | *nine days. ;; 1.75
d3 ;; On the | tenth day, | my mom | *missed her bus. ;; 1.1
n1 ;; I was ten, | and I had | *never been | in the paper. ;; 0
n2 ;; Not *once. ;; 0.15
n3 ;; Then | one morning, | I was on | *the front page. ;; 0.3
f1 ;; It was | *my face. ;; 0
f2 ;; And three | big words. ;; 0.1
f3 ;; *Boy saves town. ;; 0.45
f4 ;; It didn't say | *from what. ;; 0.4
h1 ;; So I got ready. ;; 0
h2 ;; I wore a pot | *on my head. ;; 0.25
h3 ;; I saved a cat | from a tree. ;; 0
h4 ;; It was | *the cat's tree. ;; 0.4
h5 ;; I saved a man | from drowning. ;; 0
h6 ;; He was | taking | *a bath. ;; 0.45
h7 ;; I pulled | the fire alarm, | and I flooded | *the school. ;; 1.1
s1 ;; By sunset, | I had saved | *nobody. ;; 0.35
s2 ;; And for the | first time ever, | the newspaper | *was wrong. ;; 0.7
e1 ;; The next morning, | the paper came. ;; 0
e2 ;; And every page | *was empty. ;; 1.0
t1 ;; The whole town | *stopped. ;; 0.1
t2 ;; The baker | didn't bake. ;; 0
t3 ;; The bus | didn't move. ;; 0
t4 ;; The mayor stood | in his doorway, | *in one shoe. ;; 0.2
t5 ;; Nobody knew | what to do | *next. ;; 0.5
u1 ;; So I ran | to the | *newspaper tower. ;; 0
u2 ;; Two hundred | *stairs. ;; 1.9
u3 ;; I opened | the door. ;; 0.25
u4 ;; There was | *no machine. ;; 0.1
u5 ;; There was | *no magic. ;; 0.15
u6 ;; There was | just one | *tired old man, | with ink | on his hands. ;; 0.6
q1 ;; I asked him, | how do you | see tomorrow? ;; 0
q2 ;; He said, | *I don't. ;; 0.3
q3 ;; I just | *make it up. ;; 0
q4 ;; And everybody | *does it. ;; 0.5
p1 ;; The swimsuit. ;; 0.25
p2 ;; The bus stop. ;; 0.25
p3 ;; My mom | and dad. ;; 0.45
p4 ;; He wrote it, | and we | *made it true. ;; 1.3
w1 ;; So I held up | the front page. ;; 0
w2 ;; I said, | then why | did you write | *this one? ;; 0.45
w3 ;; He looked | at my face | for a long time. ;; 0.9
w4 ;; And he said, | I was asking | *for help. ;; 0.9
v1 ;; So I sat down, | and he gave me | *the pen. ;; 0.1
v2 ;; I wrote, | the baker | *will dance. ;; 0.35
v3 ;; And down | in the street, | the baker | *danced. ;; 1.7
z1 ;; I'm thirty now, | and I still | write it | every night. ;; 0.15
z2 ;; And every page | starts with | the same | *three words. ;; 1.0'''.split('\n')]
NUM = {'10th': ['tenth'], '10,': ['ten,'], '200': ['two', 'hundred'], '30': ['thirty']}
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
open('film/js/eppaper/timing.js', 'w').write(f'// generated by audio/paper_timing.py\nexport const ENV = {json.dumps([int(q * 99) for q in lv]).replace(" ", "")};\nexport const DURATION = {D};\nexport const T = {json.dumps(T)};\nexport const WT = {json.dumps(WT)};\nexport const CAP = {json.dumps(CAP)};\n')
json.dump({'D': D, 'T': T, 'WT': WT}, open(B + 'timing.json', 'w'))
print(D); print({k: v[0] for k, v in T.items()})
