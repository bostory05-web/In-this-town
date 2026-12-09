# Parallel Parking

A 30-second, 1080x1920 cartoon short with sound effects only (no voiceover). It loops seamlessly. The style matches the posted *The Free Pizza* short: thin black outlines, flat colours, Gus in his green cardigan, and the Boss with her purple beehive.

**Story:** Gus finds THE LAST SPOT. The ATTEMPT counter climbs from #1 to #98 through a bump, a honk and a burst hydrant, while a crowd gathers with popcorn, commentators and a scoreboard. Gus finally parks perfectly in slow-mo, and the crowd erupts. Then the Boss rolls up in her tiny car: the spot is RESERVED. Gus pulls out, she zips in on the first try, and Gus drives one block to an identical empty spot. That is ATTEMPT #1, which loops back to the opening frame.

## Build

```
python3 render.py ../output/Parallel_Parking.mp4 --workers 4
python3 preview.py OUTDIR 0 5 15.5      # stills at given times
python3 audio.py mix.wav                # audio only
```

Files:

| File | Contents |
|---|---|
| `toon.py` | Drawing primitives |
| `cast.py` | Characters |
| `street.py` | Top-down and side street sets, cars and props |
| `film.py` | Shot list and camera |
| `audio.py` | Synthesized SFX and music beds |
| `render.py` | Parallel encode, mux and loudnorm to −14 LUFS |
