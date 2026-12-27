#!/usr/bin/env python3
"""Sound of "100 Floors": real recordings on every action, a score that follows the story, the narrator on top. python sound.py <events.json> <out.wav>"""
import os, sys, json; H = os.path.dirname(os.path.abspath(__file__)); B = os.path.join(H, '../../build/lp34'); TM = json.load(open(B + '/timing.json')); os.environ['DUR'] = str(TM['DUR']); sys.path.insert(0, os.path.join(H, '..', 'kit'))
from snd2 import *
L = {k: v[0] for k, v in TM['T'].items()}; E_ = {k: v[0] + v[1] for k, v in TM['T'].items()}
def W(i, w, n=1): return [x[1] for x in TM['WT'][i] if ''.join(c for c in x[0].lower() if c.isalnum() or c == "'") == w][n - 1]
r_ = R.uniform
for e in EV:
    t, n, v, p = e['t'], e['n'], e['v'], e['p']; i = int(p)
    if n == 'quake': bed('rumble', t, p or 5, .30 * v, 700, .8); bed('rolling', t, p or 5, .10 * v, 1800, .8)
    elif n == 'breath': fx.add(t, S('gasp', 0, None, .72, .02, .2), .17 * v, 0, .15); fx.add(t + 1.1, S('gasp', 0, None, .62, .05, .3), .11 * v, 0, .15)
    elif n == 'ignite': fx.add(t, S('ignite'), .5 * v, 0, .2)
    elif n == 'sizz': fx.add(t, S('sizzle', 0, 1.4, 1.1, .02, .9), .26 * v, 0, .2)
    elif n == 'mattress': fx.add(t, S('mattress', pitch=r_(.95, 1.1)), .4 * v)
    elif n in ('grind', 'grindlow'): fx.add(t, S('grind', 0, (p or 2.5), .75 if n == 'grind' else .6, .15, .6), (.42 if n == 'grind' else .2) * v, 0, .3)
    elif n == 'wade': bed('splash2', t, p or 4, .10 * v, 2600, .8); [fx.add(t + q, S('splash2', 0, .5, r_(.7, .9), .05, .3), .2 * v, r_(-.3, .3), .2) for q in np.arange(.2, p or 4, .7)]
    elif n == 'metal': fx.add(t, S('slam', 0, .6, 1.2, .003, .4), .3 * v, 0, .3)
    elif n == 'roar': fx.add(t, S('strain', 0, 1.2, .72, .05, .4), .34 * v, 0, .25); fx.add(t + .1, S('grunt', 0, .6, .7), .3 * v, 0, .2)
    elif n == 'growl': fx.add(t, S('moan', 0, 2.6, .42, .2, 1.), .42 * v, 0, .5); bed('rumble', t, p or 3, .26 * v, 380, .55)
    elif n == 'warm': [mu.add(t + .10 * k, piano(m, 2.8), .16 * v, .15 * k - .2, .5) for k, m in enumerate((62, 65, 69, 74))]
    elif n == 'zap': fx.add(t, S('lid', pitch=.8), .5 * v, 0, .3); fx.add(t, S('slam', pitch=1.1), .35 * v, 0, .4)
    elif n == 'clap': am.add(t, wide(S('crowdclap', .3, .3 + (p or 2.), 1., .5, .5)), .17 * v, 0, .2)
    elif n == 'cheer': am.add(t, wide(S('crowdroar', .2, .2 + (p or 2.), 1., .5, .8)), .14 * v, 0, .2)
    elif not std(t, n, v, p): print('no sound for', n)
# ---- score: D minor; the same eight notes return on every step of the way
TH = ((0, 74), (.5, 77), (1, 81), (2, 79), (2.5, 77), (3, 74), (4, 72), (4.5, 74), (5, 77), (6, 76), (7, 69))
def theme(a, g=.16, sp=1., o=0, ins=piano, d=2.4, n=11): mel(a, [(q * sp, m + o) for q, m in TH[:n]], g, d, .1, ins)
def beds(a, b, seq, st=4., g=.045):
    for k, q in enumerate(np.arange(a, b - .3, st)): ms = seq[k % len(seq)]; pad(q, min(st, b - q) + .6, ms, g, 1.0, 1.0); mu.add(q, bass(ms[0] - 12, min(st, b - q)), .16, 0, .05)
DM, BB, FF, CC, GM, AA = (50, 57, 62, 65), (46, 53, 58, 62), (53, 57, 60, 65), (48, 55, 60, 64), (43, 55, 58, 62), (45, 57, 61, 64)
def heart(a, b, sp=1., g=.5):
    for q in np.arange(a, b, sp): mu.add(q, drum(72, 36, .3), g, 0, .15); mu.add(q + .2 * min(1, sp), drum(62, 34, .3), g * .65, 0, .15)
