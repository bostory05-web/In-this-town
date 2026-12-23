"""Set + props + new cast for HE TRIED TO CATCH SANTA. One living room on Christmas Eve.

World x 0..1600, y 0..2800. Floor at y=2250. Fireplace on the left, Gus's armchair in the middle under the
window, the tree on the right. Lighting is a MULTIPLY tint over everything (cosy firelight -> dark blue once the
fire is out -> plain daylight on Christmas morning) plus ADD glows, so one painted room serves the whole film.
"""
import math
import cairo
from toon import INK, STATE, hexc, noise, snoise, shape, stroke_path, ellipse_pts, rect_pts, text, clamp, lerp, \
    noodle, spline, jit, bend, soft_shadow
import cast as C
from fx import per, TAU

LW = C.LW
RW, RH = 1600, 2800
FLOOR_Y = 2250
WIN = (900, 600, 320, 480)              # x, y, w, h
FIRE = (510, 2180)                      # centre of the log grate
OPEN = (350, 1720, 320, 510)            # firebox opening x, y(top of arch), w, h
CHAIR_X = 1080
SEAT = (1080, 2160, 0.85)               # Gus sitting (legs hidden by the chair)
SANTA_XY = (510, 2250, 0.85)
CLOCK = (700, 1385)
NET_ROLL = (300, 740, 1262)             # rolled net: x0, x1, y
HOOK = (880, 1205)
BOX = (980, 2250)                       # the present disguise
HOLE = (105, 2250)
PLATE = (735, 2236)
GUS_STOCK = (318, 1522)
MOUSE_STOCK = (470, 1522)
TREE_X = 1420

RED = hexc("d6312b")
RED_DK = hexc("a8221f")
GREEN = hexc("3e8f4a")
GREEN_DK = hexc("2c6e3a")
GOLD = C.GOLD
PJ = hexc("7d9be0")
PJ_DK = hexc("5a77bd")
WOOD = hexc("7a4528")
WOOD_LT = hexc("93562f")
CREAM = hexc("f4efe4")
SOOT = (0.22, 0.2, 0.22)
SANTA_SKIN = hexc("f5c9a4")
MOUSE_GREY = hexc("9a9aac")
MOUSE_LT = hexc("c9c9d6")
PINK = hexc("f0a3a8")
BULBS = [hexc(h) for h in ("ff4a4a", "ffd23b", "4aa8ff", "5fe07a", "ff7ad9")]

_CACHE = {}


def cached(name, w, h, painter, ox=0, oy=0):
    if name not in _CACHE:
        s = cairo.ImageSurface(cairo.FORMAT_ARGB32, w, h)
        c = cairo.Context(s)
        c.translate(-ox, -oy)
        painter(c)
        _CACHE[name] = (s, ox, oy)
    return _CACHE[name]


def blit(ctx, entry, a=1.0):
    s, ox, oy = entry
    ctx.set_source_surface(s, ox, oy)
    ctx.paint_with_alpha(a) if a < 1 else ctx.paint()


def rectf(c, x, y, w, h, col, lw=LW, r=0, seed=0):
    shape(c, rect_pts(x, y, w, h, r), col, lw=lw, amp=0.5, seed=seed, smooth=r > 0)


def vgrad(y0, y1, c0, c1):
    g = cairo.LinearGradient(0, y0, 0, y1)
    g.add_color_stop_rgb(0, *c0)
    g.add_color_stop_rgb(1, *c1)
    return g


def glow(ctx, x, y, r, col, a):
    if a <= 0:
        return
    g = cairo.RadialGradient(x, y, 0, x, y, r)
    g.add_color_stop_rgba(0, *col, a)
    g.add_color_stop_rgba(1, *col, 0)
    ctx.set_source(g)
    ctx.arc(x, y, r, 0, 2 * math.pi)
    ctx.fill()


def arch_pts(x, y, w, h, n=10):
    """Rounded-top opening: (x, y) is the top-left of the arch's bounding box."""
    r = w / 2
    pts = [(x, y + h), (x, y + r * 0.6)]
    for i in range(1, n):
        a = math.pi + i / n * math.pi
        pts.append((x + r + math.cos(a) * r, y + r * 0.6 + math.sin(a) * r * 0.6))
    pts += [(x + w, y + r * 0.6), (x + w, y + h)]
    return pts


# ================================================================== the room (painted once)
TREE_TIERS = ((1700, 2165, 265), (1450, 1830, 215), (1235, 1570, 165), (1060, 1330, 110))


def _tree_pts(y0, y1, hw, seed):
    pts = [(TREE_X, y0 - 20)]
    n = 7
    for i in range(n + 1):
        u = i / n
        x = TREE_X + hw * (u * 2 - 1)
        pts.append((x, y1 + (14 if i % 2 else -6) + noise(i, seed) * 10))
    pts.reverse()
    return [pts[-1]] + pts[:-1]


ORNAMENTS = []
LIGHTS = []
for _ti, (_y0, _y1, _hw) in enumerate(TREE_TIERS):
    for _j in range(5 + _ti % 2):
        _u = (_j + 0.5) / (5 + _ti % 2)
        _yy = lerp(_y0 + 60, _y1 - 30, 0.55 + 0.4 * noise(_ti, _j))
        _span = _hw * (_yy - _y0) / (_y1 - _y0)
        ORNAMENTS.append((TREE_X + (_u * 2 - 1) * _span * 0.85, _yy, (RED, GOLD, hexc("4a7fe0"), CREAM)[(_j + _ti) % 4]))
    for _j in range(9):
        _u = _j / 8
        _yy = lerp(_y0 + 40, _y1 - 10, _u * 0.9 + 0.05)
        _span = _hw * (_yy - _y0) / (_y1 - _y0)
        LIGHTS.append((TREE_X + (_u * 2 - 1) * _span * 0.92, _yy + math.sin(_u * 6) * 12, _ti * 9 + _j))


