# PHYSICS UNLEASHED — Perfect Fit

A ~20 s, 1080×1920, 30 fps "oddly satisfying" Short shot from **one fixed camera**.
Seven glossy shapes are dropped slightly misaligned onto plates with matching holes:
circle, square, triangle, star, heart, gear and jigsaw piece. Each hole has a small
chamfer, so the piece catches, self-aligns and slips through.

**Final video:** `out/perfect_fit.mp4`

## Physics (`src/sim.js`, `src/shapes.js`)
- **Rapier rigid bodies at a 1/1200 s step.** Each plate is an exact triangle mesh of a
  7 cm slab with a 14 mm × 45° chamfered hole. Each piece is a compound of convex prisms
  (Hertel–Mehlhorn merge of the outline's triangulation).
- **Clearance:** 3 mm between piece and hole (circle 5 mm, jigsaw 1.8 mm, the tightest).
- **Release:** each piece drops 20 cm with a few degrees of yaw/tilt and a few mm of offset.
  The precompute step (`sim/precompute.mjs`) verifies that every piece really passes, and
  tries nearby release settings if one jams. Tight fits are genuinely sensitive; the circle
  can wedge like a coin.
- **Measured times from contact to slipping in:**

| Shape | Time |
|---|---|
| Circle | 0.31 s |
| Square | 0.40 s |
| Triangle | 0.43 s |
| Star | 0.76 s |
| Heart | 0.75 s |
| Gear | 0.80 s (it ratchets) |
| Jigsaw | 1.04 s (the struggle) |

## Edit
- **Hook:** the jigsaw fighting the chamfer, with "WILL IT FIT?"
- **Each station:** the plate slides in while a gripper lowers the piece, then releases it
  and the simulated fit plays at 0.6× speed. The jigsaw gets extra slow motion as it slips in.
- **Overlay:** progress dots in each shape's colour.
- **Ending:** "PERFECT FIT. / MOST SATISFYING?"

## Sound (`audio/synth.mjs`)
ASMR, generated from the simulation's events:
- plastic taps on each contact
- a "shhk" as the piece slides in
- a "thunk-pop" as it drops through
- a chime that rises one note per shape
- rail slides and latch clicks
- a soft lo-fi pad underneath

## Run
```
npm install
node sim/precompute.mjs   # Rapier simulation -> build/sim.json
npm run render
```