def tick(a, b, st=.5, ns=(62, 69), g=.07, d=.35): [mu.add(q, pluck(ns[k % len(ns)], d), g, .25 * (-1) ** k, .35) for k, q in enumerate(np.arange(a, b, st))]
def dr(a, b, g=.7, lv=1, st=.25, major=0): drive(a, b, g, (41, 36, 38, 34) if major else (38, 34, 41, 36), (0, 0, 1, 0) if major else (1, 0, 0, 0), lv, st, bar=8 * st)
def bump(t, g=.9): mu.add(t, drum(150, 32, .9), g, 0, .2)
beds(0, 2.7, [DM], 3); rise(.9, 2.7, .55, 38); heart(3.2, 5.6, .55, .5)
beds(L['a2'] - .35, L['a4'] - .4, [DM, BB, FF, CC], 2.4, .06); theme(L['a2'], .15, .72); bump(L['a2'] - .35)
beds(L['a4'], L['a5'] - .4, [DM], 4); dr(L['a5'] - .35, L['a9'] - .6, .5, 1)
beds(L['a9'] - .4, L['a11'] - .5, [BB, DM], 4, .05); theme(L['a9'], .13, .9, 0, piano, 2.6, 6)
beds(L['a11'] - .4, L['a13'] - .7, [GM, DM], 4, .05); heart(L['a12'], L['a13'] - .6, .9, .5); bump(L['a13'] - .05, 1.1)
dr(L['a13'], L['a13'] + 5.2, 1., 3); beds(L['a13'] + 5.2, L['a15'], [DM], 4)
beds(L['a15'] - .3, L['b1'] - 1., [BB, FF, CC, DM], 2.6, .055); theme(L['a15'], .17, .8)
beds(L['b1'] - .9, L['b4'] - .7, [DM, GM], 5, .05); heart(L['b2'], L['b4'] - .7, 1.1, .45)
dr(L['b4'] - .6, L['b7'] - .6, .75, 2); tick(L['b7'] - .5, L['b8'] - .7, .42, (62, 69, 65, 69), .11)
beds(L['b8'] - .5, L['b11'] - 2.4, [DM, BB], 5, .035); heart(L['b8'], L['b11'] - 2.4, .8, .5); heart(L['b11'] - 2, L['b12'] - .8, .5, .6); beds(L['b11'] - 2.2, L['b12'] - .8, [(38, 50, 57, 58)], 9, .05)
dr(L['b12'] - .8, L['b13'] - 1.6, .85, 2, .22); bump(L['b13'] - .9); beds(L['b13'] - .6, L['c1'] - 1.1, [FF, CC], 3, .055); theme(L['b13'], .16, .55, 0, piano, 2.4, 6)
LU = (77, 72, 69, 72, 74, 69, 65, 69, 74, 70, 65, 70, 72, 67, 64, 67); q, k, stp = L['c1'] - .6, 0, .5
while q < L['c8'] - .8: mu.add(q, bell(LU[k % 16]), .13, .25 * (-1) ** k, .5); q += stp; k += 1; stp += .006 if q > L['c4'] else 0
beds(L['c1'] - 1., L['c8'] - .8, [FF, DM, BB, CC], 4.4, .035); tick(L['c8'] - .2, L['c10'] - .6, .5, (62, 69, 65, 69), .12); beds(L['c8'], L['c10'], [DM], 5, .035)
beds(L['c10'] - .4, L['c11'] - .4, [GM], 5, .035); theme(L['c12'] - .2, .16, .62, 0, piano, 2.4, 8); beds(L['c12'] - .3, L['c13'] - .5, [BB, CC], 2.6, .05)
rise(L['c13'] - .5, L['c13'] + .4, .5, 50); dr(L['c13'] + .4, L['c14'] - 2.1, 1., 3, .22); bump(L['c14'] - 2.1, 1.1); beds(L['c14'] - 1.6, L['d1'] - 1.4, [BB, DM], 3, .045); theme(L['c14'] - 1., .13, .8, 0, piano, 2.6, 6)
dT = W('d9', 'screens'); [warm(q, ('F', 'C', 'Dm', 'F'), 1., .42) for q in np.arange(L['d1'] - 1.4, L['d6'] - 1, 4.)]; dr(L['d1'] - 1.4, L['d6'] - .5, .5, 1, .25, 1); tick(L['d6'] - .4, L['d8'] - .9, .25, (74, 77, 81, 77), .06)
beds(L['d6'], L['d8'] - .8, [GM, DM], 4, .05); beds(L['d8'] - .7, dT, [BB, FF], 4, .05); theme(L['d8'] - .5, .13, .7, 0, piano, 2.6, 8)
beds(dT + .8, L['d11'] - .6, [(38, 50, 57, 62)], 6, .035); theme(L['d11'] - .5, .17, .7); beds(L['d11'] - .6, L['m1'] - 1.7, [DM, BB, CC], 2.4, .055)
dr(L['m1'] - 1.6, L['m3'] - 2.1, .85, 2); beds(L['m3'] - 2, L['m4'] - .8, [DM, GM], 4, .055); tick(L['m3'] - 2, L['m4'] - .8, .5, (86, 81, 84, 81), .05, .6); beds(L['m4'] - .8, L['e1'] - 1.5, [BB, FF, CC], 2.6, .055); theme(L['m4'] - .6, .16, .75)
beds(L['e1'] - 1.4, L['e4'] - .5, [(38, 50, 57, 58), DM], 6, .045); tick(L['e1'] - 1.2, L['e4'] - .5, .75, (62, 63), .10, .6)
dr(L['e4'] - .5, L['e5'] - .4, .8, 2); dr(L['e6'] - .3, L['e7'] - 1., 1.05, 3, .22); beds(L['e5'] - .3, L['e6'] - .3, [DM], 5, .04)
beds(L['e7'] - 1, L['e10'] - .5, [GM, DM, BB], 5, .05); heart(L['e8'], L['e11'], 1.1, .4); beds(L['e10'] - .4, L['e11'] - .4, [(38, 50, 57, 62)], 6, .03)
theme(L['e12'] - 1., .15, .8); beds(L['e12'] - 1.2, L['e13'] - .6, [FF, CC, DM], 3, .06)
eH = L['e14'] + W('e14', 'punch') - L['e14'] + .35; dr(L['e13'] - .5, L['e14'] - .6, .7, 2); rise(eH - 2.4, eH - .06, .9, 50); bump(eH, 1.3); beds(eH + .3, L['e15'] - 1.4, [BB, FF], 2.6, .06); theme(eH + .9, .17, .6, 0, piano, 2.4, 8)
beds(L['e15'] - 1.4, L['f1'] - .6, [DM, CC], 3.4, .05); theme(L['e15'] - 1.2, .13, .8, 0, piano, 2.4, 8)
tick(L['f1'], L['f4'] - .8, .5, (62, 62, 69, 62), .10); beds(L['f1'] - .6, L['f4'] - .8, [DM], 6, .03); beds(L['f5'] - .3, L['f6'] - .4, [GM], 6, .035)
theme(L['f6'] - .3, .16, .85, 0, piano, 2.8, 8); beds(L['f6'] - .4, L['f7'] - .8, [BB, CC], 3.2, .045); dr(L['f7'] - .8, L['f8'] - .7, .5, 1); dr(L['f8'] - .7, L['f9'] - .9, .85, 3)
beds(L['f9'] - .9, L['f12'] - .5, [(38, 50, 57, 62), GM], 6, .04); heart(L['f12'] - .3, L['f13'] - .5, .6, .5); beds(L['f12'] - .5, L['f13'] - .4, [(38, 50, 57, 58)], 7, .055)
beds(L['f13'] - .4, L['f15'] - .8, [BB, FF, CC, DM], 2.8, .07); theme(L['f13'], .17, .9); jT = L['f15'] - .7 + 1.75; rise(jT - 1.6, jT, .9, 50); bump(jT, 1.2); [mu.add(jT + .02, strings(m, 1.5, .02, .8), .10, 0, .5) for m in (62, 69, 74, 77)]; bump(jT + 1.25, 1.)
theme(L['f16'] - 1.6, .15, 1.05, 0, piano, 3.2); beds(L['f17'] - .6, L['g1'] - 1.9, [BB], 6, .035)
beds(L['g1'] - 1.7, L['g6'] - 1.2, [(38, 50, 57, 58), (37, 49, 56, 57)], 6.5, .05); heart(L['g2'], L['g6'] - 1.3, 1.3, .4)
beds(L['g6'] - 1., L['g8'] - .6, [DM, BB, FF], 3.6, .045); theme(L['g7'] + .2, .17, .62, 0, piano, 2.6, 8); dr(L['g8'] - .5, L['g9'] - .5, .55, 1); HW = W('g9', 'hits') + .55; dr(L['g9'] - .5, HW - .02, .9, 3, .22); bump(HW, 1.3)
beds(HW + .2, L['g10'] - 1.4, [BB], 5, .05); JW = W('g10', 'jumps'); dr(L['g10'] - 1.3, JW, 1., 3, .22); bump(JW + 1., 1.2); [mu.add(JW, strings(m, 1.3, .02, .5), .09, 0, .5) for m in (62, 69, 74, 77)]; dr(JW + 1., L['g11'] - 3.3, .95, 3, .25, 1)
beds(L['g11'] - 3.3, L['h1'] - 2.9, [BB, FF, CC, DM], 2.6, .08); theme(L['g11'] - 3.1, .2, .85, 0); theme(L['g11'] - 3.1, .07, .85, 12, bell, 1.6)
beds(L['h1'] - 2.6, L['h2'] - .7, [(50, 57, 62, 69)], 8, .035); beds(L['h2'] - .5, L['h4'] - 1.7, [GM, DM], 6, .04); heart(L['h2'], W('h3', 'shadow') + .4, 1., .45)
beds(L['h4'] - 1.5, L['h6'] - .7, [BB, CC, DM], 3., .055); theme(L['h4'] - 1.2, .16, .85); wt = W('h6', 'white') + .4
for k, m in enumerate((62, 65, 69, 72)): q = L['h6'] + .25 + .55 * k; mu.add(q, piano(m + 12, 3.), .2, 0, .5); mu.add(q, strings(m, wt - q + .4, .4, .3), .07, 0, .4)
[mu.add(wt, strings(m, 3., .02, 1.6), .08, 0, .5) for m in (53, 60, 65, 69, 72, 77)]; bump(wt, .8)
beds(L['h7'] - 1., L['h8'] - 1., [FF, CC, DM], 3, .05); theme(L['h7'] - .6, .15, .8); OP = L['h8'] + .4
for k, c in enumerate(('F', 'C', 'Dm', 'F', 'C', 'Dm', 'F', 'C', 'F', 'F')): q = OP + 2.4 * k; q < TM['DUR'] - 2.8 and warm(q, (c,), 2.4, .8)
theme(OP + 1.2, .19, 1.2, 3); theme(L['h9'] + 1.4, .17, 1.2, 3); theme(L['h9'] + 1.4, .06, 1.2, 15, bell, 1.6)
# ---- the mix: voice on top, music and effects step back while he speaks
from scipy.ndimage import maximum_filter1d, uniform_filter1d
vo = np.zeros(N, 'f4'); vp = B + '/narration.wav'
if os.path.exists(vp): x = wf.read(vp)[1]; vo[:min(N, len(x))] = x[:N]; vo = F(vo, 75, 'high').astype('f4'); vo += .25 * F(vo, 3200, 'high', 1).astype('f4')
lv = uniform_filter1d(maximum_filter1d(np.abs(vo), int(.12 * SR)), int(.35 * SR)); dk = np.clip(lv / .08, 0, 1); db = lambda x: 20 * np.log10(np.sqrt((x ** 2).mean()) + 1e-9); on_ = dk > .8
def out(b):
    y = b.d[:N].copy()
    for i in (0, 1): y[:, i] += signal.oaconvolve(b.w[:, i], ir[:, i].astype('f4'))[:N].astype('f4')
    b.d = b.w = None; return y