def _room(c):
    # wallpaper
    c.rectangle(0, 0, RW, FLOOR_Y)
    c.set_source(vgrad(0, FLOOR_Y, hexc("efd9ae"), hexc("e2c592")))
    c.fill()
    for i in range(22):
        for j in range(30):
            if (i + j) % 2 == 0:
                x, y = 20 + i * 76, 30 + j * 70
                c.move_to(x, y - 14)
                c.line_to(x + 10, y)
                c.line_to(x, y + 14)
                c.line_to(x - 10, y)
                c.close_path()
    c.set_source_rgba(0.72, 0.36, 0.28, 0.16)
    c.fill()
    # green wainscot + chair rail
    c.rectangle(0, 1840, RW, FLOOR_Y - 1840)
    c.set_source(vgrad(1840, FLOOR_Y, hexc("467a55"), hexc("3a6849")))
    c.fill()
    for i in range(9):
        shape(c, rect_pts(20 + i * 180, 1900, 140, 270, 8), None, lw=3.5, line=hexc("2c523a"), amp=0.4,
              seed=5 + i, smooth=True)
    rectf(c, -20, 1815, RW + 40, 36, hexc("f4e6c8"), seed=3)
    # floor
    rectf(c, -20, FLOOR_Y - 34, RW + 40, 44, hexc("f4e6c8"), seed=2)
    c.rectangle(0, FLOOR_Y + 10, RW, RH - FLOOR_Y)
    c.set_source(vgrad(FLOOR_Y, RH, hexc("a8714a"), hexc("8a5636")))
    c.fill()
    for i in range(10):
        stroke_path(c, [(0, FLOOR_Y + 60 + i * 55), (RW, FLOOR_Y + 60 + i * 55)], 2.5, hexc("7a4a2c"), amp=0.5,
                    seed=10 + i)
    # rug
    shape(c, ellipse_pts(820, 2470, 640, 170, 30), hexc("9a3434"), lw=LW, amp=0.6, seed=20)
    shape(c, ellipse_pts(820, 2470, 560, 130, 30), hexc("bd4a44"), lw=4, amp=0.6, seed=21)
    for i in range(14):
        a = i / 14 * TAU
        c.arc(820 + math.cos(a) * 470, 2470 + math.sin(a) * 100, 12, 0, TAU)
    c.set_source_rgba(1, 0.9, 0.7, 0.5)
    c.fill()
    # mouse hole
    shape(c, arch_pts(HOLE[0] - 45, HOLE[1] - 95, 90, 95), hexc("1a100c"), lw=LW, amp=0.4, seed=25, smooth=False)

    # ---- window (panes cut out; the sky is drawn live behind)
    x, y, w, h = WIN
    rectf(c, x - 28, y - 28, w + 56, h + 56, CREAM, seed=30)
    c.save()
    c.set_operator(cairo.OPERATOR_CLEAR)
    c.rectangle(x, y, w, h)
    c.fill()
    c.restore()
    stroke_path(c, [(x + w / 2, y), (x + w / 2, y + h)], 14, CREAM, amp=0.3, seed=31)
    stroke_path(c, [(x, y + h * 0.45), (x + w, y + h * 0.45)], 14, CREAM, amp=0.3, seed=32)
    c.rectangle(x, y, w, h)
    c.set_source_rgb(*INK)
    c.set_line_width(5)
    c.stroke()
    # snow piled in the corners of the panes + sill
    for px, py in ((x + 8, y + h - 6), (x + w / 2 + 12, y + h - 6)):
        shape(c, [(px - 8, py + 6), (px + 40, py - 18), (px + 130, py - 6), (px + w / 2 - 22, py + 6)], (1, 1, 1),
              lw=3, amp=0.5, seed=33 + int(px))
    rectf(c, x - 60, y + h + 22, w + 120, 34, CREAM, seed=35)
    # curtains
    stroke_path(c, [(x - 120, y - 64), (x + w + 120, y - 64)], 14, WOOD, amp=0.3, seed=36)
    for side in (-1, 1):
        cx = x - 50 if side < 0 else x + w + 50
        pts = [(cx - 70, y - 64), (cx + 70, y - 64), (cx + 40 - side * 30, y + h * 0.55), (cx + 66 + side * 6, y + h + 120),
               (cx - 66 + side * 6, y + h + 120), (cx - 40 - side * 30, y + h * 0.55)]
        shape(c, pts, hexc("b8403a"), lw=LW, amp=0.5, seed=37 + side, smooth=False)
        for k_ in range(3):
            stroke_path(c, [(cx - 36 + k_ * 36, y - 54), (cx - 20 + k_ * 20 - side * 20, y + h * 0.55),
                            (cx - 40 + k_ * 40, y + h + 110)], 3, hexc("8e2c28"), amp=0.6, seed=40 + k_ + side)
        shape(c, ellipse_pts(cx - side * 26, y + h * 0.55, 40, 16, 10), GOLD, lw=4, amp=0.3, seed=44 + side)

    # ---- chimney breast + fireplace
    shape(c, rect_pts(200, -40, 620, FLOOR_Y + 40), hexc("ead7b0"), lw=LW, amp=0.4, seed=50, smooth=False)
    for i in range(5):     # faint plaster shading
        stroke_path(c, [(214, 200 + i * 300), (232, 260 + i * 300)], 3, hexc("cdb68c"), amp=0.6, seed=51 + i)
    # brick surround
    bx0, bx1, by0 = 250, 770, 1515
    rectf(c, bx0, by0, bx1 - bx0, FLOOR_Y - by0, hexc("b5533c"), seed=60)
    c.save()
    c.rectangle(bx0 + 3, by0 + 3, bx1 - bx0 - 6, FLOOR_Y - by0 - 6)
    c.clip()
    for r in range(13):
        yy = by0 + r * 56
        stroke_path(c, [(bx0, yy), (bx1, yy)], 3, hexc("8e3d2b"), amp=0.4, seed=61 + r)
        off = 0 if r % 2 else 48
        for q in range(6):
            xx = bx0 + off + q * 96
            stroke_path(c, [(xx, yy), (xx, yy + 56)], 3, hexc("8e3d2b"), amp=0.3, seed=80 + r * 7 + q)
    c.restore()
    ox, oy, ow, oh = OPEN
    pts = arch_pts(ox, oy, ow, oh)
    shape(c, pts, hexc("2a1812"), lw=LW + 1, amp=0.4, seed=70, smooth=False)
    c.save()
    c.new_path()
    for i, (px, py) in enumerate(pts):
        (c.move_to if i == 0 else c.line_to)(px, py)
    c.close_path()
    c.clip()
    g = cairo.LinearGradient(0, oy, 0, oy + oh)
    g.add_color_stop_rgba(0, 0.03, 0.02, 0.02, 0.9)
    g.add_color_stop_rgba(1, 0.03, 0.02, 0.02, 0.0)
    c.set_source(g)
    c.paint()
    c.restore()
    # hearth slab
    rectf(c, 215, FLOOR_Y - 30, 590, 52, hexc("9a9aa6"), r=6, seed=72)
    # mantle
    rectf(c, 160, 1478, 700, 44, WOOD_LT, r=6, seed=73)
    rectf(c, 185, 1520, 650, 26, WOOD, seed=74)
    for px in (205, 815):
        shape(c, [(px - 22, 1546), (px + 22, 1546), (px + 10, 1610), (px - 10, 1610)], WOOD, lw=4, amp=0.3,
              seed=75 + px, smooth=False)
    # garland along the mantle
    gp = [(160 + i * 35, 1532 + 14 * math.sin(i * 0.9)) for i in range(21)]
    noodle(c, gp, 26, GREEN, ink=4, seed=76)
    for i in range(0, 21, 3):
        c.arc(gp[i][0], gp[i][1] + 6, 10, 0, TAU)
        c.set_source_rgb(*RED)
        c.fill_preserve()
        c.set_source_rgb(*INK)
        c.set_line_width(3)
        c.stroke()
    # stocking hooks
    for sx, _ in (GUS_STOCK, MOUSE_STOCK):
        stroke_path(c, [(sx, 1540), (sx, 1560), (sx + 12, 1566)], 6, GOLD, amp=0.2, seed=77 + sx)
    # candles on the mantle
    for i, px in enumerate((215, 270)):
        hh = 110 - i * 30
        rectf(c, px - 16, 1478 - hh, 32, hh, CREAM, r=4, seed=78 + i)
    # banner: CATCH SANTA!
    c.save()
    c.translate(510, 1125)
    c.rotate(-0.025)
    shape(c, [(-255, -76), (255, -84), (261, 72), (-251, 80)], (0.99, 0.98, 0.95), lw=LW, amp=1.0, seed=90,
          smooth=False)
    text(c, "CATCH SANTA!", 4, -6, 74, RED, outline=0, rot=0.0, wobble=0.0, seed=91)
    for tx in (-245, 245):
        shape(c, rect_pts(tx - 26, -90, 52, 26, 3), (0.96, 0.93, 0.7, 0.85), lw=0, amp=0.2, seed=92 + tx)
    for i, (sx, sy) in enumerate(((-215, 48), (222, 44))):
        pts = []
        for j in range(10):
            rr = 18 if j % 2 == 0 else 8
            a = j * math.pi / 5 - math.pi / 2
            pts.append((sx + math.cos(a) * rr, sy + math.sin(a) * rr))
        shape(c, pts, GOLD, lw=3, amp=0.5, seed=95 + i, smooth=False)
    c.restore()

    # ---- the tree
    stroke_path(c, [(TREE_X, 2140), (TREE_X, 2205)], 44, INK, amp=0.2, seed=100)
    stroke_path(c, [(TREE_X, 2140), (TREE_X, 2205)], 34, hexc("6a3d1f"), amp=0.2, seed=100)
    shape(c, ellipse_pts(TREE_X, 2222, 210, 40, 22), hexc("c8443a"), lw=LW, amp=0.5, seed=101)
    shape(c, ellipse_pts(TREE_X, 2210, 160, 22, 22), CREAM, lw=3.5, amp=0.5, seed=102)
    for i, (y0, y1, hw) in enumerate(TREE_TIERS):
        shape(c, _tree_pts(y0, y1, hw, i), GREEN, lw=LW, amp=0.8, seed=110 + i, smooth=False,
              shade=(30, -24, 0.35))
        for j in range(4):
            xx = TREE_X - hw * 0.6 + j * hw * 0.4
            stroke_path(c, [(xx, y1 - 60), (xx + 14, y1 - 20)], 3, GREEN_DK, amp=0.4, seed=120 + i * 4 + j)
    for i, (ox_, oy_, col) in enumerate(ORNAMENTS):
        stroke_path(c, [(ox_, oy_ - 26), (ox_, oy_ - 14)], 2.5, INK, amp=0.2, seed=140 + i)
        shape(c, ellipse_pts(ox_, oy_, 17, 17, 10), col, lw=3.5, amp=0.3, seed=150 + i)
        c.arc(ox_ - 5, oy_ - 6, 5, 0, TAU)
        c.set_source_rgba(1, 1, 1, 0.7)
        c.fill()
    # tinsel swags
    for i, (y0, y1, hw) in enumerate(TREE_TIERS):
        pts = []
        for j in range(9):
            u = j / 8
            yy = lerp(y0 + 40, y1 - 10, u * 0.9 + 0.05)
            sp = hw * (yy - y0) / (y1 - y0)
            pts.append((TREE_X + (u * 2 - 1) * sp * 0.92, yy + math.sin(u * 6) * 12))
        stroke_path(c, pts, 3, hexc("3b2a1a"), amp=0.3, seed=170 + i)

    # ---- armchair back (Gus sits in front of it)
    X = CHAIR_X
    back = [(X - 230, 1980), (X - 250, 1500), (X - 225, 1380), (X - 120, 1325), (X, 1315), (X + 120, 1325),
            (X + 225, 1380), (X + 250, 1500), (X + 230, 1980)]
    shape(c, back, hexc("b8403a"), lw=LW, amp=0.5, seed=180, shade=(26, -20, 0.3))
    shape(c, [(X - 170, 1950), (X - 185, 1520), (X - 160, 1420), (X, 1385), (X + 160, 1420), (X + 185, 1520),
              (X + 170, 1950)], hexc("c94d45"), lw=3.5, amp=0.5, seed=181)
    for (bx, by) in ((X - 90, 1500), (X + 90, 1500), (X, 1600), (X - 90, 1700), (X + 90, 1700), (X, 1800)):
        c.arc(bx, by, 7, 0, TAU)
        c.set_source_rgb(*hexc("8e2c28"))
        c.fill()


def room():
    return cached("room", RW, RH, _room)


