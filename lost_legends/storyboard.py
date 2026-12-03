"""Storyboard sheet: one frame from the middle of every shot of the finished film, with timings.

usage: python3 storyboard.py FILM.mp4 OUT.png
"""
import os
import subprocess
import sys
import tempfile
import cairo

from ink import text

BOARD = [  # (start, end, scene, description)
    (0.0, 2.7, 1, "Aerial: fog parts over the village"), (2.7, 4.7, 1, "Empty street, laundry, swinging sign"),
    (4.7, 7.35, 1, "Untouched dinner, candle burning"), (7.35, 10.2, 2, "Traveler walks in (tracking)"),
    (10.2, 11.75, 2, "OTS: the door is unlocked"), (11.75, 13.0, 2, "Fire burning, chair rocking"),
    (13.0, 14.2, 2, "Close-up: nervous glance"), (14.2, 15.3, 3, "Wall clock: 3:17"),
    (15.3, 16.4, 3, "Mantel clock: 3:17"), (16.4, 17.5, 3, "Grandfather clock: 3:17"),
    (17.5, 19.95, 3, "Pocket watch ticks... stops"), (19.95, 20.9, 3, "Reaction"),
    (20.9, 24.1, 4, "Floorboard pried; diary"), (24.1, 26.4, 4, "Pages turn"),
    (26.4, 28.9, 4, "Final entry + entrance drawing"), (28.9, 31.2, 5, "Down the stairs, lantern"),
    (31.2, 32.5, 5, "Tunnel of symbols"), (32.5, 34.9, 5, "Massive door, golden light"),
    (34.9, 37.0, 6, "Chamber; lantern set down"), (37.0, 40.6, 6, "Map: 1726 vs 1826"),
    (40.6, 41.7, 6, "His name on the map"), (41.7, 43.0, 6, "Shadow; lantern dies"),
    (43.0, 45.0, 6, "WOULD YOU HAVE ENTERED?"),
]
COLS, TW, TH = 6, 300, 533


def main(film, out):
    tmp = tempfile.mkdtemp()
    rows = (len(BOARD) + COLS - 1) // COLS
    W, H = COLS * (TW + 30) + 30, 150 + rows * (TH + 110)
    surf = cairo.ImageSurface(cairo.FORMAT_ARGB32, W, H)
    c = cairo.Context(surf)
    c.set_source_rgb(0.09, 0.08, 0.08)
    c.paint()
    text(c, "LOST LEGENDS 002 — THE VILLAGE THAT DISAPPEARED OVERNIGHT · STORYBOARD", 30, 80, 40,
         (0.85, 0.72, 0.45), font="Cinzel", align="left")
    for i, (a, b, sc, desc) in enumerate(BOARD):
        t = (a + b) / 2 if i != 10 else 19.8
        png = os.path.join(tmp, f"{i}.png")
        subprocess.check_call(["ffmpeg", "-y", "-loglevel", "error", "-ss", f"{t:.2f}", "-i", film,
                               "-frames:v", "1", "-vf", f"scale={TW}:{TH}", png])
        x, y = 30 + (i % COLS) * (TW + 30), 130 + (i // COLS) * (TH + 110)
        img = cairo.ImageSurface.create_from_png(png)
        c.set_source_surface(img, x, y)
        c.paint()
        c.set_source_rgb(0.6, 0.5, 0.3)
        c.set_line_width(2)
        c.rectangle(x, y, TW, TH)
        c.stroke()
        text(c, f"{i + 1:02d} · Sc{sc} · {a:.2f}–{b:.2f}s", x, y + TH + 36, 22, (0.85, 0.72, 0.45),
             font="EB Garamond", align="left")
        text(c, desc, x, y + TH + 70, 22, (0.9, 0.88, 0.84), font="EB Garamond", align="left")
    surf.write_to_png(out)
    print("->", out)


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
