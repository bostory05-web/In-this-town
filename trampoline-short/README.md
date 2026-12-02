# PHYSICS UNLEASHED — Giant Metal Ball vs Trampoline

A ~23.6 s, 1080×1920, 30 fps YouTube Short. Hollow 1 m steel balls weighing 100, 250, 500
and 1000 kg are dropped 2 m onto a 4.4 m trampoline.

**Final video:** `out/metal_ball_vs_trampoline.mp4`  ·  report: `out/edit_report.json`

## Physics (`sim/simulate.mjs`)
- **Rigid bodies (Rapier):** the ball, floor, frame ring and the snapped springs, which fly
  off as debris. Each ball is a hollow shell with the same 1 m diameter. Only the wall
  thickness (4, 10, 20, 41 mm) changes, so **mass is the single variable** in the experiment.
- **Trampoline (custom mass–spring soft body):**
  - A 1,115-node triangulated polypropylene mat: stiff in tension, buckles in compression, with damping.
  - Attached to the frame by **64 pre-tensioned coil springs** (7 kN/m, tension-only, damped).
- **Two-way coupling:** penalty contact between the ball and the mat nodes. The reaction
  force goes onto the Rapier ball every 1/20,000 s substep.
- **Material limits:**
  - Each spring fails past its yield length (0.47 m ±3% manufacturing variance), releasing
    its stored energy as recoil.
  - The fabric tears above 16% strain.
  - The frame stands on 1.3 m test-rig legs, so the heavy balls load the springs instead of
    simply bottoming out on the floor.

| Ball | Max stretch | Peak spring length | Result |
|---|---|---|---|
| 100 kg | 0.75 m | 0.33 m | bounces 1.75 m |
| 250 kg | 0.98 m | 0.38 m | bounces 1.81 m |
| 500 kg | 1.20 m | 0.458 m (97% of limit) | holds and bounces |
| 1000 kg | floor | > yield | 60 of 64 springs fail in about 10 ms; the ball hits the floor |

The simulation is precomputed once and stored at 240 Hz. Each video frame samples it, which
gives deterministic slow motion and real motion blur (3 sub-frames per frame).

## Edit & camera (`src/edit.js`)
There are four fixed set-ups (main wide, slightly closer, side view, slightly higher), each
with only subtle zooms. There is no camera shake or orbiting. Experiments crossfade into each other.

## Sound (`audio/synth.mjs`)
All audio is synthesized in code from the simulation's contact, stretch, spring-snap and floor
events: metallic impacts, fabric stretch and creak, a ringing spring choir, snaps and a deep
floor impact, under a subtle pad.

## Run
```
npm install
npm run render        # simulate (~1 min) + render frames + audio + FFmpeg
```
