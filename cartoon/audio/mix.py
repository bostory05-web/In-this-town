"""Mix the episode's soundtrack: reads build/cartoon/<ep>/cues.json (written by `node cartoon/render.mjs cues`),
renders every sound cue from synth.SFX, the score from compose.py and a steady low night ambience, and writes
build/cartoon/<ep>/mix.wav (48 kHz stereo). Also exports each sound and the music/sfx stems to the asset folder.
  python3 cartoon/audio/mix.py [ep01] [--assets output/cartoon/ep01/sound]"""
import json, os, sys
import numpy as np
import soundfile as sf
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from synth import SR, SFX, lp, norm
from compose import score

REPO = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
EP = sys.argv[1] if len(sys.argv) > 1 and not sys.argv[1].startswith('--') else 'ep01'
ASSETS = sys.argv[sys.argv.index('--assets') + 1] if '--assets' in sys.argv else None
B = os.path.join(REPO, 'build', 'cartoon', EP)
info = json.load(open(os.path.join(B, 'cues.json')))
D = info['duration']
n = int(D * SR) + SR
sfx = np.zeros((n, 2)); mus = np.zeros((n, 2)); amb = np.zeros((n, 2))


def place(bus, t, x, pan=0.0, gain=1.0):
    i = int(t * SR)
    if i >= n: return
    x = x[: n - i] * gain
    l, r = np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)  # constant-power pan
    bus[i:i + len(x), 0] += x * l * 1.4142
    bus[i:i + len(x), 1] += x * r * 1.4142


rng = np.random.default_rng(2026)
LEVEL = 0.32  # every effect is normalised, then scaled by its cue gain and this level
made = {}
for c in info['cues']:
    name = c['name']
    if name not in SFX:
        print('missing sfx:', name); continue
    kw = {'dur': c['dur']} if 'dur' in c else {}
    x = norm(SFX[name](rng, **kw), 1.0)
    made.setdefault(name, x)
    place(sfx, c['t'], x, c.get('pan', 0.0), c.get('gain', 1.0) * LEVEL)

for t, x, pan, g in score(info['music']):
    place(mus, t, np.asarray(x, dtype=np.float64), pan, g * 0.42)

# Ambience: steady and low (no swells, no left-right movement). Night crickets until the dawn shot, then birds.
dawn = next(s['t0'] for s in info['shots'] if s['name'].startswith('12')) + 1.0
night = norm(SFX['crickets'](rng, dur=dawn + 0.5), 1.0) * 0.05
place(amb, 0.0, night, 0.0, 1.0)
birds = norm(SFX['birds'](rng, dur=D - dawn), 1.0) * 0.06
place(amb, dawn, birds, 0.0, 1.0)

mix = sfx + mus + amb
mix = mix[: int(D * SR)]
pk = np.max(np.abs(mix)); mix = mix / pk * 0.89 if pk > 0.89 else mix
os.makedirs(B, exist_ok=True)
sf.write(os.path.join(B, 'mix.wav'), mix.astype(np.float32), SR)
print('wrote', os.path.join(B, 'mix.wav'), f'{D:.2f}s peak {np.max(np.abs(mix)):.2f}')
if ASSETS:
    os.makedirs(os.path.join(ASSETS, 'sfx'), exist_ok=True)
    for k, x in made.items():
        sf.write(os.path.join(ASSETS, 'sfx', f'{k}.wav'), (x[: int(6 * SR)] * 0.8).astype(np.float32), SR, subtype='PCM_16')
    for k, bus in (('music', mus), ('sfx', sfx), ('ambience', amb)):
        sf.write(os.path.join(ASSETS, f'stem_{k}.wav'), (bus[: int(D * SR)] / max(1e-9, np.max(np.abs(bus))) * 0.89).astype(np.float32), SR, subtype='PCM_16')
    print('exported', len(made), 'sfx + 3 stems to', ASSETS)
