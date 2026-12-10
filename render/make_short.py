#!/usr/bin/env python3
"""Assemble a vertical Short from rendered segments: audio cut from the episode soundtrack,
word-timed yellow/black captions (ASS, Luckiest Guy), loudness for mobile.
Usage: EP=2 python3 render/make_short.py <segs.json> <video_in.mp4> <out.mp4> [hook text]"""
import json, os, re, subprocess, sys
import numpy as np, soundfile as sf

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
EP = int(os.environ.get('EP', '2'))
SUB = [] if EP == 1 else [f'ep{EP}']
BUILD = os.path.join(ROOT, 'build', *SUB)
SR = 48000
segs_path, video_in, out = sys.argv[1:4]
hook = sys.argv[4] if len(sys.argv) > 4 else ''
segs = json.load(open(segs_path))
cfg = json.load(open(os.environ.get('NARR_JSON') or os.path.join(ROOT, 'script', *SUB, 'narration.json')))
work = os.path.join(BUILD, 'short'); os.makedirs(work, exist_ok=True)

# ---- timeline: film time -> short time (segment lengths are whole frames, as rendered)
tl, t = [], 0.0
for s in segs:
    d = round((s['to'] - s['from']) * 24) / 24
    tl.append((s['from'], s['from'] + d, t)); t += d
TOTAL = t
def to_short(ft):
    for a, b, o in tl:
        if a - 1e-6 <= ft < b: return o + ft - a
    return None

# ---- audio: contiguous runs of segments, joined with short equal-power crossfades at the cuts
song, sr = sf.read(os.environ.get('SOUNDTRACK') or os.path.join(BUILD, 'soundtrack.wav')); assert sr == SR
runs = []
for a, b, o in tl:
    if runs and abs(runs[-1][1] - a) < 1e-6: runs[-1][1] = b
    else: runs.append([a, b, o])
X = 0.12  # seconds of overlap on each side of a cut
mix = np.zeros((int((TOTAL + 1) * SR), 2))
for i, (a, b, o) in enumerate(runs):
    pre = X if i else 0.0; post = X if i < len(runs) - 1 else 0.0
    i0, i1 = int((a - pre) * SR), int((b + post) * SR)
    x = song[i0:i1].copy(); n = len(x)
    if pre: r = np.linspace(0, 1, int(2 * pre * SR)); x[:len(r)] *= np.sin(r * np.pi / 2)[:, None]
    if post: r = np.linspace(1, 0, int(2 * post * SR)); x[n - len(r):] *= np.sin(r * np.pi / 2)[:, None]
    j = int((o - pre) * SR); mix[j:j + n] += x
mix = mix[:int(TOTAL * SR)]
mix[-int(0.6 * SR):] *= np.linspace(1, 0, int(0.6 * SR))[:, None]
raw = os.path.join(work, 'short_raw.wav'); sf.write(raw, mix, SR)
aud = os.path.join(work, 'short_audio.wav')
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', raw, '-af', 'loudnorm=I=-14:TP=-1.5:LRA=11', '-ar', str(SR), aud], check=True)

# ---- word timings: spread words over the voiced parts of each take, weighted by syllables
def syl(w):
    w = re.sub(r'[^a-z]', '', w.lower())
    n = len(re.findall(r'[aeiouy]+', w)) - (1 if w.endswith('e') and not w.endswith('le') and len(w) > 3 else 0)
    return max(1, n) + 0.35
words = []
# WORDS_JSON: [[word, start, end], ...] in film time (the episode's own word timings, e.g. timing.js WT): exact
if os.environ.get('WORDS_JSON'): words = [tuple(w) for w in json.load(open(os.environ['WORDS_JSON']))]
for L in ([] if words else cfg['lines']):
    f = os.path.join(os.environ['NARR_DIR'], L['id'] + '.wav') if os.environ.get('NARR_DIR') else os.path.join(BUILD, 'narration', L['id'] + '.trim.wav')
    x, r = sf.read(f)
    if x.ndim > 1: x = x.mean(1)
    hop = int(0.01 * r); env = np.array([np.sqrt(np.mean(x[i:i + hop] ** 2)) for i in range(0, len(x) - hop, hop)])
    on = env > env.max() * 0.06
    # close gaps shorter than 90 ms (stop consonants), so only real pauses split the speech
    k = 0
    while k < len(on):
        if not on[k]:
            j = k
            while j < len(on) and not on[j]: j += 1
            if j - k < 9 and k > 0 and j < len(on): on[k:j] = True
            k = j
        else: k += 1
    voiced = np.flatnonzero(on) * 0.01  # times (s) of voiced frames
    if len(voiced) == 0: continue
    ws = L['text'].split(); wt = np.array([syl(w) for w in ws]); cum = np.concatenate([[0], np.cumsum(wt)]) / wt.sum()
    idx = lambda q: voiced[min(len(voiced) - 1, int(q * (len(voiced) - 1)))]
    for w, c0, c1 in zip(ws, cum[:-1], cum[1:]):
        words.append((w, L['at'] + idx(c0), L['at'] + idx(c1) + 0.01))

