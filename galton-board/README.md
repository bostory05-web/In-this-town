# PHYSICS UNLEASHED — Galton Board

A 18.8 s, 1080×1920 Short filmed from one fixed camera. 1,000 glass beads fall through 12 rows of
brass pegs into 13 bins and always form a bell curve. Each bead is coloured by when it was
released, so the bins fill with rainbow layers.

- **Physics:** Rapier at a 1/900 s step. The beads sit between two glass panes, two layers deep.
  The pegs are full-width staggered rows with half-pegs at the walls. Bead damping models
  friction against the glass, tuned until the bins match the binomial distribution.
  Final bins: 10 7 16 40 72 196 302 211 74 32 17 15 8.
- **Edit:** the hook shows the finished curve, then a fast rewind. The pour plays at 1×, then 1.7×.
  The ending draws the normal curve, scaled to the real pile height.
- **Sound:** granular peg clicks and pile ticks driven by the per-frame contact counts, a
  rewind sweep, and a chime when the curve appears.

**Final video:** `out/galton_board.mp4`
```
npm install && node sim/simulate.mjs && npm run render
```