# ================================================================== sky, light
def sky(ctx, day=0.0, T=0.0, sleigh_u=None):
    """Snowy night (moon, rooftops, snowfall, maybe a sleigh) -> bright Christmas morning."""
    x, y, w, h = WIN
    top = tuple(lerp(a, b, day) for a, b in zip(hexc("101a42"), hexc("8cc6ee")))
    bot = tuple(lerp(a, b, day) for a, b in zip(hexc("2c3d78"), hexc("e4f2fa")))
    ctx.save()
    ctx.rectangle(x - 2, y - 2, w + 4, h + 4)
    ctx.clip()
    ctx.rectangle(x - 2, y - 2, w + 4, h + 4)
    ctx.set_source(vgrad(y, y + h, top, bot))
    ctx.fill()
    na = 1 - day
    if na > 0:
        for i in range(12):
            sx = x + 20 + (i * 97) % (w - 40)
            sy = y + 20 + (i * 61) % (h - 220)
            tw = 0.6 + 0.4 * (int(T * 4 + i) % 2)
            ctx.arc(sx, sy, 3, 0, TAU)
            ctx.set_source_rgba(1, 1, 0.9, na * tw)
            ctx.fill()
        mx, my = x + 205, y + 125
        glow(ctx, mx, my, 150, (1, 1, 0.85), 0.35 * na)
        ctx.arc(mx, my, 66, 0, TAU)
        ctx.set_source_rgba(0.98, 0.96, 0.84, na)
        ctx.fill()
        ctx.arc(mx - 22, my - 14, 13, 0, TAU)
        ctx.arc(mx + 24, my + 20, 9, 0, TAU)
        ctx.set_source_rgba(0.86, 0.83, 0.7, na)
        ctx.fill()
    else:
        mx, my = x + 205, y + 125
    if day > 0:
        glow(ctx, x + 90, y + 110, 180, (1, 0.95, 0.6), 0.7 * day)
        ctx.arc(x + 90, y + 110, 58, 0, TAU)
        ctx.set_source_rgba(1, 0.9, 0.45, day)
        ctx.fill()
    if sleigh_u is not None:
        sleigh_sil(ctx, lerp(x - 140, x + w + 160, sleigh_u), my + 10 - math.sin(sleigh_u * math.pi) * 30, 0.9,
                   T, a=1.0)
    # snowy rooftops
    roof_col = tuple(lerp(a, b, day) for a, b in zip(hexc("1b2246"), hexc("8a6a5a")))
    snow_col = tuple(lerp(a, b, day) for a, b in zip(hexc("9fb0d8"), hexc("ffffff")))
    for i, (rx, rw_, rh_) in enumerate(((x - 30, 170, 120), (x + 120, 150, 170), (x + 250, 160, 110))):
        base = y + h + 10
        ctx.move_to(rx, base)
        ctx.line_to(rx, base - rh_ + 40)
        ctx.line_to(rx + rw_ / 2, base - rh_ - 10)
        ctx.line_to(rx + rw_, base - rh_ + 40)
        ctx.line_to(rx + rw_, base)
        ctx.close_path()
        ctx.set_source_rgb(*roof_col)
        ctx.fill()
        ctx.move_to(rx - 6, base - rh_ + 44)
        ctx.line_to(rx + rw_ / 2, base - rh_ - 14)
        ctx.line_to(rx + rw_ + 6, base - rh_ + 44)
        ctx.set_source_rgb(*snow_col)
        ctx.set_line_width(14)
        ctx.stroke()
        ctx.rectangle(rx + rw_ / 2 - 18, base - rh_ + 50, 36, 40)
        ctx.set_source_rgba(1, 0.82, 0.4, 0.9 * na + 0.2)
        ctx.fill()
    # snowfall (each flake loops a whole number of times per film)
    for i in range(26):
        cyc = 3 + int(noise(i, 31) * 3)
        fy = y + (noise(i, 32) * h + T * h * cyc / 45.0) % h
        fx = x + noise(i, 33) * w + math.sin(per(T, 7 + i % 3) + i) * 10
        ctx.arc(fx, fy, 3 + 3 * noise(i, 34), 0, TAU)
        ctx.set_source_rgba(1, 1, 1, 0.9)
        ctx.fill()
    ctx.restore()


def sleigh_sil(ctx, x, y, s, T, a=1.0):
    """Tiny dark silhouette: four reindeer + the sleigh (for the moon)."""
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(s, s)
    col = (0.05, 0.05, 0.12, a)
    for i in range(4):
        rx = 60 + i * 42
        bob = math.sin(T * 14 + i) * 4
        ctx.save()
        ctx.translate(rx, -10 + bob)
        ctx.scale(1, 0.6)
        ctx.arc(0, 0, 15, 0, TAU)
        ctx.restore()
        ctx.arc(rx + 16, -22 + bob, 6, 0, TAU)
        ctx.set_source_rgba(*col)
        ctx.fill()
        for dx in (-8, 8):
            ctx.move_to(rx + dx, -4 + bob)
            ctx.line_to(rx + dx + (6 if (int(T * 10) + i) % 2 else -6), 10 + bob)
        ctx.move_to(rx + 16, -28 + bob)
        ctx.line_to(rx + 12, -40 + bob)
        ctx.move_to(rx + 18, -28 + bob)
        ctx.line_to(rx + 24, -40 + bob)
        ctx.set_source_rgba(*col)
        ctx.set_line_width(3)
        ctx.stroke()
    ctx.move_to(0, -12)
    ctx.line_to(60, -12)
    ctx.set_line_width(2)
    ctx.stroke()
    ctx.move_to(-40, -30)
    ctx.line_to(10, -30)
    ctx.line_to(18, -6)
    ctx.line_to(-30, -2)
    ctx.close_path()
    ctx.fill()
    ctx.arc(-18, -38, 10, 0, TAU)
    ctx.fill()
    ctx.move_to(-48, 2)
    ctx.curve_to(-20, 8, 10, 8, 26, 0)
    ctx.set_line_width(3)
    ctx.stroke()
    ctx.restore()


def light(ctx, night=1.0, fire=1.0, T=0.0, sun=0.0):
    """Multiply tint over the whole frame: moonlit blue, warmed by the fire; daylight when night=0."""
    base = [lerp(a, b, fire) for a, b in zip((0.42, 0.47, 0.74), (0.9, 0.72, 0.58))]
    col = [lerp(1.0, b, night) for b in base]
    ctx.save()
    ctx.identity_matrix()
    ctx.set_operator(cairo.OPERATOR_MULTIPLY)
    ctx.set_source_rgb(*col)
    ctx.paint()
    ctx.restore()


def glows(ctx, night=1.0, fire=1.0, T=0.0, tree_on=1.0, sun=0.0):
    """ADD light: fire glow, tree glow, moonbeam, morning sunbeam (world space)."""
    ctx.save()
    ctx.set_operator(cairo.OPERATOR_ADD)
    fl = 1 + 0.08 * math.sin(per(T, 260)) + 0.05 * math.sin(per(T, 410))
    glow(ctx, FIRE[0], FIRE[1] - 140, 950, (0.5, 0.28, 0.08), 0.5 * fire * night * fl)
    glow(ctx, FIRE[0], FIRE[1] - 60, 300, (0.7, 0.4, 0.1), 0.45 * fire * night * fl)
    glow(ctx, TREE_X, 1650, 520, (0.32, 0.22, 0.2), 0.35 * night * tree_on)
    tree_lights(ctx, T, tree_on * (0.4 + 0.6 * night), part="glow")
    ma = night * (1 - fire * 0.6)
    if ma > 0:
        x, y, w, h = WIN
        g = cairo.LinearGradient(0, y, 0, 2500)
        g.add_color_stop_rgba(0, 0.32, 0.38, 0.6, 0.25 * ma)
        g.add_color_stop_rgba(1, 0.32, 0.38, 0.6, 0.0)
        ctx.set_source(g)
        ctx.move_to(x, y)
        ctx.line_to(x + w, y)
        ctx.line_to(x + w + 200, 2500)
        ctx.line_to(x - 260, 2500)
        ctx.close_path()
        ctx.fill()
    if sun > 0:
        x, y, w, h = WIN
        g = cairo.LinearGradient(0, y, 0, 2600)
        g.add_color_stop_rgba(0, 0.45, 0.38, 0.2, 0.4 * sun)
        g.add_color_stop_rgba(1, 0.45, 0.38, 0.2, 0.0)
        ctx.set_source(g)
        ctx.move_to(x, y)
        ctx.line_to(x + w, y)
        ctx.line_to(x + w - 100, 2600)
        ctx.line_to(x - 520, 2600)
        ctx.close_path()
        ctx.fill()
    ctx.restore()


# ================================================================== live props
def fire(ctx, level=1.0, T=0.0, steam=0.0):
    """Logs on a grate; flames scale with `level`; embers when low; steam when doused."""
    fx, fy = FIRE
    ox, oy, ow, oh = OPEN
    ctx.save()
    pts = arch_pts(ox, oy, ow, oh)
    ctx.new_path()
    for i, (px, py) in enumerate(pts):
        (ctx.move_to if i == 0 else ctx.line_to)(px, py)
    ctx.close_path()
    ctx.clip()
    if level > 0.02:
        for i in range(5):
            bx = fx + (i - 2) * 50
            hgt = (150 + 70 * noise(i, 5)) * level * (1 + 0.12 * math.sin(per(T, 300 + i * 37) + i))
            sway = math.sin(per(T, 160 + i * 23) + i * 1.7) * 22 * level
            col = (hexc("ff8a2a"), hexc("ffb238"), hexc("ff6a2a"), hexc("ffc94a"), hexc("ff8a2a"))[i]
            fl = [(bx - 40, fy - 10), (bx - 30, fy - hgt * 0.45), (bx + sway, fy - hgt), (bx + 30, fy - hgt * 0.45),
                  (bx + 40, fy - 10)]
            shape(ctx, fl, col, lw=4, amp=1.2, seed=300 + i)
            inner = [(bx - 18, fy - 10), (bx - 12, fy - hgt * 0.3), (bx + sway * 0.6, fy - hgt * 0.6),
                     (bx + 12, fy - hgt * 0.3), (bx + 18, fy - 10)]
            shape(ctx, inner, hexc("fff0a0"), lw=0, amp=1.0, seed=310 + i)
    # logs + grate
    for i, (dx, rot) in enumerate(((-60, 0.12), (60, -0.12), (0, 0.0))):
        ctx.save()
        ctx.translate(fx + dx, fy + 10 - (i == 2) * 26)
        ctx.rotate(rot)
        shape(ctx, rect_pts(-95, -20, 190, 40, 18), hexc("6a3d1f"), lw=LW, amp=0.5, seed=320 + i)
        shape(ctx, ellipse_pts(88, 0, 14, 18, 10), hexc("c99a6a"), lw=3, amp=0.3, seed=323 + i)
        ctx.restore()
    stroke_path(ctx, [(fx - 140, fy + 36), (fx + 140, fy + 36)], 10, (0.15, 0.15, 0.17), amp=0.2, seed=326)
    emb = clamp(1 - level * 1.5) * (1 - steam)
    if emb > 0 and level > -1:
        for i in range(9):
            ex = fx - 110 + i * 27
            ey = fy - 4 + math.sin(i * 2.3) * 14
            a = emb * (0.6 + 0.4 * math.sin(per(T, 90 + i * 11) + i))
            glow(ctx, ex, ey, 26, (1, 0.45, 0.1), a * 0.8)
            ctx.arc(ex, ey, 6, 0, TAU)
            ctx.set_source_rgba(1, 0.55, 0.15, a)
            ctx.fill()
    ctx.restore()
    if steam > 0:
        puff(ctx, fx, fy - 120 - steam * 220, 0.8 + steam * 1.6, T, col=(0.92, 0.93, 0.96), a=0.85 * (1 - steam * 0.6),
             seed=7)


