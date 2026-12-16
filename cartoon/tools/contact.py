#!/usr/bin/env python3
"""Contact sheet for QA: renders frames at the given film times (half size) and tiles them with time labels.
   python3 cartoon/tools/contact.py out.png t1 t2 ...      (or:  --shots 0.1,0.4,0.7,0.95  for every shot)"""
import json, os, subprocess, sys
from PIL import Image, ImageDraw
REPO = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
EP = os.environ.get('EP', 'ep01')
out = sys.argv[1]; args = sys.argv[2:]
env = dict(os.environ, SCALE=os.environ.get('SCALE', '0.5'), STILLS='qa')
if args and args[0] == '--shots':
    fr = [float(x) for x in args[1].split(',')]
    subprocess.run(['node', f'{REPO}/cartoon/render.mjs', 'cues'], check=True, env=env, capture_output=True)
    shots = json.load(open(f'{REPO}/build/cartoon/{EP}/cues.json'))['shots']
    if len(args) > 2: shots = [s for s in shots if any(s['name'].startswith(k) for k in args[2].split(','))]
    times = [round(s['t0'] + (s['t1'] - s['t0']) * f, 2) for s in shots for f in fr]
    cols = len(fr)
else:
    times = [float(x) for x in args]; cols = min(7, len(times))
r = subprocess.run(['node', f'{REPO}/cartoon/render.mjs', 'stills', *map(str, times)], check=True, env=env, capture_output=True, text=True)
files = [l for l in r.stdout.split('\n') if l.endswith('.png')]
ims = [Image.open(f) for f in files]
w, h = ims[0].size; k = float(os.environ.get('K', '0.5')); tw, th = int(w * k), int(h * k)
rows = (len(ims) + cols - 1) // cols
S = Image.new('RGB', (cols * tw, rows * th), 'black'); d = ImageDraw.Draw(S)
for i, (im, t) in enumerate(zip(ims, times)):
    x, y = (i % cols) * tw, (i // cols) * th
    S.paste(im.resize((tw, th)), (x, y)); d.rectangle([x, y, x + 62, y + 16], fill='black'); d.text((x + 3, y + 2), f'{t:.2f}', fill='white')
S.save(out); print(out, S.size)
