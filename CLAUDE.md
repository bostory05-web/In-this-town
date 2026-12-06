# Lost Legends — animated story channel

Episodes are rendered with three.js in headless Chromium (`render/render.mjs`), scored and mixed in Python (`audio/`).
Per-episode code lives in `film/js/epN/`, `audio/epN_*.py`, `script/epN/`; builds go to `build/epN/` (git-ignored),
deliverables to `output/` (mp4s are git-ignored; thumbnails and YouTube copy are committed).

## Voices — LOCKED (the viewer's #1 complaint was voices changing)
- **Narrator:** always Kokoro `am_michael`, speed 0.9, with the narrator chain in `audio/voices/cast.json`. The viewer
  rejected a "more natural" replacement narrator as boring; do not swap it.
- **Dialogue:** only the fixed voice actors in `audio/voices/cast.json` (`captain`, `elder`, `sailor`, `young`, `mate`,
  `lass`). They were picked to sound clearly different from each other and from the narrator.
  - Cast every speaking character of a new episode to one actor in `characters` before generating anything.
    A returning character keeps their actor. Two characters in one scene should not share an actor.
  - Generate with `audio/voicebank.py say <narration.json> <dir>` (cbenv Python). Never give a line its own
    exaggeration/cfg/temperature: in Chatterbox that changes the voice itself (Ep5's captain moved 5.7 semitones
    between two lines). Emotion comes from the words and punctuation.
  - `audio/voicebank.py report <narration.json> <dir>` must say ALL CONSISTENT before any mix or render.
  - Keep the speaking cast small (Ep5 had 5 speakers with 1-2 lines each, which read as "the voice keeps changing"):
    at most 3 speaking characters per episode, each with 2+ lines, and the speaker on screen with lip movement
    (or named by the narrator) when they talk.
  - Voices are dry and close: no room reverb, no panning (the viewer disliked the "place" sound). A ghost line may
    get a short, soft tail only.
  - Reference clips are in `audio/voices/ref/` (re-make with `voicebank.py refs`); voice prints in `audio/voices/anchor/`.
- If the viewer asks for a voice change, change it in `cast.json` (one place), never per line.
- **Character voices must sound human, not robotic.** The viewer found old Donald (Ep6, `elder` actor) robotic.
  Cause: every dialogue actor is a Chatterbox clone of a *Kokoro-made* reference clip, so it inherits TTS flatness
  (worst on the older, slower `elder` voice), and Donald's ghost line also had an echo tail on top.
  Before the next episode with an old man (or any new speaking role): rebuild that actor from a natural, human-sounding
  reference (an openly licensed recording or a more natural TTS engine, not Kokoro), make 2-3 short auditions of the
  same line, let the viewer pick, then lock the winner in `cast.json` and re-anchor it. Keep ghost lines dry or with a
  barely-there tail.

## Characters — consistent
- A character's look (model, colours, clothes) and voice actor stay the same for every shot and every episode they appear in.
- Hair covers the whole scalp, no gaps (Ep7: the viewer saw Finn's curls as clumpy and patchy and the 12-year-old as
  "half bald"). `people.js` gives kids a lower hairline and a fuller shell under the curls; render a head turnaround
  of every new or changed hairstyle before the shots.
- Sleeping characters have their eyes shut (`blink: 1`) until the moment they wake ("he sleeps with his eyes open").
- No random animation: every movement is a real action (talk with a small hand gesture, look around, work with an
  actual object, dance with steps). No arms hauling at nothing, no T-pose dances, no extras doing odd things in the background.

## What the viewer likes
- **Ep6 "Still Lit" is the viewer's favourite episode** (and the best viral bet): one simple, self-explaining mystery
  image (the light is on, nobody is there), a real-legend basis, clues that build (table, clock, log), a twist ending.
  Use it as the template for new episodes.
- Fast pacing: cold open (a 4-5 s hook), no title card, trim dead air between lines.
- Thumbnails: clean two-word style, heavy block letters (Anton), one big subject with a strong emotion, simple
  background (`render/thumb_compose.py`). Ep6 (approved): a real in-scene frame, not a cut-out ("too AI"); the face
  softly lit so it reads; bright yellow (#FFE600) big words top left in clear sky, plus one short white hook line
  under them that explains the picture (STILL LIT / BUT NO ONE IS THERE). Check the hero's model for z-fighting
  (hair vs hat) with a turnaround + nudge diff before rendering the thumbnail. Shorts get vertical covers (`render/short_covers.py`).
- Deliver a `_send.mp4` under 400 MB alongside the master; give title, description (with chapters), hashtags and tags.

## Git
Develop on the session branch given in the task; commit with the attribution lines the session specifies.
