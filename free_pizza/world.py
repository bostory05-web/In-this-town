"""Environments: the street outside Slice Palace and the shop interior."""
import math
import cairo
from toon import (INK, STATE, hexc, noise, snoise, shape, stroke_path, ellipse_pts, rect_pts,
                  soft_shadow, text, vgrad, jit, spline)
from characters import pizza_box, pizza, slice_, disguise, BOX

GROUND_EXT = 1640     # Gus's feet on the sidewalk
FLOOR_INT = 1700      # Gus's feet on the shop floor


# ------------------------------------------------------------------ exterior
def exterior(ctx, sign_glow=0.0):
    ctx.set_source(vgrad(-400, 1500, [(0, hexc("7cc3e8")), (0.55, hexc("bfe3ef")), (1, hexc("ffe1b0"))]))
    ctx.rectangle(-2000, -2000, 7000, 6000)
    ctx.fill()
    # sun + clouds
    g = cairo.RadialGradient(2300, 150, 10, 2300, 150, 420)
    g.add_color_stop_rgba(0, 1, 0.95, 0.7, 0.9)
    g.add_color_stop_rgba(1, 1, 0.9, 0.6, 0)
    ctx.set_source(g)
    ctx.arc(2300, 150, 420, 0, 2 * math.pi)
    ctx.fill()
    t = STATE["t"]
    for i, (cx, cy, sc) in enumerate(((200, 120, 1.0), (1150, 40, 0.8), (1900, 260, 1.2), (2800, 90, 0.9))):
        cx += t * 6 * (1 + i * 0.3)
        pts = []
        for j in range(10):
            a = j / 10 * 2 * math.pi
            r = 1 + 0.25 * math.sin(j * 2.3 + i)
            pts.append((cx + math.cos(a) * 170 * sc * r, cy + math.sin(a) * 60 * sc * r))
        shape(ctx, pts, (1, 1, 1, 0.92), lw=4, line=hexc("c9dbe6"), seed=900 + i)
    # far skyline
    for i in range(14):
        x = -600 + i * 280
        h = 300 + 200 * noise(i, 9)
        shape(ctx, rect_pts(x, 900 - h, 240, h + 700), hexc("a7c3d6"), lw=0, amp=0)
    # neighbour building left (blue) + right (mustard)
    shape(ctx, rect_pts(-700, 150, 1300, 1450), hexc("6f8fb5"), lw=7, seed=901, shade=(18, 0, 0.12))
    for r in range(3):
        for c in range(3):
            wx, wy = -560 + c * 380, 300 + r * 380
            shape(ctx, rect_pts(wx, wy, 200, 240, 8), hexc("ffe8a8"), lw=6, seed=910 + r * 3 + c)
            stroke_path(ctx, [(wx + 100, wy), (wx + 100, wy + 240)], 5, seed=920 + r)
            shape(ctx, rect_pts(wx - 20, wy + 236, 240, 28, 4), hexc("e9e1d0"), lw=5, seed=930 + c)
    shape(ctx, rect_pts(1750, 250, 1300, 1350), hexc("e3b34f"), lw=7, seed=902, shade=(18, 0, 0.12))
    for r in range(3):
        for c in range(3):
            wx, wy = 1880 + c * 380, 380 + r * 360
            shape(ctx, ellipse_pts(wx + 100, wy + 110, 100, 120, 14), hexc("8fd0e8"), lw=6, seed=940 + r * 3 + c)
            stroke_path(ctx, [(wx + 100, wy - 10), (wx + 100, wy + 230)], 5, seed=950 + c)
    # ---- Slice Palace facade
    shape(ctx, rect_pts(560, 80, 1240, 1520), hexc("c4573e"), lw=7, seed=960, shade=(20, 0, 0.12))
    for r in range(28):
        y = 120 + r * 52
        off = 0 if r % 2 else 60
        for c in range(11):
            x = 600 + off + c * 120
            if 600 < x < 1760 and not (620 < x < 1740 and 560 < y < 1560):
                stroke_path(ctx, [(x, y), (x + 100, y + 1)], 3, hexc("9d3e2a"), amp=1.2, seed=r * 20 + c)
    # big sign board
    shape(ctx, rect_pts(650, 200, 1060, 260, 30), hexc("f7efd9"), lw=8, seed=961)
    text(ctx, "SLICE PALACE", 1180, 300, 118, hexc("d6402f"), outline=10, outline_color=INK, wobble=2, seed=3)
    text(ctx, "~ HOT PIZZA ~", 1180, 410, 52, hexc("2b6e8f"), wobble=1.5, seed=4)
    slice_(ctx, 720, 330, 0.7, -0.4, seed=2)
    # awning stripes
    aw = [(600, 520), (1760, 520), (1810, 680), (600 - 50, 680)]
    shape(ctx, aw, hexc("f7f2e8"), lw=7, seed=962, smooth=False)
    ctx.save()
    poly(ctx, aw)
    ctx.clip()
    for i in range(16):
        x = 560 + i * 160
        ctx.move_to(x, 520)
        ctx.line_to(x + 80, 520)
        ctx.line_to(x + 100, 680)
        ctx.line_to(x + 20, 680)
        ctx.close_path()
    ctx.set_source_rgb(*hexc("d6402f"))
    ctx.fill()
    ctx.restore()
    scal = [(550 + i * 75, 680 + (30 if i % 2 else 0)) for i in range(18)]
    shape(ctx, [(550, 680)] + scal + [(1810, 680)], hexc("d6402f"), lw=6, seed=963, smooth=True, closed=False)
    # shop window
    win = rect_pts(640, 760, 600, 640, 12)
    g = vgrad(760, 1400, [(0, hexc("ffe6a3")), (1, hexc("f3a35a"))])
    shape(ctx, win, g, lw=9, seed=964)
    # interior silhouettes inside the window
    for i in range(4):
        pizza_box(ctx, 1130 + snoise(i, 4) * 8, 1320 - i * 38, 150, seed=i, label=False)
    shape(ctx, rect_pts(640, 1340, 600, 60), hexc("8a4a2c"), lw=6, seed=965)
    stroke_path(ctx, [(660, 790), (720, 760)], 10, (1, 1, 1, 0.6), amp=0)
    stroke_path(ctx, [(660, 860), (800, 780)], 10, (1, 1, 1, 0.45), amp=0)
    # THE SIGN (poster in window)
    free_sign(ctx, 880, 1000, 0.92, glow=sign_glow)
    # door
    shape(ctx, rect_pts(1300, 760, 400, 840, 10), hexc("7b4a2c"), lw=8, seed=966, shade=(14, 0, 0.2))
    shape(ctx, rect_pts(1350, 810, 300, 420, 10), hexc("ffdca0"), lw=6, seed=967)
    shape(ctx, rect_pts(1410, 900, 180, 80, 8), hexc("2b6e8f"), lw=5, seed=968)
    text(ctx, "OPEN", 1500, 942, 56, hexc("ffe14d"), wobble=1, seed=5)
    ctx.arc(1625, 1280, 16, 0, 2 * math.pi)
    ctx.set_source_rgb(*hexc("f2c230"))
    ctx.fill_preserve()
    ctx.set_source_rgb(*INK)
    ctx.set_line_width(5)
    ctx.stroke()
    # lamp post + flower pot
    shape(ctx, rect_pts(300, 600, 36, 1040), hexc("3d4a57"), lw=6, seed=970)
    shape(ctx, [(270, 600), (365, 600), (345, 480), (290, 480)], hexc("ffe9a0"), lw=6, seed=971, smooth=False)
    shape(ctx, [(260, 480), (375, 480), (318, 430)], hexc("3d4a57"), lw=6, seed=972, smooth=False)
    shape(ctx, [(2000, 1500), (2160, 1500), (2140, 1620), (2020, 1620)], hexc("c97a42"), lw=6, seed=973,
          smooth=False)
    for i in range(5):
        a = -2.4 + i * 0.4
        shape(ctx, ellipse_pts(2080 + math.cos(a) * 80, 1470 + math.sin(a) * 70, 50, 26, 10, rot=a),
              hexc("62a843"), lw=5, seed=974 + i)
    for i, c in enumerate(("ff6f91", "ffd23f", "ff9f43")):
        shape(ctx, ellipse_pts(2030 + i * 50, 1400 - i * 10, 22, 22, 8), hexc(c), lw=4, seed=980 + i)
    # sidewalk + road
    ctx.set_source_rgb(*hexc("d9cdb8"))
    ctx.rectangle(-2000, 1590, 7000, 200)
    ctx.fill()
    for i in range(-10, 30):
        stroke_path(ctx, [(i * 260, 1595), (i * 260 - 40, 1790)], 4, hexc("b8a98f"), amp=1, seed=990 + i)
    stroke_path(ctx, [(-2000, 1590), (5000, 1592)], 7, seed=991, amp=0)
    ctx.set_source_rgb(*hexc("a09a92"))
    ctx.rectangle(-2000, 1790, 7000, 50)
    ctx.fill()
    ctx.set_source_rgb(*hexc("5d5a63"))
    ctx.rectangle(-2000, 1840, 7000, 2000)
    ctx.fill()
    for i in range(-10, 30):
        shape(ctx, rect_pts(i * 300, 2100, 160, 26, 6), hexc("f2e8c8"), lw=0, amp=0)


