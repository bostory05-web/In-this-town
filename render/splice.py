#!/usr/bin/env python3
"""EP=21 render/splice.py plan.txt [out.mp4]: puts the finished picture together from the rendered parts, without a new encode.
plan.txt, one part per line in film order: "name first" (first = the film frame the part starts at). A later line may start inside an
earlier part: that part is cut there (the cut must be a key frame: every shot start is one), and "name first from" starts reading a part at
film frame `from` (again a key frame). The last line is "END frame". Checks: no gap, key frames, one extradata hash, the frame count."""
import os, subprocess as sp, sys
EP = os.environ['EP']; B = f'build/ep{EP}'; run = lambda *a: sp.run(a, check=True, capture_output=True, text=True).stdout
L = [l.split() for l in open(sys.argv[1]) if l.strip() and l[0] != '#']; out = sys.argv[2] if len(sys.argv) > 2 else f'{B}/video.mp4'
end = int(L[-1][1]); P = [(a[0], int(a[1]), int(a[2]) if len(a) > 2 else int(a[1])) for a in L[:-1]]; os.makedirs(f'{B}/cut', exist_ok=True); lst, hashes, total = [], set(), 0
for i, (n, first, frm) in enumerate(P):
    to = P[i + 1][2] if i + 1 < len(P) else end; src = f'{B}/{n}.mp4'; a, k = frm - first, to - frm
    pk = [l.split(',') for l in run('ffprobe', '-v', 'error', '-select_streams', 'v', '-show_entries', 'packet=pts_time,flags', '-of', 'csv=p=0', src).split()]
    N = len(pk); key = {round(float(t) * 24) for t, f, *_ in pk if 'K' in f}
    assert a >= 0 and k > 0 and a + k <= N, f'{n}: has {N} frames from {first}, asked {frm} to {to}'
    assert a in key and (a + k == N or a + k in key), f'{n}: no key frame at {frm} or {to} (keys {sorted(x + first for x in key)})'
    if a or k < N:
        dst = f'{B}/cut/{i:02d}_{n}.mp4'; sp.run(['ffmpeg', '-y', '-loglevel', 'error', *(['-ss', f'{a / 24 + 0.004:.4f}'] if a else []), '-i', src, '-frames:v', str(k), '-c', 'copy', dst], check=True)
        got = int(run('ffprobe', '-v', 'error', '-count_packets', '-select_streams', 'v', '-show_entries', 'stream=nb_read_packets', '-of', 'csv=p=0', dst).strip().strip(',')); assert got == k, f'{n}: cut gave {got} of {k}'
    else: dst = src
    hashes.add([l for l in run('ffprobe', '-v', 'error', '-show_data_hash', 'md5', '-show_streams', '-select_streams', 'v', dst).split('\n') if 'extradata_hash' in l][0])
    lst.append(f"file '{os.path.abspath(dst)}'"); total += k; print(f'{n:6s} {frm:6d} - {to:6d}  {k} frames', '(cut)' if dst != src else '')
assert len(hashes) == 1, hashes
open(f'{B}/parts.txt', 'w').write('\n'.join(lst) + '\n'); sp.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', f'{B}/parts.txt', '-c', 'copy', out], check=True)
n = int(run('ffprobe', '-v', 'error', '-count_packets', '-select_streams', 'v', '-show_entries', 'stream=nb_read_packets', '-of', 'csv=p=0', out).strip().strip(',')); print('frames', n, 'planned', total); assert n == total == end - P[0][2]
print('SPLICE_OK')
