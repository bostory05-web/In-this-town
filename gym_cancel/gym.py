"""Sets + props for CANCEL MY MEMBERSHIP. Static backgrounds are painted once and cached.

HOME  : x 0..1400, y 0..2600. Couch seat at y=1960. Gus sits at (GUS_HOME).
GYM   : x 0..1400, y -3300..2600. Floor at y=2250. The rope hangs at x=ROPE_X from the ceiling (y=-3150)
        to the mat. The CANCELLATIONS desk is on a little balcony at the very top (floor y=PLAT_Y).
"""
import math
import cairo
from toon import INK, STATE, hexc, noise, snoise, shape, stroke_path, ellipse_pts, rect_pts, text, clamp, lerp, \
    spline, jit
import cast as C

LW = C.LW
ORANGE = hexc("f2802a")
ORANGE_DK = hexc("c45f16")
GYM_WALL = hexc("434a5c")
GYM_WALL_DK = hexc("353b4a")
GYM_FLOOR = hexc("2b2f3a")
RED = hexc("d9302c")
GREEN = hexc("27a35a")
CREAM = hexc("fbf6ea")

HOME_W, HOME_H = 1400, 3200
SEAT_Y = 1960
GUS_HOME = (640, 2250, 0.95)        # legs hidden: body bottom sits on the cushion

GYM_Y0, GYM_H = -4300, 7000
FLOOR_Y = 2250
ROPE_X = 640
CEIL_Y = -4100
PLAT_Y = -2500
DESK = (1060, PLAT_Y)               # desk centre-x, floor
CLERK = (1180, PLAT_Y, 0.82)
MIRROR = (880, 1180, 440, 760)      # x, y, w, h  (right wall)

_CACHE = {}


def cached(name, w, h, painter, ox=0, oy=0):
    if name not in _CACHE:
        s = cairo.ImageSurface(cairo.FORMAT_ARGB32, w, h)
        c = cairo.Context(s)
        c.translate(-ox, -oy)
        painter(c)
        _CACHE[name] = (s, ox, oy)
    return _CACHE[name]


def blit(ctx, entry):
    s, ox, oy = entry
    ctx.set_source_surface(s, ox, oy)
    ctx.paint()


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


def arrow_up(c, x, y, s=1.0, col=ORANGE):
    c.save()
    c.translate(x, y)
    c.scale(s, s)
    shape(c, [(-40, 0), (-40, -120), (-90, -120), (0, -220), (90, -120), (40, -120), (40, 0)], col, lw=LW,
          amp=0.4, seed=7, smooth=False)
    c.restore()


def dumbbell(c, x, y, s=1.0, rot=0.0, col=hexc("2a2a32"), seed=0):
    c.save()
    c.translate(x, y)
    c.rotate(rot)
    c.scale(s, s)
    stroke_path(c, [(-70, 0), (70, 0)], 18, INK, amp=0.3, seed=seed)
    stroke_path(c, [(-70, 0), (70, 0)], 10, hexc("b9bec7"), amp=0.3, seed=seed)
    for sx in (-1, 1):
        shape(c, rect_pts(sx * 70 - 22, -42, 44, 84, 10), col, lw=LW, amp=0.3, seed=seed + 1 + sx)
    c.restore()


def cobweb(c, x, y, s=1.0, flip=False):
    c.save()
    c.translate(x, y)
    c.scale(-s if flip else s, s)
    for i in range(6):
        a = i / 5 * math.pi / 2
        c.move_to(0, 0)
        c.line_to(math.cos(a) * 160, math.sin(a) * 160)
    for r in (40, 80, 120):
        pts = [(math.cos(i / 5 * math.pi / 2) * r, math.sin(i / 5 * math.pi / 2) * r) for i in range(6)]
        c.move_to(*pts[0])
        for p in pts[1:]:
            c.line_to(*p)
    c.set_source_rgba(1, 1, 1, 0.75)
    c.set_line_width(2.5)
    c.stroke()
    c.restore()


