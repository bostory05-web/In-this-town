"""Render still frames at given times: python3 preview.py OUTDIR t1 t2 ..."""
import sys
from film import render_frame
from toon import FPS
out = sys.argv[1]
for ts in sys.argv[2:]:
    f = int(round(float(ts) * FPS))
    render_frame(f).write_to_png(f"{out}/f_{float(ts):05.2f}.png")
