# Voice auditions for the anime short "The Second Envelope" (Dec 2026): two (or three) human-based voices per role, each a
# Chatterbox clone of ~12 s of one LibriTTS-R reader's liveliest clips (CC BY 4.0), the same line for both voices of a
# role, a few takes each; keep the take with the right words closest to its reference. No pitch shifting, dry.
#   /tmp/claude-0/cbenv/bin/python audio/brothers_voices.py <scratch> <picks.json> [role ...]
# picks.json: {"<role>": {"<tag>": ["clip id", ...], ...}, ...}; <scratch>/libri/*.scan.json come from the scan of the
# LibriTTS-R parquet files (id -> file, row group).
import glob, io, os, sys, json, copy
import numpy as np, soundfile as sf, librosa, pyarrow.parquet as pq, torch
S = sys.argv[1]; LIB = os.path.join(S, 'libri'); OUT = os.path.join(S, 'brothers'); os.makedirs(OUT, exist_ok=True)
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import voicebank as vb
PICKS = json.load(open(sys.argv[2]))
TEXT = {'kaito': "I didn't come here to talk, Daichi. I came here because he sent me.",
        'boss': "Family is everything, Kaito. That's why it has to be you.",
        'daichi': "Hey, you look terrible! Come on, sit down, the ramen's getting cold."}
# one setting per actor, never per line (in Chatterbox it changes the voice itself)
SET = {'kaito': (0.55, 0.45), 'boss': (0.45, 0.5), 'daichi': (0.7, 0.4)}
HOME = {'kaito': 120, 'boss': 105, 'daichi': 140}
idx = {}
for p in glob.glob(os.path.join(LIB, '*.scan.json')):
    for v in json.load(open(p)).values():
        for c in v: idx[c['id']] = c


def clip(cid):
    c = idx[cid]; t = pq.ParquetFile(os.path.join(LIB, c['file'])).read_row_group(c['rg'], columns=['id', 'audio']).to_pylist()
    r = next(r for r in t if r['id'] == cid); y, sr = sf.read(io.BytesIO(r['audio']['bytes']))
    y, _ = librosa.effects.trim(y, top_db=40); return y, sr


torch.set_num_threads(int(os.environ.get('THREADS', 4)))
from chatterbox.tts import ChatterboxTTS
from faster_whisper import WhisperModel
import jiwer
m = ChatterboxTTS.from_pretrained(device='cpu'); asr = WhisperModel('small.en', device='cpu', compute_type='int8')
norm = lambda s: ' '.join(''.join(ch if ch.isalnum() or ch == ' ' else ' ' for ch in s.lower()).split())
res = {}
for role in (sys.argv[3:] or list(PICKS)):
    ex, cfg = SET[role]; text = TEXT[role]
    for tag, ids in PICKS[role].items():
        parts = [clip(i) for i in ids]; sr = parts[0][1]
        ref = np.concatenate(sum([[y, np.zeros(int(0.3 * sr))] for y, _ in parts], []))
        rp = os.path.join(OUT, f'ref_{role}_{tag}.wav'); sf.write(rp, ref, sr)
        with torch.inference_mode(): m.prepare_conditionals(rp, exaggeration=ex)
        C = copy.copy(m.conds); A = vb.embed(rp); best = None
        for k in range(4):
            m.conds = copy.copy(C); torch.manual_seed(900 + 31 * k)
            with torch.inference_mode(): w = m.generate(text, exaggeration=ex, cfg_weight=cfg, temperature=0.8).squeeze(0).cpu().numpy()
            y, _ = librosa.effects.trim(w, top_db=42); y = np.concatenate([np.zeros(int(0.05 * m.sr)), y, np.zeros(int(0.1 * m.sr))])
            p = os.path.join(OUT, f'take_{role}_{tag}{k}.wav'); sf.write(p, y, m.sr)
            hyp = ' '.join(s.text for s in asr.transcribe(p, beam_size=5, language='en')[0])
            wer = jiwer.wer(norm(text), norm(hyp)); sim = float(vb.embed(p) @ A); f0 = vb.f0(p, HOME[role])
            print(role, tag, k, f'wer {wer:.2f} sim {sim:.3f} f0 {f0:.0f} dur {len(y)/m.sr:.2f}', repr(hyp), flush=True)
            if wer <= 0.1 and (best is None or sim > best[1]): best = (k, sim, f0)
        print('BEST', role, tag, best, flush=True); res[f'{role}_{tag}'] = best
        json.dump(res, open(os.path.join(OUT, f'best_{"_".join(sys.argv[3:]) or "all"}.json'), 'w'), indent=1)
