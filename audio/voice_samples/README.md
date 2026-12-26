# 10 free voices for "In this town..." (samples in output/voice_samples, all at 1.25x with the pitch rising)
Installs: `chatterbox-tts "setuptools<81"` (Python 3.11, torch from PyPI); `kokoro-onnx supertonic pocket-tts "tokenizers<0.23"` (Python 3.12).
- 1-4 Chatterbox (`cb.py`): refs teller, host, narrator, streamer in audio/voices/ref. Credit: LibriTTS-R (CC BY 4.0), based on LibriVox recordings.
- 5-7 Supertonic 3: `supertonic tts "<text>" -o x.wav --voice M1|M4|M5` (model licence OpenRAIL-M).
- 8 Pocket TTS: `pocket-tts generate --voice javert --text "<text>" --output-path x.wav` (voice CC0).
- 9-10 Kokoro (`ko.py`): am_puck, am_fenrir (Apache 2.0).
Then `audio/town_voice.sh raw.wav out.wav`, trim, loudnorm to -16 LUFS; `reel.py` makes the numbered reel.
