#!/usr/bin/env python3
"""The Town That Forgets: lay Adam's take on the film's timeline (extra silence at line ends only) and write timing.js + voice.wav."""
import json, re, numpy as np, soundfile as sf
B = 'build/epforgets/aud/'
# id, captions (| = new caption, * = yellow), extra seconds of silence after the line
L = [l.split(' ;; ') for l in '''rule1 ;; In this town, | every night, | you forget | *one person. ;; 0.3
rule2 ;; One man | forgot | *his wife. ;; 0.35
rule3 ;; So he asked her | to marry him | *again. ;; 0.4
rule4 ;; She said, | *let me think | *about it. ;; 0.45
sys1 ;; I was nine, | and I had | *a system. ;; 0.05
sys2 ;; I wrote | everybody | *down. ;; 0.1
sys3 ;; The teacher. | The mailman. | The good dentist. | *The bad dentist. ;; 0.25
sys4 ;; My walls | were full | of *names. ;; 0.15
sys5 ;; I never | *lost anyone. ;; 0.35
mom1 ;; But one morning, | there was | *a strange woman | in my kitchen. ;; 0.1
mom2 ;; She was making | *pancakes. ;; 0.2
mom3 ;; I said, | *who are you? ;; 0.15
mom4 ;; She smiled. ;; 0.05
mom5 ;; She said, | *I'm new here. ;; 0.45
cl1 ;; But she knew | which *stair* | *creaks. ;; 0.35
cl2 ;; She knew | I hate | *blueberries. ;; 0.4
cl3 ;; She knew | the name | of *my bear. ;; 0.45
up1 ;; So I ran upstairs | and checked | every wall. ;; 0.05
up2 ;; *Nothing. ;; 0.35
up3 ;; Then I pulled out | *my bed. ;; 0.35
up4 ;; There was | one line, | in my own | *handwriting. ;; 0.25
up5 ;; *The pancake lady | *is Mom. ;; 0.55
fo1 ;; And under it, | the *same line. ;; 0.1
fo2 ;; And under that, | the same line | *again. ;; 0.25
fo3 ;; *Four hundred | *times. ;; 0.5
fo4 ;; I had found her | *four hundred* | *times. ;; 0.6
dn1 ;; I went down | and I said, | *Mom? ;; 0.15
dn2 ;; She dropped | *the pan. ;; 0.6
dn3 ;; I said, | why didn't | you *tell me? ;; 0.2
dn4 ;; She said, | *I used to. ;; 0.15
dn5 ;; You cried | *every time. ;; 0.35
dn6 ;; So now | I just make | *pancakes. ;; 0.55
wh1 ;; I said, | why do I always | forget *you? ;; 0.15
wh2 ;; She said, | the town only takes | the person | you *love* | *the most. ;; 0.65
st1 ;; Then | I stopped. ;; 0.25
st2 ;; I said, | so who do | *you* forget? ;; 0.5
ar1 ;; She rolled up | her sleeve. ;; 0.15
ar2 ;; It was written | on *her arm. ;; 0.4
ar3 ;; *There is a boy | *upstairs. ;; 0.45
ar4 ;; *He is yours. ;; 0.5
ar5 ;; *He likes | *pancakes. ;; 0.75
en1 ;; That night, | I wrote | *one word | on my own arm. ;; 0.25
en2 ;; In the morning, | there was | a strange woman | in my kitchen. ;; 0.15
en3 ;; She said, | *I'm new here. ;; 0.2
en4 ;; I looked | at *my arm. ;; 0.35
en5 ;; I said, | good morning, | *Mom. ;; 1.15'''.split('\n')]
W = json.load(open(B + 'words.json')); k = next(i for i, w in enumerate(W) if w[0] == 'Then' and w[1] > 33); W[k][1] = 33.22; W.insert(k, ['Nothing.', 32.52, 32.98]);  # Whisper drops this word; the level shows it
W = [q for w in W for q in ([['four', w[1], (w[1] + w[2]) / 2], ['hundred', (w[1] + w[2]) / 2, w[2]]] if w[0] == '400' else [w])]; x, sr = sf.read(B + 'adam125.wav', dtype='float32')
norm = lambda s: re.sub(r"[^a-z0-9]", '', s.lower())
env = np.convolve(np.abs(x), np.ones(480) / 480, 'same')
i = 0; at = 0.0; T = {}; CAP = []; WT = {}; out = []; spans = []
for id_, cap, ex in L:
    chunks = [c.strip() for c in cap.split('|')]; words = [(w.strip('*'), n) for n, c in enumerate(chunks) for w in c.split()]
    ws = W[i:i + len(words)]
    for (a, _), b in zip(words, ws): assert norm(a) == norm(b[0]) or b[0].startswith('34'), (id_, a, b)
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
open('film/js/epforgets/timing.js', 'w').write(f'// generated by audio/town_timing.py\nexport const DURATION = {D};\nexport const T = {json.dumps(T)};\nexport const WT = {json.dumps(WT)};\nexport const CAP = {json.dumps(CAP)};\n')
json.dump({'D': D, 'T': T, 'WT': WT}, open(B + 'timing.json', 'w'))
print(D); print({k: v[0] for k, v in T.items()})
