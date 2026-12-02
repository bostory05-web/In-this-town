# PHYSICS UNLEASHED — What If Water Became 100× Heavier?

A 22.5 s, 1080×1920, 30 fps YouTube Short. There is **no text of any kind** and **one locked
side camera**. The same 1.6 m³ water column is dropped onto a lab floor four times, with the
liquid's density set to 1×, 10×, 50× and 100× that of water.

**Final video:** `out/water_100x.mp4`

## What actually changes (and what doesn't)
This is a hypothetical simulation. Incompressible flow under gravity does not depend on the
liquid's density, so the column falls exactly the same way in every stage. Nothing is faked as
"falling faster". What density does change, and what the simulation shows:

| Effect | Why it scales | Result in the video |
|---|---|---|
| Momentum and pressure on objects | particle mass ×N | 1×: only the light bin and cone slide; 10×: crates thrown, the 130 kg concrete block shoved 2.5 m; 50×: the 200 kg steel cylinder moves; 100×: everything is blasted away |
| Load on the floor | impact pressure ∝ ρv² | 1×/10×: tiles intact; 50×: 4 tiles crack; 100×: 4 cracked + 4 shattered into flying shards |
| Air drag on spray | drag acceleration ∝ ρ_air/ρ_liquid | heavy droplets fly farther and stay coherent |
| Buoyancy | pressure ∝ ρ | heavy water lifts and floats dense props |

## How it works
- **Fluid:** Position-Based Fluids (`sim/fluid.mjs`) with about 17k particles at 4.5 cm spacing,
  a 1/300 s step and 4 constraint iterations. It includes mild cohesion, XSPH viscosity,
  floor wetting/adhesion and drag on isolated droplets.
- **Rigid bodies:** Rapier props and tile shards, with **two-way coupling**: the inward
  momentum of each particle is transferred to the body as an impulse at the contact point,
  plus flow drag.
- **Tiles:** the floor load is measured per ceramic tile (smoothed tile-averaged pressure).
  A tile cracks above 0.12 MPa and shatters above 0.30 MPa.
- **Spray:** secondary droplets are spawned only where the liquid is actually splashing. They
  are ballistic, with air drag ∝ 1/N.
- **Rendering (`src/`):**
  - The water surface is rebuilt every frame from particles with a smoothed field and
    marching cubes, using refractive water shading.
  - The shallow floor film is a heightfield computed from local particle volume.
  - The floor darkens and turns glossy wherever water has reached it.
  - Stages crossfade from the same fixed camera.
- **Sound (`audio/synth.mjs`):** everything is synthesized from the simulation events: impact
  splashes with deeper booms for heavier water, a flow/splash bed driven by the momentum
  delivered to the floor each frame, droplet patter, prop knocks and clangs, tile cracks and
  shatters, and a subtle pad.

## Run
```
npm install
npm run render     # simulate 4 stages in parallel (~3 min) + render + audio + FFmpeg
```
