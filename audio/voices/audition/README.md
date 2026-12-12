# Masked villain voice auditions (Dec 2026)

Same line for both: "Kneel before me, pirates. This ship now belongs to Doom." Chatterbox, exaggeration 0.55,
cfg_weight 0.5, no pitch shifting, dry. References are ~14 s of one LibriTTS-R reader each (CC BY 4.0):

- VOICE 1: reader 1188 (clips 1188_133604_000040_000003 + 1188_133604_000028_000003), very deep and cold, about 116 Hz.
- VOICE 2: reader 7127 (clips 7127_75947_000079_000001 + 7127_75947_000061_000000), deep and dramatic, about 128 Hz.

Both are distinct from the cast (voice-print similarity to the captain 0.76 / 0.68; recast if >= 0.86).
When the viewer picks one, add it to cast.json as an actor (ref = this reference), then `voicebank.py lock`.
Made with audio/villain_voices.py; clips: output/Lost_Legends_Villain_Voice1.mp4 / Voice2.mp4.

# Speed (IShowSpeed fan-parody cartoon) voice auditions (Dec 2026)

NOT his real voice: two human-based Chatterbox clones of LibriTTS-R readers (CC BY 4.0), same line for both:
"Yo, chat! I'm on a real pirate ship! Let's go! Woof! Woof!" Exaggeration 0.7, cfg_weight 0.4, no pitch shifting, dry.

- VOICE 1: reader 260 (clips 260_123440_000002_000004, _000022_000000, _000023_000001, 260_123286_000012_000001),
  high and excitable, about 205 Hz (take 3, voice-print similarity to its reference 0.93).
- VOICE 2: reader 2086 (clips 2086_149220_000026_000003, _000023_000000, _000043_000000, _000026_000000),
  lower and quicker, about 155 Hz (take 1, 0.89; take 0 scored higher but its bark came out as "Oof").

Made with audio/speed_voices.py; clips: output/Lost_Legends_Speed_Voice1.mp4 / Voice2.mp4 (talking close-ups, EP=speed).
