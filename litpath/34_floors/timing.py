#!/usr/bin/env python3
"""Every take on the timeline -> timing.js (T[id] = [start, length], WT[id] = words with times, DUR), build/lp34/narration.wav, output .srt.
   /root/cb/bin/python litpath/34_floors/timing.py [--estimate]   (takes in build/lp34/voice; a missing one is estimated)"""
import json, os, sys, numpy as np
H = os.path.dirname(os.path.abspath(__file__)); B = os.path.join(H, '../../build/lp34'); VD = B + '/voice'; SR = 48000; os.makedirs(B, exist_ok=True)
est = '--estimate' in sys.argv; cfg = json.load(open(H + '/narration.json')); CP = B + '/cache.json'; cache = json.load(open(CP)) if os.path.exists(CP) else {}; asr = None
WPS = float(os.environ.get('WPS', 2.75)); t = 0; T, WT, miss, clips = {}, {}, [], []
if not est:
    import soundfile as sf, librosa
    from scipy import signal
for L in cfg['lines']:
    p = f"{VD}/{L['id']}.wav"; t += L['hold']
    if 'pin' in L: t = max(L['pin'], t - L['hold'] + .15)
    ws = L['text'].split()
    if est or not os.path.exists(p):
        miss.append(L['id']); d = .35 + len(ws) / WPS; n = sum(len(w) + 2 for w in ws); c = .05; w_ = []
        for w in ws: k = (d - .15) * (len(w) + 2) / n; w_.append([c, c + k]); c += k
    else:
        key = f"{os.path.getmtime(p):.1f}|{L['text']}"; h = cache.get(L['id'])
        y, sr = sf.read(p); y = y.mean(1) if y.ndim > 1 else y; y = librosa.resample(y, orig_sr=sr, target_sr=SR); y, _ = librosa.effects.trim(y, top_db=40)
        y = signal.sosfilt(signal.butter(2, 65, 'highpass', fs=SR, output='sos'), y - y.mean()); r = np.sqrt(np.mean(y[np.abs(y) > .02 * np.abs(y).max()] ** 2)); y = y / r * .1; y = np.concatenate([np.zeros(960), y, np.zeros(2880)]); d = len(y) / SR; clips.append((t, y))
        if not h or h['key'] != key:
            if asr is None:
                from faster_whisper import WhisperModel
                asr = WhisperModel('small.en', device='cpu', compute_type='int8')
            sf.write(B + '/tmp.wav', y, SR); q = [[float(w.start), float(w.end)] for s in asr.transcribe(B + '/tmp.wav', word_timestamps=True, language='en')[0] for w in s.words]
            if len(q) != len(ws):
                a, b = (q[0][0], q[-1][1]) if q else (.05, d - .1); n = sum(len(w) + 2 for w in ws); c = a; q = []
                for w in ws: k = (b - a) * (len(w) + 2) / n; q.append([c, c + k]); c += k
            cache[L['id']] = h = {'key': key, 'w': q}; json.dump(cache, open(CP, 'w'))
        w_ = h['w']
    T[L['id']] = [round(t, 3), round(d, 3)]; WT[L['id']] = [[w, round(t + a, 3), round(t + b, 3)] for w, (a, b) in zip(ws, w_)]; t += d
DUR = round(np.ceil((t + cfg['tail']) * 30) / 30, 3); open(H + '/timing.js', 'w').write(f'// made by timing.py\nexport const DUR = {DUR}, T = {json.dumps(T)}, WT = {json.dumps(WT)};\n')
json.dump({'DUR': DUR, 'T': T, 'WT': WT, 'missing': miss}, open(B + '/timing.json', 'w'))
if clips and not est:
    y = np.zeros(int(DUR * SR) + SR)
    for a, c in clips: i = int(a * SR); y[i:i + len(c)] += c
    sf.write(B + '/narration.wav', y[:int(DUR * SR)].astype('f4'), SR)
f = lambda x: '%02d:%02d:%02d,%03d' % (x // 3600, x // 60 % 60, x % 60, round(x * 1000) % 1000)
if not miss: open(H + '/../../output/The_Lit_Path_34_100_Floors.srt', 'w').write('\n'.join(f"{i + 1}\n{f(T[L['id']][0])} --> {f(sum(T[L['id']]) + .1)}\n{L['text']}\n" for i, L in enumerate(cfg['lines'])))
print('DUR %.1f = %d:%04.1f' % (DUR, DUR // 60, DUR % 60), 'missing', len(miss), miss[:12])
