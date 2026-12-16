#!/usr/bin/env python3
"""The anime short's voice audition reel: the chosen take of every audition voice, cleaned (level only, nothing
stretched or pitch-shifted, dry), one after another, with mouth shapes for the talking busts.
  python3 audio/brothers_reel.py <takes_dir> <best.json>  -> build/brothers/reel/{aud/*.wav, soundtrack.wav, reel.json}"""
import json, os, subprocess, sys
import numpy as np, soundfile as sf, librosa
from scipy import signal
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC, BEST = sys.argv[1], json.load(open(sys.argv[2]))
OUT = os.path.join(ROOT, 'build', 'brothers', 'reel'); AUD = os.path.join(OUT, 'aud'); os.makedirs(AUD, exist_ok=True)
SR = 48000
TEXT = {'kaito': "I didn't come here to talk, Daichi. I came here because he sent me.",
        'boss': "Family is everything, Kaito. That's why it has to be you.",
        'daichi': "Hey, you look terrible! Come on, sit down, the ramen's getting cold."}
ORDER = ['kaito', 'boss', 'daichi']


def mouth(y):
    hop = SR // 24; n = int(np.ceil(len(y) / hop)); yy = np.pad(y, (0, n * hop - len(y)))
    rms = np.sqrt((yy.reshape(n, hop) ** 2).mean(1))
    m = np.clip((rms / (np.percentile(rms, 95) + 1e-9) - 0.12) / 0.75, 0, 1) ** 0.85
    for i in range(1, n): m[i] = max(m[i], m[i - 1] * 0.55)
    m = np.roll(m, -1); m[-1] = 0
    return [round(float(v), 2) for v in m]


t, seq = 0.5, []
for role in ORDER:
    for opt, tag in ((1, 'A'), (2, 'B')):
        k = BEST[f'{role}_{tag}'][0]
        y, sr = sf.read(os.path.join(SRC, f'take_{role}_{tag}{k}.wav'))
        if y.ndim > 1: y = y.mean(1)
        y = librosa.resample(y, orig_sr=sr, target_sr=SR); y, _ = librosa.effects.trim(y, top_db=40)
        y = signal.sosfilt(signal.butter(2, 70, 'highpass', fs=SR, output='sos'), y - y.mean())
        r = np.sqrt(np.mean(y[np.abs(y) > 0.02 * np.abs(y).max()] ** 2)); y = y / (r + 1e-9) * 0.1
        y = np.concatenate([np.zeros(int(0.02 * SR)), y, np.zeros(int(0.05 * SR))])
        sf.write(os.path.join(AUD, f'{role}_voice{opt}.wav'), y, SR, subtype='PCM_16')
        seq.append({'id': role, 'opt': opt, 'at': round(t, 3), 'dur': round(len(y) / SR, 3), 'line': TEXT[role], 'm': mouth(y)})
        t += len(y) / SR + 1.6
DUR = round(t + 0.2, 2)
mix = np.zeros(int(DUR * SR))
for q in seq:
    y, _ = sf.read(os.path.join(AUD, f"{q['id']}_voice{q['opt']}.wav")); i = int(q['at'] * SR); mix[i:i + len(y)] += y
raw = os.path.join(OUT, 'raw.wav'); sf.write(raw, np.vstack([mix, mix]).T, SR, subtype='PCM_16')
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', raw, '-af', 'loudnorm=I=-16:TP=-1.5:LRA=11', '-ar', str(SR), os.path.join(OUT, 'soundtrack.wav')], check=True)
json.dump({'dur': DUR, 'seq': seq}, open(os.path.join(OUT, 'reel.json'), 'w'))
print('reel', DUR, 's')