def puff(ctx, x, y, s, T, col=(1, 1, 1), a=1.0, seed=0, n=9):
    """Cartoon smoke / steam / soot cloud: a cluster of outlined balls."""
    if a <= 0 or s <= 0:
        return
    ctx.push_group()
    for i in range(n):
        ang = i / n * TAU + noise(i, seed) * 0.6
        r = (60 + 40 * noise(i, seed + 1)) * s
        d = (70 + 30 * noise(i, seed + 2)) * s
        cx = x + math.cos(ang) * d + math.sin(T * 3 + i) * 6 * s
        cy = y + math.sin(ang) * d * 0.7
        shape(ctx, ellipse_pts(cx, cy, r, r, 12), col, lw=4, amp=1.2, seed=seed * 10 + i)
    shape(ctx, ellipse_pts(x, y, 95 * s, 85 * s, 14), col, lw=0, amp=1.0, seed=seed * 10 + 99)
    ctx.pop_group_to_source()
    ctx.paint_with_alpha(clamp(a))


def clock(ctx, hours=23.98, T=0.0, x=None, y=None, s=1.0, bong=0.0):
    """Wooden mantel clock. hours: 0-24 float."""
    cx, cy = (x, y) if x is not None else CLOCK
    ctx.save()
    ctx.translate(cx, cy)
    ctx.rotate(math.sin(T * 50) * 0.06 * bong)
    ctx.scale(s, s)
    shape(ctx, [(-70, 95), (-70, -10), (-50, -70), (0, -92), (50, -70), (70, -10), (70, 95)], WOOD_LT, lw=LW,
          amp=0.5, seed=330, smooth=False)
    rectf(ctx, -82, 80, 164, 18, WOOD, seed=331)
    shape(ctx, ellipse_pts(0, 0, 52, 52, 18), CREAM, lw=LW, amp=0.3, seed=332)
    text(ctx, "12", 0, -36, 22, INK, font="Luckiest Guy", seed=333)
    for i in range(12):
        if i == 0:
            continue
        a = i / 12 * TAU - math.pi / 2
        ctx.arc(math.cos(a) * 40, math.sin(a) * 40, 3.5, 0, TAU)
    ctx.set_source_rgb(*INK)
    ctx.fill()
    mins = (hours % 1.0) * TAU - math.pi / 2
    hrs = ((hours % 12) / 12) * TAU - math.pi / 2
    stroke_path(ctx, [(0, 0), (math.cos(hrs) * 26, math.sin(hrs) * 26)], 7, INK, amp=0.0, seed=334)
    stroke_path(ctx, [(0, 0), (math.cos(mins) * 40, math.sin(mins) * 40)], 4.5, RED, amp=0.0, seed=335)
    ctx.arc(0, 0, 5, 0, TAU)
    ctx.set_source_rgb(*INK)
    ctx.fill()
    if bong > 0:
        for sx in (-1, 1):
            for j in range(2):
                r = 90 + j * 26
                ctx.arc(0, -10, r, -0.5 + (0 if sx > 0 else math.pi), 0.5 + (0 if sx > 0 else math.pi))
                ctx.set_source_rgba(*INK, bong)
                ctx.set_line_width(6)
                ctx.stroke()
    ctx.restore()


def candles(ctx, T, on=1.0):
    if on <= 0:
        return
    for i, px in enumerate((215, 270)):
        top = 1478 - (110 - i * 30)
        fl = 1 + 0.15 * math.sin(per(T, 200 + i * 40))
        shape(ctx, [(px - 9, top - 4), (px, top - 34 * fl), (px + 9, top - 4), (px, top + 2)], hexc("ffc94a"),
              lw=3, amp=0.4, seed=340 + i)
        ctx.save()
        ctx.set_operator(cairo.OPERATOR_ADD)
        glow(ctx, px, top - 18, 70, (0.6, 0.4, 0.1), 0.5 * on)
        ctx.restore()


def tree_lights(ctx, T, on=1.0, part="bulbs"):
    """Twinkling bulbs + star (part="bulbs", drawn with the set) and their light (part="glow", after the tint).
    Bulbs swap every quarter second: 180 swaps per film, so the loop is seamless."""
    for i, (lx, ly, k_) in enumerate(LIGHTS):
        col = BULBS[k_ % len(BULBS)]
        lit = on * (0.45 + 0.55 * ((int(T * 4) + k_) % 3 != 0))
        if part == "glow":
            glow(ctx, lx, ly, 38, col, 0.5 * lit)
            glow(ctx, lx, ly, 12, (1, 1, 1), 0.5 * lit)
        else:
            shape(ctx, ellipse_pts(lx, ly, 8, 11, 8), tuple(lerp(c * 0.5, c, lit) for c in col), lw=2.5, amp=0.2,
                  seed=350 + i)
    sx, sy = TREE_X, 1025
    if part == "glow":
        glow(ctx, sx, sy, 140, (0.6, 0.5, 0.15), 0.6 * on * (0.85 + 0.15 * math.sin(per(T, 45))))
        return
    pts = []
    for j in range(10):
        rr = 54 if j % 2 == 0 else 24
        a = j * math.pi / 5 - math.pi / 2
        pts.append((sx + math.cos(a) * rr, sy + math.sin(a) * rr))
    shape(ctx, pts, GOLD, lw=4, amp=0.4, seed=399, smooth=False)


def chair_front(ctx, legs=True, T=0.0, kick=0.0):
    """Armrests, cushion front, skirt + Gus's dangling PJ legs and bunny slippers."""
    X = CHAIR_X
    if legs:
        for i, (lx, sd) in enumerate(((X - 45, 401), (X + 45, 402))):
            sw = math.sin(per(T, 18) + i * 2.5) * 10 * kick
            noodle(ctx, [(lx, 1990), (lx + sw * 0.5, 2110), (lx + sw, 2200)], 44, PJ, ink=LW, seed=sd)
    shape(ctx, rect_pts(X - 215, 1885, 430, 130, 30), hexc("c94d45"), lw=LW, amp=0.5, seed=403, smooth=True)
    shape(ctx, rect_pts(X - 240, 2000, 480, 150, 16), hexc("a83a34"), lw=LW, amp=0.5, seed=404, smooth=True)
    for i in range(7):
        stroke_path(ctx, [(X - 200 + i * 66, 2110), (X - 190 + i * 66, 2145)], 3, hexc("8e2c28"), amp=0.4,
                    seed=405 + i)
    for px in (X - 200, X + 200):
        shape(ctx, [(px - 22, 2148), (px + 22, 2148), (px + 14, FLOOR_Y - 4), (px - 14, FLOOR_Y - 4)], WOOD, lw=4,
              amp=0.3, seed=412 + px, smooth=False)
    for side in (-1, 1):
        ax = X + side * 270
        shape(ctx, rect_pts(ax - 60, 1770, 120, 330, 30), hexc("b8403a"), lw=LW, amp=0.5, seed=415 + side,
              smooth=True, shade=(-side * 14, -10, 0.25))
        shape(ctx, ellipse_pts(ax, 1775, 72, 40, 14), hexc("c94d45"), lw=LW, amp=0.5, seed=418 + side)
        shape(ctx, ellipse_pts(ax + side * 8, 1775, 26, 22, 10), hexc("a83a34"), lw=3.5, amp=0.3, seed=420 + side)
    if legs:
        for i, (lx, sd) in enumerate(((X - 45, 430), (X + 45, 432))):
            sw = math.sin(per(T, 18) + i * 2.5) * 10 * kick
            slipper(ctx, lx + sw + 10, 2228, 1.0, sd)


def slipper(ctx, x, y, s=1.0, seed=0, flip=False):
    """Pink bunny slipper."""
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(-s if flip else s, s)
    for ex, rot in ((-12, -0.35), (16, 0.25)):
        ctx.save()
        ctx.translate(ex, -30)
        ctx.rotate(rot)
        shape(ctx, ellipse_pts(0, -26, 12, 30, 10), (1, 1, 1), lw=3.5, amp=0.4, seed=seed + 2 + int(ex))
        shape(ctx, ellipse_pts(0, -26, 5, 18, 8), PINK, lw=0, amp=0.3, seed=seed + 3 + int(ex))
        ctx.restore()
    shape(ctx, ellipse_pts(4, -12, 52, 26, 14), (1, 1, 1), lw=LW - 1, amp=0.5, seed=seed)
    for ex in (-10, 16):
        ctx.arc(ex, -18, 4, 0, TAU)
        ctx.set_source_rgb(*INK)
        ctx.fill()
    ctx.arc(30, -10, 6, 0, TAU)
    ctx.set_source_rgb(*PINK)
    ctx.fill()
    ctx.restore()


def stockings(ctx, gus_fill=0.0, mouse_fill=0.0, T=0.0, gus_gone=False):
    if not gus_gone:
        stocking(ctx, *GUS_STOCK, 1.0, RED, "GUS", gus_fill, seed=440)
    stocking(ctx, *MOUSE_STOCK, 0.42, GREEN, None, mouse_fill, seed=450, mouse=True)


def stocking(ctx, x, y, s, col, name, fill=0.0, seed=0, mouse=False, rot=0.0):
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(rot)
    ctx.scale(s, s)
    b = fill * 14
    body = [(-46 - b, 50), (46 + b, 50), (48 + b, 170), (110 + b, 210), (118 + b * 0.5, 250), (80, 270), (0, 262),
            (-44 - b, 220)]
    if fill > 0:      # lumps
        body = body[:6] + [(40, 274 + 8 * fill), (-10, 268 + 6 * fill)] + body[7:]
    shape(ctx, body, col, lw=LW, amp=0.6, seed=seed, shade=(14, -10, 0.25))
    if mouse and fill > 0:   # stuffed: cheese + a tiny gift poking out the top
        shape(ctx, [(-40, 30), (30, -60 * fill), (60, 30)], hexc("ffd34a"), lw=LW, amp=0.4, seed=seed + 5, smooth=False)
        for hx, hy in ((10, -10), (30, 10)):
            ctx.arc(hx, hy * fill, 7, 0, TAU)
            ctx.set_source_rgb(*hexc("e0a820"))
            ctx.fill()
        shape(ctx, rect_pts(-56, -40 * fill, 44, 50, 4), hexc("4a7fe0"), lw=LW, amp=0.4, seed=seed + 6)
        stroke_path(ctx, [(-34, -40 * fill), (-34, 10)], 5, GOLD, amp=0.2, seed=seed + 7)
    shape(ctx, rect_pts(-58, -6, 116, 62, 16), (1, 1, 1), lw=LW, amp=0.5, seed=seed + 1)
    if name:
        text(ctx, name, 0, 24, 40, RED_DK, font="Luckiest Guy", seed=seed + 2)
    ctx.restore()


