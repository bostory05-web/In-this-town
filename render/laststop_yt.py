#!/usr/bin/env python3
"""writes output/Town_Last_Stop_youtube.md with chapters from the final shot list"""
S = {l.split('\t')[3].strip(): float(l.split('\t')[0]) for l in open('build/eplaststop/shots.txt') if l[:1].isdigit()}
C = [(None, 'The bus that comes at midnight'), ('max1', 'My brother Leo'), ('driver1', 'Three rules'), ('morning1', 'Stop 1: Smile, or else'), ('second1', 'Stop 2: The children are in charge'), ('third1', 'Stop 3: Always yesterday'), ('two', 'Stop 4: Everything falls up'), ('last1', 'The last stop'), ('sixty1', 'Sixty years'), ('drive1', 'Back to Tuesday'), ('small1', 'One minute before midnight'), ('thirty1', "I'm thirty now")]
ch = '\n'.join(f'{int(t) // 60}:{int(t) % 60:02d} {n}' for t, n in ((S[k] if k else 0, n) for k, n in C))
open('output/Town_Last_Stop_youtube.md', 'w').write(f'''# The Last Stop: YouTube copy (long video, 16:9)

**Title (pick one)**
1. In This Town, a Bus Comes at Midnight. Nobody Ever Comes Back.
2. The Midnight Bus Took My Brother, So I Got On
3. The Last Stop | An "In This Town" Story

**Description**
In this town, a bus comes at midnight. Nobody knows where it goes. We only know that nobody ever comes back.
On Tuesday, it took my little brother. On Wednesday, I got on.

There are three rules: never talk to the driver, the bus never turns around, and every ticket can pull the cord only once.

If you had one pull, which stop would you choose? 👇

{ch}

Voices built from LibriTTS-R (CC BY 4.0), based on LibriVox recordings.

#inthistown #animation #story #storytime #animatedstory #3danimation #cartoon #plottwist #mystery

**Tags**
in this town, the last stop, midnight bus, bus that never comes back, mystery bus, animated story, animated short film, story animation, 3d animated story, time travel story, brothers story, plot twist story, emotional animated short film, scary bus story, bedtime mystery story, storytime animation, cartoon story, short film, nobody comes back

**Pinned comment**
One ticket, one pull of the cord. Would you stop in the town that always smiles, the town where kids are in charge, or in yesterday? 🚌 (And when did you know who the driver was?)

**When uploading:** upload it as a normal video, not a Short, with the thumbnail `Town_Last_Stop_thumbnail.png`. The narrator is an AI voice (sample 01, the one you picked), so tick the altered or synthetic content box if YouTube asks. The sounds are CC0 (`audio/sfx/README.md`).
''')
print(ch)
