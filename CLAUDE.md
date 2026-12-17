# Lost Legends — animated story channel

Episodes are rendered with three.js in headless Chromium (`render/render.mjs`), scored and mixed in Python (`audio/`).
Per-episode code lives in `film/js/epN/`, `audio/epN_*.py`, `script/epN/`; builds go to `build/epN/` (git-ignored),
deliverables to `output/` (mp4s are git-ignored; thumbnails and YouTube copy are committed).

## Voices — LOCKED (the viewer's #1 complaint was voices changing)
- **Narrator (since Dec 2026):** the `narrator` actor in `audio/voices/cast.json`, a Chatterbox clone of a human
  audiobook reader that the viewer picked ("VOICE 1" in the cartoon crew voice test). Generate it with
  `voicebank.py say` (`who: narrator`); long pauses are shortened, never pitch-shifted or time-stretched. The old Kokoro
  `am_michael` narrator (Ep1-Ep7) is retired: the viewer called it robotic, with an echo.
- **Dialogue:** only the fixed voice actors in `audio/voices/cast.json`. Current, approved, human-based:
  `captain` (Captain Crane), `bosun` (Bosun Haldor), `kid` (Finn, 12), `mate` (First Mate Ruth). `elder`, `sailor`,
  `young`, `lass` are LEGACY Kokoro-based clones: rebuild and audition them (see below) before they speak again.
- Human references come from LibriTTS-R (CC BY 4.0): every video description that uses these voices carries the credit
  line "Voices built from LibriTTS-R (CC BY 4.0), based on LibriVox recordings."
- **No pitch shifting, no Kokoro, no rubberband** on any voice (that is what made the style-test voices robotic and
  smeared, like an echo).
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
  - A bark-only line ("Woof! Woof!", Speed in Ep13) is nonverbal (`voicebank.nonverbal`): still held to the actor's
    voice print, but left out of the pitch checks and of the take-against-take comparison (a shout sits ~3 semitones
    above the speaking pitch, and a 2 s bark made every later line fail). Mixed lines ("Hey! ... Woof!") are speech.
- If the viewer asks for a voice change, change it in `cast.json` (one place), never per line.
- **Character voices must sound human, not robotic.** The viewer found old Donald (Ep6, `elder` actor) robotic.
  Cause: every dialogue actor was a Chatterbox clone of a *Kokoro-made* reference clip, so it inherited TTS flatness
  (worst on the older, slower `elder` voice), and Donald's ghost line also had an echo tail on top.
  Fixed for the narrator and the crew (Dec 2026, human LibriTTS-R references, 2 auditions per role, viewer picked).
  Do the same for any LEGACY actor or new speaking role: build ~12 s of the reader's liveliest clips as the reference,
  audition 2 voices on the same line, let the viewer pick, add the winner to `cast.json`, then `voicebank.py lock` and
  `report` (must say ALL CONSISTENT). The test reel tool is `audio/crew_voices.py`. Keep ghost lines dry or with a
  barely-there tail.

## Cartoon style and the crew (current look, Dec 2026)
- Flat 2D stickmen on camera-facing cards in the bright 3D ship world (`film/js/toon.js`; cast sheet `film/toonsheet.html`),
  no letterbox (`bars: 0`), saturated sunny grade, mouths driven by the voice audio (24 shapes a second, one frame early).
