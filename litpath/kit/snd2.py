"""Sounds that every one-take film shares. from snd2 import *; then for each event: std(t, n, v, p) or your own. All effects are recordings; music is piano, strings, plucks, bass and drums."""
from snd import *
def far(x, f=900): return F(x, f)
def std(t, n, v=1., p=0):
    p_ = int(p) if float(p).is_integer() else p
    if n == 'step': fx.add(t, S(f'step{p_ % 4 + 1}', pitch=R.uniform(.95, 1.1)), .40 * v, 0, .15)
    elif n == 'mud': fx.add(t, S('squelch', 0, .25, R.uniform(.9, 1.2)), .26 * v); fx.add(t, S(f'step{p_ % 4 + 1}', pitch=.8), .24 * v)
    elif n == 'snowstep': fx.add(t, S('grasswalk', .1 + .3 * (p_ % 4), .34 + .3 * (p_ % 4), .85, .02, .08), .34 * v)
    elif n == 'cavestep': fx.add(t, S(f'stepcave{p_ % 2 + 1}', pitch=R.uniform(.92, 1.08)), .45 * v, 0, .3)
    elif n == 'land': fx.add(t, S('step1', pitch=.85), .6 * v); fx.add(t, S('thud2', pitch=1.1), .45 * v)
    elif n == 'hop': fx.add(t, S('swish', pitch=1.25), .16 * v)
    elif n == 'thud': fx.add(t, S('thud', pitch=.9), .75 * v, 0, .2); fx.add(t, S('mattress', pitch=.95), .35 * v)
    elif n == 'soft': fx.add(t, S('mattress', pitch=1.1), .42 * v)
    elif n == 'whoosh': fx.add(t, wide(S('whoosh2', pitch=.95)), .40 * v)
    elif n == 'swing': fx.add(t, S('swish', pitch=.95), .36 * v)
    elif n == 'punch': fx.add(t, S('punch', pitch=R.uniform(.92, 1.08)), .85 * v, 0, .2); mu.add(t, drum(150, 42, .45), .42 * v)
    elif n == 'catch': fx.add(t, S('thump', pitch=1.05), .75 * v, 0, .2); fx.add(t + .01, S('clay', 0, .15, .8), .2 * v)
    elif n == 'clasp': fx.add(t, S('splat', 0, .2, 1.1), .5 * v, 0, .2); fx.add(t, S('thump'), .65 * v, 0, .2)
    elif n == 'big': fx.add(t, S('boomfar', pitch=.9), .8 * v, 0, .3); fx.add(t, S('thud'), .7 * v); mu.add(t, drum(150, 36, .8), .6 * v)
    elif n == 'crack': fx.add(t, S('crack1' if p_ % 2 else 'crack2', 0, .4, 1.1), .5 * v, 0, .2)
    elif n == 'wood': fx.add(t, S('woodhit', pitch=1 + .06 * (p_ % 4)), .6 * v, 0, .15)
    elif n == 'plank': fx.add(t, S('plank1' if p_ % 2 else 'plank2', pitch=.95 + .05 * (p_ % 3)), .55 * v, 0, .15)
    elif n == 'nail': fx.add(t, S('coal', pitch=1.25), .42 * v, .1, .15); fx.add(t, S('woodhit', pitch=1.15), .45 * v)
    elif n == 'stones': [fx.add(t + .08 * i, S(f'piece{i % 4 + 1}', 0, .3, R.uniform(1., 1.4)), .2 * v * .85 ** i, R.uniform(-.4, .4), .3) for i in range(6)]
    elif n == 'smash': fx.add(t, S('crash', pitch=.95), .7 * v, 0, .2); fx.add(t, S('rubble', 0, 1.1, 1.05, .005, .5), .55 * v); fx.add(t, S('boomfar'), .6 * v, 0, .3); mu.add(t, drum(150, 36, .7), .5 * v)
    elif n == 'laugh': fx.add(t, S('crowdlaugh', .4, .4 + (p or 1.6), 1.05, .05, .5), .34 * v, -.1, .2)
    elif n == 'cheer': fx.add(t, S('crowdroar', .2, .2 + (p or 2.), 1., .08, .8), .34 * v, 0, .2); fx.add(t, S('crowdclap', .3, .3 + (p or 2.), 1., .1, .8), .26 * v, 0, .2)
    elif n == 'clap': fx.add(t, S('crowdclap', .3, .3 + (p or 2.), 1., .1, .8), .34 * v, 0, .2)
    elif n == 'aww': fx.add(t, S('crowdaww', 0, 1.6, .95, .05, .6), .3 * v, 0, .3)
    elif n == 'gasp': fx.add(t, S('gasp'), .3 * v, 0, .25)
    elif n == 'grunt': fx.add(t, S('grunt', 0, .5, .95 + .08 * (p_ % 3)), .20 * v)
    elif n == 'strain': fx.add(t, S('strain', 0, 1.5), .16 * v)
    elif n == 'pop': fx.add(t, S('cork', pitch=1.1 + .1 * (p_ % 4)), .4 * v, 0, .2)
    elif n == 'paper': fx.add(t, S('paper', .1, .5, 1.1, .01, .15), .3 * v)
    elif n == 'coin': fx.add(t, S('coin', pitch=1 + .05 * (p_ % 5)), .4 * v, .2, .25)
    elif n == 'door': fx.add(t, S('doorshut'), .7 * v, 0, .3)
    elif n == 'knock': fx.add(t, S('doorknock'), .6 * v, .3, .25)
    elif n == 'tick': fx.add(t, S('clocktick', 0, .3, .95), .32 * v, .2, .2)
    elif n == 'thunder': fx.add(t, wide(S(f'thunder{p_ % 3 + 1}', 0, 3.2, 1, .01, 1.4)), .5 * v)
    elif n == 'splash': fx.add(t, S('splash' if p_ % 2 else 'splash2'), .5 * v, 0, .2)
    elif n == 'low': mu.add(t, piano(33, 2.), .34 * v, 0, .4); mu.add(t, piano(45, 2.), .2 * v, 0, .4)
    elif n == 'tight': mu.add(t, piano(40, 1.6), .28 * v, 0, .5); mu.add(t, piano(41, 1.6), .2 * v, 0, .5)
    elif n == 'windy': bed('wind', t, p or 6, .10 * v, 900, .8)
    elif n == 'rainy': bed('rain', t, p or 6, .16 * v, 6000, 1.)
    elif n == 'fire': bed('fire', t, p or 5, .07 * v, 9000, 1.)
    elif n == 'night': bed('crickets', t, p or 5, .03 * v, 9000, .9)
    else: return False
    return True
