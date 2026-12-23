#!/usr/bin/env python3
"""The library of REAL recorded sounds (since Ep21): CC0 clips of FSD50K (Freesound users), cut to the useful part,
cleaned (high-pass, soft ends) and levelled to one peak, saved as audio/sfx/<name>.flac (48 kHz mono) with the list of
sources in audio/sfx/README.md. Raw clips: https://huggingface.co/datasets/Fhrozen/FSD50k (resolve/main/clips/<split>/<id>.wav).

  python3 audio/sfx_make.py <folder with the raw clips> <folder with dev.json, eval.json>"""
import json, os, sys
import numpy as np, soundfile as sf
from scipy import signal
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'sfx'); SR = 48000
# name: (split, id, from, to, high-pass Hz, soft start s, soft end s)
C = {
 'step1': ('dev', 422756, .0, .16, 60, .002, .05), 'step2': ('dev', 422756, .47, .6, 60, .002, .05), 'step3': ('dev', 422762, .02, .2, 60, .002, .06), 'step4': ('dev', 422762, .36, .5, 60, .002, .05),
 'stepcave1': ('dev', 422856, .14, .72, 60, .004, .2), 'stepcave2': ('dev', 422856, .88, 1.5, 60, .004, .25),
 'run': ('eval', 418545, 1.1, 11.6, 60, .01, .1), 'runheavy': ('eval', 257700, .0, 6.2, 50, .01, .1), 'boots': ('dev', 420400, 2.1, 5.9, 50, .01, .1),
 'goat1': ('dev', 273911, .4, 1.7, 180, .02, .15), 'goat2': ('dev', 273911, 3.2, 4.2, 180, .02, .15), 'goat3': ('dev', 200333, 1.35, 2.2, 180, .02, .15), 'goat4': ('dev', 200333, 4.8, 5.6, 180, .02, .15),
 'boomfar': ('dev', 149966, 0, 4.4, 24, .001, 1.0), 'rumble': ('dev', 366086, 0, 11.0, 24, .05, 2.5), 'boomroll': ('dev', 147584, 0, 3.2, 24, .01, .6),
 'debris1': ('dev', 132929, 0, 7.4, 30, .002, .8), 'debris2': ('dev', 367622, 0, 5.0, 30, .002, .8), 'crash': ('dev', 388329, .12, 3.4, 30, .002, .5), 'rubble': ('dev', 132929, 2.6, 7.4, 120, .1, .8),
 'grind': ('dev', 340608, .2, 3.5, 60, .1, .4), 'scrape': ('dev', 391752, .1, 1.9, 90, .05, .2), 'scrape2': ('dev', 391752, 2.95, 4.35, 90, .05, .2),
 'twang': ('dev', 340293, 0, 1.4, 40, .001, .5), 'strain': ('dev', 159645, .5, 6.6, 120, .02, .2), 'crack1': ('dev', 144890, 1.0, 1.35, 90, .002, .1), 'crack2': ('dev', 400653, .1, .75, 90, .002, .1), 'cracks': ('dev', 400653, 5.2, 7.2, 90, .01, .2), 'cracks2': ('dev', 400653, 8.4, 11.0, 90, .01, .2),
 'olddoor': ('dev', 376477, .35, 6.6, 60, .005, .5), 'bigdoor': ('dev', 273466, .2, 6.2, 60, .02, .3), 'doorshut': ('dev', 402465, 2.95, 3.8, 40, .004, .25), 'doorknock': ('dev', 83241, .25, 1.25, 40, .003, .3), 'slam': ('dev', 406197, .28, 2.2, 40, .003, .5), 'doorclose': ('dev', 402523, .95, 1.8, 40, .003, .3),
 'flush': ('dev', 176744, 1.7, 7.6, 60, .02, 1.0), 'jarbreak': ('dev', 430702, .4, 2.0, 80, .003, .3), 'clay': ('dev', 214191, .02, .4, 120, .003, .1), 'clay2': ('dev', 214191, .46, .75, 120, .003, .1), 'lid': ('dev', 389685, .78, 1.6, 90, .003, .25), 'jarroll': ('dev', 378848, .03, .85, 80, .003, .2),
 'splat': ('dev', 402402, .0, .35, 60, .004, .08), 'splat2': ('dev', 361030, 0, .5, 50, .002, .1), 'squelch': ('dev', 148972, .15, .5, 80, .01, .1), 'slurp': ('dev', 365844, .0, 6.0, 90, .02, .3),
 'snort1': ('dev', 397236, .38, 1.0, 60, .02, .12), 'snort2': ('dev', 397236, 1.8, 2.45, 60, .02, .12), 'grunt': ('dev', 233173, .75, 1.7, 40, .02, .2), 'moan': ('dev', 233146, .45, 1.72, 40, .03, .15), 'moo': ('dev', 233133, .7, 2.0, 40, .05, .1),
 'coin': ('dev', 423339, 0, 1.55, 300, .001, .2), 'coinspin': ('dev', 407144, 8.4, 15.4, 300, .02, .2), 'crickets': ('dev', 129678, 0, 15.4, 900, .3, .3), 'cork': ('dev', 434143, .62, .98, 60, .001, .12), 'cork2': ('dev', 434143, 3.4, 3.8, 60, .001, .12),
 'drip1': ('dev', 249806, .15, 1.2, 200, .003, .4), 'drip2': ('dev', 422873, .42, .9, 200, .003, .2), 'drip3': ('dev', 249806, 2.05, 2.4, 200, .003, .1), 'fire': ('dev', 410404, 0, 16.5, 150, .1, .2),
 'bell': ('dev', 90988, 0, .8, 200, .001, .3), 'chew': ('dev', 215639, .15, 2.4, 150, .02, .1), 'chew2': ('dev', 390800, 4.6, 7.6, 150, .02, .1),
 'thud': ('dev', 389665, .45, 1.3, 40, .003, .3), 'thud2': ('dev', 332668, .03, .45, 30, .003, .1), 'bonk': ('dev', 398399, .16, .6, 60, .002, .2), 'punch': ('dev', 348243, 0, .45, 40, .002, .1), 'mattress': ('dev', 405705, .0, .5, 30, .004, .15), 'poof': ('dev', 336487, .0, .9, 24, .004, .3), 'thump': ('dev', 400188, 1.65, 2.3, 24, .004, .15),
 'whoosh': ('dev', 402194, .05, 1.0, 90, .05, .3), 'whoosh2': ('dev', 389458, .02, .6, 90, .05, .2), 'gasp': ('dev', 414213, .48, .95, 120, .01, .08), 'wind': ('dev', 400992, .1, 9.2, 60, .4, .8), 'paper': ('dev', 405320, .1, 2.6, 150, .02, .2), 'coal': ('dev', 386145, .02, .76, 100, .02, .15), 'zip': ('dev', 393456, .02, .82, 120, .01, .05), 'drawer': ('dev', 389682, 0, .9, 60, .003, .1),
 # Ep22: a ship, a storm, swords
 'clash1': ('dev', 326800, 0, .5, 200, .001, .3), 'clash2': ('dev', 326848, 0, .85, 200, .001, .4), 'clash3': ('dev', 326838, 0, 1.05, 200, .001, .4), 'clash4': ('dev', 326795, 0, .9, 200, .001, .4), 'clash5': ('dev', 326782, 0, 1.0, 200, .001, .4), 'draw': ('eval', 394338, .05, 1.4, 250, .02, .4), 'swish': ('dev', 60004, .02, .3, 90, .01, .1),
 'thunder1': ('dev', 17057, 2.95, 11.0, 24, .003, 3.0), 'thunder2': ('eval', 354023, .42, 8.0, 24, .003, 2.5), 'thunder3': ('dev', 361772, 13.7, 20.0, 24, .01, 2.0), 'splash': ('eval', 316744, 0, 1.7, 40, .002, .5), 'splash2': ('eval', 195955, .12, .6, 60, .002, .15),
 'chain': ('dev', 386172, 0, .55, 120, .002, .15), 'chaindrop': ('dev', 386213, .06, .5, 90, .003, .2), 'gale': ('dev', 432056, .1, 6.2, 40, .4, .5), 'rain': ('eval', 320063, 5.5, 14.8, 90, .4, .5), 'rolling': ('dev', 113524, 5.4, 10.6, 40, .2, .3),
 'plank1': ('dev', 265754, 5.31, 5.62, 60, .005, .1), 'plank2': ('dev', 265754, 6.52, 6.76, 60, .005, .1), 'creaks': ('dev', 265754, 8.7, 13.8, 60, .02, .2), 'flap': ('eval', 244978, .04, .4, 50, .01, .1), 'sails': ('dev', 280205, .2, 9.5, 50, .3, .4), 'ignite': ('dev', 386385, 0, .5, 50, .01, .2), 'gull': ('dev', 263786, 0, .36, 400, .01, .1),
}
if __name__ == '__main__':
    raw, meta = sys.argv[1:3]; M = {s: json.load(open(os.path.join(meta, s + '.json'))) for s in ('dev', 'eval')}; rows = []
    for n, (s, i, a, b, hp, fi, fo) in C.items():
        m = M[s][str(i)]; assert 'publicdomain/zero' in m['license'], (n, i, m['license'])
        y, sr = sf.read(os.path.join(raw, f'{i}.wav')); y = y.mean(1) if y.ndim > 1 else y; y = y[int(a * sr):int(b * sr)]
        if sr != SR: y = signal.resample_poly(y, SR, sr)
        y = signal.sosfilt(signal.butter(2, hp, 'highpass', fs=SR, output='sos'), y); k = max(1, int(fi * SR)); y[:k] *= np.linspace(0, 1, k); k = max(1, int(fo * SR)); y[-k:] *= np.linspace(1, 0, k) ** 1.5
        y = y / (np.abs(y).max() + 1e-9) * .89; sf.write(os.path.join(OUT, n + '.flac'), y, SR, subtype='PCM_16'); rows.append(f"| {n} | [{i}](https://freesound.org/s/{i}/) | {m['title'].replace('|', '/')} | {m['uploader']} |")
    open(os.path.join(OUT, 'README.md'), 'w').write("# Real recorded sounds\n\nAll clips are CC0 (public domain) recordings by Freesound users, taken from the FSD50K dataset. Made with `audio/sfx_make.py`.\n\n| name | Freesound id | title | by |\n|---|---|---|---|\n" + '\n'.join(rows) + '\n'); print(len(C), 'sounds')
