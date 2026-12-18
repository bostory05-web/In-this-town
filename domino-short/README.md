# PHYSICS UNLEASHED — Each Domino Is 1.5× Bigger

A ~23.7 s, 1080×1920, 30 fps YouTube Short. Fourteen dominoes, each 1.5× larger than
the last, go from **5 cm (4 g)** to **9.7 m (32 tonnes)**, all knocked over by a fingertip-sized push.

**Final video:** `out/domino_chain.mp4`

## Physics (`src/sim.js`)
- Domino amplification (L. Whitehead, 1983): a falling domino can topple one about
  1.5× larger in every dimension. The chain is fully simulated in Rapier at a 1/2000 s step.
- Wooden dominoes (700 kg/m³), height : width : thickness = 1 : 0.5 : 0.10, a face-to-face
  gap of 0.55× the striker's height, friction 0.25.
- The first domino is pushed by a slim kinematic rod moving at 0.25 m/s, like a fingertip.
- Parameter sweep: 1.25× chains work at any thickness, while 1.5× needs a slim domino. With
  thickness 0.16 the chain stalls at #3; with 0.10 it propagates at every spacing tested.
  The energy needed to tip a domino scales with thickness².
- Strike interval grows about 1.22× per domino (√1.5): bigger dominoes fall slower. The last
  strike is at 9.9 s, and the giant's top hits the floor at 13.06 s at 15 m/s.

## Edit & camera (`src/edit.js`)
- **One fixed viewing direction** (oblique side view) for the whole video.
- A single smoothed pull-back keeps the active domino and the next, bigger one in frame.
  There are no cuts except the hook, no rotation and no shake.
- A time-warp plays the small dominoes in slow motion and the big ones in real time
  (rate ∝ √height). Motion blur uses 3 sub-frames per frame.
- The hook is a flash-forward of the giant falling. The ending slowly pulls back to reveal the chain.

## Sound (`audio/synth.mjs`)
Every strike is a wooden knock whose pitch falls with domino size (from a 3 kHz tick to a
~100 Hz thud, with sub-bass for the heavy ones). It is paired with an ascending marimba note,
building to a massive slam and a final chord.

## Run
```
npm install
npm run render
```
