# PHYSICS UNLEASHED — Every Bounce Makes It 2× Bigger

A ~20 s, 1080×1920, 30 fps YouTube Short. The ball doubles its radius every time it
touches the ground: 1× → 2× → 4× → 8× → 16× → 32× → 64× (a 19 m ball with 262,144× the mass).

**Final video:** `out/doubling_ball.mp4`  ·  edit/physics report: `out/edit_report.json`

## How it works
- **Physics (`src/sim.js`)**: Rapier rigid bodies at a fixed 1/600 s substep with CCD. Ball↔ground
  collisions are detected from Rapier collision events. On each contact:
  1. The collider radius eases to 2× over 0.14 s (`setRadius`), with a slight overshoot.
  2. The body is lifted by the radius change, so the contact point stays put and nothing clips.
  3. Mass is recomputed from the collider at constant density, so it is exactly ×8 per doubling.
  4. Bounce energy uses a stylised "super-restitution" that sets the next apex to a few
     radii, so the escalation stays readable.
  5. A ground shock makes the props on the platform hop and scatter.
  The platform, props and ball all collide for real.
- **Deterministic sampling**: the whole experiment is simulated once and every substep is stored.
  Every video frame is a pure function of time, which is what makes these possible:
  speed ramps, slow motion, the flash-forward hook, the freeze-frame and
  3-sub-frame **motion blur** (180° shutter).
- **Edit (`src/edit.js`)**: about 20 shots, each 0.5–1.5 s, built from the simulated impact
  times. Each shot maps a video interval to a simulation interval and has its own camera
  move (tracking, low angles, close-ups locked to the old size so the doubling is visible,
  fast pull-backs, wide shots over the toy town and the 40 m scale tower).
- **FX (`src/fx.js`)**: dust bursts, ground shockwaves, glowing scale rings and a ghost of the
  previous size. All of them are evaluated analytically from simulation time.
- **Sound (`audio/synth.mjs`)**: all audio is synthesized in code from the event list, so
  there are no samples or licensing issues. Bounces get deeper with size, an ascending
  power-up cue plays on each doubling, whooshes play on cuts, and a 128 BPM beat builds
  with each level. There is a beat of silence before the final impact, then a massive hit
  and a freeze sting.

## Render
```
npm install
npm run render     # -> out/doubling_ball.mp4  (3 headless Chromium workers + FFmpeg)
npm run preview    # stills -> out/preview/
```
