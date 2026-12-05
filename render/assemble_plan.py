#!/usr/bin/env python3
"""Build an edit's picture from frames that are already rendered plus a few new renders, without re-rendering
the whole film. The plan (build/epN/cut/plan_*.json) lists pieces in output order:
  ['v2', first frame in the earlier cut's video, n]  or  ['render', first film frame, n]
New renders sit in r3_<chunk>.mp4 (one per chunk, pieces back to back; r3_src.json maps piece -> (chunk, offset)).
Each piece is cut frame-exactly (seek to half a frame before it) and the pieces are joined.
Usage: EP=5 python3 render/assemble_plan.py plan_v3.json video_v2.mp4 video_v3.mp4"""
import json, os, subprocess, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
B = os.path.join(ROOT, 'build', f"ep{os.environ.get('EP', '5')}", 'cut')
plan = json.load(open(os.path.join(B, sys.argv[1])))
old, out = os.path.join(B, sys.argv[2]), os.path.join(B, sys.argv[3])
src = {int(k): v for k, v in json.load(open(os.path.join(B, 'r3_src.json'))).items()}
pd = os.path.join(B, 'pieces'); os.makedirs(pd, exist_ok=True)
lst = []
def frames(p):
    r = subprocess.run(['ffprobe', '-v', 'error', '-count_frames', '-select_streams', 'v', '-show_entries', 'stream=nb_read_frames',
                        '-of', 'csv=p=0', p], capture_output=True, text=True).stdout.strip()
    return int(r) if r.isdigit() else -1
ONLY = os.environ.get('ONLY')  # e.g. ONLY=v2: cut the pieces of the earlier video now, the new renders later
for i, (kind, a, n) in enumerate(plan):
    p = os.path.join(pd, f'p{i:03d}.mp4'); lst.append(f"file '{p}'\n")
    if (ONLY and kind != ONLY) or (os.path.exists(p) and frames(p) == n): continue
    if kind == 'v2': f, k = old, a
    else: c, off = src[i]; f, k = os.path.join(B, f'r3_{c}.mp4'), off
    ss = max(0.0, (k - 0.5) / 24)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', f'{ss:.6f}', '-i', f, '-frames:v', str(n), '-an', '-r', '24',
                    '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '14', '-pix_fmt', 'yuv420p', p], check=True)
    if frames(p) != n: sys.exit(f'piece {i}: wanted {n} frames, got {frames(p)}')
if ONLY: sys.exit(f'cut the {ONLY} pieces')
open(os.path.join(pd, 'list.txt'), 'w').write(''.join(lst))
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', os.path.join(pd, 'list.txt'), '-c', 'copy', out], check=True)
print('wrote', out, sum(p[2] for p in plan), 'frames')