def cookies(ctx, n=3, milk=1.0, crumbs=0.0, x=None, y=None, s=1.0):
    px, py = (x, y) if x is not None else PLATE
    ctx.save()
    ctx.translate(px, py)
    ctx.scale(s, s)
    shape(ctx, ellipse_pts(0, 0, 74, 18, 16), CREAM, lw=LW - 1, amp=0.4, seed=460)
    for i in range(int(n)):
        cx, cy = ((-26, -14), (24, -14), (0, -34))[i]
        shape(ctx, ellipse_pts(cx, cy, 30, 14, 12), hexc("d99a4e"), lw=3.5, amp=0.4, seed=461 + i)
        for j in range(3):
            ctx.arc(cx - 12 + j * 12, cy - 2 + (j % 2) * 5, 3.5, 0, TAU)
            ctx.set_source_rgb(*hexc("4a2a14"))
            ctx.fill()
    if crumbs > 0:
        for j in range(int(9 * crumbs)):
            ctx.arc(-110 - j * 48 - noise(j, 3) * 20, 8 + noise(j, 4) * 10, 5, 0, TAU)
            ctx.set_source_rgb(*hexc("c98a40"))
            ctx.fill()
    # milk
    gx = 95
    shape(ctx, [(gx - 22, -100), (gx + 22, -100), (gx + 18, 6), (gx - 18, 6)], (0.85, 0.92, 1.0, 0.6), lw=3.5,
          amp=0.3, seed=470, smooth=False)
    if milk > 0:
        top = lerp(4, -88, milk)
        shape(ctx, [(gx - 20, top), (gx + 20, top), (gx + 17, 4), (gx - 17, 4)], (1, 1, 1), lw=0, amp=0.2, seed=471,
              smooth=False)
    ctx.restore()


def bells(ctx, jingle=0.0, T=0.0):
    """Jingle-bell alarm strung across the top of the firebox."""
    x0, x1, y = 345, 675, 1748
    stroke_path(ctx, [(x0, y), ((x0 + x1) / 2, y + 26), (x1, y)], 4, INK, amp=0.3, seed=480)
    for i in range(6):
        u = (i + 0.5) / 6
        bx = lerp(x0, x1, u)
        by = y + 26 * math.sin(u * math.pi) + 30
        sw = math.sin(T * 40 + i * 1.3) * 0.5 * jingle
        ctx.save()
        ctx.translate(bx, by - 30)
        ctx.rotate(sw)
        stroke_path(ctx, [(0, 0), (0, 16)], 3, INK, amp=0.2, seed=481 + i)
        shape(ctx, ellipse_pts(0, 30, 17, 16, 10), GOLD, lw=3.5, amp=0.3, seed=488 + i)
        stroke_path(ctx, [(-8, 34), (8, 34)], 3, INK, amp=0.2, seed=495 + i)
        ctx.restore()


def big_net(ctx, mode="roll", u=0.0, T=0.0, rope_to=None, cx=None):
    """The master-plan net. modes: roll (tied above the fire), drop (u 0..1), on (over Santa), heap (collapsed)."""
    x0, x1, ry = NET_ROLL
    col = hexc("d8c49a")
    if rope_to is not None and mode in ("roll", "drop"):
        stroke_path(ctx, [(x1 - 10, ry), HOOK], 9, INK, amp=0.3, seed=500)
        stroke_path(ctx, [(x1 - 10, ry), HOOK], 5, col, amp=0.3, seed=500)
        stroke_path(ctx, [HOOK, rope_to], 9, INK, amp=0.3, seed=501)
        stroke_path(ctx, [HOOK, rope_to], 5, col, amp=0.3, seed=501)
    if mode in ("roll", "drop"):
        shape(ctx, ellipse_pts(HOOK[0], HOOK[1], 12, 12, 8), (0.5, 0.5, 0.55), lw=3.5, amp=0.2, seed=502)
    if mode == "roll":
        shape(ctx, rect_pts(x0, ry - 26, x1 - x0, 52, 24), col, lw=LW, amp=0.5, seed=503)
        for i in range(10):
            xx = x0 + 22 + i * (x1 - x0 - 44) / 9
            stroke_path(ctx, [(xx - 12, ry - 22), (xx + 12, ry + 22)], 3, hexc("9a8660"), amp=0.3, seed=504 + i)
        for xx in (x0 + 60, x1 - 60):
            stroke_path(ctx, [(xx, ry - 30), (xx, ry + 30)], 8, hexc("7a4a2a"), amp=0.2, seed=515 + int(xx))
        return
    c_x = cx if cx is not None else SANTA_XY[0]
    if mode == "drop":
        top_y = lerp(ry - 20, 1330, u)
        bot_y = lerp(ry + 30, FLOOR_Y + 5, u)
        hw_t = lerp((x1 - x0) / 2, 120, u)
        hw_b = lerp((x1 - x0) / 2, 300, u)
        mx = lerp((x0 + x1) / 2, c_x, u)
        outline = [(mx - hw_t, top_y), (mx, top_y - 30 * u), (mx + hw_t, top_y), (mx + hw_b, bot_y),
                   (mx, bot_y + 10), (mx - hw_b, bot_y)]
    elif mode == "on":
        wob = math.sin(T * 22) * 12
        outline = [(c_x - 140 + wob, 1345), (c_x + wob * 0.5, 1300), (c_x + 140 + wob, 1345),
                   (c_x + 300, FLOOR_Y + 5), (c_x, FLOOR_Y + 14), (c_x - 300, FLOOR_Y + 5)]
    else:       # heap
        hh = lerp(900, 80, u)
        outline = [(c_x - 140 - 160 * u, FLOOR_Y - hh), (c_x, FLOOR_Y - hh - 30), (c_x + 140 + 160 * u, FLOOR_Y - hh),
                   (c_x + 300, FLOOR_Y + 5), (c_x, FLOOR_Y + 14), (c_x - 300, FLOOR_Y + 5)]
    ctx.save()
    spline(ctx, jit(outline, 1.0, 520))
    ctx.clip()
    xs = min(p[0] for p in outline) - 60
    xe = max(p[0] for p in outline) + 60
    ys = min(p[1] for p in outline) - 60
    ye = max(p[1] for p in outline) + 60
    step = 46
    n = int((xe - xs + ye - ys) / step) + 2
    for i in range(n):
        d = i * step
        stroke_path(ctx, [(xs + d, ys), (xs + d - (ye - ys), ye)], 7, INK, amp=0.0, seed=530 + i)
        stroke_path(ctx, [(xs + d - (ye - ys), ys), (xs + d, ye)], 7, INK, amp=0.0, seed=560 + i)
        stroke_path(ctx, [(xs + d, ys), (xs + d - (ye - ys), ye)], 3.5, col, amp=0.0, seed=530 + i)
        stroke_path(ctx, [(xs + d - (ye - ys), ys), (xs + d, ye)], 3.5, col, amp=0.0, seed=560 + i)
    ctx.restore()
    stroke_path(ctx, outline, 10, INK, amp=1.0, seed=520, closed=True)
    stroke_path(ctx, outline, 5, col, amp=1.0, seed=520, closed=True)
    if mode != "drop" or u > 0.6:
        for i in range(7):
            wx = lerp(outline[5][0], outline[3][0], i / 6)
            shape(ctx, ellipse_pts(wx, FLOOR_Y - 4, 13, 11, 8), (0.45, 0.45, 0.5), lw=3, amp=0.2, seed=590 + i)


def box_trap(ctx, x, y, prop=1.0, T=0.0, string_to=None, held=None, s=1.0):
    """Cardboard box propped on a stick (prop=1), slammed (prop=0), or held up in a hand (held=(hx, hy, rot))."""
    bw, bh, dp = 240, 160, 46
    col, dk = hexc("c99a62"), hexc("a67a48")

    def draw_box(c):
        shape(c, [(-bw / 2, -bh), (bw / 2, -bh), (bw / 2 + dp * 0.6, -bh - dp * 0.5), (-bw / 2 + dp * 0.6, -bh - dp * 0.5)],
              hexc("d9ad78"), lw=LW, amp=0.4, seed=600, smooth=False)
        shape(c, [(bw / 2, -bh), (bw / 2 + dp * 0.6, -bh - dp * 0.5), (bw / 2 + dp * 0.6, -dp * 0.5), (bw / 2, 0)], dk,
              lw=LW, amp=0.4, seed=601, smooth=False)
        shape(c, rect_pts(-bw / 2, -bh, bw, bh), col, lw=LW, amp=0.4, seed=602, smooth=False)
        stroke_path(c, [(-bw / 2 + 20, -bh + 30), (-bw / 2 + 70, -bh + 30)], 4, dk, amp=0.3, seed=603)
        text(c, "THIS SIDE UP", 10, -bh * 0.45, 22, dk, font="Luckiest Guy", seed=604, rot=0.0)
        stroke_path(c, [(-30, -bh * 0.45 + 22), (-30, -bh * 0.45 + 40)], 3, dk, amp=0.2, seed=605)

    if held is not None:
        hx, hy, rot = held
        ctx.save()
        ctx.translate(hx, hy)
        ctx.rotate(rot)
        ctx.scale(s, -s)      # upside down: open side facing the viewer
        ctx.translate(0, bh / 2)
        draw_box(ctx)
        ctx.restore()
        return
    ang = -0.5 * prop
    if prop > 0.05:
        sx0, sy0 = x + 70 * s, y
        top = (x - bw / 2 * s + math.cos(-ang) * 0 + bw * s * math.cos(ang) * 0.8, y + bw * s * math.sin(ang) * 0.8)
        stroke_path(ctx, [(sx0, sy0), top], 13, INK, amp=0.2, seed=606)
        stroke_path(ctx, [(sx0, sy0), top], 7, hexc("9a6a3a"), amp=0.2, seed=606)
        if string_to is not None:
            stroke_path(ctx, [(sx0, sy0 - 4), ((sx0 + string_to[0]) / 2, sy0 + 2), string_to], 3, (1, 1, 1),
                        amp=0.3, seed=607)
    else:
        stroke_path(ctx, [(x + 150 * s, y - 4), (x + 330 * s, y - 2)], 13, INK, amp=0.2, seed=608)
        stroke_path(ctx, [(x + 150 * s, y - 4), (x + 330 * s, y - 2)], 7, hexc("9a6a3a"), amp=0.2, seed=608)
        if string_to is not None:
            stroke_path(ctx, [(x + 330 * s, y - 4), string_to], 3, (1, 1, 1), amp=0.3, seed=607)
    ctx.save()
    ctx.translate(x - bw / 2 * s, y)
    ctx.rotate(ang)
    ctx.scale(s, s)
    ctx.translate(bw / 2, 0)
    draw_box(ctx)
    ctx.restore()


