# LOST LEGENDS — Episode 001: *The Ship That Returned Without Its Crew*

A 4-minute animated pirate-mystery documentary, made entirely in code: procedural 3D
sets and puppet characters (three.js), synthesized score and sound design (NumPy/SciPy),
and neural narration (Kokoro TTS). Visual style: **Abyssal Storybook**.

- **Final video:** `output/Lost_Legends_Episode_001.mp4` — 1920×1080, 24 fps, H.264 + AAC stereo
- **Storyboard / edit list:** `script/storyboard.md`
- **Narration script & timings:** `script/narration.json`
- **Character & ship reference sheets:** `output/reference/`

## How it is built

| Part | Where |
|------|-------|
| Sets (harbour, storm ship, interiors, underwater, fog), ocean & sky shaders | `film/js/sets.js`, `film/js/env.js` |
| Ship, puppets, props | `film/js/builders.js`, cast in `film/js/cast.js` |
| Procedural textures (wood, sails, maps, journal, letters) | `film/js/textures.js` |
| The edit: 44 shots, cameras, grade, chapter titles | `film/js/shots.js` |
| Post: DoF, bloom, ACES, split-tone grade, grain, letterbox | `film/js/post.js` |
| Narration (Kokoro), timeline layout, score + SFX + mix | `audio/tts.py`, `audio/layout.py`, `audio/build_audio.py` |
| Offline renderer (headless Chromium → ffmpeg) | `render/render.mjs` |

## Rebuild

```bash
npm install                      # three.js + fonts
pip install kokoro-onnx soundfile scipy numpy
# Kokoro model files (kokoro-v1.0.onnx, voices-v1.0.bin) from github.com/thewh1teagle/kokoro-onnx releases
python3 audio/tts.py /path/to/kokoro && python3 audio/layout.py && python3 audio/build_audio.py
W=1920 H=1080 node render/render.mjs video 24          # → build/video.mp4 (silent)
node render/render.mjs ref                              # → output/reference/*.png
ffmpeg -i build/video.mp4 -i build/soundtrack.wav -c:v copy -c:a aac -b:a 256k -shortest output/Lost_Legends_Episode_001.mp4
```

Preview interactively: serve `film/` with any static server and open `index.html` (scrub bar + playback).

Narration voice: Kokoro `am_michael` (Apache-2.0). Fonts: IM Fell English, Homemade Apple (SIL OFL).
