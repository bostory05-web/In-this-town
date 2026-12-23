#!/usr/bin/env python3
"""The judge of the clean voice: hears every take the way the viewer will (1.25x), wants every word right, no murmur in a pause, no rough spot, no click, and keeps the most natural one.
  /tmp/claude-0/cbenv/bin/python audio/town_pick.py <ep> [ids...]   # build/ep<ep>/takes -> build/ep<ep>/voice_clean/<line>.wav + voice_report.json"""
import glob, json, os, re, shutil, sys
import numpy as np, soundfile as sf, librosa, parselmouth
from faster_whisper import WhisperModel
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
W = WhisperModel('small.en', device='cpu', compute_type='int8', cpu_threads=int(os.environ.get('THREADS', 2)))
NUM = {'10': 'ten', '12': 'twelve', '40': 'forty', '30': 'thirty', '5': 'five', '7': 'seven', '9': 'nine', '6': 'six', '3': 'three', '4': 'four', '2': 'two', '1': 'one', '10th': 'tenth', 'mister': 'mr', 'okay': 'ok', 'mama': 'mom', 'grey': 'gray', 'everyday': 'every day', 'im': "i'm", 'hangup': 'hang up', 'snowplow': 'snow plow'}
W2 = WhisperModel('base.en', device='cpu', compute_type='int8', cpu_threads=int(os.environ.get('THREADS', 2)))  # a second, weaker listener: what it cannot follow, a viewer on a phone may miss too
norm = lambda s: ' '.join(NUM.get(w, w) for w in re.sub(r"[^a-z0-9' ]", ' ', s.lower().replace('’', "'")).split()).replace("'", '')


def judge(p, text):
    y, sr = sf.read(p); y = y if y.ndim == 1 else y.mean(1); fast = librosa.resample(y, orig_sr=round(sr * 1.25), target_sr=16000, res_type='soxr_hq').astype(np.float32)
    seg = list(W.transcribe(fast, language='en', word_timestamps=True, beam_size=3)[0]); ws = [w for s in seg for w in s.words]; ok = norm(' '.join(s.text for s in seg)) == norm(text); two = ' '.join(s.text for s in W2.transcribe(fast, language='en', beam_size=3)[0]).strip(); ok2 = norm(two) == norm(text); pr = [w.probability for w in ws] or [0]; mp, ap = min(pr), float(np.mean(pr))
    h = parselmouth.Sound(y.astype(np.float64), sr).to_harmonicity_cc(.01, 75, .1, 1.0).values[0]; h = h[h > -100]; hnr = float(np.mean(h)) if len(h) else 0
    pt = parselmouth.Sound(y.astype(np.float64), sr).to_pitch(.005, 65, 300).selected_array['frequency']; st = 12 * np.log2(np.where(pt > 0, pt, np.nan) / 110); jp = int(np.nansum(np.abs(np.diff(st)) > 2.5)); med = float(np.nanmedian(pt[pt > 0]))
    # a murmur: something softer than speech standing alone between two silences
    e = np.sqrt(np.convolve(y ** 2, np.ones(240) / 240, 'same'))[::120]; on = e > .02 * e.max(); ed = np.flatnonzero(np.diff(np.concatenate([[0], on.astype(int), [0]]))).reshape(-1, 2); mur = sum(1 for a, b in ed if e[a:b].max() < .16 * e.max() and (b - a) * .005 > .03 and a > 4 and b < len(on) - 4)
    # every full stop and comma inside the line is a true silence
    want = len(re.findall(r'[.?!,:;](?=[\s"])', re.sub(r'\b(Mr|Mrs|Dr)\.', r'\1', text))); st_ = [(b - a) * .005 / 1.25 for a, b in np.flatnonzero(np.diff(np.concatenate([[0], (e < .02 * e.max()).astype(int), [0]]))).reshape(-1, 2) if a > 4 and b < len(e) - 4 and (b - a) * .005 > .19]
    return dict(stops=len(st_) >= want, gaps=[round(x, 2) for x in st_], ok2=ok2, heard2=None if ok2 else two, ok=ok, prob=round(float(mp), 2), clear=round(ap, 3), hnr=round(hnr, 1), jumps=jp, murmur=mur, pitch=round(med), dur=round(len(y) / sr / 1.25, 2), heard=None if ok else ' '.join(s.text for s in seg).strip())


if __name__ == '__main__':
    ep, only = sys.argv[1], sys.argv[2:]; D = f'{R}/build/ep{ep}'; TK, VO = os.environ.get('TAKES', 'takes3'), os.environ.get('VOICE', 'voice_clear'); os.makedirs(f'{D}/{VO}', exist_ok=True); rp = D + f"/voice_report{('_' + os.environ['PART']) if 'PART' in os.environ else ''}.json"; rep = {}
    L_ = json.load(open(f'{R}/script/ep{ep}/narration.json'))['lines']
    if 'PART' in os.environ: a, b = map(int, os.environ['PART'].split('of')); L_ = L_[a::b]
    for L in L_:
        if only and L['id'] not in only: continue
        T = {}
        for p in sorted(glob.glob(f"{D}/{TK}/{L['id']}_*.wav")):  # what was heard once is kept next to the take
            c = p[:-4] + '.json'
            if os.path.exists(c) and os.path.getmtime(c) > os.path.getmtime(p): T[os.path.basename(p)[:-4]] = json.load(open(c))
            else: T[os.path.basename(p)[:-4]] = r = judge(p, L['text']); json.dump(r, open(c, 'w'))
        if not T: print(L['id'], 'no takes'); continue
        score = lambda r: (r['ok'] and r['stops'], r['ok2'], r['ok'], r['murmur'] == 0, abs(r['pitch'] / 118 - 1) < .085, (r['jumps'] == 0) + (r['prob'] >= .5), r['clear'] + .3 * min(r['prob'], .8) + .012 * r['hnr'] - .03 * r['jumps']); best = max(T, key=lambda k: score(T[k])); b = T[best]; shutil.copy(f'{D}/{TK}/{best}.wav', f"{D}/{VO}/{L['id']}.wav"); rep[L['id']] = {'take': best, **b}
        print(f"{L['id']} {best} clear {b['clear']} prob {b['prob']} hnr {b['hnr']} jumps {b['jumps']} murmur {b['murmur']} pitch {b['pitch']} {b['dur']}s{'' if b['stops'] else '  NO STOP ' + str(b['gaps'])}{'' if b['ok2'] else '  2ND HEARD ' + b['heard2']}{'' if b['ok'] else '  HEARD ' + b['heard'] + ' | all: ' + str([t['heard'] for t in T.values()][:3])}", flush=True); json.dump(rep, open(rp, 'w'), indent=1)