m, f = out(mu), out(fx); a = out(am); a = F(a, 90, 'high').astype('f4'); f += a; del a
GMU, GFX = float(os.environ.get('GMU', .20)), float(os.environ.get('GFX', .34)); air = wide(S('wind', 0, 6, .5)).astype('f4'); air = np.tile(air, (N // len(air) + 1, 1))[:N] * .0022
# no hit is louder than the people: a soft ceiling on effects
e = maximum_filter1d(np.abs(f * GFX).max(1), int(.012 * SR)); f *= (GFX * uniform_filter1d(np.where(e > .30, (np.maximum(e, .30) / .30) ** -.75, 1.).astype('f4'), int(.008 * SR)))[:, None]; m *= GMU * (1 - .52 * dk)[:, None]; f *= (1 - .38 * dk)[:, None]
if on_.any(): print('while he speaks: voice %.1f music %.1f effects %.1f' % (db(vo[on_]), db(m[on_]), db(f[on_])))
print('between: music %.1f effects %.1f' % (db(m[~on_]), db(f[~on_])))
y = m + f + air + vo[:, None]; del m, f; y = F(y, 30, 'high'); y *= 1.9; e = maximum_filter1d(np.abs(y).max(1), int(.012 * SR)); y *= uniform_filter1d(np.where(e > .55, (np.maximum(e, .55) / .55) ** -.72, 1.), int(.008 * SR))[:, None]; pk = np.abs(y).max(); y *= min(1, .84 / pk)
t = np.arange(N) / SR; y *= np.clip((DUR - t) / 1.2, 0, 1)[:, None]; wf.write(sys.argv[2] + '.raw.wav', SR, y.astype('f4')); subprocess.run(['ffmpeg', '-nostdin', '-y', '-v', 'error', '-i', sys.argv[2] + '.raw.wav', '-c:a', 'pcm_s24le', sys.argv[2]], check=True); os.remove(sys.argv[2] + '.raw.wav'); print('ok %.1f s' % DUR)
