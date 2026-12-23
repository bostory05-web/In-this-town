#!/usr/bin/env python3
"""The viewer: "respect the dot". Measures the silence at EVERY full stop and comma of a finished town Short, as it is heard in the film (after the 1.25x), and between all lines.
  EP=lie /tmp/claude-0/cbenv/bin/python audio/stop_check.py      # after audio/epshadow_timing.py; lists every mark that is too short"""
import json, os, re, sys
import numpy as np, soundfile as sf
E = os.environ['EP']; R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); B = f'{R}/build/ep{E}'; T = json.load(open(f'{B}/timeline.json')); C = {l['id']: l for l in json.load(open(f'{R}/script/ep{E}/narration.json'))['lines']}
X = re.sub(r'^\s*//.*$', '', open(f'{R}/film/js/ep{E}/timing.js').read(), flags=re.M); g = lambda n: json.loads(re.search(n + r'\s*=\s*(\{.*?\});', X, re.S).group(1)); AT, WT = g('T'), g('WT'); n = 48000
tr = np.zeros(int((max(a + d for a, d in AT.values()) + 1) * n))
for k, (a, d) in AT.items(): y, sr = sf.read(f'{B}/aud/{k}.wav'); assert sr == n; i = int(a * n); tr[i:i + len(y)] += y[:len(tr) - i]
w = int(.01 * n); q = np.sqrt(np.convolve(tr ** 2, np.ones(w) / w, 'same')); lim = .02 * np.percentile(q, 99); W = [(k, *x) for k in AT for x in WT[k]]; out = {'stop': [], 'comma': []}; bad = []
for (k, wd, a, b), (k2, wd2, a2, b2) in zip(W, W[1:]):
    m = re.search(r'[.?!,:;]$', wd)
    if not m or wd in ('Mr.', 'Mrs.', 'Dr.'): continue
    i, j = int(max(a + .04, b - .3) * n), int(min(b2 - .03, a2 + .3) * n); d = np.flatnonzero(np.diff(np.concatenate([[0], (q[i:j] < lim).astype(int), [0]]))).reshape(-1, 2); s = max((y - x for x, y in d), default=0) / n; t = 'comma' if m.group() in ',;' and k == k2 else 'stop'
    out[t].append(s)
    if s < (.32 if t == 'stop' else .12): bad.append(f'{b:6.2f} {k:4} {t} {s:.2f}s  ...{wd} | {wd2}')
print(E, *(f'{t}: {len(v)} marks, shortest {min(v):.2f}s, middle {np.median(v):.2f}s, longest {max(v):.2f}s;' for t, v in out.items() if v), 'TOO SHORT: ' + (str(len(bad)) if bad else 'none')); print(*bad, sep='\n')
