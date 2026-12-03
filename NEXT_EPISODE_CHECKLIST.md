# Next episode: must-fix list (from viewer feedback on Ep 1–3)

## Direction for Episode 4 (from the user)
- Something NEW, not just a new crew: a treasure hunt 🪙.
- Sunny, beautiful weather on a tropical island: bright sun, turquoise water, white sand, palms,
  jungle. The opposite of Ep 3's cold fog. It must look different from Ep 2's island too.
- New look, new type of story, new music feel; keep the new natural voice.

Do these BEFORE making the next episode's shots.

## 1. Z-fighting / flicker: everywhere (faces, hands, props, sets)
- Eyes (people.js): the pupil (r 0.0358) and catch-light (0.040) stick out past the eyelids (0.0345),
  so they poke through when a character blinks or squints. The upper and lower lids are only 0.3 mm
  apart (0.0345 / 0.0342), so they flicker where they overlap. The iris is a squashed sphere that cuts
  the eyeball at a shallow angle, giving a jagged, shimmering edge. Fix: make the iris, pupil and
  catch-light caps that sit on the eyeball's surface, keep everything ≥2 mm inside the lids, and put
  the lids ≥1 mm apart.
- Brows float off the forehead when raised: brow z must follow the head surface.
- Eye patch (Marek) is shallower than the eyeball: drop that eye or deepen the patch.
- Hands, clothes, hats, props: audit every pair of surfaces that are nearly touching (≤1 mm) or
  stacked on each other. Nothing coplanar, nothing crossing at shallow angles.
- Thin, distant things (rigging, stripes, water glints) shimmer: thicken them or fade them with distance.

## 2. Hands not touching what they hold
- Hands float away from books or go inside them. Fix: parent held props to the hand grip; for things
  that stay put (book on a table, rail), aim the arm (IK) at an exact contact point on the object's surface.
- Contact check script: measure the hand-to-surface gap on every frame, and flag a float > 1 cm or any
  penetration.

## 3. QA before the final render
- Flicker scan on EVERY frame of a low-res test render (not 2 samples per shot).
- Close-up still sheet of every face and every hand contact → send to the user BEFORE the final render.
