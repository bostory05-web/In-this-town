# Mr. Doddle — 2D cartoon studio (vertical shorts and 16:9 long form)

A small hand-drawn-style cartoon engine: everything is drawn in code on an HTML canvas (ink outlines with a gentle
"line boil", flat colour + crescent shading, paper grain), rendered frame by frame in headless Chromium, scored and
sound-designed in Python, and muxed to a 30 fps MP4: 1080×1920 for Shorts (Ep1), 1920×1080 for long form (Ep2).

The series bible, the 10 story ideas and the chosen shot list are in [`STORY_IDEAS.md`](STORY_IDEAS.md).

## Build an episode

```bash
bash cartoon/make.sh ep01 Mr_Doddle_Ep01_Too_Bright_to_Sleep   # ~2-3 min: frames, sound, final MP4 + _send copy
bash cartoon/make.sh ep02 Mr_Doddle_Ep02_Counting_Sheep        # ~20 min: the 7-minute horizontal episode
```

Step by step (what `make.sh` runs):

| Step | Command | Output |
|---|---|---|
| Preview in a browser | serve `cartoon/` (e.g. `python3 -m http.server -d cartoon`) and open `index.html?ep=ep01` | scrub bar + play |
| Stills for checking | `SCALE=0.5 node cartoon/render.mjs stills 1.2 20.6 35.2` | `build/cartoon/ep01/stills/` |
| Contact sheet | `python3 cartoon/tools/contact.py sheet.png 1 5 9 13` (or `--shots 0.2,0.5,0.8`) | one PNG grid |
| Silent video | `node cartoon/render.mjs video 4` (4 parallel browser pages) | `build/cartoon/ep01/video.mp4` |
| Sound cue list | `node cartoon/render.mjs cues` | `build/cartoon/ep01/cues.json` |
| Score + SFX mix | `python3 cartoon/audio/mix.py ep01 --assets <dir>` | `build/cartoon/ep01/mix.wav` (+ every SFX and the stems in `<dir>`) |
| Final MP4 | ffmpeg mux + `loudnorm` to -14 LUFS (see `make.sh`) | `output/<Name>.mp4`, `output/<Name>_send.mp4` |

Env for `render.mjs`: `EP` (episode folder, default `ep01`), `SCALE` (0.5 for fast previews), `FPS`, `FROM`/`TO`
(render a time range). Needs Node + Playwright (Chromium), ffmpeg, Python 3 with `numpy scipy soundfile`.

## File map

```
cartoon/
  index.html               player + render entry (loads js/episodes/<ep>/story.js)
  render.mjs               headless renderer: stills, sheet pages, cue list, parallel video
  make.sh                  one-command episode build
  sheet_doddle.html        character model sheet  -> output/cartoon/ep01/characters/model_sheet.png
  plates.html              empty background plates -> output/cartoon/ep01/backgrounds/*.png
  js/core/util.js          easing, keyframes K(), steps S(), windows win(), autoBlink(), noise
  js/core/ink.js           the drawing style: boiling splines, paint() with shading, tubes, ovals, glows
  js/core/film.js          stage (1080x1920 by default; an episode's SIZE sets it, e.g. [1920, 1080]), camera(), shake(), lighting tint layer, vignette, iris, grain, timeline
  js/characters/doddle.js  Mr. Doddle rig: pose object -> drawing (IK arms/legs, expressions, mouths, nightcap)
  js/characters/muffin.js  Muffin the cat: sit / loaf / curl / walk
  js/characters/sheep.js   the flock: cloud-wool sheep and lambs (stand / walk / jump / lie / sit / float)
  js/sets/                 sky.js (sky, moon, sun, stars, hills, light tints), bedroom.js, exterior.js, rooftop.js
  js/props/props.js        pail + lid, butterfly net, washtub, curtain veil
  js/episodes/ep01/story.js  Ep1 (Short): 14 shots, their sound cues and the music plan
  js/episodes/ep02/          Ep2 (long form): common.js (shared helpers), act1-4.js (53 shots), story.js (size, music,
                             ambience)
  js/episodes/ep02thumb/     the Ep2 thumbnail as a one-shot scene (rendered at 1920x1080, saved at 1280x720)
  audio/synth.py           instruments (pizzicato, celesta, reed, brass, strings, timpani, choir) + 40-odd SFX
  audio/compose.py         music sections (night, grumpy, tiptoe, sad, idea, fanfare, lullaby, march...)
  audio/mix.py             renders cues + score + steady low ambience -> mix.wav, exports stems
  tools/contact.py         QA contact sheets
output/cartoon/ep01/       characters/, backgrounds/, sound/ (sfx wavs, music/sfx/ambience stems, full mix),
                           cover image, youtube.md
```

