#!/usr/bin/env python3
"""Locked character voices for Lost Legends (audio/voices/cast.json).

Every character has ONE voice: one reference clip (audio/voices/ref/<id>.wav: since Dec 2026 short readings by human
LibriTTS-R speakers, CC BY 4.0, which sound natural; the older Kokoro-made ones are marked LEGACY), one set of
Chatterbox settings, and, once approved, one voice print (anchor/<id>.npy speaker embedding + f0_hz median pitch).
Every line a character speaks, in any episode, is generated with exactly those settings, and a take is only kept if
  - the words are right (faster-whisper WER <= max_wer),
  - it sounds like the character (speaker-embedding similarity to the voice print >= min_similarity),
  - its pitch is the character's pitch (median F0 within max_f0_dev_semitones).
Among the takes that pass, the closest to the voice print wins. If none pass, more candidates are generated.

  say     <narration.json> <out_dir> [ids]   generate every dialogue line (resumable)
  report  <narration.json> <dir>             consistency check of a set of takes (per character); exit 1 on FAIL
  lock    <narration.json> <dir> [who ...]   save the voice print (anchor + f0) from approved takes
  refs                                       re-make the LEGACY Kokoro reference clips (if lost); the human ones are in git

The narrator is an actor too (who: narrator); its long pauses are shortened ("tighten"), nothing is pitch-shifted.

Run with the Python that has chatterbox-tts + faster-whisper (the cbenv venv)."""
import json, os, re, sys, time
import numpy as np, soundfile as sf

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
VD = os.path.join(ROOT, 'audio', 'voices')
CAST = json.load(open(os.path.join(VD, 'cast.json')))
D = CAST['dialogue']
_ve = None


def ve():
    global _ve
    if _ve is None:
        import torch
        from safetensors.torch import load_file
        from huggingface_hub import hf_hub_download
        from chatterbox.models.voice_encoder import VoiceEncoder
        _ve = VoiceEncoder(); _ve.load_state_dict(load_file(hf_hub_download('ResembleAI/chatterbox', 've.safetensors'))); _ve.eval()
    return _ve


def load16(path):
    import librosa
    x, sr = sf.read(path)
    if x.ndim > 1: x = x.mean(1)
    return librosa.resample(x.astype(np.float32), orig_sr=sr, target_sr=16000) if sr != 16000 else x.astype(np.float32)


def embed(path):
    import torch
    with torch.inference_mode(): e = ve().embeds_from_wavs([load16(path)], sample_rate=16000, as_spk=False)
    e = np.asarray(e).reshape(-1); return e / (np.linalg.norm(e) + 1e-9)


def f0(path, home=None):
    """median speaking pitch (Hz). pyin is fooled by short or shouted lines (few voiced frames, octave jumps: one
    captain take read 140 Hz, another 75), so this takes yin over the loud frames only, searching around the
    actor's own pitch when it is known"""
    import librosa
    x = load16(path); lo, hi = (home * 0.55, home * 1.9) if home else (60, 400)
    y = librosa.yin(x, fmin=lo, fmax=hi, sr=16000, frame_length=2048, hop_length=256)
    rms = librosa.feature.rms(y=x, frame_length=2048, hop_length=256)[0]
    n = min(len(y), len(rms)); y = y[:n][rms[:n] > rms.max() * 0.25]
    return float(np.median(y)) if len(y) >= 10 else float('nan')


PAIR_NEAR = 10  # take against take: the ten lines of the same actor before and the ten after (Ep24 has 60 lines of one actor)
_HOME = {}
def home_pitch(who):
    """the actor's own speaking pitch: the locked f0_hz, else that of the reference clip"""
    if CAST['actors'][who].get('f0_hz'): return CAST['actors'][who]['f0_hz']
    if who not in _HOME: _HOME[who] = f0(os.path.join(VD, 'ref', who + '.wav'))
    return _HOME[who]


def st(a, b): return 12 * np.log2(a / b)


def actor(who):
    """a line's 'who' is an episode character (cast in 'characters') or an actor id"""
    a = CAST['characters'].get(who, who)
    if a not in CAST['actors']: sys.exit(f"'{who}' has no locked voice: cast them in audio/voices/cast.json first")
    return a


