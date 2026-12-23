#!/usr/bin/env python3
"""Adam (Kokoro am_adam), CLEAN (the viewer, Dec 2026: "do better the voice, it glitches sometimes, do every line clean").
What glitched in kokoro_adam.py: pauses stretched INSIDE the engine (it filled them with a murmur: "If it ducks, oh, you duck"), a shaking pitch, a second voice mixed in.
Here the engine speaks with its own melody and its own timing; every pause is cut to true silence afterwards; several takes per line are made and town_voice.py keeps the best.

  /tmp/claude-0/qwenv/bin/python audio/kokoro_clean.py <ep> [ids...]   # script/ep<ep>/narration.json -> build/ep<ep>/takes/<line>_<take>.wav"""
import json, os, re, sys
import numpy as np, soundfile as sf, torch
torch.set_num_threads(int(os.environ.get('THREADS', 2)))
from kokoro import KModel, KPipeline
K = os.environ.get('KOKORO', '/tmp/claude-0/models/kokoro/'); ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); SR, HOP = 24000, 600
FEEL = {None: (1.0, 0.0), 'warm': (.96, .5), 'low': (.93, -.7)}  # speed, melody up or down by so many semitones (the whole curve at once: no jumps)
PAUSE = {',': .27, ';': .36, ':': .4, '—': .36, '.': .62, '?': .66, '!': .62, '…': .7}  # seconds of silence (before the 1.25x)
# (the viewer, Dec 2026: "respect the dot, not: i told mom this and then we got out teacher why are you" -> a full stop is half a second in the film, a comma a fifth)
ROOM = {',': 8, ';': 9, ':': 9, '—': 9, '.': 12, '?': 12, '!': 12, '…': 12}  # frames of 25 ms the engine must leave at the mark: it used to run straight through the commas; what it murmurs there is cut out below


FLOOR = float(os.environ.get('FLOOR', 1))  # Hz: at the end of a phrase he sinks into a creak at 65-80 Hz, which breaks up (the last of the glitches); a soft floor keeps the voice whole


class Adam:
    def __init__(s):
        s.m = KModel(repo_id='hexgrad/Kokoro-82M', config=K + 'config.json', model=K + 'kokoro-v1_0.pth').eval(); s.p = KPipeline('a', repo_id='hexgrad/Kokoro-82M', model=False); s.v = torch.load(K + 'voices/am_adam.pt', weights_only=True)

    @torch.no_grad()
    def speak(s, text, speed=1.0, st=0.0):
        out = []
        for r in s.p(text):
            m, q = s.m, s.m.predictor; ids = [(c, m.vocab[c]) for c in r.phonemes if c in m.vocab]; X = torch.LongTensor([[0, *[i for _, i in ids], 0]]); v = s.v[min(len(ids), len(s.v)) - 1]; man, snd = v[:, 128:], v[:, :128]
            L = torch.LongTensor([X.shape[1]]); mask = torch.zeros(1, X.shape[1], dtype=torch.bool); d_en = m.bert_encoder(m.bert(X, attention_mask=(~mask).int())).transpose(-1, -2); d = q.text_encoder(d_en, man, L, mask); x, _ = q.lstm(d)
            du = torch.round(torch.sigmoid(q.duration_proj(x)).sum(-1).squeeze() / speed).clamp(min=1).long()
            for i, (c, _) in enumerate(ids[:-1]): du[i + 1] = max(int(du[i + 1]), ROOM.get(c, 0))
            n = int(du.sum()); al = torch.zeros(1, X.shape[1], n); al[0, torch.repeat_interleave(torch.arange(X.shape[1]), du), torch.arange(n)] = 1
            f, e = q.F0Ntrain(d.transpose(-1, -2) @ al, man); f = f * 2 ** (st / 12); fl = FLOOR; f = torch.where(f > 40, (f ** 6 + fl ** 6) ** (1 / 6), f); y = m.decoder(m.text_encoder(X, L, mask) @ al, f, e, snd).squeeze().numpy()
            out.append(s.pauses(y, [c for c, _ in ids], du.numpy()))
        return np.concatenate(out)

    @staticmethod
    def pauses(y, ph, du):
        """every pause becomes true silence of the length we want; whatever the engine murmured in there is gone"""
        y = y.astype(np.float64).copy(); at = np.concatenate([[0], np.cumsum(du)]) * HOP; w = int(.008 * SR); env = np.sqrt(np.convolve(y ** 2, np.ones(2 * w) / (2 * w), 'same')); lo = .022 * np.percentile(env, 98); f = int(.012 * SR); seg = []; a0 = 0
        i = 0
        while i < len(ph):
            if ph[i] in PAUSE:
                j = i
                while j + 1 < len(ph) and (ph[j + 1] in PAUSE or ph[j + 1] in ' "”“\''): j += 1
                p = max(PAUSE.get(c, 0) for c in ph[i:j + 1]); a, b = int(at[i + 1] - .02 * SR), int(min(at[j + 2] + .03 * SR, len(y)) if j + 1 < len(ph) else len(y)); quiet = np.flatnonzero(env[a:b] < lo) + a
                if not len(quiet) and j + 1 < len(ph) and b - a > 2 * f: k = a + f + int(np.argmin(env[a + f:b - f])); quiet = np.array([k, k + 1])  # no silence at all: cut at the softest point
                if len(quiet):
                    off = quiet[0]; on = quiet[-1] if j + 1 < len(ph) else len(y)
                    s = y[a0:off + f].copy(); s[-f:] *= np.linspace(1, 0, len(s[-f:])) ** 1.5; seg.append(s); a0 = max(off, on - f)
                    if j + 1 < len(ph): seg.append(np.zeros(max(0, int(p * SR) - f)))
                    else: a0 = None
                i = j + 1
            else: i += 1
            if a0 is None: break
        if a0 is not None: seg.append(y[a0:].copy())
        for k, s in enumerate(seg):
            if len(s) > 2 * f and s.any(): s[:f] *= np.linspace(0, 1, f) ** 1.5
        return np.concatenate(seg)


