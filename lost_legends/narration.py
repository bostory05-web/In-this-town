"""Scene-aligned narration segments (Kokoro TTS, deepened).

usage: python3 narration.py VOICE_DIR OUT_DIR
Writes seg_N.wav (44.1 kHz mono) + durations.json.
"""
import json
import os
import sys
import numpy as np
import soundfile as sf

SR = 44100
VOICE = "am_onyx"
SPEED = 1.16          # generated faster ...
PITCH_SEMITONES = -1.6  # ... then resampled down: deeper voice, natural pace

LINES = [
    "One morning, an entire village disappeared. Three hundred people were gone. "
    "But their houses, food and belongings were still there.",
    "When a traveler arrived, he found something impossible. Every house was unlocked. Every meal was unfinished.",
    "But there was one detail that made everything stranger. "
    "Every clock in the village had stopped at exactly the same time.",
    "Beneath the floorboards of the oldest house, he discovered a diary. "
    "Its final entry described strange noises coming from beneath the village.",
    "He followed the drawings to an underground chamber. And behind a massive wooden door, something was still moving.",
    "Then he discovered the final clue. A map of the village, dated one hundred years in the future.",
    "His own name was already written on it.",
]


def trim(x, thr=0.008, pad_in=0.03, pad_out=0.12, sr=SR):
    nz = np.where(np.abs(x) > thr)[0]
    if not len(nz):
        return x
    return x[max(0, nz[0] - int(pad_in * sr)): nz[-1] + int(pad_out * sr)]


def main(voice_dir, out_dir):
    from kokoro_onnx import Kokoro
    os.makedirs(out_dir, exist_ok=True)
    kk = Kokoro(os.path.join(voice_dir, "kokoro.onnx"), os.path.join(voice_dir, "voices.bin"))
    factor = 2 ** (-PITCH_SEMITONES / 12)      # >1 : more samples -> lower pitch
    durs = []
    for i, line in enumerate(LINES):
        samples, sr = kk.create(line, voice=VOICE, speed=SPEED, lang="en-us")
        x = np.asarray(samples, dtype=np.float64)
        x = trim(x, sr=sr)
        n_out = int(len(x) * factor * SR / sr)
        x = np.interp(np.linspace(0, len(x) - 1, n_out), np.arange(len(x)), x)
        x = x / (np.abs(x).max() + 1e-9) * 0.9
        sf.write(os.path.join(out_dir, f"seg_{i}.wav"), x, SR)
        durs.append(round(len(x) / SR, 3))
        print(f"seg {i}: {durs[-1]:.2f}s  {line[:60]}")
    with open(os.path.join(out_dir, "durations.json"), "w") as fh:
        json.dump(durs, fh)
    print("total", round(sum(durs), 2))


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
