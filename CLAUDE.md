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
- Something held by two figures (the green hand on Finn's wrist): draw the second hand in the first figure's `post`, at `Q.handPoint(arm)`;
  with `dir: -1` the x of that point is mirrored.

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

## "In this town..." story Shorts (Dec 2026, from a reference Short the viewer sent)
- The viewer sent a 2:14 vertical story ("In this town, everyone has a guardian angel", Roblox-like block figures, one narrator)
  and said "study this as much as possible, give me ideas, then do the short better than this". What works in it: a strange RULE in
  the first 2 seconds, clues hidden as normal moments, a twist that replays every clue, one last hit after the ending. What ours
  beats: danger from the first line, real acting, light that tells the time of day, and **the clue is on screen the whole time**
  (nobody says it), so people watch it again. Ignore the TikTok end card and watermark of such downloads.
- First one: **"One Shadow"** ("In this town, your shadow disappears on the day you die"; `film/js/epshadow/`, `EP=shadow`,
  `script/epshadow/`, `audio/epshadow_*.py`, output `In_This_Town_Short_001_One_Shadow*`). Ideas offered for the next ones: The
  Candle, The Last Call, The Empty Chair.
- Look: cel-shaded 3D with ink outlines (`epgranny/toon3d.js`), a whole town (`world.js`: `buildTown`, `buildBridge`, `MOODS` from dawn
  to dusk), figures with IK and canvas faces (`kids.js`: `LOOKS`, `makePerson`, `makeShade` = an invisible figure that only throws a
  shadow, `P.shade(false)` = a figure without one), shots timed on words (`shots.js`: `S`, `E`, `Wd`), captions of 1-3 words drawn in
  the film. 1080x1920 at 30 fps. Only the channel narrator speaks.
- A story shadow must read as a person: sun almost behind the figure and 19-31 degrees high, the figure turned to face along the shadow,
  the camera high (pitch 45-70), arms held away from the body. From the side it is a blob. Lamps and trees near it must not throw one.
- `"beat": {"7": 0.75}` on a line in `narration.json` = 0.75 s of silence in all before word 7 (`epshadow_timing.py` fills up the
  quietest spot): a crash gets its own moment instead of being ducked under the words. Hits sit in those gaps (`TC`, `TP`, `TD` in shots.js and
  in the soundtrack: change both).
- Test tools: `render/shadow_look.sh <name> <cols> t1 t2 ...` (stills, stops at a syntax error instead of hanging) and
  `render/shadow_move.sh <name> <cols> from to` (5 frames a second on a sheet). Not while `voicebank.py say` runs: previews made the
  voices 6 times slower. `EXTRA=cover=1` renders the cover ("2 KIDS. 1 SHADOW."), `EXTRA=nocap=1` the film without captions.
- `CANDS=4 voicebank.py say` (best of 4 instead of 6) keeps every check and saves a third of the time.
- **Voices 6 times faster:** start every `voicebank.py say` with `OMP_NUM_THREADS=2 MKL_NUM_THREADS=2 OPENBLAS_NUM_THREADS=2
  OMP_WAIT_POLICY=PASSIVE KMP_BLOCKTIME=0 THREADS=2` in front. Without it two jobs fight over the cores (1.1 s a step instead of
  0.16 s; a line took 3-4 minutes instead of 40 s a take). With it, small previews at `nice -n 19` can run at the same time.
- A line that never passes the take-against-take check (One Shadow: "You can have half of mine, he said.", 24 takes) passes sooner
  with its words in another order ("He said, you can have half of mine.") than with more rounds of the same text.

- **Version 2 (Dec 2026), what the viewer asked for after version 1** ("make the voice 1.25x faster change the audio pitch and the sound effects more
  and more volume so i can hear those and better animation and graphics check for z fight and animate more things in background"). Take all of
  it as the standard for the next "In this town..." Shorts:
  - *Voice*: `"speed": 1.25` in `narration.json`: one tape-style resample of the locked takes for the whole Short (faster and about 4 semitones
    higher: ~169 Hz, the reference sits at 176). Never per line, never rubberband; takes and voice report stay as they are. Only for these Shorts.
  - *Effects*: one for everything that moves, on their own track (`fx()` in `epshadow_audio.py`): `put()` brings each to the same peak, so gains
    compare (.10 far, .2 near, .35 important, 1.0 a hit). `under()` turns them down only while a word sounds; **`B.sidechain` ducks hardest in the
    pauses inside a line and made the piano crash quieter than the voice**. Check the level per second and the words (whisper) after each mix.
  - *Living background* (`life.js`, table `BG` in `shots.js`, one entry per shot): dog, pigeons that burst up, gulls, butterflies, postman on his
    bike, gran, girl with a balloon, boy, hot-air balloon, sailboat, fish, ducklings, fireflies, splashes, leaves, smoke, pinwheels, flags; wind in
    trees, grass and washing (`windy()` in `look.js`, ink line and shadow included). Everybody there HAS a shadow (`ext()` lays a flat one).
    Nothing of it near the shadow in the shots where the shadow tells the story.
  - *Look*: `figure()` (soft shade on skin, a sunlit edge), shade and nose line drawn on the face, blurred background in close-ups (`SOFT`),
    windows and lamps that light up at dusk (`NIGHT`), shutters and window boxes in real depth.
  - *Acting*: steps come from the metres walked (`step()`), so no foot slides; `jolt` = squash, stretch and a hop on a scare; three-step blinks, none
    in the first 0.35 s after a cut; hanging arms never freeze.
  - *Z-fighting*: `node render/shadow_zfight.mjs <part> <parts> <moments>` renders every shot three times with the camera moved by 0.03 mm and marks
    patches that change (`build/ep<EP>/zfight/`). Single ink-line pixels are normal; blocks of 48+ per cell are real (the truck's nose and body
    shared a plane; the lowest hair locks lay in the face).
  - *The hook*: his own shadow must be the only big thing on the ground: he walks, it peels off his feet and strolls away SIDEWAYS (legs readable),
    camera rising to 47 degrees, the caption not on top of it.

- **Version 3 (Dec 2026): Adam.** The viewer asked for "adam from eleven labs original adam and 1.25x speed change audio pitch but i need the voice
  with emotions". Actor `adam` (ElevenLabs voice pNInz6obpgDQGcFmaJgB, model `eleven_v4`) is the narrator of the "In this town..." Shorts; Lost Legends keeps its
  own narrator. The key is a network secret for api.elevenlabs.io (header `xi-api-key`), never in the repository or the chat.
  - `script/epshadow/adam.json`: the same words with a [direction] in front of each line; every scene is recorded in ONE request (the feeling runs on), then cut into
    lines by the letter times. `audio/elevenlabs_say.py plan | say 2 [scene] | pick [scene]`; `"voice_dir": "voice_adam"` in `narration.json` switches the film to it.
  - One set of voice settings for the Short; emotion comes from the directions. "crying", "desperate", "!" and CAPITALS together make him scream (300 Hz, 375 after the
    1.25x): write "low voice", "holding back tears", "trembling" and full stops, and keep every line under ~200 Hz but the one real shout.
  - Lines keep half of their own loudness (`lev`, -4..+2 dB): a whisper stays a whisper. The account allows 2 requests at once; about 2,200 characters per full round.
  - ElevenLabs says its Default voices end on 31 Dec 2026 (whether Adam is one is not confirmed): the chosen raw takes are kept in `script/epshadow/adam_takes/` (copy them to
    `build/epshadow/adam/`, then `pick`). Free-plan audio may
    not earn money: check the plan before a video goes out.

- **The six-part series 002-007 (The Knock 41 s; One Lie, Ten Seconds Early, The Last Call, The Candle, The Empty Chair 1:30 each, as the viewer asked).** Shared code: `film/js/town/`
  (`kit.js` acting, camera, captions, film; `rooms.js`, `street.js`, `winter.js`, `shore.js`, `supper.js`, `mirror.js`), `audio/town_audio.py`; one `EP=<name>` per story (`knock lie mirror call candle chair`).
  - *Voice*: Kokoro `am_adam` (the viewer picked it: free), 1.25x tape-style, mostly plain, feeling on a few lines only. `audio/kokoro_clean.py <ep>` records, `audio/town_pick.py <ep>` judges.
    **"Respect the dot"** (the viewer: "not: i told mom this and then we got out teacher why are you"): the engine ran straight through commas, so it must leave room at every mark, the murmur there is cut to
    true silence, and `"stop"` / `"comma"` in `narration.json` set the length (0.46 s / 0.2 s in the film; between two lines too). A take passes only if two listeners (whisper small + base) hear every word at 1.25x and
    every mark is a real silence. Four recorders with ONE thread each (`PART=0of4 ... THREADS=1 OMP_NUM_THREADS=1`) are 15 times faster than two with two threads.
  - *Arms* (the viewer: "the arm glitches"): the old elbow pole flipped when a hand went up to the face, and the hand spun when the forearm pointed up. Fixed in `kids.js` (`elbowDir`, `handTurn`: no blind spot in front of
    the body, turned with the chest; `outside`: no hand inside a head or chest) and in `kit.js` (`rehearse`: each frame is acted three frames back and ahead and averaged, so no limb leaps; `grab`: a hand that goes to a thing).
    **Always run `EP=<name> node render/arm_check.mjs` (10 s: every arm, hand, leg and head in every frame, by numbers) before a render and look at what it lists at 30 pictures a second (`FPS=30 render/town_move.sh`).**
    3-picture-a-second sheets do not show such glitches. After the render, watch the finished film twice (sheets of the whole film at 6 a second, then the listed spots frame by frame).
  - *Before a render*: arm check, `render/shadow_zfight.mjs` (`FROM=`/`TO=` in halves, blocks of 48+ px are real), the whole film in motion, the cover still. *After*: `render/town_finish.sh <ep> <name>`.
  - *Hands* (Dec 2026): hanging and lifted hands roll by themselves so the thumb leads (`handTurn` in `kids.js`; palms up looked like a waiter); a shot that sets `wrist` for a hand counts from the plain hand. `cross: { 1: k }` = crossed fingers,
    `point: { 1: k }` = one finger up (0 = a fist), the cuff stays on the arm. Long hair has no ears under it (they came through as a jagged spot). A hand on something to the LEFT of a figure is the left hand (1), or the arm runs across its own chest and only the shoulder ball shows.
    `EP=x node render/try_pose.mjs <second> '[json, json]'` draws one shot with several values (`window.TRY`) side by side. Things a hand must touch: read the "short" lines in `build/ep<EP>/arms.txt`.
  - *Stops*: 0.43 s at every full stop, 0.18 s at every comma; `audio/stop_check.py <ep>` measures them in the finished voice track, `audio/town_words.py <file>` lets a listener write down every word of the mix.
  - *Rendering while working*: render from a frozen copy of the project (tar without build/output/.git, `build` as a link), so the next film can be edited meanwhile; next to 3 render pieces only ONE other browser at a time. A finished film is watched whole, 6 pictures a second,
    then the doubtful moments large; mistakes are fixed by making only their pieces again (`rm c05.ok`, `render/town_render.sh`).
  - *Flicker*: a door frame, a panel and the end of a wall must not lie in one plane: make the frame a few millimetres prouder on every side.
  - *Memory*: one render piece takes about 3 GB: 3 pieces (`JOBS=3 render/town_render.sh <ep>`) plus one light job at most; 4 recorders plus 3 browsers got one killed.
  - **Story mistakes** (Dec 2026; the viewer: "check every video 2 times for these stupid mistakes"). Watch every film in motion at 5 pictures a second BEFORE the render, with these questions:
    - Does the picture show what the words say? ("his haircut" needs a boy with a silly cut, "she pointed" a finger seen from the side, "then the flowers" flowers, "all night" the night.) Then show who or what it is about only when the word comes.
    - Does anything move, float or stand up without a hand? A thing that is picked up is held from the first picture after a cut (`handW(P, 1)` + a small offset); a hand that cannot reach is listed as "short" by the arm check.
    - Never a fixed second in a shot (`t > 23.55`): the voice timing changes and the scene is over before it begins. Use `Wd('c3', 4)`. `grep -nE "= [0-9]{2}\.[0-9]" film/js/ep<EP>/shots.js` finds them.
    - A render piece starts fresh: every shot must place everything it shows. `EP=x node render/order_check.mjs` draws shots alone and after the others and lists differences. `EP=x node render/what_is.mjs <second> <x> <y>` tells what a strange thing in the picture is.
    - After a change of the voice: list all shots shorter than 0.5 s. A lathe profile runs from bottom to top, or only its dark outline shows.
    - Watch the finished film at 10 pictures a second: at 6 a hand going through a leg for 3 frames slips by (The Last Call, Dad's hand). `arm_check.mjs` lists hands inside the own leg (`leg`) and inside somebody else (`other`), and
      every `jump`: look at each of them at 30 a second, also the small ones. A thing that comes into the picture (the coin) needs the fingers around it from its first frame.
    - Hand in hand: the big hand goes in front (z +0.08 of the small one) with `wrist: [0.5, 1, 0]`, and travels in front of the leg.
    - Somebody under a blanket: `lie()` hides the legs and feet (`tucked`), knees came through it; hands lie on the chest or under it, never half in. Somebody who eats needs a spoon or fork that goes to the MOUTH (big heads: the mouth is low, a
      hand lifted "to the face" lands on the eye), the bowl rests on the hand, and the caption may not cover the mouth.
    - Faces must be free: `EP=x node render/eye_check.mjs` (a hand or the caption over the eyes) and `EP=x node render/front_check.mjs` (a thing or a person in front of eyes or mouth) take 20 seconds each and list the shots; look at every entry.
      They found a glass over an eye, a caption across a crying boy's eyes, and a shelf that cut a face in two (hair above, mouth below: lift the figure). The caption sits at 73.5% of the height: keep the eyes above 65%.
    - **The large look** is the second check of every film: `EP=x K=0.25,0.8 node render/big_look.mjs` before the render, `render/big_look.sh <ep> <mp4>` after it (one big still of every shot, 12 on a sheet, 20 s). Small sheets hid all of these: a fist in the soup and
      a spoon at the cheek, knees through a blanket, a head sunk in the pillow, a glass over an eye, a caption over the eyes, a shelf that cut a face in two, a scarf that hung beside its chair, a flame in front of a baby's face, a roof brace that
      ended in the air, a lamp so warm that green eyes turned brown. Questions for each picture: does everything rest on, hang from or stay in something? Is the face free? Same eye and hair colour as before?
    - The face fits the moment: `mouth: 'O'` and `'yell'` read as HAPPY (tongue, upturned corners, most of all on a bent head); fear and sorrow use `cry` / `wobble` / `grit`. (The Knock's last scene had a smiling boy pulled
      in by the false Mom; The Empty Chair a smiling "Where is he?".)
    - Nothing pops into the picture: `grep -n "visible = [^;]*[<>]" film/js/ep<EP>/shots.js` lists everything that appears in the middle of a shot. A thing to be picked up lies there from the first frame, the hand really reaches it (lean and
      step closer until the arm check no longer says "short"), then it follows `handW()`. A phone at the ear must follow the lean of the body. A thing that falls lands ON the ground, not in it.
    - An open tube (boots, jar, bucket) needs a lining 4 mm inside it (`ink: 0`): the ink of its far wall lies exactly in the wall and shows as a dark slit that comes and goes.
    - Eating: the spoon points from the hand to the soup or to the mouth (`S0.lookAt(dip.lerp(mouth, k))`, One Lie 'is my soup good'), the fist stays above the bowl. Small things in sand or grass are set 1-2 cm into it, or their late shadow makes them hover.
  - *Light*: faces must not whiten: lamps and candle glow low (`K.gf`), flakes near the lens hidden. Two flat ends in one plane fight (the shop window): make one 1 cm longer.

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
