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

## Lost Legends look since Ep19: thin-line cartoon in a painted world (Dec 2026)
- The viewer asked for "better thin animation ... like cartoons, like doodle cartoons, but not that doodle", the whole
  world built better, beautiful editing, and to improve on Ep16. Ep19 "We Found El Dorado, the City of Gold"
  (`film/js/ep19/`, `audio/ep19_*.py`, about 8 min) is the template; the flat stickman cards (`toon.js`) are retired.
- Engine `film/js/ink/`: `pen.js` (ink line with a swelling width, shade and rim light on every shape), `rig.js` (the
  figure, hands, faces: `FACES`), `cast.js` (looks: crane, haldor, ruth, finn, rook, soldiers, villagers, king...),
  `act.js` (`life()`: weight shifts, blinks, talking hands on the loud words, walks), `play.js` (`actor(id, keys)`, eased
  poses, `shoot` camera), `stage.js` (painted layers at real depths in three.js + `cel()`, a character redrawn every frame
  at screen resolution), `flora.js` (trees, ferns, leaf ceilings).
- The talking crew reads as alive because they shift weight and use their hands on the stressed words; a pose held
  longer than ~1.5 s with no change looks dead. Characters act, the camera moves gently, every shot has one clear action.
- Traps: a repeating layer (`tile`) runs past its own ends by itself; give leaf ceilings `mat: {up}` and the forest
  floor `back`, or a sideways camera finds pale gaps. Cels never write depth: z decides who is in front. Rotate a
  falling thing around its middle, not its foot. A soft glow must fade to its own colour at alpha 0, never to black.
- Test tools: `render/ink/st.sh <name> <cols> t1 t2 ...` (checked stills on a sheet), `render/ink/mv.sh <name> <cols>
  from-to ...` (moving clips, 6 frames a second on a sheet). Voice jobs and renders fight for the 4 cores: do the drawing
  first, then leave the machine to the voices.
- `audio/ep19_timing.py` caches each take (build/ep19/aud/cache.json) and estimates the lines that have no take yet, so
  shots can be drawn before the voices are finished.
- In `narration.json`, `hold` is the pause BEFORE its line. `EP=N render.mjs shots` prints browser messages too: keep only
  the lines that start with a digit (`2>/dev/null | grep -P "^\d"`), or the mix fails on them. Run `voicebank.py report`
  before the render starts (2.5 min alone, over 25 min next to two renders; `renice 19` the render if both must run). A new
  year or number in a line goes into `NUM` in `voicebank.py`, or good takes are thrown away ("1965").
- Ep19 render: 5 parts, about 0.7 s a frame each, 2-3 at a time; then join, sound, and a 5400k `_send.mp4` (338 MB for 8:02).
- Thumbnails (`film/js/ep19/thumb.js`, `THUMBPAGE=thumb19.html ... render.mjs thumb it man`): one huge face, a cream
  sticker edge, gold rays into a purple night jungle, Luckiest Guy words white then yellow. The first version blew up the
  film's puppet and the viewer said "create the person better, have some z fight" (shading bands, a see-through nose over
  the patch). So the hero of a thumbnail is a **hand-drawn poster portrait** (`film/js/ep19/poster.js`: smooth curves,
  opaque layers, soft shading clipped to its own shape, a real hand with fingers). Small gold things get a dark outline or
  they melt into the glow; check at 168 px wide. Main: THIS IS IT?!; B: IT'S NOT A CITY.

## Ep20 "We Found Medusa's Island" (Dec 2026): the hook the viewer asked for
- The viewer liked Ep19's animation and asked only for a **better hook for retention**. The rules that came out of it: danger
  in the first 3 seconds and it hits one of our crew (Haldor looks, his boots turn to stone); no "earlier that day"; one big
  question stays open until near the end (does he survive?); a clock the viewer can SEE without a timer (the stone climbs
  boots, knees, belly, neck; the sun goes down); something new about every 30 seconds; the villain turns out not to be one.
- Same engine as Ep19 (`film/js/ink/`), new parts in `film/js/ep20/`: `stone.js` (any figure redrawn in stone up to a jagged
  line: `stoned`, `statue`, `inStone`; the black-figure vase look for myth scenes: `inVase`), `kit.js` (shot helpers),
  `sets.js`/`sets2.js` (beach, road, cave, vase, temple, cistern, Lake Natron, Sicily), acts in `act0..4.js`.
- Test tools: `render/ink/mv4.sh <name> <cols> from-to ...` (`FPS=2 SW=256` for long parts) checks a minute of film in
  motion in about 20 s; look at every part of the film this way before the render: stills hid legs that were missing
  (a foot pose without `y` gives NaN and draws nothing), a sky that ended too soon, and a clock that left the picture.
- Render while the voices are still recording: `ep20_timing.py` estimates the missing lines, so every stretch whose takes exist can
  be rendered already (parts cut on shot starts, spliced later). `"pin": seconds` on a line in `narration.json` fixes its start, so
  what follows a line that must be re-recorded can be rendered first. Two `voicebank.py say` jobs plus one render leave ~4 GB: run
  any other heavy step (mix, ffmpeg with two `trim`s of one 1080p input) after the voices, or with `choom -n 900 --` in front, or the
  kernel kills a voice job (it happened twice in Ep20). A repeated shout ("Slower! Slower!") sits 3-5 semitones too high for
  Haldor: write one calm-to-say sentence instead.
- Joining parts without a new encode: every part needs the same settings as the render (`-preset slow -crf 17`), or the headers differ
  and the picture can break at a join. `ffprobe -show_data_hash md5 -show_streams` must print one and the same `extradata_hash` for
  all parts. One 1080p re-cut next to two renders takes minutes: do it when nothing else is waiting for it.
- Poster portraits (`film/js/ep20/poster.js`, `THUMBPAGE=thumb20.html`): Haldor half stone (the same drawing turned to grey
  by brightness, with grain, cracks and a broken edge), Medusa face to face, and `snake()`. DON'T LOOK! / TOO LATE!

## Ep20 second version (Dec 2026): the five rules for every new long episode
- The viewer asked "what would you improve for the next video" and then: "do all these 5 to the last episode", plus **camera movement in
  every direction** ("not only forward ... some drone zoom-ins"). So from now on, for every long episode:
  1. **The big question stays open until the last minute** (v1 answered it at 5:38 of 8:02). True facts go inside the adventure as clues
     the crew finds; there is no separate "true story" act after the answer.
  2. **The crew talks about 40% of the time** (v1: 16%): arguing, joking, panicking; the narrator links.
  3. **One big action scene in every act** (runaway cart, hanging off the cliff, the floor falls, the river, the blind sword fight, the run).
  4. **A new place or a big change about every 40 seconds.**
  5. **A short ending that opens the next legend** (the glowing ship that sank two hundred years ago).
- Code: `film/js/ep20b/` (`EP=20b`), `audio/ep20b_*.py`, `script/ep20b/`. The world is real 3D now: `isle3.js` (a whole island with a
  road, village, cliff, beach; moods day / late / sunset / night) and `places3.js` (temple hall, tunnel, cave), with the ink figures
  standing in it as depth-tested cels (`put3`, `putH3`, `cel3` in `kit.js`).
- Camera: `drone(cam,t,k,{tg,yaw,pitch,dist,f,floor})` orbits, cranes and pulls back round a target (each value may be [from, to]);
  `fly(cam,t,k,points,looks)` follows a path. Mix directions from shot to shot (down from above, sideways, round, back, up), always eased.