# ================================================================== HOME
def _home(c):
    c.rectangle(0, 0, HOME_W, HOME_H)
    c.set_source(vgrad(0, 2000, hexc("8fa9c4"), hexc("7a93ad")))
    c.fill()
    for i in range(16):        # wallpaper stripes
        c.rectangle(i * 90, 0, 40, 2000)
    c.set_source_rgba(1, 1, 1, 0.07)
    c.fill()
    c.rectangle(0, 2000, HOME_W, HOME_H - 2000)
    c.set_source(vgrad(2000, HOME_H, hexc("a87448"), hexc("8a5a35")))
    c.fill()
    for i in range(12):
        stroke_path(c, [(0, 2060 + i * 50), (HOME_W, 2060 + i * 50)], 2.5, hexc("7a4e2c"), amp=0.5, seed=10 + i)
    rectf(c, -20, 1960, HOME_W + 40, 50, hexc("e8e2d4"), seed=3)
    # picture frame (a pizza, of course)
    rectf(c, 150, 420, 300, 240, hexc("8a5428"), seed=4)
    rectf(c, 175, 445, 250, 190, hexc("f4e2b8"), seed=5)
    shape(c, [(300, 470), (390, 610), (210, 610)], hexc("f0b43c"), lw=4, amp=0.4, seed=6, smooth=False)
    for (px, py) in ((300, 540), (270, 585), (330, 590)):
        c.arc(px, py, 12, 0, 2 * math.pi)
        c.set_source_rgb(*RED)
        c.fill()
    # wall calendar
    rectf(c, 960, 360, 300, 380, CREAM, seed=8)
    rectf(c, 960, 360, 300, 90, RED, seed=9)
    text(c, "DECEMBER", 1110, 405, 44, (1, 1, 1), outline=5, seed=10)
    for r in range(5):
        for k_ in range(7):
            c.rectangle(980 + k_ * 38, 470 + r * 50, 30, 40)
    c.set_source_rgba(0.6, 0.6, 0.65, 0.5)
    c.fill()
    text(c, "GYM?", 1110, 700, 30, hexc("9aa0ae"), font="Fredoka", seed=11)
    # floor lamp
    stroke_path(c, [(1260, 1990), (1260, 1000)], 12, INK, amp=0.3, seed=12)
    shape(c, [(1170, 1000), (1350, 1000), (1310, 860), (1210, 860)], hexc("f3d98b"), lw=LW, amp=0.4, seed=13,
          smooth=False)
    glow(c, 1260, 1000, 380, (1, 0.92, 0.6), 0.25)
    # dusty gym bag + dumbbell in the corner, with cobwebs
    shape(c, [(40, 1990), (60, 1830), (300, 1820), (330, 1990)], hexc("3a6fd8"), lw=LW, amp=0.6, seed=14)
    text(c, "IRONPUMP", 190, 1905, 40, ORANGE, outline=5, seed=15)
    stroke_path(c, [(110, 1830), (170, 1750), (240, 1825)], 9, INK, amp=0.4, seed=16)
    dumbbell(c, 420, 1960, 0.9, seed=17)
    cobweb(c, 0, 0, 1.4)
    cobweb(c, 40, 1830, 0.6)
    cobweb(c, 470, 1920, 0.45, flip=True)
    # couch back + arms (seat front is drawn over Gus later)
    shape(c, [(230, 1960), (210, 1500), (300, 1440), (1100, 1440), (1190, 1500), (1170, 1960)], hexc("6d8b3a"),
          lw=LW, amp=0.6, seed=20)
    for i in range(2):
        shape(c, rect_pts(300 + i * 400, 1520, 390, 440, 40), hexc("7d9c45"), lw=LW, amp=0.6, seed=21 + i)


def home():
    return cached("home", HOME_W, HOME_H, _home)


def couch_front(ctx):
    shape(ctx, rect_pts(150, 1900, 1100, 220, 40), hexc("7d9c45"), lw=LW, amp=0.6, seed=30)
    for sx, x in ((-1, 120), (1, 1160)):
        shape(ctx, rect_pts(x, 1650, 130, 480, 50), hexc("6d8b3a"), lw=LW, amp=0.6, seed=31 + sx)
    stroke_path(ctx, [(700, 1910), (700, 2110)], 4, hexc("5a7430"), amp=0.5, seed=33)


