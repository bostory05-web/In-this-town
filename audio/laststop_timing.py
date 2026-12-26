#!/usr/bin/env python3
"""The Last Stop: pick the best take of every line (right words, steady pitch, no rushing), 1.10x with the pitch rising, lay them on the timeline -> voice.wav + film/js/eplaststop/timing.js
   Lines without a good take yet get an estimated length, so the drawing can start.   (Python with faster-whisper, soundfile)"""
import json, re, glob, os, sys, difflib, numpy as np, soundfile as sf
B = 'build/eplaststop/'; S = 1.10; SR = 48000; os.makedirs('film/js/eplaststop', exist_ok=True)
HOT = """at midnight.|ever comes back.|my little brother.|in my pajamas.|said my name.|never seen him|eleven.|eight,|everything.|soup.|just go away.|he did.|one green sock,|a candle|the way home.|tuesday, midnight.|very old.|a ticket.|three rules|never|only once.|one sock.|rule one.|three other people|crying.|two tickets.|the clock tower.|slow down.|it was morning.|first stop,|everybody was smiling.|even the fish.|he smiled.|they all said no.|smile, or else.|wasn't smiling.|the smile police|a bucket of glue.|the clown|he cried|cried with him.|finally needed him.|the children|in charge.|six.|against the law.|a horse.|to be fine.|my brother,|a different brother.|only want mine.|a toy train|forty years|he stayed too.|backwards.|the rain fell|threw a stick,|always yesterday.|was tuesday.|it was leo.|backwards,|further away.|you can't touch it.|feeding the birds.|he was still here.|second ticket.|i don't need it|and she stayed.|me and the driver.|do you have a family?|half of his sandwich.|floated away.|falling up.|like balloons.|into the sky.|only the cord.|so i pulled it.|caught my arm.|i've got you.|one green sock.|too scared|very dark,|i knew them.|our town.|different times.|seen this boy?|it was me.|all the way down.|sixty years.|on one side.|leo?|to get me.|five minutes.|never turns around.|put up his hand.|the pedals.|every night,|one night.|it was you?|still angry.|only a ticket can.|already used mine.|one more ticket.|faster than|the clown waved.|one minute before midnight.|a very small boy|happens to you?|i get to be eight.|pulled the cord.|i ran.|he lost one sock.|to go away.|i ever said.|nobody was driving.|a blue cap|still afraid of soup.|still have the ticket.|the school bus|who are late.|slows down|and he waves.|know why.""".split('|')
SOFT = set('and but so to in on at with who that by for from of into when like as if because then or was is'.split())
def chunk(text):  # captions of 1 to 5 words, broken only between phrases
    w = text.split(); n = len(w); best = [0] + [1e9] * n; prev = [0] * (n + 1)
    for j in range(1, n + 1):
        for i in range(max(0, j - 6), j):
            c = w[i:j]; ln = len(' '.join(c)); k = 1 + (abs(j - i - 4) ** 1.6) * .35 + (9 if ln > 27 else 0) + (6 if j - i > 5 else 0)
            k += 7 * sum(x[-1] in '.,?' for x in c[:-1])
            if j < n and w[j - 1][-1] not in '.,?': k += .3 if w[j].lower() in SOFT else 2.2
            if j < n and w[j - 1].lower() in SOFT | {'the', 'a', 'my', 'his', 'our', 'very', 'i', 'he', 'she', 'they', 'one', 'only', "didn't", 'had'}: k += 4
            if best[i] + k < best[j]: best[j] = best[i] + k; prev[j] = i
    o = []; j = n
    while j: o.append(' '.join(w[prev[j]:j])); j = prev[j]
    return [('*' if any(h == c.lower() or (len(h) > 9 and h in c.lower()) for h in HOT) else '') + c for c in o[::-1]]
