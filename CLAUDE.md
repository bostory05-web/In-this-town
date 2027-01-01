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
- Captions are split by word lists in `film/js/ep22/caps.js` (`NAMES`, `PAIR`, `BIND`: never cut "Flying Dutchman" or "four hundred years"). Print every split and read it before the render.
- Finn's lines pass when they start with "Captain" or "Look, Captain" and say something lively (e9, e17, f6, d8, e7: first or second try); the same content without it failed 12 tries each, three rounds long.
  Give a line 5 tries, then change the words. `voicebank.py say` prints what the word check heard at every try: a good voice with one extra word ("like captain ...") means a stray sound at the start.
- Background jobs stop after 2 hours at the latest, and the part being rendered then is lost: parts of at most ~1000 frames. No extra voice checks while a take is being recorded (one try took 8 times longer).
- Length: 8:04. Pins (`"pin"`) before the last lines were recorded let the picture be finished while three lines were still missing; a line that came out longer got a smaller `hold` so that nothing after it moved.
- Posters (`film/js/ep22/poster.js`): DON'T TAKE IT! (the ghost captain holds out a letter "to: YOU") / HE TOOK IT! (Finn, half ghost).

## Ep23 "We Got a Letter From Atlantis" (Dec 2026): a bright, funny city under the sea
- Code: `film/js/ep23/` (city3 = the ring city in a hole in the sea, rooms3 = the hall and the tunnel, looks, props, act0..5), `audio/ep23_*.py`, `script/ep23/make.py` (writes `narration.json`).
  Day light and strong colours again. The king of Atlantis (`atking`, voice `host`) thinks that everything is fine; the clock is the rings of the city that go under one by one.
- The question ("who wrote the letter?") is answered in the last minute with something the film showed all along (same handwriting, same paper, the smell of fish).
- **Voices, faster**: one thread per job (`THREADS=1 OMP_NUM_THREADS=1`), `CANDS=1 MAXC=5`; a line that fails 5 tries is left out and the job goes on. When an actor's good takes keep
  failing the pair test (0.82-0.84) with a fine sim and pitch, one EARLY take is the odd one out: make a table of all pairs, set that take aside, and the "failed" ones pass. Do this before re-recording.
- After every edit of film code draw one small still and print page errors: an import error makes `render.mjs shots` hang without a word.
- `FRAMES=1 EP=N node render/render.mjs shots` prints the exact first frame of every shot: use it for `queue.txt` and for the splice plan (the printed seconds are rounded).
- Pin the line after every line that has no take yet, then render all the rest while the voices record.
- A pin must leave room: the late takes were longer than the estimates and two rendered parts no longer fitted. Way out without a new render: move every later pin by a WHOLE number of
  frames (11/24 s) and give the parts their new first frame in the splice plan; captions, lips and effects move with the pins, only the waves stand at another moment. Next time pin 0.4 s later than estimated.
- After the voices: the full mix takes 4 minutes with `MIXW=1` next to three renders. Look at the loudest quarter seconds without a voice: the last hit was 10 dB over the voices (the end fade-up doubled it).
- Writing in the hands of a figure that faces left was mirrored: `readable(g)` in `props.js` turns it back.
- Length 8:15; from the script (09:28) to the joined film (12:35) about 3 hours, the 103 voice lines about 2 of them (Ep21: a whole day).
- `DP(x, z)` already contains the height of the raised decks. Two raised arms: the near hand at negative x, the far one at positive x, or they cross in front of the face.
- Neighbouring pieces of a curved wall need different sizes (a few cm), or their overlapping ends flicker (the bridges).
- A sheet that a figure holds must end above the caption line; check every sheet at the size of the real frame.
- Posters (`film/js/ep23/poster.js`): the king up to his chin in water, THIS IS FINE! / Finn with the letter, I DIDN'T WRITE IT!

## Ep24 "If Haldor Stops Talking, We Die" (Dec 2026): 20 minutes, a story inside a story
- Code: `film/js/ep24/` (world, city4, lands, lands2, sets = places; looks, beasts, props3 = genie, chief, birds, tiger, snakes; act0..6), `audio/ep24_*.py`, `script/ep24/make.py`.
  Everything that Haldor says becomes real, and stops when he stops: places appear, melt, turn to paper (`uPap`), and the shots follow single words (`at(id, word, n)`).
- The genie (`genie`) and Doctor Doom / the ghost captain share the locked `villain` voice; the chief of the thieves (`chief`) speaks with Haldor's own voice ON PURPOSE (that is the plot).
- A 20-minute film: 249 lines, 339 shots, 7 acts. Record act by act over ALL speakers (narrator and genie too), not actor by actor: only a stretch with all its takes can be rendered.
- New test: `EP=N node render/render.mjs first <frames.txt>` (from `FRAMES=1 ... shots`) finds light or poses left over from the shot before (a flash of one frame at the cut).
  Cause found: lamps set in the shot function instead of in `{ pre }`, so the figures were lit before the lamps were on.
- Before the mix: a small script that evaluates every `w()`, `S()`, `shot()` and `EV[..][i]` of the sound file finds wrong words and indexes in 2 s (the score alone takes 3 minutes to play).
- Captions cut by hand: `HAND` in `caps.js` (id: pieces with ` | ` between them). Print all splits and read them once.
- Posters (`film/js/ep24/poster.js`): `genie()`, `jarP()`. KEEP TALKING! (genie against Haldor) / HE OPENED IT! (Finn).
- Voices of a long film: when good tries fail only on "pair" (0.82-0.84), one EARLIER take of that actor is the odd one. Set that one aside, use the "failed" ones. Finn's lines pass when they start with
  "Captain, ..." or "Look, Captain, ..."; short questions fail; a captain line that comes out too high gets calmer punctuation (no "!"). A line that got new words: check that the caption splits (`caps.js`) and every
  `at(id, word)` in the shots still find their words, because a missing word stops every render that starts meanwhile.
- `X264=faster` for ALL parts (one extradata hash). `Q=queueb.txt` gives fresh render runners their own list while the old ones finish: a runner is killed after 2 hours, and the part it is rendering is lost.
- Nothing in a picture may pulse: an edge that goes back and forth (`sin(t * 9)` on the radius of the paper world) reads as flicker. Such an edge moves one way only.
- The mix: a cap at -15 dB on hits + music (no crash is louder than the people) and a breath of air at -57 dB under everything (the pauses between the effects were digital silence).
- Send copy of 20 minutes: x264 slow in two passes at 2400k is enough for this flat style (SSIM 0.989 against the master); HEVC was not better.
- The send copy can be made in two halves at the same time (the first half while the last parts still render), but two-pass x264 writes another base quality number (`pic_init_qp`) into each half, and a phone
  can show blocks after such a join. `render/stitch.py` gives both halves one header without a new encode; then compare the `framemd5` of the joined film with that of the halves (must be the same).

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

## Trading explainer in the spotlight-pictogram style (Dec 2026, from a reference video the viewer sent)
- "Can you do this type of video but with trading things, code it", then "vertical version for TikTok, not YouTube": 1080x1920, 58 s, black stage, one lamp, a white pictogram called YOU, the account balance in the corner,
  one picture per sentence, keywords in sans + serif italic, red / green / gold only; the last words ("because") run into the first line, so it loops. No crew, no captions.
- Code: `film/trade.html`, `film/js/eptrade/` (`draw.js` = the kit, `film.js` = scenes, poses, sound events), `script/eptrade/make.py`, `audio/eptrade_timing.py`, `audio/eptrade_audio.py`.
  Every move hangs on a spoken word (`W(line, word)`), so a new take only needs: timing, `shots` (events), audio, render. Plain canvas 2D: 0.1 s a frame at 60 fps with
  `MB=4 SHUTTER=0.011 EP=trade PAGE=trade.html W=1080 H=1920 node render/render.mjs video 60`. Opening `trade.html` on a static server plays it as a loop.
- TikTok safe area: nothing important above y 150, below y 1530; the ground is at y 1380. A 16:9 layout of the same scenes is in the git history (first commit of `film/js/eptrade/`).
- No profit promises: a named study for the 97 %, made-up example numbers with a line that says so on screen.
- Two voicebank jobs started at the same moment can break librosa's numba cache (segfault in `yin`): give each its own `NUMBA_CACHE_DIR`.

