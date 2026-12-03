# LOST LEGENDS · Episode 002 — *The Village That Disappeared Overnight*

A 45-second vertical (1080×1920, 30 fps, H.264) animated mystery in a hand-drawn adventure-comic style.
Output: `output/Lost_Legends_The_Vanished_Village.mp4`.

> **This is an original work of fiction.** The village of Hollowmere, Elias Vane and the events shown are invented.
> The episode borrows a historical-documentary *atmosphere*. It does not depict, and must not be presented as, a verified historical event.
> The end card reads "an original tale".

Everything is generated procedurally in Python: pycairo for drawing, numpy/scipy for sound.
The only exception is the narrator voice, which is local text-to-speech (Kokoro, `am_onyx`) pitched down for a deeper documentary tone.
No stock footage, images, music or samples are used.

## Files

| file | what |
|---|---|
| `ink.py` | ink-line toolkit: boiling outlines (re-inked every 3 frames), brush fills, paper texture, glow, fog, flame, lantern darkness |
| `traveler.py` | THE TRAVELER rig: two-bone IK limbs, long coat following the knees, front↔profile head morph, expressions; lantern, pocket watch and clock props |
| `sets.py` | hand-painted backgrounds (cached): valley, street, village row, cottage, stairs, tunnel, great door, chamber, map, diary |
| `film.py` | the 23-shot edit, camera moves, captions and finishing grade; `render_frame(n)` |
| `narration.py` | the seven scene-aligned voice-over segments → `seg_N.wav` + `durations.json` |
| `audio.py` | orchestral bed, ambience, Foley, ducking and mixdown |
| `render.py` | parallel render + mux, loudness-normalised to −14 LUFS |
| `refsheet.py` | character reference sheet |
| `storyboard.py` | storyboard sheet built from the finished film |
| `fonts/` | Cinzel, EB Garamond, Homemade Apple (all SIL Open Font License); install them to `~/.fonts` |

## Build

```bash
pip install pycairo numpy scipy soundfile kokoro-onnx
cp fonts/*.ttf ~/.fonts/ && fc-cache -f
python3 narration.py VOICE_DIR NARR_DIR      # VOICE_DIR has kokoro.onnx + voices.bin
python3 render.py ../output/Lost_Legends_The_Vanished_Village.mp4 NARR_DIR --workers 4
python3 refsheet.py traveler_reference.png
python3 storyboard.py ../output/Lost_Legends_The_Vanished_Village.mp4 storyboard.png
```

## Story beats

| time (s) | scene | content |
|---|---|---|
| 0.0–7.35 | 1 · Hook | fog parts over the valley → empty street → untouched dinner, candle still lit |
| 7.35–14.2 | 2 · Arrival | the traveler walks in → unlocked door → fire burning, chair rocking → nervous glance |
| 14.2–20.9 | 3 · The clocks | three clocks frozen at 3:17 → his pocket watch (engraved "Elias Vane") ticks, then stops at 3:17 → silence |
| 20.9–28.9 | 4 · The diary | loose floorboard → diary → final entry (14 Oct 1726) and the drawing of the entrance |
| 28.9–34.9 | 5 · Below | stone stairs by lantern → tunnel of glowing symbols → the great door; golden light, something moves |
| 34.9–43.0 | 6 · The map | chamber → map dated **1826**, a hundred years after the diary → "surveyed by Elias Vane" → shadow → lantern dies |
| 43.0–45.0 | end | **WOULD YOU HAVE ENTERED?** |