- Figures always stand upright on the screen: never roll the camera with a figure in the shot (the set turns, the figure doesn't).
- A v1 shot is reused by name with `old(name, {set, cam, wrap})`; `frame(x, z, yaw)` + `onF(F)` in `act4.js` sets a flat shot down anywhere in
  the 3D world. Trees and walls near the camera fold away (`uFoc` in `isle3.js`); that is switched off indoors, or the floor goes too.
- Rendering while voices record: two voice jobs + ONE render at a time (two renders got ffmpeg killed twice, and the dead part's node process
  then hangs for ever and leaves an unreadable mp4). `render/queue.sh` takes the parts one by one from `build/ep20b/queue.txt`, counts the frames
  of each and tries a broken one again. A line that is only just under the pair limit: record again whichever of the two comes later in the film.
- Check where everybody is before reusing a v1 shot: Finn stood next to Haldor in the cave while Finn was on the cliff (`K.finnAway`).
- Something held by two figures (the green hand on Finn's wrist): draw the second hand in the first figure's `post`, at `Q.handPoint(arm)`;
  with `dir: -1` the x of that point is mirrored.

## Ep21 "We Got Lost in the Minotaur's Maze" (Dec 2026): real sound, lantern light, a maze from every side
- The viewer: "do the 3, and the mistakes of the last episode, improve everything, camera, sound effects". What was wrong in Ep20 v2 was measured first
  (effects at -31 dB under a -18 dB voice, all computer-made; figures always in one row; long static talk) and each point got its own fix.
- **Sound is real now**: 77 CC0 recordings in `audio/sfx/*.flac` (made by `audio/sfx_make.py`, sources in `audio/sfx/README.md`), one echo per place (`ROOMS`),
  every step, crash and goat tied to an event time: `render.mjs shots` writes `build/epN/events.json` from `window.EV` (the shots export K.thud, K.corner ...).
  Effects sit about 7 dB under the voice (they were 13 dB under), music 12 dB under; voices stay dry.
- **Light**: `film/js/ep21/lamp.js` (up to 3 lamps that light the 3D set and tint the figures: `lamp`, `lanternAt`, `ambient`), sets in `maze3.js`, `rooms3.js`, `out3.js`.
- **Camera in a maze**: `st.clear(cam, target)` hides every wall between the camera and the target. From above: `st.U.uFar.value = 200...300` and `ambient(st, 1.5)`.
- YouTube allows mid-roll ads only from 8:00. Real takes run about 12% shorter than the word-count estimate: aim for 8:30 in the estimate.
- Before the voices: no line that says the same phrase twice ("That was closer. That was a lot closer." failed 12 takes).
- **Finishing without re-encoding**: `EP=21 render/splice.py script/ep21/plan.txt` joins the rendered parts and swaps in re-rendered shots (cuts only at shot starts, which
  are key frames). It cuts with the segment muxer: `-ss` with `-c copy` puts the first frame one place early. Then compare every 8th frame with a small fresh render of the final timing.
- **The voices are the slow part** (113 lines took about 5 hours, 430+ tries). Write lines that pass quickly: one calm sentence of 6-10 words, no line of two short shouts, no repeated phrase, no
  question of 3-4 words. A line that fails 12 tries gets NEW WORDS, never a second round of the same words. Decide the length of the script (8:30 estimated) before the first recording.
  Pin the line after every line that is still missing (`"pin"`), so the rest of the film can be rendered meanwhile. The report's limit is exact: 0.8398 fails 0.84.
- The full mix needs the voice jobs to be finished (or `PREVIEW=1 MIXW=1` next to one of them): two voice jobs plus the mix run out of memory.
- Posters (`film/js/ep21/poster.js`): the Minotaur's face, Finn with the string, `rope()`. DON'T PULL!! / IT PULLED BACK!!

## Ep22 "The Flying Dutchman" (Dec 2026): no flicker at all, the crew talks while it acts
- The viewer: "fix all these mistakes and too much z fight, improve the new episode as much as possible". The mistakes list of Ep21 (start stays in one
  place, monster never met, slow end, Finn silent, talk standing side by side, a story stop at 0:45, small captions, slow voices) is the checklist for every
  new episode: three places in the first 90 seconds, the legend met face to face, Finn talks, talk while climbing / running / falling / fighting.
- **Flicker test, always before the render**: `EP=22 W=640 H=360 NOLOG=1 node render/render.mjs zfight <from> <to> <step> [tag]` draws each frame twice with a
  tiny camera nudge and counts patches that jump (single edge pixels don't count); heatmaps in `build/epN/zfight/`. `lint <t>` lists surfaces that lie in one
  plane, `pick <t> <u> <v>` names what is at a point. Causes found: two faces in one plane (give every layer its own depth level), a near plane of 0.1 in far
  views of the ship (`shots.js`: `cam.near` grows with the distance), a tinted figure shaded with the light of the figure before it (`lamp.js`: call `litAt`
  first), hanging lamps one frame late (`st.late` callbacks run after the shot), black outlines left over in a dissolve (`uDis`: outlines go first).
- Code: `film/js/ep22/` (ship3, below3, cape3, ghosts, act0..6), `audio/ep22_audio.py`, 101 CC0 sounds in `audio/sfx/`. The ghost captain uses the locked
  `villain` voice (character `dutch`); he and Doctor Doom never share an episode. Test sheets: `X= bash render/ink/lk.sh <name> <cols> t1 t2 ...` (stills),
  `EP=22 FPS=2 SW=230 bash render/ink/mv4.sh <name> 10 from-to` (motion).
- Captions: at least 4 % of the picture height, 2-5 words, broken only between phrases.
- Timing: the word-count estimate is scaled per speaker now (`estimate` in `ep22_timing.py`, measured on 40 takes), because real takes run ~12 % short and the
  film would have ended at 7:38. Check the length after the first 10 takes, and keep a few spare jokes ready with their own shots.
- Voice lines: Finn's locked pitch is high (258 Hz). A flat, calm statement ("This one only asks his mother for more socks.") comes out 2-4 semitones too low and failed 8 takes;
  start his lines with a name ("Look, Captain. ..."), that keeps the pitch up. `CANDS=1` stops at the first take that passes every test.
- Memory: the full mix needs ~3 GB. Run it with `MIXW=1` after the voice jobs.
- Posters (`film/js/ep22/poster.js`): DON'T TAKE IT! (the ghost captain holds out a letter "to: YOU") / HE TOOK IT! (Finn, half ghost).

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
  **Ep15: the viewer asked for another style again** ("these thumbnails aren't giving me anything"): Ep11-14 all used
  one formula (yellow Anton words top left over the 3D deck, small characters) and looked alike in the feed. New POSTER
  style, drawn flat in 2D from the toon and cat drawings (`film/js/ep15/poster.js`, page `film/poster15.html`, render
  with `THUMBPAGE=poster15.html ... render.mjs thumb`): a bold two-tone ray burst background, ONE huge face (the subject
  fills half the frame), white sticker outlines with a drop shadow, the reacting character in a comic speech bubble
  (Luckiest Guy font, 1-2 words, the ?! in red), a fat red arrow at the thing to look at. Make 3 different ideas
  (mystery / the title / the twist) for YouTube's Test & Compare. Ep15 main: GHOST?! (glowing eyes in the dark).
  Ep16 posters (`film/js/ep16/poster.js`, `poster16.html`): GHOST SHIP?!, NO NORTH?!, THAT'S ME?!. The viewer liked
  GHOST SHIP?! and NO NORTH?! and asked for more about the Triangle itself: TURN BACK!! (`tri_whirl`, a whirlpool in the
  Triangle), IN THERE?! (`tri_map`, the chart with the Kestrel's course into it), GONE?! (`tri_gone`, a ship turning
  to ghost sparks), the red Triangle big on the right with its corners pinned and named (MIAMI, BERMUDA, PUERTO RICO)
  so it reads at a glance, no title words. Then the viewer asked
  for "the thumbnail of the video I liked" (Ep6), so the Ep16 main is back in the Ep6 STILL LIT style: a real 3D frame
  (`thumbShot` in film/js/ep16/shots.js, page `film/thumb16.html`, `THUMBPAGE=thumb16.html ... render.mjs thumb gaf_wheel`):
  Finn's face big at the lower left, lit warm by his lantern, looking up at the ghost ship in the fog on the right, a far
  flash behind her, the Kestrel's own rigging hidden; GHOST SHIP (yellow) / BUT NOBODY IS ON IT (white) top left.
- **The three fixes (Dec 2026, from Ep16; the viewer: "do the 3 things holding the channel back")**:
  1. *Animation that looks cheap* (flat unlit cards): at night the toon cards now take real light
     (`film/js/ep16/light.js`, `litCard` + `setLight`: ambient, up to 4 world-space point lights such as a lantern in a
     hand, and a coloured rim on the card's edge from the storm or the blue fire; `setLight(null)` keeps the plain day
     look), lightning that lights the sky, the sea and the cards, steady rain cards, camera shake on the thunder and a
     slight handheld drift in the storm, squash-and-stretch on scares (`jolt`), faster cuts and push-ins on the scares.
  2. *No channel promise*: every episode's cold open ends with the narrator saying **"This is Lost Legends. Every legend
     has a true story."**, and the last act is always "the true story" (what really happens, with sources' facts).
  3. *Small ideas*: pick big, searchable legends (Bermuda Triangle, Mary Celeste, Flying Dutchman, Atlantis...) and put
     the legend's name in the title; the crew lives the legend, then the true story explains it.
- Ep16 "We Sailed Into the Bermuda Triangle" (12 min) is the template for the scary look: the night storm, fog, the
  ghost ship (builders.js `buildShip`, grey and torn), the ghost cabin by moonlight, Finn's hammock by candle.

## "What If" Shorts (Dec 2026, from a reference video the viewer liked)
- The viewer wanted the style of a viral "What if the luckiest man alive met the dinosaurs?" Short, without copying it
  and without its "luckiest human" hero: ~40 s vertical, one crazy premise, no crew and no ship. First one: **"What If a
  Grandma Fell Into a Volcano?"** (`film/js/epgranny/`, `script/epgranny/`, `audio/epgranny_*.py`, output
  `Lost_Legends_Short_Granny_Volcano*`).
- Look: real 3D cel shading, not flat cards (`film/js/epgranny/toon3d.js`: MeshToonMaterial with a 3-step ramp, inverted-
  hull ink outlines of constant pixel width, `setInk(px)`); the face is drawn on a canvas wrapped on the head sphere
  (`granny.js` FACES); limbs placed by two-bone IK; bright saturated sets; a dynamic camera (rush lines, snap zooms,
  shake); a countdown HUD at the top (ERUPTION 0:30, red under 10 s) and 1-3 word block captions (yellow hot words).
  Render vertical-native: `EP=granny W=1080 H=1920 node render/render.mjs video 24`; `EXTRA=px=40` passes URL params.
- Voice: one excited narrator, actor `teller` (the viewer picked VOICE 2 of 3: LibriTTS-R reader 7176, exaggeration
  0.8), locked at 137.4 Hz (the pitch of the picked take, measured the voicebank way; the reference clip itself sits at 110 Hz, and expressive
  takes drift up to 190 Hz, so lock to the audition take, then re-record the lines outside +/-2 st). No characters speak.
  Measure the audition take with the SAME search band as the lines (the first lock, 129.6 Hz, was measured with the
  reference's band and read 137.4 Hz the voicebank way: a wasted round). This excited voice takes 10-36 tries per line:
  questions and very short lines ("Ten seconds.") drift most, so write the lines as short statements, use `SEED=n` for a
  fresh round, and set a bad take aside before re-recording (it poisons the take-against-take check).
- **Memory:** each `voicebank.py say` process takes ~4.8 GB. Run at most 2 at once (Ep17: a third one for a single
  re-take got both big jobs OOM-killed). Queue extra lines after the running jobs instead.

## "In this town..." Shorts (Dec 2026, from a reference video the viewer sent)
- **`script/town/STYLE.md` is the locked style** (story beats, characters, colours, cutting, captions, voice, sound): read it before any work on this series.
- Vertical, about 95 s, one impossible town rule, a first-person narrator, three gags, a twist, the gags replayed with a new meaning, years later.
- Same format and look as the reference, but always our own rule, story, characters and lines; never its cast, its shadow story or a clone of its voice.
- **Voice for this series (the viewer's choice): ElevenLabs "Adam" (`pNInz6obpgDQGcFmaJgB`) with emotion tags, then 1.25x speed with the pitch rising**
  (`audio/town_voice.sh`). This overrides the no-pitch-shift rule for this series only.
- First video: **The Rain Cloud** (`script/town/rain/`): Theo, 7 (curls, red jacket, yellow boots), Dad (green jacket, orange tie, round glasses, moustache,
  brown hat), Theo at 32 (red jacket, Dad's hat), his daughter June (two puffs, purple). The yellow umbrella and the violet cloud are the picture of the video.
  Film: `film/js/eptown/shots.js` (`EP=town`, 62 shots, local frame per shot: +x right, +z to the camera), places and weather `film/js/town/world.js`, `bake.js` merges
  static sets (a 1080x1920 frame takes ~1 s with 3 renders at once). Order: `audio/town_voice.sh`, `audio/town_timing.py` (pauses added at line ends only, writes `timing.js`),
  motion sheets, `zfight`, `render/town_parts.sh`, `audio/town_audio.py`. Cover: `EXTRA=cover=1 EP=town W=1080 H=1920 node render/render.mjs stills 8`.
  Traps: captions sit at 0.785 (higher hides the kid's face); overlay colours come out darker, so yellow is `#FFEA58`; in a hug turn both faces to the camera; hanging rain needs `late`
  (after the camera is set) so no drop falls right in front of the lens.
  Code `film/js/town/` (`people.js`, `props.js`), cast sheet: `PAGE=townsheet.html EP=town W=2000 H=1300 node render/render.mjs stills 0` (0-4).

- **The viewer cut the Rain Cloud's ending themself (it held about 5 s): every film of this series now ends within 1 to 1.5 s of the last word**, and the next ones
  must not all use the "it wasn't his, it was mine" twist. They asked for more detail in homes, streets, characters and backgrounds.
- Second video: **The Last Words** (`script/town/words/`, `EP=words`, `film/js/epwords/shots.js`, 72 shots, 95 s): 100 words a day; Nora, 8 (red braids, teal pinafore), and
  Grandma, who never says a word because she saves all 100 every night in jars for Nora. Picture idea: everyone wears a brass **badge with the words left**, spoken words
  are golden bubbles; Grandma's badge is always 0 by day (the clue); the last image is grown Nora at 0 with her baby.
  Detailed world to reuse: `film/js/town/world2.js` (`buildStreet2({lit, snow, bare, n})`: houses, trees, cafe, stalls, bikes, cats, balloons, clock tower),
  `rooms.js` (kitchen/bedroom by day, night, snow; bathroom; the jar cellar; cow, parrot, cannon...), `people.js` (`fine: 2` characters, `P.badge`, new faces).
  Order: `audio/town_voice.sh`, `audio/words_timing.py`, motion sheets, `zfight`, `render/words_parts.sh`, `audio/words_audio.py`. Cover: `EXTRA=cover=1 EP=words ... stills 75.4`.
  Traps: a lathe profile runs from the bottom up, or its ink outline turns inside out (black slits); in shots facing a shelf the frame needs `shelf: 1` (moves the near plane, or the
  opposite shelf blocks the camera); bubbles over a face need `fan`; keep the badge out of the caption band (0.75 to 0.82) and never behind a jar or a baby when its number matters.

- Third video: **The Town That Forgets** (`script/town/forgets/`, `EP=forgets`, `film/js/epforgets/shots.js`, 76 shots, 93 s): every night you forget one person, the one you love most.
  Sam, 9 (dark mop, blue jacket, bear Otto), Mom (bob, red bow, mustard cardigan, heart apron, **badge NEW**), the "soup man" couple again. Pictures: a glowing bubble with a face leaves every head at
  night; the wall under the notes says "The pancake lady is Mom." 400 times; the writing on her arm; one word on his.
  Places `film/js/town/forget.js` (lemon kitchen by day / snow / night, staircase with a live creaking step, Sam's room full of notes that can fall, writing arms, orbs, props). Sheet: `townforgets.html` 0-6.
  Order: `audio/town_voice.sh`, `audio/forgets_timing.py`, motion sheets, slow-motion flicker test, `render/forgets_parts.sh`, `audio/forgets_audio.py`. Cover: `EXTRA=cover=1 EP=forgets ... stills 27.5`.
- **No flicker (the viewer: "the last episode had too much z fight")**. Every new film: `export const MSAA = 0, SS = 2, LOG = false` and `setInk(5, 4.2, 0.003)`. What the flicker really was: thin ink lines
  averaged in raw light (broke up and crawled), the logarithmic depth (switches edge smoothing off where shapes cross), ink hulls lying right on a wall, far street lines too sharp. The picture is now drawn at double
  size and averaged down, the hull sits a little behind its shape (`uBias`, `inkBack` for hair) and far lines fade. **Things that lie flat on a wall (notes, posters, labels, stair treads) get no ink hull: draw the border in the texture.**
  Test before the render: a clip at 3000 fps (`EP=x W=1080 H=1920 node render/render.mjs video 3000 t t+0.004 slow/x.mp4`, 12 frames) and `python render/slow_flicker.py clip.mp4`: patches that go A-B-A
  are flicker, magenta in the heatmap. Still or slow shots must be under ~1 (video 2 had 10); 2 to 8 is normal only where thin things really move fast (falling paper, a run).
- The second half of the flicker is **strobing**: thin street lines jump several pixels a frame when the camera moves. Slow the camera (4 degrees and 10 % distance a shot in front of the street), blur the
  background (`ap` 0.3 to 0.45), and render street shots, runs and pull-backs with **`BLUR=3`** (`render.mjs video`: each frame averages 3 moments, 3x the render time; `render/forgets_blur.sh`).
  Next time put BLUR=3 on the notes room and the portrait shots too. `render.mjs` cuts are not always key frames: join different parts with one `concat` filter pass at crf 15.
- Traps: things on the room's walls use `abs0`, not the shot's frame; a camera above a stair looks down at least 40 degrees or the steps hide everybody; a text line on a wall needs the whole width
  (dist ~3.5 for 1.35 m at fov 40); steam balls and near specks cover faces; two heads in a hug need 0.5 m between the bodies.

- Fourth video: **The Town With No Lies** (`script/town/lies/`, `EP=lies`, `film/js/eplies/shots.js`, 80 shots, 95.5 s): every lie adds a room to your house; Dad's "I'm fine" sends the roof into the clouds; the truth takes the rooms off again.
  A happy ending. Cast: `ollie` (10, sandy hair, green striped), `papa`, `mama`, `bea` (cream on her face: `P.cream`), `nan`, `mayor`, `boss`, a sausage dog. Places `film/js/town/lies.js` (the house that grows `makeHouse().at({n, bend, chim, slide, sq})`, one-room den, endless hall,
  park, office, castle, dog house). Sheet: `townlies.html` 0-10. The viewer asked for "better acting, more scenes, more places, better retention, something new" and for every episode to improve on the one before.
- **Acting engine `film/js/town/act.js` (use it for every new film):** `perform(Q, ctx, x, z, keys, o)`: keys `[time, {face, look, head, hand, lean, hip, x, z, ry...}]`; each change winds up, overshoots and settles, eyes first, hands last; moving x / z walks by itself;
  `talk: [[from, to]]` moves the lips on the real loudness of the voice (`ENV` in `timing.js`); `hits` squash. Two or three keys in every shot, never one pose with a moving camera. Expressions: `FP`.
- **Retention rules of this film:** something changes in the first 0.3 s, a shot is 1.2 s on average, a new place every 6 to 8 s, a small secret for a second look (the dog's sausages), and **the last picture is the first picture** (same camera, light, birds), so the Short loops without a visible seam.
- Dust clouds go beside the thing that pops up, never in front of it. New set names must be added to `NEAR` or the picture is black. A canvas mouth needs its own `Path2D`, or the outline is drawn round the teeth.
  Order: `audio/lies_timing.py`, `render.mjs shots > build/eplies/shots.txt`, a 270x480 draft at 10 fps (1.5 min) read as a sheet of 5 pictures a second, `render/slow_flicker.py`, `render/lies_parts.sh` (BLUR=3 for the whole film), `audio/lies_audio.py`. Cover: `EXTRA=cover=1 EP=lies ... stills 2`.
  `BLUR=3` used to mix two shots in the one frame that holds a cut: `render.mjs` now shows only the new shot there. A camera tremble in a quiet talking shot reads as flicker: use `sf: 0.3` (slow) in `cam`, fast shake only in action.
  Full render with BLUR=3: about 80 min in 3 parts. Single bad frames or shots can be re-rendered and swapped in (decode, replace, encode once at crf 15).

- Fifth video: **The Floor Is Lava** (`script/town/lava/`, `EP=lava`, `film/js/eplava/shots.js`, 92 shots, 96 s): at noon the street is lava, everybody lives on the furniture; the new girl stands in the road and eats a sandwich; "it's just a floor";
  the rule book is written in crayon (Rule 2: no sisters); Miss Penny, 106: "I was bored". Then they miss it, and everybody jumps for fun. Cast: `kit` (9, goggles, orange vest), `wren` (afro, yellow), `gramps`, `penny`, `pen6`, `sis`, `maa`, `paa`, `mayor2`, `cook`, and older heroes in the crowd (Theo, Bea).
  The viewer asked to "improve something you see bad in the last episode": video 4 had one yellow room, much standing talk, heads that looked alike and small crowds. So: action in every shot (climb, throw, leap, run), 12 people in one picture, new head shapes (`hs`, `big`, hair `quiff`, `afro`, `tufts` in `people.js`).
  **Second look:** Miss Penny sits in the street with her feet IN the lava in every early shot, smiling, the only one who never climbs. The last picture is the first one (everybody in the air), so the Short loops.
  Places and props `film/js/town/lava.js`: `buildSquare` + `makeTower` (live clock `set(minutes from noon)`, bell `swing`), `makeLava().at({front, holes: [[x, z, r]]})` (flows in, opens round somebody's feet), `makeLavaBubbles`, `makeEmbers`, `buildHomeL`, `buildRoad` + `makeBus`, `buildVault`, `makeRuleBook().turn(0..1)`. Sheet: `townlava.html` 0-8.
  Traps: a background secret must be checked in the real frames (Penny first sat outside every picture); two hands that "hold" need the bodies 0.6 m apart; two end faces of the same width (roof and gutter, 5.05 m) fight: make one longer; the old street has its own far clock tower, so call `tower()` in every shot of the square; embers fade near the camera.
  Order: `audio/lava_timing.py`, `render.mjs shots > build/eplava/shots.txt`, draft, flicker test, `render/lava_parts.sh` (BLUR=3), `audio/lava_audio.py`. Cover: `EXTRA=cover=1 EP=lava ... stills 2`.

- Sixth video: **Tomorrow's Newspaper** (`script/town/paper/`, `EP=paper`, `film/js/eppaper/shots.js`, 97 shots, 118.8 s; the viewer asked for 2 minutes): the paper tells what happens tomorrow and is never wrong; Milo is on the front page ("Boy saves town",
  it doesn't say from what); he saves nobody, the next paper is empty, the town stops; up in the tower sits one tired old man: "I just make it up, and everybody does it." "I was asking for help." Milo writes "The baker will dance." At 30 he still writes it, and every page starts with "In this town,": the first picture.
  Cast in `people.js`: `milo` (ginger bowl cut, round glasses, purple), `milo30`, `pops`, `ivy`, `inky` (the writer), `bather`, `postswim`. Places `film/js/town/paper.js`: `buildPlaza` (round square, newspaper tower, bank, bakery, fountain), `buildStop`, `buildShaft` (spiral stairs, `SP`), `buildLoft`, `buildClipWall`, `buildSchool`, `makeCatTree`,
  `pageMat(front|wet|swim|cow|love|dance|multi|blank)`, `makeDeskPage().at(k, lines, size)` (ink that writes itself, `.tip` = the pen). Sheet: `townpaper.html` 0-11.
  **Second look:** the writer stands in the tower window in the early shots; the flying cow wears a sling, and the replay shows the whole town pulling the rope.
  **What it fixed from video 5:** street strobing (the camera nearly stands still over the square), wordless moments, faces filmed from more than one side in the talking scene, the same tower not in every background (`RO(ry)` turns the shot).
  Order: `audio/paper_timing.py`, `render.mjs shots > build/eppaper/shots.txt`, 270x480 draft at 10 fps in 3 parts (2 min), `render/slow_flicker.py`, `render/paper_parts.sh` (BLUR=3), `audio/paper_audio.py`. Cover: `EXTRA=cover=1 EP=paper ... stills 5`.
  Traps: a one-pixel ink edge crawls when the camera follows (stairs: ink 1.6, not 0.6); fonts drawn in a canvas must be loaded in `buildWorld` first; room walls get `castShadow` false; hits on single words (drums under "Boy saves town") must stay 8 dB under the voice.

- Seventh video: **The Shared Dream** (`script/town/dream/`, `EP=dream`, `film/js/epdream/shots.js`, 65 shots, 90.7 s): everybody has the same dream with a girl nobody knows; she asks "Is it morning yet?" by a yellow door; the door is on our street; it is HER dream (Lily, asleep for a year, the new kid nobody
  ever knocked for); the whole town runs to the hospital in pajamas; "this time, I said yes". A new boy moves in, everybody knocks: "What's it like here?" "And I said," runs into the first line, "In this town, everybody has the same dream", so the Short loops in the middle of a sentence.
  **Numbers from YouTube Studio (Dec 24 2026):** "your shadow disappears on the day you die" 83 % stayed to watch, 1:18 average view of 1:39, 15.2K views in 26 h; "The Last Words" 62 % stayed, 0:50. The shadow film opens on ONE man, ONE impossible thing, one unbroken 2.3 s shot, danger and a big face by second 3;
  The Last Words opened on small people in a wide street with tiny numbers. **Hook rule for every next film: one big simple picture, one impossible thing, one unbroken shot that already moves in frame 1, a face and a mystery by second 3.**
  **Second look:** the yellow door and her red ball are in the real street from his first search on. Dream = pink and violet, floating; the real town = normal daylight.
  Cast in `people.js`: `bo`, `mam`, `lily`, `opa`, `nico`, pajama versions of the old crowd (`PJ()`), `mayorU`. Places `film/js/town/dream.js`: `buildDream`, `buildRoofs` (night town from above), `makeBedD`, `makeWhale`, `makeHen().at()`, `makeDoorY().at(angle, glow)`, `buildStreetY`, `buildBreakfast`, `buildWard` + `makeCurtains`, `buildInside`, `makeMini`. Sheet: `towndream.html` 0-13.
  Order: `audio/dream_timing.py`, `render.mjs shots > build/epdream/shots.txt`, draft, flicker test, `render/dream_parts.sh` (BLUR=3), `audio/dream_audio.py`. Cover: `EXTRA=cover=1 EP=dream ... stills 21.9`.
  Traps: import paper.js, lies.js, forget.js before dream.js (moods); a door that opens inward goes through whoever stands behind it: he steps up after it is open; a sound hit on a whispered line ("on our street") must wait until the last word is over (check voice against bed word by word, at least 6 dB).
  **Check the finished film for one-frame flashes** (found after the full render): shrink it to 36x64 and look for blocks that go A-B-A over 1 to 3 frames. Two causes, both fixed at the source: the ink line of a very long box (the 160 m kerb) jumped in front of the road when a corner
  sat level with the camera (`toon3d.js`: no depth shift under w 0.25), and a ground made of one huge quad lost its light or shadow for a frame (`flat()` in `world2.js` now cuts it into 6 m tiles). To see which shots a shader fix touches, render the film at 270x480 before and after (1 min each) and compare.

- **Retention graph of the shadow video (Dec 25 2026):** starts at ~137 % (replays), 96 % by second 9, then a slow fall to ~63 %; the last 3 s drop to 48 %. So: the rule and a SECOND surprise inside the first 9 s, and no line that sounds like an ending before the loop.
- Eighth video: **Don't Look Up** (`script/town/up/`, `EP=up`, `film/js/epup/shots.js`, 73 shots, 93.9 s): nobody may look up; Pim lets go of his balloon, looks, and something looks back. The sun goes click, it rains soap, the thunder snores; the sky has a handle: the town lives in a box under a giant girl's bed,
  because "my mom said no pets". Her mom comes, the whole town plays toys, she smiles: "but you have to feed them". "What's above you?" She looks at her shoes. "And she said," runs into the first line, and a shadow slides over HER.
  Cast in `people.js`: `pim` (yellow beanie `P.beanie`, crimson overalls), `pimma`, `dot0` / `dot` (the girl, by day / teal star pajamas), `dotma`. Places `film/js/town/box.js`: `buildTown` (matches for lamps, dice, buttons, thimbles, taped torn sky; `.at({eye, lidk, look, pup, open})`), `buildRoom` (her room), `makeMini` (the same town
  small), `makeEye`, `makeBirdW` (walking birds). Sheet: `townbox.html` 0-10. A giant = the same figure in a group scaled 46 (`GA()`, `groom()`); `INK.uBig = 1` keeps her ink lines on far things.
  **Doors (the viewer: "another door in he passes, that z fight"): a house whose door opens is built with `house2(..., {open: 1})`** (a real hole in the wall, a lit hall behind it) and the live leaf `makeLeaf().at(angle)`; never open a leaf in front of a painted door. Frames around a hole must stand 2 cm INTO it: a frame edge exactly on the wall's edge shimmered.
  Order: `audio/up_timing.py`, `render.mjs shots > build/epup/shots.txt`, stills of 4 moments a shot, flicker test on every shot, `render/up_parts.sh`, `audio/up_audio.py`. Cover: `EXTRA=cover=1 EP=up ... stills 5`.
  **Motion blur: `BLUR=4 SHUT=0.6`** (4 moments close together): `BLUR=3` alone spreads them over the whole frame, and fast hands show as three separate ghosts.
  **Render time:** 3 parts at BLUR=4 take about 2 h 10 min and a background command is stopped after 2 h: cut the film into pieces of about 300 frames at shot starts (3 at a time, one command per hour of work).
  A killed part has no index, but its frames are there: read the length-prefixed units after `mdat`, put the SPS / PPS of a finished part in front, and the `.h264` decodes (`render/salvage.py`); only the rest is rendered again.
  Traps: the open lid of the box blocks cameras behind it (lay it beside the box: `off`); frame a giant's FACE by lowering her (`y` -0.3 to -0.5), not by raising the camera into the lid; walkers near the picture's edge fall outside a vertical frame (keep |x| under ~1.4 at 3 m); a boom goes after the last word of its line.

- **Shadow video, later numbers (Dec 25 2026):** 15.5K views, 83.1 % stayed, 80 % average viewed, but only about 1 % likes: the reach stops when nobody reacts. Every next film needs one moment that people take a side on, and a pinned comment that is a real question.
- Ninth video: **The Late Mirror** (`script/town/mirror/`, `EP=mirror`, `film/js/epmirror/shots.js`, 74 shots, 87 s): your reflection is always one second late; one morning Remy's moves first, scared, and saves him (cake, soup, piano), and gets paler every time. On the frozen lake it stops him before the ice breaks, waves goodbye
  and is gone. Dad has no reflection ("it's shy"): his did it on the same lake. Next morning Dad stands behind the empty frame in Remy's duck pajamas and copies him, one second late. At thirty Remy waves at the empty mirror. "And one second later," runs into the first line: same camera, and somebody waves back.
  **Voice: free Chatterbox voice 3** (the viewer's choice from 10 samples: ref `narrator`, exaggeration 0.7, cfg 0.35), then 1.25x with the pitch rising. `audio/mirror_say.py <part> <parts> <takes> [ids]` records, `audio/mirror_timing.py` listens to every take (words, pitch, speed), picks the best and writes `timing.js`; `picks.json` overrules it.
  Credit line in the description: "Voices built from LibriTTS-R (CC BY 4.0), based on LibriVox recordings."
  **How a reflection is made (no render target):** `refl(id, x, z, keys, {late, sc, a})` in `shots.js`: a second figure with the same keys, `late` seconds behind, in a group scaled -1 across the glass (`[1,1,-1]` mirror, `[1,1,-0.2]` shop window, `[1,-1,1]` ice); the room behind the glass is a real mirrored room. `ghost()` + `fade(a)` in `mirror.js` make it see-through with a
  depth pre-pass, so no inner parts show. Alpha under 0.5 at night is nearly invisible: 0.52 to 0.58 reads. Sound does the same: every music note comes back one second later, the echo is gone after the goodbye, and Dad's echo is a small tuba.
  **The viewer added their own music to this one** ("remove the music in the background, I'll add it"): `NOMUSIC=1 audio/mirror_audio.py` writes `mix_nomusic.wav` (voice, effects, air), muxed with `-c:v copy` to `output/Town_Late_Mirror_no_music.mp4`.
  Places `film/js/town/mirror.js`: `buildBathM().at({closet, rev, cut})`, `makeBay` (bakery window), `buildCanteen`, `makeSpoonBig`, `makeWC`, `buildBusIn().at({hole, flat})`, `makePiano`, `buildLakeM({late})`, `makeBreak().at(u)`. Sheet: `townmirror.html` 0-11. A hero seen from behind needs hair down the neck (`nape: 1` in `people.js`), or he looks bald.
  Traps: a mirror picture shows the boy at the frame's edge: keep him within x 0.1 to 0.3 or his back falls outside a vertical frame; a figure under the ice reads only from above, lying flat (`flatK`), head to the top of the picture; two voice jobs (4.7 GB each) leave room for two renders, not three.

- **"Don't Look Up" is the series' best Short (27K views, Dec 27 2026; shadow 15K, 100 words 5.8K, same dream about 1K).** Studied from the mp4 (no retention graph seen, so why it won is a reading, not a measurement). The pattern for the next Shorts:
  rule as a ban everybody understands, said by 2.2 s ("nobody is allowed to..."); second surprise at 2.7 s ("something huge walks over us", the shadow passes on screen); the hero breaks the ban at 10 s, the monster picture (one giant eye) at 11 s, 3 words; three quick asks for help, each ending in a joke (13-21 s);
  three odd clues in one rhythm (24-30 s); the answer at 37 s, and it explains every clue; a new danger at 59 s with the town freezing (no words needed); a warm yes at 77 s; a new question at 87 s that is never answered and runs into the first line. 32 short sentences, 3 words a second, a new shot every 1.3 s, no gap over 1.2 s.
  To do better: the explaining stretch (44-53 s) and "Best day of my life" (83 s, sounds like an end) are the places to tighten; give people a side to take in the comments.

- **The viewer picks the idea and hears the voices first** ("chill ... the ideas I am gonna choose"): a new film starts with ideas and samples, never with a finished script. Next: a 7-minute long-form "In this town" film (16:9).
- **Free voices with emotion tags:** Chatterbox Turbo (`ResembleAI/chatterbox-turbo`, `chatterbox.tts_turbo`) understands `[whispering] [gasp] [laugh] [sigh] [crying] [happy] [fear] [angry] [surprised] [sarcastic] [dramatic]`.
  `audio/emotion_say.py turbo|old <voices>` records the test lines, `audio/emotion_join.py kind:voice ...` checks the words and joins them at 1.25x. Samples `output/samples/Emotion_Voice_01..08.mp3`:
  1 old narrator, 2 turbo narrator, 3 old teller, 4 turbo teller, 5 turbo host, 6 turbo captain, 7 turbo mate (woman), 8 turbo bosun.
  **Picked for the long film: voice 01 (old model, ref `narrator`, exaggeration per emotion) at 1.10x with the pitch rising** (`asetrate` x1.10; sample `Emotion_Voice_01_110.mp3`), not 1.25x. The long idea must carry a whole story (beginning, middle, end), not one gag.

- **First long "In this town" film: The Last Stop** (`script/town/laststop/`, `EP=laststop`, `film/js/eplaststop/shots.js`, 231 shots, 7:14, 1920x1080 at 24 fps): a midnight bus from which nobody comes back; Max, 11, told his brother Leo, 8, to go away, and Leo did.
  Four stops: everybody must smile (the clown stays), children in charge (the man with the briefcase stays), always yesterday (the old lady stays, gives him her second ticket), everything falls up (the driver catches him: one green sock). The last stop is home, sixty years late; the driver is Leo. One ticket left: Tuesday, midnight.
  The three clues are fair: the driver knows his name, the green sock, the hand-written TUESDAY MIDNIGHT. Every passenger finds what he was missing at a stop. The end keeps one open question (who waves back?), last word to black 1.3 s.
  Voice: free Chatterbox voice 01 at 1.10x with the pitch rising. `audio/laststop_say.py <part> <parts> <takes> [ids]`, then `audio/laststop_timing.py` listens to all takes and picks. Two or three takes a line, then up to 10 only for the lines more than 3 semitones off.
  Places and people `film/js/town/laststop.js` (the bus with open sides and live doors, `SQS / KID / YB` squares, floating houses, clock tunnel, arm with ink). Sheet `townstop.html`.
  Order: say, timing, `render.mjs shots > build/eplaststop/shots.txt`, 480x270 draft at 10 fps in 3 parts (6 min), flicker test, `audio/laststop_audio.py` (`NOMUSIC=1` for the version without music), `render/laststop_parts.sh plan`, `render/laststop_parts.sh` (about 5 h, `STOP=5700` per background command), `render/laststop_cover.py`, `render/laststop_yt.py`.
  **Flicker test for a whole film:** `render.mjs flick <times>` (5 pictures 1/3000 s apart at each time) and `render/flick.py <dir> <sheet>` give one number per shot and the 12 worst with the spot in magenta. At most 30 times per browser, or it runs out of memory. It found two real faults: door leaves in the same plane as the door posts, and two boxes sharing one underside (seen only because the house floats).
  **Render budget:** fast shots `BLUR=4 SHUT=0.6`, quiet ones `BLUR=2 SHUT=0.36` (the moments inside a frame stay equally close): 26,000 pictures instead of 52,000 (30 fps, BLUR 4).
  Traps: cut points set from the END of a line move when the real voice comes: after the final timing list every shot under 0.65 s. A sign, lamp or bus front between camera and actor: `near: <m>` in the shot's result cuts it off. The mix holds everything 7 dB under each spoken word by itself (`laststop_audio.py`, last lines); reuse that.

- Tenth video: **Count to Ten** (`script/town/ten/`, `EP=ten`, `film/js/epten/shots.js`, 82 shots, 97 s; the viewer's voice: ElevenLabs Adam at 1.25x with the pitch rising): nobody may count to ten; at nine everybody hides, even the clock skips it; Fox (9, fox pajamas) counts his steps, and behind the
  forest something stands up: "Ready or not, here I come." The teacher is under her desk, the police in a trash can, Grandpa is a bush. Crooked roofs, trees with fingerprints, an eye under the bed. The sky bends down (it is his shirt): a giant who has been playing hide and seek for seventy years, because the other kids went home
  for dinner and nobody told him. "Tell him." "Don't you dare." He finds everybody but the girl who started the game; his tears flood the streets; Grandma opens her door, puts on her red shoes: "You never looked behind you." Every Sunday they play. Last night he counted for him, and in the dark somebody counted along.
  **The twist is in frame 1:** her cottage with the red door stands on the giant's BACK (`cot` in `GI`); in the early shots it looks like a house on a hill. Red belongs only to her shoes and her door. **A side to take:** tell him the game is over, or keep playing?
  **Sound idea:** one to nine climb a scale, ten is home (`CNT` in `audio/ten_audio.py`): cut off in the first shot, heard once, never again; the film ends on nine. The tune is the call of every hide and seek (so mi la so mi).
  **New shared tools:** `audio/town_kit.py` (all sound helpers and `master()`: 7 dB under every word, no hit louder than the voice; a film's own script only holds its scenes) and `render/pieces.sh` (plan, render, redo, join for any film: `EP=ten QUIET='door2|last' render/pieces.sh plan`).
  Places and props `film/js/town/ten.js`: `buildTen({night})`, `makeCottage` (real doorway), `makeClockT` (no 10 on the dial), `makeGiantS`, `makeGHand` (big hand in front of the lens, `tipAt`), `buildWoods().at(0..3)` (four seasons), `buildField({night, old})`, `makeTiny` (the very small tree), `buildLift` (a house that comes off its floor), `buildFlue`, `makeMoonBig`.
  Order: `audio/ten_timing.py`, `render.mjs shots > build/epten/shots.txt`, draft, `render.mjs flick` + `render/flick.py`, `audio/ten_audio.py`, `render/pieces.sh plan / render / join`. Cover: `EXTRA=cover=1 EP=ten ... stills 1`.
  Traps: a giant behind small people: keep the yaw of the camera nearly still, or the people in front swing out of the picture; two holes of the same size behind each other (wall and door frame) shimmer all the way round: make the front one 3 cm smaller; corner stones on a wall get a painted border, no ink; a caption never starts before the voice.
  **Watch every frame before the full render** (the viewer: "check every frame, what you don't like, change it"): draft of all frames at 270x480 / 30 fps (about 10 min in 4 parts), contact sheets, and `python3 render/jumps.py ten a.mp4:0 b.mp4:24.866667 -s sheet.png` (every frame inside each shot: pops, odd first or last
  frames, dark frames, shots that stand still; 11 s for the film). What it found here: captions on faces in crowd shots (tip the camera 1 to 3 degrees so the crowd stands higher), hands "over the eyes" that covered the forehead (`seek()`: 0.42 arm lengths up, palms in, closed fingers `fing(G, s, [1,1,1,1,1], 0.35)`, eyes shut and
  `wide: 0.6` or lashes stick out), a boy upside down whose fringe looked like teeth (`fringe(Q, 0)` hides it), arms stretched out to roofs that looked like a T-pose (hands on the knees: `knees(k)`), a foot sliding through its shoe (foot scale 0.7, from above, toes down), an eye that stood still for 0.7 s (a slow squint and two small looks).
  A piece must start 0.0002 s after its shot (`pieces.sh plan` does), or its first frame still shows the shot before.
  **From the check of all 2911 finished frames:** a hit, a shake or a count that jumps in one frame gives ghost pictures under motion blur: let it build up over 2 frames (`hits` in `act.js` and `cam` shake do now). A prop must touch the hand that holds it: side 1 is the hand on the RIGHT of the picture.
  A "shh" finger ends on the lips (up 0.25 to 0.27), cupped hands for a shout beside the mouth (`both(id, 0, 0.27, 0.62)`), open palms face the camera. Hands behind a big head stick out like ears: put them on the ground. A splash is blue drops in 3 sizes, no outlines (outlined pale balls look like marbles).

- Eleventh video: **Nobody Says Goodbye** (`script/town/bye/`, `EP=bye`, `film/js/epbye/shots.js`, 63 shots, 91.2 s): nobody may say goodbye, because then they are gone; so nobody ever goes home (the mayor's birthday party is forty years old, the plumber sleeps in his bed). Gus, 9 (reddish mop, mint coat, coral stripes,
  one blue and one yellow shoe) says "bye" to his bus driver. Teacher, police and plumber: tape, more tape, dinner. Clues: an empty chair at every table, doorbells with nobody there, Grandpa's two cups of tea. Behind a little blue door in a field: a waiting room with everybody who was ever sent away. "For somebody to say hello."
  The old lady stays: "Not from you." Two hundred kids turn around to wave, and Gus yells "see you tomorrow!". Grandpa says hello: "You're late." One man is left, with Gus's shoes: "And he said," runs into the first line. **Second look:** he sits next to the bus driver, behind his newspaper, in the same striped shirt, the first time we see the driver (at first only his elbow was in the picture: check a second look in the finished frames).
  **A side to take:** would you say hello to him?
  **Voice through vidIQ** (the viewer's choice): `vidiq_voiceover_generate`, Adam (`pNInz6obpgDQGcFmaJgB`), emotion tags in the script (`script/town/bye/adam_script.txt`), 28 credits for the whole script, then 1.25x with the pitch rising. Ask before every paid call.
  **Sound idea:** a goodbye is a tune that stops on the ti, a hello is the missing do (`ASK` / `ANS` in `audio/bye_audio.py`); the clock in the waiting room ticks and never tocks; the film ends on the ti.
  Places and props `film/js/town/bye.js`: `buildWait().at({door, crowd, from, face, turn})` (the endless waiting room), `buildParty`, `buildYard().at({bell, turn, wave, hop, face})` (200 instanced kids), `buildPorch({night})`, `makeDoorB`, `makeMail(540).at(u)` (forty years of mail), `makePoof` (the "gone" pop), `makeWraps`, `makeStrip`, `makeBunk`. Sheet: `townbye.html` 0-9.
  Order: `audio/bye_timing.py`, `render.mjs shots > build/epbye/shots.txt`, stills of 4 moments a shot, draft, `render/jumps.py`, `render.mjs flick` twice (middle and end of each shot), `audio/bye_audio.py`, `render/pieces.sh plan / render / join`. Cover: `EXTRA=cover=1 EP=bye ... stills 1`.
  Traps: `handW` jumps at once from key to key: for a hand that travels, compute its place from `u` in the first key; somebody who vanishes needs the cloud 2 frames BEFORE he goes, or he is simply missing for a frame; `house2` already has its own doorstep (a second one of the same height flickers); no goggles or tall hair under a falling hat;
  hands on the mouth: 0.2 arm lengths across, not 0.31 (they crossed over and the sleeves covered the face); whoever has gone may not stand in a later crowd until he is brought back (check every extra).

## Granny & Biscuit (long form, Dec 2026)
- **This series is posted on the viewer's other channel, "Event Horizon"**, not on Lost Legends: never say "This is
  Lost Legends" in it (Ep17's cold open ends "That's the legend. But every legend has a true story."); channel art:
  `NAME='EVENT HORIZON' python3 render/channel_art.py ... output/Event_Horizon_Channel`.
- The viewer wanted a recurring character in every video: **Biscuit**, Granny's orange tabby cat with 9 lives
  (`film/js/ep17/cat.js`, cel-shaded like Granny: canvas face with names grumpy/scared/shock/dizzy/angry/happy/smug/
  want/sleep, pose params sit/crouch/run/flat/fluff/toast/frozen/dizzy). Granny (`epgranny/granny.js`) never
  speaks; the channel narrator tells it. First episode: Ep17 "Granny Took Her Cat to the Most Dangerous Places on
  Earth" (7.5 min, 1920x1080, `film/js/ep17/`, `audio/ep17_*.py`): volcano, Everest, Mariana Trench, Death Valley,
  Bermuda Triangle, then the true story of the nine lives. He ends with 1 life left: the next episode goes on from it.
- **No timers on screen** (the viewer: "not all with those timers"). The only HUD is Biscuit's row of 9 hearts
  (post.js `heart` layer), shown only when it matters: the promise in the cold open, around each lost life (the
  rightmost heart pops and goes grey, a little ghost cat floats up, the same "wah-wah" cue every time), "one life
  left", and the end. Captions stay (1-3 words, yellow hot words).
- **Camera**: every shot uses the move library `cm()` in `film/js/ep17/shots.js` (orbit a target with yaw/pitch/
  distance pairs that ease from start to end: push-ins, pull-back reveals, cranes with `tg2`, top-down spirals, `punch`
  snap zooms, `pos` for fixed cameras, `floor` to stay above the ground, `fx` speed lines). Keep the moves eased and
  consistent ("zoom in, zoom out"); no random cuts.
- Raycasts against a set on the first frame need `scene.updateMatrixWorld(true)` after building (Ep17's slope put
  everything 22 m too high in each fresh render part). Ink outlines are BackSide hulls: a camera inside a mesh sees black.
- Thumbnails: the viewer did not like the Ep6-style frame (Biscuit in his ice cube, 9 LIVES / GRANNY USED 8) and asked
  for the reference channel's style (OneLuckyBloke): the calm hero big in the middle, smug, drink in hand, looking at us,
  total chaos around, two short lines in Luckiest Guy, white on top and yellow at the bottom ("SHIP SINKS. / HE'S
  FINE."). Ep17: `?thumb=v` (Granny in the volcano, burning rocks raining, Biscuit leaping) + `render/ep17_thumb.py v`:
  8 LIVES GONE. / SHE'S FINE.
- **Ep18 "Granny Took Her Cat Back in Time"** (4 min, `film/js/ep18/`, `audio/ep18_*.py`): goes on from Ep17 (1 life
  left) and gives Biscuit all 9 back in Egypt. Time-jump grammar, the same every time: the button close-up (the box on
  the front of the right armrest, MOON inside, TIME outside, names on its front), a push into the glowing portal, the
  time tunnel, a soft 0.16 s white flash in, then a pull-back reveal of the new world, one sound cue (`jump_cue`). The
  viewer asked for zoom in / zoom out moves "but not so much that I throw up": eased moves only, gentle shake.
  Thumbnail, a new SPLIT-SCREEN style (`render/ep18_thumb.py`): cause left (the circled TIME button), effect right (the
  T-rex over Biscuit), a white lightning split, WRONG / BUTTON. on the left half only.
  A 360 style reel: `EXTRA=spin=1 ... render.mjs video 24 0 23.5 spin.mp4` (one turn around them, crane to the T-rex).
- Channel art (`?thumb=s`, `render/channel_art.py`): banner 2560x1440 (Granny + Biscuit in the sky, EVENT HORIZON /
  GRANNY IS ALWAYS FINE., all inside the 1546x423 safe area) and an 800x800 profile picture (smug Granny with tea,
  Biscuit peeking over the chair): `output/Event_Horizon_Channel_*`.

## Lost Legends channel plan (Dec 2026, the viewer said "go")
- Lost Legends = the true stories behind famous legends, with the Kestrel crew; no Granny, no celebrity crossovers.
  Channel art: `output/Lost_Legends_Channel_*` (the crew on the Kestrel's deck, LOST LEGENDS / EVERY LEGEND HAS /
  A TRUE STORY., profile picture Finn waving); commands in `render/channel_art.py`.
- Every long episode gets 3 Shorts cut from it (no new voice): segments in `script/epN/shorts/*_segs.json`
  (one per shot, `zoom` = share of the 16:9 width shown, ~0.40-0.52 for close-ups; `shift` NEGATIVE moves the
  content RIGHT; snap every cut to the first frame of its shot, `ceil((t + 0.0051) * 24) / 24`, because shots.txt
  rounds to 0.01 s and a frame of the previous shot slips in), rendered with
  `VERT=1 EP=N W=1080 H=1920 node render/render.mjs cut <segs> <clean.mp4>`, then captions + sound with
  `WORDS_JSON=build/epN/short/words.json EP=N python3 render/make_short.py <segs> <clean.mp4> <out.mp4>` (one at a
  time: it shares build/epN/short), covers in `render/short_covers.py`. A 2D fact picture shows whole (zoom 0.9).
  Ep16: no north / ghost fire / ghost ship (`output/Lost_Legends_Episode_016_short*`).

## Git
Develop on the session branch given in the task; commit with the attribution lines the session specifies.