def instant_cam(ctx, x, y, s=1.0, rot=0.0, flash=0.0, photo=0.0):
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(rot)
    ctx.scale(s, s)
    if photo > 0:
        shape(ctx, rect_pts(-56, 40, 112, 30 + 110 * photo, 4), (1, 1, 1), lw=4, amp=0.3, seed=620, smooth=False)
        shape(ctx, rect_pts(-46, 50, 92, 20 + 80 * photo, 2), hexc("3a3040"), lw=0, amp=0.2, seed=621, smooth=False)
    shape(ctx, rect_pts(-90, -70, 180, 120, 18), hexc("f1efe8"), lw=LW, amp=0.4, seed=622)
    shape(ctx, rect_pts(-90, 10, 180, 40, 10), hexc("2e2e36"), lw=LW, amp=0.4, seed=623)
    for i, c in enumerate(BULBS[:5]):
        ctx.rectangle(-8 + i * 6 - 12, -66, 6, 70)
        ctx.set_source_rgb(*c)
        ctx.fill()
    shape(ctx, ellipse_pts(0, -6, 42, 42, 14), hexc("2e2e36"), lw=LW, amp=0.3, seed=624)
    shape(ctx, ellipse_pts(0, -6, 24, 24, 12), hexc("4a6aa0"), lw=3, amp=0.2, seed=625)
    ctx.arc(-8, -14, 7, 0, TAU)
    ctx.set_source_rgba(1, 1, 1, 0.7)
    ctx.fill()
    shape(ctx, rect_pts(40, -60, 40, 26, 4), hexc("fff6c0") if flash <= 0 else (1, 1, 1), lw=3.5, amp=0.2, seed=626,
          smooth=False)
    shape(ctx, ellipse_pts(-62, -50, 12, 12, 8), RED, lw=3, amp=0.2, seed=627)
    if flash > 0:
        ctx.save()
        ctx.set_operator(cairo.OPERATOR_ADD)
        glow(ctx, 60, -47, 400 * flash + 60, (1, 1, 0.9), 0.9 * flash)
        ctx.restore()
        for i in range(10):
            a = i / 10 * TAU
            stroke_path(ctx, [(60 + math.cos(a) * 60, -47 + math.sin(a) * 60),
                              (60 + math.cos(a) * (60 + 140 * flash), -47 + math.sin(a) * (60 + 140 * flash))], 8,
                        (1, 1, 0.8, flash), amp=0.0, seed=628 + i)
    ctx.restore()


def bucket(ctx, x, y, s=1.0, rot=0.0, pour=0.0, T=0.0):
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(rot)
    ctx.scale(s, s)
    if pour > 0:
        for i in range(6):
            u = (T * 3 + i / 6) % 1
            shape(ctx, ellipse_pts(-60 - u * 200 * pour, 20 + u * 260 * pour, 20, 26, 10), (0.6, 0.8, 1.0, 0.9),
                  lw=3, amp=0.3, seed=640 + i)
    stroke_path(ctx, [(-70, -40), (0, -120), (70, -40)], 6, INK, amp=0.3, seed=647)
    shape(ctx, [(-70, -40), (70, -40), (52, 80), (-52, 80)], hexc("a9b4c2"), lw=LW, amp=0.4, seed=648, smooth=False)
    shape(ctx, ellipse_pts(0, -40, 70, 16, 12), hexc("6a9ad6") if pour < 0.5 else hexc("7a8494"), lw=4, amp=0.3,
          seed=649)
    for yy in (0, 40):
        stroke_path(ctx, [(-60, yy), (60, yy)], 3, hexc("7a8494"), amp=0.3, seed=650 + yy)
    ctx.restore()


def disguise(ctx, x, y, look=(0.0, 0.0), lid=0.3, eyes=1.0, burst=0.0, T=0.0, tag=True, wiggle=0.0):
    """Gus hiding inside a present with eye holes. burst > 0: paper shreds fly off (he's out)."""
    bw, bh = 330, 300
    ctx.save()
    ctx.translate(x + math.sin(T * 40) * 6 * wiggle, y)
    if burst < 1:
        shape(ctx, rect_pts(-bw / 2, -bh, bw, bh, 6), hexc("2f8a4a"), lw=LW, amp=0.5, seed=660)
        for k_ in range(4):
            stroke_path(ctx, [(-bw / 2 + 30 + k_ * 80, -bh + 20), (-bw / 2 + 10 + k_ * 80, -20)], 4, hexc("247a3c"),
                        amp=0.5, seed=661 + k_)
        shape(ctx, rect_pts(-24, -bh, 48, bh), GOLD, lw=4, amp=0.4, seed=666, smooth=False)
        shape(ctx, rect_pts(-bw / 2, -bh * 0.42 - 22, bw, 44), GOLD, lw=4, amp=0.4, seed=667, smooth=False)
        for sx in (-1, 1):
            shape(ctx, [(0, -bh), (sx * 90, -bh - 70), (sx * 110, -bh - 20), (sx * 30, -bh + 6)], GOLD, lw=LW,
                  amp=0.5, seed=668 + sx)
        shape(ctx, ellipse_pts(0, -bh - 6, 26, 22, 10), GOLD, lw=LW, amp=0.4, seed=671)
        # eye holes
        for i, (ex, ey) in enumerate(((-58, -bh + 92), (52, -bh + 96))):
            shape(ctx, ellipse_pts(ex, ey, 40, 32, 12), hexc("120c0a"), lw=4, amp=0.4, seed=672 + i)
            C._eye(ctx, ex, ey + 2, 26 * eyes, 22 * eyes, look, 1.0, lid, hexc("120c0a"), 674 + i)
        if tag:
            ctx.save()
            ctx.translate(bw / 2 - 20, -60)
            ctx.rotate(0.22)
            stroke_path(ctx, [(-50, -30), (-20, -12)], 3, INK, amp=0.2, seed=678)
            shape(ctx, [(-20, -30), (110, -30), (110, 30), (-20, 30), (-36, 0)], CREAM, lw=4, amp=0.3, seed=679,
                  smooth=False)
            text(ctx, "NOT GUS", 45, 0, 26, RED, font="Luckiest Guy", seed=680)
            ctx.restore()
    if burst > 0:
        for i in range(14):
            a = -math.pi / 2 + (noise(i, 3) - 0.5) * 2.6
            d = burst * (200 + 260 * noise(i, 4))
            px, py = math.cos(a) * d, -bh * 0.5 + math.sin(a) * d + burst * burst * 300
            ctx.save()
            ctx.translate(px, py)
            ctx.rotate(burst * 8 * (noise(i, 5) - 0.5))
            col = hexc("2f8a4a") if i % 3 else GOLD
            shape(ctx, [(-40, -30), (36, -36), (44, 24), (-30, 34)], col, lw=4, amp=1.0, seed=690 + i, smooth=False)
            ctx.restore()
    ctx.restore()


def box_remains(ctx, x, y):
    """The torn-open present around Gus's ankles."""
    shape(ctx, [(x - 175, y), (x - 170, y - 120), (x - 120, y - 80), (x - 70, y - 150), (x - 10, y - 90),
                (x + 60, y - 140), (x + 120, y - 70), (x + 172, y - 130), (x + 175, y)], hexc("2f8a4a"), lw=LW,
          amp=0.6, seed=700, smooth=False)
    shape(ctx, rect_pts(x - 24, y - 110, 48, 110), GOLD, lw=4, amp=0.4, seed=701, smooth=False)


def coal(ctx, x, y, s=1.0, seed=0, rot=0.0):
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(rot)
    ctx.scale(s, s)
    pts = [(-50, -10), (-30, -44), (10, -50), (46, -30), (54, 10), (24, 44), (-24, 40), (-52, 20)]
    shape(ctx, pts, hexc("26242a"), lw=LW, amp=1.5, seed=710 + seed, smooth=False, shade=(10, -10, 0.4))
    for i in range(5):
        ctx.arc(-28 + i * 14, -20 + (i % 2) * 22, 3, 0, TAU)
        ctx.set_source_rgba(0.8, 0.8, 0.9, 0.6)
        ctx.fill()
    ctx.restore()


def gift_tag(ctx, x, y, s=1.0, rot=0.0, txt="NICE TRY.", sig="-S"):
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(rot)
    ctx.scale(s, s)
    shape(ctx, [(-150, -70), (150, -70), (150, 70), (-150, 70), (-190, 0)], CREAM, lw=LW, amp=0.5, seed=720,
          smooth=False)
    ctx.arc(-160, 0, 9, 0, TAU)
    ctx.set_source_rgb(*INK)
    ctx.fill()
    text(ctx, txt, 0, -16, 46, RED, font="Luckiest Guy", seed=721)
    text(ctx, sig, 80, 36, 34, INK, font="Luckiest Guy", seed=722)
    ctx.restore()


