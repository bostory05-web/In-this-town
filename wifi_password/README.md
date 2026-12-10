# The Wi-Fi Password

A 45-second, 1080x1920 cartoon short with sound effects only (no voiceover). It loops seamlessly. The pacing follows the posted *The Free Pizza* short: shots of about 1.5 seconds, push-in zooms, and numbered chapter cards.

**Story:** Gus is in a café with his phone at 1% and no Wi-Fi. The sign says "WI-FI: PAYING CUSTOMERS ONLY".
- **ATTEMPT #1:** Binoculars from two metres away. The barista's glare fills the lenses. She slides over the menu (COFFEE $4). Gus opens his wallet and a moth flies out. NOPE.
- **ATTEMPT #2:** A tinfoil-hat antenna and a chair stacked on the table. He gets full bars, but the network is still locked. CRASH.
- **THE MASTER PLAN:** He comes back as the "WI-FI REPAIR" guy with a cap, moustache, clipboard and toolbox. She hands over the card. It says `buyacoffee`.
- **The payoff:** He types it in and connects. Notifications flood in, and then the battery dies. The outlet is caged too: PAYING CUSTOMERS ONLY.
- **The loop:** He reboots at 1%, the phone has forgotten the network, and he's waving it for signal again. The last frame matches the first.

## Build

```
python3 render.py ../output/The_WiFi_Password.mp4 --workers 4
python3 preview.py OUTDIR 0 5 15.5      # stills at given times
python3 audio.py mix.wav                # audio only
```

Files:

| File | Contents |
|---|---|
| `toon.py` | Drawing primitives |
| `cast.py` | Characters (adds disguise, tinfoil hat and barista apron) |
| `cafe.py` | Café set, props and phone screens |
| `film.py` | Shot list and camera |
| `audio.py` | Synthesized SFX and music beds |
| `render.py` | Parallel encode, mux and loudnorm to −14 LUFS |
