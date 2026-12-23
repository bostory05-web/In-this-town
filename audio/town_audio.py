#!/usr/bin/env python3
"""The Rain Cloud: Adam up front, real CC0 sounds on the actions (audio/sfx), a quiet music box. Writes build/eptown/aud/mix.wav."""
import json, subprocess, numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt, fftconvolve
SR = 48000; B = 'build/eptown/aud/'; J = json.load(open(B + 'timing.json')); T = J['T']; WT = J['WT']; D = J['D']; N = int(D * SR) + 1; r = np.random.default_rng(3)
at = lambda i: T[i][0]; end = lambda i: T[i][0] + T[i][1]; w = lambda i, n: WT[i][n][1]; hz = lambda n: 440 * 2 ** ((n - 69) / 12); db = lambda x: 10 ** (x / 20)
SH = {l.split('\t')[3].strip(): (float(l.split('\t')[0]), float(l.split('\t')[1])) for l in open('build/eptown/shots.txt') if l[:1].isdigit()}
s0 = lambda n: SH[n][0]; s1 = lambda n: SH[n][1]
def filt(x, lo=None, hi=None):
    if lo: x = sosfilt(butter(2, lo, 'hp', fs=SR, output='sos'), x)
    if hi: x = sosfilt(butter(2, hi, 'lp', fs=SR, output='sos'), x)
    return x