def anchor(a):
    p = os.path.join(VD, 'anchor', a + '.npy')
    return np.load(p) if os.path.exists(p) else embed(os.path.join(VD, 'ref', a + '.wav'))


def nonverbal(L):
    """a bark ("Woof! Woof!") is a sound, not speech: it is held to the actor's voice print like any short line, but a
    shout's pitch sits above the speaking pitch, so it is left out of the pitch checks (Ep13: Speed barks)"""
    return bool(L.get('nonverbal') or re.fullmatch(r"(?:\s*woof[!.,]*)+\s*", L.get('text', ''), re.I))


def lines_of(cfg_path, ids=None):
    C = json.load(open(cfg_path))
    return [L for L in C['lines'] if L.get('who') and (not ids or L['id'] in ids)]


def cross(cfg_path, d):
    """how alike the different actors sound (should stay well below min_similarity)"""
    by = {}
    for L in lines_of(cfg_path):
        p = os.path.join(d, L['id'] + '.wav')
        if os.path.exists(p): by.setdefault(actor(L['who']), []).append(embed(p))
    C = {a: (lambda m: m / np.linalg.norm(m))(np.mean(v, 0)) for a, v in by.items()}
    worst = max(((float(C[a] @ C[b]), a, b) for a in C for b in C if a < b), default=(0, '', ''))
    for a in C: print(f"  {a:8s} " + ' '.join(f"{b}:{C[a] @ C[b]:.2f}" for b in C if b != a))
    print(f'most alike pair: {worst[1]} / {worst[2]} {worst[0]:.2f}')
    return worst


# ------------------------------------------------------------------ consistency report
def report(cfg_path, d, verbose=True):
    rows, ok = {}, True
    for L in lines_of(cfg_path):
        p = os.path.join(d, L['id'] + '.wav')
        if os.path.exists(p): rows.setdefault(actor(L['who']), []).append((L['id'], p, nonverbal(L)))
    out = {}
    for who, takes in rows.items():
        E = np.array([embed(p) for _, p, _ in takes]); F = [f0(p, home_pitch(who)) for _, p, _ in takes]
        A = anchor(who); sim_a = E @ A
        # take against take: only lines long enough for a steady voice print (a 1 s "Welcome aboard." is too short to
        # compare with another single take; it is held to the actor's print instead)
        short = np.array([sf.info(p).duration < D['short_line_s'] or nv for _, p, nv in takes])
        ix = np.where(~short)[0]; El = E[~short]; S2 = El @ El.T; pair = np.array([S2[i, j] for i in range(len(ix)) for j in range(i + 1, len(ix)) if ix[j] - ix[i] <= PAIR_NEAR] or [1.0])
        fs = [x for x, (_, _, nv) in zip(F, takes) if np.isfinite(x) and not nv]  # barks: no pitch check
        spread = st(max(fs), min(fs)) if len(fs) > 1 else 0.0
        lock_f0 = CAST['actors'][who].get('f0_hz')
        dev = max(abs(st(x, lock_f0)) for x in fs) if lock_f0 and fs else None
        has_anchor = os.path.exists(os.path.join(VD, 'anchor', who + '.npy'))
        thr = np.where(short, D['short_min_similarity'], D['min_similarity'])
        fail = pair.min() < D['pair_min_similarity'] or spread > 2 * D['max_f0_dev_semitones'] or (sim_a < thr).any() or \
            (dev is not None and dev > D['max_f0_dev_semitones'])
        ok &= not fail
        out[who] = {'lines': [t for t, _, _ in takes], 'pair_min': round(float(pair.min()), 3), 'pair_mean': round(float(pair.mean()), 3),
                    'to_print_min': round(float(sim_a.min()), 3), 'f0': [round(x, 1) for x in F], 'f0_spread_st': round(float(spread), 2),
                    'verdict': 'FAIL' if fail else 'ok'}
        if verbose:
            print(f"{who:8s} {out[who]['verdict']:4s} lines {len(takes)} | same-voice similarity min {pair.min():.3f} mean {pair.mean():.3f}"
                  f" | to voice print min {sim_a.min():.3f}{'' if has_anchor else ' (ref)'} | pitch {', '.join(f'{x:.0f}' for x in F)} Hz"
                  f" (spread {spread:.1f} semitones)")
    return ok, out


