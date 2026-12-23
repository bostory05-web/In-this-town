#!/usr/bin/env python3
"""An ElevenLabs voice (Adam) for a story Short: record each scene of script/ep<EP>/adam.json in one go, check it and cut it into lines.
The key is a network secret of the cloud environment for api.elevenlabs.io (header xi-api-key): it is never in this repository or in this script.

  P=/tmp/claude-0/cbenv/bin/python
  $P audio/elevenlabs_say.py plan               # the words against narration.json, characters per round (no network)
  $P audio/elevenlabs_say.py voice              # is Adam there, credits left
  $P audio/elevenlabs_say.py say 2 [scene ...]  # 2 takes per scene -> build/ep<EP>/adam/<scene>_<n>.wav + .json (a take that exists is not paid for twice)
  $P audio/elevenlabs_say.py pick [scene ...]   # word check + pitch of every line, best take per scene -> build/ep<EP>/voice_adam/<line>.wav
Emotion = the [directions] in adam.json; voice settings are one set for the whole Short."""
import base64, io, json, os, re, subprocess, sys
import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); EP = os.environ.get('EP', 'shadow')
A = json.load(open(f'{ROOT}/script/ep{EP}/adam.json')); CFG = json.load(open(f'{ROOT}/script/ep{EP}/narration.json')); TEXT = {L['id']: L['text'] for L in CFG['lines']}
RAW, OUT = f'{ROOT}/build/ep{EP}/adam', f'{ROOT}/build/ep{EP}/voice_adam'
API = 'https://api.elevenlabs.io/v1'
bare = lambda s: re.sub(r'\s+', ' ', re.sub(r'\[[^\]]*\]', ' ', s)).strip()
norm = lambda s: re.sub(r'[^a-z0-9 ]', ' ', re.sub(r"['’]", '', s.lower()).replace('-', ' ')).split()
scene_text = lambda s: '\n\n'.join(A['scenes'][s].values())


def call(path, body=None):
    import requests
    r = requests.request('POST' if body else 'GET', API + path, json=body, timeout=300)
    if r.status_code != 200: sys.exit(f'ElevenLabs answered {r.status_code}: {r.text[:500]}')
    return r.json()


def plan():
    ids = [i for s in A['scenes'].values() for i in s]; bad = [i for i in ids if norm(bare(' '.join(s[i] for s in A['scenes'].values() if i in s))) != norm(TEXT.get(i, ''))]
    print('lines', len(ids), '| order as in narration.json:', ids == list(TEXT), '| other words:', bad or 'none')
    n = {s: len(scene_text(s)) for s in A['scenes']}; print('characters per round:', sum(n.values()), n); return not bad and ids == list(TEXT)


def spans(chars, ids, texts):
    """first and last character of every line in the alignment, whether or not the [directions] are listed in it"""
    keep, depth = [], 0
    for i, c in enumerate(chars):
        for ch in c:
            if ch == '[': depth += 1
            elif ch == ']': depth = max(0, depth - 1)
            elif not depth and ch.isalnum(): keep.append((ch.lower(), i))
    s = ''.join(c for c, _ in keep); at, out = 0, {}
    for i, t in zip(ids, texts):
        k = ''.join(c.lower() for c in bare(t) if c.isalnum()); j = s.find(k, at)
        if j < 0: return None
        out[i] = (keep[j][1], keep[j + len(k) - 1][1]); at = j + len(k)
    return out


def cut(y, sr, al, ids, texts):
    """cut a scene into lines at the quietest spot between the last letter of one and the first of the next"""
    sp = spans(al['characters'], ids, texts)
    if not sp: return None
    t0, t1 = al['character_start_times_seconds'], al['character_end_times_seconds']; w = int(0.03 * sr); q = np.sqrt(np.convolve(y ** 2, np.ones(w) / w, 'same')); edge = [0]
    for a, b in zip(ids, ids[1:]):
        i, j = int(max(0, t1[sp[a][1]] - 0.05) * sr), int((t0[sp[b][0]] + 0.05) * sr); j = min(max(j, i + w), len(y)); z = q[i:j]; m = np.flatnonzero(z <= max(z.min() * 1.5, 1e-4)); edge.append(i + int(np.median(m)))
    edge.append(len(y)); return {i: y[edge[n]:edge[n + 1]] for n, i in enumerate(ids)}


