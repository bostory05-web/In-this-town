#!/usr/bin/env python3
"""openmix.py <ev.json> <out.wav> : (env MIX = the film's mix, STEM = its effects alone (.npy), OPEN = open.json) puts the sound of the cold open in front: the
real effects of every cut, drums on the cuts and a rise that lets go when the story starts."""
import os, sys, json; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from snd import *
sp = json.load(open(os.environ['OPEN'])); st = np.load(os.environ['STEM']); E1 = sp['end']; n1 = int(E1 * SR); cuts = sp['cuts']; T2 = n1 + int(.7 * SR)
raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', os.environ['MIX'], '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-'], capture_output=True, check=True).stdout; mix = np.frombuffer(raw, np.float32).reshape(-1, 2).astype(float).copy()
o = np.zeros((T2, 2)); ends = [c[0] for c in cuts[1:]] + [E1]
for c, e in zip(cuts, ends):
    a, L = int(c[1] * SR), int((e - c[0]) * SR); s = st[a:a + L].astype(float).copy(); k = int(.006 * SR); s[:k] *= np.linspace(0, 1, k)[:, None]; s[-k:] *= np.linspace(1, 0, k)[:, None]
    s /= max(np.percentile(np.abs(s), 99.7), .12 * np.abs(st).max()) + 1e-9; i = int(c[0] * SR); o[i:i + L] += s * .62
beats = sorted({0., .5, 1., 1.5, *[c[0] for c in cuts]})
for b in beats: kick(b, 1.0 if any(abs(b - c[0]) < .01 for c in cuts) else .55)
for i, c in enumerate(cuts): fx.add(c[0], F(S('boomfar', 0, .8, 1.15), 800), .9); i and fx.add(c[0] - .1, S('whoosh', pitch=1.5), .35); fx.add(c[0], S(('slam', 'punch', 'thud2')[i % 3], 0, .5, 1.15), (1.0, .8, .8)[i % 3]); clap(c[0], .28 if i else .4)
for i, b in enumerate(np.arange(0, E1 - .05, .125)): fx.add(b, F(S('clocktick', 0, .1, 1.6), 1500, 'high'), .10 + .16 * b / E1, .3 * (-1) ** i)
for m, g in ((33, .20), (40, .13), (45, .10)): mu.add(0, strings(m, E1, .05, .15), g)
for i, b in enumerate(np.arange(1., E1, .25)): mu.add(b, strings(57 + 2 * i, .3), .07 + .03 * i)
w = S('whoosh', pitch=.8)[::-1]; fx.add(max(0, E1 - len(w) / SR), w, .5); fx.add(E1, F(S('boomfar', 0, 1.2, .9), 700), .9)
b = (room(mu) * .55 + room(fx) * .8)[:T2]; b /= np.percentile(np.abs(b[:n1]), 99.5) + 1e-9; o += b * .62; o = F(o, 34, 'high'); o += .3 * F(o, 2500, 'high', 1); o = np.tanh(o * .95) * .78
rms = lambda x: np.sqrt((x ** 2).mean()); w2 = [rms(mix[i:i + 2 * SR]) for i in range(2 * SR, len(mix) - 2 * SR, SR)]; o *= min(np.percentile(w2, 85) / rms(o[:n1]), .8 / np.abs(o).max())
tail = np.ones(T2); tail[n1:] = np.linspace(1, 0, T2 - n1) ** 2 * .6; o *= tail[:, None]; k = int(.02 * SR); mix[:n1 - k] = 0; mix[n1 - k:n1] *= np.linspace(0, 1, k)[:, None]; o[:int(.002 * SR)] *= np.linspace(0, 1, int(.002 * SR))[:, None]
mix[:T2] += o; mix *= min(1, .82 / np.abs(mix).max()); print('open %.1f dB, film %.1f dB, peak %.2f' % (20 * np.log10(rms(mix[:n1])), 20 * np.log10(rms(mix[n1:])), 20 * np.log10(np.abs(mix).max())))
wf.write(sys.argv[2] + '.raw.wav', SR, mix.astype(np.float32)); subprocess.run(['ffmpeg', '-nostdin', '-y', '-v', 'error', '-i', sys.argv[2] + '.raw.wav', '-ac', '2', '-c:a', 'pcm_s24le', sys.argv[2]], check=True)