def poly(ctx, pts):
    ctx.move_to(*pts[0])
    for p in pts[1:]:
        ctx.line_to(*p)
    ctx.close_path()


def free_sign(ctx, x, y, s=1.0, glow=0.0):
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(s, s)
    ctx.rotate(-0.04)
    if glow > 0:
        g = cairo.RadialGradient(0, 0, 50, 0, 0, 420)
        g.add_color_stop_rgba(0, 1, 0.95, 0.4, 0.7 * glow)
        g.add_color_stop_rgba(1, 1, 0.95, 0.4, 0)
        ctx.set_source(g)
        ctx.arc(0, 0, 420, 0, 2 * math.pi)
        ctx.fill()
    shape(ctx, rect_pts(-230, -170, 460, 330, 10), hexc("fffaf0"), lw=6, seed=1000, shade=(8, 8, 0.1))
    for cx, cy in ((-205, -148), (205, -148)):
        ctx.arc(cx, cy, 9, 0, 2 * math.pi)
        ctx.set_source_rgb(*hexc("d6402f"))
        ctx.fill()
    text(ctx, "FREE", 0, -90, 108, hexc("d6402f"), outline=6, wobble=1.6, seed=11)
    text(ctx, "PIZZA", 0, 10, 108, hexc("d6402f"), outline=6, wobble=1.6, seed=12)
    stroke_path(ctx, [(-170, 70), (170, 66)], 5, seed=1001)
    text(ctx, "ONE PER CUSTOMER!", 0, 112, 40, hexc("2b2b38"), wobble=1, seed=13)
    ctx.restore()


