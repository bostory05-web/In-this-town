# I MADE GRAVITY 10× STRONGER EVERY SECOND — YouTube Short

A 40-second, 1080×1920, 30 fps physics Short. Every object is a real rigid body
simulated with **Rapier**. The scenes are rendered with **Three.js** in headless Chromium
one frame at a time, the soundtrack is synthesized from the simulation's own impact log,
and **FFmpeg** encodes the result as H.264/AAC.

**Final video:** `out/gravity_100x.mp4`  ·  QC report: `out/qc_report.json`

## Storyboard (as rendered)

| Time | Scene | Gravity | What happens |
|---|---|---|---|
| 0–3 s | Hook | 1× | A ball floats while the title pops in, then drops. The camera follows it into a slow-mo bounce. |
| 3–8 s | Normal gravity | 1× | Six rubber balls drop and bounce. Slow-mo low close-up. |
| 8–17 s | Rising | 2× → 5× → 10× | The same five objects (rubber, tennis, wood, glass, steel) each time, from the same 2 m height. Bounces get lower. Glass fails at 10×. |
| 17–29 s | Extreme | 20× → 50× → 100× | 3×3 test grids on the reinforced platform. Wood splits at 20× and concrete cracks at 50×. Sparks, dust, camera shake, up to 20× slow motion. |
| 29–40 s | Finale | 100× | The field resets and charges up to 100×. 64 objects are released together in 25× slow motion, then a freeze-frame bullet-time orbit with "WOULD YOU SURVIVE 100× GRAVITY?". |

## Physics model (`src/physics.js`, `src/materials.js`)
- Rapier rigid bodies with CCD and a fixed 1/1200 s substep (subdivided evenly in slow motion), so the simulation stays stable at 981 m/s².
- Each material has its own density, friction, restitution and fracture threshold.
- Restitution falls as impact speed rises (`e(v) = e0 / (1 + (v/vc)^p)`), so balls bounce less as gravity grows. Resting contacts are made inelastic so objects can settle without jitter.
- Brittle objects (glass 17 m/s, wood 26 m/s, concrete 40 m/s) break into dynamic fragments when the impact speed exceeds their threshold. That is why glass first fails at 10×, wood at 20× and concrete at 50×. The fragments inherit the parent's velocity and spin.
- The on-screen "impact speed ×N" lines are √g, which is what a fixed drop height gives.

## Layout
```
src/constants.js   video + sim constants
src/timeline.js    scene timing, gravity, slow-motion curves, objects, camera shots, captions
src/physics.js     Rapier world, restitution model, impact detection, fracture
src/materials.js   physical material table + PBR render materials / procedural textures
src/scene.js       lab environment, lights, reinforced platform, drop rig, height scale
src/camera.js      shot system, smoothing, trauma camera shake
src/effects.js     dust, sparks, glass glints (advance in simulation time)
src/overlay.js     HUD, captions, titles, vignette, flashes
src/main.js        deterministic frame loop (window.__frame(n))
audio/synth.mjs    procedural sound design + music from the event log
render/render.mjs  bundle → render frames (parallel) → synth audio → FFmpeg
```

## Render
```
npm install
npm run render            # full video -> out/gravity_100x.mp4 (~10 min on 4 CPUs, software WebGL)
npm run preview           # a few stills -> out/preview/
node render/render.mjs --range 0-90   # quick partial test
```
Requires Node 18+, FFmpeg and Playwright's Chromium.

Every frame is a pure function of the frame index. Each scene resets the world and
re-simulates from its first frame, so scenes can render in parallel and still give
identical results.
