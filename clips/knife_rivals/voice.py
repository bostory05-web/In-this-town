#!/usr/bin/env python3
"""Voiceover for the Knife Rivals clip (Whop clipping campaign).

Voice: the `host` actor (Chatterbox clone of LibriTTS-R reader 2902, bright and hyped),
same settings for every line; several takes per line, keep the one whisper hears best.
Long pauses inside a take are shortened (silence only, nothing stretched or pitch-shifted).

  python voice.py <out_dir>        (run with the venv that has chatterbox-tts + faster-whisper)
writes <out_dir>/vo.wav and <out_dir>/vo.json (line + word timings).
"""
import json, os, re, sys
import numpy as np
import soundfile as sf

HERE = os.path.dirname(os.path.abspath(__file__))
REF = os.path.join(HERE, "..", "..", "audio", "voices", "ref", "host.wav")
LINES = json.load(open(os.environ.get("SCRIPT", os.path.join(HERE, "script.json"))))["lines"]
EXAG, CFG, TEMP = 0.7, 0.4, 0.7
TAKES = int(os.environ.get("TAKES", "4"))
GAP = 0.06          # silence between lines (fast ad pacing)
SR_OUT = 48000
F0 = float(os.environ.get("F0", "150"))   # the voice's pitch in this clip (median of the lines)


def norm(s):
    return re.sub(r"[^a-z0-9 ]", "", s.lower().replace("-", " ")).split()


def wer(ref, hyp):
    r, h = norm(ref), norm(hyp)
    d = list(range(len(h) + 1))
    for i in range(1, len(r) + 1):
        p, d[0] = d[0], i
        for j in range(1, len(h) + 1):
            p, d[j] = d[j], min(d[j] + 1, d[j - 1] + 1, p + (r[i - 1] != h[j - 1]))
    return d[len(h)] / max(1, len(r))


def trim(a, sr, top_db=38, keep=0.12, edge=0.03):
    """Cut leading/trailing silence and shorten inner pauses to `keep` s."""
    import librosa
    iv = librosa.effects.split(a, top_db=top_db, frame_length=1024, hop_length=256)
    if not len(iv):
        return a
    out, k, e = [], int(keep * sr), int(edge * sr)
    for n, (s, t) in enumerate(iv):
        if n:
            out.append(np.zeros(min(s - iv[n - 1][1], k), np.float32))
        out.append(a[max(0, s - (e if n == 0 else 0)):t + (e if n == len(iv) - 1 else 0)])
    return np.concatenate(out)


def main(out):
    import torch, librosa
    from chatterbox.tts import ChatterboxTTS
    from faster_whisper import WhisperModel
    os.makedirs(out, exist_ok=True)
    tts = ChatterboxTTS.from_pretrained(device="cpu")
    asr = WhisperModel("small", compute_type="int8")
    chunks, meta, t = [], [], 0.0
    for i, line in enumerate(LINES):
        best = None
        for k in range(TAKES):
            path = f"{out}/l{i:02d}_t{k}.wav"
            if os.path.exists(path):
                a, sr = sf.read(path, dtype="float32")
            else:
                torch.manual_seed(1000 * i + k + int(os.environ.get("SEED", "0")))
                w = tts.generate(line, audio_prompt_path=REF, exaggeration=EXAG,
                                 cfg_weight=CFG, temperature=TEMP)
                a, sr = w.squeeze(0).numpy().astype(np.float32), tts.sr
                sf.write(path, a, sr)
            a16 = librosa.resample(a, orig_sr=sr, target_sr=16000)
            hyp = " ".join(s.text for s in asr.transcribe(a16, language="en")[0])
            e = wer(line, hyp)
            a = trim(a, sr)
            fr, vv, _ = librosa.pyin(a16, fmin=70, fmax=400, sr=16000)
            f0 = float(np.median(fr[vv])) if vv.any() else 0.0
            st = 12 * np.log2(max(f0, 1) / F0)
            score = e + 0.02 * len(a) / sr + (1 if abs(st) > 2.5 else 0)  # right words, same voice, snappy
            print(f"line {i} take {k}: wer {e:.2f} f0 {f0:.0f} ({st:+.1f} st) {len(a)/sr:.2f}s | {hyp.strip()}", flush=True)
            if best is None or score < best[0]:
                best = (score, a, sr, k, e)
            if e == 0 and abs(st) <= 2.5 and k >= 1:
                break
        _, a, sr, k, e = best
        a = librosa.resample(a, orig_sr=sr, target_sr=SR_OUT)
        chunks += [a, np.zeros(int(GAP * SR_OUT), np.float32)]
        meta.append({"i": i, "text": line, "take": k, "wer": round(e, 3),
                     "start": round(t, 3), "end": round(t + len(a) / SR_OUT, 3)})
        t += len(a) / SR_OUT + GAP
    vo = np.concatenate(chunks)
    vo = vo / max(1e-6, np.abs(vo).max()) * 0.89
    sf.write(f"{out}/vo.wav", vo, SR_OUT)
    # word timings for the captions
    vo16 = librosa.resample(vo, orig_sr=SR_OUT, target_sr=16000)
    segs, _ = asr.transcribe(vo16, language="en", word_timestamps=True,
                             initial_prompt=" ".join(LINES))
    words = [{"w": w.word.strip(), "s": round(w.start, 3), "e": round(w.end, 3)}
             for s in segs for w in s.words]
    json.dump({"lines": meta, "words": words, "dur": round(len(vo) / SR_OUT, 3)},
              open(f"{out}/vo.json", "w"), indent=1)
    print(json.dumps(meta, indent=1), "\ntotal", round(len(vo) / SR_OUT, 2), "s")


if __name__ == "__main__":
    main(sys.argv[1])