# ------------------------------------------------------------------ interior
def interior(ctx, bulbs_on=0.0, sign_flash=0.0):
    t = STATE["t"]
    # wall (tall: the giant sign lives way up high)
    ctx.set_source(vgrad(-1400, 1200, [(0, hexc("f6c770")), (1, hexc("fbe2a6"))]))
    ctx.rectangle(-2000, -2600, 7000, 4000)
    ctx.fill()
    # wallpaper dots
    for r in range(-30, 24):
        for c in range(-6, 24):
            x = c * 120 + (60 if r % 2 else 0)
            y = r * 90
            ctx.arc(x, y, 7, 0, 2 * math.pi)
    ctx.set_source_rgba(0.85, 0.5, 0.25, 0.25)
    ctx.fill()
    # wainscot
    ctx.set_source_rgb(*hexc("a8432f"))
    ctx.rectangle(-2000, 1150, 7000, 400)
    ctx.fill()
    for i in range(-20, 50):
        stroke_path(ctx, [(i * 110, 1160), (i * 110, 1540)], 4, hexc("8a3324"), amp=1, seed=1100 + i)
    stroke_path(ctx, [(-2000, 1150), (5000, 1150)], 10, hexc("6e2a1d"), amp=0)
    # floor (checker)
    ctx.set_source_rgb(*hexc("f2ead8"))
    ctx.rectangle(-2000, 1540, 7000, 1500)
    ctx.fill()
    for r in range(8):
        y0 = 1540 + r * 90 + r * r * 6
        hgt = 90 + r * 12
        for c in range(-30, 60):
            if (r + c) % 2 == 0:
                x0 = c * 110 - 300
                ctx.rectangle(x0, y0, 110, hgt)
    ctx.set_source_rgb(*hexc("3e7f8e"))
    ctx.fill()
    stroke_path(ctx, [(-2000, 1540), (5000, 1540)], 8, amp=0)
    # menu board
    shape(ctx, rect_pts(1050, 330, 900, 420, 16), hexc("2f3a35"), lw=9, seed=1110)
    text(ctx, "MENU", 1500, 410, 74, hexc("fff4d6"), wobble=1.5, seed=20)
    for i, (item, price) in enumerate((("CHEESE", "$9"), ("PEPPERONI", "$11"), ("VEGGIE", "$10"))):
        text(ctx, item, 1130, 500 + i * 70, 46, hexc("ffd23f"), align="left", wobble=1.2, seed=21 + i,
             font="Fredoka")
        text(ctx, price, 1870, 500 + i * 70, 46, hexc("ffffff"), align="right", wobble=1.2, seed=25 + i,
             font="Fredoka")
    # wall clock + framed slice picture
    shape(ctx, ellipse_pts(600, 500, 90, 90, 16), hexc("fffaf0"), lw=8, seed=1120)
    stroke_path(ctx, [(600, 500), (600 + math.cos(t * 2) * 60, 500 + math.sin(t * 2) * 60)], 7, amp=0)
    stroke_path(ctx, [(600, 500), (640, 470)], 9, amp=0)
    shape(ctx, rect_pts(-120, 330, 330, 380, 10), hexc("6b3f22"), lw=8, seed=1121)
    shape(ctx, rect_pts(-90, 360, 270, 320, 6), hexc("bfe3ef"), lw=5, seed=1122)
    slice_(ctx, 45, 520, 1.4, 0.3, seed=7)
    # ---- giant sign, high up (only seen in the twist)
    giant_sign(ctx, 1450, -700, bulbs_on, sign_flash)