# ---- captions: chunks of up to 3 words (break after punctuation), shown until the next chunk
cap = []
for w, a, b in words:
    sa, sb = to_short(a), to_short(min(b, a + 1.5) - 1e-3)
    if sa is None or sb is None: continue
    cap.append((w, sa, sb))
WEAK = {'the', 'a', 'an', 'of', 'in', 'to', 'no', 'and', 'it', 'its', 'his', 'he', 'into', 'over', 'that', 'had'}
def chunk_cost(ws, last):
    n = sum(len(re.sub(r'[^\w\']', '', w[0])) for w in ws) + len(ws) - 1
    c = 1.0 + max(0, n - 13) * 1.0 + (40 if len(ws) > 3 or n > 17 else 0)
    if not last and ws[-1][0].lower().strip('.,…') in WEAK: c += 2.5          # don't end a caption on "the", "was"...
    if len(ws) == 1 and len(ws[0][0].strip('.,…!?')) <= 4: c += 2.5            # avoid lonely short words
    return c
def split_clause(cl):  # best split of one clause into captions (DP over break points)
    best = [(0.0, None)] + [(1e9, None)] * len(cl)
    for j in range(1, len(cl) + 1):
        for i in range(max(0, j - 3), j):
            c = best[i][0] + chunk_cost(cl[i:j], j == len(cl))
            if c < best[j][0]: best[j] = (c, i)
    out, j = [], len(cl)
    while j: i = best[j][1]; out.append(cl[i:j]); j = i
    return out[::-1]
chunks, clause = [], []
for k, w in enumerate(cap):
    clause.append(w)
    gap = k + 1 < len(cap) and cap[k + 1][1] - w[2] > 0.6                    # a cut or a long pause ends a clause too
    if re.search(r'[.,!?;…]$', w[0]) or gap or k + 1 == len(cap):
        chunks += split_clause(clause); clause = []

from PIL import ImageFont
FONT = ImageFont.truetype(os.path.join(work, 'fonts', 'luckiest.ttf'), 100)
def ts(s):
    s = max(0, s); h = int(s // 3600); m = int(s % 3600 // 60); return f'{h}:{m:02d}:{s % 60:05.2f}'
ev = []
for i, c in enumerate(chunks):
    a = c[0][1]; b = c[-1][2] + 0.35
    b = max(b, a + 0.3)
    if i + 1 < len(chunks): b = min(b, chunks[i + 1][0][1])
    text = re.sub(r'(?<!\.)\.(?!\.)|[,;]', '', ' '.join(w for w, _, _ in c).upper()).replace('...', '…')
    fs = min(200, int(125 * 880 / (FONT.getlength(text) + 2 * len(text))))  # one line, inside the safe width (960 px), with margin: 940 let "I'M ACTUALLY" wrap
    ev.append(f'Dialogue: 0,{ts(a)},{ts(b)},Cap,,0,0,0,,{{\\fs{fs}\\fscx70\\fscy70\\t(0,90,\\fscx108\\fscy108)\\t(90,170,\\fscx100\\fscy100)}}{text}')
if hook:
    top, _, bottom = hook.partition('|')
    ev.append(f'Dialogue: 1,{ts(0)},{ts(4.2)},Hook,,0,0,0,,{{\\fad(120,400)}}{top}' + (f'\\N{{\\c&H0000E1FF&}}{bottom}' if bottom else ''))
ass = os.path.join(work, 'captions.ass')
open(ass, 'w').write(f"""[Script Info]
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
WrapStyle: 0
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Cap,Luckiest Guy,200,&H0000E1FF,&H0000E1FF,&H00000000,&H99000000,0,0,0,0,100,100,2,0,1,11,6,2,60,60,540,1
Style: Hook,Luckiest Guy,118,&H00FFFFFF,&H00FFFFFF,&H00000000,&H99000000,0,0,0,0,100,100,2,0,1,10,6,8,60,60,230,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
""" + '\n'.join(ev) + '\n')
print(f'{len(words)} words timed, {len(chunks)} caption chunks, {TOTAL:.2f}s')

fonts = os.path.join(work, 'fonts')
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', video_in, '-i', aud, '-map', '0:v', '-map', '1:a',
                '-vf', f"ass={ass}:fontsdir={fonts}", '-c:v', 'libx264', '-preset', 'slow', '-b:v', '16M', '-maxrate', '22M', '-bufsize', '32M', '-pix_fmt', 'yuv420p',
                '-profile:v', 'high', '-r', '24', '-c:a', 'aac', '-b:a', '256k', '-shortest', '-movflags', '+faststart', out], check=True)
print('wrote', out)
