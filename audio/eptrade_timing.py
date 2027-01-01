#!/usr/bin/env python3
"""Timeline of the trading explainer: takes in build/eptrade/voices -> film/js/eptrade/timing.json (line and word times).
Lines without a take yet are estimated, so the picture can be drawn first. Usage: cbenv python audio/eptrade_timing.py"""
import json, os, re, soundfile as sf
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); V = R + '/build/eptrade/voices/'
C = json.load(open(R + '/script/eptrade/narration.json'))['lines']; cp = R + '/build/eptrade/words.json'
cache = json.load(open(cp)) if os.path.exists(cp) else {}; asr = None; t = 0.12; out = []
for L in C:
    p = V + L['id'] + '.wav'; W = L['text'].split(); t += L['hold']; est = not os.path.exists(p)
    if est: d = len(W) / 2.9; ws = [i / 2.9 for i in range(len(W))]
    else:
        d = sf.info(p).duration; key = f"{L['id']} {os.path.getsize(p)} {os.path.getmtime(p)} {L['text']}"
        if key not in cache:
            if asr is None:
                from faster_whisper import WhisperModel; asr = WhisperModel('small.en', device='cpu', compute_type='int8', cpu_threads=2)
            s, _ = asr.transcribe(p, word_timestamps=True, language='en', beam_size=5, initial_prompt='Ninety seven percent. Rule one. One percent.')
            cache[key] = [[w.word.strip(), round(w.start, 3)] for q in s for w in q.words]
        h = cache[key]; import difflib
        n = lambda s: re.sub(r'[^a-z0-9]', '', s.lower()); ws = [None] * len(W)
        for a, b, k in difflib.SequenceMatcher(None, [n(w) for w in W], [n(w[0]) for w in h], autojunk=False).get_matching_blocks():
            for i in range(k): ws[a + i] = h[b + i][1]
        if ws[0] is None: ws[0] = 0.03
        for i in range(len(W)):  # a word the recogniser wrote another way ("97%"): spread between its neighbours
            if ws[i] is None:
                j = next((j for j in range(i, len(W)) if ws[j] is not None), None); e = ws[j] if j else d; j = j or len(W)
                ws[i] = ws[i - 1] + (e - ws[i - 1]) / (j - i + 1)
    out.append({'id': L['id'], 't0': round(t, 3), 't1': round(t + d, 3), 'est': est, 'words': [[re.sub(r'[^a-z]', '', w.lower()), round(t + s, 3)] for w, s in zip(W, ws)]}); t += d
json.dump(cache, open(cp, 'w')); D = round((t + 0.30) * 60) / 60
json.dump({'duration': D, 'lines': out}, open(R + '/film/js/eptrade/timing.json', 'w'), indent=0)
for l in out: print(l['id'], l['t0'], l['t1'], 'EST' if l['est'] else '', ' '.join(f"{w}@{s:.2f}" for w, s in l['words']))
print('duration', D)
