"""Street sets, cars (top-down + side view) and props for PARALLEL PARKING."""
import math
import cairo
from toon import INK, STATE, hexc, noise, shape, stroke_path, ellipse_pts, rect_pts, text, clamp, lerp
import cast as C

LW = C.LW
ROAD = hexc("5d6170")
ROAD_DK = hexc("4f5361")
WALK = hexc("cfcab9")
WALK_DK = hexc("b5af9c")
GUS_CAR = hexc("e6463a")
GUS_CAR_DK = hexc("b8342b")
CAR_A = hexc("3f7fd1")
CAR_B = hexc("f0c23a")
BOSS_CAR = hexc("8f5cc9")
GLASS = hexc("a9d8ee")

_CACHE = {}


def cached(name, w, h, painter):
    if name not in _CACHE:
        s = cairo.ImageSurface(cairo.FORMAT_ARGB32, w, h)
        painter(cairo.Context(s))
        _CACHE[name] = s
    return _CACHE[name]


def rectf(c, x, y, w, h, col, lw=LW, r=0, seed=0):
    shape(c, rect_pts(x, y, w, h, r), col, lw=lw, amp=0.5, seed=seed)


# ================================================================== TOP-DOWN
# world (top-down): curb at x=780, parking lane centre x=650, driving lane centre x=390. Cars face "up" (-y).
CURB_X = 780
LANE_P = 650
LANE_D = 390
CAR_A_Y = 560          # parked car ahead of the spot
CAR_B_Y = 1630         # parked car behind the spot
SPOT_Y = 1095          # centre of the spot
BLOCK = 2200           # the street repeats every BLOCK px (for the loop ending)
HYDRANT = (845, 1350)
SIGN = (830, 860)


def _street_top(c):
    W_, H_ = 1080, BLOCK
    c.set_source_rgb(*ROAD)
    c.paint()
    for i in range(160):                      # asphalt speckle
        c.arc(noise(i, 1) * W_, noise(i, 2) * H_, 2 + noise(i, 3) * 3, 0, 2 * math.pi)
        c.set_source_rgba(1, 1, 1, 0.06)
        c.fill()
    for y in range(0, H_, 220):              # centre line dashes
        rectf(c, 118, y + 30, 18, 120, hexc("f3e9c6"), lw=0, seed=y)
    c.set_source_rgb(*WALK)
    c.rectangle(CURB_X, 0, W_ - CURB_X, H_)
    c.fill()
    for y in range(0, H_, 150):
        stroke_path(c, [(CURB_X + 20, y), (W_, y)], 3, WALK_DK, amp=0.3, seed=y + 1)
    stroke_path(c, [(CURB_X, 0), (CURB_X, H_)], 14, hexc("e9e4d4"), amp=0, seed=0)
    stroke_path(c, [(CURB_X - 7, 0), (CURB_X - 7, H_)], 4, INK, amp=0.3, seed=2)
    # painted bay lines
    for y in (CAR_A_Y - 260, SPOT_Y - 300, SPOT_Y + 300, CAR_B_Y + 260):
        stroke_path(c, [(CURB_X - 10, y), (CURB_X - 70, y)], 6, (1, 1, 1, 0.8), amp=0.3, seed=y)
    # trees along the sidewalk (canopies from above)
    for i, y in enumerate((200, 1500, 2050)):
        for k_ in range(6):
            a = k_ * math.pi / 3
            shape(c, ellipse_pts(990 + math.cos(a) * 50, y + math.sin(a) * 50, 80, 80, 12),
                  hexc("4caf50") if k_ % 2 else hexc("3c9442"), lw=4, amp=0.6, seed=i * 10 + k_)


def street_top():
    return cached("street_top", 1080, BLOCK, _street_top)


def hydrant_top(c, x, y):
    shape(c, ellipse_pts(x, y, 34, 34, 12), hexc("d6402f"), lw=LW, amp=0.4, seed=800)
    shape(c, ellipse_pts(x, y, 16, 16, 10), hexc("f06a55"), lw=3, amp=0.3, seed=801)