def trim(y): e = np.sqrt(np.convolve(y ** 2, np.ones(240) / 240, 'same')); q = np.flatnonzero(e > .012 * e.max()); return y[max(0, q[0] - 240):q[-1] + 480]


if __name__ == '__main__':  # PART=0of4: every fourth line; takes that exist are kept (NEW=1 makes them again)
    ep, only = sys.argv[1], sys.argv[2:]; A = Adam(); D = f'{ROOT}/build/ep{ep}/' + os.environ.get('TAKES', 'takes'); os.makedirs(D, exist_ok=True); a, b = map(int, os.environ.get('PART', '0of1').split('of'))
    SPEEDS = [float(x) for x in os.environ.get('SPEEDS', '1.0 1.05').split()]
    for L in json.load(open(f'{ROOT}/script/ep{ep}/narration.json'))['lines'][a::b]:
        if only and L['id'] not in only: continue
        if 'NEW' not in os.environ and sum(f.startswith(L['id'] + '_') and f.endswith('.wav') for f in os.listdir(D)) >= 4: continue
        sp, st = FEEL[L.get('feel')]; tx = L['text']; sen = [x.strip() for x in re.findall(r'[^.?!]+[.?!]+', tx)]
        cl = [x.strip() for x in re.findall(r'[^.?!,:]+[.?!,:]+', tx)]
        for w in os.environ.get('MODES', 'w s').split():  # the whole line in one breath / sentence by sentence / c: every phrase alone (when a murmur sticks to a comma)
            if w == 's' and len(sen) < 2 or w == 'c' and len(cl) < 2: continue
            for v in SPEEDS:
                p = f"{D}/{L['id']}_{w}{round(v * 100)}.wav"
                if os.path.exists(p) and 'NEW' not in os.environ: continue
                y = A.speak(tx, v * sp, st) if w == 'w' else np.concatenate([z for q in cl for z in (trim(A.speak(q, v * sp, st)), np.zeros(int((.25 if q[-1] == ',' else .6) * SR)))][:-1]) if w == 'c' else np.concatenate([z for q in sen for z in (trim(A.speak(q, v * sp, st)), np.zeros(int(.6 * SR)))][:-1])
                y = y * .07 / np.sqrt(np.mean(y[np.abs(y) > .02 * np.abs(y).max()] ** 2)); sf.write(p, np.concatenate([np.zeros(480), y, np.zeros(960)]), SR, subtype='PCM_16')
        print(ep, L['id'], flush=True)
