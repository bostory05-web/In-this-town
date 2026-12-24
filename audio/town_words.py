#!/usr/bin/env python3
"""Can every word of the finished film be heard through the music and effects? Whisper listens to the mix: town_words.py <film.mp4> (EP=<ep>)"""
import json, os, re, subprocess, sys
import numpy as np
from faster_whisper import WhisperModel
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); L = json.load(open(f"{R}/script/ep{os.environ['EP']}/narration.json"))['lines']; TL = json.load(open(f"{R}/build/ep{os.environ['EP']}/timeline.json"))
NUM = {'10': 'ten', '12': 'twelve', '40': 'forty', '5': 'five', '9': 'nine', '6': 'six', '3': 'three', '10th': 'tenth', '1': 'one', '2': 'two'}
norm = lambda s: [NUM.get(w, w) for w in re.sub(r"[^a-z0-9' ]", ' ', s.lower().replace('’', "'")).split()]
x = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', sys.argv[1], '-ac', '1', '-ar', '16000', '-f', 'f32le', '-'], capture_output=True).stdout, np.float32)
h = norm(' '.join(s.text for s in WhisperModel('small.en', device='cpu', compute_type='int8', cpu_threads=int(os.environ.get('THREADS', 1))).transcribe(x, language='en')[0])); t = norm(' '.join(l['text'] for l in L))
import difflib
m = difflib.SequenceMatcher(None, t, h, autojunk=False); bad = [(' '.join(t[a:b]), ' '.join(h[c:d])) for o, a, b, c, d in m.get_opcodes() if o != 'equal']; print(f'words: {len(t)} written, {round(m.ratio() * 100)}% heard the same; differences (written -> heard):', bad or 'none')
