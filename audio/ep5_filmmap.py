#!/usr/bin/env python3
"""Lay the cut's finished soundtrack back onto film time, so the Shorts (cut from film time) use exactly the
episode's mix: every kept piece of the edit goes back to its film position, carrying a short tail of what
follows it in the cut (the crossfade at a Short's cut then blends into the same sound the episode plays).
Usage: python3 audio/ep5_filmmap.py build/ep5/soundtrack_v3.wav build/ep5/soundtrack_v3_film.wav"""
import json, os, sys
import numpy as np, soundfile as sf
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
E = json.load(open(os.path.join(ROOT, 'build/ep5/cut/edl.json')))
x, sr = sf.read(sys.argv[1])
segs = [s for s in E['segments'] if not s.get('teaser')]
end = max(s['to'] for s in segs) + 1
y = np.zeros((int(end * sr), x.shape[1]))
for k, s in enumerate(segs):
    gap_b = (segs[k + 1]['from'] - s['to']) if k + 1 < len(segs) else 0.3
    gap_a = (s['from'] - segs[k - 1]['to']) if k else 0.3
    pre, post = min(0.15, gap_a / 2), min(0.15, gap_b / 2)
    a, b = s['out'] - pre, s['out'] + (s['to'] - s['from']) + post
    i0, i1 = int(round(a * sr)), int(round(b * sr)); j = int(round((s['from'] - pre) * sr))
    seg = x[max(0, i0):i1]; j += max(0, i0) - i0
    y[j:j + len(seg)] = seg
sf.write(sys.argv[2], y, sr, subtype='PCM_16')
print('wrote', sys.argv[2], f'{len(y) / sr:.1f}s')
