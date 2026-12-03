"""Character reference sheet for THE TRAVELER (drawn with the exact same rig used in the film).

usage: python3 refsheet.py OUT.png
"""
import math
import sys
import cairo

from ink import set_frame, text, brush_fill, rect_pts, poly, paper_texture, INK
import traveler as TR

SW, SH = 2400, 1700
PARCH = (0.86, 0.80, 0.68)


def label(ctx, s, x, y, size=34):
    text(ctx, s, x, y, size, (0.18, 0.14, 0.10), font="Cinzel", align="center")


def note(ctx, s, x, y, size=26):
    text(ctx, s, x, y, size, (0.25, 0.20, 0.15), font="EB Garamond", align="left")


def main(out):
    set_frame(0)
    surf = cairo.ImageSurface(cairo.FORMAT_ARGB32, SW, SH)
    c = cairo.Context(surf)
    c.set_source_rgb(*PARCH)
    c.paint()
    brush_fill(c, lambda: poly(c, rect_pts(0, 0, SW, SH)), (0.70, 0.62, 0.48), seed=3, strength=0.25)

    text(c, "THE TRAVELER", 60, 95, 72, (0.12, 0.09, 0.07), font="Cinzel", align="left")
    note(c, "Lost Legends · Episode 002 · character reference  —  original character", 64, 150, 30)

    # --- turnaround row (ground line y=1000, scale 0.75 -> ~800 px tall)
    gy, s = 1010, 0.70
    c.set_source_rgba(0.3, 0.25, 0.2, 0.35)
    c.set_line_width(3)
    c.move_to(40, gy + 8)
    c.line_to(1880, gy + 8)
    c.stroke()
    poses = [
        ("FACE FRONT", 190, dict(head_turn=0.0, look=(0, 0), lh=(-70, -400), rh=(80, -400), lf=(-45, 0), rf=(45, 0))),
        ("THREE-QUARTER", 520, dict(head_turn=0.55, look=(0.3, 0))),
        ("FACE PROFILE", 850, dict(head_turn=1.0, look=(1, 0), lh=(-10, -410), rh=(20, -405), lf=(-10, 0), rf=(25, 0))),
        ("BACK", 1170, dict(back=True, head_turn=0.3, lantern=None)),
        ("WALKING", 1480, dict(walk=1.1, head_turn=0.6, look=(0.5, 0.1), worry=0.3)),
        ("WITH LANTERN", 1760, dict(lantern="near", rh=(120, -430), head_turn=0.55, look=(0.6, 0.6), worry=0.6,
                                    light=(0.8, 0.5, 0.6))),
    ]
    for name, x, kw in poses:
        TR.traveler(c, x, gy, s, **kw)
        label(c, name, x, gy + 70, 28)

    # --- expressions (heads), right column
    text(c, "EXPRESSIONS", 1960, 230, 34, (0.18, 0.14, 0.10), font="Cinzel", align="left")
    exps = [("curious, tired", dict(head_turn=0.4, look=(0.4, 0), worry=0.2)),
            ("nervous", dict(head_turn=0.25, look=(-0.8, 0), worry=1.0, brow=0.4)),
            ("shocked", dict(head_turn=0.15, look=(0, 0), worry=0.8, brow=1.0, mouth=0.6)),
            ("lantern-lit", dict(head_turn=0.5, look=(0.6, 0.4), worry=0.6, light=(0.8, 0.5, 0.9)))]
    for i, (name, kw) in enumerate(exps):
        p = dict(TR.POSE)
        p.update(kw)
        x, y = 2060 + (i % 2) * 230, 400 + (i // 2) * 330
        TR.head(c, x, y, 0.95, p)
        text(c, name, x, y + 150, 24, (0.25, 0.2, 0.15), font="EB Garamond", align="center")

    # --- props
    by = 1120
    text(c, "PROPS", 60, by + 40, 34, (0.18, 0.14, 0.10), font="Cinzel", align="left")
    TR.lantern(c, 200, by + 120, 1.1, 1.0, 0.0)
    note(c, "tin lantern (brass bail)", 110, by + 470)
    TR.clock_face(c, 560, by + 280, 120, 3, 17, 51)
    note(c, "pocket watch — stops at 3:17", 420, by + 470)
    note(c, "lid engraved “Elias Vane”", 430, by + 505)

    # --- palette
    text(c, "PALETTE", 900, by + 40, 34, (0.18, 0.14, 0.10), font="Cinzel", align="left")
    sw = [("skin", TR.SKIN), ("hair", TR.HAIR), ("coat", TR.COAT), ("coat light", TR.COAT_HI),
          ("shirt", TR.SHIRT), ("trousers", TR.TROUSERS), ("boots", TR.BOOT), ("bag", TR.BAG),
          ("brass", TR.BRASS), ("eyes", TR.IRIS)]
    for i, (n, col) in enumerate(sw):
        x, y = 900 + (i % 5) * 180, by + 90 + (i // 5) * 190
        c.set_source_rgb(*col[:3])
        c.rectangle(x, y, 130, 100)
        c.fill_preserve()
        c.set_source_rgb(*INK)
        c.set_line_width(5)
        c.stroke()
        text(c, n, x + 65, y + 140, 24, (0.25, 0.2, 0.15), font="EB Garamond", align="center")

    # --- rules
    rx = 1840
    text(c, "CONSISTENCY", rx, by + 40, 34, (0.18, 0.14, 0.10), font="Cinzel", align="left")
    for i, ln in enumerate(["• messy dark hair, never neat", "• long dark-blue coat to the shin",
                            "• brown leather bag, strap over", "   the right shoulder", "• weathered brown boots",
                            "• curious, slightly tired eyes;", "   light stubble",
                            "• natural proportions (~7 heads)", "• thick, imperfect black ink line"]):
        note(c, ln, rx, by + 95 + i * 40, 27)

    c.scale(2, 2)
    c.set_source_surface(paper_texture(SW // 2, SH // 2), 0, 0)
    c.paint_with_alpha(0.5)
    surf.write_to_png(out)
    print("->", out)


if __name__ == "__main__":
    main(sys.argv[1])