def giant_sign(ctx, x, y, bulbs_on, flash):
    t = STATE["t"]
    ctx.save()
    ctx.translate(x, y)
    w, h = 1150, 640
    if flash > 0:
        g = cairo.RadialGradient(0, 0, 100, 0, 0, 1100)
        g.add_color_stop_rgba(0, 1, 0.97, 0.6, 0.85 * flash)
        g.add_color_stop_rgba(1, 1, 0.97, 0.6, 0)
        ctx.set_source(g)
        ctx.arc(0, 0, 1100, 0, 2 * math.pi)
        ctx.fill()
    shape(ctx, rect_pts(-w / 2, -h / 2, w, h, 40), hexc("d6402f"), lw=12, seed=1200, shade=(0, 14, 0.25))
    shape(ctx, rect_pts(-w / 2 + 40, -h / 2 + 40, w - 80, h - 80, 26), hexc("fff4d6"), lw=8, seed=1201)
    # bulbs
    n = 0
    for side in range(4):
        cnt = 13 if side % 2 == 0 else 7
        for i in range(cnt):
            u = (i + 0.5) / cnt
            if side == 0:
                bx, by = -w / 2 + u * w, -h / 2 + 20
            elif side == 1:
                bx, by = w / 2 - 20, -h / 2 + u * h
            elif side == 2:
                bx, by = w / 2 - u * w, h / 2 - 20
            else:
                bx, by = -w / 2 + 20, h / 2 - u * h
            on = bulbs_on > 0 and (int(t * 8) + n) % 2 == 0
            if on:
                g = cairo.RadialGradient(bx, by, 2, bx, by, 34)
                g.add_color_stop_rgba(0, 1, 1, 0.7, 0.9)
                g.add_color_stop_rgba(1, 1, 0.9, 0.3, 0)
                ctx.set_source(g)
                ctx.arc(bx, by, 34, 0, 2 * math.pi)
                ctx.fill()
            ctx.arc(bx, by, 12, 0, 2 * math.pi)
            ctx.set_source_rgb(*(hexc("fff7b0") if on else hexc("d9c690")))
            ctx.fill_preserve()
            ctx.set_source_rgb(*INK)
            ctx.set_line_width(3)
            ctx.stroke()
            n += 1
    text(ctx, "UNLIMITED", 0, -150, 150, hexc("d6402f"), outline=10, wobble=2.2, seed=40)
    text(ctx, "FREE PIZZA", 0, 20, 150, hexc("f2a82c"), outline=10, wobble=2.2, seed=41)
    text(ctx, "TODAY!", 0, 180, 120, hexc("2b6e8f"), outline=9, wobble=2.2, seed=42)
    ctx.restore()