## The Lit Path (motivation channel, Dec 2026)
- The viewer picked the name THE LIT PATH from samples; tagline "You only need to see the next step." Look: the spotlight pictogram of the trading explainer, on gold steps that light up one at a time
  (lit behind, one lit ahead, dark after that). Art: `film/js/litpath/art.js` (kit: `film/js/eptrade/draw.js`), files `output/The_Lit_Path_Profile.png` (800x800, round-crop safe) and
  `_Banner.png` (2560x1440, name inside the 1546x423 safe area). Render: `PAGE=trade.html EP=trade THUMBPAGE=litpath.html node render/render.mjs thumb profile banner safe`.
- **Videos (viewer: "Do not reuse anything. Make it better")**: story without a voice, one idea, the hero acts it out (reference for the format: @simplyanimatedvisuals; never copy its scenes or look). Nothing from the
  other films is used. Code: `litpath/01_next_step/`: `body.js` (pose -> two-bone IK -> one smooth skin, a blended distance field meshed every frame), `world.js` (three.js: floating slabs, crowd, gate, light, bloom), `film.js`
  (keys, cameras, events; 120 beats a minute, cuts and steps on the beat), `sound.py` (score and effects from numpy alone, run with `/root/cb/bin/python`), `render.mjs`, `sheet.sh` / `strip.sh` (stills / motion sheets).
- The hero: smooth white figure, two dark oval eyes, a gold scarf (simulated once for the whole film; reset it at every cut where the pose jumps). Others are grey; whoever dares to step turns white. Unlit abyss, warm gold light only from steps and the gate.
- Traps: a pose key at a cut must start 2 ms before it, or one frame shows the old pose; glow sprites need a depth bias of 1.1 m or they cut into the stone; bloom needs tent upsampling or the glow turns blocky; check the sound above 250 Hz (phones).
- **The viewer dropped the light idea** after video 1 ("Stop with the light"): no more light/dark/glowing-step stories. Study of all 219 videos of @simplyanimatedvisuals (Dec 26, 2026): 677M views, median only 0.47M, the top 7 have
  44 %. What the biggest hits share: one everyday fight that people argue about in the comments (money or hard work?), two sides with 1-2 word labels over their heads, danger or a clash already on the first frame, one place, a new obstacle
  every few seconds, a white hero among grey people, a twist at the end, 32-43 s, no voice. Weak ones: a quote without an opponent, many abstract labels at once, bigger 3D monsters. Likes per view do not predict views; luck is large.
- **Video 2 "Talent vs Hard Work" (`litpath/02_talent/`)**: the viewer asked for less 3D, close to @simplyanimatedvisuals, but better where that channel looks low effort. So: flat 2D inked stickmen (`man.js`: pose -> joints -> shapes,
  faces with eyes, brows and mouths, headband ribbons) on one running track in side view (`film.js`: true perspective by depth, crowd, weather, a new age and place every few seconds), big labels, no voice, 36 s at 120 beats a minute.
  0.1 s a frame at 1080x1920. A runner's step comes from the distance he covers, so feet never slide. The third runner (green = yellow + blue) is in the background from the first frame; the end shows it (`REP`): a reason to watch twice.
  `sound.py`: crowd of single synthetic voices (cheer, laugh), steps from the film's own events, a tune that turns from minor to major when he wins.
- **Video 3 "You vs Your Phone" (`litpath/03_phone/`)**: on video 2 the viewer said "better animation, too much AI, copy that channel as much as possible". So the look of @simplyanimatedvisuals (never its scenes, name or watermark): one dark room,
  faceless white figure with a thick black outline, light from a lamp and a screen, small white Inter capitals over the heads, dark speech bubbles, no cute faces, no bright cartoon colours. This is the look from now on.
  `man.js`: poses in metres with planted feet, `act()` lets the chest, arms and head follow the hips a few frames late, `pin()` holds a hand on a thing. `film.js`: the room, `phoneMan`, `reach` (arms out of the screen), `cable`.
  `SUB=3` averages three pictures per frame (motion blur), about 0.2 s a frame with three renders at once. The clue (a cable in his back) is visible from the first frame; the twist explains it.
- **Sound rule (the viewer: "change that buzzing sfx not for the phone for others")**: every effect is a real recording from `audio/sfx/` (`S(name, from, to, pitch)` in `sound.py`); only a phone may buzz. Music without saw waves (piano, soft strings, drums).
  Video 3 was mixed again this way. The football recordings are cut by `litpath/clips.py` (kicks, net, Maracanã, goal crowd, groan, laugh, grass steps, sizzle).
- **Video 4 "Motivation vs Discipline" (`litpath/04_football/`, soccer)**: same look as video 3. MOTIVATION has a red shirt and a fire on the head that rain puts out; DISCIPLINE shoots at the same corner from the same spot every day. Clue: the spark at the boot
  from the first frame ("the fire came after"). Kit: `pitch(mood)`, `stands`, `goalBack/goalFront`, `ball`, `flame`, `KICK(ballX, t0)`. The last pose runs into the first frame. In side view keep the keeper's gloves clearly under the ball, or it reads as a save.
- **Video 5 "Smart vs Consistent" (`litpath/05_chess/`, chess)**: same look. SMART (grey, crown, gold glasses) wins 499 games; CONSISTENT (white, pencil behind the ear) writes every loss down. Clue: the notebook under his chair from the first frame; the twist
  is the trunk with 499 notebooks and the pawn that answers "the same move". Kit in `film.js`: `TP`/`SP` (tilted table, square -> world), `fen`, `board(pos, moves, t, {fall, wob, hide})`, `reach` + `seat` (a player's hand carries the piece, he leans or stands up for
  far squares). Positions are legal and the mates real: check every new one with python-chess, and keep "LOST IN n MOVES" believable for the number of pieces left. The mix ends in a smooth limiter plus a fixed gain (`loudnorm` made every hit equally loud).
- A pose blend needs the same fields on both sides (`wR`/`wL` in one pose and not in the other stops the render): run a motion strip over the whole film before the render.
- **The kit and videos 6-10 (the viewer, Dec 2026: "do all 5 ... improve everything that looks low effort ... the hook must tell the person what it is about")**: shared code in `litpath/kit/` (`man.js` figure, `core.js` drawing + `play`,
  `snd.py` sound, `make.sh <film> <out.mp4>` = events, mix, 3 parts at once, join, checks; about 5 minutes). A film is only `film.js` + `sound.py`: `06_excuses`, `07_bodyguard`, `08_yesterday`, `09_wall`, `10_tomorrow`.
  - **The hook is one full sentence on the first frame, two lines, the second yellow** ("HE HIRED FEAR / AS A BODYGUARD."), it stays about 2.4 s and says who and what; a one-word title does not explain the film.
  - Shape that worked: hook, 3-5 quick examples on the beat, it gets worse, the reveal at about 20 s (the clue was visible from the first frame), what he does now, a question to the viewer, back into the first frame.
  - Always two rounds: stills of every scene (`kit/sheet.sh`), then motion strips over the whole film (`kit/strip.sh`). Found that way every time: a figure cut off by the frame at the start of a shot, a sign behind the title, an opening that stands
    still, a pose that "falls" without moving, a beard that reads as a mask at phone size.
  - `gtr(m, d, bright)` in `snd.py`: `bright` is in Hz (2400-4600), not 0..1. A background render dies with the call that started it unless it runs with `run_in_background`.
  - To fix one shot: render only its part again (`FILM=... node kit/render.mjs video .../p0.mp4 0 720`) and join with the same `l.txt` and `mix.wav`.
- **First real numbers (Dec 2026)**: "Talent vs Hard Work" on YouTube, 27 minutes after posting: 124 engaged views, 38.9 % stayed, 61.1 % swiped away, average 0:21 of 0:36. The answer to it, a 2 s cold open of three fast cuts (`kit/open.js`,
  `<film>/open.json`, `kit/openmix.py`), was judged "too much going on ... the background too much going on", then "let this video be, I want videos like that channel". So: **no fast cuts at the start, videos 2-10 stay as they are**, new films follow the next point.
