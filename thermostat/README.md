# Don't Touch the Thermostat

A 45-second, 1080x1920 cartoon short with sound effects only (no voiceover). It loops seamlessly. The pacing follows the posted *The Free Pizza* short: shots of about 1.5 seconds, push-in zooms, and numbered chapter cards.

**Story:** The office is freezing. Gus sits shivering next to a caged thermostat set to 60° with a sign: "DO NOT TOUCH — THE BOSS".
- **ATTEMPT #1:** He pokes the button with taped-together rulers. The Boss's beehive rises over the cubicle wall, and she sets it even colder.
- **ATTEMPT #2:** He points a hair dryer at the sensor. The thermostat thinks it's hot, switches the AC to MAX, and a blizzard hits the office.
- **THE MASTER PLAN:** He rappels from the ceiling past laser beams, picks the lock and cranks it to 85°. He dreams of a beach, but it's still snowing.
- **The twist:** He taps the box and the cover falls off. It's empty, with a "DECOY" sticker inside.
- **The payoff:** The Boss pulls the REAL remote out of her beehive and gives Gus his own personal snow cloud. A frozen tear goes *clink*.
- **The loop:** The last frame matches the first.

## Build

```
python3 render.py ../output/Dont_Touch_The_Thermostat.mp4 --workers 4
python3 preview.py OUTDIR 0 5 15.5      # stills at given times
python3 audio.py mix.wav                # audio only
```

Files:

| File | Contents |
|---|---|
| `toon.py` | Drawing primitives |
| `cast.py` | Characters |
| `office.py` | Office set pieces |
| `sets.py` | Desk scene, thermostat, weather and props |
| `film.py` | Shot list and camera |
| `audio.py` | Synthesized SFX and music beds |
| `render.py` | Parallel encode, mux and loudnorm to −14 LUFS |