## How to change the story

Everything about the episode lives in `js/episodes/ep01/story.js`.

- **A shot** is `{ name, dur, cues, draw(ctx, t) }`. Shots play in order; `dur` (seconds) sets the length and every
  later shot moves automatically. Reorder, cut or add shots in the `SHOTS` array.
- **Animation** is keyframes on the shot's local time: `K(t, [[0, 640], [0.95, 1000, 'out3']])` goes from 640 to
  1000 between 0 s and 0.95 s with an ease. `S(t, [[0,'calm'],[1.2,'shock']])` switches values in steps (expressions,
  hand shapes). `win(t, a, b, fade)` gives a 0..1 window.
- **Mr. Doddle's pose** is a plain object passed to `drawDoddle(ctx, pose({...}), t)`: position `x, y, s`, body
  `lean, crouch, squash, turn`, arms (`armL/armR: { a, b }` angles or `to: [x, y]` for IK, `hand: 'open'|'mitt'|
  'point'|'fist'`, `stretch` for rubber-hose reaches, `hold(ctx)` to draw a prop in the hand), legs/feet, head
  (`tilt, turn, jaw`), and `face` (`lookX/Y, blink, eye, pupil, browL/R, mouth, open, squint, sweat...`).
  Start from an `EXPR` preset: `{ ...EXPR.annoyed, lookX: -0.6 }`.
- **Camera**: `camera(ctx, { x, y, z }, fn)` frames the set; keep `z` constant or ease it slowly (no random zooms).
- **Light**: sets take `L = { night, dark, dawn }` (0..1 each) and are tinted with `lightTint(L)`.
- **Sound**: each shot's `cues` are `[time, 'sound', { gain, pan }]`; sound names are the keys of `SFX` in
  `audio/synth.py`. The `MUSIC` list gives each music section's kind and film time; silence between sections is
  deliberate. Add a new music kind as a `sec_<kind>(t0, t1)` function in `audio/compose.py`.

After editing, preview in the browser, render a contact sheet, then `bash cartoon/make.sh`.

## Long-form episodes (16:9)

- Export `SIZE = [1920, 1080]` from the episode's `story.js`; the player, renderer and every set follow it. A camera
  at `z: 1` then shows 1920 world px across (sets are drawn wide enough for that: bedroom x -600..3400).
- Split the shots into acts (`act1.js`…) of about 2 minutes, each ending on a cliffhanger (mid-roll ad spots), and
  share helpers in `common.js`.
- `AMBIENCE = [{ kind, t0, t1, gain }]` sets the steady low bed (e.g. crickets, then birds at dawn); `mix.py` falls
  back to Ep1's rule when it is empty.
- QA: `EP=ep02 SCALE=0.4 K=0.6 python3 cartoon/tools/contact.py sheet.png --shots 0.15,0.5,0.85 C` makes a contact
  sheet of every shot whose name starts with `C`.

## How to make another episode

1. Pick a story from `STORY_IDEAS.md` and write its shot list (Short: 6–10 scenes, 40–60 s, a 2-second hook; long
   form: 4 acts of ~2 min, a surprise every minute; never dialogue).
2. Copy `js/episodes/ep01/` (Short) or `js/episodes/ep02/` (long form) to a new folder and replace the shots, cues and `MUSIC`.
3. Reuse the characters, sets and props; add a new set as a module in `js/sets/` with `sky / far / farLights / near
   / lights` layers (see `rooftop.js`), and new props in `js/props/`.
4. `EP=ep02 SCALE=0.5 node cartoon/render.mjs stills ...` to check, then `bash cartoon/make.sh epN Mr_Doddle_EpNN_<Title>`.

Keep the characters on model: Mr. Doddle always wears the blue/cream striped nightcap with the yellow tassel, the
green striped pyjamas and purple slippers; Muffin is white with grey patches and half-shut yellow eyes.