- **The look and shape of new films (measured on the reference channel's 60M hits, Dec 26, 2026)**: one dark, almost still place; ONE white hero (about a quarter to a third of the frame tall) among grey people; only small white capitals over the heads
  and short dark speech bubbles, no big title sentence (the YouTube title explains the film); the trouble is already happening in the first frame; one goal (up, out, win) and a new obstacle about every 3-4 s; as few cuts as possible
  ("Discipline Doesn't Negotiate" is one single shot); a clear win at the end, no loop needed.
- **Video 11 "They Pulled Him Down" (`litpath/11_pulled/`)** is the template: one take, the camera climbs with him (`CX`, `CY`, `CU`). Hero = `keys()` of functions of time; `onR(h)` is a climbing pose made from the height alone (hands and feet never slide on
  the rope), `mount(s)` goes over an edge, `LIE` / `KN` reach down (check that a reaching hand really arrives: arm 0.55 m). The first image (a hand on his ankle) comes back turned round at the end (a hand in his hand).
- **Videos 12-21 (the viewer: "this style is goid keep this one ... Make all 10 give all effort")**: ten films in the style of video 11, one folder each (`12_dad`, `13_mom`, `14_boat`, `15_table`, `16_cart`, `17_doors`, `18_gold`, `19_fighter`, `20_gave`, `21_bridge`),
  each sent as soon as it was finished, with title, description, pinned comment and tags in `output/The_Lit_Path_NN_*.md`. A film is `film.js` + `sound.py` (about 100 lines and 60 lines) on top of two shared files:
  - `kit/stage.js`: labels (`N`, `sB`, `end`), ready poses (`st`, `SIT`, `LOW`, `KNEE`, `HALF`, `FLAT`, `BACK`, `mood` for bystanders, `hops`), hats, skirts, scarf, rain, snow, confetti, `bits`, `steps` (step sounds out of the walked distance). `kit/snd2.py`: `std` (common sounds), `drive`, `mel`, `pad`, `rise`, `warm`, `finish`.
  - Shape: the trouble in the first frame, somebody who does not believe in him, a counter that everybody understands (LOSSES 97, YEAR 8, one red thing less), the lowest point at about 24 s, a twist that the first frame already showed, one short question from 33 s.
  - Traps: in `st(...)` and the other poses `fL` / `fR` are RELATIVE to x, but on the finished pose they are world coordinates; a key without a duration blends for 0.3 s and lifts the feet (give `0.04, 's', 0` for a fall or a cut); a hook `mid/front/back(J, pr, u)` must draw through its own `pr`;
    a label needs its figure in the picture (check the camera at the start of each label); a bald ring of hair reads as a helmet; snow in heaps, not in circles; two speakers never have their bubbles at the same height at the same time.
  - Order of work for one film: stills of 32 moments, fixes, sound, motion strips of the whole film at 4 pictures a second (two halves at once), four big stills, build (about 5 minutes), contact sheet, loudness, frame count.
- **The hook, researched (the viewer, Dec 26, 2026: "do research for hook how to do it better")**: first frames of 32 breakout animated Shorts plus the blogs. "Who escapes prison?" (Varkyn, 31M views) and three more from small channels all do the same thing:
  1. **A question on frame 0, two short lines, the second one yellow** (`ask(a, b, t, to)` in `kit/stage.js`): about 6 words, big for 2.7 s, then small at the top until the film answers it. It is drawn after the dark edges of the picture (`late.f`), so it stays bright.
  2. Trouble and movement already in frame 0, a strong sound at 0.0, never a fade-in. Most people who swipe do it in the first 1-2 seconds.
  3. 3-4 people with a name that says who they are (PANIC, EGO, BEST FRIEND, KNOWS BETTER), so that the viewer picks one and argues in the comments.
  4. Something new about every second in the first 5 s, in ONE place, without cuts. No stretch longer than 2 s without a new line or event (look for it in the motion strips).
  5. One line worth quoting ("NEVER." and then lets go first; "PHYSICS."; "THERE IS NO DOOR." - "I BROUGHT ONE.").
  6. The answer at 24-29 s, then a question to the viewer.
  - The numbers in the blogs (70-90 % viewed = strong, under 60 % = weak) are second-hand; the viewer's own first video had 38.9 % stayed. Compare videos 22-24 with 11-21 in YouTube Studio ("stayed to watch") before making more of one kind.
- **Videos 22-24 are the template for this hook**: `22_well` (Who gets out of the well?), `23_rope` (Who lets go first?), `24_door` (Why is he carrying a door?). In `24_door`: ground as a function `gr(x)`, own shadows on slopes (`fig` draws them at y 0), a thing with several places as a list of states with blend times (`DS`, `dAt`).
- **Video 25 "2027 Is A Trap" (`litpath/25_trap/`)**: the viewer asked for "a trap when so many people walk and the trap is like 2027 ... so many other people do the same idea but different" (Dec 27, 2026). The trend: a grey crowd walks blindly to its doom, one white hero wakes up
  ("Don't Follow the Crowd" 65M on YouTube, "I'll start in 2027" 4.6M on TikTok). Nearly every copy has red blindfolds, a roof edge and one walk cycle copied a thousand times. Ours: steel jaws with a golden 2027 as the bait, a lift that falls past everybody who waited for 2026, 2025 ... 1987,
  and a hammer on every back from the first frame (the clue). A trend like this has a date: make and post it the same day.
  - Crowd kit: `who(i, j, t)` says what person i of row j does; the two front rows are drawn live, the rest are stamped from a cache (`spr`: 4 looks x 9 actions x phases, two sizes) with their own phase, size and shade, so thousands cost about 0.2 s a frame. `cam(x, y, u, h)`: h moves the horizon; for a huge crowd raise the camera (y 9, h 0.3).
  - A title that stays while the camera moves needs a dark fade behind it, or a sign in the picture runs through it.
- **Text on the picture (the viewer: "did you study the people viral overlays? texts"; Dec 27, 2026, 37 animated motivation posts from TikTok / Instagram in the search data)**: of the 21 with over 1M views, 17 have text in the first 3 seconds, median 3 words; 13 of 21 keep plain, still text; 16 of 21 have music only.
  Most common: 1-2 word labels ON people and things ("2027", "ME", "DISTRACTION", "PAST"), then one question ("WHO GETS OUT FIRST?"). On YouTube the 65M "Don't Follow the Crowd" has no overlay at all, only a watermark: the picture must also work without words.
  So: the first frame says who is who (`ME`, `EVERYONE`, `BEST FRIEND` instead of an invented name), bubbles at 54 px, big lines between y 180 and 1500 of 1920 (apps cover the edges; sources disagree on the exact numbers).
- **The big study of viral films (the viewer: "study more the viral videos lighting text everything the ideas the hook the retention"; Dec 27, 2026)**. Measured: 96 frames of the reference channel's 24 biggest and 96 of its 24 weakest videos, 33 hits of December from channels under 100K
  subscribers (201M views together), five films watched second by second, all our own films.
  - **Light**: the reference's hits have a middle brightness of 0.10, almost no colour (0.05) and little small detail (0.07); videos 11-25 had 0.07-0.29 / 0.06-0.19 / 0.05-0.22. Charcoal instead of blue, the hero pure white, everybody else dark grey, ONE accent colour that is a
    light source in the scene. But the small channels' hits are as bright and colourful as ours were (0.16 / 0.11 / 0.12): dark light gives a look, it does not make a hit by itself. Its weakest videos are dark too.
  - **Idea** (counted from 4 frames per video): 13 of the 33 are a contest of named characters (MOTIVATION, DISCIPLINE, OBSESSION, MADNESS), mostly in lanes, with 63 % of the 201M views; more than half of that is one film and its copy ("Who can dig out of the bear cave?" 56.6M + 11.7M). Then: one white hero against a grey crowd; a weight or
    a friend that people send on ("Send this to bro" 19.9M with 40K subscribers).
  - **Text**: 12 of 33 show a title at the top in all 4 frames, 10 of the 12 are a question ("WHO ESCAPES ...?"), white with one coloured word; 1-2 word labels over the heads; a number that runs (metres, days, %). Four of them end on "WHICH ONE ARE YOU?" (the 56.6M film too).
  - **Retention**: danger touches the hero in frame 0; something new every 0.8-1.5 s in the 56.6M film (longest pause 1.5 s), every 3-5 s in the reference's one-shot films; in the 56.6M film one runner drops to 0 m at 21 s, comes back at 23 s and wins at 33 of 36 s: the answer comes in the last 3 s. (Second by second from a paid AI walkthrough, not from our own eyes.)
  - YouTube's page of the 65M film carries a public replay curve: the first second is replayed most, half of that after 1 s. More than one page read per visit gets a bot check: leave it at that.
- **`kit/light.js`** (from video 25 v2 on): `lightmap(amb, lights)` multiplies the picture by the light of the sources in the scene, `beam`, `dust`, `legsDark` (feet in the dark), `grade` through `FX.f` (takes the blue out, keeps gold, soft glow). Order: background and crowd,
  colour out (`saturation` layer at 0.8), light map, then lamps, hero and tools on top; text goes into `late.f`, after the grade. Two warm lights must be added with `screen`: with `lighter` red clips first and the picture turns green. The light tells the story too: fake gold, dark, real sunrise.
- **Video 26 "Who Gets Out Of The Quicksand?" (`litpath/26_quicksand/`)**: the first film made straight from the study: a contest of DISCIPLINE (white, blue headband), OBSESSION (red, shovel) and MOTIVATION (yellow, a battery that runs out); keep these three looks if they come back.
  Title question from frame 0, then a scoreboard under it (`board(t)`: coloured name + running depth, "OUT!" in green), a comeback at 18-24 s, the third one comes out at 31 s, "WHICH ONE ARE YOU?" at 33 s, and the last frame falls into the first one.
  - Kit worth reusing: figures drawn whole and covered by a half-clear layer (`veil`) for anybody in sand or water; `surf(x, t)` with dents round the bodies; `grains` / `lumps` (round and rough bits instead of the square `bits`); `crack`; `vult`, `peng`, `drawShovel` + `withS` (both hands on a tool); `layD` (lying on the surface, the number of centimetres follows from the angle of the body).
  - Traps: a tool held by a figure that turns (`rot`) must turn with him; somebody who waits has to stay inside the picture while his number runs; two bubbles never at the same time and height.
- **Second set of real numbers (Dec 27, 2026, 14:50; stayed to watch / average view duration of 36 s / views)**: "2027 Is A Trap" 64.7 % / 0:25 / 1,360 after about 4 h (+3 subscribers); "Talent vs Hard Work" 54.8 % / 0:26 / 1,573 after 21 h (0 subscribers; it had 38.9 % after 27 minutes);
  "Quicksand" 54.0 % / 0:27 / 895 after about 2 h. YouTube shows a new film in portions of about 400 views, three times, then it slows down.
  - **Length is not the problem**: the 33 small-channel hits have a median of 37 s (16-61 s), the reference channel's 24 biggest 35 s (31-53 s) and its weakest 24 also 35 s. Stay at 33-40 s.
  - **The first 2 seconds are**: picture that changes per quarter second in the first 3 s: Trap 30 %, Talent 31 %, Quicksand 8.5 % (`litpath/kit/opening.py`). Quicksand asks the question but nobody is attacked for 1.5 s, the three stand in a row and wave, the lower half of the frame is empty sand and five texts
    are up at once. Talent moves but never says what it is about. Only Trap had both: one short sentence AND jaws that snap shut 0.3 s in. (Three films: a strong hint, not a proof.)
  - **Rule for the next films**: frame 0 is ONE close shot of the most dangerous moment (1.5-2 s, one hero big in the frame, something attacks him), like the 56.6M bear film, then the contest; not three fast cuts (the viewer rejected those). One title, no names and no numbers in those 2 s.
  - Films 11-24 all open quietly (3-15 %): they need such an opening shot before they are posted, first of all 23, 22, 21 and 18.
- **Too much text (the viewer, Dec 27, 2026: "You do too much overlays text")**: words on screen at one moment, counted by eye at 4 moments per film (watermark left out): the reference channel's 24 biggest: middle value 3, its 65M "Don't Follow the Crowd" 0; 12 one-story hits of small channels: 0
  (56 % of the moments have no word at all); 9 contest hits of small channels: 13 (the 56.6M bear film: title only for the first 2 s, then up to about 20). Ours: Talent 3, Trap 4, Quicksand 13. Little text alone does not save a film (Talent 3 words, 54.8 % stayed).
  - **Rule**: tell it with the picture. One title of at most 5 words, gone after about 2 s (it does not stay small at the top); at most two name labels, shown once; at most 3 speech bubbles in the whole film, never two at once; no numbers unless the number is the story;
    at most 4 words on screen at any moment, and long stretches with none. Test: play it without any text, the story must still be clear.
- **Videos 27-30, four serious films about 2027 (the viewer, Dec 27, 2026: "Don't do funny ones motivation ones" ... "Do all 4")**: `27_giant` (2026 Broke Him), `28_nobody` (Nobody Is Coming in 2027), `29_celebrated` (While They Celebrated), `30_oneyear` (One Year From Now).
  - Text: one title of 2-4 words for 2 s, then only words that are things in the picture (a number on a giant's chest, a calendar, a sign over the finish). Opening (picture that changes per quarter second in the first 3 s): 25.6 / 21.8 / 30.8 / 25.6 %.
  - `27`: a giant out of stone blocks (`gp`, `gj`, `blk`): every time the man stands up it gets one more glowing crack, so the viewer sees that standing up is what wins. `28`: a rock wall seen from the front, `CL` (climbing pose made from the height), a second figure who is himself.
  - `29`: one street, eight months next to each other. A dark pillar close to the camera passes at every change of month and hides the seam (`BO`, `pillar`, two clipped scenes at most).
  - `30`: the same `room(t, B)` drawn twice, cut by a line that turns from flat to upright (`hp`) and becomes a mirror (`MQ`). The barbell has its own height curve (`HT`, `HB`), and the poses `lift(h)` follow the bar, never the other way round. Seen from the front: `kL -1, kR 1, eL -1, eR 1`, left toe `tL: PI`.
  - Traps: small stones that start in one lump cover a face; round puffs read as glowing balls on a dark floor (wide and thin instead); in frame 0 nobody may stand in front of the hero's head; a full-screen room needs a real ceiling, or the top third is black.
- **The viewer rejected 27-30 (Dec 27, 2026: "these aren't understanding and isn't motivating mee at all ... study the best hit of the simply animation and copy that ... isn't showing me what am seeing", then "Try edinting with thre.js")**. Reasons found: no names over the heads,
  enemies that are symbols (a stone giant, a wall), a hero who suffers instead of fighting back, the goal not visible. What the reference's 24 biggest hits share instead: 1-word labels over the heads ALL the time (YOU, FEAR, DISTRACTION), enemies that everybody knows from their own day,
  a new attack every 3-4 s that he breaks through himself, one goal in the picture from the first frame, a clear win. Test for every new film: one still from any second must explain itself.
- **Real 3D kit `litpath/kit3/` (three.js, from video 31 on)**: `man3.js` (figure: `pose`, `K` = keys, `run` / `walk` from the distance covered, `joints`, hands and feet pinned to world points with `wL` / `pL`), `core3.js` (renderer, black outline, bloom, ribbons `simBand`, labels `name`, `bubble`, `line`,
  `Bits` for shards and stones). About 0.45 s a frame at 1080x1920 alone, 1.5 s with three parts at once (`SUB=1`, 60 fps).
- **Video 31 "Leave The Old You In 2026" (`litpath/31_gate/`)**: one run to a closing gate 2027; EXCUSES hold on to him, DISTRACTION is a giant phone, COMFORT a couch with a blanket, FEAR a giant that shrinks with every step, the last one is OLD YOU (same man, grey). `world.js` = places and things, `film.js` = where he is (`Zh`),
  poses (`HK`), camera (`CK`: round him, distance, height, look height, side, lens), sound events. Length 38.5 s: `sound.py` sets `DUR` for `snd.py`.
  - Traps: the camera follows a smoothed position, so give it a faster spring for a throw; no fog-coloured background inside a set (it shows as a pink corner): put a dome with a lid round it; a flash or glow at a hit must stay small or it turns the whole dark picture brown; a figure in front of the hero hides him, so attackers hang at his sides and legs.
- **Video 32 "Who Is Purple?" (`litpath/32_football/`, the viewer, Dec 27, 2026: "the graphics and edit of the last video ... a football one talent motivation discipline and a mystery one that is band for band with the best ones but without a name ... in the end who do you think is the ...")**:
  so the look and editing of video 31 stay. TALENT gold, MOTIVATION red with fire on the head, DISCIPLINE blue with a white headband, the one without a name PURPLE with a hood and a "?" over the head; he does the same thing as each of them, side by side, and the film ends on "WHO DO YOU THINK / IS PURPLE?" with no answer.
  Hidden clue: his reflection in the floor is white with a gold headband (= YOU). Name the mystery person by a COLOUR, so that people can write it in the comments; the series can go on with other colours and other sports.
  - Reusable: `world.js` (night stadium with one instanced crowd, goal with a net that bends (`net(x, y, k)`), giant gloves, `Ball` with a real pentagon pattern, `Flame`, `Hood`, `rain`), `lab()` in `film.js` (name labels that push each other apart and fade when their figure leaves the picture).
  - Traps: a camera on a spring runs 2/w seconds behind a runner, so aim it at `az(t + 0.2)`; in a side view the nearer runner must be a little ahead or he hides the other one; hands on a hood read as crying; a body lying with the feet to the camera reads as a spider (turn it about 60 degrees);
    a ball that ends next to a glove reads as a save, so give the glove a target well below it; rain closer than 1.7 m to the camera is a white bar.
- **What the viewer agreed should be better than in video 32 (Dec 27, 2026)**: the first second is a CLOSE shot of the mystery hero in trouble, only the "?" over the head; big figures; the hero and his rival do the same thing at the same moment, next to each other; the end question about 3 s, and the last frame runs into the first.
- **Video 33 "Who Is Green?" (`litpath/33_boxing/`, boxing)** does that: FAILURE (black giant, red gloves) knocks GREEN and CONFIDENCE / ANGER / TALENT down together, a count (8, 9, 10) tells who stays down, and FAILURE only gets tired. Clue: a banner FAILURE vs YOU. Shared parts are now in `kit3/parts.js` (`Hood`, `Puffs`, `tex`, `labs()` + `lab()`).
  - Two figures side by side in a side view: about 1.5 m apart in depth and the camera about 25 degrees round, or one hides the other; raise the camera (1.7 m) when they lie on the floor.
- **Video 34 "100 Floors. Only One Gets Out." (`litpath/34_floors/`, the viewer, Dec 27, 2026: "ideas for the next video long form" ... "make the 100 floors")**: the first LONG film of The Lit Path (16:9, 30 fps, over 8 minutes for mid-roll ads), figures and look of videos 31-33, one narrator.
  TALENT gold, ANGER red, MOTIVATION orange with fire, DISCIPLINE blue, and one in WHITE without a name climb a tower; each floor takes one of them (fear, a warm room, applause, a mirror fight, stairs, doubt). Clue: only White has a shadow, from the first second; all colours of light together are white: they were one person, YOU.
  - Narrator = actor `path` in `cast.json` (LibriTTS-R reader 3000, deep and calm, 114 Hz): the voice of every long film of this channel.
  - `script.py` -> `narration.json`; `timing.py [--estimate]` -> `timing.js`, `narration.wav`, `.srt`; shots hang on lines: `shot(lineId, offset, set, fn, events)`, so a new take needs only `timing.py` again. Files: `kit.js` (shots, camera, labels), `cast.js`, `sets.js`, `act1..3.js`, `thumb.js` (`EXTRA='&thumb=1'`).
  - `sound.py` puts the narrator on top: music and effects step back while he speaks. A long mix runs in 32 bit (`snd.py`), about 1 minute and 3 GB.
  - Traps: something a shot switches on must be reset in `use(set)`, or it depends on which part is rendered first (the sign on the wall was missing); on stairs put kneeling figures through `stepOn`; a hood needs its tip at the back of the head (`new Hood(c, 1.15, 0.3, 0.5)`), or it looks like a bag from behind.
- **The method since Dec 27, 2026 (the viewer: "check the viral hits competitors in my niche ... copy what they doing and do it better this is the Method"; the long film 34 is parked, 95 of 112 takes done, do not restart it unasked)**: take the pattern of a current hit, never its scenes, and do it better in the 3D look of videos 31-33.
  - Own numbers (public views): Quicksand 2,027 in 8 h, 61.2 % stayed, 0:31 of 0:37 watched (the best watch time); Leave The Old You 786 in the first 2.8 h (the fastest start); 2027 Is A Trap 1,617 in 10 h; Talent 1,594 in 27 h.
  - Hits of small channels in December: "Who Escapes First?" in a prison 31M, "60 Days in Chains" 11.3M, "Who Lets Go Last?" 5.9M (0:24), "365 Days, One Seed" 5.1M, "Be productive." 3.8M in 3 days (the fastest at that moment). Copies of the contest by tiny channels mostly end at 15-60K.
  - Two patterns: (A) lanes, a title question, the characters fail one after another, a surprise at the end; (B) one hero in his room against a temptation that shrinks while he works, a day counter, a reward that everybody can see.
- **ONE SCREEN ONLY (the viewer, Dec 27, 2026, on the first version of video 35 with three lanes: "i wouldn't see it too many thing going on ... only one screen is good")**: no split screen, no lanes with their own camera, even when the competitors' hits have them. One place, one camera, one event at a time, big figures.
  From a competitor's hit take the question, the contest and the surprise, not the layout.
- **Video 35 "Who Outruns The Train?" (`litpath/35_train/`)**, one-screen version: MOTIVATION (yellow, fire), DISCIPLINE (white, blue band), OBSESSION (red) run in one tunnel, the train behind them. `chase(t)` = one camera in front of them (everything until 19.6), `whole(t)` = the rescue and the room below.
  The train's distance to DISCIPLINE is one curve (`GT`), the other runners are offsets from him (`om`, `oo`): move the drama there. Names stay over the heads all the time (see below).
  - `RMP` in `film.js` = story time against film time: a stretch that drags is played faster without touching any key; sound events go through `FT`, the music in `sound.py` is in film time.
  - `SPLIT` / `part` in `kit3/core3.js` can still draw several cameras, but do not use it for a split screen.
- **Names stay up, new style (the viewer, Dec 27, 2026: "Let the names up let it do another style study the competitors")**: 40 December Shorts of small channels (over 500K views) looked at from 3 frames each.
  - Biggest: "Talent vs Motivation vs Discipline" (Mind Frame, 46.7M views, 23.7K subscribers, 0:22): ONE screen, one still camera, an almost black room, three small WHITE figures, a coloured name over each head from first to last frame, one bright thing (golden steps), no title, no speech,
    one fails at 10 s, the next at 13 s, the third reaches the top at 19 s. Its copy by a channel with 920 subscribers got 4M.
  - Fastest that day: "Be productive." (35K views an hour): one white hero with a thick outline in a painted, detailed room. Others: puppet-like 3D characters (9.1M), night colours with glowing figures. Lanes and split screens are common too, but the viewer does not want them.
  - **The look from video 35 v3 on**: white figures (told apart by headband, fire and the coloured name), tunnel and train almost black, only lights and important things bright. Done by turning down the colours of the set at the end of `world.js` and giving the figures an `emissive` of #5c5e66.
  - This replaces the old rule "at most two name labels, shown once". Titles and speech bubbles stay few. A sign in the set must not stand at the height of the names (NO EXIT moved up).
- **NO OUTLINES, SOFT LIGHT (the viewer, Dec 27, 2026, on the first version of video 36: "wtf is those outline the lighting soo smooth graphics edit with three js start from beginning")**: the ink outline and flat light of `kit3` are out. New films use **`litpath/kit4/`**
  (`body.js` = one smooth skin per figure, `walkTable` for thousands of walkers; `stage.js` = materials, key + two rim lights + 7 lamps, wet mirror floor, shadows, lens blur, bloom, film grade, `Man`, `Many`, `Puffs`, `name`). Poses still come from `kit3/man3.js`. Template: `litpath/36_mask/`.
  - Look: almost black set, pure white hero, dark figures split from the dark by a rim light and by fog, ONE warm accent colour (here the glowing smiles and the fake 2027), red only for one clue. Close-ups with lens blur (`GR.ap`, `GR.fo`) look best: use them often.
  - Traps: masks and props in a warm colour made everything orange, black glossy ones with glowing slits work; a white hero turns pink under an amber rim plus a red lamp; a GLSL local with the name of a uniform (`r1`) kills every material without a picture error, only `[page]` lines; build the crowd after the camera is set;
    empty the lanes between hero and camera (`win`); a wind or rain streak next to the lens is a white bar; a falling prop needs a push away from the body.
  - About 0.9 s a frame at 1080x1920 with three parts at once.

## Unmasked (the viewer's second motivation channel, Dec 27, 2026)
- Own channel next to The Lit Path. Art: `litpath/unmasked/film.js` (stills 2 = profile 800x800, 5 = banner 2560x1440), files `output/Unmasked_Profile.png`, `output/Unmasked_Banner.jpg`. Line: EVERYONE WEARS A MASK. TAKE YOURS OFF.
- Not open yet (YouTube refused the name after too many tries); video 36 goes on The Lit Path. The small name in the middle of the picture is drawn in `play` in `litpath/kit4/stage.js`; render with `EXTRA="&nomark=1"` to leave it out and lay the name over with ffmpeg at the end. Ask which channel a new film is for.

## THE METHOD (The Lit Path, Dec 27, 2026): USE FOR EVERY NEXT SHORT
- The viewer: "Study every competitor ... and add a list like a method i need you to use the next videos". The full checklist is **`output/The_Lit_Path_METHOD.md`: read it before the idea, tick it off before sending, score the six parts 1-10
  (under 8 = fix first)**. Where an older note above disagrees (title question that stays, end card with a question, 6-word titles, lanes), this list wins.
- Study: 270 Shorts of 229 channels, 91 hits (> 500K) against 130 weak ones (< 100K). Light, colour, detail and the words in the titles are the SAME in both groups. What differs: danger / trap / escape in the title (23 % against 12 %), crowd (7 % against 2 %),
  fewer question marks (23 % against 35 %). 25 of the 40 biggest use one screen. Copies fall off fast (bear cave 56.6M, 11.7M, 3.5M ... 0.03M). Plain stairs are used up.
- Short form: one line WHO + DANGER + WHO WINS; frame 0 = attack in progress, hero at least a third of the frame, names on; black set, white hero, ONE bright thing; contest = one camera, 0-1 cut, 22-32 s; story of one hero = 8-14 cuts, 32-42 s;
  an event every 1.5-3 s, one at a time; first one out before the middle, second at about 60 % with a music change, lowest point 60-75 %, answer at 85-92 %; win = a picture; question to the viewer only in the pinned comment.
- After posting: "stayed to watch" at 3 h and 24 h (best so far 64.7 %, goal 70 %), then change ONE thing in the next film.
- **How competitors started and how often they post (30 channels, public YouTube feeds `feeds/videos.xml?channel_id=...`, free, Dec 27, 2026)**: the median is 1.2 videos a day; the biggest ones post less (Varkyn and MindFrame Animation about one every 2 days, Simply Animated, DeepThought and
  Red Band Films about 1 a day). Six a day (Mindoveregoo) gives a median of 3.7K views. In 9 channels where nearly every video is visible the first video over 500K was number 1, 1, 3, 3, 5, 6, 8, 12, 12, and most videos around it stayed at 3-60K (all 9 are winners, so this is the good case).
  - The Lit Path was made on Dec 26, 2026 and had 1.2-2.0K views on each of its first 4 videos: normal for the first hours (others of 5 hours' age: 1.1K, 1.8K, 2.2K). Rule: 1 a day, at the same time, 2 at most; judge the channel after about 15 videos, not after one.
- **Look of video 37 (the viewer, Dec 27, 2026, on video 36: "Is not the same bro ... do a new one with that type", about the 29.3M hit `dww6P70I2f8`)**: that type is NOT clay-like 3D. It is a clean cartoon: separate rounded limbs, one even dark outline,
  soft shading, a packed grey crowd seen from the SIDE in a black hall, one accent colour, the white hero 25-45 % of the frame tall. Kit: `litpath/kit5/toon.js` (canvas 2D with true depth; `fig`, `march`, `run`, `maskFace`, crowd from cached `stamp`s, about 10 times faster than kit4), film `litpath/37_treadmill/`.
  Same type, own story: everybody wears a sleeping mask and marches to 2027 on a treadmill in front of a painted city roll ("365 DAYS | 0 M"). Never remake somebody's film shot by shot.
- **Films 38-47, ten in one night (the viewer, Dec 28, 2026: "Do all 10 ... try putting a motivation song ... three.js and put som effort in all frames all details")**: kit **`litpath/kit6/`**: rounded limbs with an even outline in lit three.js sets, one accent colour per film.
  `kit.js` (figure, camera, labels, `Many`, `Puffs`, `lamp`, `env`), `world.js` (windows, pages, snow, `Shards`), `acts.js` (swim, sit, lie, cheer), `year.js` (the glowing 2027, chains), `litpath/kit/song.py` (own orchestra song per film: `s.hit`, `ost`, `drums`, `full`, `pads`). Films 38 chase, 39 diver, 40 asleep, 41 sold, 42 wolves,
  43 chains, 44 wall, 45 hole, 46 window, 47 thousand fights.
  - Working order for one film (tools in `kit6/tools/`, written for the scratchpad: fix the path `SP` first): `sh.sh` stills, fixes, `snd.sh` mix, `strip.sh` motion sheet of the whole film, fixes, `q.sh` (freezes the code in a snapshot, then waits its turn for the render), `chk.sh` on the finished file (frames, flashes, decode errors, loudness, contact sheet).
    A film can be built while the one before it renders, because the snapshot does not change.
  - Traps: `Shards.burst` needs a speed (number = every direction, vector = one way); a wrong value drew nothing and gave no error, so look at a still of every burst. A knocked-out figure must land inside the 9:16 picture (about 1.2 m from the middle at distance 6), or the scene is empty. Names stay below the big line at the top.
  - The competitors that week: the biggest film ("He Won Everything. And Lost.", 8M) changes the lead every 2-3 s, turns a win round and ends on a grand picture.
- **Video 48 "Who Is Purple? Part 2" (`litpath/48_purple2/`, Unmasked Motion, Dec 28, 2026)**: the viewer said part 1 did not hold people (four small runners, the question only at 35 s). So: a close punch in frame 0 with "WHO IS HE?" at once, only two fighters (Purple, DOUBT) in one ring, one clue per round (light in the cracked visor,
  white hand, gold band), knocked down at 60 %, half a face at the end with "Y _ U"; his last punch at the lens runs into frame 0. Reusable: `kit6/fight.js` (fighting poses `P`, `seq`, `num`), the torn hood `HOOD`, the ring, `fig({}, { hc })` (another head colour).
  Watermark: `EXTRA='&mark=Unmasked%20Motion'`.
- **Third set of real numbers (YouTube Studio, Dec 28, 2026, 15:34 UTC; stayed to watch / average view duration of length / views / age)**: "Leave The Old You In 2026" 78.8 % / 0:33 of 0:38 / 14.9K / 22 h (flat until hour 16, then +6K in about 2 hours); "They Walked For A Year" 76.2 % / 0:26 of 0:33 / 3.0K / 6 h;
  "Quicksand" 70.1 % / 0:33 of 0:37 / 7.4K / 27 h (it had 54.0 % after 2 h: the first hours read too low, judge a film after 24 h). New goal: 80 % stayed and 100 % average watched (a loop that is not noticed).
- **Video 49 "He Has 10 Seconds Left In 2026" (`litpath/49_ten/`, The Lit Path, Dec 28, 2026)**: built for people who stay and watch twice. A big number counts 10 to 0 (2.6 s for each), and at every number something new holds him (OLD YOU, PHONE, COMFORT, EXCUSES, a gap, FEAR, OLD YOU again); he does not shake OLD YOU off, he walks on with him on his leg.
  After 0 comes "365 NEW DAYS", then the same hand takes his ankle: the last pose is the first pose. Here the number IS the story, so it stays up. Reusable: the falling bridge (`SZ`, `CF`, `TF`), the closing gate (`GW`), `PRONE` / `CRAWL` / `grab` (somebody holds a leg), the phone wall, the bed.
  Traps: `E` has no `io`; posts on the camera side must stay below the floor in side views; a glow sprite of the gate washes everything out when the camera stands in front of it (`gl: 0`).
  The viewer on the first version: "Do better animation in the beginning with the legs". A lying pose (`P` = 90 degrees) turns the feet round the hips too, so `fL [x, 0.04, 0]` folds the legs into a stump: write feet with `back(x, distance behind the hips, height)` as in `PRONE` (v2). `lie` in `kit6/acts.js` has the same fault.
  A dragging step: the foot moves first and stays planted, the hips follow. Look at the legs in every motion strip.
  A glow sprite whose middle lies behind the camera switches on and off (a colour jump of the whole picture): hide it in that shot (`gl2.visible`). `litpath/kit6/tools/bgj.py <mp4>` lists every background jump; only cuts may be in the list.
- **20 seconds, for retention (the viewer, Dec 28, 2026: "20 seconds and study some competitor with vidiq for their retention")**: nobody can see another channel's retention curve; what can be seen is the build. Four strong ones ("Mom / Dad" 5.1M in a day, boulder "Don't Let Go" 6.2M, "Adaptation vs Never Give Up" 8.6M, "Who Escapes The Pit" 959K):
  never more than 2 s without something new, at most 2-3 s after the answer (the pit film: 9 s), the last scene goes back to the first. In our list of 270 Shorts the 32-60 s films are hits more often than those under 26 s: short helps the watched percentage, not the views.
- **Video 50 "The Ceiling Is Coming Down" (`litpath/50_ceiling/`, The Lit Path)**: 20 s, one room, one take. A slab with the word LIMIT sinks onto TALENT, DISCIPLINE and MOTIVATION. MOTIVATION drops at 5 s, TALENT sits down at 6.5, MOTIVATION comes back at 8.6 and is crushed again, both knees at 11.1, three punches, break at 16.15,
  he helps them up, the next LIMIT falls and is frame 0. Reusable: `hold(x, height)` (carrying pose from the height alone, one knee / both knees), `CM` + `camAt` (one smooth camera path that ends where it starts), slab out of pieces with the writing on them (`PC`), cracks that grow (`CR`).
  Traps: writing drawn on a texture needs `await document.fonts.load(...)` first, or it is a serif font; a head is almost as high as the raised hands (a carried thing at height H needs hips at H - 0.97); kneeling: feet 0.6-0.68 behind the hips, or the knees sink into the floor; never switch a light colour at a threshold (`op > 0.3 ? a : b`), mix it (`cm_`).
- **Video 51 (hourglass in the desert) was rejected before its render**: bright, sandy, "white day". New films stay almost black with one glowing colour.
- **Video 52 "Who Is Red? The Last Door To 2027" (`litpath/52_red/`, The Lit Path, 30 s)**: the look and hall of film 31 (its own copy of `world.js`), the mystery person named by a colour. RED kicks 2026 off DISCIPLINE, runs with him, holds the door, stays outside; his hood falls and he IS DISCIPLINE;
  he puts the hood on, the door opens, he sees himself on the ground: the last picture runs into the first. Clue from the first second: a blue band flies out of Red's hood.
  - **z-fight test for these films: `FILM=<folder> OUT=<dir> node litpath/kit/zf.mjs <from> <to> <step>`** (four at once with step 4 = every frame in about 4 minutes). It needs `if (window.ND) cam.position.x += window.ND` at the end of the film's camera and `if (window.NOTEXT) return` in `over`
    (labels move by parts of a pixel and look like faults). What is left after a fix are thin edges with a strong contrast: look at a few at 1080p, both pictures side by side, before calling them faults.
  - Faults it found, also present in film 31: two floors at one height behind the gate; a dark face behind a gold strip, seen edge-on, shines through as a hairline (take that face away); a straight headband on a round head leaves a gap (use a lathe that follows the head);
    band ends that cut into the head (`clearOf`); dashes where two limbs meet (move the outline 8 cm back in depth: `p.z += .05 / p.w`); holes in the outline of a hood (a dark inner shell).
- **Retention curve of video 31 (Studio, Dec 28, 2026, evening; 70.8 % stayed, 0:31 of 0:39)**: starts near 140 % (replays), about 118 % at 2 s, flat to 4 s, 100 % at 6 s, 88 % at 10 s, then only 88 -> 70 % from 10 to 36 s, and 70 -> 48 % in the last 3 s. What is on screen there:
  0.5-2.5 s the hero is buried under grey bodies; 3-4 s he just runs; 4.5-6.5 s he stands still in front of the phone; from 35 s an empty road with "LEAVE HIM IN 2026." for 3.5 s. So: hero never covered in the first 3 s, no empty running and no standing still before 10 s, no end card: stop within 1 s of the win, on the pose of frame 0.
- "Who Is Red?" went out with the watermark `Unmasked` (`window.MARK` in the film; default The Lit Path).
- **Video 53 "Don't Let Him In" (`litpath/53_door/`, The Lit Path, 26 s, no end text)**: a new place, a wooden cabin in a snowstorm (`cabin.js`: log walls with openings, door on a hinge with a hole and nailed boards, stove, lantern, snow outside). OLD YOU's giant arm comes through door and window, MOTIVATION quits and opens,
  DISCIPLINE goes out to him and the giant shrinks with every step; he nails the door up again and the last pose is frame 0. Built on `kit6`. Reusable: `garm` (giant hand with fingers), `ghead` (head with red eyes behind a hole), `th(t)` + `dp(t, u, y, d)` (a point on the swinging door), `HOTT` / `EYR` (glowing things keep their colour; `stick(..., { glow })` turns white).
  - Traps: `act()` looks a few frames back, so with hard cuts wrap every segment by itself (`AD`, `AM`), or the pose of the last shot leaks into the next one; whatever is dragged through a door must cross the wall inside the opening (check x at z 0); `ha` positive = turns to HIS left; names off in the flicker test (`NOTEXT`);
    gaps of a few mm between planks catch the rim light and twinkle: cover them with dark strips. `rm -f $O/*` is refused by the safety check: write into a new folder instead.
- **What holds people (public views, Dec 28, 2026, 20:47 UTC)**: "Leave The Old You" 18.0K in 28 h and "They Walked For A Year" 10.7K in 11 h are far ahead; mystery people and teams are weak ("Who Is Red" 1.1K, "Who Is Purple" 1.7K, "Ceiling" 0.8K). The strong ones share: ONE white hero called YOU, understood in one second,
  enemies from real life (phone, couch, excuses, "next year"), the goal 2027 visible from the start, and a place that keeps changing. The viewer: "get back to the viral ones". Use this shape first.
- **Films 54-56 (Dec 28, 2026)**: `54_faster` "The Old You Is Faster" (Unmasked, 32 s; OLD YOU grows with everything he eats), `55_turned` "They All Turned Back" (The Lit Path, kit5 crowd, 33 s, 2D and fast to render), `56_carried` "He Carried 2026 Into 2027" (The Lit Path, 30 s; hall and gate of 54, chain `links` / `sag` / `wrap`, stone with painted numbers).
  - Numbers built out of blocks could not be read; painted on a slab (canvas texture, a little emissive) they read at once. In a wide shot let the camera fly past the thing to the hero, or he is tiny for seconds.
  - The flicker test needs the nudge `window.ND` AFTER `cam.lookAt`; before it, it finds nothing and looks like a clean pass. Head ribbons: push every vertex out of the head (`clearR`).
  - A position key at a cut (`tr([2.4, a], [2.401, b])`) shows the OLD place for one frame, because 2.4 s is exactly a frame: put both keys 2 ms before the cut, and write `t >= cut`, never `t > cut`. Test on the finished mp4: a clean cut is one big frame-to-frame change; two in a row is a wrong frame.
- **Video 57 "Motivation Dropped Him" (`litpath/57_dropped/`, The Lit Path, 30 s, Dec 30, 2026; the viewer: "better retention ... a better hook starting with an action and a rise sfx", and "stop with old you")**: frame 0 is a sprint over a falling bridge with YOU on MOTIVATION's back, a riser climbs for 2 s and
  stops dead when the fire goes out; the last picture is the same one with the roles swapped, and its riser runs into the first.
  - Reusable: `ride` (one figure carries another), `hang`, `world` with falling slabs (`CF` / `TF` / `GAP`), the blue band as a thing (`bandAt`), `beside` (a name next to the head), `riser()` in `sound.py`. A riser is only heard when the music under it is turned down first (32 % at 0.4 s, back up at 1.9 s).
  - `kit6` heads close to the camera are round now (`BIG`), and the digits of `year` are smooth curves.
  - Traps: somebody who is pulled up must end more than 1 m from the other one, or the kneeling figure leans into their body and it reads wrong; flames hide the face of a rider: smaller fire, rider's head further to the side.
- **Films 58-66, ten in one go with 57 (Dec 30, 2026; the viewer: "Make all 10 bro 5 for one 5 one")**: The Lit Path 58 bed on a snow slope, 59 volcano "Never Let Go", 60 prison "They Locked Obsession Up", 61 frozen lake "One Arrow Left" (an arrow instead of a gun);
  Unmasked 62 Blue = PAIN (roofs), 63 Black = FEAR (jeep), 64 White = YOU (dragon), 65 Gold = EGO (boat in a storm), 66 "Talent Fell Asleep" (temple, TIME is a rolling stone ball). All 27-28 s: action in frame 0, a riser that stops dead at about 1.9 s, no old you, the last picture runs into the first.
  - Shared: `litpath/kit6/crew.js` (`who`, `hooded`, `say`, `cams`, puffs, shards, `Cloth`, `peaks`, `night`, `y27`) and `litpath/kit/riser.py` (`riser`, `effects`, `bed`, `end`). A film is one `film.js` + `sound.py` on top of them.
  - Traps: a pose key with the value `undefined` crashes `blend` (spread it in afterwards: `...(k > 0 ? { wR } : {})`); a crash shows only as missing cells in the motion strip, so count them. `mat` ignores vertex colours (sea = a gradient map with uv.y as the colour). More instances than the limit of a `Lots` vanish without an error.
    Lamps tied to the nearest torch jump when the nearest one changes: let the lamps travel with the runner. A camera next to a boat follows the boat's height. The default `dust` is blue-grey: use an own `Puffs` colour in warm places.
  - A loud mix can peak at +2.7 dB after AAC although the wav is at -1.3: measure the finished mp4, and repack the sound 1.5-3.5 dB lower at 320k (picture copied) when it is over -0.8.
  - Last check on every finished mp4: the whole film at 6 pictures a second plus every frame round each big change (`cutck.py`). It found what the 2.5-a-second strips missed: a falling rock that swallowed the camera, a dragon and a gate that vanished before the explosion covered them
    (put a flash, dust and pieces over the WHOLE thing from its first frame), a key that ended one frame after its cut. `$SP/re63.sh` = the way to render single parts again and join them without a new encode.
- **Study of Dec 31, 2026 (public views, 16:00 UTC)**: ours: "The Old You Is Faster" 48K, "They Walked For A Year" 36K, "Leave The Old You" 23K, "They All Turned Back" 18K; colour mysteries (Purple, Red, Blue) and contests 1-2K, "Talent Fell Asleep" 6K in a day.
  The week's hits of others are small HUMAN stories in clear pictures: helped a rival and was kicked (`5Sn_7uEjzpY`, 6.6M in 2 days, 11K subscribers), "He Got 97%. His Dad Only Saw The Missing 3" 2.3M, "Why Did He Turn Back at the Finish Line?" 543K in 20 h (3K subscribers).
  Shape of the 6.6M one: loses by 0.01 s (frame 0), promise to his dad, falls in training, gets up, rematch, betrayed at 0:24, justice at 0:28, win at 0:35, the promise kept in the last picture. New picture or line every 2-4 s, 1-3 words of text, fast beat from the first second to the last.
  Next films: one hero, somebody he does it for, a betrayal or an injustice at about 60 %, a win that feels fair. After Jan 1 no more "leave 2026": use day 1, January, 2027 has started.
- **Music the viewer wants: it rises.** Plan: beat from 0.0, one new layer at every step of the story, almost silence at the lowest point (about 1 s), a riser of 2-3 s, the drop exactly on the move that wins, the biggest part until the end.
- **Films 67-76, ten more (Dec 31, 2026; "Do all those 5" ... "All 10")**: The Lit Path 67 January 2, 69 mom's ring, 71 cut rope, 73 bell (Day 1), 75 the seat; Unmasked 68 Comfort, 70 locked door, 72 shortcut, 74 storm, 76 0.01 seconds. Small human stories: a hook in frame 0, a betrayal at about 50-60 %,
  almost silence, a rise, the drop on the winning move at about 17 s, a kind or proud answer, back into frame 0. Shared: `litpath/kit6/land.js` (road, rain, houses, `grp` = a thing out of boxes, `arch`, `track`, `one` = crowd) and the class `Rise` in `litpath/kit/riser.py` (`climb` = the music that rises).
  - **Directions**: `a` = 0 looks to -z, `a` > 0 turns to +x, `a` < 0 to -x; with the camera at smaller z, +x is LEFT in the picture. In films 74 and 75 everybody first looked away from each other: check who looks at whom in every talk scene.
  - Traps: set `['road']` shows a white ground if `road()` is not called (use `[]`); puffs above the ground are flat white streaks (y 0.05); written signs: `document.fonts.load('800 100px Lab')` first and `MeshBasicMaterial`; a colour for `one()` must go through `Q.C_`; a finish tape near the lens becomes a red bar (thin, posts far outside).
    A slow-motion curve must be 0 at the moment of the hit, or the line stands 2 m off. A golden glow at a finish fades with the camera distance.
  - Found only on the finished films: a post or tape next to the lens hides the hero in the hook (leave out things nearer than the hero, thin the tape by its distance to the camera); a bubble over a name or a scoreboard (`up` 40-46, boards higher); a speaker who is out of the picture. Look at the 6-a-second sheet for these three every time.
- **Video 77 "He Sold Everything" (`litpath/77_house/`, The Lit Path, 32 s, Dec 31, 2026; the viewer sent "His Dad Said Get A Real Job" by Hardway Animated: "i wanna make this now with house light sky etc")**: that type = painted 2D rooms full of things, thick ink, one warm lamp and dark corners, a bright edge
  on the figures towards the light, clothes (cap, moustache, uniform), rain at the window. Own story, never the reference's: dad says no, then things vanish from the house, the letter says PAID, the pawn shop window shows where they went. Kit **`litpath/kit7/`**: `paint.js` (`man`, `light`, `beam`, `cached`, `bubble`, `play`), `house.js` (furniture, `plane`, `moon`, `cloud`).
  - `light()` multiplies everything drawn before it: draw what must stay bright (framed plane, neon) after it. A place is one function painted once with `cached`; windows are cut out with `destination-out`, so the sky moves behind them. Raised hands of a runner go in front (x 0.5), or they cover his face. A grid in the small motion sheets is only the scaling: check at 1080 before looking for it.
- **Video 78 "I Already Ate" (`litpath/78_ate/`, Unmasked, 49.5 s, Jan 1, 2027; the viewer: "45+ sec video rise up ... zoom in zoom out peak video")**: same kit7 look. Mom gives her plate away with the same three words four times; he sees the truth through the window; he buys the restaurant she mopped, calls it MOM'S and says her words back to her.
  - Reusable: `front(window, s0, sky, inner, art, after)` = the camera flies through a window without a cut (the front grows faster than the room behind it; glows get `q` and fade when it is close), `mom`, `chef`, `diner`, `plate`, `homeF`, `restF(0 open / 1 for sale / 2 MOM'S)`.
  - A rising track needs an envelope at the end of `sound.py`: everything before the drop 3-5 dB lower, or the drop is not heard as one. Check the level second by second. Wind beds and `gust` were louder than the music at first.
- **Video 79 "She Lied Every Night" (`litpath/79_lied/`, Unmasked, 45.3 s, Jan 1, 2027; the viewer: "make a new hook ... improve the thing you don't like in the last video")**: second version of 78. Frame 0: the only plate flies through the air and mom dives for it, caught a hand above the floor when the riser stops;
  the last picture is the same one with him as the cook who trips. Also new: her stomach growls after "I already ate" (the lie is seen), a cloth falls off the MOM'S sign when SHE stands in front of it (the reveal belongs to the person it is for), closer cameras so that the table never looks the same twice, no zoom out used twice.
  - Reusable: `flight(t, f, w)` + `dive(f)` (a body in the air and sliding on the floor: `rot` turns the whole figure, and a POSITIVE `hd` lifts the head back up), `street`, and `SH` = a list of [length, draw] so that old shots run on their own old clock with another speed or order.
