# Ep7 "Your Life as the Youngest Pirate on the Ship (1716)" — production notes / handoff

Story: you are Finn, three days aboard the Black Kestrel. Tom, a pale boy your age, helps you all day
(berth wake-up, holystoning, biscuits with weevils, the mainmast climb, powder monkey in the chase, the
merchant's surrender). In the captain's cabin you find the old crew list: Thomas Wick, ship's boy, lost from
the mainmast on Midsummer night 1705, eleven years ago tonight. At midnight Tom lights the stern lantern and
warns: not Sandy Bay tomorrow. The captain turns north; navy ships were waiting in the bay. Twist: you were
never the youngest pirate on the ship.

Speakers (3, locked voices, cast.json characters): tom = young, crane = captain, ruth = mate.

Pipeline
1. `EP=7 python3 audio/tts.py` (narrator, Kokoro am_michael 0.9)
2. `/tmp/claude-0/cbenv/bin/python audio/voicebank.py say script/ep7/narration.json build/ep7/narration`
   then `... report ...` must say ALL CONSISTENT
3. `python3 audio/ep7_timing.py` -> film/js/ep7/timing.js (T, LIPS, DURATION)
4. shots: film/js/ep7/shots.js (sets.js: sea + inside worlds; ship.js: the Kestrel)
5. stills QA + z-fight nudge scan, then render in chunks (`EP=7 node render/render.mjs video 24 t0 t1 part.mp4`)
6. audio/ep7_audio.py (score + SFX + mix), mux, thumbnail (thumb.js), youtube copy, _send.mp4
