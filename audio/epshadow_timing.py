#!/usr/bin/env python3
"""Short ONE SHADOW: put every take on the timeline (the holds in script/epshadow/narration.json are the pauses before
each line: action, a laugh, music), trim and level the takes, and write
  film/js/epshadow/timing.js   T[id] = [at, dur], LIP[id] = {m, r} (24 a second), WT[id] = [[word, t0, t1], ...], DURATION
  build/epshadow/timeline.json lines + words (captions), build/epshadow/aud/<id>.wav (the trimmed, levelled takes)
"speed" in narration.json (the viewer asked for 1.25x, Dec 2026) plays EVERY take faster like a tape: one clean resample, so the
pitch rises with it (1.25x = +3.9 semitones, 135 -> 169 Hz, the reference Short's narrator sits at 176 Hz) and nothing is
time-stretched. It is one number for the whole Short, never per line.
Takes come from audio/voicebank.py (locked voices). A line with "same" reuses that line's take (a callback).

  /tmp/claude-0/cbenv/bin/python audio/epshadow_timing.py            # from the takes in build/epshadow/voice
  python3 audio/epshadow_timing.py --estimate                        # before the takes exist: lengths from word counts"""
import json, os, re, sys
import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
EP = os.environ.get('EP', 'shadow')  # the town Shorts share this script: EP=knock ...
CFG = os.path.join(ROOT, f'script/ep{EP}/narration.json')
# "voice_dir": "voice_adam" in narration.json = Adam's takes (audio/elevenlabs_say.py). Their lines keep part of their own loudness ("lev", dB): a whisper stays softer, a shout louder.
VD = os.path.join(ROOT, f'build/ep{EP}', json.load(open(CFG)).get('voice_dir', 'voice')); AUD = os.path.join(ROOT, f'build/ep{EP}/aud')
SR = 48000
NARR = ('narrator', 'teller', 'adam')  # off-screen storytellers: no lip-sync
SHOW = {}  # how numbers read in the captions


def words_of(text):
    s = text
    for k, v in SHOW.items(): s = s.replace(k, v)
    return s.split()


def estimate(L):
    n = len(L['text'].split()); return round(0.35 + n / (3.05 if L['who'] in NARR else 2.7) + 0.25 * L['text'].count('...'), 2)


def align(ws, heard, d):
    """time every script word: the words the recogniser heard the same keep their times, the rest are spread in between"""
    import difflib
    key = lambda w: re.sub(r'[^a-z0-9]', '', w.lower()); A = [key(w) for w in ws]; H = [key(h.word) for h in heard]; at = [None] * len(ws)
    if len(A) == len(H): return [[w, h.start, h.end] for w, h in zip(ws, heard)]
    for a, b, n in difflib.SequenceMatcher(None, A, H, autojunk=False).get_matching_blocks():
        for j in range(n): at[a + j] = (heard[b + j].start, heard[b + j].end)
    i = 0
    while i < len(ws):
        if at[i] is None:
            j = i
            while j < len(ws) and at[j] is None: j += 1
            a = at[i - 1][1] if i else 0.03; b = at[j][0] if j < len(ws) else d - 0.08; n = sum(len(w) + 2 for w in ws[i:j]); c = a
            for q in range(i, j): k = max(0.05, b - a) * (len(ws[q]) + 2) / n; at[q] = (c, c + k); c += k
            i = j
        else: i += 1
    return [[w, a, b] for w, (a, b) in zip(ws, at)]


def beats(y, wt, L):
    """"beat": {"7": 0.7} = at least 0.7 s of silence in all before word 7 (counted from 0): what is missing is put in in the quietest spot between the
    two words, so the voice itself is untouched"""
    fr = int(0.01 * SR)
    for k, add in sorted(((int(a), b) for a, b in L.get('beat', {}).items()), reverse=True):
        q = np.sqrt(np.convolve(y ** 2, np.ones(4 * fr) / (4 * fr), 'same')); a = int(max(wt[k - 1][1] + 0.05, wt[k - 1][2] - 0.25) * SR); b = int(min(wt[k][2] - 0.05, wt[k][1] + 0.3) * SR)
        i = a + int(np.argmin(q[a:b])); lim = 0.12 * q.max(); on = i
        while on < len(y) - 1 and q[on] < lim: on += fr
        off = i
        while off > 0 and q[off] < lim: off -= fr
        if q[i] > 0.1 * q.max(): print(f"   !! {L['id']}: no silence before word {k} ({wt[k][0]}): beat left out"); continue
        add = max(0.0, add - (on - off) / SR); f = int(0.01 * SR); h = y[:i].copy(); g = y[i:].copy(); h[-f:] *= np.linspace(1, 0, f); g[:f] *= np.linspace(0, 1, f)
        y = np.concatenate([h, np.zeros(int(add * SR)), g]); wt[k - 1][2] = off / SR; wt[k][1] = on / SR
        for w in wt[k:]: w[1] += add; w[2] += add
    return y, wt


