#!/usr/bin/env python3
"""Ep5 v2 edit: build the edit decision list (EDL) over film time from the new voice takes.
- Every line keeps its film-time start (the shots are built around it); the new, faster takes leave
  dead air between lines, which is trimmed at shot boundaries (tail of the shot before, head of the next).
- The title card is removed. A cold open (teaser) is put in front.
- Writes build/ep5/cut/edl.json (segments for the renderer), script/ep5/narration_v2.json and film/js/ep5/lips.js.
Usage: python3 audio/ep5_cut.py"""
import json, os, re
import numpy as np, soundfile as sf

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CFG = json.load(open(os.path.join(ROOT, 'script/ep5/narration.json')))
VOICES = os.environ.get('VOICES', 'narration_v2')  # narration_v3 = original narrator (Kokoro) + new crew voices
VD = os.path.join(ROOT, 'build/ep5', VOICES)
OUTD = os.path.join(ROOT, 'build/ep5/cut'); os.makedirs(OUTD, exist_ok=True)
src = open(os.path.join(ROOT, 'film/js/ep5/shots.js')).read()
SHOTS = [(float(a), float(b), n) for a, b, n in re.findall(r"\{ t0: ([\d.]+), t1: ([\d.]+), set: '\w+', name: ['\"](.+?)['\"],", src)]
DUR = float(re.search(r'DURATION = ([\d.]+)', src).group(1))
F = 1 / 24
q = lambda t: round(round(t * 24) / 24, 4)  # snap to the frame grid
qf = lambda t: round(np.floor(t * 24 + 1e-6) / 24, 4)  # a kept piece starts on the frame at or before t
qc = lambda t: round(np.ceil(t * 24 - 1e-6) / 24, 4)   # and ends on the frame at or after t

lines = sorted(CFG['lines'], key=lambda L: L['at'])
for L in lines:
    f = os.path.join(VD, L['id'] + '.wav')
    if os.path.exists(f): x, sr = sf.read(f); L['dur'] = round(len(x) / sr, 2)
    else: print('(dry run: no take yet for', L['id'], ')'); L['dur'] = round(L['dur'] * 0.8, 2)

# ---- line start adjustments (film time) where a new take is longer than its slot
SHIFT = {'c1d': -0.65, 'c1e': -1.6, 'c5d': 0.75}  # "This is your story." moves onto the captain shot (the title card is gone)
for L in lines: L['at'] = round(L['at'] + SHIFT.get(L['id'], 0.0), 3)
for a, b in zip(lines, lines[1:]):
    if a['at'] + a['dur'] + 0.12 > b['at']:
        print(f"!! overlap {a['id']} ends {a['at'] + a['dur']:.2f} > {b['id']} at {b['at']:.2f}")

# ---- what to cut
START, END = 1.55, 322.6           # trim the silent head of the aurora shot; end card held ~7 s
REMOVE = [(26.55, 32.99)]          # the FROZEN title card
# moments that are pure action/music: never trimmed
PROTECT = [(140.3, 147.5), (163.5, 167.62), (218.15, 225.7), (225.7, 231.5), (235.5, 262.86), (265.13, 272.0), (291.22, 296.53)]
# the pause wanted after a line (default 0.45 s); longer where the beat needs to land
HOLD = {'c1d': 0.45, 'c1e': 0.6, 'x_morrow1': 0.7, 'c2g': 1.0, 'c3d': 0.9, 'x_ezra2': 0.6, 'c4d': 0.5, 'c5c': 0.7,
        'x_log': 0.6, 'c5d': 0.9, 'c5f': 0.5, 'c5g': 0.25, 'x_ghost': 0.5, 'c6g': 2.4, 'c7a': 0.7, 'c7b': 0.8, 'c7e': 1.0, 'c7f': 1.0}
MIN_SHOT = 1.2
MINS = {167.62: 2.4, 83.43: 2.0}  # shots that need longer (lantern in the doorway; "But somebody did")