def coffee_table(ctx, chips=1.0, T=0.0):
    shape(ctx, rect_pts(180, 2330, 1040, 80, 14), hexc("8a5428"), lw=LW, amp=0.5, seed=40)
    for x in (230, 1150):
        shape(ctx, rect_pts(x, 2400, 40, 200, 6), hexc("6a3d1f"), lw=LW, amp=0.4, seed=41)
    # chips bowl
    shape(ctx, [(330, 2340), (300, 2260), (560, 2260), (530, 2340)], hexc("e8e2d4"), lw=LW, amp=0.4, seed=42,
          smooth=False)
    for i in range(int(7 * chips)):
        shape(ctx, ellipse_pts(340 + i * 30, 2250 - (i % 3) * 14, 26, 16, 8, rot=i * 0.7), hexc("f2c14e"), lw=3,
              amp=0.4, seed=43 + i)
    # soda can
    shape(ctx, rect_pts(880, 2180, 80, 150, 12), RED, lw=LW, amp=0.4, seed=50)
    stroke_path(ctx, [(890, 2230), (950, 2230)], 6, (1, 1, 1), amp=0.3, seed=51)


def tv_glow(ctx, T, a=1.0):
    """Off-screen TV: flickering blue light on the scene (loop-safe flicker)."""
    f = 0.75 + 0.25 * math.sin(T * 2 * math.pi * 3) * math.sin(T * 2 * math.pi * 0.8 + 1)
    ctx.save()
    ctx.identity_matrix()
    g = cairo.LinearGradient(0, 1920, 0, 0)
    g.add_color_stop_rgba(0, 0.4, 0.6, 1.0, 0.16 * f * a)
    g.add_color_stop_rgba(1, 0.4, 0.6, 1.0, 0.0)
    ctx.set_source(g)
    ctx.paint()
    ctx.restore()


# ================================================================== GYM
def _gym(c):
    c.rectangle(0, GYM_Y0, 1400, GYM_H)
    c.set_source(vgrad(GYM_Y0, FLOOR_Y, hexc("2d3240"), GYM_WALL))
    c.fill()
    # wall panels
    for i in range(8):
        c.rectangle(i * 180 + 10, GYM_Y0, 6, FLOOR_Y - GYM_Y0)
    c.set_source_rgba(0, 0, 0, 0.18)
    c.fill()
    # orange stripe
    c.rectangle(0, 1560, 1400, 60)
    c.set_source_rgb(*ORANGE)
    c.fill()
    # ceiling beam + lights
    rectf(c, -20, CEIL_Y - 150, 1440, 150, hexc("23262f"), seed=60)
    for x in (200, 700, 1200):
        glow(c, x, CEIL_Y + 30, 400, (1, 0.95, 0.8), 0.2)
        shape(c, rect_pts(x - 100, CEIL_Y, 200, 30, 8), hexc("f6f2e0"), lw=4, amp=0.3, seed=61)
    # logo
    text(c, "IRONPUMP", 700, 330, 150, ORANGE, outline=12, seed=62, rot=-0.03)
    text(c, "GYM", 700, 470, 90, (1, 1, 1), outline=10, seed=63)
    # the big CANCEL sign by the rope + arrows all the way up
    rectf(c, 40, 1000, 470, 300, CREAM, r=16, seed=64)
    text(c, "CANCEL", 275, 1080, 80, RED, outline=7, seed=65)
    text(c, "MEMBERSHIP", 275, 1160, 56, INK, outline=0, seed=66)
    text(c, "THIS WAY", 275, 1240, 40, hexc("6a6f7c"), font="Fredoka", seed=67)
    arrow_up(c, 275, 980, 1.0)
    notes = [(-100, "KEEP GOING"), (-900, "ALMOST..."), (-1700, "NOT REALLY"), (-2350, "NO ELEVATOR")]
    for i, (y, s) in enumerate(notes):
        rectf(c, 90, y - 70, 380, 120, CREAM, r=12, seed=70 + i)
        text(c, s, 280, y - 10, 50, INK if i < 3 else RED, outline=0 if i < 3 else 5, seed=74 + i)
        arrow_up(c, 280, y - 90, 0.7)
    # posters
    rectf(c, 940, 600, 360, 280, hexc("23262f"), r=10, seed=80)
    text(c, "NO PAIN", 1120, 700, 64, ORANGE, outline=6, seed=81)
    text(c, "NO GAIN", 1120, 790, 64, (1, 1, 1), outline=6, seed=82)
    # mirror (right wall)
    mx, my, mw, mh = MIRROR
    rectf(c, mx - 18, my - 18, mw + 36, mh + 36, hexc("b9bec7"), r=10, seed=83)
    c.rectangle(mx, my, mw, mh)
    c.set_source(vgrad(my, my + mh, hexc("cfe3ee"), hexc("9fbccd")))
    c.fill()
    for i in range(3):
        stroke_path(c, [(mx + 60 + i * 90, my + 40), (mx + 20 + i * 90, my + 160)], 8, (1, 1, 1, 0.5), amp=0.3,
                    seed=84 + i)
    # floor
    c.rectangle(0, FLOOR_Y, 1400, 500)
    c.set_source(vgrad(FLOOR_Y, FLOOR_Y + 450, GYM_FLOOR, hexc("1f222b")))
    c.fill()
    stroke_path(c, [(0, FLOOR_Y), (1400, FLOOR_Y)], LW, amp=0.4, seed=85)
    # balcony at the top
    rectf(c, 780, PLAT_Y, 660, 60, hexc("6a6f7c"), seed=86)
    for i in range(7):
        stroke_path(c, [(800 + i * 95, PLAT_Y), (800 + i * 95, PLAT_Y - 170)], 8, hexc("b9bec7"), amp=0.3, seed=87 + i)
    stroke_path(c, [(790, PLAT_Y - 170), (1400, PLAT_Y - 170)], 12, hexc("b9bec7"), amp=0.3, seed=95)
    for i in range(4):     # support struts
        stroke_path(c, [(820 + i * 180, PLAT_Y + 60), (900 + i * 180, PLAT_Y + 260)], 10, hexc("6a6f7c"), amp=0.3,
                    seed=96 + i)


