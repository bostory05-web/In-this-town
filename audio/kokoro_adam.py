#!/usr/bin/env python3
"""Kokoro's am_adam, ACTED (the viewer, Dec 2026: "use the 2 voice kokoro but it's too fast and too squeezed together ... with emotions").
Kokoro decides the length of every sound, the melody (F0) and the loudness itself, then speaks: here those three are directed per line BEFORE it speaks, so nothing is
pitch-shifted or stretched afterwards. The sound half of the voice pack is always am_adam; only the manner half may lean on another pack (af_nicole = soft and breathy).

  /tmp/claude-0/qwenv/bin/python audio/kokoro_adam.py <ep> [ids...]   # script/ep<ep>/adam.json -> build/ep<ep>/voice_kadam/<line>.wav
  FEEL: speed (lower = slower), rng (melody range), st (melody up/down), en (loudness), gap (pauses at . , ?), sp (little gap between words, frames of 25 ms),
        arc (the line falls by so many semitones), trem (shaking voice, semitones), soft (share of the soft manner), air (share of af_nicole in the sound: breath)"""
import json, os, re, sys
import numpy as np, soundfile as sf, torch
torch.set_num_threads(int(os.environ.get('THREADS', 4)))
from kokoro import KModel, KPipeline
K = os.environ.get('KOKORO', '/tmp/claude-0/models/kokoro/'); ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FEEL = {
    'plain':   dict(speed=.98, rng=1.35, st=0, en=1.0, gap=1.4, sp=1, arc=1.0, trem=0, soft=0, air=0),
    'ominous': dict(speed=.89, rng=1.45, st=-1.2, en=.96, gap=1.6, sp=1, arc=2.0, trem=0, soft=.35, air=.10),
    'warm':    dict(speed=.98, rng=1.55, st=.6, en=1.0, gap=1.4, sp=1, arc=.5, trem=0, soft=.15, air=.05),
    'tense':   dict(speed=1.03, rng=1.5, st=.8, en=1.04, gap=1.4, sp=1, arc=-.5, trem=.12, soft=0, air=0),
    'scared':  dict(speed=.98, rng=1.6, st=1.6, en=.94, gap=1.6, sp=1, arc=.5, trem=.28, soft=.35, air=.12),
    'plead':   dict(speed=.89, rng=1.7, st=2.6, en=1.02, gap=1.7, sp=1, arc=2.5, trem=.38, soft=.25, air=.08),
    'sad':     dict(speed=.84, rng=1.4, st=-.4, en=.88, gap=1.8, sp=1, arc=3.0, trem=.24, soft=.45, air=.12),
    'whisper': dict(speed=.84, rng=1.1, st=-1.5, en=.72, gap=1.8, sp=1, arc=1.5, trem=.08, soft=.75, air=.28),
    'sweet':   dict(speed=.84, rng=1.6, st=1.0, en=.90, gap=1.7, sp=1, arc=-1.0, trem=0, soft=.55, air=.15),
}
DB = dict(plain=0, ominous=-1, warm=0, tense=1.5, scared=-1, plead=2, sad=-2, whisper=-5, sweet=-1.5)  # how loud each feeling is
WORDS = [('whisper', 'whisper'), ('chilling', 'sweet'), ('plead', 'plead'), ('desperate', 'plead'), ('holding back|trembling|breaking|heartbroken|griev|sad|hurt|crying', 'sad'),
         ('scared|frighten|terrif|horrif|frozen', 'scared'), ('tense|urgent|breathless|fast', 'tense'), ('ominous|mysterious|serious|low|hushed|stunned|heavy', 'ominous'), ('warm|smil|tender|light|playful|amused|puzzled|soft', 'warm')]


# The viewer, Dec 2026: "dont make too much emotion, it looks stupid with this one, do some but not every time, and a little more faster". So the story is told calmly
# ('plain') and only these lines lean into a feeling, at half strength (MILD).
KEY = {'knock': {'a1': 'ominous', 'b3': 'plead', 'c1': 'plead', 'e2': 'whisper', 'e3': 'sad', 'f2': 'sweet'}, 'lie': {'b4': 'warm', 'c2': 'sad', 'd4': 'sad'},
       'mirror': {'b2': 'scared', 'c4': 'tense', 'd5': 'whisper'}, 'call': {'c3': 'warm', 'c4': 'sad', 'd2': 'sad', 'e3': 'warm'},
       'candle': {'c2': 'whisper', 'c4': 'sad', 'd1': 'sad', 'e3': 'warm'}, 'chair': {'a1': 'ominous', 'c3': 'whisper', 'd4': 'scared', 'e2': 'ominous'}}
MILD, PACE = .5, 1.1
FEEL['plain'].update(rng=1.2, arc=.6, gap=1.3)
for k, P in FEEL.items():
    if k != 'plain':
        for q, z in (('rng', 1.2), ('st', 0), ('arc', .6), ('trem', 0), ('soft', 0), ('air', 0), ('en', 1), ('gap', 1.3), ('speed', FEEL['plain']['speed'])): P[q] = z + (P[q] - z) * MILD
    P['speed'] *= PACE; DB[k] *= .7


