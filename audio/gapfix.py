#!/usr/bin/env python3
"""Last pass over the takes for pauses in the middle of a phrase (the viewer heard Ep8's "Every job ... nobody else
wants"). voicebank's close_gaps trusts the recogniser's word times, which can swallow a silence into a word; this pass
trusts the signal: every run of near-silence (45 dB under the take's peak) inside a take is matched to the word joint it
sits in, and if the script has no punctuation at that joint the run is cut down to KEEP s. Silence only: the voice is
never stretched or moved. Prints what it changed; --dry only reports.
Usage (cbenv): python audio/gapfix.py <narration.json> <voices dir> [ids ...] [--dry]"""
import json, os, re, sys
import numpy as np, soundfile as sf

KEEP, LONGER, TH = 0.07, 0.11, -45.0
args = [a for a in sys.argv[1:] if not a.startswith('--')]; dry = '--dry' in sys.argv
cfg, vd, ids = args[0], args[1], set(args[2:])
lines = [L for L in json.load(open(cfg))['lines'] if L.get('who') and not L.get('same') and (not ids or L['id'] in ids)]
from faster_whisper import WhisperModel
asr = WhisperModel('small.en', device='cpu', compute_type='int8', cpu_threads=int(os.environ.get('THREADS', 1)))
log = {}
for L in lines:
    p = os.path.join(vd, L['id'] + '.wav')
    if not os.path.exists(p): continue
    y, sr = sf.read(p, always_2d=False)
    mono = y if y.ndim == 1 else y.mean(1)
    hop = int(0.005 * sr); n = len(mono) // hop
    fr = np.sqrt((mono[:n * hop].reshape(n, hop) ** 2).mean(1) + 1e-20)
    db = 20 * np.log10(fr / fr.max() + 1e-12); q = db < TH
    voiced = np.where(~q)[0]
    if not len(voiced): continue
    runs, i = [], voiced[0]
    while i < voiced[-1]:
        if q[i]:
            j = i
            while q[j]: j += 1
            if (j - i) * 0.005 >= LONGER: runs.append((i * hop, j * hop))
            i = j
        else: i += 1
    if not runs: continue
    segs, _ = asr.transcribe(p, word_timestamps=True, language='en')
    ws = [w for s in segs for w in s.words]
    # the script's pauses (a word that ends in punctuation): find each joint in the recognised words, and protect the
    # silence nearest to it; every other long silence is a stumble inside a phrase
    import difflib
    nz = lambda t: re.sub(r"[^a-z0-9]", '', t.lower())
    toks = re.findall(r"[\w'’-]+[^\s\w'’-]*", L['text'])
    pair = {}
    for i0, j0, n0 in difflib.SequenceMatcher(None, [nz(t) for t in toks], [nz(w.word) for w in ws], autojunk=False).get_matching_blocks():
        for o in range(n0): pair[i0 + o] = j0 + o
    stops = []
    for i, t in enumerate(toks[:-1]):
        if not re.search(r"[^\w'’-]$", t): continue
        j = pair.get(i, pair.get(i + 1, 0) - 1 if (i + 1) in pair else None)
        if j is None or j < 0 or j + 1 >= len(ws): stops.append(None); continue
        stops.append((ws[j].end + ws[j + 1].start) / 2)
    keep_runs = set()
    for st in stops:
        if st is None: continue
        keep_runs |= {r for r, (a, b) in enumerate(runs) if a / sr - 0.3 < st < b / sr + 0.3}   # (conservative: all near it)
    if None in stops: keep_runs |= set(sorted(range(len(runs)), key=lambda r: runs[r][0] - runs[r][1])[:stops.count(None)])  # unmatched: keep the longest
    def near(t):   # the joint a silence sits in, for the report
        k = min(range(1, len(ws)), key=lambda k: abs((ws[k - 1].end + ws[k].start) / 2 - t)) if len(ws) > 1 else 0
        return (ws[k - 1].word.strip(), ws[k].word.strip()) if k else ('?', '?')
    cut = [(a, b, *near((a + b) / 2 / sr)) for r, (a, b) in enumerate(runs) if r not in keep_runs]
    if not cut: continue
    out, last = [], 0
    for a, b, w0, w1 in cut:
        keep = int(KEEP * sr); m = a + (b - a - keep) // 2
        out.append(y[last:m]); last = m + (b - a - keep)
    out.append(y[last:])
    log[L['id']] = [f"{w0}|{w1} {(b - a) / sr:.2f}->{KEEP:.2f}" for a, b, w0, w1 in cut]
    print(L['id'], '; '.join(log[L['id']]), '(dry run)' if dry else '')
    if not dry: sf.write(p, np.concatenate(out), sr, subtype=sf.info(p).subtype)
print('mid-phrase silences cut:', sum(len(v) for v in log.values()), 'in', len(log), 'takes')