def stops(y, wt, L, stop, comma):
    """the viewer: "respect the dot". Every full stop inside a line is `stop` seconds of true silence, every comma `comma` (settings "stop" / "comma" in narration.json); the voice itself is untouched"""
    q = np.sqrt(np.convolve(y ** 2, np.ones(int(.01 * SR)) / int(.01 * SR), 'same')); lim = .02 * q.max()
    for k in range(len(wt) - 1, 0, -1):
        m = re.search(r'[.?!,:;]$', wt[k - 1][0]);
        if not m or wt[k - 1][0] in ('Mr.', 'Mrs.', 'Dr.') or str(k) in L.get('beat', {}): continue
        want = comma if m.group() in ',;' else stop; a = int(max(wt[k - 1][1] + .04, wt[k - 1][2] - .3) * SR); b = int(min(wt[k][2] - .03, wt[k][1] + .3) * SR); quiet = q[a:b] < lim
        d = np.flatnonzero(np.diff(np.concatenate([[0], quiet.astype(int), [0]]))).reshape(-1, 2)
        if not len(d): print(f"   !! {L['id']}: no silence after '{wt[k - 1][0]}'"); continue
        i, j = max(d, key=lambda z: z[1] - z[0]); i += a; j += a
        while j < len(y) and q[j] < lim: j += 1
        while i > 0 and q[i] < lim: i -= 1
        have = (j - i) / SR; add = want - have; pad = int(.02 * SR)
        if add > 0: c = (i + j) // 2; y = np.concatenate([y[:c], np.zeros(int(add * SR)), y[c:]])
        elif add < -.02: cut = int(-add * SR); c = i + pad; cut = min(cut, j - pad - c); y = np.concatenate([y[:c], y[c + cut:]]); add = -cut / SR
        wt[k - 1][2] = min(wt[k - 1][2], i / SR); wt[k][1] = j / SR if abs(wt[k][1] - j / SR) > .02 else wt[k][1]; wt[k][1] += add
        for w in wt[k + 1:]: w[1] += add
        for w in wt[k:]: w[2] += add
    return y, wt


