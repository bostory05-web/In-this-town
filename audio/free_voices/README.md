# Free voices like Adam, with emotion (Dec 2026, the viewer asked for them when the ElevenLabs credits ran out)

Same three lines of The Knock, 1.25x tape speed. Measured against the real Adam's takes (voice print 0..1, pitch spread, whisper-to-loud range):

| | like Adam | pitch spread | loud range |
|---|---|---|---|
| real Adam | 0.93 | 6.3 st | 15 dB |
| VOICE 1 the mix: Qwen3-TTS acts (`design.json`, seed 1), ChatterboxVC gives it the sound of Kokoro am_adam | 0.89 | 3.5 st | 15 dB |
| VOICE 2 Kokoro am_adam | 0.93 | 2.3 st | 11 dB |
| VOICE 3 Qwen3-TTS voice design alone | 0.75 | 9.7 st | 22 dB |

- Licences: Qwen3-TTS Apache 2.0, Kokoro Apache 2.0, Chatterbox MIT. No ElevenLabs recording is used as a source, only to compare.
- Setup: a second Python (`uv venv`) with `qwen-tts --no-deps`, `transformers==4.57.3 accelerate einops onnxruntime sox`, `kokoro misaki --no-deps`, and a `.pth` file that
  points to the cbenv site-packages for torch 2.6 (remove any torch it pulls in itself). Models in `/tmp/claude-0/models/` (Qwen 4.3 GB each).
- Order: `qwen_say.py VoiceDesign <out> <jobs.json>` -> `ref_adam.py` -> `vc.py <name>` -> `cmp.py name=file` -> `reel.py`.
- One job at a time: Qwen alone takes about 12 s for 1 s of voice on the 4 cores and 8 GB; next to another job everything crawls. Always give it `max_new_tokens`.
  The ready-made speakers (CustomVoice, Ryan) ran 7 minutes without one line here.