L = json.load(open('script/town/laststop/lines.json')); norm = lambda s: re.sub(r'[^a-z0-9]', '', s.lower().replace('pyjamas', 'pajamas').replace('27', 'twentyseven').replace('30', 'thirty').replace('60', 'sixty').replace('40', 'forty').replace('10', 'ten').replace('1', 'one').replace('2', 'two').replace('3', 'three').replace('mustache', 'moustache').replace('okay', 'ok'))
CF = B + 'takes.json'; C = json.load(open(CF)) if os.path.exists(CF) else {}
def pitch(x, sr):  # median voiced pitch by autocorrelation
    x = x[::3]; sr /= 3; n = int(sr * 0.045); P = []
    for i in range(0, len(x) - n, int(sr * 0.02)):
        f = x[i:i + n] * np.hanning(n); e = np.dot(f, f)
        if e < 0.02: continue
        a = np.fft.irfft(np.abs(np.fft.rfft(f, 2 * n)) ** 2)[:n]; lo, hi = int(sr / 330), int(sr / 75); k = lo + int(np.argmax(a[lo:hi]))
        if a[k] > 0.45 * a[0]: P.append(sr / k)
    return float(np.median(P)) if P else 0
import time
todo = [f for l in L for f in sorted(glob.glob(f"{B}v/{l['id']}_*.wav")) if f not in C and time.time() - os.path.getmtime(f) > 5]
if todo and '--draft' not in sys.argv or not C:
    from faster_whisper import WhisperModel
    m = WhisperModel('small.en', device='cpu', compute_type='int8', cpu_threads=int(os.environ.get('TH', 2)))
    for f in todo:
        x, sr = sf.read(f, dtype='float32'); y = np.interp(np.arange(0, len(x) / sr, 1 / 16000), np.arange(len(x)) / sr, x).astype('float32')
        seg, _ = m.transcribe(y, word_timestamps=True, beam_size=3); C[f] = {'w': [[w.word.strip(), round(w.start, 3), round(w.end, 3)] for s in seg for w in s.words], 'p': round(pitch(x, sr), 1), 'd': round(len(x) / sr, 2)}; json.dump(C, open(CF, 'w'))
med = np.median([v['p'] for v in C.values() if v['p']]); PICK = json.load(open('script/town/laststop/picks.json')) if os.path.exists('script/town/laststop/picks.json') else {}
def body(x, sr):  # the spoken part
    e = np.convolve(np.abs(x), np.ones(480) / 480, 'same'); z = np.flatnonzero(e > 10 ** (-41 / 20)); return max(0, z[0] - int(.03 * sr)), min(len(x), z[-1] + int(.09 * sr))
def fit(words, ws):  # give each script word a time, even where the ear wrote it differently
    a, b = [norm(w) for w in words], [norm(w[0]) for w in ws]; T = [None] * len(a)
    for t in difflib.SequenceMatcher(None, a, b, False).get_matching_blocks():
        for k in range(t.size): T[t.a + k] = ws[t.b + k][1:]
    good = sum(t is not None for t in T) / len(a)
    for i, t in enumerate(T):
        if t is None: p = next((T[j][1] for j in range(i - 1, -1, -1) if T[j]), ws[0][1] if ws else 0); q = next((T[j][0] for j in range(i + 1, len(T)) if T[j]), p + .35); T[i] = [p, max(q, p + .08)]
    return good, T
