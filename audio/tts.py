#!/usr/bin/env python3
"""Synthesize every narration line with Kokoro (Apache-2.0) into build/narration/<id>.wav.
Model files: kokoro-v1.0.onnx + voices-v1.0.bin from github.com/thewh1teagle/kokoro-onnx releases.
Usage: [EP=2] python3 audio/tts.py [model_dir]"""
import json, os, sys
import soundfile as sf
from kokoro_onnx import Kokoro
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
md = sys.argv[1] if len(sys.argv) > 1 else os.environ.get('KOKORO_DIR', '/tmp/claude-0/kokoro')
EP = int(os.environ.get('EP', '1'))
SCRIPT = os.path.join(ROOT, 'script', *([] if EP == 1 else [f'ep{EP}']), 'narration.json')
cfg = json.load(open(SCRIPT))
k = Kokoro(os.path.join(md, 'kokoro-v1.0.onnx'), os.path.join(md, 'voices-v1.0.bin'))
out = os.path.join(ROOT, 'build', *([] if EP == 1 else [f'ep{EP}']), 'narration'); os.makedirs(out, exist_ok=True)
v = cfg['voice']; total = 0
VB = cfg.get('dialogue_voice', {}).get('engine') == 'voicebank'  # Ep6+: dialogue comes from audio/voicebank.py
for L in cfg['lines']:
    if VB and L.get('who'):
        p = os.path.join(out, L['id'] + '.wav')
        L['dur'] = round(sf.info(p).duration, 2) if os.path.exists(p) else 0.0; continue
    vn = L.get('voice', v['name']); sp = L.get('speed', v['speed'])  # dialogue lines carry their own voice
    s, sr = k.create(L['text'], voice=vn, speed=sp * (0.85 if L.get('whisper') else 1), lang='en-gb' if vn[0] == 'b' else 'en-us')
    sf.write(os.path.join(out, L['id'] + '.wav'), s, sr)
    L['dur'] = round(len(s) / sr, 2); total += L['dur']
    print(L['id'], L['dur'])
print('total speech', round(total, 1))
for X in cfg.get('extras', []):  # in-world voices (guard, captain)
    s, sr = k.create(X['text'], voice=X['voice'], speed=X['speed'], lang='en-us' if X['voice'][0] == 'a' else 'en-gb')
    sf.write(os.path.join(out, X['id'] + '.wav'), s, sr)
json.dump({l['id']: l['dur'] for l in cfg['lines']}, open(os.path.join(out, 'durations.json'), 'w'), indent=1)
