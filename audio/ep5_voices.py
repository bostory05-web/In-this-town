#!/usr/bin/env python3
"""Ep5 v2 voices: Chatterbox (MIT, Resemble AI) on CPU.
Narrator = Chatterbox's built-in voice. Each crew member = a distinct synthetic timbre (a Kokoro reference clip,
no real person cloned) spoken with Chatterbox's natural prosody. Every take is transcribed with faster-whisper and
the take with the fewest word errors is kept. Run with a Python that has chatterbox-tts + faster-whisper.
Usage: python ep5_voices.py [ids...]"""
import copy, json, os, re, sys, time
import numpy as np, soundfile as sf, torch, librosa, jiwer
from chatterbox.tts import ChatterboxTTS
from faster_whisper import WhisperModel
torch.set_num_threads(4)
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CFG = json.load(open(os.path.join(ROOT, 'script/ep5/narration.json')))
OUT = os.path.join(ROOT, 'build/ep5/narration_v2'); os.makedirs(OUT, exist_ok=True)
REF = os.environ.get('VREF', '/tmp/claude-0/v5/ref')
# voice: (reference clip or None for the built-in narrator, exaggeration, cfg_weight)
VOICE = {None: (None, 0.5, 0.42), 'jonas': ('jonas', 0.7, 0.5), 'morrow': ('morrow', 0.5, 0.45), 'mara': ('mara', 0.55, 0.5),
         'ezra': ('ezra', 0.5, 0.45), 'ashby': ('ashby', 0.4, 0.35)}
LINE = {'x_jonas': 0.75, 'x_mara2': 0.8, 'x_morrow2': 0.75, 'x_ezra2': 0.6, 'x_ghost': 0.35, 'x_log': 0.35,
        'c6b': 0.65, 'c6c': 0.65, 'c6d': 0.7, 'c6e': 0.7, 'c5g': 0.6}  # per-line exaggeration
m = ChatterboxTTS.from_pretrained(device='cpu'); SR = m.sr
asr = WhisperModel('small.en', device='cpu', compute_type='int8')
conds = {}
def cond(who):
    if who not in conds:
        ref = VOICE[who][0]
        if ref is None: conds[who] = m.conds
        else:
            with torch.inference_mode(): m.prepare_conditionals(os.path.join(REF, ref + '.wav'), exaggeration=VOICE[who][1])
            conds[who] = m.conds
    m.conds = copy.copy(conds[who])  # shallow: generate() swaps in a new t3 cond for another exaggeration, never edits in place
norm = lambda s: re.sub(r'[^a-z0-9 ]', ' ', s.lower().replace('-', ' ')).split()
NUM = {'1691': 'sixteen ninety one', '1891': 'eighteen ninety one', '200': 'two hundred', '20': 'twenty', '17': 'seventeen', '11th': 'eleventh', '3': 'three'}
def words(s): return ' '.join(NUM.get(w, w) for w in norm(s))
def score(path, text):
    seg, _ = asr.transcribe(path, beam_size=5, language='en'); hyp = ' '.join(s.text for s in seg)
    return jiwer.wer(words(text), words(hyp) or 'x'), hyp
only = set(sys.argv[1:]); log = {}
for L in CFG['lines']:
    if only and L['id'] not in only: continue
    if not only and os.path.exists(os.path.join(OUT, L['id'] + '.wav')): continue  # resume
    who = L.get('who'); ref, ex, cw = VOICE[who] if who in VOICE else VOICE[None]
    ex = LINE.get(L['id'], ex); best = None; t0 = time.time()
    for take in range(4):
        cond(who); torch.manual_seed(1000 + take * 17 + len(L['text']))
        with torch.inference_mode(): w = m.generate(L['text'], exaggeration=ex, cfg_weight=cw, temperature=0.75).squeeze(0).cpu().numpy()
        y, _ = librosa.effects.trim(w, top_db=42); y = np.concatenate([np.zeros(int(0.03 * SR)), y, np.zeros(int(0.08 * SR))])
        p = os.path.join(OUT, f"{L['id']}.take{take}.wav"); sf.write(p, y, SR)
        e, hyp = score(p, L['text'])
        if best is None or e < best[0] - 1e-9: best = (e, take, hyp, len(y) / SR)
        if take >= 1 and best[0] <= 0.05: break
    e, take, hyp, dur = best
    os.replace(os.path.join(OUT, f"{L['id']}.take{take}.wav"), os.path.join(OUT, L['id'] + '.wav'))
    for f in os.listdir(OUT):
        if f.startswith(L['id'] + '.take'): os.remove(os.path.join(OUT, f))
    log[L['id']] = {'dur': round(dur, 2), 'wer': round(e, 3), 'take': take, 'heard': hyp.strip()}
    print(L['id'], who or 'N', 'dur', round(dur, 2), 'old', L.get('dur'), 'wer', round(e, 3), f'{time.time() - t0:.0f}s', '|', hyp.strip()[:70], flush=True)
    prev = json.load(open(os.path.join(OUT, 'log.json'))) if os.path.exists(os.path.join(OUT, 'log.json')) else {}
    prev.update(log); json.dump(prev, open(os.path.join(OUT, 'log.json'), 'w'), indent=1)
