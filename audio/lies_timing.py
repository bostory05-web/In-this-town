#!/usr/bin/env python3
"""The Town With No Lies: lay Adam's take on the film's timeline (extra silence at line ends only) and write timing.js + voice.wav."""
import json, re, numpy as np, soundfile as sf
B = 'build/eplies/aud/'
# id, captions (| = new caption, * = yellow), extra seconds of silence after the line
L = [l.split(' ;; ') for l in '''rule1 ;; In this town, | when you | *tell a lie, | your house | *grows. ;; 0.45
rule2 ;; One man | told his wife | he *loved | *her soup. ;; 0.15
rule3 ;; He got | *a balcony. ;; 0.3
rule4 ;; The mayor | lives in | *a castle. ;; 0.3
us1 ;; I was ten, | and we had | the *smallest* | *house | on the street. ;; 0.1
us2 ;; Dad said, | small house, | *honest people. ;; 0.2
up1 ;; Then one morning, | we had | *an upstairs. ;; 0.3
up2 ;; Nobody | would say | *who lied. ;; 0.05
up3 ;; So I asked | *everyone. ;; 0.1
gr1 ;; Grandma said, | don't look at me, | I'm *thirty-nine. ;; 0.15
gr2 ;; She got | *a chimney. ;; 0.3
si1 ;; My sister said | she *never touched | *the cake. ;; 0.1
si2 ;; She got | *a slide. ;; 0.3
dog ;; The dog | just looked | *at the floor. ;; 0.15
ni1 ;; But every night, | the house | *kept growing. ;; 0
ni2 ;; A new room. | *A new tower. ;; 0.2
ni3 ;; And every night, | Dad came home | and said, | *work was great. ;; 0.1
ni4 ;; And something | upstairs | went | *thump. ;; 0.3
fo1 ;; So one morning, | I followed | *him. ;; 0
fo2 ;; He didn't | go to *work. ;; 0
fo3 ;; He went | *to the park. ;; 0.05
fo4 ;; He sat | on a bench, | in his tie, | until *five o'clock. ;; 0.2
fo5 ;; He had | *lost his job | in the spring. ;; 0.2
di1 ;; At dinner | I said, | Dad, | *are you okay? ;; 0.15
di2 ;; He smiled. ;; 0
di3 ;; He said, | *I'm fine. ;; 0.3
bo1 ;; The whole house | *jumped. ;; 0
bo2 ;; The walls | *cracked. ;; 0
bo3 ;; The roof | went into | *the clouds. ;; 0.2
bo4 ;; And then | it started | *to fall. ;; 0.15
bo5 ;; Everybody ran | *for the door. ;; 0
tr1 ;; But I held | his hand | and I said, | *Dad, | *I'm scared. ;; 0.2
tr2 ;; And one room | *disappeared. ;; 0.3
tr3 ;; It was | *the truth. ;; 0
tr4 ;; The truth | made it | *smaller. ;; 0.1
ye1 ;; My sister yelled, | *I ate the cake! ;; 0
ye2 ;; Grandma yelled, | *I'm eighty-one! ;; 0.1
ye3 ;; Mom yelled, | *I hate | *this wallpaper! ;; 0.15
da1 ;; Then Dad | looked at us. ;; 0.1
da2 ;; He said, | *I lost my job. ;; 0.05
da3 ;; I didn't | want you | *to worry. ;; 0.1
da4 ;; I'm *not fine. ;; 0.35
sh1 ;; And it all | came down, | *room by room, ;; 0
sh2 ;; until there was | *one room left. ;; 0.1
sh3 ;; One sofa. | Five people. | *One dog. ;; 0.05
en1 ;; Grandma | was sitting | *on my foot. ;; 0
en2 ;; My sister | was *laughing. ;; 0
en3 ;; Dad looked at us | and he said, | *I'm fine. ;; 0.25
en4 ;; We all looked up | at the | *ceiling. ;; 0.3
en5 ;; *Nothing moved. ;; 1.1'''.split('\n')]
NUM = {'10,': ['ten'], '39.': ['thirty-nine'], '81.': ['eighty-one'], '5': ['five'], 'OK?': ['okay']}
W = [[n, w[1], w[2]] for w in json.load(open(B + 'words.json')) for n in NUM.get(w[0], [w[0]])]; k = next(i for i, w in enumerate(W) if w[0] == 'o'); W[k] = ["o'clock", W[k][1], W[k + 1][2]]; del W[k + 1]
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
open('film/js/eplies/timing.js', 'w').write(f'// generated by audio/lies_timing.py\nexport const ENV = {json.dumps([int(q * 99) for q in lv]).replace(" ", "")};\nexport const DURATION = {D};\nexport const T = {json.dumps(T)};\nexport const WT = {json.dumps(WT)};\nexport const CAP = {json.dumps(CAP)};\n')
json.dump({'D': D, 'T': T, 'WT': WT}, open(B + 'timing.json', 'w'))
print(D); print({k: v[0] for k, v in T.items()})