def gym():
    return cached("gym", 1400, GYM_H, _gym, 0, GYM_Y0)


def rope(ctx, T, sway=0.0, bottom=FLOOR_Y - 20, x=ROPE_X):
    pts = []
    for i in range(12):
        u = i / 11
        y = lerp(CEIL_Y, bottom, u)
        pts.append((x + math.sin(u * math.pi) * sway * 60, y))
    stroke_path(ctx, pts, 34, INK, amp=0.5, seed=100)
    stroke_path(ctx, pts, 24, hexc("d8b678"), amp=0.5, seed=100)
    for i in range(int((bottom - CEIL_Y) // 60)):
        y = CEIL_Y + 30 + i * 60
        u = (y - CEIL_Y) / (bottom - CEIL_Y)
        xx = x + math.sin(u * math.pi) * sway * 60
        ctx.move_to(xx - 10, y - 10)
        ctx.line_to(xx + 10, y + 10)
    ctx.set_source_rgb(*hexc("a8874e"))
    ctx.set_line_width(4)
    ctx.stroke()


def mat(ctx):
    shape(ctx, [(380, FLOOR_Y + 40), (900, FLOOR_Y + 40), (950, FLOOR_Y + 150), (330, FLOOR_Y + 150)],
          hexc("3a6fd8"), lw=LW, amp=0.5, seed=110, smooth=False)


def desk(ctx, papers=True):
    x, y = DESK
    shape(ctx, rect_pts(x - 260, y - 300, 520, 300, 10), hexc("f4f1ea"), lw=LW, amp=0.4, seed=120)
    shape(ctx, rect_pts(x - 290, y - 330, 580, 40, 8), ORANGE, lw=LW, amp=0.4, seed=121)
    text(ctx, "CANCELLATIONS", x, y - 200, 54, RED, outline=5, seed=122)
    text(ctx, "(the easy way)", x, y - 130, 34, hexc("6a6f7c"), font="Fredoka", seed=123)


def stamp(ctx, x, y, s=1.0, rot=0.0, up=0.0):
    ctx.save()
    ctx.translate(x, y - up)
    ctx.rotate(rot)
    ctx.scale(s, s)
    shape(ctx, rect_pts(-50, -40, 100, 40, 8), RED, lw=LW, amp=0.3, seed=130)
    shape(ctx, rect_pts(-14, -140, 28, 100, 8), hexc("6a3d1f"), lw=LW, amp=0.3, seed=131)
    shape(ctx, ellipse_pts(0, -160, 40, 30, 12), hexc("6a3d1f"), lw=LW, amp=0.3, seed=132)
    ctx.restore()


def shaker(ctx, x, y, s=1.0):
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(s, s)
    shape(ctx, [(-40, 0), (-50, -160), (50, -160), (40, 0)], hexc("e2508f"), lw=LW, amp=0.3, seed=135, smooth=False)
    shape(ctx, rect_pts(-56, -200, 112, 44, 10), hexc("2a2a32"), lw=LW, amp=0.3, seed=136)
    text(ctx, "PROTEIN", 0, -80, 22, (1, 1, 1), seed=137)
    ctx.restore()


def paper(ctx, x, y, s=1.0, rot=0.0, title="", lines=(), stamp_txt=None, stamp_a=1.0, sign=0.0, col=CREAM):
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(rot)
    ctx.scale(s, s)
    shape(ctx, rect_pts(-180, -240, 360, 480, 8), col, lw=LW, amp=0.4, seed=140)
    if title:
        text(ctx, title, 0, -175, 46, INK, outline=0, seed=141)
    yy = -110
    for ln in lines:
        if isinstance(ln, tuple):
            txt, size, colr = ln
        else:
            txt, size, colr = ln, 26, (0.35, 0.35, 0.4)
        text(ctx, txt, 0, yy, size, colr, font="Fredoka", seed=142)
        yy += size + 18
    stroke_path(ctx, [(-120, 170), (120, 170)], 3, amp=0.3, seed=143)
    if sign > 0:
        pts = []
        n = int(16 * sign) + 2
        for i in range(n):
            pts.append((-110 + i * 13, 150 + 18 * math.sin(i * 1.7) - (i % 3) * 6))
        stroke_path(ctx, pts, 5, hexc("2a55b0"), amp=0.8, seed=144)
    if stamp_txt and stamp_a > 0:
        ctx.save()
        ctx.rotate(-0.25)
        ctx.push_group()
        shape(ctx, rect_pts(-170, -60, 340, 120, 10), None, lw=10, line=RED, amp=1.0, seed=145)
        text(ctx, stamp_txt, 0, 0, 62 if len(stamp_txt) < 10 else 50, RED, outline=0, seed=146)
        ctx.pop_group_to_source()
        ctx.paint_with_alpha(stamp_a)
        ctx.restore()
    ctx.restore()


def treadmill(ctx, x, y, s=1.0, T=0.0, speed=1.0):
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(s, s)
    stroke_path(ctx, [(170, -20), (230, -560)], 20, hexc("6a6f7c"), amp=0.3, seed=150)
    shape(ctx, rect_pts(140, -640, 200, 100, 12), hexc("23262f"), lw=LW, amp=0.3, seed=151)
    text(ctx, f"{int(4 + speed * 16)}", 240, -585, 50, hexc("ff5a3c"), seed=152)
    stroke_path(ctx, [(120, -420), (260, -440)], 14, hexc("6a6f7c"), amp=0.3, seed=153)
    shape(ctx, [(-260, -10), (220, -10), (240, -70), (-240, -60)], hexc("2a2a32"), lw=LW, amp=0.3, seed=154,
          smooth=False)
    for i in range(10):    # moving belt marks
        bx = -230 + ((i * 48 - T * 900 * speed) % 460)
        ctx.move_to(bx, -58)
        ctx.line_to(bx + 6, -22)
    ctx.set_source_rgba(1, 1, 1, 0.35)
    ctx.set_line_width(4)
    ctx.stroke()
    ctx.restore()


def rack(ctx, x, y, s=1.0):
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(s, s)
    shape(ctx, rect_pts(-220, -200, 440, 30, 6), hexc("6a6f7c"), lw=LW, amp=0.3, seed=160)
    for xx in (-200, 180):
        stroke_path(ctx, [(xx, -170), (xx, 0)], 16, hexc("6a6f7c"), amp=0.3, seed=161)
    for i in range(4):
        dumbbell(ctx, -150 + i * 100, -215, 0.55, rot=math.pi / 2, seed=162 + i)
    ctx.restore()


# ================================================================== PHONE UI (screen coords, phone centred on 0,0)
def status_bar(c):
    c.rectangle(-96, -180, 192, 26)
    c.set_source_rgb(*hexc("e9ebf1"))
    c.fill()
    text(c, "9:41", -66, -166, 14, INK, font="Fredoka", seed=170)


def screen_notif(c, dim=0.0):
    c.rectangle(-96, -180, 192, 360)
    c.set_source(vgrad(-180, 180, hexc("3a4f8c"), hexc("7a5ea8")))
    c.fill()
    text(c, "9:41", 0, -110, 54, (1, 1, 1), outline=0, seed=171)
    shape(c, rect_pts(-88, -50, 176, 120, 16), (1, 1, 1, 0.95), lw=2.5, amp=0.2, seed=172)
    shape(c, rect_pts(-78, -40, 34, 34, 8), ORANGE, lw=2, amp=0.2, seed=173)
    text(c, "IP", -61, -23, 18, (1, 1, 1), seed=174)
    text(c, "IRONPUMP GYM", 14, -23, 15, INK, font="Fredoka", seed=175)
    text(c, "-$60.00", 0, 20, 40, RED, outline=0, seed=176)
    text(c, "visits this year: 0", 0, 52, 14, (0.35, 0.35, 0.4), font="Fredoka", seed=177)


def screen_app(c, hl=0.0):
    c.rectangle(-96, -180, 192, 360)
    c.set_source_rgb(*hexc("f6f7fb"))
    c.fill()
    c.rectangle(-96, -180, 192, 90)
    c.set_source_rgb(*ORANGE)
    c.fill()
    status_bar(c)
    text(c, "IRONPUMP", 0, -120, 30, (1, 1, 1), outline=4, seed=178)
    text(c, "MEMBERSHIP", 0, -60, 20, INK, font="Fredoka", seed=179)
    shape(c, rect_pts(-80, -40, 160, 50, 10), GREEN, lw=2, amp=0.2, seed=180)
    text(c, "ACTIVE", 0, -15, 24, (1, 1, 1), seed=181)
    text(c, "$60 / month", 0, 40, 20, INK, font="Fredoka", seed=182)
    shape(c, rect_pts(-80, 70, 160, 46, 10), ORANGE, lw=2, amp=0.2, seed=183)
    text(c, "UPGRADE!", 0, 93, 22, (1, 1, 1), seed=184)
    if hl:
        c.arc(56, 158, 14 + 6 * hl, 0, 2 * math.pi)
        c.set_source_rgba(1, 0.9, 0.2, 0.6 * hl)
        c.fill()
    text(c, "cancel", 56, 158, 7, (0.6, 0.6, 0.65), font="Fredoka", seed=185)


POPUPS = [("ARE YOU SURE?", "YES"), ("REALLY SURE?", "YES"), ("BUT YOUR GAINS!", "I HAVE NONE"),
          ("WE'LL MISS YOU", "OK"), ("SURE SURE?", "YES!!"), ("ONE MORE TIME?", "YES!!!"),
          ("THINK OF THE PROTEIN", "NO"), ("ARE YOU SURE?", "YES")]


def popup(c, i, x=0, y=0, s=1.0, rot=0.0):
    title, btn = POPUPS[i % len(POPUPS)]
    c.save()
    c.translate(x, y)
    c.rotate(rot)
    c.scale(s, s)
    shape(c, rect_pts(-84, -58, 168, 116, 14), (1, 1, 1), lw=3, amp=0.3, seed=190 + i)
    text(c, title, 0, -28, 15 if len(title) > 14 else 18, INK, seed=191 + i)
    if i == 3:     # crying dumbbell
        dumbbell(c, -40, 8, 0.25, seed=199)
        c.arc(-36, 22, 4, 0, 2 * math.pi)
        c.set_source_rgb(*C.SWEAT)
        c.fill()
    shape(c, rect_pts(-50, 18, 100, 30, 8), ORANGE if i % 2 == 0 else GREEN, lw=2, amp=0.2, seed=192 + i)
    text(c, btn, 0, 33, 13, (1, 1, 1), seed=193 + i)
    c.restore()


def screen_popups(c, n, T=0.0):
    screen_app(c)
    c.rectangle(-96, -180, 192, 360)
    c.set_source_rgba(0, 0, 0, 0.25)
    c.fill()
    for i in range(n):
        x = snoise(i, 3) * 30
        y = -110 + (i * 37) % 240 + snoise(i, 4) * 10
        popup(c, i, x, y, 0.95, rot=snoise(i, 5) * 0.12)


def screen_visit(c):
    c.rectangle(-96, -180, 192, 360)
    c.set_source_rgb(*hexc("f6f7fb"))
    c.fill()
    status_bar(c)
    text(c, "TO CANCEL,", 0, -90, 24, INK, seed=200)
    text(c, "VISIT US", 0, -50, 34, RED, outline=3, seed=201)
    text(c, "IN PERSON", 0, -8, 34, RED, outline=3, seed=202)
    c.arc(0, 90, 50, 0, 2 * math.pi)
    c.set_source_rgb(*hexc("ffd23f"))
    c.fill_preserve()
    c.set_source_rgb(*INK)
    c.set_line_width(3)
    c.stroke()
    for ex in (-18, 18):
        c.arc(ex, 76, 6, 0, 2 * math.pi)
        c.fill()
    c.arc(0, 92, 26, 0.2, math.pi - 0.2)
    c.stroke()