def sign_top(c, x, y):
    """The RESERVED sign, seen from above: a pole + the plate edge-on (tiny, easy to miss)."""
    shape(c, ellipse_pts(x, y, 12, 12, 8), hexc("8b8f99"), lw=3, amp=0.2, seed=802)
    rectf(c, x - 50, y - 8, 100, 16, hexc("3a6fd8"), lw=3, seed=803)
    text(c, "RESERVED", x, y, 11, (1, 1, 1), font="Fredoka", seed=4)


def car_top(c, x, y, ang, color, kind="sedan", brake=0.0, reverse=0.0, steer=0.0, driver=None, alarm=0.0,
            squash=1.0, seed=0):
    """Top-down car, front pointing up at ang=0. kind: sedan | convertible | tiny."""
    L = {"sedan": 470, "convertible": 440, "tiny": 300}[kind]
    Wd = {"sedan": 230, "convertible": 220, "tiny": 190}[kind]
    c.save()
    c.translate(x, y)
    c.rotate(ang)
    c.scale(1, squash)
    # shadow
    c.save()
    c.translate(10, 14)
    shape(c, rect_pts(-Wd / 2, -L / 2, Wd, L, 60), (0, 0, 0, 0.18), lw=0, amp=0, seed=0)
    c.restore()
    # wheels (front ones steer)
    for sx in (-1, 1):
        for sy, st in ((-1, steer), (1, 0.0)):
            c.save()
            c.translate(sx * (Wd / 2 - 4), sy * L * 0.3)
            c.rotate(st)
            shape(c, rect_pts(-16, -38, 32, 76, 10), hexc("1f1f24"), lw=3, amp=0.3, seed=seed + 1)
            c.restore()
    body = rect_pts(-Wd / 2, -L / 2, Wd, L, 70 if kind != "tiny" else 80)
    dk = tuple(v * 0.8 for v in color)
    shape(c, body, color, lw=LW + 0.5, amp=0.6, seed=seed + 2)
    # lights
    for sx in (-1, 1):
        shape(c, ellipse_pts(sx * Wd * 0.3, -L / 2 + 14, 22, 10, 10), hexc("fff2b3"), lw=3, amp=0.2, seed=seed + 3)
        tl = hexc("ff3b30") if brake > 0.5 else (hexc("ffffff") if reverse > 0.5 else hexc("a3302a"))
        shape(c, ellipse_pts(sx * Wd * 0.3, L / 2 - 12, 22, 10, 10), tl, lw=3, amp=0.2, seed=seed + 4)
        if brake > 0.5 or reverse > 0.5:
            g = cairo.RadialGradient(sx * Wd * 0.3, L / 2, 0, sx * Wd * 0.3, L / 2, 90)
            col = (1, 0.2, 0.15) if brake > 0.5 else (1, 1, 1)
            g.add_color_stop_rgba(0, *col, 0.45)
            g.add_color_stop_rgba(1, *col, 0)
            c.set_source(g)
            c.arc(sx * Wd * 0.3, L / 2, 90, 0, 2 * math.pi)
            c.fill()
    if alarm > 0 and int(STATE["t"] * 8) % 2 == 0:
        for sy in (-1, 1):
            for sx in (-1, 1):
                g = cairo.RadialGradient(sx * Wd * 0.4, sy * L * 0.45, 0, sx * Wd * 0.4, sy * L * 0.45, 120)
                g.add_color_stop_rgba(0, 1, 0.75, 0.1, 0.7)
                g.add_color_stop_rgba(1, 1, 0.75, 0.1, 0)
                c.set_source(g)
                c.paint()
    # mirrors
    for sx in (-1, 1):
        shape(c, ellipse_pts(sx * (Wd / 2 + 14), -L * 0.12, 16, 10, 8), color, lw=3, amp=0.2, seed=seed + 5)
    if kind == "convertible":
        shape(c, [(-Wd / 2 + 26, -L * 0.18), (Wd / 2 - 26, -L * 0.18), (Wd / 2 - 30, -L * 0.24), (-Wd / 2 + 30, -L * 0.24)],
              GLASS, lw=3.5, amp=0.3, seed=seed + 6, smooth=False)
        shape(c, rect_pts(-Wd / 2 + 22, -L * 0.16, Wd - 44, L * 0.5, 30), hexc("3b2f2a"), lw=4, amp=0.3, seed=seed + 7)
        for sx in (-1, 1):       # seats
            shape(c, rect_pts(sx * Wd * 0.22 - 38, -L * 0.04, 76, 90, 18), hexc("e9dcc2"), lw=3, amp=0.3, seed=seed + 8)
        shape(c, rect_pts(-Wd / 2 + 30, L * 0.22, Wd - 60, 50, 16), hexc("e9dcc2"), lw=3, amp=0.3, seed=seed + 9)
        if driver:
            driver(c, -Wd * 0.22, 0.0)
        stroke_path(c, [(-Wd / 2 + 8, L * 0.36), (Wd / 2 - 8, L * 0.36)], 3, dk, amp=0.3, seed=seed + 10)
    else:
        shape(c, rect_pts(-Wd / 2 + 22, -L * 0.24, Wd - 44, L * 0.18, 26), GLASS, lw=3.5, amp=0.3, seed=seed + 11)
        shape(c, rect_pts(-Wd / 2 + 26, -L * 0.06, Wd - 52, L * 0.32, 26), dk, lw=3.5, amp=0.3, seed=seed + 12)
        shape(c, rect_pts(-Wd / 2 + 24, L * 0.26, Wd - 48, L * 0.12, 22), GLASS, lw=3.5, amp=0.3, seed=seed + 13)
        if driver:
            driver(c, 0, 0)
    c.restore()