# ------------------------------------------------------------------ generation with the locked settings
def tighten(y, sr, longer_s=0.24, keep_s=0.14):
    """shorten pauses longer than longer_s to keep_s (the narrator's pace); nothing is time-stretched"""
    import librosa
    iv = librosa.effects.split(y, top_db=38, frame_length=1024, hop_length=256); out, prev = [], None
    for a, b in iv:
        if prev is not None: g = (a - prev) / sr; out.append(np.zeros(int((keep_s if g > longer_s else g) * sr), dtype=y.dtype))
        out.append(y[a:b]); prev = b
    return np.concatenate(out) if out else y


def close_gaps(y, sr, text, words, norm, longer_s=0.12, keep_s=0.06, quiet_db=-26):
    """a silence in the middle of a phrase (no comma, no full stop in the script between the two words) sounds like a
    stumble: Ep8's "Every job ... nobody else wants" had 0.3 s there. The recogniser's word times find the joint, the
    signal's own energy finds the silence inside it, and the silence is shortened to keep_s; the voice itself is never
    stretched. returns (audio, [(word, gap before, gap after)])"""
    import difflib
    toks = re.findall(r"[\w'’-]+[^\s\w'’-]*", text)                       # script words with their punctuation
    sw = [norm(re.sub(r"[^\w'’-]", '', t)) for t in toks]
    hw = [norm(w.word) for w in words]
    pair = {}
    for a, b, n in difflib.SequenceMatcher(None, sw, hw, autojunk=False).get_matching_blocks():
        for i in range(n): pair[a + i] = b + i
    # 10 ms frames; a 50 ms median so the soft tail of a word or a tiny click doesn't split the silence (r2's gap sat
    # at -23..-42 dB under the peak: room tone and the end of "job", not speech)
    hop = int(0.01 * sr); fr = np.sqrt(np.convolve(y ** 2, np.ones(hop) / hop, 'same'))[::hop]
    db = 20 * np.log10(fr / (fr.max() + 1e-12) + 1e-9)
    db = np.median(np.lib.stride_tricks.sliding_window_view(np.pad(db, 2, mode='edge'), 5), axis=1)
    quiet = db < quiet_db
    cuts, done = [], []
    for i in range(len(toks) - 1):
        if re.search(r"[^\w'’-]$", toks[i]): continue                       # punctuation: a pause belongs here
        if i not in pair or i + 1 not in pair or pair[i + 1] != pair[i] + 1: continue
        w0, w1 = words[pair[i]], words[pair[i + 1]]
        if w1.start - w0.end < longer_s: continue
        lo, hi = int((w0.end - 0.06) / 0.01), int((w1.start + 0.06) / 0.01)
        best, run, s0 = (0, 0), 0, 0
        for f in range(max(lo, 0), min(hi, len(quiet))):
            if quiet[f]: run += 1; s0 = f - run + 1; best = max(best, (run, s0))
            else: run = 0
        n, f0_ = best
        if n * 0.01 < longer_s: continue
        a, b = f0_ * hop + int(keep_s / 2 * sr), (f0_ + n) * hop - int(keep_s / 2 * sr)
        if b > a: cuts.append((a, b)); done.append((toks[i], round(w1.start - w0.end, 2), round(keep_s, 2)))
    x = 0.008; xf = int(x * sr)
    for a, b in sorted(cuts, reverse=True):                               # from the end, so earlier places stay put
        r = np.linspace(1, 0, xf)
        y = np.concatenate([y[:a], y[a:a + xf] * r + y[b:b + xf] * r[::-1], y[b + xf:]])
    return y, done