def counter(ctx, x0=1050, x1=2100, top=1130, stack=6):
    # boxes stacked on the counter (drawn before front panel)
    for i in range(stack):
        pizza_box(ctx, 1240 + snoise(i, 2) * 6, top - 30 - i * 44, 190, seed=20 + i, label=(i == stack - 1))
    # register
    shape(ctx, [(1830, top), (1830, top - 150), (1990, top - 170), (2010, top)], hexc("6b7a8a"), lw=7, seed=1300)
    shape(ctx, rect_pts(1850, top - 230, 130, 70, 8), hexc("8fd0e8"), lw=6, seed=1301)
    text(ctx, "$0.00", 1915, top - 195, 36, hexc("1d3b4a"), font="Fredoka", wobble=0.5, seed=50)
    # front panel
    shape(ctx, rect_pts(x0, top, x1 - x0, 1560 - top, 8), hexc("d6402f"), lw=8, seed=1302, shade=(0, -16, 0.2))
    for i in range(int((x1 - x0) / 70)):
        stroke_path(ctx, [(x0 + 35 + i * 70, top + 70), (x0 + 35 + i * 70, 1540)], 4, hexc("b8341f"), amp=1,
                    seed=1310 + i)
    shape(ctx, rect_pts(x0 - 30, top - 26, x1 - x0 + 60, 44, 10), hexc("f2e3c0"), lw=7, seed=1303)
    shape(ctx, ellipse_pts((x0 + x1) / 2, top + 200, 180, 110, 16), hexc("fff4d6"), lw=7, seed=1304)
    slice_(ctx, (x0 + x1) / 2, top + 200, 1.2, 0.0, seed=4)


def plant(ctx, x, y, s=1.0, rustle=0.0):
    t = STATE["t"]
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(s, s)
    soft_shadow(ctx, 0, 0, 200, 30, 0.3)
    leaves = 11
    for i in range(leaves):
        a = -math.pi / 2 - 0.22 + (i - leaves / 2) * 0.21 + rustle * 0.15 * math.sin(t * 40 + i)
        L = 520 + 90 * noise(i, 4)
        ex, ey = math.cos(a) * L, -230 + math.sin(a) * L
        mx, my = math.cos(a) * L * 0.5 + (i - 5) * 6, -230 + math.sin(a) * L * 0.5
        nx, ny = -math.sin(a) * 60, math.cos(a) * 60
        shape(ctx, [(0, -230), (mx + nx, my + ny), (ex, ey), (mx - nx, my - ny)],
              hexc("4f9a3b") if i % 2 else hexc("62ad45"), lw=6, seed=1400 + i)
        stroke_path(ctx, [(0, -230), (mx, my), (ex, ey)], 4, hexc("2f6b26"), seed=1420 + i)
    shape(ctx, [(-150, -250), (150, -250), (115, 0), (-115, 0)], hexc("c96a3a"), lw=8, seed=1440,
          shade=(18, 0, 0.2), smooth=False)
    shape(ctx, rect_pts(-170, -290, 340, 60, 12), hexc("b2582c"), lw=8, seed=1441)
    ctx.restore()


PILE = None


def pile_items():
    global PILE
    if PILE is None:
        items = []
        for i in range(26):
            row = i // 7
            items.append(("box", -330 + (i % 7) * 105 + snoise(i, 1) * 30 + row * 45, -row * 52 - 30,
                          snoise(i, 2) * 0.25, 160 + 20 * noise(i, 3)))
        for i in range(8):
            items.append(("pizza", -480 + i * 130 + snoise(i, 5) * 40, 10 + noise(i, 6) * 40, snoise(i, 7), 55))
        for i, kd in enumerate(("stache", "glasses", "wig", "hat", "nose")):
            items.append((kd, -420 + i * 200, -40 + noise(i, 8) * 30 - (180 if i == 2 else 0), snoise(i, 9) * 0.6, 1))
        PILE = items
    return PILE


def pizza_pile(ctx, x, y, s=1.0, grow=1.0):
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(s, s)
    soft_shadow(ctx, 0, 10, 520, 50, 0.3)
    items = pile_items()
    n = int(len(items) * grow)
    for i, it in enumerate(items[:n]):
        kd, ix, iy, rot, sz = it
        if kd == "box":
            pizza_box(ctx, ix, iy, sz, rot=rot, seed=40 + i, label=False)
        elif kd == "pizza":
            pizza(ctx, ix, iy, sz, rot=rot, seed=i)
        else:
            disguise(ctx, kd, ix, iy - 20, 0.8, rot)
    ctx.restore()
