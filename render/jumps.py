"""jumps.py <ep> <film or parts a.mp4:start ...> [-s sheet.png]: every frame of a film, looked at by the computer. Inside a shot nothing may pop: a block that changes a lot in ONE frame while it stands still before and after is listed
(things that appear, vanish or snap). Also lists shots whose first or last frame is an odd one out (a cut that is one frame late), black or empty frames, and stretches where nothing moves at all."""
import sys, subprocess, numpy as np
from PIL import Image, ImageDraw
W, H, FPS, BL = 216, 384, 30, 12; ep = sys.argv[1]; a = [x for x in sys.argv[2:]]; sheet = a[a.index('-s') + 1] if '-s' in a else None; a = a[:a.index('-s')] if sheet else a
SH = [(float(l.split()[0]), float(l.split()[1]), l.split()[3]) for l in open(f'build/ep{ep}/shots.txt') if l[:1].isdigit()]; fr = {}
for q in a:
    f, t0 = q.rsplit(':', 1) if ':' in q else (q, 0); raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-vf', f'scale={W}:{H}:flags=area', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], capture_output=True).stdout; x = np.frombuffer(raw, np.uint8).reshape(-1, H, W, 3)
    for i in range(len(x)): fr[round(float(t0) * FPS) + i] = x[i]
idx = sorted(fr); print(len(idx), 'frames', idx[0], idx[-1]); hits = []
bk = lambda d: d[:H // BL * BL, :W // BL * BL].reshape(H // BL, BL, W // BL, BL).mean((1, 3))
for t0, t1, n in SH:
    i0, i1 = round(t0 * FPS), round(t1 * FPS); ii = [i for i in range(i0, i1) if i in fr]
    if len(ii) < 4: continue
    x = np.stack([fr[i].astype(np.int16) for i in ii]); d = np.abs(np.diff(x, axis=0)).max(-1).astype(np.float32); b = np.stack([bk(q) for q in d]); cap = slice(int(0.735 * H / BL), int(0.84 * H / BL)); b[:, cap] = 0; m = b.mean((1, 2))
    still = [i for i in range(len(m)) if m[i] < 0.12]
    if len(still) > 0.6 * len(m): print(f'  {n}: hardly anything moves ({len(still)} of {len(m)} frames)')
    if m[0] > 6 * max(0.5, np.median(m)) and m[0] > 9: print(f'  {n}: first frame differs a lot from the second ({m[0]:.1f})')
    if m[-1] > 6 * max(0.5, np.median(m)) and m[-1] > 9: print(f'  {n}: last frame differs a lot from the one before ({m[-1]:.1f})')
    for k in range(1, len(b) - 1):
        o = np.maximum(b[k - 1], b[k + 1]); s = (b[k] > 16) & (o < 0.3 * b[k])
        if s.sum() >= 2: hits.append((float((b[k] * s).sum()), n, ii[k + 1], np.argwhere(s), ii[k]))
    lum = x.mean((1, 2, 3)); [print(f'  {n}: dark frame {ii[k]}') for k in range(len(lum)) if lum[k] < 7]
hits.sort(key=lambda h: -h[0]); print(len(hits), 'pops'); print(' '.join(f'{n}@{i / FPS:.2f}({v:.0f})' for v, n, i, _, _ in hits[:60]))
if sheet and hits:
    k = min(20, len(hits)); S = Image.new('RGB', (10 * W, ((k + 4) // 5) * H))
    for j, (v, n, i, p, i0) in enumerate(hits[:k]):
        for c, q in ((0, i0), (1, i)):
            im = Image.fromarray(fr[q]); D = ImageDraw.Draw(im); [D.rectangle((x * BL, y * BL, x * BL + BL, y * BL + BL), outline=(255, 0, 255)) for y, x in p] if c else None; D.text((3, 3), f'{n} {q / FPS:.2f}', fill=(255, 255, 0)); S.paste(im, ((j % 5) * 2 * W + c * W, (j // 5) * H))
    S.save(sheet)