def gus_from_above(c, x, y, wheel=0.0, look=0.0, arms_up=0.0):
    """Gus seen from directly above: spiky hair, long nose poking forward, arms on the wheel."""
    t = STATE["t"]
    wx, wy = x, y - 70
    if arms_up < 0.5:
        for sx in (-1, 1):
            C.noodle(c, [(x + sx * 40, y + 20), (x + sx * 46, y - 20), (wx + sx * 30 * math.cos(wheel), wy - 4)], 26,
                     C.CARDI, ink=4, seed=820 + sx)
    shape(c, ellipse_pts(wx, wy, 44, 44, 14), None, lw=9, amp=0.3, seed=822)
    stroke_path(c, [(wx - 40 * math.cos(wheel), wy - 40 * math.sin(wheel)), (wx + 40 * math.cos(wheel), wy + 40 * math.sin(wheel))],
                6, amp=0.2, seed=823)
    shape(c, ellipse_pts(x, y + 30, 70, 40, 12), C.CARDI, lw=4, amp=0.4, seed=824)   # shoulders
    c.save()
    c.translate(x, y)
    c.rotate(look)
    shape(c, rect_pts(-12, -82, 24, 56, 12), C.SKIN, lw=4, amp=0.3, seed=825)          # the nose, from above
    c.arc(0, -80, 11, 0, 2 * math.pi)
    c.set_source_rgb(*C.NOSE_TIP)
    c.fill()
    pts = []
    for i in range(16):
        a = i * math.pi / 8
        r = 44 if i % 2 else 64 + 6 * noise(i, 9)
        pts.append((math.cos(a) * r, math.sin(a) * r))
    shape(c, pts, C.HAIR, lw=4, amp=0.4, seed=826, smooth=False)
    c.restore()
    if arms_up >= 0.5:
        for sx in (-1, 1):
            C.noodle(c, [(x + sx * 50, y + 20), (x + sx * 90, y - 10), (x + sx * 110, y - 60)], 26, C.CARDI, ink=4,
                     seed=827 + sx)
            shape(c, ellipse_pts(x + sx * 110, y - 70, 22, 22, 10), C.SKIN, lw=4, amp=0.3, seed=829 + sx)


def boss_from_above(c, x, y):
    shape(c, ellipse_pts(x, y + 26, 60, 36, 12), C.B_RED, lw=4, amp=0.4, seed=830)
    shape(c, ellipse_pts(x, y, 58, 58, 14), C.B_HAIR, lw=4, amp=0.4, seed=831)
    for r in (40, 24):
        shape(c, ellipse_pts(x, y, r, r, 12), None, lw=3, line=C.B_HAIR_DK, amp=0.3, seed=832 + r)
    stroke_path(c, [(x - 20, y - 40), (x + 50, y + 40)], 8, C.GOLD, amp=0.2, seed=834)