def inside(t, iv): return any(a <= t <= b for a, b in iv)
cuts = list(REMOVE)
bounds = [s[0] for s in SHOTS]
for a, b in zip(lines, lines[1:]):
    e, s = a['at'] + a['dur'], b['at']
    gap, want = s - e, HOLD.get(a['id'], 0.45)
    if gap <= want + 0.15: continue
    bs = [x for x in bounds if e + 0.2 < x <= s + 0.011 and not inside(x, PROTECT) and not any(c0 <= x <= c1 for c0, c1 in REMOVE)]
    if not bs: continue
    x = bs[-1]                                   # cut at the last shot change before the next line
    i = bounds.index(x); prev0 = bounds[i - 1] if i else 0.0; nxt1 = SHOTS[i][1]
    excess = gap - want
    tail = min(excess, x - max(e + min(want, 0.35), prev0 + MINS.get(prev0, MIN_SHOT)))      # keep a little after the line, and a min shot
    head = min(excess - max(tail, 0), s - 0.25 - x, nxt1 - x - MINS.get(x, MIN_SHOT))  # keep a beat of the new shot before the line
    tail, head = max(tail, 0), max(head, 0)
    if tail + head > 0.08: cuts.append((qc(x - tail), qf(x + head)))  # round so the kept side never loses a frame
cuts = sorted(cuts)
keep, t = [], START
for c0, c1 in cuts:
    if c1 <= t: continue
    if c0 > t: keep.append([qf(t), qc(c0)])
    t = max(t, c1)
keep.append([qf(t), qc(END)])
keep = [k for k in keep if k[1] - k[0] > 0.02]

# ---- cold open: the helmsman turns his head; the captain says "Welcome aboard." Then the story.
TEASER = [[qf(267.0), qc(269.9)], [qf(219.94), qc(221.6)]]
segs = [{'from': a, 'to': b, 'teaser': True} for a, b in TEASER] + [{'from': a, 'to': b} for a, b in keep]
o = 0.0
for s in segs:
    s['out'] = round(o, 4); o += round((s['to'] - s['from']) * 24) / 24
total = o
json.dump({'segments': segs, 'duration': round(total, 3), 'teaser_end': segs[len(TEASER)]['out']}, open(os.path.join(OUTD, 'edl.json'), 'w'), indent=1)

def M(t):  # film time -> output time (main body only)
    for s in segs[len(TEASER):]:
        if s['from'] - 1e-6 <= t < s['to'] + 1e-6: return s['out'] + t - s['from']
    return None

# ---- report
print(f"film {DUR:.1f}s -> cut {total:.1f}s ({len(keep)} pieces, teaser {segs[len(TEASER)]['out']:.1f}s)")
for c0, c1 in cuts: print(f"  cut {c0:7.2f}-{c1:7.2f}  ({c1 - c0:4.2f}s)")
for L in lines:
    if M(L['at']) is None or M(min(L['at'] + L['dur'], END - 0.01)) is None: print('!! line not fully kept:', L['id'], L['at'], L['dur'])

# ---- narration_v2.json: same lines, new durations (film-time starts)
cfg2 = dict(CFG)
if VOICES == 'narration_v2': cfg2['voice'] = {'engine': 'chatterbox', 'name': 'builtin', 'speed': 1.0}
else: cfg2['dialogue_voice'] = {'engine': 'chatterbox'}  # narrator stays the original
cfg2['lines'] = [dict(L) for L in CFG['lines']]
by = {L['id']: L for L in lines}
for L in cfg2['lines']: L['at'], L['dur'] = by[L['id']]['at'], by[L['id']]['dur']
json.dump(cfg2, open(os.path.join(ROOT, f'script/ep5/{VOICES}.json'), 'w'), indent=1)

# ---- mouth envelopes (24 fps) from the new takes, for every line a character speaks on screen
LIPS = {}
for L in lines:
    if not L.get('who') or not os.path.exists(os.path.join(VD, L['id'] + '.wav')): continue
    x, sr = sf.read(os.path.join(VD, L['id'] + '.wav'))
    if x.ndim > 1: x = x.mean(1)
    hop = sr // 24; n = len(x) // hop + 2
    r = np.array([np.sqrt(np.mean(x[max(0, i * hop - hop // 2):i * hop + hop] ** 2) + 1e-12) if i * hop - hop // 2 < len(x) else 1e-6 for i in range(n)])
    db = 20 * np.log10(r + 1e-9); top = np.percentile(db, 95)
    v = np.clip((db - (top - 30)) / 26, 0, 1) ** 0.8
    v = np.convolve(v, [0.25, 0.5, 0.25], 'same')
    LIPS[L['id']] = {'who': L['who'], 'at': L['at'], 'dur': L['dur'], 'env': [round(float(a), 2) for a in v]}
open(os.path.join(ROOT, 'film/js/ep5/lips.js'), 'w').write(
    '// mouth envelopes (24 fps) for every spoken line, from the actual voice takes (v2: Chatterbox)\nexport const LIPS = ' + json.dumps(LIPS) + ';\n')
print(f'wrote edl.json, {VOICES}.json, lips.js')