def present(ctx, x, y, w, h, col, rib=GOLD, s=1.0, seed=0, label=None, lid=0.0):
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(s, s)
    shape(ctx, rect_pts(-w / 2, -h, w, h, 6), col, lw=LW, amp=0.5, seed=seed)
    shape(ctx, rect_pts(-w * 0.09, -h, w * 0.18, h), rib, lw=4, amp=0.3, seed=seed + 1, smooth=False)
    ctx.save()
    ctx.translate(0, -h - lid * 120)
    ctx.rotate(-lid * 0.5)
    shape(ctx, rect_pts(-w / 2 - 12, -36, w + 24, 40, 6), col, lw=LW, amp=0.5, seed=seed + 2)
    shape(ctx, rect_pts(-w * 0.09, -36, w * 0.18, 40), rib, lw=4, amp=0.3, seed=seed + 3, smooth=False)
    for sx in (-1, 1):
        shape(ctx, [(0, -36), (sx * w * 0.3, -36 - w * 0.22), (sx * w * 0.34, -40), (sx * 10, -30)], rib, lw=LW,
              amp=0.4, seed=seed + 4 + sx)
    ctx.restore()
    if label:
        ctx.save()
        ctx.translate(w / 2 - 40, -h * 0.55)
        ctx.rotate(0.15)
        shape(ctx, [(-10, -26), (120, -26), (120, 26), (-10, 26), (-28, 0)], CREAM, lw=4, amp=0.3, seed=seed + 8,
              smooth=False)
        text(ctx, label, 55, 0, 28, RED, font="Luckiest Guy", seed=seed + 9)
        ctx.restore()
    ctx.restore()


def cheese(ctx, x, y, s=1.0, seed=0):
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(s, s)
    shape(ctx, [(-70, 0), (-70, -60), (70, -96), (70, -36)], hexc("ffd34a"), lw=LW, amp=0.4, seed=730 + seed,
          smooth=False)
    shape(ctx, [(-70, -60), (70, -96), (40, -110), (-80, -70)], hexc("ffe27a"), lw=LW, amp=0.4, seed=731 + seed,
          smooth=False)
    for hx, hy, r in ((-30, -30, 10), (20, -50, 8), (40, -30, 6)):
        ctx.arc(hx, hy, r, 0, TAU)
        ctx.set_source_rgb(*hexc("e0a820"))
        ctx.fill()
    ctx.restore()


def soot_on(ctx, x, y, s, a=1.0, seed=0):
    """Smudges for a sooty face (drawn over a head at x, y)."""
    if a <= 0:
        return
    for i in range(6):
        ang = noise(i, seed) * TAU
        d = 40 + 70 * noise(i, seed + 1)
        r = 20 + 22 * noise(i, seed + 2)
        ctx.arc(x + math.cos(ang) * d * s, y + math.sin(ang) * d * s, r * s, 0, TAU)
        ctx.set_source_rgba(0.12, 0.11, 0.12, 0.5 * a)
        ctx.fill()


# ================================================================== SANTA (new cast member)
SANTA = dict(look=(0, 0), lid=0.3, brow=0.0, brow_up=0.0, mouth="smile", wink=0.0, la=(-210, -330), ra=(210, -330),
             hl="mitt", hr="mitt", lean=0.0, squash=1.0, face=0.0, cheeks=0.7, hat_sway=0.0, soot=0.0, eyes=1.0,
             legs=True, boots_only=False, sparkle=0.0)


def santa(ctx, x, y, s=1.0, flip=False, **kw):
    p = dict(SANTA)
    p.update(kw)
    t = STATE["t"]
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(-s if flip else s, s)
    if p["legs"]:
        soft_shadow(ctx, 0, 0, 230, 28, 0.25)
    ctx.rotate(p["lean"])
    ctx.scale(1 / p["squash"] ** 0.5, p["squash"])
    for i, sx in enumerate((-1, 1)):
        noodle(ctx, [(sx * 62, -270), (sx * 66, -200), (sx * 66, -110)], 74, RED_DK, ink=LW, seed=800 + i)
        shape(ctx, rect_pts(sx * 66 - 44, -125, 88, 110, 12), hexc("1e1a1e"), lw=LW, amp=0.4, seed=802 + i)
        shape(ctx, ellipse_pts(sx * 66 + sx * 14, -16, 62, 26, 12), hexc("1e1a1e"), lw=LW, amp=0.4, seed=804 + i)
        shape(ctx, rect_pts(sx * 66 - 50, -140, 100, 34, 14), (1, 1, 1), lw=LW, amp=0.5, seed=806 + i)
    if p["boots_only"]:
        ctx.restore()
        return

    def arm(sh, hnd, style, sd):
        b = 20 if hnd[0] < sh[0] else -20
        pts = bend(sh, hnd, b)
        noodle(ctx, pts, 66, RED, ink=LW, seed=sd)
        cx_, cy_ = lerp(pts[-2][0], hnd[0], 0.6), lerp(pts[-2][1], hnd[1], 0.6)
        ang = math.atan2(hnd[1] - pts[-2][1], hnd[0] - pts[-2][0])
        ctx.save()
        ctx.translate(cx_, cy_)
        ctx.rotate(ang)
        shape(ctx, ellipse_pts(0, 0, 20, 42, 10), (1, 1, 1), lw=LW, amp=0.5, seed=sd + 1)
        ctx.restore()
        C.hand(ctx, hnd, style, sd + 3, color=(1, 1, 1), toward=sh)

    arm((-175, -585), p["la"], p["hl"], 820)
    body = [(-150, -650), (0, -668), (150, -650), (228, -510), (248, -350), (220, -232), (0, -206), (-220, -232),
            (-248, -350), (-228, -510)]
    shape(ctx, body, RED, lw=LW, amp=0.6, seed=830, shade=(30, -20, 0.25))
    shape(ctx, [(-236, -300), (0, -270), (236, -300), (226, -222), (0, -196), (-226, -222)], (1, 1, 1), lw=LW,
          amp=0.8, seed=831)
    shape(ctx, rect_pts(-28, -640, 56, 360), (1, 1, 1), lw=LW, amp=0.8, seed=832)
    shape(ctx, [(-246, -430), (0, -408), (246, -430), (244, -366), (0, -346), (-244, -366)], hexc("1e1a1e"), lw=LW,
          amp=0.5, seed=833)
    shape(ctx, rect_pts(-46, -432, 92, 92, 8), GOLD, lw=LW, amp=0.4, seed=834, smooth=False)
    shape(ctx, rect_pts(-24, -410, 48, 48, 4), hexc("1e1a1e"), lw=3, amp=0.3, seed=835, smooth=False)

    # head
    f = p["face"]
    fx = f * 30
    HC = (fx * 0.3, -790)
    skin = tuple(lerp(a, b, p["soot"] * 0.7) for a, b in zip(SANTA_SKIN, SOOT))
    for sx in (-1, 1):
        shape(ctx, ellipse_pts(sx * 104 + fx * 0.2, -790, 22, 30, 10), skin, lw=LW, amp=0.5, seed=840 + sx)
    shape(ctx, ellipse_pts(HC[0], HC[1], 110, 104, 20, wob=0.01, seed=842), skin, lw=LW + 0.5, amp=0.6, seed=843)
    if p["cheeks"] > 0:
        for cx_ in (fx - 66, fx + 66):
            ctx.arc(cx_, -760, 26, 0, TAU)
            ctx.set_source_rgba(0.95, 0.4, 0.42, 0.45 * p["cheeks"])
            ctx.fill()
    es = p["eyes"]
    for i, ex in enumerate((fx - 40, fx + 40)):
        lid = p["lid"] if i == 0 else max(p["lid"], p["wink"])
        if i == 1 and p["wink"] > 0.9:
            stroke_path(ctx, [(ex - 16, -810), (ex, -820), (ex + 16, -810)], LW, amp=0.4, seed=846)
        else:
            C._eye(ctx, ex, -812, 16 * es, 20 * es, p["look"], 0.8, lid, skin, 844 + i, p["sparkle"])
    for i, ex in enumerate((fx - 42, fx + 42)):
        sg = 1 if i == 0 else -1
        up = p["brow_up"] if i == 1 else 0.0
        ctx.save()
        ctx.translate(ex, -852 - up * 22)
        ctx.rotate(sg * p["brow"] - up * 0.3 * sg)
        shape(ctx, [(-34, 8), (-20, -10), (0, -16), (22, -12), (36, 4), (16, 10), (-10, 10)], (1, 1, 1), lw=4,
              amp=0.8, seed=848 + i)
        ctx.restore()
    # beard: a big white cloud
    n = 16
    beard = []
    for i in range(n + 1):
        a = math.radians(i / n * 180)
        r = 1 + 0.07 * math.sin(i * 2.9 + 1)
        beard.append((fx * 0.4 + math.cos(a) * 140 * r, -770 + math.sin(a) * 200 * r))
    beard = [(fx * 0.4 + 128, -800)] + beard + [(fx * 0.4 - 128, -800)]
    shape(ctx, beard, (1, 1, 1), lw=LW, amp=1.2, seed=850, shade=(-14, -16, 0.12))
    for i in range(5):
        xx = fx * 0.4 - 80 + i * 40
        stroke_path(ctx, [(xx, -660), (xx + 6, -620), (xx - 2, -590)], 3, hexc("c9ccd8"), amp=0.6, seed=851 + i)
    # mouth (inside the beard)
    mx, my = fx, -712
    m = p["mouth"]
    if m == "O":
        shape(ctx, ellipse_pts(mx, my + 6, 22, 26, 12), C.MOUTH, lw=4, amp=0.4, seed=856)
    elif m == "smile":
        shape(ctx, [(mx - 32, my - 4), (mx, my + 22), (mx + 32, my - 4), (mx, my + 4)], C.MOUTH, lw=4, amp=0.4, seed=857)
    elif m == "laugh":
        shape(ctx, [(mx - 40, my - 8), (mx, my + 40), (mx + 40, my - 8), (mx, my)], C.MOUTH, lw=4, amp=0.4, seed=858)
    elif m == "smirk":
        stroke_path(ctx, [(mx - 24, my + 6), (mx + 6, my + 8), (mx + 30, my - 6)], 5, C.MOUTH, amp=0.4, seed=859)
    else:
        stroke_path(ctx, [(mx - 24, my + 4), (mx + 24, my + 4)], 5, C.MOUTH, amp=0.4, seed=860)
    # moustache + nose
    for sx in (-1, 1):
        shape(ctx, [(fx, -752), (fx + sx * 40, -764), (fx + sx * 84, -742), (fx + sx * 96, -760),
                    (fx + sx * 90, -722), (fx + sx * 44, -716), (fx, -734)], (1, 1, 1), lw=LW - 1, amp=0.6,
              seed=862 + sx)
    shape(ctx, ellipse_pts(fx, -770, 28, 25, 12), hexc("ef8a82"), lw=LW, amp=0.4, seed=865)
    ctx.arc(fx - 8, -778, 7, 0, TAU)
    ctx.set_source_rgba(1, 1, 1, 0.6)
    ctx.fill()
    # hat
    sway = p["hat_sway"]
    hat = [(-118, -872), (-82, -1000), (0, -1070), (100, -1062), (178 + sway * 20, -1000 + sway * 10),
           (212 + sway * 30, -930), (186 + sway * 26, -922), (130, -990), (60, -1010), (118, -872)]
    hat = [(hx + fx * 0.3, hy) for hx, hy in hat]
    shape(ctx, hat, RED, lw=LW, amp=0.6, seed=866, shade=(20, -16, 0.25))
    shape(ctx, rect_pts(-130 + fx * 0.3, -906, 260, 58, 26), (1, 1, 1), lw=LW, amp=0.8, seed=867)
    shape(ctx, ellipse_pts(204 + sway * 30 + fx * 0.3, -914, 34, 32, 12), (1, 1, 1), lw=LW, amp=0.8, seed=868)
    if p["soot"] > 0:
        soot_on(ctx, fx, -800, 1.0, p["soot"], seed=3)
    arm((175, -585), p["ra"], p["hr"], 870)
    ctx.restore()


