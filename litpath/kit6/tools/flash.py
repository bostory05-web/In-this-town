# frames that jump away from both neighbours (black or flash frames), found on a tiny copy of the finished film
import subprocess, sys, numpy as np
f = sys.argv[1]; w, h = 54, 96
b = subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-vf', f'scale={w}:{h}', '-pix_fmt', 'gray', '-f', 'rawvideo', '-'], capture_output=True).stdout
a = np.frombuffer(b, np.uint8).reshape(-1, h, w).astype(float); n = len(a); out = []
for i in range(1, n - 1):
    for g in (1, 2, 4, 6):
        if i + g >= n: continue
        d0 = np.abs(a[i] - a[i - 1]).mean(); d1 = np.abs(a[i + g] - a[i - 1]).mean()
        if d0 > 9 and d1 < d0 * .45: out.append((round(i / 60, 2), g, round(d0, 1), round(d1, 1))); break
print(f.split('/')[-1], n, 'frames; sudden and back again:', out[:30]); print('frozen >0.5 s:', [round(i / 60, 2) for i in range(30, n, 15) if np.abs(a[i] - a[i - 30]).mean() < .05])
