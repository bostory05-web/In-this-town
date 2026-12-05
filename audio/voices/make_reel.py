#!/usr/bin/env python3
"""Audition reel of the locked voice actors: the narrator names each actor, then the actor's lines, all through the
same dialogue chain used in the episodes. Usage: python3 audio/voices/make_reel.py <takes dir> <out.m4a>"""
import json, os, subprocess, sys
import numpy as np, soundfile as sf
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
CAST = json.load(open(os.path.join(ROOT, 'audio/voices/cast.json')))
LINES = json.load(open(os.path.join(ROOT, 'audio/voices/audition.json')))['lines']
d, out = sys.argv[1], sys.argv[2]
SR = 48000
NAMES = {'captain': 'The captain.', 'elder': 'The old sailor.', 'sailor': 'The sailor.', 'young': 'The young deckhand.',
         'mate': 'The first mate.', 'lass': 'The young woman.'}

def chain(src, fx):
    r = subprocess.run(['ffmpeg', '-v', 'error', '-i', src, '-af', fx, '-ar', str(SR), '-ac', '1', '-f', 'f32le', '-'], capture_output=True, check=True)
    x = np.frombuffer(r.stdout, np.float32).astype(np.float64)
    return x / (np.sqrt(np.mean(x ** 2)) + 1e-9) * 10 ** (CAST['dialogue']['level_dbfs_rms'] / 20)

from kokoro_onnx import Kokoro
k = Kokoro('/tmp/claude-0/kokoro/kokoro-v1.0.onnx', '/tmp/claude-0/kokoro/voices-v1.0.bin')
N = CAST['narrator']; parts = []
gap = lambda s: np.zeros(int(s * SR))
for a in CAST['actors']:
    s, sr = k.create(NAMES[a], voice=N['voice'], speed=N['speed'], lang=N['lang'])
    p = os.path.join(d, f'_name_{a}.wav'); sf.write(p, s, sr)
    parts += [chain(p, N['fx']) * 0.9, gap(0.5)]
    for L in [L for L in LINES if L['who'] == a]:
        parts += [chain(os.path.join(d, L['id'] + '.wav'), CAST['dialogue']['fx']), gap(0.55)]
    parts.append(gap(0.6))
x = np.concatenate(parts); x = x / max(1.0, np.abs(x).max() / 0.95)
raw = os.path.join(d, '_reel.wav'); sf.write(raw, x, SR)
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', raw, '-af', 'loudnorm=I=-16:TP=-1.5', '-c:a', 'aac', '-b:a', '192k', out], check=True)
print('wrote', out, f'{len(x) / SR:.1f}s')