out = []; at = 0.0; T = {}; WT = {}; CAP = []; miss = []; used = {}
for l in L:
    id_ = l['id']; ch = chunk(l['text']); words = [(w.strip('*'), n) for n, c in enumerate(ch) for w in c.split()]; assert [w for w, _ in words] == l['text'].split(), (id_, words, l['text'])
    best = None
    for f in sorted(glob.glob(f"{B}v/{id_}_*.wav")):
        if f not in C: continue
        good, tt = fit([w for w, _ in words], C[f]['w']); extra = max(0, len(C[f]['w']) - len(words)); st = 12 * np.log2(max(C[f]['p'], 1) / med); rate = C[f]['d'] / len(l['text'])
        sc = 8 * (1 - good) + .6 * extra + .45 * max(0, abs(st) - .8) + 12 * abs(rate - .068)
        if PICK.get(id_) == int(f[:-4].split('_')[-1]): sc = -9
        if not best or sc < best[0]: best = [round(sc, 2), f, tt, good, round(st, 1)]
    at += l['gap']; out.append(np.zeros(int(l['gap'] * SR), 'float32'))
    if best:
        used[id_] = best[:2] + best[3:]; x, sr = sf.read(best[1], dtype='float32'); a, b = body(x, sr); y = x[a:b]; n = int(len(y) / sr / S * SR); seg = np.interp(np.arange(n) * S / SR * sr, np.arange(len(y)), y).astype('float32'); r = np.sqrt(np.mean(seg[np.abs(seg) > .02] ** 2)); seg *= .13 / r; f = 300; seg[:f] *= np.linspace(0, 1, f); seg[-f * 3:] *= np.linspace(1, 0, f * 3); tw = [[w, round(at + (t[0] - a / sr) / S, 3), round(at + (t[1] - a / sr) / S, 3)] for (w, _), t in zip(words, best[2])]
        if '--caps' in sys.argv: print(id_, ' | '.join(ch))
        if best[0] > 1.2: miss.append((id_, best[0], ' '.join(w[0] for w in C[best[1]]['w'])))
    else:
        d = len(l['text']) * .066 / S * 1.02 + .1; seg = np.zeros(int(d * SR), 'float32'); tot = sum(len(w) + 1 for w, _ in words); q = 0; tw = []; miss.append((id_, 'no take'))
        for w, _ in words: tw.append([w, round(at + d * q / tot, 3), round(at + d * (q + len(w)) / tot, 3)]); q += len(w) + 1
    d = len(seg) / SR; tw[0][1] = round(max(at, min(tw[0][1], at + .12)), 3)
    for k in range(1, len(tw)): tw[k][1] = max(tw[k][1], tw[k - 1][1] + .04)
    T[id_] = [round(at, 3), round(d - .05, 3)]; WT[id_] = tw
    for c in range(len(ch)): idx = [k for k, (_, m_) in enumerate(words) if m_ == c]; CAP.append([ch[c].replace('*', '').upper(), tw[idx[0]][1], 0, int('*' in ch[c])])
    CAP[-1][2] = round(at + d + .3, 3); out.append(seg); at += d
for a, b in zip(CAP, CAP[1:]): a[2] = b[1] if not a[2] else min(a[2], b[1])
TAIL = 0.9; out.append(np.zeros(int(TAIL * SR), 'float32')); v = np.concatenate(out); sf.write(B + 'voice.wav', v, SR); D = round(len(v) / SR, 2)
n60 = int(D * 60); lv = np.array([np.sqrt(np.mean(v[int(i * SR / 60):int(i * SR / 60) + 1200] ** 2) + 1e-12) for i in range(n60)]); lv = np.clip(lv / np.percentile(lv[lv > .01], 88), 0, 1)
open('film/js/eplaststop/timing.js', 'w').write(f'// generated by audio/laststop_timing.py\nexport const ENV = {json.dumps([int(q * 99) for q in lv]).replace(" ", "")};\nexport const DURATION = {D};\nexport const T = {json.dumps(T)};\nexport const WT = {json.dumps(WT)};\nexport const CAP = {json.dumps(CAP)};\n')
json.dump({'D': D, 'T': T, 'WT': WT, 'used': used}, open(B + 'timing.json', 'w')); print('length', D, 'median pitch', round(med, 1), 'takes', len(C)); print('look at:', *miss, sep='\n  '); print({k: (v[1].split('_')[-1][:-4], v[0], v[3]) for k, v in used.items()})