def tire_marks(c, pts, alpha=0.25):
    for off in (-80, 80):
        c.move_to(pts[0][0] + off, pts[0][1])
        for p in pts[1:]:
            c.line_to(p[0] + off, p[1])
        c.set_source_rgba(0.1, 0.1, 0.12, alpha)
        c.set_line_width(22)
        c.stroke()


# ================================================================== SIDE VIEW
# world (side): sidewalk y 2200..2350, curb 2350, parked cars' wheels at y=2520, road below, Gus's lane y=2760
SW, SH = 2400, 3300
SIDE_CURB = 2350
PARK_Y = 2520
LANE_Y = 2760
SPOT_X0, SPOT_X1 = 1000, 1650
SIGN_X = 1330


def building(c, x, w, top, color, trim, seed, sunset=False):
    rectf(c, x, top, w, 2210 - top, color, seed=seed)
    rectf(c, x - 10, top - 30, w + 20, 40, trim, seed=seed + 1)
    rows = int((2000 - top) // 260)
    for r in range(rows):
        for k_ in range(int(w // 220)):
            wx = x + 40 + k_ * 220
            wy = top + 80 + r * 260
            if wy + 170 > 1900:
                continue
            g = hexc("ffd98a") if sunset and noise(r, k_, seed) > 0.5 else hexc("bfe3f3")
            rectf(c, wx, wy, 140, 170, g, lw=4, seed=seed + 10 + r * 7 + k_)
            stroke_path(c, [(wx + 70, wy), (wx + 70, wy + 170)], 3, amp=0.2, seed=seed + 2)
            rectf(c, wx - 10, wy + 168, 160, 16, trim, lw=3, seed=seed + 3)


WINDOWS = []      # (x, y) of windows that heads can pop out of -- filled by _street_side


def _street_side(c, sunset=False):
    g = cairo.LinearGradient(0, 0, 0, 2200)
    if sunset:
        g.add_color_stop_rgb(0, *hexc("f08a5d"))
        g.add_color_stop_rgb(0.6, *hexc("f9c784"))
        g.add_color_stop_rgb(1, *hexc("fde3a7"))
    else:
        g.add_color_stop_rgb(0, *hexc("8fd0f2"))
        g.add_color_stop_rgb(1, *hexc("d9f0fa"))
    c.set_source(g)
    c.paint()
    if sunset:
        c.arc(1900, 700, 160, 0, 2 * math.pi)
        c.set_source_rgba(1, 0.95, 0.7, 0.9)
        c.fill()
    else:
        for i in range(3):
            for k_ in range(4):
                c.arc(300 + i * 800 + k_ * 60, 260 + 30 * (k_ % 2), 70, 0, 2 * math.pi)
            c.set_source_rgba(1, 1, 1, 0.9)
            c.fill()
    specs = [(-40, 640, 700, "e07a4f", "f4f1ea"), (620, 760, 1000, "5aa9c4", "f4f1ea"),
             (1400, 520, 1050, "e6b24a", "fff6e0"), (1940, 700, 800, "c8604e", "f4f1ea")]
    WINDOWS.clear()
    for i, (x, w, top, col, trim) in enumerate(specs):
        building(c, x, w, top, hexc(col), hexc(trim), 900 + i * 40, sunset)
        rows = int((2000 - top) // 260)
        for r in range(rows):
            for k_ in range(int(w // 220)):
                wy = top + 80 + r * 260
                if wy + 170 <= 1900:
                    WINDOWS.append((x + 40 + k_ * 220 + 70, wy + 170))
    # shop fronts at street level
    for i, (x, label, col) in enumerate(((60, "BAKERY", "f2c230"), (760, "PIZZA NONNA", "d6402f"),
                                         (1500, "BOOKS", "3a6fd8"), (2020, "CAFE", "4fa83d"))):
        rectf(c, x, 1900, 420 if i != 1 else 520, 300, hexc("fff6e0"), seed=950 + i)
        rectf(c, x + 30, 1960, 360 if i != 1 else 460, 220, hexc("bfe3f3"), lw=4, seed=960 + i)
        rectf(c, x - 10, 1860, 440 if i != 1 else 540, 70, hexc(col), seed=970 + i)
        text(c, label, x + (210 if i != 1 else 260), 1895, 44, (1, 1, 1), outline=6, seed=i)
    c.set_source_rgb(*WALK)
    c.rectangle(0, 2200, SW, SIDE_CURB - 2200)
    c.fill()
    stroke_path(c, [(0, 2200), (SW, 2200)], LW, amp=0.3, seed=980)
    c.set_source_rgb(*ROAD)
    c.rectangle(0, SIDE_CURB, SW, SH - SIDE_CURB)
    c.fill()
    rectf(c, -20, SIDE_CURB - 10, SW + 40, 36, hexc("e9e4d4"), seed=981)
    for x in range(0, SW, 300):
        rectf(c, x + 40, 3050, 180, 22, hexc("f3e9c6"), lw=0, seed=x)


def street_side(sunset=False):
    return cached("side_sun" if sunset else "side_day", SW, SH, lambda c: _street_side(c, sunset))


def sign_side(c, x=SIGN_X, base=SIDE_CURB - 20, s=1.0, dino=True):
    c.save()
    c.translate(x, base)
    c.scale(s, s)
    rectf(c, -10, -560, 20, 560, hexc("8b8f99"), lw=4, seed=985)
    rectf(c, -110, -660, 220, 170, hexc("3a6fd8"), seed=986, r=10)
    rectf(c, -96, -646, 192, 142, None, lw=3, seed=987, r=8) if False else None
    text(c, "RESERVED", 0, -612, 34, (1, 1, 1), font="Luckiest Guy", seed=7)
    text(c, "THE BOSS", 0, -558, 30, C.GOLD, font="Luckiest Guy", seed=8)
    if dino:
        C.dino_doodle(c, 82, -520, 0.18, happy=True)
    c.restore()


def car_side(c, x, base, color, kind="sedan", flip=False, driver=None, front_driver=None, bounce=0.0, tilt=0.0,
             alarm=0.0, seed=0, wheel_rot=0.0, brake=0.0, reverse=0.0, exhaust=0.0):
    """Side-view car; origin at the ground under the car's centre. Faces right unless flip."""
    L = {"sedan": 620, "convertible": 580, "tiny": 380}[kind]
    Hh = {"sedan": 260, "convertible": 190, "tiny": 290}[kind]
    c.save()
    c.translate(x, base - bounce)
    if flip:
        c.scale(-1, 1)
    c.rotate(tilt)
    dk = tuple(v * 0.8 for v in color)
    if kind == "convertible" and driver:
        driver(c)                          # Gus sits in the open cabin
    if kind == "sedan":
        cab = [(-L * 0.28, -Hh * 0.55), (-L * 0.16, -Hh), (L * 0.14, -Hh), (L * 0.28, -Hh * 0.55)]
        shape(c, cab, color, lw=LW, amp=0.5, seed=seed + 1, smooth=False)
        shape(c, [(-L * 0.24, -Hh * 0.58), (-L * 0.14, -Hh * 0.92), (-L * 0.02, -Hh * 0.92), (-L * 0.02, -Hh * 0.58)],
              GLASS, lw=3.5, amp=0.3, seed=seed + 2, smooth=False)
        shape(c, [(L * 0.02, -Hh * 0.58), (L * 0.02, -Hh * 0.92), (L * 0.12, -Hh * 0.92), (L * 0.24, -Hh * 0.58)],
              GLASS, lw=3.5, amp=0.3, seed=seed + 3, smooth=False)
    elif kind == "tiny":
        cab = [(-L * 0.4, -Hh * 0.5), (-L * 0.3, -Hh), (L * 0.2, -Hh), (L * 0.42, -Hh * 0.45)]
        if front_driver:
            front_driver(c)
        shape(c, cab, color, lw=LW, amp=0.5, seed=seed + 1)
        shape(c, [(-L * 0.28, -Hh * 0.55), (-L * 0.22, -Hh * 0.9), (L * 0.16, -Hh * 0.9), (L * 0.32, -Hh * 0.52)],
              GLASS, lw=3.5, amp=0.3, seed=seed + 2, smooth=False)
    body = [(-L / 2, -40), (-L / 2 + 10, -Hh * 0.55), (L / 2 - 30, -Hh * 0.58 if kind != "tiny" else -Hh * 0.5),
            (L / 2, -Hh * 0.3), (L / 2, -40), (L / 2 - 20, -20), (-L / 2 + 20, -20)]
    shape(c, body, color, lw=LW, amp=0.5, seed=seed + 4)
    if kind == "convertible":
        stroke_path(c, [(L * 0.12, -Hh * 0.58), (L * 0.2, -Hh * 1.15)], 9, INK, amp=0.2, seed=seed + 5)
        stroke_path(c, [(L * 0.12, -Hh * 0.58), (L * 0.2, -Hh * 1.15)], 4, hexc("c9ced6"), amp=0.2, seed=seed + 5)
        c.move_to(L * 0.12, -Hh * 0.6)
        c.line_to(L * 0.2, -Hh * 1.15)
        c.line_to(L * 0.26, -Hh * 1.15)
        c.line_to(L * 0.2, -Hh * 0.6)
        c.set_source_rgba(*GLASS, 0.5)
        c.fill()
    stroke_path(c, [(-L * 0.04, -Hh * 0.5), (-L * 0.04, -40)], 3, dk, amp=0.3, seed=seed + 6)
    stroke_path(c, [(L * 0.04, -Hh * 0.38), (L * 0.1, -Hh * 0.38)], 5, dk, amp=0.2, seed=seed + 7)
    shape(c, ellipse_pts(L / 2 - 14, -Hh * 0.38, 14, 12, 10), hexc("fff2b3"), lw=3, amp=0.2, seed=seed + 8)
    tl = hexc("ff3b30") if brake > 0.5 else (hexc("ffffff") if reverse > 0.5 else hexc("a3302a"))
    shape(c, ellipse_pts(-L / 2 + 10, -Hh * 0.42, 10, 14, 10), tl, lw=3, amp=0.2, seed=seed + 9)
    if alarm > 0 and int(STATE["t"] * 8) % 2 == 0:
        g = cairo.RadialGradient(0, -Hh * 0.5, 0, 0, -Hh * 0.5, L * 0.7)
        g.add_color_stop_rgba(0, 1, 0.75, 0.1, 0.5)
        g.add_color_stop_rgba(1, 1, 0.75, 0.1, 0)
        c.set_source(g)
        c.paint()
    for wx in (-L * 0.3, L * 0.3):
        c.save()
        c.translate(wx, -40)
        c.rotate(wheel_rot)
        r = 56 if kind != "tiny" else 46
        shape(c, ellipse_pts(0, 0, r, r, 16), hexc("1f1f24"), lw=LW, amp=0.3, seed=seed + 10)
        shape(c, ellipse_pts(0, 0, r * 0.5, r * 0.5, 12), hexc("c9ced6"), lw=3, amp=0.2, seed=seed + 11)
        stroke_path(c, [(-r * 0.4, 0), (r * 0.4, 0)], 3, amp=0, seed=0)
        c.restore()
    if exhaust > 0:
        for i in range(3):
            ph = (STATE["t"] * 2 + i / 3) % 1
            c.arc(-L / 2 - 30 - ph * 120, -50 - ph * 40, 18 + ph * 30, 0, 2 * math.pi)
            c.set_source_rgba(0.85, 0.85, 0.85, 0.6 * (1 - ph) * exhaust)
            c.fill()
    c.restore()


def popcorn_cart(c, x, base, s=1.0):
    c.save()
    c.translate(x, base)
    c.scale(s, s)
    rectf(c, -160, -330, 320, 260, hexc("f6f2e6"), seed=1000)
    for i in range(-3, 4):
        c.rectangle(i * 45 - 12, -330, 24, 260)
    c.set_source_rgba(*hexc("d6402f"), 0.85)
    c.fill()
    shape(c, rect_pts(-160, -330, 320, 260), None, lw=LW, amp=0.5, seed=1000)
    rectf(c, -130, -470, 260, 140, hexc("bfe3f3"), lw=4, seed=1001)
    for i in range(14):
        c.arc(-110 + noise(i, 1) * 220, -360 - noise(i, 2) * 90, 14, 0, 2 * math.pi)
        c.set_source_rgb(*hexc("fff3c4"))
        c.fill()
    rectf(c, -150, -540, 300, 70, hexc("f2c230"), seed=1002, r=8)
    text(c, "POPCORN", 0, -505, 44, hexc("d6402f"), seed=9)
    for wx in (-100, 100):
        shape(c, ellipse_pts(wx, -50, 42, 42, 12), hexc("1f1f24"), lw=LW, amp=0.3, seed=1003)
    c.restore()


def foam_finger(c, x, y, s=1.0, rot=0.0, label="#1"):
    c.save()
    c.translate(x, y)
    c.rotate(rot)
    c.scale(s, s)
    shape(c, [(-50, 60), (-55, -40), (-20, -50), (-20, -160), (10, -170), (20, -50), (55, -40), (50, 60)],
          hexc("f2c230"), lw=LW, amp=0.5, seed=1010, smooth=False)
    text(c, label, 0, 10, 40, hexc("3a6fd8"), seed=10)
    c.restore()


def scoreboard(c, x, y, s, spot, gus, blink=0.0):
    c.save()
    c.translate(x, y)
    c.scale(s, s)
    rectf(c, -330, -170, 660, 340, hexc("1e2230"), seed=1020, r=16)
    text(c, "SCOREBOARD", 0, -125, 42, C.GOLD, seed=11)
    for i, (lab, val) in enumerate((("SPOT", spot), ("GUS", gus))):
        xx = -160 + i * 320
        text(c, lab, xx, -50, 46, (1, 1, 1), seed=12 + i)
        col = hexc("ff6b5a") if i == 0 else hexc("7be37b")
        text(c, str(val), xx, 60, 110, col, seed=14 + i)
    c.restore()


def speech(c, x, y, txt, size=48, tail=(-40, 90), alpha=1.0):
    if alpha <= 0:
        return
    from toon import text_width
    w = text_width(c, txt, size) + 70
    h = size * 1.9
    c.push_group()
    shape(c, [(x - w / 2, y - h / 2), (x + w / 2, y - h / 2), (x + w / 2, y + h / 2), (x + 20, y + h / 2),
              (x + tail[0], y + tail[1]), (x - 30, y + h / 2), (x - w / 2, y + h / 2)], (1, 1, 1), lw=LW, amp=0.4,
          seed=1030, smooth=False)
    text(c, txt, x, y, size, INK, seed=len(txt))
    c.pop_group_to_source()
    c.paint_with_alpha(alpha)


def headset(c, x, y, s=1.0):
    """Commentator headset (drawn over a coworker head; x,y = head centre)."""
    c.save()
    c.translate(x, y)
    c.scale(s, s)
    c.arc(0, 0, 140, math.pi * 1.05, math.pi * 1.95)
    c.set_source_rgb(*INK)
    c.set_line_width(14)
    c.stroke()
    for sx in (-1, 1):
        shape(c, ellipse_pts(sx * 135, 0, 26, 40, 10), hexc("2d2f38"), lw=4, amp=0.3, seed=1040 + sx)
    stroke_path(c, [(-135, 30), (-110, 100), (-40, 120)], 6, amp=0.2, seed=1042)
    shape(c, ellipse_pts(-30, 120, 18, 14, 10), hexc("2d2f38"), lw=3, amp=0.2, seed=1043)
    c.restore()


def trophy(c, x, y, s=1.0):
    c.save()
    c.translate(x, y)
    c.scale(s, s)
    shape(c, [(-90, -200), (90, -200), (70, -90), (20, -50), (20, 0), (60, 20), (-60, 20), (-20, 0), (-20, -50),
              (-70, -90)], C.GOLD, lw=LW, amp=0.4, seed=1050, smooth=False)
    for sx in (-1, 1):
        c.arc(sx * 95, -150, 36, 0, 2 * math.pi)
        c.set_source_rgb(*INK)
        c.set_line_width(14)
        c.stroke()
        c.arc(sx * 95, -150, 36, 0, 2 * math.pi)
        c.set_source_rgb(*C.GOLD)
        c.set_line_width(6)
        c.stroke()
    text(c, "P", 0, -130, 60, hexc("b98a20"), seed=16)
    c.restore()