def fast(m):
    """Twice as fast on this CPU: the token model and the mel decoder count with 16-bit floats (AMX). The vocoder stays 32-bit.
    Measured on one line: the mel differs by 0.014 (its own spread is 1.64), about 0.1 dB, so the voice is the same."""
    import torch
    B = torch.bfloat16; tf = m.t3.tfmr; tf.to(B); of = tf.forward
    def fw(*a, **k):
        k['inputs_embeds'] = k['inputs_embeds'].to(B); k['output_attentions'] = False; o = of(*a, **k)
        h = o.hidden_states; o.hidden_states = h[:-1] + (h[-1].float(),); return o
    tf.forward = fw; es = m.s3gen.flow.decoder.estimator; oe = es.forward
    def ef(*a, **k):
        with torch.autocast('cpu', dtype=B): return oe(*a, **k).float()
    es.forward = ef


def say(cfg_path, out_dir, ids=None):
    import copy, torch, jiwer, librosa
    from chatterbox.tts import ChatterboxTTS
    from faster_whisper import WhisperModel
    torch.set_num_threads(int(os.environ.get('THREADS', 4))); os.makedirs(out_dir, exist_ok=True)
    only = set(filter(None, os.environ.get('WHO', '').split(',')))  # WHO=narrator,kid: just these actors (run two jobs side by side)
    m = ChatterboxTTS.from_pretrained(device='cpu'); SR = m.sr
    if not os.environ.get('FP32'): fast(m)
    asr = WhisperModel('small.en', device='cpu', compute_type='int8')
    NUM = {'97': 'ninety seven', '25': 'twenty five', '44': 'forty four', '49': 'forty nine', '53': 'fifty three', '60': 'sixty', '75': 'seventy five', '80': 'eighty', '85': 'eighty five', '99': 'ninety nine', '90': 'ninety', 'roc': 'rock', '40': 'forty', '1001': 'one thousand and one', '300': 'three hundred', '1000': 'a thousand', 'sled': 'sledge', 'sleigh': 'sledge', 'ok': 'okay', 'colors': 'colours', 'grey': 'gray', '2001': 'two thousand and one', 'halder': 'haldor', 'holder': 'haldor', 'holdor': 'haldor', 'haldar': 'haldor', 'kaldor': 'haldor', 'aldor': 'haldor', 'helicke': 'helike', 'heliki': 'helike', 'heliky': 'helike', 'helica': 'helike', 'helicae': 'helike', 'helici': 'helike', 'play-doh': 'plato', 'playdoh': 'plato', '1881': 'eighteen eighty one', '1926': 'nineteen twenty six', '1716': 'seventeen sixteen', '1718': 'seventeen eighteen', '1720s': 'seventeen twenties', '1720': 'seventeen twenty', '1691': 'sixteen ninety one', '1891': 'eighteen ninety one', '200': 'two hundred', '20': 'twenty', '17': 'seventeen', '11th': 'eleventh', '1': 'one', '2': 'two', '3': 'three', '4': 'four', '5': 'five', '6': 'six', '7': 'seven', '12': 'twelve', 'fin': 'finn', 'fins': 'finns',
           '1814': 'eighteen fourteen', '1915': 'nineteen fifteen', '2022': 'twenty twenty two', '1658': 'sixteen fifty eight', '1795': 'seventeen ninety five', '10': 'ten', '100': 'a hundred', '0': 'zero',
           'centimeters': 'centimetres', 'kilometers': 'kilometres', 'defense': 'defence', 'mom': 'mum',
           '1666': 'sixteen sixty six', '1918': 'nineteen eighteen', '1875': 'eighteen seventy five', '2009': 'two thousand and nine', '2020': 'twenty twenty',
           '400': 'four hundred', '18': 'eighteen', '000': 'thousand', 'meters': 'metres', 'armor': 'armour', 'holdor': 'haldor', 'haldar': 'haldor',
           '1776': 'seventeen seventy six', '1620': 'sixteen twenty', '1775': 'seventeen seventy five', '1687': 'sixteen eighty seven', '1864': 'eighteen sixty four',
           '88': 'eighty eight', '30': 'thirty', '1747': 'seventeen forty seven', '24': 'twenty four', '28': 'twenty eight', 'drebble': 'drebbel', 'drebel': 'drebbel', 'hundley': 'hunley', 'oy': 'oi', 'harbour': 'harbor', 'seawater': 'sea water', '340': 'three hundred and forty', '170': 'a hundred and seventy',
           '1699': 'sixteen ninety nine', '1536': 'fifteen thirty six', '1545': 'fifteen forty five', '1580': 'fifteen eighty', '1969': 'nineteen sixty nine', '1965': 'nineteen sixty five', '3000': 'three thousand', '2000': 'two thousand', '1500': 'fifteen hundred', '800': 'eight hundred', 'colored': 'coloured', 'raliegh': 'raleigh', 'rollie': 'raleigh', 'rally': 'raleigh', 'bogotá': 'bogota', 'rookie': 'rook', 'rooke': 'rook', '1678': 'sixteen seventy eight', '1883': 'eighteen eighty three', '1721': 'seventeen twenty one', '600': 'six hundred', '500': 'five hundred', '19': 'nineteen', '8': 'eight',
           'tons': 'tonnes', '1913': 'nineteen thirteen', '132': 'a hundred and thirty two', '9': 'nine', '11': 'eleven', '70': 'seventy', '94': 'ninety four', 'angler': 'angler', 'marianas': 'mariana', 'merry': 'merry', 'kid': 'kidd', 'vain': 'vane', 'vein': 'vane', 'halder': 'haldor', 'youtubers': 'youtuber'}  # (and the names the recogniser can't spell)
    PRE = {'%': ' percent', '10,000': 'ten thousand', '10000': 'ten thousand', 'one hundred': 'a hundred', '1,001': 'one thousand and one', '1,000': 'a thousand', "o'clock": 'oclock', 'story teller': 'storyteller', 'king minus': 'king minos', 'king midas': 'king minos', 'canossus': 'knossos', 'knosses': 'knossos', 'kenosis': 'knossos', 'canosses': 'knossos', 'gnossos': 'knossos', 'nosos': 'knossos', 'knossus': 'knossos', 'cnossus': 'knossos', 'canossos': 'knossos', 'kanasas': 'knossos', 'asterian': 'asterion', 'astarion': 'asterion', 'asturion': 'asterion', 'asterium': 'asterion', 'bogotá': 'bogota', '3,000': 'three thousand', '2,000': 'two thousand', '1,500': 'fifteen hundred', '2 million': 'two million', 'seraphos': 'serifos', 'serafos': 'serifos', 'cerifos': 'serifos', 'serifus': 'serifos', 'sarifos': 'serifos', 'seriphos': 'serifos', 'persius': 'perseus', '2,500': 'two and a half thousand', '3.5': 'three and a half', 't. rex': 't rex', 'tyrannosaurus rex': 't rex', 'james i ': 'james the first ', 'fox fire': 'foxfire', 'tinface': 'tin face', 'ishowspeed': 'i show speed', 'swabbing': 'swabbing', 'mr. beast': 'mrbeast', 'mr beast': 'mrbeast', 'one hundred': 'a hundred', '56.7': 'fifty six point seven', '1,000': 'a thousand', 'angler fish': 'anglerfish', 'fish bowls': 'fishbowls', 'merry go round': 'merry-go-round', 'deep-sea': 'deep sea'}  # what the recogniser writes as digits or names
    def pre(s):
        s = s.lower()
        for k, v in PRE.items(): s = s.replace(k, v)
        return s
    norm = lambda s: ' '.join(NUM.get(w, w) for w in re.sub(r'[^a-z0-9 ]', ' ', re.sub(r"['’]", '', pre(s)).replace('-', ' ')).split())  # "Lantern's" = "Lanterns"
    conds = {}
    for L in lines_of(cfg_path, ids):
        dst = os.path.join(out_dir, L['id'] + '.wav')
        if L.get('same'): continue  # a callback: the timeline reuses that line's take
        if only and actor(L['who']) not in only: continue
        if os.path.exists(dst) and not ids: continue
        if os.environ.get('CLAIM'):  # several jobs share one list: each takes the next line that nobody has recorded or is recording, with the words as they are now
            if os.path.exists(dst): continue
            try: os.close(os.open(dst + '.claim', os.O_CREAT | os.O_EXCL))
            except FileExistsError: continue
            L = next(iter(lines_of(cfg_path, [L['id']])))
        who = actor(L['who']); C = CAST['actors'][who]
        if any(k in L for k in ('exaggeration', 'cfg_weight', 'temperature')): sys.exit(f"{L['id']}: per-line voice settings are not allowed")
        if who not in conds:
            with torch.inference_mode(): m.prepare_conditionals(os.path.join(VD, 'ref', who + '.wav'), exaggeration=C['exaggeration'])
            conds[who] = m.conds
        A = anchor(who); lock_f0 = C.get('f0_hz'); best = None; t0 = time.time(); k = 0; tried = []
        # the character's other lines already in this episode (full-length ones): a new take must sound like them too
        # (a long film: against the PAIR_NEAR lines before and after it, which is what a listener hears next to each other)
        same = [O for O in lines_of(cfg_path) if CAST['characters'].get(O['who'], O['who']) == who]; me = [O['id'] for O in same].index(L['id'])
        others = [embed(os.path.join(out_dir, O['id'] + '.wav')) for O in same[max(0, me - PAIR_NEAR):me + PAIR_NEAR + 1]
                  if O['id'] != L['id'] and not nonverbal(O) and os.path.exists(os.path.join(out_dir, O['id'] + '.wav'))
                  and sf.info(os.path.join(out_dir, O['id'] + '.wav')).duration >= D['short_line_s']]
        while k < int(os.environ.get('MAXC', D['max_candidates'])) and (k < int(os.environ.get('CANDS', D['candidates'])) or best is None):
            m.conds = copy.copy(conds[who]); torch.manual_seed(7000 + int(os.environ.get('SEED', 0)) + 31 * k + sum(map(ord, L['id'])))  # SEED: a fresh round of takes, same voice
            with torch.inference_mode():
                w = m.generate(L['text'], exaggeration=C['exaggeration'], cfg_weight=C['cfg_weight'], temperature=D['temperature']).squeeze(0).cpu().numpy()
            y, _ = librosa.effects.trim(w, top_db=42)
            if C.get('tighten'): y = tighten(y, SR, **C['tighten'])
            y = np.concatenate([np.zeros(int(0.03 * SR)), y, np.zeros(int(0.08 * SR))])
            p = os.path.join(out_dir, f"{L['id']}.cand{k}.wav"); sf.write(p, y, SR)
            seg, _ = asr.transcribe(p, beam_size=5, language='en', word_timestamps=True); seg = list(seg)
            hyp = ' '.join(s.text for s in seg)
            y, gaps = close_gaps(y, SR, L['text'], [w for s in seg for w in (s.words or [])], norm)  # no stumbles mid-phrase
            if gaps: sf.write(p, y, SR)
            e = embed(p); wer = float(jiwer.wer(norm(L['text']), norm(hyp) or 'x')); sim = float(e @ A); fz = f0(p, home_pitch(who))
            dev = float(abs(st(fz, lock_f0))) if lock_f0 and np.isfinite(fz) and not nonverbal(L) else 0.0
            short = len(y) / SR < D['short_line_s'] or nonverbal(L)
            thr = D['short_min_similarity'] if short else D['min_similarity']
            pmin = float(min(o @ e for o in others)) if others and not short else 1.0
            good = bool(wer <= D['max_wer'] and sim >= thr and dev <= D['max_f0_dev_semitones'] and pmin >= D['pair_min_similarity'])
            score = sim if pmin == 1.0 else 0.5 * (sim + pmin)
            tried.append({'k': k, 'wer': round(wer, 3), 'sim': round(sim, 3), 'pair_min': round(pmin, 3), 'f0': round(fz, 1), 'dev': round(dev, 2), 'dur': round(len(y) / SR, 2), 'good': good,
                          'gaps_closed': gaps})
            tried[-1]['heard'] = norm(hyp); print(f"  {L['id']} try {k}: heard '{norm(hyp)}' sim {sim:.3f} pair {pmin:.3f} dev {dev:.2f} {'PASS' if good else ''}", flush=True)
            if good and (best is None or score > best[1]): best = (k, score)
            k += 1
        if best is None:  # nothing passed every test: keep the closest voice among those with the right words
            # (the right words first, then the actor's pitch, then the most alike to the print and to the other lines)
            okw = [t for t in tried if t['wer'] <= D['max_wer']] or tried
            okp = [t for t in okw if t.get('dev', 0) <= D['max_f0_dev_semitones']] or okw
            best = (max(okp, key=lambda t: t['sim'] if t['pair_min'] == 1.0 else 0.5 * (t['sim'] + t['pair_min']))['k'], None)
            print(f"!! {L['id']}: no candidate passed; kept the closest (check it)")
            if os.environ.get('MAXC'):  # MAXC=5: a line that fails that often gets new words; its closest take goes to failed/, so it can't spoil the comparison with the other lines
                fd = os.path.join(out_dir, 'failed'); os.makedirs(fd, exist_ok=True); os.replace(os.path.join(out_dir, f"{L['id']}.cand{best[0]}.wav"), os.path.join(fd, L['id'] + '.wav'))
                for f in os.listdir(out_dir):
                    if f.startswith(L['id'] + '.cand'): os.remove(os.path.join(out_dir, f))
                continue
        os.replace(os.path.join(out_dir, f"{L['id']}.cand{best[0]}.wav"), dst)
        for f in os.listdir(out_dir):
            if f.startswith(L['id'] + '.cand'): os.remove(os.path.join(out_dir, f))
        logp = os.path.join(out_dir, 'voicebank_log.json')
        try: lg = json.load(open(logp))
        except (OSError, ValueError): lg = {}
        lg[L['id']] = {'who': who, 'kept': best[0], 'candidates': tried}
        with open(logp + '.tmp', 'w') as fh: json.dump(lg, fh, indent=1)
        os.replace(logp + '.tmp', logp)  # never leave a half-written log behind
        t = tried[best[0]]
        print(f"{L['id']:10s} {who:7s} kept #{best[0]} of {k}: sim {t['sim']:.3f} pitch {t['f0']:.0f} Hz wer {t['wer']:.2f} dur {t['dur']}s ({time.time() - t0:.0f}s)", flush=True)