def main():
    cfg = json.load(open(CFG)); est = '--estimate' in sys.argv; sp = float(cfg.get('speed', 1.0)); cp = os.path.join(ROOT, f'build/ep{EP}/words_cache.json')
    cache = json.load(open(cp)) if os.path.exists(cp) else {}  # the recogniser's word times per take: changing a pause is instant
    if not est:
        import soundfile as sf, librosa
        from scipy import signal
        sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from lipsync import mouth
        from faster_whisper import WhisperModel
        asr = None; os.makedirs(AUD, exist_ok=True)
    t, T, LIP, WT, WHO, lines, words = 0.0, {}, {}, {}, {}, [], []
    missing = []; LEV = {}
    if not est and cfg.get('voice_dir'):
        for L in cfg['lines']:
            q = os.path.join(VD, L.get('same', L['id']) + '.wav')
            if os.path.exists(q): x = sf.read(q)[0]; LEV[L['id']] = 20 * np.log10(np.sqrt(np.mean(x[np.abs(x) > 0.02 * np.abs(x).max()] ** 2)) + 1e-9)
        md = float(np.median(list(LEV.values()) or [0])); LEV = {k: round(float(np.clip(0.5 * (v - md), -4, 2)), 1) for k, v in LEV.items()}
    for L in cfg['lines']:
        src = L.get('same', L['id'])
        t += L.get('hold', 0.3) if 'stop' not in cfg or t == 0 else max(L.get('hold', 0.3), cfg['stop'] - 0.07)  # (a take brings about 0.07 s of silence with it)
        gone = not est and not os.path.exists(os.path.join(VD, src + '.wav'))  # a take still being redone: estimate it
        if gone: missing.append(L['id'])
        if est or gone:
            d = estimate(L) / sp; ws = words_of(L['text']); n = sum(len(w) + 2 for w in ws); c = t + 0.05; wt = []
            for i, w in enumerate(ws): c += max(0, L.get('beat', {}).get(str(i), 0) - 0.15); k = (d - 0.15) * (len(w) + 2) / n; wt.append([w, round(c, 3), round(c + k, 3)]); c += k
            d = round(d + sum(max(0, b - 0.15) for b in L.get('beat', {}).values()), 3)
            m = [0.6 if (i // 3) % 2 == 0 else 0.15 for i in range(int(d * 24) + 1)]; r = [0] * len(m)
        else:
            y, sr = sf.read(os.path.join(VD, src + '.wav'))
            if y.ndim > 1: y = y.mean(1)
            y = librosa.resample(y, orig_sr=sr, target_sr=SR) if sr != SR else y
            y, _ = librosa.effects.trim(y, top_db=40); y = y - y.mean()
            y = signal.sosfilt(signal.butter(2, 70, 'highpass', fs=SR, output='sos'), y)
            rr = np.sqrt(np.mean(y[np.abs(y) > 0.02 * np.abs(y).max()] ** 2)); y = y / (rr + 1e-9) * 0.1
            y = np.concatenate([np.zeros(int(0.02 * SR)), y, np.zeros(int(0.06 * SR))])
            p = os.path.join(AUD, L['id'] + '.wav'); sf.write(p, y, SR, subtype='PCM_16')
            key = f"{src}:{os.path.getmtime(os.path.join(VD, src + '.wav')):.0f}:{L['text']}"
            if key not in cache:
                asr = asr or WhisperModel('small.en', device='cpu', compute_type='int8', cpu_threads=int(os.environ.get('THREADS', 1)))  # (one core: with four it fights the render for them and takes ten times as long)
                segs, _ = asr.transcribe(p, word_timestamps=True, language='en'); cache[key] = align(words_of(L['text']), [w for g in segs for w in g.words], len(y) / SR)
                cache[key] = [[w, float(a), float(b)] for w, a, b in cache[key]]; json.dump(cache, open(cp, 'w'))
            wt = [list(w) for w in cache[key]]
            if sp != 1: y = librosa.resample(y, orig_sr=round(SR * sp), target_sr=SR, res_type='soxr_vhq'); wt = [[w, a / sp, b / sp] for w, a, b in wt]
            if 'stop' in cfg: y, wt = stops(y, wt, L, cfg['stop'], cfg.get('comma', .2))
            y, wt = beats(y, wt, L)
            for k in range(1, len(wt)): wt[k][1] = max(wt[k][1], wt[k - 1][1] + .09); wt[k - 1][2] = min(max(wt[k - 1][2], wt[k - 1][1] + .06), wt[k][1])  # (a short word after a comma: the listener may put it too early)
            wt[-1][2] = max(wt[-1][2], wt[-1][1] + .06); sf.write(p, y, SR, subtype='PCM_16')
            d = round(len(y) / SR, 3); m, r = mouth(y, SR); wt = [[w, round(t + a, 3), round(t + b, 3)] for w, a, b in wt]
        T[L['id']] = [round(t, 3), d]; WT[L['id']] = wt; WHO[L['id']] = L['who']
        if L['who'] not in NARR: LIP[L['id']] = {'m': m, 'r': r}
        lines.append({'id': L['id'], 'who': L['who'], 'at': round(t, 3), 'dur': d, 'lev': LEV.get(L['id'], 0), 'text': L['text'], 'chapter': L.get('chapter')})
        words += [{'w': w, 't0': a, 't1': b, 'who': 'n' if L['who'] in NARR else 'd'} for w, a, b in wt]
        print(f"{L['id']:5s} {L['who']:9s} {t:7.2f} + {d:5.2f}", flush=True)
        t += d
    dur = round(t + cfg.get('tail', 3.0), 2)
    os.makedirs(os.path.join(ROOT, f'build/ep{EP}'), exist_ok=True)
    json.dump({'lines': lines, 'words': words, 'duration': dur, 'estimate': est or missing}, open(os.path.join(ROOT, f'build/ep{EP}/timeline.json'), 'w'), indent=1)
    os.makedirs(os.path.join(ROOT, f'film/js/ep{EP}'), exist_ok=True)
    open(os.path.join(ROOT, f'film/js/ep{EP}/timing.js'), 'w').write(
        f"// generated by audio/epshadow_timing.py{' (ESTIMATE: no takes yet)' if est else ''}{' (estimated lines: ' + ' '.join(missing) + ')' if missing else ''}: [at, dur] per line, mouth shapes (24/s), word times\n"
        f"export const DURATION = {dur};\nexport const WHO = {json.dumps(WHO)};\nexport const T = {json.dumps(T)};\nexport const WT = {json.dumps(WT)};\nexport const LIP = {json.dumps(LIP)};\n")
    print('duration', dur, '| ESTIMATED (no take yet):', ' '.join(missing) if missing else 'none')


if __name__ == '__main__':
    main()
