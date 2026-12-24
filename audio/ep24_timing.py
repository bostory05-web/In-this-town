#!/usr/bin/env python3
"""Ep24 THE GENIE: put every take on the timeline (the holds in script/ep24/narration.json are the pauses before
each line: action, a laugh, music), trim and level the takes, and write
  film/js/ep24/timing.js   T[id] = [at, dur], LIP[id] = {m, r} (24 a second), WT[id] = [[word, t0, t1], ...], DURATION
  build/ep24/timeline.json lines + words (captions), build/ep24/aud/<id>.wav (the trimmed, levelled takes)
Takes come from audio/voicebank.py (locked voices). A line with "same" reuses that line's take (a callback).

  /tmp/claude-0/cbenv/bin/python audio/ep24_timing.py            # from the takes in build/ep24/voice
  python3 audio/ep24_timing.py --estimate                        # before the takes exist: lengths from word counts"""
import json, os, re, sys
import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CFG = os.path.join(ROOT, 'script/ep24/narration.json')
VD = os.path.join(ROOT, 'build/ep24/voice'); AUD = os.path.join(ROOT, 'build/ep24/aud')
SR = 48000
SHOW = {'One Thousand and One Nights': '1001 Nights', 'eighteen eighty one': '1881', 'nineteen twenty six': '1926', 'three thousand': '3,000', 'two thousand': '2,000', 'fifteen hundred': '1,500'}  # how numbers read in the captions


def words_of(text):
    s = text
    for k, v in SHOW.items(): s = s.replace(k, v)
    return s.split()


def estimate(L):
    n = len(L['text'].split()); return round({'narrator': 0.88, 'finn': 0.87, 'crane': 0.83, 'haldor': 0.92, 'chief': 0.92, 'genie': 0.95}.get(L['who'], 0.88) * (0.35 + n / (3.05 if L['who'] == 'narrator' else 2.7)), 2)  # measured on the first 40 takes


def main():
    cfg = json.load(open(CFG)); est = '--estimate' in sys.argv
    if not est:
        import soundfile as sf, librosa
        from scipy import signal
        sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from lipsync import mouth
        from faster_whisper import WhisperModel
        os.makedirs(AUD, exist_ok=True); CP = os.path.join(AUD, 'cache.json'); cache = json.load(open(CP)) if os.path.exists(CP) else {}; asr = None  # only new takes are heard again
    t, T, LIP, WT, WHO, lines, words = 0.0, {}, {}, {}, {}, [], []
    missing = []
    for L in cfg['lines']:
        src = L.get('same', L['id'])
        t += L.get('hold', 0.3)
        if 'pin' in L: t = max(t - L.get('hold', 0.3) + L.get('gap', 0.15), L['pin'])  # this line starts at a fixed second: what comes after it can be rendered before the line in front of it is recorded
        gone = not est and not os.path.exists(os.path.join(VD, src + '.wav'))  # a take still being redone: estimate it
        if gone: missing.append(L['id'])
        if est or gone:
            d = estimate(L); ws = words_of(L['text']); n = sum(len(w) + 2 for w in ws); c = t + 0.05; wt = []
            for w in ws: k = (d - 0.15) * (len(w) + 2) / n; wt.append([w, round(c, 3), round(c + k, 3)]); c += k
            m = [0.6 if (i // 3) % 2 == 0 else 0.15 for i in range(int(d * 24) + 1)]; r = [0] * len(m)
        else:
            fp = os.path.join(VD, src + '.wav'); key = f"{os.path.getmtime(fp):.2f}|{L['text']}"; p = os.path.join(AUD, L['id'] + '.wav'); hit = cache.get(L['id'])
            if hit and hit['key'] == key and os.path.exists(p): d, m, r, H = hit['d'], hit['m'], hit['r'], hit['heard']
            else:
                y, sr = sf.read(os.path.join(VD, src + '.wav'))
                if y.ndim > 1: y = y.mean(1)
                y = librosa.resample(y, orig_sr=sr, target_sr=SR) if sr != SR else y
                y, _ = librosa.effects.trim(y, top_db=40); y = y - y.mean()
                y = signal.sosfilt(signal.butter(2, 70, 'highpass', fs=SR, output='sos'), y)
                rr = np.sqrt(np.mean(y[np.abs(y) > 0.02 * np.abs(y).max()] ** 2)); y = y / (rr + 1e-9) * 0.1
                y = np.concatenate([np.zeros(int(0.02 * SR)), y, np.zeros(int(0.06 * SR))])
                p = os.path.join(AUD, L['id'] + '.wav'); sf.write(p, y, SR, subtype='PCM_16'); d = round(len(y) / SR, 3)
                m, r = mouth(y, SR)
                asr = asr or WhisperModel('small.en', device='cpu', compute_type='int8')
                segs, _ = asr.transcribe(p, word_timestamps=True, language='en'); H = [[float(w.start), float(w.end)] for s in segs for w in s.words]
                cache[L['id']] = {'key': key, 'd': d, 'm': [float(x) for x in m], 'r': [float(x) for x in r], 'heard': H}; json.dump(cache, open(CP, 'w'))
            ws = words_of(L['text'])
            if H and len(H) == len(ws): wt = [[w, round(t + h[0], 3), round(t + h[1], 3)] for w, h in zip(ws, H)]
            else:  # spread the script's words over the heard span, by length
                a, b = (H[0][0], H[-1][1]) if H else (0.05, d - 0.1); n = sum(len(w) + 2 for w in ws); c = a; wt = []
                for w in ws: k = (b - a) * (len(w) + 2) / n; wt.append([w, round(t + c, 3), round(t + c + k, 3)]); c += k
        T[L['id']] = [round(t, 3), d]; WT[L['id']] = wt; WHO[L['id']] = L['who']
        if L['who'] != 'narrator': LIP[L['id']] = {'m': m, 'r': r}
        lines.append({'id': L['id'], 'who': L['who'], 'at': round(t, 3), 'dur': d, 'text': L['text'], 'chapter': L.get('chapter')})
        words += [{'w': w, 't0': a, 't1': b, 'who': 'n' if L['who'] == 'narrator' else 'd'} for w, a, b in wt]
        print(f"{L['id']:5s} {L['who']:9s} {t:7.2f} + {d:5.2f}", flush=True)
        t += d
    dur = round(t + cfg.get('tail', 3.0), 2)
    os.makedirs(os.path.join(ROOT, 'build/ep24'), exist_ok=True)
    json.dump({'lines': lines, 'words': words, 'duration': dur, 'estimate': est or missing}, open(os.path.join(ROOT, 'build/ep24/timeline.json'), 'w'), indent=1)
    os.makedirs(os.path.join(ROOT, 'film/js/ep24'), exist_ok=True)
    open(os.path.join(ROOT, 'film/js/ep24/timing.js'), 'w').write(
        f"// generated by audio/ep24_timing.py{' (ESTIMATE: no takes yet)' if est else ''}{' (estimated lines: ' + ' '.join(missing) + ')' if missing else ''}: [at, dur] per line, mouth shapes (24/s), word times\n"
        f"export const DURATION = {dur};\nexport const WHO = {json.dumps(WHO)};\nexport const T = {json.dumps(T)};\nexport const WT = {json.dumps(WT)};\nexport const LIP = {json.dumps(LIP)};\n")
    print('duration', dur, '| ESTIMATED (no take yet):', ' '.join(missing) if missing else 'none')


if __name__ == '__main__':
    main()
