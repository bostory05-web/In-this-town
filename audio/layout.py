#!/usr/bin/env python3
"""Trim narration takes and place them on the timeline (writes 'at'/'dur' into script/narration.json).
HOLD = seconds of silence before each line (story beats, chapter cards, action)."""
import json, os
import numpy as np, soundfile as sf
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
HOLD = {'c1a': 2.4, 'c1b': .8, 'c1c': .5, 'c1d': .5, 'c1e': .7, 'c1f': 1.6,
        'c2a': 9.5, 'c2b': .6, 'c2c': .9, 'c2d': .5, 'c2e': 3.0, 'c2f': .7, 'c2g': .8,
        'c3a': 3.6, 'c3b': .8, 'c3c': .6, 'c3d': 1.2, 'c3e': .8, 'c3f': .6, 'c3g': 1.6, 'c3w': 1.3,
        'c4a': 4.6, 'c4b': 1.0, 'c4c': .8, 'c4d': 2.2, 'c4e': .8, 'c4f': .8,
        'c5a': 4.2, 'c5b': 1.6, 'c5c': .6, 'c5d': 3.6, 'c5e': .8, 'c5f': .6,
        'c6a': 7.0, 'c6b': .8, 'c6c': .6, 'c6d': 2.6, 'c6e': .6, 'c6f': .6,
        'c7a': 4.2, 'c7b': .8, 'c7c': .6, 'c7d': 2.6, 'c7e': .8, 'c7f': 2.0}
EP = int(os.environ.get('EP', '1'))
sub = [] if EP == 1 else [f'ep{EP}']
p = os.path.join(ROOT, 'script', *sub, 'narration.json'); cfg = json.load(open(p))
ends = {}
t = 0.0
for L in cfg['lines']:
    f = os.path.join(ROOT, 'build', *sub, 'narration', L['id'] + '.wav')
    x, sr = sf.read(f)
    e = np.abs(x) > 0.01; i0 = np.argmax(e); i1 = len(x) - np.argmax(e[::-1])
    i0 = max(0, i0 - int(0.03 * sr)); i1 = min(len(x), i1 + int(0.12 * sr))
    sf.write(f.replace('.wav', '.trim.wav'), x[i0:i1], sr)
    t += L['hold'] if 'hold' in L else HOLD[L['id']]
    L['at'] = round(t, 2); L['dur'] = round((i1 - i0) / sr, 2); t += L['dur']
    print(f"{L['id']:4} {L['at']:7.2f} → {t:7.2f}")
    ends[L['id']] = t
for X in cfg.get('extras', []):  # in-world voices placed relative to a narration line
    if 'after' in X: X['at'] = round(ends[X['after']] + X.get('offset', 0), 2)
cfg['duration'] = round(t + cfg.get('tail', 9.0), 2)
print('duration', cfg['duration'])
json.dump(cfg, open(p, 'w'), indent=1)
