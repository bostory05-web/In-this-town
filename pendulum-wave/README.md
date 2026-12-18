# PHYSICS UNLEASHED — Pendulum Wave (seamless 20 s loop)

15 pendulums on Rapier revolute joints. Pendulum *i* makes exactly 16 + *i* swings in 20 s,
so the row drifts through snakes, waves and crossing patterns and **realigns perfectly at 20 s**.
The video covers exactly one cycle, so it loops seamlessly.

- **Lengths:** solved for a compound pendulum (a sphere on a rod) at a finite 13° amplitude, then
  calibrated against the simulation itself until the period error is 0.0000%. The loop
  mismatch after 20 s is 0.005°. Lengths run from 38.6 cm down to 10.9 cm.
- **Rendering:** one fixed camera looking down the row, bifilar strings, rainbow bobs and
  3-sub-frame motion blur.
- **Sound:** every pendulum plays its own pentatonic note at the front of each swing, so the
  visual pattern is audible and resolves into a chord when the pendulums are in sync.

**Final video:** `out/pendulum_wave.mp4`

```
npm install
node sim/precompute.mjs
npm run render
```