def env(n, pts): return np.interp(np.arange(n) / SR, [p[0] for p in pts], [p[1] for p in pts])
C = {}
def X(name, rate=1.0, t0=0.0, dur=None, fade=0.03, lo=None, hi=None):
    if name not in C: x, q = sf.read(f'audio/sfx/{name}.flac'); x = x.mean(1) if x.ndim > 1 else x; C[name] = np.interp(np.arange(int(len(x) * SR / q)) * q / SR, np.arange(len(x)), x); C[name] /= np.abs(C[name]).max() + 1e-9
    x = C[name][int(t0 * SR):]; x = np.interp(np.arange(int(len(x) / rate)) * rate, np.arange(len(x)), x)
    if dur: x = x[:int(dur * SR)]
    x = filt(x, lo, hi).copy(); f = min(int(fade * SR), len(x) // 2); x[-f:] *= np.linspace(1, 0, f); x[:96] *= np.linspace(0, 1, 96); return x
def loop(name, dur, rate=1.0, cross=0.6, **k):
    x = X(name, rate, **k); c = int(cross * SR); L = min(len(x), int(4 * SR)); y = np.zeros(int(dur * SR) + L); p = 0; f = np.sin(np.linspace(0, np.pi / 2, c))
    while p < dur * SR: a = r.integers(0, max(1, len(x) - L)); q = x[a:a + L].copy(); q[:c] *= f; q[-c:] *= f[::-1]; y[p:p + L] += q; p += L - c
    return y[:int(dur * SR)]
class Bus:
    def __init__(s): s.x = np.zeros(N)
    def add(s, x, t, g=1.0):
        i = int(t * SR); j = max(0, -i); i = max(0, i); x = x[j:j + N - i]; s.x[i:i + len(x)] += x * g
# ---- effects ----
fx, bedb, mu = Bus(), Bus(), Bus()
def rain(a, b, g, hi=6000, f=0.12): x = loop('rain', b - a + f, hi=hi); bedb.add(x * env(len(x), [(0, 0), (f, 1), (b - a, 1), (b - a + f, 0)]), a, g)
def boom(t, g=0.5, f=46, d=1.6): n = int(d * SR); q = np.arange(n) / SR; fx.add(np.sin(2 * np.pi * (f * q + 14 * (1 - np.exp(-q * 9)) / 9)) * np.exp(-q * 3.2) * np.minimum(1, q * 300), t, g)
def feet(t0, t1, per, g=0.16, wet=False):
    t = t0; i = 0
    while t < t1: fx.add(X(f'step{1 + i % 4}', 1.05 + 0.1 * r.random(), dur=0.3), t, g); (wet and fx.add(X(f'drip{1 + i % 3}', 1.1, dur=0.3), t + 0.02, g * 0.7)); t += per; i += 1
def slide(t, d, a, b, g=0.05):  # a slide whistle
    n = int(d * SR); q = np.linspace(0, 1, n); f = a * (b / a) ** (q ** 1.2) * (1 + 0.012 * np.sin(2 * np.pi * 7 * q * d)); fx.add((np.sin(2 * np.pi * np.cumsum(f) / SR) + 0.15 * np.sin(4 * np.pi * np.cumsum(f) / SR)) * np.minimum(1, np.minimum(q, 1 - q) * 14), t, g)
def pop(t, g=0.3, rate=1.3): fx.add(X('cork', rate, dur=0.4), t, g)
for n, g in dict(rule_walk=.10, rule_top=.17, rule_face=.12, rule_bench=.2, us_door=.11, us_dad=.12, us_cloud=.13, us_umb=.10, us_sad=.12, us_ankles=.12, us_plan=.08, us_run=.12, band_rain=.2, bal_wet=.15, cake_rain=.2, win_laugh=.10, win_proud=.07, win_fix=.10, win_near=.10, hill_wide=.08, hill_hat=.09, hill_go=.10, hill_stay=.13, tw_top=.17, tw_mine=.12, tw_told=.07, tw_knew=.09, re_band=.12, re_dry=.12, re_cake=.12, re_enter=.13, re_not=.12, re_for=.16, cry_face=.14, cry_sky=.28, cry_water=.30, cry_drop=.30, cry_hold=.27, cry_let=.20, cry_got=.15, now_follow=.06, now_home=.07, now_fine=.08, last_near=.08).items(): rain(s0(n), s1(n), g)
x = loop('rain', s1('cry_empty') - s0('cry_empty'), hi=6000); bedb.add(x * env(len(x), [(0, .15), (2.0, .1), (3.4, 0), (9, 0)]), s0('cry_empty')); x = loop('rain', D - s0('last'), hi=5000); bedb.add(x * env(len(x), [(0, .08), (3.2, .07), (4.6, 0)]), s0('last'))
boom(0.05, 0.4); feet(0.15, 0.9, 0.42, 0.14, True); boom(w('rule1', 8), 0.35)
t = w('rule2', 6); fx.add(X('splash2'), t, 0.55); fx.add(X('boomroll', 0.9), t, 0.35); boom(t, 0.6); fx.add(X('gasp', 0.8), t + 0.05, 0.2); slide(t + 0.35, 0.55, 1300, 500, 0.03); pop(t + 0.97, 0.35, 0.8); fx.add(X('drip2', 0.8), t + 1.0, 0.3)
pop(w('us2', 2), 0.25, 1.1); boom(w('us4', 5), 0.25); fx.add(X('squelch', 1.1), s0('us_ankles') + 0.3, 0.25); fx.add(X('swish', 1.3), s0('us_plan') + 0.45, 0.3); feet(s0('us_run'), s1('us_run'), 0.19, 0.17, True); fx.add(X('whoosh2', 1.2), s0('us_run') + 0.2, 0.12)
feet(s0('band_in'), s1('band_in'), 0.3, 0.13); feet(s0('band_dad'), s1('band_dad'), 0.27, 0.24)
t = s0('band_burst'); fx.add(X('splash'), t, 0.5); fx.add(X('flush', 1.6, dur=1.0, fade=0.3), t, 0.18); fx.add(X('moo', 1.35, dur=0.9, fade=0.3), t + 0.05, 0.22)
slide(s0('bal_up'), 1.0, 380, 1050, 0.035); fx.add(X('fire', 1.0, dur=1.1, fade=0.4), s0('bal_up'), 0.2); x = X('wind', dur=4.2, fade=0.5, hi=1500); bedb.add(x, s0('bal_sky'), 0.10); fx.add(X('creaks', 1.2, dur=1.0, fade=0.3), s0('bal_sky') + .2, 0.1)
slide(s0('bal_cloud') + 0.35, 0.6, 500, 900, 0.035); pop(s0('bal_cloud') + 1.08, 0.35, 0.9); boom(s0('bal_wet'), 0.3); fx.add(X('drip1'), s0('bal_wet') + 0.55, 0.35)
fx.add(X('bell', 1.5, dur=1.2, fade=0.6), s0('cake_in'), 0.22); feet(s0('cake_in'), s1('cake_in'), 0.19, 0.17); fx.add(X('gasp', 1.25), s0('cake_big') + 0.1, 0.2); boom(s0('cake_big') + 0.05, 0.3)
t = s0('cake_fall'); fx.add(X('creaks', 0.9, dur=0.5), t - 0.35, 0.2); slide(t + 0.05, 0.45, 1500, 420, 0.045); fx.add(X('splat'), t + 0.5, 0.6); fx.add(X('squelch', 0.9), t + 0.56, 0.35); boom(t + 0.5, 0.3)
for k in range(4): fx.add(X(f'drip{1 + k % 3}'), s0('win_fix') + 0.2 + 0.45 * k, 0.10)
x = X('wind', dur=4.5, fade=0.8, hi=1600); bedb.add(x, s0('hill_wide'), 0.16); fx.add(X('whoosh', 0.9), s0('hill_hat') + 0.15, 0.3); fx.add(X('flap', 1.2, dur=0.9, fade=0.3), s0('hill_hat') + 0.35, 0.2); feet(s0('hill_go'), s1('hill_go'), 0.31, 0.09)
boom(w('hill3', 2), 0.55, 40, 2.4); boom(s0('tw_top'), 0.4, 40, 2.2); boom(w('twist2', 2), 0.75, 36, 3.0); fx.add(X('boomfar', 0.8), w('twist2', 2), 0.3)
for n in ('re_band', 're_bal', 're_cake'): fx.add(X('swish', 0.9), s0(n) - 0.05, 0.22); boom(s0(n), 0.22)
feet(s0('re_band'), s1('re_dry'), 0.29, 0.2, True); fx.add(X('bell', 1.5, dur=1.0, fade=0.6), s0('re_enter') + 0.05, 0.16); feet(s0('re_enter') + 0.1, s1('re_enter') - 0.3, 0.25, 0.16); boom(w('re4', 9), 0.35, 40, 2.2)
t = s0('cry_sky'); fx.add(X('thunder1', dur=5, fade=2.5), t + 0.35, 0.6); boom(t + 0.4, 0.7, 38, 3); fx.add(X('boomroll', 0.8), t + 0.5, 0.35); t = s0('cry_water'); fx.add(X('splash2', 0.85), t + 0.45, 0.4); x = loop('flush', s1('cry_hold') - t, 0.6, hi=2500); bedb.add(x * env(len(x), [(0, 0), (0.6, 1), (3.5, 1), (4.5, 0.2)]), t, 0.12)
t = s0('cry_drop'); fx.add(X('whoosh', 0.8), t + 0.28, 0.35); fx.add(X('flap', 1.0, dur=1.0, fade=0.4), t + 0.35, 0.3); t = s0('cry_hold'); fx.add(X('splash', 0.8), t, 0.4); fx.add(X('mattress', 0.8), t, 0.35); boom(t, 0.5, 40, 2.5)
feet(s0('now_man'), s1('now_man'), 0.5, 0.12); feet(s0('now_follow'), s1('now_home'), 0.45, 0.09, True); pop(s0('now_follow') + 0.9, 0.15, 1.5); fx.add(X('flap', 1.4, dur=0.5, fade=0.2), s0('now_get') + 0.02, 0.3); fx.add(X('swish', 1.0), s0('now_get'), 0.2); fx.add(X('drip2'), s0('last') + 1.7, 0.12)
# ---- music: a music box and soft strings in C, a march for the band ----
def box(f, d=1.8): q = np.arange(int(d * SR)) / SR; return (np.sin(2 * np.pi * f * q) * np.exp(-q * 3.0) + 0.35 * np.sin(2 * np.pi * f * 3.0 * q) * np.exp(-q * 7) + 0.12 * np.sin(2 * np.pi * f * 5.4 * q) * np.exp(-q * 14)) * np.minimum(1, q * 500)
def pz(f, d=0.3): q = np.arange(int(d * SR)) / SR; return (np.sin(2 * np.pi * f * q) + 0.5 * np.sin(4 * np.pi * f * q) * np.exp(-q * 12) + 0.2 * np.sin(6 * np.pi * f * q) * np.exp(-q * 20)) * np.exp(-q * 11) * np.minimum(1, q * 400)
def strg(f, d, att=0.8, rel=0.8): q = np.arange(int(d * SR)) / SR; x = sum(((q * f * (1 + e) + p) % 1) * 2 - 1 for e, p in ((0, 0), (0.003, .3), (-0.0035, .7))); return filt(x, 90, 1300) * np.minimum(1, np.minimum(q / att, np.maximum(0, d - q) / rel)) / 3
def brass(f, d=0.2): q = np.arange(int(d * SR)) / SR; return filt(((q * f) % 1) * 2 - 1, None, 1500) * np.minimum(1, np.minimum(q * 60, (d - q) * 25))
def pad(a, b, ch, g, **k): [mu.add(strg(hz(n), b - a, **k), a, g) for n in ch]
MEL = [76, 79, 84, 83, 79, 0, 76, 74, 76, 72, 0, 67, 72, 76, 74, 0]; CH = [(48, 64, 67), (45, 60, 64), (41, 57, 60), (43, 59, 62)]
def theme(a, b, u, g, gp=0.012, tr=0, start=0, low=True):  # the theme of the film: one short tune, slower and barer each time
    t = a; i = start
    while t < b - 0.05:
        n = MEL[i % 16]; n and mu.add(box(hz(n + tr)), t, g); (low and i % 4 == 0 and [mu.add(strg(hz(k + tr), min(4 * u + 0.5, b - t + 0.6), 0.5, 0.6), t, gp) for k in CH[(i // 4) % 4]]); t += u; i += 1
def sneak(a, b, u, g, tr=0):
    N_ = [48, 55, 60, 55, 46, 53, 58, 53]; t = a; i = 0
    while t < b: mu.add(pz(hz(N_[i % 8] + tr)), t, g); (i % 4 == 3 and mu.add(pz(hz(N_[i % 8] + 19 + tr)), t + u / 2, g * 0.6)); t += u; i += 1
theme(0.0, s1('rule_face'), 0.36, 0.045); pad(s0('rule_bench'), s0('rule_wash') + 1.4, (38, 45, 53), 0.03); theme(s0('us_door'), s0('us_run'), 0.36, 0.042); sneak(s0('us_plan'), s0('band_in') - 0.05, 0.2, 0.07)
def march(a, b, g, u=0.24, wah=True):
    t = a; i = 0; M = [72, 72, 76, 79, 77, 76, 74, 71, 72, 0, 76, 0]
    while t < b: i % 2 == 0 and mu.add(brass(hz([36, 43][(i // 2) % 2] + 0), 0.2), t, g * 1.3); i % 2 and [mu.add(brass(hz(k), 0.1), t, g * 0.45) for k in (55, 60, 64)]; M[i % 12] and mu.add(brass(hz(M[i % 12]), 0.19), t, g * 0.8); q = np.arange(3600) / SR; mu.add(r.normal(size=3600) * np.exp(-q * 60), t, g * 0.35); t += u; i += 1
march(s0('band_in'), s0('band_rain') + 1.1, 0.055); march(s0('re_band'), s1('re_dry') - 0.2, 0.03)
pad(s0('bal_up'), s0('bal_cloud') + 0.3, (48, 60, 64, 67, 72), 0.02, att=1.2); [mu.add(box(hz(n)), s0('bal_sky') + 0.09 * k, 0.05) for k, n in enumerate((72, 76, 79, 84, 88))]; sneak(s0('bal_cloud') + 0.3, s1('bal_cloud'), 0.18, 0.07)
sneak(s0('cake_in'), s0('cake_big'), 0.15, 0.07, 5); [mu.add(box(hz(n)), s0('cake_big') + 0.07 * k, 0.05) for k, n in enumerate((72, 77, 81, 84, 89))]; pad(s0('cake_big'), s0('cake_rain') + 0.2, (53, 60, 65, 69), 0.02, att=0.15)
theme(s0('win_laugh'), s0('win_near'), 0.3, 0.05); theme(s0('win_near'), s0('hill_wide'), 0.45, 0.045); pad(s0('hill_wide'), s0('hill_stay') + 0.1, (45, 57, 60, 64), 0.022)  # then silence: the cloud didn't
[mu.add(box(hz(n), 2.5), at('twist2') + 0.75 + k * 0.6, 0.04) for k, n in enumerate((76, 72))]; pad(s0('tw_told'), s0('re_band'), (45, 52, 60, 64), 0.018)
theme(s0('re_bal'), s0('re_not'), 0.4, 0.035); pad(s0('re_not'), s0('cry_face'), (41, 53, 57, 60), 0.024); pad(s0('cry_face'), s0('cry_sky') + 0.4, (43, 50, 58, 62), 0.022, att=1.2)
a, b = s0('cry_sky'), s0('cry_hold'); pad(a + 0.3, b + 0.3, (33, 45, 52, 57, 60), 0.04, att=1.5, rel=0.4)
a = s0('cry_hold'); q = (s0('now_man') - a) / 5
for k, ch in enumerate([(41, 53, 60, 65, 69), (48, 55, 64, 67, 72), (43, 55, 62, 67, 71), (45, 57, 60, 64, 72), (41, 53, 60, 69, 72)]): pad(a + k * q, a + (k + 1) * q + 0.7, ch, 0.036, att=0.6)
theme(a, s0('now_man') - 1.3, 0.48, 0.05, low=False); [mu.add(box(hz(n), 2.6), s0('cry_empty') + 3.1 + 0.1 * k, 0.06) for k, n in enumerate((72, 76, 79, 84))]
theme(s0('now_man'), s0('now_fine'), 0.42, 0.045); [mu.add(box(hz(n), 2.5), at('now3') + 0.5 + k * 0.6, 0.045) for k, n in enumerate((76, 72))]; theme(s0('now_get'), D - 2.6, 0.42, 0.06, 0.02); [mu.add(box(hz(n), 3), D - 2.4 + 0.13 * k, 0.06) for k, n in enumerate((60, 67, 72, 76, 84))]; pad(D - 2.6, D - 0.1, (48, 55, 64, 72), 0.02, att=0.5, rel=1.4)
ir = r.normal(size=int(1.6 * SR)) * np.exp(-np.arange(int(1.6 * SR)) / SR * 4.2); ir /= np.sqrt((ir ** 2).sum()); mu.x = mu.x + 0.28 * fftconvolve(filt(mu.x, 200, 5000), ir)[:N]
# ---- mix: the voice leads, everything else steps back a little under it ----
v, _ = sf.read(B + 'voice.wav'); v = np.pad(v, (0, max(0, N - len(v))))[:N]; v = filt(v, 70); sf.write(B + 'v.wav', v, SR)
def lufs(x):
    sf.write(B + 'tmp.wav', x, SR); o = subprocess.run(['ffmpeg', '-i', B + 'tmp.wav', '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True).stderr; q = o[o.rindex('Summary'):]; return float(q.split('I:')[1].split()[0]), float(q.split('Peak:')[1].split()[0])
v *= db(-17 - lufs(v)[0]); e = np.sqrt(np.convolve(v ** 2, np.ones(4800) / 4800, 'same')); duck = 1 - 0.42 * np.clip(e / 0.05, 0, 1); k = 7200; duck = np.convolve(duck, np.ones(k) / k, 'same')
out = v + 0.8 * fx.x * (0.35 + 0.65 * duck) + 1.15 * bedb.x * duck + 0.85 * mu.x * duck
for n, q in (('voice', v), ('effects', fx.x), ('rain', bedb.x * .75), ('music', mu.x * .85)): print(n, lufs(q))
f = int(0.7 * SR); out[-f:] *= np.linspace(1, 0, f); out *= db(-16 - lufs(out)[0]); pk = 0.84; h = np.abs(out) > 0.6; out[h] = np.sign(out[h]) * (0.6 + (pk - 0.6) * np.tanh((np.abs(out[h]) - 0.6) / (pk - 0.6))); print('mix', lufs(out), 'limited', h.mean()); sf.write(B + 'mix.wav', out, SR, subtype='PCM_24')