def say(n, scenes):
    import soundfile as sf
    os.makedirs(RAW, exist_ok=True)
    for s in scenes or A['scenes']:
        for k in range(1, n + 1):
            p = f'{RAW}/{s}_{k}'
            if os.path.exists(p + '.json') and json.load(open(p + '.json'))['text'] == scene_text(s): continue
            r = call(f"/text-to-speech/{A['voice_id']}/with-timestamps?output_format={A.get('format', 'mp3_44100_128')}", {'text': scene_text(s), 'model_id': A['model'], 'seed': 1000 + k,
                     'voice_settings': {'stability': A['stability'], 'similarity_boost': A['similarity_boost']}})
            open(p + '.mp3', 'wb').write(base64.b64decode(r['audio_base64'])); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', p + '.mp3', '-ac', '1', '-ar', '48000', p + '.wav'], check=True)
            json.dump({'text': scene_text(s), 'model': A['model'], 'alignment': r['alignment']}, open(p + '.json', 'w')); print(s, k, f"{sf.info(p + '.wav').duration:.1f} s", flush=True)


def pick(scenes=()):
    import soundfile as sf, librosa, glob, jiwer
    from faster_whisper import WhisperModel
    asr = WhisperModel('small.en', device='cpu', compute_type='int8', cpu_threads=2); os.makedirs(OUT, exist_ok=True); log = {}
    for s, L in A['scenes'].items():
        if scenes and s not in scenes: continue
        best = None
        for p in sorted(glob.glob(f'{RAW}/{s}_*.json')):
            J = json.load(open(p)); y, sr = sf.read(p[:-5] + '.wav'); C = cut(y, sr, J['alignment'], list(L), list(L.values()))
            if J['text'] != scene_text(s) or not C: print(f'{p}: old text or no alignment, left out'); continue
            R, wrong, semis = {}, 0, []
            for i, x in C.items():
                seg, _ = asr.transcribe(librosa.resample(x.astype(np.float32), orig_sr=sr, target_sr=16000), language='en', beam_size=5); h = ' '.join(g.text for g in seg).strip()
                nums = {'11': 'eleven', '5': 'five', '30': 'thirty', '3': 'three', '1': 'one', '2': 'two'}; hh = [nums.get(w, w) for w in norm(h)]; e = jiwer.wer(' '.join(norm(TEXT[i])), ' '.join(hh) or '-')
                f, v, _ = librosa.pyin(librosa.resample(x, orig_sr=sr, target_sr=16000), fmin=60, fmax=350, sr=16000); f = f[v]; md = float(np.median(f)) if len(f) else 0
                semis += list(12 * np.log2(f / 110)) if len(f) else []; R[i] = {'wer': round(e, 2), 'f0': round(md), 'dur': round(len(x) / sr, 2), 'db': round(float(20 * np.log10(np.sqrt(np.mean(x[np.abs(x) > .02 * np.abs(x).max()] ** 2)))), 1), 'heard': h if e else ''}; wrong += e > 0
            life = float(np.std(semis)); score = -3 * sum(r['wer'] for r in R.values()) + 0.4 * life; print(f"{os.path.basename(p)[:-5]:10s} wrong lines {wrong} | pitch spread {life:.1f} st | score {score:.2f} | " + ' '.join(f"{i}:{r['f0']}Hz/{r['db']:.0f}dB/{r['dur']}s" for i, r in R.items()), flush=True)
            for i, r in R.items():
                if r['heard']: print(f"    {i}: heard \"{r['heard']}\"")
            if best is None or score > best[0]: best = (score, p, C, R, sr)
        if not best: print(s, 'NO TAKE'); continue
        for i, x in best[2].items(): sf.write(f'{OUT}/{i}.wav', x, best[4], subtype='PCM_16')
        log[s] = {'take': os.path.basename(best[1])[:-5], 'lines': best[3]}
    for s, v in log.items(): json.dump(v, open(f'{OUT}/pick_{s}.json', 'w'), indent=1)
    print('picked', {s: v['take'] for s, v in log.items()})


if __name__ == '__main__':
    c = (sys.argv[1:] or ['plan'])[0]
    if c == 'plan': plan()
    elif c == 'voice':
        v = call('/voices/' + A['voice_id']); print({k: v.get(k) for k in ('name', 'category', 'labels', 'high_quality_base_model_ids', 'is_legacy')})
        u = call('/user/subscription'); print({k: u.get(k) for k in ('tier', 'character_count', 'character_limit')})
    elif c == 'say': plan() or sys.exit('the words differ from narration.json'); say(int(sys.argv[2]) if len(sys.argv) > 2 else 2, sys.argv[3:])
    elif c == 'pick': pick(sys.argv[2:])
