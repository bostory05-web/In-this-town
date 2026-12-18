# PHYSICS UNLEASHED — Same Ball, 5 Planets

A 20 s, 1080×1920, 30 fps YouTube Short shot with **one fixed camera** from start to end.
The same ball is dropped 4 m inside five evacuated glass tubes. Without air, surface gravity
is the only thing that differs: Moon 1.62, Mars 3.71, Earth 9.81, Jupiter 24.79 and Sun 274 m/s².

**Final video:** `out/planet_drop.mp4`

| Time | Scene |
|---|---|
| 0–1.3 s | Hook: a flash-forward of the glass round in slow motion. The Sun's ball explodes at t = 0.17 s while the others have barely moved. "SAME BALL. 5 PLANETS." |
| 1.3–2.9 s | Lane labels pop in. "WHICH ONE HITS FIRST?" |
| 2.9–9.3 s | Steel ball at 0.5× speed with a live clock. Landing times and places: Sun 0.17 s, Jupiter 0.57, Earth 0.90, Mars 1.47, Moon 2.22. The Sun's 47 m/s impact breaks the steel landing plate. |
| 9.3–16.6 s | Glass ball (breaks above 7 m/s). It survives on the Moon (4 m/s) and Mars (5 m/s), and shatters on Earth, Jupiter and the Sun. |
| 16.6–20 s | Hold on the result. "WHICH PLANET WOULD YOU SURVIVE?" |

## Physics
- **Rapier, one world per lane:** each lane uses that body's gravity, at a 1/2400 s step
  with continuous collision detection. Simulated landing times match √(2h/g) to the millisecond.
- **Fracture:** Voronoi shards (convex hulls of sampled cells). The glass ball breaks above
  7 m/s impact speed and the steel plate above 30 m/s. The shards keep the body's momentum
  plus an outward burst and stay inside the tube.
- **No dust:** the tubes are evacuated, so there's no air for dust to hang in. Breaks only
  throw fragments and hot glints.
- **Same bounce height:** the bounce height is the same fraction of the drop on every planet
  (restitution doesn't depend on g), but the tempo differs.

## Run
```
npm install
npm run render   # simulate (in the page) + render frames + audio + FFmpeg
```
