#!/usr/bin/env python3
"""The Late Mirror: pick the best take of every line (right words, steady pitch, no rushing), 1.25x with the pitch rising, lay them on the timeline -> voice.wav + film/js/epmirror/timing.js
   Lines without a good take yet get an estimated length, so the drawing can start.   (Python with faster-whisper, soundfile)"""
import json, re, glob, os, sys, difflib, numpy as np, soundfile as sf
B = 'build/epmirror/'; S = 1.25; SR = 48000; os.makedirs('film/js/epmirror', exist_ok=True)
CAPS = {a: b for a, b in (l.split(' ;; ') for l in '''rule ;; In this town, | your reflection | is always | *one second late.
wave ;; You wave. | *Then he waves.
first ;; But one morning, | *mine moved first.
scared ;; He looked | right at me. | And he was | *scared.
dad ;; I told my dad.
shy ;; My dad has | *no reflection. | He says it's | *shy.
school ;; So I went | to school.
duck ;; In the bakery window, | my reflection | *ducked. | *So I ducked.
cake ;; A wedding cake | flew over | *my head.
spoon ;; At lunch, | he was in | *my spoon. | He shook | his head.
soup ;; So I didn't | eat the soup. | *The mayor did.
bath ;; The mayor is still | *in the bathroom.
bus ;; On the bus, | he was on | the driver's | *bald head.
jump ;; He jumped. | *So I jumped.
piano ;; And *a piano | landed on | my seat.
lucky ;; I was the | *luckiest kid | in town.
paler ;; But every time | he moved first, | he got a little | *paler.
wall ;; That night, | I could see | the wall | *right through him.
stop ;; I told him | *to stop. | He shook | his head.
lake ;; The next day, | the lake | was frozen. | It was like one | *giant mirror.
ran ;; I ran, | and he ran | under my feet. | *Then he stopped.
bang ;; He was | *banging | on the ice, | with both hands.
hear ;; I couldn't | hear him. | But I | *stopped too.
broke ;; One step | in front of me, | *the ice broke.
bye ;; He smiled. | He waved | *goodbye.
late ;; And for the | first time, | I was the one | who was *late.
empty ;; At home, | my mirror | was *empty.
sat ;; My dad sat down | next to me.
same ;; He said, | mine did it | on *the same lake.
look ;; The next morning, | I didn't want | to look.
some ;; But there was | *somebody | in my mirror.
itwas ;; It was | *my dad.
pj ;; He was standing | behind the | *empty frame, | in *my pajamas, | with my *toothbrush.
copy ;; And he copied | everything I did.
onelate ;; *One second late.
thirty ;; I'm thirty now. | My mirror is | still *empty.
anyway ;; But this morning, | I waved at it | *anyway.
end ;; And one second later,'''.split('\n'))}
L = json.load(open('script/town/mirror/lines.json')); norm = lambda s: re.sub(r'[^a-z0-9]', '', s.lower().replace('pyjamas', 'pajamas').replace('30', 'thirty').replace('1', 'one'))
CF = B + 'takes.json'; C = json.load(open(CF)) if os.path.exists(CF) else {}
def pitch(x, sr):  # median voiced pitch by autocorrelation
    x = x[::3]; sr /= 3; n = int(sr * 0.045); P = []
    for i in range(0, len(x) - n, int(sr * 0.02)):
        f = x[i:i + n] * np.hanning(n); e = np.dot(f, f)
        if e < 0.02: continue
        a = np.fft.irfft(np.abs(np.fft.rfft(f, 2 * n)) ** 2)[:n]; lo, hi = int(sr / 330), int(sr / 75); k = lo + int(np.argmax(a[lo:hi]))
        if a[k] > 0.45 * a[0]: P.append(sr / k)
    return float(np.median(P)) if P else 0
todo = [f for l in L for f in sorted(glob.glob(f"{B}v/{l['id']}_*.wav")) if f not in C]
if todo and '--draft' not in sys.argv or not C:
    from faster_whisper import WhisperModel
    m = WhisperModel('small.en', device='cpu', compute_type='int8', cpu_threads=int(os.environ.get('TH', 2)))
    for f in todo:
        x, sr = sf.read(f, dtype='float32'); y = np.interp(np.arange(0, len(x) / sr, 1 / 16000), np.arange(len(x)) / sr, x).astype('float32')
        seg, _ = m.transcribe(y, word_timestamps=True, beam_size=3); C[f] = {'w': [[w.word.strip(), round(w.start, 3), round(w.end, 3)] for s in seg for w in s.words], 'p': round(pitch(x, sr), 1), 'd': round(len(x) / sr, 2)}; json.dump(C, open(CF, 'w'))
med = np.median([v['p'] for v in C.values() if v['p']]); PICK = json.load(open('script/town/mirror/picks.json')) if os.path.exists('script/town/mirror/picks.json') else {}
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
    id_ = l['id']; ch = [c.strip() for c in CAPS[id_].split('|')]; words = [(w.strip('*'), n) for n, c in enumerate(ch) for w in c.split()]; assert [w for w, _ in words] == l['text'].split(), (id_, words, l['text'])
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
TAIL = 0.42; out.append(np.zeros(int(TAIL * SR), 'float32')); v = np.concatenate(out); sf.write(B + 'voice.wav', v, SR); D = round(len(v) / SR, 2)
n60 = int(D * 60); lv = np.array([np.sqrt(np.mean(v[int(i * SR / 60):int(i * SR / 60) + 1200] ** 2) + 1e-12) for i in range(n60)]); lv = np.clip(lv / np.percentile(lv[lv > .01], 88), 0, 1)
open('film/js/epmirror/timing.js', 'w').write(f'// generated by audio/mirror_timing.py\nexport const ENV = {json.dumps([int(q * 99) for q in lv]).replace(" ", "")};\nexport const DURATION = {D};\nexport const T = {json.dumps(T)};\nexport const WT = {json.dumps(WT)};\nexport const CAP = {json.dumps(CAP)};\n')
json.dump({'D': D, 'T': T, 'WT': WT, 'used': used}, open(B + 'timing.json', 'w')); print('length', D, 'median pitch', round(med, 1), 'takes', len(C)); print('look at:', *miss, sep='\n  '); print({k: (v[1].split('_')[-1][:-4], v[0], v[3]) for k, v in used.items()})
