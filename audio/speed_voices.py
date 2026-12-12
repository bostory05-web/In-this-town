# Two voice auditions for IShowSpeed's cartoon (an unofficial fan parody; NOT a copy of his real voice): a ~14 s
# reference from one LibriTTS-R reader each (CC BY 4.0), Chatterbox clone, the same line with a bark in it, a few takes
# each; keep the take with the right words closest to its reference.
#   /tmp/claude-0/cbenv/bin/python audio/speed_voices.py <scratch> <A|B>
import io, os, sys, json, copy
import numpy as np, soundfile as sf, librosa, pyarrow.parquet as pq, torch
S = sys.argv[1]; LIB = os.path.join(S, 'libri'); OUT = os.path.join(S, 'speedv'); os.makedirs(OUT, exist_ok=True)
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import voicebank as vb
REF = {'A': ['260_123440_000002_000004', '260_123440_000022_000000', '260_123440_000023_000001', '260_123286_000012_000001'],
       'B': ['2086_149220_000026_000003', '2086_149220_000023_000000', '2086_149220_000043_000000', '2086_149220_000026_000000']}
TEXT = "Yo, chat! I'm on a real pirate ship! Let's go! Woof! Woof!"
scan = json.load(open(os.path.join(LIB, 'scan.json'))); idx = {c['id']: c for v in scan.values() for c in v}
def clip(cid):
    c = idx[cid]; t = pq.ParquetFile(os.path.join(LIB, c['file'])).read_row_group(c['rg'], columns=['id', 'audio']).to_pylist()
    r = next(r for r in t if r['id'] == cid); y, sr = sf.read(io.BytesIO(r['audio']['bytes']))
    y, _ = librosa.effects.trim(y, top_db=40); return y, sr
torch.set_num_threads(3)
from chatterbox.tts import ChatterboxTTS
from faster_whisper import WhisperModel
import jiwer
m = ChatterboxTTS.from_pretrained(device='cpu'); asr = WhisperModel('small.en', device='cpu', compute_type='int8')
norm = lambda s: ' '.join(''.join(ch if ch.isalnum() or ch == ' ' else ' ' for ch in s.lower()).split())
for tag in sys.argv[2:]:
    parts = [clip(i) for i in REF[tag]]; sr = parts[0][1]
    ref = np.concatenate(sum([[y, np.zeros(int(0.3 * sr))] for y, _ in parts], [])); rp = os.path.join(OUT, f'ref_{tag}.wav'); sf.write(rp, ref, sr)
    ex, cfg = 0.7, 0.4                    # a lively actor (the setting is the actor's, fixed for every line)
    with torch.inference_mode(): m.prepare_conditionals(rp, exaggeration=ex)
    C = copy.copy(m.conds); A = vb.embed(rp); best = None
    for k in range(4):
        m.conds = copy.copy(C); torch.manual_seed(900 + 31 * k)
        with torch.inference_mode(): w = m.generate(TEXT, exaggeration=ex, cfg_weight=cfg, temperature=0.8).squeeze(0).cpu().numpy()
        y, _ = librosa.effects.trim(w, top_db=42); y = np.concatenate([np.zeros(int(0.05 * m.sr)), y, np.zeros(int(0.1 * m.sr))])
        p = os.path.join(OUT, f'take_{tag}{k}.wav'); sf.write(p, y, m.sr)
        hyp = ' '.join(s.text for s in asr.transcribe(p, beam_size=5, language='en')[0])
        wer = jiwer.wer(norm(TEXT), norm(hyp)); sim = float(vb.embed(p) @ A); f0 = vb.f0(p, 150)
        print(tag, k, f'wer {wer:.2f} sim {sim:.3f} f0 {f0:.0f} dur {len(y)/m.sr:.2f}', repr(hyp), flush=True)
        if wer <= 0.15 and (best is None or sim > best[1]): best = (k, sim)
    print('BEST', tag, best, flush=True)
