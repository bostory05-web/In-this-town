#!/usr/bin/env python3
"""Word-by-word captions (the cartoon style): big white heavy words with a thick black outline, one to three words
at a time, popping in on each word's time. Dialogue words are yellow. Reads a timeline JSON
({"words": [{"w", "t0", "t1", "who"}]}, who = 'n' narrator / anything else dialogue) and writes an ASS file.
Extra events (e.g. name cards in the 'Lab' style, top left) can be added from a JSON list of ASS Dialogue lines.
--place t0:t1:an:marginL:marginV (repeatable) moves the captions that start in [t0, t1) to ASS alignment `an`
(numpad: 1 bottom left, 8 top centre, ...) with those margins, for a picture whose text sits where captions go.
Usage: python3 render/captions.py build/epst/aud/timeline.json build/epst/captions.ass [W H] [--extra events.json]
       [--place 450.4:464.2:8:0:170 ...]"""
import json, sys

args = sys.argv[1:]; extra = []; places = []
if '--extra' in args: i = args.index('--extra'); extra = json.load(open(args[i + 1])); del args[i:i + 2]
while '--place' in args:
    i = args.index('--place'); a, b, an, ml, mv = args[i + 1].split(':'); del args[i:i + 2]
    places.append((float(a), float(b), int(an), int(ml), int(mv)))
src, out = args[0], args[1]
W, H = (int(args[2]), int(args[3])) if len(args) > 3 else (1920, 1080)
words = json.load(open(src))['words']

# chunks: break after punctuation, after 2 words, or when a chunk is long enough; never across speakers
chunks, cur = [], []
for i, w in enumerate(words):
    cur.append(w)
    nxt = words[i + 1] if i + 1 < len(words) else None
    text = ' '.join(x['w'] for x in cur)
    if (nxt is None or w['w'][-1] in ',.!?' or nxt['who'] != w['who'] or len(cur) >= 3 or len(text) >= 9
            or nxt['t0'] - w['t1'] > 0.25):
        chunks.append(cur); cur = []

def ts(t):
    t = max(0, t); h = int(t // 3600); m = int(t % 3600 // 60); s = t % 60
    return f'{h}:{m:02d}:{s:05.2f}'

S = H / 1080
head = f"""[Script Info]
ScriptType: v4.00+
PlayResX: {W}
PlayResY: {H}
WrapStyle: 2
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Cap,Inter ExtraBold,{round(78 * S)},&H00FFFFFF,&H00FFFFFF,&H00000000,&H64000000,0,0,0,0,100,100,0,0,1,{round(7 * S)},{round(2 * S)},2,60,60,{round(215 * S)},1
Style: Lab,Inter ExtraBold,{round(70 * S)},&H00FFFFFF,&H00FFFFFF,&H00000000,&H64000000,0,0,0,0,100,100,0,0,1,{round(6 * S)},{round(2 * S)},7,{round(70 * S)},60,{round(60 * S)},1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
lines = []
for k, c in enumerate(chunks):
    t0 = c[0]['t0']; nxt = chunks[k + 1][0]['t0'] if k + 1 < len(chunks) else None
    t1 = c[-1]['t1'] + 0.3
    if nxt is not None: t1 = min(max(c[-1]['t1'] + 0.05, t1), nxt) if nxt - c[-1]['t1'] < 0.45 else min(t1, nxt)
    col = '' if c[0]['who'] == 'n' else r'\c&H00E6FF&'
    text = ' '.join(w['w'] for w in c)
    pl = next((p for p in places if p[0] <= t0 < p[1]), None)
    an, ml, mv = (f'\\an{pl[2]}', round(pl[3] * S), round(pl[4] * S)) if pl else ('', 0, 0)
    lines.append(f"Dialogue: 0,{ts(t0)},{ts(t1)},Cap,,{ml},0,{mv},,{{{an}\\fscx82\\fscy82\\t(0,90,\\fscx100\\fscy100){col}}}{text}")
open(out, 'w').write(head + '\n'.join(lines + extra) + '\n')
print(len(chunks), 'captions:', ' | '.join(' '.join(w['w'] for w in c) for c in chunks))
