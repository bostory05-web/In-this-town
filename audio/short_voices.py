# Narrator auditions for the new 40 s vertical Shorts (the viewer's style reference: a quick, punchy storyteller with a
# lot of emotion, "What if ... met ...?", short lines, deadpan jokes). Five voices on the same line: four new readers from
# LibriTTS-R (CC BY 4.0, each reader's liveliest clips as the ~13 s reference) and the channel's own narrator, all with
# the same lively setting (the setting is the actor's, fixed for every line). A few takes each; keep the take with the
# right words closest to its reference.
#   /tmp/claude-0/cbenv/bin/python audio/short_voices.py <scratch> <tags...>   (REFONLY=1: only write the references)
import io, os, sys, json, copy
import numpy as np, soundfile as sf, librosa, pyarrow.parquet as pq, torch
S = sys.argv[1]; LIB = os.path.join(S, 'libri'); OUT = os.path.join(S, 'shortv'); os.makedirs(OUT, exist_ok=True)
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import voicebank as vb
REF = {'A': ['8455_210777_000050_000001', '8455_210777_000014_000000', '8455_210777_000014_000001'],    # deep, quick, lively
       'B': ['7176_92135_000004_000000', '7176_92135_000006_000007', '7176_92135_000006_000006'],      # dry, playful
       'C': ['2086_149220_000006_000004', '2086_149220_000023_000000', '2086_149220_000026_000003'],   # bright, excited
       'D': ['1089_134691_000027_000003', '1089_134686_000034_000004', '1089_134686_000028_000008'],   # deep, dramatic
       'E': ['3752_4944_000060_000000', '3752_4944_000099_000000']}                                    # the channel narrator
TEXT = ("What if the laziest cat alive sailed into the Bermuda Triangle? The compass is spinning. The crew is screaming. "
        "And she's asleep on the map. Honestly? Good for her.")
EX, CFG = 0.8, 0.3
scan = json.load(open(os.path.join(LIB, 'scan.json'))); idx = {c['id']: c for v in scan.values() for c in v}


def clip(cid):
    if cid not in idx:   # the channel narrator's clips live in the repo's reference, not in the scan
        return None
    c = idx[cid]; t = pq.ParquetFile(os.path.join(LIB, c['file'])).read_row_group(c['rg'], columns=['id', 'audio']).to_pylist()
    r = next(r for r in t if r['id'] == cid); y, sr = sf.read(io.BytesIO(r['audio']['bytes']))
    y, _ = librosa.effects.trim(y, top_db=40); return y, sr


def reference(tag):
    rp = os.path.join(OUT, f'ref_{tag}.wav')
    if tag == 'E':
        src = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'voices', 'ref', 'narrator.wav')
        y, sr = sf.read(src); sf.write(rp, y, sr); return rp
    parts = [clip(i) for i in REF[tag]]; sr = parts[0][1]
    sf.write(rp, np.concatenate(sum([[y, np.zeros(int(0.3 * sr))] for y, _ in parts], [])), sr); return rp


if os.environ.get('REFONLY'):
    for tag in sys.argv[2:]: print(reference(tag))
    sys.exit(0)
torch.set_num_threads(int(os.environ.get('THREADS', 2)))
from chatterbox.tts import ChatterboxTTS
from faster_whisper import WhisperModel
import jiwer
m = ChatterboxTTS.from_pretrained(device='cpu'); asr = WhisperModel('small.en', device='cpu', compute_type='int8')
norm = lambda s: ' '.join(''.join(ch if ch.isalnum() or ch == ' ' else ' ' for ch in s.lower()).split())
res = {}
for tag in sys.argv[2:]:
    rp = reference(tag)
    with torch.inference_mode(): m.prepare_conditionals(rp, exaggeration=EX)
    C = copy.copy(m.conds); A = vb.embed(rp); best = None
    for k in range(int(os.environ.get('CANDS', 3))):
        m.conds = copy.copy(C); torch.manual_seed(500 + 37 * k)
        with torch.inference_mode(): w = m.generate(TEXT, exaggeration=EX, cfg_weight=CFG, temperature=0.8).squeeze(0).cpu().numpy()
        y, _ = librosa.effects.trim(w, top_db=42); y = np.concatenate([np.zeros(int(0.05 * m.sr)), y, np.zeros(int(0.1 * m.sr))])
        p = os.path.join(OUT, f'take_{tag}{k}.wav'); sf.write(p, y, m.sr)
        hyp = ' '.join(s.text for s in asr.transcribe(p, beam_size=5, language='en')[0])
        wer = jiwer.wer(norm(TEXT), norm(hyp)); sim = float(vb.embed(p) @ A); f0 = vb.f0(p, 150)
        print(tag, k, f'wer {wer:.2f} sim {sim:.3f} f0 {f0:.0f} dur {len(y)/m.sr:.2f}', repr(hyp), flush=True)
        if wer <= 0.12 and (best is None or sim > best[1]): best = (k, sim)
    print('BEST', tag, best, flush=True); res[tag] = best
json.dump(res, open(os.path.join(OUT, f'best_{"".join(sys.argv[2:])}.json'), 'w'))
