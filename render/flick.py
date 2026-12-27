"""flick.py <dir> <sheet.png> [names file: "name t" a line]: true flicker of the pictures of `render.mjs flick`. A pixel that goes A-B-A within 1/600 s is aliasing or z-fighting, never motion. Prints 1e-4 of the picture per frame, worst first, and a sheet of the 12 worst (magenta = flicker)."""
import sys, glob, os, numpy as np
from PIL import Image, ImageDraw
from concurrent.futures import ThreadPoolExecutor
d = sys.argv[1]; T = sorted({os.path.basename(f)[1:7] for f in glob.glob(d + '/f*_0.png')}); N = dict((f'{float(l.split()[1]):06.2f}', l.split()[0]) for l in open(sys.argv[3])) if len(sys.argv) > 3 else {}
def one(t):
    q = np.stack([np.asarray(Image.open(f'{d}/f{t}_{i}.png').convert('L')).astype(np.int16) for i in range(5)]); m = np.zeros(q.shape[1:], int)
    for i in range(1, 4): m += (abs(q[i] - q[i - 1]) > 16) & (abs(q[i] - q[i + 1]) > 16) & (np.sign(q[i] - q[i - 1]) == np.sign(q[i] - q[i + 1]))
    return m.sum() / 3 / m.size * 1e4, t, np.argwhere(m > 0)
R = sorted(ThreadPoolExecutor(2).map(one, T), key=lambda r: -r[0]); print(' '.join(f'{N.get(t, "")}@{float(t):g}:{v:.2f}' for v, t, _ in R[:40])); print('shots', len(R), 'over 1:', sum(v > 1 for v, _, _ in R), 'over 3:', sum(v > 3 for v, _, _ in R))
# SKIP=12 shows the next twelve
S = Image.new('RGB', (1920, 1080))
for k, (v, t, a) in enumerate(R[int(os.environ.get('SKIP', 0)):][:12]):
    p = np.asarray(Image.open(f'{d}/f{t}_2.png').convert('RGB')).copy() // 2
    for dy in range(-2, 3):
        for dx in range(-2, 3): p[np.clip(a[:, 0] + dy, 0, p.shape[0] - 1), np.clip(a[:, 1] + dx, 0, p.shape[1] - 1)] = (255, 0, 255)
    im = Image.fromarray(p).resize((480, 270)); ImageDraw.Draw(im).text((4, 3), f'{N.get(t, "")} {t} {v:.1f}', fill=(255, 255, 0)); S.paste(im, (k % 4 * 480, k // 4 * 270))
S.save(sys.argv[2])