def feel(tag): return next((f for w, f in WORDS if re.search(w, tag)), 'plain')


def split(acted):  # "[tense] a [plead] b" -> [('tense', 'a'), ('plead', 'b')]
    out = []; f = 'plain'
    for p in re.split(r'(\[[^\]]*\])', acted):
        if p.startswith('['): f = feel(p.lower())
        elif p.strip(): out.append((f, re.sub(r'^Then, ', 'Then ', p.strip())))  # "Then, three" came out as "then a three"
    return out


class Adam:
    def __init__(s):
        s.m = KModel(repo_id='hexgrad/Kokoro-82M', config=K + 'config.json', model=K + 'kokoro-v1_0.pth').eval(); s.p = KPipeline('a', repo_id='hexgrad/Kokoro-82M', model=False)
        v = lambda n: torch.load(K + f'voices/{n}.pt', weights_only=True); s.a, s.n = v('am_adam'), v('af_nicole')

    @torch.no_grad()
    def speak(s, text, name, **over):
        P = {**FEEL[name], **over}; m = s.m; out = []
        for r in s.p(text):
            ph = r.phonemes; ids = [(c, m.vocab[c]) for c in ph if c in m.vocab]; X = torch.LongTensor([[0, *[i for _, i in ids], 0]]); k = min(len(ids), len(s.a) - 1)
            A, N = s.a[k], s.n[k]; snd = (1 - P['air']) * A[:, :128] + P['air'] * N[:, :128]; man = (1 - P['soft']) * A[:, 128:] + P['soft'] * N[:, 128:]
            L = torch.LongTensor([X.shape[1]]); mask = torch.zeros(1, X.shape[1], dtype=torch.bool); q = m.predictor
            d_en = m.bert_encoder(m.bert(X, attention_mask=(~mask).int())).transpose(-1, -2); d = q.text_encoder(d_en, man, L, mask); x, _ = q.lstm(d)
            du = torch.sigmoid(q.duration_proj(x)).sum(-1).squeeze() / P['speed']
            for i, (c, _) in enumerate(ids, 1):
                if c in '.?!…': du[i] = max(du[i] * P['gap'], 11)
                elif c in ',;:—': du[i] = max(du[i] * P['gap'], 7)
                elif c == ' ' and ids[i - 2][0].isalpha(): du[i] = du[i] + P['sp']  # not after a comma: it grew an extra "a" there
            du = torch.round(du).clamp(min=1).long(); n = int(du.sum()); ix = torch.repeat_interleave(torch.arange(X.shape[1]), du); al = torch.zeros(1, X.shape[1], n); al[0, ix, torch.arange(n)] = 1
            f, e = q.F0Ntrain(d.transpose(-1, -2) @ al, man); f0 = f[0].numpy().copy(); v = f0 > 45; t = np.arange(len(f0)) / 80; u = np.linspace(0, 1, len(f0))
            if v.any():
                mid = np.median(f0[v]); base = 112.0  # am_adam's own middle, whatever the manner pack asks for
                z = 12 * np.log2(np.maximum(f0, 46) / mid) * P['rng']; z = 7 * np.tanh(z / 7) + P['st'] + P['arc'] * (.5 - u) + P['trem'] * np.sin(2 * np.pi * (5.3 * t + .25 * np.sin(2 * np.pi * .7 * t))) * np.clip(u * 2.5, .3, 1)
                f0 = np.where(v, base * 2 ** (z / 12), f0)
            f = torch.tensor(f0, dtype=f.dtype)[None]; e = e + np.log(P['en']) * 2.2
            out.append(m.decoder(m.text_encoder(X, L, mask) @ al, f, e, snd).squeeze().numpy())
        y = np.concatenate(out); return y * .07 * 10 ** (DB[name] / 20) / np.sqrt(np.mean(y[np.abs(y) > .02 * np.abs(y).max()] ** 2))

    def line(s, acted, key=None):
        o = []; parts = split(acted)
        for q, (_, t) in enumerate(parts): f = key if key and q == len(parts) - 1 else 'plain'; parts[q] = (f, t)
        if not key: parts = [('plain', ' '.join(t for _, t in parts))]
        for f, t in parts: o += [s.speak(t, f), np.zeros(int(.12 * 24000))]
        return np.concatenate(o[:-1])


if __name__ == '__main__':
    ep, only = sys.argv[1], sys.argv[2:]; A = Adam(); D = f'{ROOT}/build/ep{ep}/voice_kadam'; os.makedirs(D, exist_ok=True)
    for sc in json.load(open(f'{ROOT}/script/ep{ep}/adam.json'))['scenes'].values():
        for i, t in sc.items():
            if only and i not in only: continue
            key = KEY.get(ep, {}).get(i); y = A.line(t, key); sf.write(f'{D}/{i}.wav', y, 24000, subtype='PCM_16'); print(i, key or 'plain', f'{len(y) / 24000:.1f}s', flush=True)