- The recurring crew of the Kestrel: **Captain Crane** (tricorne, black beard, blue coat), **Bosun Haldor** (big belly,
  striped shirt, red spotted bandana, eye patch), **Finn, 12** (ginger curls, blue vest; the youngest, the viewer's eyes),
  **First Mate Ruth** (curly black hair, brown coat, teal scarf, gold earring). Crew photo: `output/Lost_Legends_Crew_Photo.png`.
- Toon cards must never share a depth (stagger z) and must stay clear of the deck's masts, cannons, barrels and hatch.
- **The masked villain, "Doctor Doom"** (the viewer's idea, Dec 2026): toon look `doom` (steel mask with slit eyes and a
  grilled mouth slot that opens as he talks, green hood and long cape, belted tunic, steel limbs); voice actor `villain`
  (the viewer picked VOICE 1: LibriTTS-R reader 1188, very deep and cold; locked, ALL CONSISTENT). Photos:
  `output/Lost_Legends_Villain_Photo.png`, `_With_Crew.png`. He is Marvel's character: the viewer knows the claim risk.
- **Speed** (the viewer's idea, Dec 2026): a cartoon of the streamer IShowSpeed, an unofficial fan parody (say so in the
  description; only his public persona: loud, fast, talks to "chat", barks sometimes, jump-spin celebration). Toon look
  `speed` (red number 7 shirt with green trim, black shorts, brown skin, tall twists on top with short sides, as in the
  viewer's reference photo); voice actor `streamer` (the viewer picked VOICE 1: LibriTTS-R reader 260, high and hyped;
  NOT his real voice; locked, ALL CONSISTENT). Photos: `output/Lost_Legends_Speed_Photo.png`, `_With_Crew.png`.
- **MrBeast** (the viewer's idea, Dec 2026): a cartoon of the YouTuber, an unofficial fan parody (say so in the
  description; only his public persona: big giveaways, challenges with a "last one to let go wins" rule, generous).
  Toon look `beast` (light-blue hoodie with a kangaroo pocket and white drawstrings, swept-up brown quiff, short beard
  `beardK 0.3`), his prop is a chest of gold (`film/js/ep14/props.js`); voice actor `host` (VOICE 1: LibriTTS-R reader
  2902, bright and upbeat; NOT his real voice). Photos: `output/Lost_Legends_MrBeast_Photo.png`, `_With_Crew.png`.

## Anime short: "The Second Envelope" (Dec 2026, its own series, not the Kestrel crew)
- Story (`script/epse/story.md`): Kaito is told by Saeki, the gang boss, to kill his best friend Daichi; nearly
  wordless, like a silent comedy-drama, 8 min, 16:9. Set in our own hidden mountain village **Kazamori** (inspired by
  ninja-anime villages, nothing copied: no real village names, symbols, headbands or carved faces).
- Look: flat cel-shaded 2D anime drawn on Canvas 2D (`film/js/anime/chars.js` characters, `sets.js` backgrounds,
  `film/js/epse/` kit + shot list, page `film/epse.html`, `EP=se`). Kaito: messy black hair, black jacket. Daichi
  (the viewer asked for better hair): big swept-up orange mane, green jacket, orange scarf. Saeki: grey slicked hair,
  light suit, red tie. Palm scars: Kaito left, Daichi right.
- Voices (the viewer picked, locked, ALL CONSISTENT): Kaito = `hero` (LibriTTS-R 2086), Saeki = `boss` (7729),
  Daichi = `buddy` (6555). No narrator.
- Arms in chars.js: `{reach: [dx, dy]}` is from the shoulder in character units, +y down (hands in front of the body
  have dy > 0); the elbow bends outward (`flip: true` takes the other elbow, e.g. a hand reaching sideways over a table).
- v2 (the viewer: "the hand is out of the body", "a shitty hook", "two people staring at each other doing nothing"):
  arms grow out of the torso (a fill-only root patch, no outline seam) and end in mitten hands at the wrist; poses are
  keyframed (`film/js/epse/motion.js` `keys()`: hold, then a fast snap into the next pose), every actor gets idle
  life (breathing, sway, eye drift; `still: true` turns it off) and a talk gesture on its free hand (`noGesture`);
  `kneel: true` (seiza at the low table), `sit`, `openHand`, `mark` ('!', '?', '...'); shot `shake`, `impact`
  (inverted frame), `fx.speed` lines. Every two-shot has an action (eating, cooking, sparring, pouring, a high five),
  dialogue is short banter between the beats, and the hook opens on the chase with Daichi speaking first
  ("If you're going to do it, Kaito... do it now.") and Saeki's order ("Your best friend, or your life. Choose.").
  Hands held at a low table must sit above its top edge (dy ~0.2-0.85 with the close table cameras), or props float.
- Thumbnail (the viewer: "do a better thumbnail like his", a big first-person story channel): one huge, shocked face on
  the left holding the key object (the sealed envelope with Daichi's photo), the story behind him in bright daylight on
  the right (Daichi waving at the ramen stand) with a red target ring, ONE short white label (MY BEST FRIEND) with a red
  arrow, an orange rim light around the face only (draw the character off-screen, then glow the silhouette), saturate
  1.3. No big yellow title words. First-person titles ("I Was Ordered To Kill My Best Friend").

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

## Sound: calm, no seasick beds (Dec 2026)
- Ep8's sea bed under almost every shot (`calm_sea`: a swell every ~4.5 s, a lap "whoosh" every 2.7 s, the swell moving
  between left and right) plus whoosh SFX made the viewer feel sick. Ambience is steady and low: no rhythmic swells, no
  left-right movement, waves only under shots that show the water, at most a few soft whooshes per episode.
- No pause in the middle of a phrase (Ep8: "Every job ... nobody else wants" had 0.3 s with no comma). `voicebank.py say`
  shortens mid-phrase silences itself (`close_gaps`, silence only, nothing stretched); still listen for it.

## Growing the channel (the viewer wants it to earn; Dec 2026)
- Format: **"What If..." stories with the Kestrel crew and real, surprising facts** (Ep8 KID CAPTAIN; next: the sea
  freezes overnight). 8-10 minutes, so YouTube can place mid-roll ads, but just as fast: more story, not slower.
- Retention: Ep6 lost a third of its viewers in the first 10 s (average 0:57 of 4:15, thumbnail CTR 1.4%); Ep7 (9 min)
  had CTR 6.2% and a 3:02 average. So: open straight on the biggest action with the narrator already speaking (Ep10: the
  squid drags the crew into the sea, as Haldor tells it, then "that's not what really happened"). **No thumbnail
  picture and no big title words inside the video** (the viewer, Dec 2026: "stop adding thumbnails inside of video";
  this replaced the old living-thumbnail opener); never a silent title card; promise the payoff early ("by the end...");
  a new question, joke or surprise every 60-90 s; 4 acts of ~2 min, each ending on a cliffhanger (mid-roll spots);
  history in short bites between the action; the twist near the end, then a question for the comments.
- Thumbnails: bright, big faces with a strong emotion, two big words + one hook line (Ep7's bright crew close-up
  out-clicked Ep6's dark night).
  Ep10 (the viewer asked to change the style completely): the monster itself, huge, with big angry eyes, holding the
  ship in one arm and the crew in the others, and three short words that tell the story (HE ATE / THE CREW, white over
  yellow; red words get lost on a red monster). Built as its own 3D scene (`thumbBig` in film/js/ep10/shots.js).

## Git
Develop on the session branch given in the task; commit with the attribution lines the session specifies.