def lock(cfg_path, d, whos=None):
    """approve a set of takes as the character's voice: mean speaker embedding + median pitch become the voice print"""
    by = {}
    for L in lines_of(cfg_path):
        p = os.path.join(d, L['id'] + '.wav')
        if os.path.exists(p) and (not whos or actor(L['who']) in whos): by.setdefault(actor(L['who']), []).append(p)
    for who, ps in by.items():
        E = np.array([embed(p) for p in ps]); a = E.mean(0); a /= np.linalg.norm(a)
        np.save(os.path.join(VD, 'anchor', who + '.npy'), a)
        fs = [x for x in (f0(p, home_pitch(who)) for p in ps) if np.isfinite(x)]
        CAST['actors'][who]['f0_hz'] = round(float(np.median(fs)), 1)
        print(f'locked {who}: {len(ps)} takes, pitch {CAST["actors"][who]["f0_hz"]} Hz')
    json.dump(CAST, open(os.path.join(VD, 'cast.json'), 'w'), indent=1, ensure_ascii=False)


def refs():
    from kokoro_onnx import Kokoro
    md = os.environ.get('KOKORO_DIR', '/tmp/claude-0/kokoro')
    k = Kokoro(os.path.join(md, 'kokoro-v1.0.onnx'), os.path.join(md, 'voices-v1.0.bin'))
    for who, C in CAST['actors'].items():
        p = os.path.join(VD, 'ref', who + '.wav')
        if os.path.exists(p) or 'kokoro' not in C['ref']: continue
        r = C['ref']; s, sr = k.create(r['text'], voice=r['kokoro'], speed=r['speed'], lang=r['lang']); sf.write(p, s, sr); print('made', p)


if __name__ == '__main__':
    cmd, *a = sys.argv[1:]
    if cmd == 'report':
        ok, _ = report(a[0], a[1]); w = cross(a[0], a[1])
        if w[0] >= D['min_similarity']: ok = False; print('two actors sound alike: recast one of them')
        print('ALL CONSISTENT' if ok else 'INCONSISTENT: fix before rendering'); sys.exit(0 if ok else 1)
    elif cmd == 'say': say(a[0], a[1], set(a[2:]) or None)
    elif cmd == 'lock': lock(a[0], a[1], set(a[2:]) or None)
    elif cmd == 'refs': refs()
