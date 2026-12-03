#!/usr/bin/env python3
"""Find flicker (z-fighting, crawling shadow edges) in a rendered video.
A pixel flickers when it jumps between consecutive frames and then jumps back:
|a-b| > T and |b-c| > T but |a-c| small. Real motion doesn't come back.
Usage: python3 render/flicker.py video.mp4 [outdir] [shots.json]"""
import sys, os, json, subprocess
import numpy as np
src = sys.argv[1]; out = sys.argv[2] if len(sys.argv) > 2 else 'flicker'
os.makedirs(out, exist_ok=True)
W, H, T = 640, 360, 26
p = subprocess.Popen(['ffmpeg', '-loglevel', 'error', '-i', src, '-vf', f'scale={W}:{H},format=gray', '-f', 'rawvideo', '-'], stdout=subprocess.PIPE)
n = W * H; prev2 = prev = None; i = 0; per = []; heat = np.zeros((H, W), np.float32); worst = []
while True:
    b = p.stdout.read(n)
    if len(b) < n: break
    c = np.frombuffer(b, np.uint8).reshape(H, W).astype(np.int16)
    if prev2 is not None:
        f = (np.abs(prev2 - prev) > T) & (np.abs(prev - c) > T) & (np.abs(prev2 - c) < T // 2)
        k = int(f.sum()); per.append(k); heat += f
        if k > 60: worst.append((k, i - 1, f))
        worst = sorted(worst, key=lambda x: -x[0])[:12]
    prev2, prev = prev, c; i += 1
per = np.array(per); fps = 24
print(f'frames {i}  mean flicker px/frame {per.mean():.1f}  frames with >60px: {(per > 60).sum()}')
for k, fi, f in worst:
    t = fi / fps
    img = subprocess.run(['ffmpeg', '-loglevel', 'error', '-ss', f'{t:.3f}', '-i', src, '-frames:v', '1', '-vf', f'scale={W}:{H}', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], capture_output=True).stdout
    a = np.frombuffer(img, np.uint8).reshape(H, W, 3).copy() // 2
    a[f] = [255, 0, 255]
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-i', '-', os.path.join(out, f'flick_{t:07.2f}.png')], input=a.tobytes())
    print(f'  t={t:7.2f}s  {k} px')
# per-second profile
sec = [int(per[s * fps:(s + 1) * fps].sum()) for s in range(len(per) // fps)]
json.dump({'per_second': sec}, open(os.path.join(out, 'profile.json'), 'w'))
top = sorted(range(len(sec)), key=lambda s: -sec[s])[:15]
print('worst seconds:', ', '.join(f'{s}s:{sec[s]}' for s in sorted(top)))
