# He Had to Hold In a Sneeze in the Quietest Library Ever (45 s, SFX only, loops)

Awkward Cartoon Universe short paced like the Free Pizza video: frame 1 shows the rule (SILENCE, the NOISE
METER, the librarian's glare) and the problem (a dust bunny drifting toward Gus's nose). TRICK #1 (finger under
the nose -- works, until he shuts the dusty book: POOF) -> her "SHHHH!" is the only thing that moves the meter;
TRICK #2 (pinch it shut -- the sneeze escapes out of his ears: pft) -> THE MASTER PLAN (tiptoe, squeaky board,
slow-mo leap over the book cart, out the EXIT) -> outside... nothing. He walks back in: SNEEZE: GONE. Twist:
he opens the book, one more dust bunny: ACHOOOO -- every book blasts off the shelves, the meter explodes. Her
sneeze is bigger: everything flies back into place. "shhh." NOISE FINE $500 on his forehead. Crying zoom, pull
back to frame 0.

- `lib.py` library + outside sets, books, props   - `film.py` shot list (`render_frame`)
- `audio.py` synthesized SFX + original beds       - `render.py OUT.mp4` renders + mixes (-14 LUFS, limiter)
- `python3 preview.py DIR t1 t2 ...` writes still frames
