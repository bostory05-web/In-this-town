# The Free Pizza — Awkward Cartoon Universe

A 48.6 s, 1080x1920 (9:16) 2D cartoon short, generated entirely in code:

* `toon.py` – hand-drawn primitives (jittered "line boil" outlines, easing, lettering)
* `characters.py` – Gus, the cashier, the bird and props (one parametric model each, so designs stay identical)
* `world.py` – street exterior and Slice Palace interior (the giant twist sign lives off-frame high on the wall)
* `film.py` – the 25-shot timeline, camera moves, captions, onomatopoeia, film grain
* `audio.py` – synthesized SFX and music, Kokoro TTS narrator, mix and ducking
* `render.py` – parallel frame rendering, H.264 encode, loudness-normalised (-14 LUFS) AAC mux

## Rebuild

```bash
pip install pycairo numpy scipy soundfile kokoro-onnx
cp fonts/* ~/.fonts/ && fc-cache -f
# kokoro model files (github.com/thewh1teagle/kokoro-onnx releases, model-files-v1.0):
#   kokoro-v1.0.int8.onnx -> voice/kokoro.onnx, voices-v1.0.bin -> voice/voices.bin
python3 render.py ../output/the_free_pizza_1080x1920.mp4 voice/
python3 preview.py /tmp 12.5 33.9   # still frames at given seconds
```
