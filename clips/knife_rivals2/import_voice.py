#!/usr/bin/env python3
"""Brings the viewer's own voice recording into a clip, in place of the stand-in voice.

Cleans it (spectral noise reduction learned from the recording's own pauses, high-pass, gentle
de-ess and compression), shortens the pauses (silence only: between lines to ~0.16 s, inside a
line to at most 0.22 s; nothing is stretched or pitch-shifted), splits it into the script's lines
and writes vo.wav + vo.json in the same format voice.py makes, so prep.py and the mix work as before.

  python import_voice.py <recording (any audio/video)> <script.json> <out_dir>
"""
import json, os, re, subprocess, sys
import numpy as np
import soundfile as sf

SR = 48000
BETWEEN, INSIDE = 0.16, 0.22


def key(w):
    return re.sub(r"[^a-z0-9']", "", w.lower())


def main(src, script, out):
    import librosa, noisereduce as nr
    from faster_whisper import WhisperModel
    os.makedirs(out, exist_ok=True)
    raw = os.path.join(out, "raw.wav")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", src, "-vn", "-ac", "1", "-ar", str(SR), raw], check=True)
    a, _ = sf.read(raw, dtype="float32")
    lines = json.load(open(script))["lines"]
    asr = WhisperModel("small", compute_type="int8")

    def words_of(x):
        segs, _ = asr.transcribe(librosa.resample(x, orig_sr=SR, target_sr=16000), language="en",
                                 word_timestamps=True, initial_prompt=" ".join(lines))
        return [{"w": w.word.strip(), "s": w.start, "e": w.end} for s in segs for w in s.words]

    ws = words_of(a)
    # the pauses between words are the noise sample
    gaps = [(ws[i]["e"] + 0.05, ws[i + 1]["s"] - 0.05) for i in range(len(ws) - 1) if ws[i + 1]["s"] - ws[i]["e"] > 0.25]
    noise = np.concatenate([a[int(s * SR):int(e * SR)] for s, e in gaps]) if gaps else a[: SR // 4]
    clean = nr.reduce_noise(y=a, sr=SR, y_noise=noise, stationary=True, prop_decrease=0.9, n_fft=2048)
    tmp = os.path.join(out, "clean_tmp.wav")
    sf.write(tmp, clean, SR)
    tmp2 = os.path.join(out, "clean.wav")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", tmp, "-af",
                    "highpass=f=85,equalizer=f=250:t=q:w=1.2:g=-2,equalizer=f=3500:t=q:w=1.4:g=2,"
                    "deesser=i=0.3,acompressor=threshold=-20dB:ratio=2.5:attack=8:release=150:makeup=2",
                    tmp2], check=True)
    c, _ = sf.read(tmp2, dtype="float32")

    # each script line starts at its first word, found in order
    starts, wi = [], 0
    for line in lines:
        first = [key(w) for w in line.split()[:2]]              # two words: "you" alone also hits "lets you fight"
        while wi < len(ws) and [key(w["w"]) for w in ws[wi:wi + 2]] != first:
            wi += 1
        if wi == len(ws):
            raise SystemExit(f"line not found in the recording: {line}")
        starts.append(wi); wi += 1
    line_of = np.zeros(len(ws), int)
    for li, s in enumerate(starts):
        line_of[s:] = li

    # rebuild with shorter pauses (cut only silence)
    pieces, t, newt = [], 0.0, []
    seg_start = max(0.0, ws[0]["s"] - 0.04)
    for i, w in enumerate(ws):
        nxt = ws[i + 1] if i + 1 < len(ws) else None
        if nxt is None:
            seg_end = min(len(c) / SR, w["e"] + 0.12)
        else:
            gap = nxt["s"] - w["e"]
            limit = BETWEEN if line_of[i + 1] != line_of[i] else INSIDE
            if gap <= limit:
                continue
            seg_end = w["e"] + limit / 2
        seg = c[int(seg_start * SR):int(seg_end * SR)].copy()
        f = min(len(seg) // 2, int(0.008 * SR))
        if f:
            seg[:f] *= np.linspace(0, 1, f); seg[-f:] *= np.linspace(1, 0, f)
        newt.append((seg_start, seg_end, t))
        pieces.append(seg); t += len(seg) / SR
        if nxt is not None:
            seg_start = nxt["s"] - limit / 2
    vo = np.concatenate(pieces)
    vo = vo / max(1e-6, np.abs(vo).max()) * 0.89
    sf.write(os.path.join(out, "vo.wav"), vo, SR)

    def remap(x):
        for s0, s1, n0 in newt:
            if s0 - 1e-3 <= x <= s1 + 1e-3:
                return n0 + (x - s0)
        return min(newt, key=lambda p: abs(p[0] - x))[2]

    words = [{"w": w["w"], "s": round(remap(w["s"]), 3), "e": round(remap(w["e"]), 3)} for w in ws]
    meta = []
    for li, line in enumerate(lines):
        idx = [i for i in range(len(ws)) if line_of[i] == li]
        meta.append({"i": li, "text": line, "take": "viewer", "start": words[idx[0]]["s"], "end": words[idx[-1]]["e"]})
    json.dump({"lines": meta, "words": words, "dur": round(len(vo) / SR, 3), "source": os.path.basename(src)},
              open(os.path.join(out, "vo.json"), "w"), indent=1)
    # the cleaned voice must still read word for word
    check = " ".join(w["w"] for w in words_of(vo))
    print("recording", round(len(a) / SR, 2), "s -> voice", round(len(vo) / SR, 2), "s")
    print("heard after cleaning:", check)
    for m in meta:
        print(f"{m['i']} {m['start']:6.2f}-{m['end']:6.2f} {m['text']}")


if __name__ == "__main__":
    main(*sys.argv[1:4])
