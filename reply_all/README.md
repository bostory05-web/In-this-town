# REPLY ALL — Awkward Cartoon Universe

A 30.4-second vertical cartoon short (1080×1920, 30 fps, H.264 with AAC), made to match the look of the posted *Free Pizza* episode.
There's **no voice-over**: the comedy is all visual, with synthesized SFX and music.

Output: `output/Reply_All.mp4`

## Story

| time (s) | beat |
|---|---|
| 0.0 | **Hook:** "my boss is a dinosaur 🦖" → *Send*, to ALL STAFF (347). WHOOSH. |
| 1.5 | Gus leans back, smug and whistling... then glances at the screen. |
| 3.1 | Push in: **To: ALL STAFF (347)**. The **SEEN BY n/347** counter appears. |
| 4.1 | Gus screams (silently). |
| 5.1 | Notification pings pop all over the office. The Boss strolls in with her coffee. |
| 7.1 | Belly slide across a desk → **YANK!** the plug. The coworker: "?" |
| 9.6 | Montage: sticky notes over glasses (SLAP ×3), phone dropped in coffee (PLOP), the printer won't stop (BRRRRT). |
| 12.6 | **346/347. Only one left.** The Boss sits down and reaches for her mouse. |
| 14.4 | Slow-motion dive: "NOOOOOOOOO". |
| 16.8 | **CLICK.** 347/347. THUD. |
| 17.8 | The deadpan stare. ... *tap tap tap.* |
| 20.6 | His phone: **THE BOSS — RE: lol (Reply All)** → 🦖 + ❤️ + RAWR! |
| 22.2 | The Boss puts on a dino hood: **RAWR!!** The office goes wild. |
| 25.6 | Phew. He gets cocky and cracks his knuckles... |
| 27.6 | ...and types "she's STILL a dinosaur", still on Reply All. The cursor drifts to *Send* and the video loops back to frame 0's click. |

## Why it's built this way (from the Free Pizza analytics)

- **91.4% average viewed, with a dip in the first ~2s and a cliff in the last 2s.** So the hook is the disaster itself in frame 0, and the ending loops straight back into the start. There's no outro and no audio fade.
- **Shorter: 30s instead of 49s.** This drives higher completion and more replays.
- **The SEEN BY counter** gives an open question to watch for the whole chase, ending on 346/347.
- **No voice.** On-screen text is limited to the email, the counter and comic SFX lettering, so the short works muted and in any language.

## Files

| file | what |
|---|---|
| `toon.py` | drawing primitives (shared with `free_pizza/`, darker ink) |
| `cast.py` | Gus, the Boss (the purple-beehive lady from ep. 1), six coworkers, props |
| `office.py` | cached office sets, cubicles, glass office, the email client UI |
| `film.py` | the 18 shots + "SEEN BY" counter; `render_frame(n)` |
| `audio.py` | SFX + music beds (numpy/scipy), no voice |
| `render.py` | parallel render + mux, −14 LUFS |

```bash
python3 render.py ../output/Reply_All.mp4 --workers 4
```

Fonts: Luckiest Guy and Fredoka (SIL OFL) are in `fonts/`. The email UI uses Inter.
