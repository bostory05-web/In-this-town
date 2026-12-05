#!/usr/bin/env python3
"""Render an edit (build/epN/cut/edl.json) at 1080p in parallel chunks with render.mjs `cut`, then join.
Usage: EP=5 python3 render/render_edl.py [workers] [W H]"""
import json, os, subprocess, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
EP = os.environ.get('EP', '5'); B = os.path.join(ROOT, 'build', f'ep{EP}', 'cut')
nw = int(sys.argv[1]) if len(sys.argv) > 1 else 4
W, H = (sys.argv[2], sys.argv[3]) if len(sys.argv) > 3 else ('1920', '1080')
segs = json.load(open(os.path.join(B, 'edl.json')))['segments']
frames = [(s['from'], round((s['to'] - s['from']) * 24)) for s in segs]
total = sum(n for _, n in frames); per = -(-total // nw)
chunks, cur, room = [[]], 0, per
for f0, n in frames:
    while n > 0:
        take = min(n, room)
        chunks[-1].append({'from': round(f0, 5), 'to': round(f0 + take / 24, 5)})
        f0 += take / 24; n -= take; room -= take
        if room == 0 and len(chunks) < nw: chunks.append([]); room = per
chunks = [c for c in chunks if c]
procs = []
for i, c in enumerate(chunks):
    j = os.path.join(B, f'chunk{i}.json'); json.dump(c, open(j, 'w'))
    log = open(os.path.join(B, f'chunk{i}.log'), 'w')
    env = dict(os.environ, EP=EP, W=W, H=H)
    procs.append(subprocess.Popen(['node', 'render/render.mjs', 'cut', j, os.path.join(B, f'chunk{i}.mp4')], cwd=ROOT, env=env, stdout=log, stderr=subprocess.STDOUT))
    print('chunk', i, sum(round((s['to'] - s['from']) * 24) for s in c), 'frames', flush=True)
bad = [i for i, p in enumerate(procs) if p.wait() != 0]
if bad: sys.exit(f'chunks failed: {bad}')
open(os.path.join(B, 'chunks.txt'), 'w').write(''.join(f"file 'chunk{i}.mp4'\n" for i in range(len(chunks))))
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', os.path.join(B, 'chunks.txt'), '-c', 'copy', os.path.join(B, 'video.mp4')], check=True)
print('wrote', os.path.join(B, 'video.mp4'), total, 'frames')