def bed(n, t, d, g, f=2000, pitch=1.):
    """a calm bed under a stretch of film: pieces of one recording that overlap, no swell"""
    x = F(S(n, 0, None, pitch, .05, .05), f); L = len(x) / SR; k = min(6., L); w = np.clip(np.minimum(np.arange(int(k * SR)), int(k * SR) - np.arange(int(k * SR))) / (1.5 * SR if k > 3.2 else k * SR / 2), 0, 1); st_ = k - min(1.5, k / 2); y = np.zeros(int((d + k + 1) * SR)); q = 0.
    while q < d: o = R.uniform(0, max(0, L - k - .02)); i = int(q * SR); z = x[int(o * SR):int(o * SR) + len(w)]; y[i:i + len(z)] += z * w[:len(z)]; q += st_
    y = y[:int(d * SR)]; e = np.clip(np.minimum(np.arange(len(y)), len(y) - np.arange(len(y))) / (.7 * SR), 0, 1); am.add(t, wide(y * e), g)
# ---- music
def drive(a, b, g=1., roots=(33, 29, 31, 28), minor=(1, 0, 0, 0), lv=1, step=.25, pat=(0, 12, 7, 12, 15, 12, 7, 12), pan=.2, oct=24, bar=2.):
    """drums and plucks that push on. minor: 1 = minor third in that bar"""
    for i, t in enumerate(np.arange(a, b - .05, step)):
        k = int((t - a) / bar + 1e-6) % len(roots); r = roots[k]; q = pat[i % len(pat)]; q = q + (0 if minor[k] else 1) if q % 12 == 3 else q
        mu.add(t, bass(r, step * .9), .33 * g, 0, .03); mu.add(t, pluck(r + oct + q, .3), .17 * g, pan * (-1) ** i, .25)
        if i % 4 == 0: kick(t, .6 * g)
        if i % 8 == 4: clap(t, .19 * g)
        if lv > 1 and i % 2: mu.add(t, S('paper', .1, .16, 2., .002, .04), .07 * g, .3)
        if lv > 1 and abs((t - a) % bar) < 1e-6: [mu.add(t, strings(r + oct + x, bar + .1), .07 * g, 0, .4) for x in (0, 7, 12)]
        if lv > 2 and i % 8 in (3, 6): mu.add(t, drum(170, 70, .25), .32 * g, .2)
def mel(a, ns, g=.22, d=2., pan=.1, ins=piano, wet=.5): [mu.add(a + q, ins(m, d), g, pan, wet) for q, m in ns]
def pad(a, d, ms, g=.07, at_=.5, rel=.8): [mu.add(a, strings(m, d, min(at_, d * .4), min(rel, d * .4)), g, 0, .45) for m in ms]
def rise(a, b, g=1., m=40): [mu.add(t, drum(110 + 6 * i, 55, .2), (.18 + .018 * i) * g) for i, t in enumerate(np.arange(a, b, .125))]; [mu.add(a, strings(x, b - a + .06, (b - a) * .85, .05), .12 * g, 0, .4) for x in (m, m + 7, m + 12, m + 16)]
def warm(a, chords, d=1., g=1., gt=True):
    """a warm end: guitar chords, a round bass, soft strings"""
    for i, c in enumerate(chords):
        t = a + i * d; r = CH[c]; b = {'C': 36, 'G': 31, 'Am': 33, 'F': 29, 'Dm': 38, 'E': 40, 'A': 33, 'D': 38}[c]
        if gt: [mu.add(t + .014 * k, gtr(m + (12 if m < 55 else 0), d * 1.3, 2900), .14 * g, .15, .25) for k, m in enumerate(r)]; mu.add(t + d / 2, gtr(r[-1] + 12, d * .7, 3100), .08 * g, .3, .3)
        mu.add(t, bass(b, d * .95), .30 * g, 0, .05); [mu.add(t, strings(m, d + .1), .06 * g, 0, .45) for m in r[1:]]
def bell(m, d=1.6):
    """A small, soft music-box note."""
    f = 440 * 2 ** ((m - 69) / 12); q = np.arange(int(d * SR)) / SR
    return (sum(a * np.sin(2 * np.pi * f * k * q) * np.exp(-q * r) for k, a, r in ((1, .8, 3.), (2.0, .25, 4.5), (3.01, .16, 7.), (5.4, .05, 14.))) * np.minimum(1, q / .003) * np.minimum(1, (d - q) / .05)).astype('f4')
