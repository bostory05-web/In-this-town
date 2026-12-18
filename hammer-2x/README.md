# Hammer 2× — every hit, the hammer gets twice as heavy

YouTube Short (1080×1920, 30 fps, 19.3 s). It starts with a 1 kg hammer, and the mass doubles on every hit: nail → walnut → glass bottle → brick → phone → bowling ball → concrete block → steel anvil. The anvil survives 128 kg; at 256 kg the bench breaks, at 512 kg the floor cracks, and at 1,024 kg the floor gives way.

- `sim/simulate.mjs` — Rapier rigid-body sim (Voronoi convex fracture, energy thresholds) → `build/sim.bin` + `build/meta.json`
- `src/main.js` — Three.js renderer + HUD, deterministic per frame
- `audio/synth.mjs` — procedural material-specific impact sounds
- `render/render.mjs` — headless Chromium frames + ffmpeg → `out/hammer_2x.mp4`

Run: `node sim/simulate.mjs && node render/render.mjs --workers 3`