def santa_list(ctx, x, y, s=1.0, unroll=1.0, T=0.0, floor_y=FLOOR_Y, dx=1.0):
    """The list: top roller in Santa's hand at (x, y), paper falls to the floor and rolls away (unroll 0..1)."""
    paper = hexc("f3e6c4")
    hang = lerp(0, floor_y - y, clamp(unroll * 1.6))
    run = lerp(0, 520, clamp(unroll * 1.6 - 0.6)) * dx
    ctx.save()
    if hang > 4:
        shape(ctx, [(x - 70 * s, y), (x + 70 * s, y), (x + 74 * s, y + hang), (x - 66 * s, y + hang)], paper, lw=4,
              amp=0.6, seed=880, smooth=False)
        for i in range(int(hang / 26)):
            yy = y + 20 + i * 26
            stroke_path(ctx, [(x - 50 * s, yy), (x + (20 + 30 * noise(i, 9)) * s, yy)], 3, (0.5, 0.42, 0.3), amp=0.6,
                        seed=881 + i)
    if abs(run) > 4:
        ry = floor_y - 6
        shape(ctx, [(x - 66 * s, ry - 10), (x - 66 * s + run, ry - 4), (x - 66 * s + run, ry + 8), (x - 70 * s, ry + 8)],
              paper, lw=4, amp=0.6, seed=900, smooth=False)
    if hang > 4:
        bx = x + run if abs(run) > 4 else x
        by = y + hang if abs(run) <= 4 else floor_y - 22
        shape(ctx, ellipse_pts(bx, by, 26 * s, 26 * s, 10), paper, lw=LW, amp=0.4, seed=901)
        ctx.arc(bx, by, 10 * s, 0, TAU)
        ctx.set_source_rgb(*hexc("8a5428"))
        ctx.fill()
    shape(ctx, rect_pts(x - 86 * s, y - 20 * s, 172 * s, 40 * s, 18 * s), hexc("8a5428"), lw=LW, amp=0.4, seed=902)
    ctx.restore()


# ================================================================== THE MOUSE (new cast member)
def mouse(ctx, x, y, s=1.0, flip=False, T=0.0, mood="smug", cookie=False, hat=True, run=0.0, wave=0.0, chew=0.0,
          rot=0.0):
    """A tiny grey mouse in a Santa hat. Faces right unless flip. moods: smug, happy, shock, eat, laugh."""
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(-s if flip else s, s)
    ctx.rotate(rot)
    soft_shadow(ctx, 0, 0, 70, 12, 0.25)
    ph = math.sin(T * 30) * run
    # tail
    tail = [(-38, -26), (-86, -12), (-130, -30), (-136, -66), (-112, -84)]
    tail = [(tx, ty + math.sin(T * 8 + i) * 4) for i, (tx, ty) in enumerate(tail)]
    stroke_path(ctx, tail, 14, INK, amp=0.5, seed=950)
    stroke_path(ctx, tail, 7, PINK, amp=0.5, seed=950)
    for i, fx_ in enumerate((-16, 24)):
        dxp = (ph if i == 0 else -ph) * 14
        shape(ctx, ellipse_pts(fx_ + dxp, -6 - abs(dxp) * 0.4, 15, 8, 8), PINK, lw=3.5, amp=0.3, seed=951 + i)
    shape(ctx, ellipse_pts(0, -44, 50, 38, 14), MOUSE_GREY, lw=LW, amp=0.6, seed=953)
    shape(ctx, ellipse_pts(16, -36, 26, 24, 12), MOUSE_LT, lw=0, amp=0.4, seed=954)
    # head
    hx, hy = 42, -86
    for ex, ey, r, sd in ((hx - 22, hy - 30, 25, 955), (hx + 12, hy - 34, 22, 956)):
        shape(ctx, ellipse_pts(ex, ey, r, r, 12), MOUSE_GREY, lw=LW - 1, amp=0.4, seed=sd)
        shape(ctx, ellipse_pts(ex, ey, r * 0.62, r * 0.62, 10), PINK, lw=0, amp=0.3, seed=sd + 10)
    shape(ctx, ellipse_pts(hx, hy, 32, 30, 14), MOUSE_GREY, lw=LW - 1, amp=0.4, seed=957)
    shape(ctx, ellipse_pts(hx + 28, hy + 8, 24, 16, 12), MOUSE_GREY, lw=LW - 1, amp=0.4, seed=958)
    if mood == "eat" or chew > 0:
        cb = 1 + 0.25 * abs(math.sin(T * 22)) * (chew or 1)
        shape(ctx, ellipse_pts(hx + 16, hy + 18, 18 * cb, 14 * cb, 10), MOUSE_LT, lw=3, amp=0.3, seed=959)
    ctx.arc(hx + 52, hy + 5, 7, 0, TAU)
    ctx.set_source_rgb(*hexc("e86a78"))
    ctx.fill_preserve()
    ctx.set_source_rgb(*INK)
    ctx.set_line_width(2.5)
    ctx.stroke()
    for j in (-1, 0, 1):
        stroke_path(ctx, [(hx + 40, hy + 10), (hx + 72, hy + 6 + j * 12)], 2, INK, amp=0.2, seed=960 + j)
    ex, ey = hx + 12, hy - 6
    if mood in ("happy", "laugh"):
        stroke_path(ctx, [(ex - 8, ey + 2), (ex, ey - 6), (ex + 8, ey + 2)], 3.5, INK, amp=0.2, seed=963)
    elif mood == "shock":
        shape(ctx, ellipse_pts(ex, ey, 11, 13, 10), (1, 1, 1), lw=3, amp=0.2, seed=964)
        ctx.arc(ex + 2, ey, 4, 0, TAU)
        ctx.set_source_rgb(*INK)
        ctx.fill()
    else:
        ctx.save()
        ctx.translate(ex, ey)
        ctx.scale(1, 1.3)
        ctx.arc(0, 0, 6, 0, TAU)
        ctx.restore()
        ctx.set_source_rgb(*INK)
        ctx.fill()
        ctx.arc(ex + 2, ey - 3, 2, 0, TAU)
        ctx.set_source_rgb(1, 1, 1)
        ctx.fill()
        if mood == "smug":
            stroke_path(ctx, [(ex - 9, ey - 4), (ex + 9, ey - 6)], 3.5, INK, amp=0.2, seed=965)
    if mood in ("laugh", "smug", "happy"):
        stroke_path(ctx, [(hx + 26, hy + 18), (hx + 36, hy + 22), (hx + 46, hy + 18)], 2.5, INK, amp=0.2, seed=966)
    if hat:
        shape(ctx, [(hx - 22, hy - 24), (hx + 22, hy - 32), (hx + 30, hy - 70), (hx + 58, hy - 86), (hx + 46, hy - 64),
                    (hx + 6, hy - 76)], RED, lw=3.5, amp=0.4, seed=967)
        shape(ctx, rect_pts(hx - 28, hy - 36, 56, 16, 8), (1, 1, 1), lw=3, amp=0.3, seed=968)
        shape(ctx, ellipse_pts(hx + 58, hy - 86, 9, 9, 8), (1, 1, 1), lw=3, amp=0.3, seed=969)
    # arms (+ cookie)
    wv = math.sin(T * 18) * 0.5 * wave
    if cookie:
        shape(ctx, ellipse_pts(hx + 34, hy + 42, 26, 24, 12), hexc("d99a4e"), lw=3.5, amp=0.4, seed=970)
        for j in range(3):
            ctx.arc(hx + 24 + j * 10, hy + 38 + (j % 2) * 8, 3, 0, TAU)
            ctx.set_source_rgb(*hexc("4a2a14"))
            ctx.fill()
        ctx.arc(hx + 50, hy + 28, 9, 0, TAU)     # bite mark
        ctx.set_source_rgb(*MOUSE_GREY)
        ctx.fill()
        for ax_ in (hx + 12, hx + 50):
            stroke_path(ctx, [(hx - 4, -50), (ax_, hy + 44)], 9, INK, amp=0.2, seed=971 + ax_)
            stroke_path(ctx, [(hx - 4, -50), (ax_, hy + 44)], 4, MOUSE_GREY, amp=0.2, seed=971 + ax_)
    elif wave > 0:
        ax_, ay_ = hx + 30 + math.cos(-1.2 + wv) * 50, -60 + math.sin(-1.2 + wv) * 50
        stroke_path(ctx, [(hx - 4, -50), (ax_, ay_)], 9, INK, amp=0.2, seed=975)
        stroke_path(ctx, [(hx - 4, -50), (ax_, ay_)], 4, MOUSE_GREY, amp=0.2, seed=975)
        ctx.arc(ax_, ay_, 7, 0, TAU)
        ctx.set_source_rgb(*PINK)
        ctx.fill()
    ctx.restore()
