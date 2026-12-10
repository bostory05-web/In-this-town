"""Set + props for WAR ON ONE MOSQUITO. One bedroom, seen from the foot of the bed.

World x 0..1600, y 0..2800. Floor at y=2250. Gus lies with his head on the pillow at HEAD (blanket to the chin).
Lighting is a MULTIPLY tint laid over everything (night = moonlit blue, lamp = warm amber, day = none), so the
same painted room serves the whole film and the time-lapse is just a blend.
"""
import math
import cairo
from toon import INK, STATE, hexc, noise, snoise, shape, stroke_path, ellipse_pts, rect_pts, text, clamp, lerp, \
    noodle, spline, jit
import cast as C

LW = C.LW
RW, RH = 1600, 2800
FLOOR_Y = 2250
WIN = (600, 330, 400, 550)              # x, y, w, h
HEAD = (800, 1400, 0.85)                # lying: head centre + scale
BLANKET_Y = 1560
SIT = (800, 2000, 0.85)                 # sitting up (legs hidden under the blanket)
STAND = (800, 1880, 0.85)               # standing on the mattress
CLOCK = (345, 1590)
LAMP = (210, 1640)
ZAPPER = (1330, 1450)
NET_TOP = (800, 760)
RED = hexc("e0302a")
GREEN = hexc("63b545")
PJ = hexc("7d9be0")
PJ_DK = hexc("5a77bd")
QUILT = hexc("e0674f")
QUILT_LT = hexc("f08f72")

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


# ================================================================== the room (painted once)
def _room(c):
    c.rectangle(0, 0, RW, FLOOR_Y)
    c.set_source(vgrad(0, FLOOR_Y, hexc("e9dcb8"), hexc("d9c79c")))
    c.fill()
    for i in range(20):         # wallpaper dots
        for j in range(26):
            if (i + j) % 2 == 0:
                c.arc(40 + i * 82, 40 + j * 88, 7, 0, 2 * math.pi)
    c.set_source_rgba(0.75, 0.6, 0.4, 0.25)
    c.fill()
    rectf(c, -20, FLOOR_Y - 40, RW + 40, 50, hexc("f6f0e0"), seed=2)
    c.rectangle(0, FLOOR_Y + 10, RW, RH - FLOOR_Y)
    c.set_source(vgrad(FLOOR_Y, RH, hexc("a8714a"), hexc("8a5636")))
    c.fill()
    for i in range(10):
        stroke_path(c, [(0, FLOOR_Y + 60 + i * 55), (RW, FLOOR_Y + 60 + i * 55)], 2.5, hexc("7a4a2c"), amp=0.5,
                    seed=10 + i)
    shape(c, rect_pts(260, 2330, 1080, 300, 30), hexc("9a4a52"), lw=LW, amp=0.6, seed=20, smooth=True)
    shape(c, rect_pts(300, 2365, 1000, 230, 24), hexc("b45e64"), lw=4, amp=0.6, seed=21, smooth=True)
    # window: frame only, panes are cut out (the sky is drawn live behind)
    x, y, w, h = WIN
    rectf(c, x - 30, y - 30, w + 60, h + 60, hexc("f4efe4"), seed=30)
    c.save()
    c.set_operator(cairo.OPERATOR_CLEAR)
    c.rectangle(x, y, w, h)
    c.fill()
    c.restore()
    stroke_path(c, [(x + w / 2, y), (x + w / 2, y + h)], 16, hexc("f4efe4"), amp=0.3, seed=31)
    stroke_path(c, [(x, y + h / 2), (x + w, y + h / 2)], 16, hexc("f4efe4"), amp=0.3, seed=32)
    c.rectangle(x, y, w, h)
    c.set_source_rgb(*INK)
    c.set_line_width(5)
    c.stroke()
    rectf(c, x - 60, y + h + 20, w + 120, 36, hexc("f4efe4"), seed=33)
    # curtains
    stroke_path(c, [(x - 140, y - 70), (x + w + 140, y - 70)], 14, hexc("6b4a2e"), amp=0.3, seed=34)
    for side in (-1, 1):
        cx = x - 70 if side < 0 else x + w + 70
        pts = [(cx - 80, y - 70), (cx + 80, y - 70), (cx + 70 + side * 20, y + h + 120),
               (cx - 70 + side * 20, y + h + 120)]
        shape(c, pts, hexc("4f7fb0"), lw=LW, amp=0.5, seed=35 + side, smooth=False)
        for k_ in range(3):
            stroke_path(c, [(cx - 40 + k_ * 40, y - 60), (cx - 40 + k_ * 40 + side * 12, y + h + 110)], 3,
                        hexc("3b6592"), amp=0.6, seed=40 + k_ + side)
    # framed pizza picture (it's the same universe)
    rectf(c, 150, 520, 240, 200, hexc("8a5428"), seed=50)
    rectf(c, 170, 540, 200, 160, hexc("f4e2b8"), seed=51)
    shape(c, [(270, 560), (345, 680), (195, 680)], hexc("f0b43c"), lw=4, amp=0.4, seed=52, smooth=False)
    for (px, py) in ((270, 620), (245, 655), (300, 660)):
        c.arc(px, py, 10, 0, 2 * math.pi)
        c.set_source_rgb(*RED)
        c.fill()
    # zapper wall hook
    stroke_path(c, [(ZAPPER[0], ZAPPER[1] - 260), (ZAPPER[0], ZAPPER[1] - 230), (ZAPPER[0] + 20, ZAPPER[1] - 220)],
                8, INK, amp=0.3, seed=55)
    # headboard
    shape(c, rect_pts(470, 1050, 660, 560, 120), hexc("9a6238"), lw=LW, amp=0.5, seed=60, smooth=True)
    shape(c, rect_pts(520, 1100, 560, 420, 90), hexc("b07448"), lw=4, amp=0.5, seed=61, smooth=True)
    for px in (470, 1130):
        rectf(c, px - 30, 1040, 60, 700, hexc("8a5430"), r=18, seed=62 + px)
        shape(c, ellipse_pts(px, 1035, 40, 34, 12), hexc("8a5430"), lw=LW, amp=0.4, seed=64 + px)
    # pillow
    shape(c, ellipse_pts(800, 1440, 300, 120, 22, wob=0.03, seed=70), hexc("f2f4fb"), lw=LW, amp=0.6, seed=71)
    stroke_path(c, [(560, 1450), (640, 1470)], 3, hexc("c9cfe0"), amp=0.6, seed=72)
    stroke_path(c, [(960, 1470), (1040, 1450)], 3, hexc("c9cfe0"), amp=0.6, seed=73)
    # nightstand
    rectf(c, 130, 1640, 270, 610, hexc("8a5430"), seed=80)
    rectf(c, 115, 1625, 300, 40, hexc("a0663c"), seed=81)
    rectf(c, 160, 1720, 210, 180, hexc("9a6238"), seed=82)
    shape(c, ellipse_pts(265, 1810, 16, 16, 10), hexc("e8c070"), lw=4, amp=0.3, seed=83)
    rectf(c, 160, 1940, 210, 180, hexc("9a6238"), seed=84)
    shape(c, ellipse_pts(265, 2030, 16, 16, 10), hexc("e8c070"), lw=4, amp=0.3, seed=85)


def room():
    return cached("room", RW, RH, _room)


def sky(ctx, day=0.0, T=0.0):
    """Night (moon + stars) -> day (sun), blended by `day`."""
    x, y, w, h = WIN
    sunset = clamp(1 - abs(day - 0.5) * 2.4)
    top = tuple(lerp(a, b, day) for a, b in zip(hexc("0f1838"), hexc("6fb3e6")))
    bot = tuple(lerp(a, b, day) for a, b in zip(hexc("27325e"), hexc("bfe2f5")))
    bot = tuple(lerp(a, b, sunset) for a, b in zip(bot, hexc("f28a4a")))
    ctx.rectangle(x - 2, y - 2, w + 4, h + 4)
    ctx.set_source(vgrad(y, y + h, top, bot))
    ctx.fill()
    if day < 0.7:
        for i in range(14):
            sx = x + 20 + (i * 97) % (w - 40)
            sy = y + 20 + (i * 61) % (h - 120)
            tw = 0.6 + 0.4 * (int(T * 4 + i) % 2)
            ctx.arc(sx, sy, 3.5, 0, 2 * math.pi)
            ctx.set_source_rgba(1, 1, 0.9, (1 - day / 0.7) * tw)
            ctx.fill()
        ma = 1 - day / 0.7
        glow(ctx, x + 290, y + 130, 140, (1, 1, 0.85), 0.35 * ma)
        ctx.arc(x + 290, y + 130, 58, 0, 2 * math.pi)
        ctx.set_source_rgba(0.98, 0.96, 0.82, ma)
        ctx.fill()
        ctx.arc(x + 270, y + 118, 12, 0, 2 * math.pi)
        ctx.arc(x + 312, y + 150, 8, 0, 2 * math.pi)
        ctx.set_source_rgba(0.85, 0.82, 0.68, ma)
        ctx.fill()
    if day > 0.3:
        da = clamp((day - 0.3) / 0.7)
        sy = y + h * lerp(0.9, 0.3, da)
        glow(ctx, x + 120, sy, 160, (1, 0.9, 0.5), 0.6 * da)
        ctx.arc(x + 120, sy, 62, 0, 2 * math.pi)
        ctx.set_source_rgba(1, 0.86, 0.35, da)
        ctx.fill()


def light(ctx, mode_w):
    """Multiply tint over the whole frame. mode_w = (night, lamp) weights; whatever is left over is daylight."""
    nw, lw_ = mode_w
    dw = max(0.0, 1 - nw - lw_)
    col = [nw * a + lw_ * b + dw * 1.0 for a, b in zip((0.36, 0.42, 0.68), (1.0, 0.82, 0.62))]
    ctx.save()
    ctx.identity_matrix()
    ctx.set_operator(cairo.OPERATOR_MULTIPLY)
    ctx.set_source_rgb(*col)
    ctx.paint()
    ctx.restore()


def moonbeam(ctx, a=1.0):
    if a <= 0:
        return
    x, y, w, h = WIN
    ctx.save()
    ctx.set_operator(cairo.OPERATOR_ADD)
    g = cairo.LinearGradient(0, y, 0, 2300)
    g.add_color_stop_rgba(0, 0.35, 0.4, 0.6, 0.22 * a)
    g.add_color_stop_rgba(1, 0.35, 0.4, 0.6, 0.0)
    ctx.set_source(g)
    ctx.move_to(x, y)
    ctx.line_to(x + w, y)
    ctx.line_to(x + w + 260, 2300)
    ctx.line_to(x - 140, 2300)
    ctx.close_path()
    ctx.fill()
    ctx.restore()


def lamp_glow(ctx, a=1.0):
    if a <= 0:
        return
    ctx.save()
    ctx.set_operator(cairo.OPERATOR_ADD)
    glow(ctx, LAMP[0], LAMP[1] - 230, 700, (0.5, 0.38, 0.18), 0.5 * a)
    ctx.restore()


# ================================================================== live props
def lamp(ctx, on=0.0):
    x, y = LAMP
    shape(ctx, ellipse_pts(x, y - 8, 60, 16, 12), hexc("4a4a58"), lw=LW, amp=0.4, seed=90)
    stroke_path(ctx, [(x, y - 10), (x, y - 170)], 14, INK, amp=0.3, seed=91)
    stroke_path(ctx, [(x, y - 10), (x, y - 170)], 7, hexc("c9a050"), amp=0.3, seed=91)
    shade = [(x - 70, y - 300), (x + 70, y - 300), (x + 110, y - 150), (x - 110, y - 150)]
    col = tuple(lerp(a, b, on) for a, b in zip(hexc("e6d6a8"), hexc("fff2b0")))
    shape(ctx, shade, col, lw=LW, amp=0.4, seed=92, smooth=False)
    # pull chain
    stroke_path(ctx, [(x + 60, y - 150), (x + 64, y - 90)], 3, INK, amp=0.2, seed=93)
    ctx.arc(x + 64, y - 86, 6, 0, 2 * math.pi)
    ctx.set_source_rgb(*hexc("c9a050"))
    ctx.fill()


def clock(ctx, txt="3:00", alarm=0.0, T=0.0, x=None, y=None, s=1.0, rot=0.0):
    cx, cy = (x, y) if x is not None else CLOCK
    ctx.save()
    ctx.translate(cx, cy)
    ctx.rotate(rot + (math.sin(T * 60) * 0.12 * alarm))
    ctx.scale(s, s)
    shape(ctx, rect_pts(-60, -40, 120, 74, 14), hexc("2a2a33"), lw=LW, amp=0.3, seed=95, smooth=True)
    shape(ctx, rect_pts(-48, -30, 96, 50, 6), hexc("120808"), lw=3, amp=0.2, seed=96, smooth=False)
    glow(ctx, 0, -5, 70, (1, 0.15, 0.1), 0.35)
    text(ctx, txt, 0, -4, 40, RED, outline=0, rot=0, wobble=0.0, seed=97)
    if alarm > 0:
        for sx in (-1, 1):
            for j in range(2):
                r = 80 + j * 26
                ctx.arc(0, -5, r, -0.5 + (0 if sx > 0 else math.pi), 0.5 + (0 if sx > 0 else math.pi))
                ctx.set_source_rgba(*INK, alarm)
                ctx.set_line_width(6)
                ctx.stroke()
    ctx.restore()


def blanket(ctx, top=BLANKET_Y, T=0.0, lump=0.0, shake=0.0, chin=True):
    """Quilt pulled up to `top`, hanging over the front of the bed."""
    sh = math.sin(T * 50) * 8 * shake
    pts = [(400 + sh, top + 40), (520 + sh, top), (800 + sh, top - 8 - lump * 30), (1080 + sh, top),
           (1200 + sh, top + 40), (1230, 2180), (1060, 2210), (800, 2195), (540, 2210), (370, 2180)]
    shape(ctx, pts, QUILT, lw=LW, amp=0.6, seed=100)
    ctx.save()
    spline(ctx, jit(pts, 0.6, 100))
    ctx.clip()
    for i in range(6):
        for j in range(5):
            if (i + j) % 2 == 0:
                ctx.rectangle(400 + i * 140 + sh * 0.5, top + 80 + j * 140, 140, 140)
    ctx.set_source_rgb(*QUILT_LT)
    ctx.fill()
    for i in range(7):
        ctx.move_to(400 + i * 140 + sh * 0.5, top)
        ctx.line_to(400 + i * 140 + sh * 0.5, 2300)
    for j in range(6):
        ctx.move_to(350, top + 80 + j * 140)
        ctx.line_to(1250, top + 80 + j * 140)
    ctx.set_source_rgba(1, 1, 1, 0.45)
    ctx.set_dash([10, 8])
    ctx.set_line_width(3)
    ctx.stroke()
    ctx.set_dash([])
    ctx.restore()
    if chin:     # folded sheet edge
        band = [(410 + sh, top + 36), (520 + sh, top - 2), (800 + sh, top - 10 - lump * 30), (1080 + sh, top - 2),
                (1190 + sh, top + 36), (1190 + sh, top + 86), (800 + sh, top + 56), (410 + sh, top + 86)]
        shape(ctx, band, hexc("f4f2ea"), lw=LW, amp=0.5, seed=101)
    # bed legs
    for lx in (420, 1180):
        rectf(ctx, lx - 22, 2180, 44, 80, hexc("6b4022"), seed=102 + lx)


def grip_hands(ctx, top=BLANKET_Y, dx=150):
    for sx, sd in ((-1, 110), (1, 111)):
        C.hand(ctx, (800 + sx * dx, top + 30), "mitt", sd)


# ------------------------------------------------------------------ the mosquito
SKIN_M = hexc("6d5a4c")
SKIN_M_DK = hexc("4b3d33")


def mosquito(ctx, x, y, s=1.0, flip=False, rot=0.0, mood="smug", full=0.0, mask=0.0, wave=0.0, T=0.0,
             look=(0.3, 0.2), wings=True, legs_up=0.0, blink=False, shades=0.0):
    """A smug little mosquito, facing right (flip to face left). Body ~150 px long at s=1."""
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(-s if flip else s, s)
    ctx.rotate(rot)
    # wings (two blurred positions = buzzing)
    if wings:
        ph = int(T * 30) % 2
        for k_, a in enumerate((-0.35 - 0.55 * ph, -0.95 + 0.55 * ph)):
            ctx.save()
            ctx.translate(-6, -16)
            ctx.rotate(a - 1.2)
            pts = ellipse_pts(0, -50, 22, 52, 14)
            shape(ctx, pts, (0.85, 0.94, 1.0, 0.55), lw=3, amp=0.3, seed=120 + k_)
            stroke_path(ctx, [(0, -8), (0, -92)], 2, (0.6, 0.7, 0.8), amp=0.3, seed=122 + k_)
            ctx.restore()
    # legs (dangling)
    for i, (lx, kx, fx_, fy) in enumerate(((-20, -40, -60, 70), (-4, -14, -26, 84), (12, 22, 26, 86))):
        up = legs_up * 60
        pts = [(lx, 14), (kx, 44 - up * 0.5), (fx_, fy - up)]
        stroke_path(ctx, pts, 4, INK, amp=0.4, seed=130 + i)
    # abdomen (inflates into a red balloon)
    ax, ay = -58 - 20 * full, 8 - 10 * full
    rx, ry = 50 + 34 * full, 20 + 46 * full
    acol = tuple(lerp(a, b, full) for a, b in zip(SKIN_M, hexc("e03a3a")))
    pts = ellipse_pts(ax, ay, rx, ry, 18, rot=-0.25 * (1 - full))
    shape(ctx, pts, acol, lw=LW * 0.8, amp=0.4, seed=140)
    ctx.save()
    spline(ctx, jit(pts, 0.4, 140))
    ctx.clip()
    for j in range(4):
        sx_ = ax - rx * 0.6 + j * rx * 0.4
        ctx.move_to(sx_, ay - ry - 5)
        ctx.line_to(sx_ - 8, ay + ry + 5)
    ctx.set_source_rgba(0, 0, 0, 0.35 * (1 - full * 0.7))
    ctx.set_line_width(9)
    ctx.stroke()
    ctx.restore()
    if full > 0.2:
        ctx.arc(ax + rx * 0.3, ay - ry * 0.45, ry * 0.25, 0, 2 * math.pi)
        ctx.set_source_rgba(1, 1, 1, 0.7)
        ctx.fill()
    # thorax
    shape(ctx, ellipse_pts(0, 2, 28, 24, 14), SKIN_M_DK, lw=LW * 0.8, amp=0.4, seed=150)
    # needle nose
    stroke_path(ctx, [(52, 6), (82, 20), (112, 36)], 5, INK, amp=0.2, seed=151)
    # head
    shape(ctx, ellipse_pts(36, -6, 26, 24, 14), SKIN_M, lw=LW * 0.8, amp=0.4, seed=152)
    for i, sx in enumerate((-1, 1)):      # antennae
        stroke_path(ctx, [(36 + sx * 6, -28), (40 + sx * 16, -56), (52 + sx * 22, -70)], 3, INK, amp=0.3,
                    seed=153 + i)
    # eyes (big, facing camera)
    for i, (ex, ey) in enumerate(((26, -12), (48, -12))):
        shape(ctx, ellipse_pts(ex, ey, 12, 15, 10), (1, 1, 1), lw=3.5, amp=0.2, seed=160 + i)
        if mood == "laugh" or blink:
            stroke_path(ctx, [(ex - 9, ey + 2), (ex, ey - 6), (ex + 9, ey + 2)], 4, INK, amp=0.2, seed=162 + i)
            continue
        if mood == "sleep":
            stroke_path(ctx, [(ex - 9, ey), (ex, ey + 5), (ex + 9, ey)], 4, INK, amp=0.2, seed=162 + i)
            continue
        px, py = ex + look[0] * 5, ey + look[1] * 6
        ctx.arc(px, py, 5.5, 0, 2 * math.pi)
        ctx.set_source_rgb(*INK)
        ctx.fill()
        lid = {"smug": 0.45, "angry": 0.4, "evil": 0.5, "happy": 0.15, "sad": 0.35, "shock": 0.0}.get(mood, 0.3)
        if lid > 0:
            ctx.save()
            ctx.arc(ex, ey, 13, 0, 2 * math.pi)
            ctx.clip()
            ctx.rectangle(ex - 14, ey - 16, 28, 30 * lid)
            ctx.set_source_rgb(*SKIN_M)
            ctx.fill()
            ctx.restore()
            tilt = {"angry": 6, "evil": 4, "sad": -5}.get(mood, 0) * (1 if i == 0 else -1)
            ly = ey - 15 + 30 * lid
            stroke_path(ctx, [(ex - 12, ly - tilt), (ex + 12, ly + tilt)], 3.5, INK, amp=0.2, seed=164 + i)
    if shades > 0:
        for ex in (26, 48):
            shape(ctx, ellipse_pts(ex, -10, 13, 10, 10), INK, lw=3, amp=0.2, seed=170)
        stroke_path(ctx, [(14, -14), (60, -14)], 3, INK, amp=0.2, seed=171)
    # mouth
    if mask <= 0:
        if mood in ("laugh", "happy", "evil", "smug"):
            w = 9 if mood == "smug" else 11
            pts = [(30, 6), (37 + w * 0.3, 12 if mood != "smug" else 9), (40 + w * 0.6, 4)]
            if mood == "laugh":
                shape(ctx, [(28, 4), (48, 4), (38, 16)], hexc("8a2020"), lw=3, amp=0.2, seed=172, smooth=False)
            else:
                stroke_path(ctx, pts, 3.5, INK, amp=0.2, seed=172)
        elif mood in ("angry", "sad"):
            stroke_path(ctx, [(30, 10), (38, 5), (46, 10)], 3.5, INK, amp=0.2, seed=173)
        elif mood == "shock":
            shape(ctx, ellipse_pts(38, 8, 5, 6, 8), INK, lw=0, amp=0.1, seed=174)
    else:          # tiny gas mask
        shape(ctx, ellipse_pts(38, 4, 22, 15, 12), hexc("4f5a48"), lw=3.5, amp=0.2, seed=175)
        shape(ctx, ellipse_pts(50, 16, 11, 11, 10), hexc("8a9480"), lw=3.5, amp=0.2, seed=176)
        for ex in (26, 48):
            ctx.arc(ex, -12, 14, 0, 2 * math.pi)
            ctx.set_source_rgb(*INK)
            ctx.set_line_width(4)
            ctx.stroke()
        stroke_path(ctx, [(10, -14), (-8, -20)], 4, INK, amp=0.2, seed=177)
    # waving front leg
    if wave > 0:
        ang = math.sin(T * 18) * 0.4
        hx, hy = 30 + math.cos(-1.2 + ang) * 70, 10 + math.sin(-1.2 + ang) * 70
        stroke_path(ctx, [(20, 14), (34, -10), (hx, hy)], 4.5, INK, amp=0.3, seed=178)
        ctx.arc(hx, hy, 7, 0, 2 * math.pi)
        ctx.set_source_rgb(*INK)
        ctx.fill()
    ctx.restore()


def tiny_mosquito(ctx, x, y, s, T, seed=0, flip=False):
    """Cheap swarm member: body, blurred wings, a dot eye."""
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(-s if flip else s, s)
    ph = (int(T * 30) + seed) % 2
    for a in ((-1.6 - 0.5 * ph), (-2.1 + 0.5 * ph)):
        ctx.save()
        ctx.rotate(a)
        ctx.scale(1, 2.2)
        ctx.arc(0, -22, 20, 0, 2 * math.pi)
        ctx.restore()
        ctx.set_source_rgba(0.85, 0.94, 1.0, 0.5)
        ctx.fill()
    ctx.save()
    ctx.scale(2.2, 1)
    ctx.arc(-20, 4, 18, 0, 2 * math.pi)
    ctx.restore()
    ctx.set_source_rgb(*SKIN_M)
    ctx.fill_preserve()
    ctx.set_source_rgb(*INK)
    ctx.set_line_width(5)
    ctx.stroke()
    ctx.arc(30, -4, 20, 0, 2 * math.pi)
    ctx.set_source_rgb(*SKIN_M)
    ctx.fill_preserve()
    ctx.set_source_rgb(*INK)
    ctx.stroke()
    ctx.arc(36, -8, 8, 0, 2 * math.pi)
    ctx.set_source_rgb(1, 1, 1)
    ctx.fill()
    ctx.arc(38, -8, 4, 0, 2 * math.pi)
    ctx.set_source_rgb(*INK)
    ctx.fill()
    ctx.move_to(46, 6)
    ctx.line_to(90, 30)
    ctx.set_line_width(5)
    ctx.stroke()
    ctx.restore()


def swarm(ctx, n, cx, cy, rx, ry, T, s=0.5, seed=0, pour=None):
    """n mosquitoes buzzing around an ellipse. pour=(x0, y0, u): they stream in from (x0, y0)."""
    for i in range(n):
        a = i * 2.39996 + T * (1.5 + (i % 5) * 0.4) * (1 if i % 2 else -1)
        r = 0.35 + 0.65 * ((i * 37 % 100) / 100)
        x = cx + math.cos(a) * rx * r + snoise(i, T * 1.3, seed) * 40
        y = cy + math.sin(a * 1.3) * ry * r + snoise(i + 50, T * 1.3, seed) * 40
        if pour is not None:
            x0, y0, u = pour
            k_ = clamp(u * 1.6 - (i / n) * 0.6)
            if k_ <= 0:
                continue
            x, y = lerp(x0, x, k_), lerp(y0, y, k_)
        tiny_mosquito(ctx, x, y, s * (0.8 + 0.4 * ((i * 13) % 7) / 7), T, seed=i, flip=math.cos(a) < 0)


def bzz(ctx, x, y, s=1.0, T=0.0, a=1.0, txt="bzz"):
    """A little wiggly 'bzz' trail."""
    pts = [(x - 120 * s + i * 12 * s, y + math.sin(i * 1.3 + T * 20) * 10 * s) for i in range(10)]
    ctx.save()
    ctx.set_source_rgba(1, 1, 1, 0.8 * a)
    ctx.set_line_width(4 * s)
    ctx.move_to(*pts[0])
    for p in pts[1:]:
        ctx.line_to(*p)
    ctx.stroke()
    ctx.restore()
    if txt:
        text(ctx, txt, x - 40 * s, y - 50 * s, 46 * s, (1, 1, 1, a), outline=8 * s, rot=-0.12, seed=180)


# ------------------------------------------------------------------ weapons
def spray_can(ctx, x, y, s=1.0, rot=0.0):
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(rot)
    ctx.scale(s, s)
    shape(ctx, rect_pts(-50, -130, 100, 250, 20), hexc("f2c230"), lw=LW, amp=0.4, seed=190, smooth=True)
    shape(ctx, rect_pts(-50, -70, 100, 120, 0), hexc("2f9a48"), lw=4, amp=0.3, seed=191, smooth=False)
    text(ctx, "BUG", 0, -32, 30, (1, 1, 1), outline=5, rot=0, seed=192)
    text(ctx, "BLAST", 0, 4, 26, (1, 1, 1), outline=5, rot=0, seed=193)
    shape(ctx, rect_pts(-34, -170, 68, 46, 10), (0.92, 0.92, 0.95), lw=LW, amp=0.3, seed=194, smooth=True)
    shape(ctx, rect_pts(-12, -192, 24, 26, 4), RED, lw=4, amp=0.2, seed=195, smooth=False)
    ctx.restore()


def spray_cloud(ctx, x, y, amount, T, seed=0, a=1.0):
    """Expanding green poison cloud from (x, y)."""
    if amount <= 0 or a <= 0:
        return
    ctx.save()
    ctx.push_group()
    for i in range(26):
        ang = -0.9 + (i % 9) * 0.25 + snoise(i, seed) * 0.4
        d = amount * (160 + (i * 53 % 700))
        r = 50 + amount * (60 + (i * 31 % 120))
        cx = x + math.cos(ang) * d + snoise(i, T) * 20
        cy = y + math.sin(ang) * d * 0.7 + snoise(i + 9, T) * 20
        ctx.arc(cx, cy, r, 0, 2 * math.pi)
        ctx.set_source_rgb(*tuple(lerp(p, q, (i % 3) / 3) for p, q in zip(hexc("9ad35a"), hexc("c7e86a"))))
        ctx.fill()
    ctx.pop_group_to_source()
    ctx.paint_with_alpha(0.8 * a)
    ctx.restore()


def swatter(ctx, x, y, s=1.0, rot=0.0):
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(rot)
    ctx.scale(s, s)
    stroke_path(ctx, [(0, 0), (0, -300)], 22, INK, amp=0.3, seed=200)
    stroke_path(ctx, [(0, 0), (0, -300)], 13, hexc("3a7be0"), amp=0.3, seed=200)
    shape(ctx, rect_pts(-80, -460, 160, 170, 24), hexc("ff5a7a"), lw=LW, amp=0.4, seed=201, smooth=True)
    for i in range(1, 6):
        ctx.move_to(-80 + i * 27, -455)
        ctx.line_to(-80 + i * 27, -295)
        ctx.move_to(-78, -460 + i * 28)
        ctx.line_to(78, -460 + i * 28)
    ctx.set_source_rgba(0.6, 0.1, 0.2, 0.6)
    ctx.set_line_width(3)
    ctx.stroke()
    ctx.restore()


def zapper(ctx, x=None, y=None, on=0.0, zap=0.0, T=0.0, swing=0.0):
    x = ZAPPER[0] if x is None else x
    y = ZAPPER[1] if y is None else y
    ctx.save()
    ctx.translate(x, y - 230)
    ctx.rotate(swing)
    ctx.translate(0, 230)
    stroke_path(ctx, [(0, -230), (0, -150)], 4, INK, amp=0.2, seed=210)
    if on > 0:
        ctx.save()
        ctx.set_operator(cairo.OPERATOR_ADD)
        glow(ctx, 0, 0, 300 + 200 * zap, (0.2, 0.45, 1.0), 0.6 * on + 0.4 * zap)
        ctx.restore()
    shape(ctx, rect_pts(-80, -160, 160, 40, 12), hexc("3a3a48"), lw=LW, amp=0.3, seed=211, smooth=True)
    shape(ctx, rect_pts(-70, -120, 140, 230, 10), tuple(lerp(a, b, on) for a, b in zip(hexc("5a6a90"), hexc("8fc0ff"))),
          lw=LW, amp=0.3, seed=212, smooth=True)
    for i in range(1, 7):
        ctx.move_to(-70 + i * 20, -118)
        ctx.line_to(-70 + i * 20, 108)
    ctx.set_source_rgba(0.1, 0.1, 0.15, 0.8)
    ctx.set_line_width(3)
    ctx.stroke()
    shape(ctx, rect_pts(-80, 110, 160, 40, 12), hexc("3a3a48"), lw=LW, amp=0.3, seed=213, smooth=True)
    if zap > 0:
        for j in range(7):
            a = j / 7 * 2 * math.pi + T * 7
            pts = [(0, 0)]
            for kk in range(1, 5):
                r = kk * 70 * zap
                pts.append((math.cos(a) * r + snoise(j, kk, T * 9) * 30, math.sin(a) * r + snoise(j + 7, kk, T * 9) * 30))
            ctx.save()
            ctx.set_operator(cairo.OPERATOR_ADD)
            stroke_path(ctx, pts, 10, (0.5, 0.75, 1.0), amp=0.0, seed=214 + j)
            stroke_path(ctx, pts, 4, (1, 1, 1), amp=0.0, seed=214 + j)
            ctx.restore()
    ctx.restore()


def zip_line():
    """Top and bottom of the net's zipper (fully dropped net)."""
    return (1085, 1560), (1150, 2215)


def zip_x(zy):
    (ax, ay), (bx, by) = zip_line()
    return lerp(ax, bx, clamp((zy - ay) / (by - ay)))


def net(ctx, drop=1.0, open_=0.0, zip_y=None, sway=0.0, T=0.0, slump=0.0, alpha=1.0):
    """Mosquito-net canopy from a ring above the bed. drop: 0 = bunched at the ring, 1 = down to the floor.
    open_: zipper gap width (0..1) from the top of the zip down to zip_y."""
    tx, ty = NET_TOP
    bot = lerp(ty + 160, 2230, drop) + slump * 120
    hw = lerp(80, 470, drop) + slump * 60
    sw = math.sin(T * 3) * 18 * sway
    pts = [(tx - 60, ty), (tx + 60, ty), (tx + hw * 0.92 + sw, lerp(ty, bot, 0.55)), (tx + hw + sw, bot),
           (tx + hw * 0.5 + sw, bot + 18), (tx + sw, bot - 6), (tx - hw * 0.5 + sw, bot + 18), (tx - hw + sw, bot),
           (tx - hw * 0.92 + sw, lerp(ty, bot, 0.55))]
    ctx.save()
    ctx.push_group()
    shape(ctx, pts, (0.96, 0.97, 1.0, 0.22), lw=0, amp=0.6, seed=220)
    ctx.save()
    spline(ctx, jit(pts, 0.6, 220))
    ctx.clip()
    for i in range(-30, 30):
        ctx.move_to(tx + i * 34, ty)
        ctx.line_to(tx + i * 34 + 900, ty + 2000)
        ctx.move_to(tx + i * 34, ty)
        ctx.line_to(tx + i * 34 - 900, ty + 2000)
    ctx.set_source_rgba(1, 1, 1, 0.28)
    ctx.set_line_width(2)
    ctx.stroke()
    # folds
    for j in range(-3, 4):
        ctx.move_to(tx + j * 16, ty)
        ctx.line_to(tx + j * hw * 0.3 + sw, bot)
    ctx.set_source_rgba(1, 1, 1, 0.4)
    ctx.set_line_width(5)
    ctx.stroke()
    ctx.restore()
    shape(ctx, pts, None, lw=4, line=(0.9, 0.92, 1.0), amp=0.6, seed=220)
    # zipper down the right-hand side (never across his face)
    if drop > 0.8:
        (ax, ay), (bx, by) = zip_line()
        ax, bx = ax + sw, bx + sw
        zy = by if zip_y is None else zip_y
        zx = lerp(ax, bx, clamp((zy - ay) / (by - ay)))
        if open_ > 0:
            gap = 55 * open_
            shape(ctx, [(ax, ay), ((ax + zx) / 2 + gap, (ay + zy) / 2), (zx, zy),
                        ((ax + zx) / 2 - gap, (ay + zy) / 2)], (0.05, 0.06, 0.12, 0.5), lw=3, amp=0.3, seed=221)
        stroke_path(ctx, [(ax, ay), (bx, by)], 6, (0.85, 0.85, 0.9), amp=0.2, seed=222)
        ctx.set_dash([4, 6])
        stroke_path(ctx, [(ax, ay), (bx, by)], 10, (0.5, 0.5, 0.55), amp=0.0, seed=223)
        ctx.set_dash([])
        shape(ctx, rect_pts(zx - 12, zy - 10, 24, 40, 6), hexc("c9a050"), lw=3.5, amp=0.2, seed=224, smooth=True)
    # ring
    shape(ctx, ellipse_pts(tx, ty, 64, 16, 12), None, lw=6, line=hexc("c9a050"), amp=0.3, seed=225)
    stroke_path(ctx, [(tx, ty), (tx, ty - 800)], 4, INK, amp=0.2, seed=226)
    ctx.pop_group_to_source()
    ctx.paint_with_alpha(alpha)
    ctx.restore()


def sign_no_mosquito(ctx, x, y, s=1.0, rot=0.0):
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(rot)
    ctx.scale(s, s)
    shape(ctx, rect_pts(-110, -90, 220, 180, 10), (1, 1, 1), lw=LW, amp=0.4, seed=230, smooth=False)
    tiny_mosquito(ctx, -10, 0, 0.9, 0, seed=0)
    ctx.arc(0, 0, 70, 0, 2 * math.pi)
    ctx.move_to(-50, -50)
    ctx.line_to(50, 50)
    ctx.set_source_rgb(*RED)
    ctx.set_line_width(14)
    ctx.stroke()
    for sx in (-1, 1):
        stroke_path(ctx, [(sx * 90, -110), (sx * 120, -70)], 22, (0.75, 0.75, 0.8), amp=0.2, seed=231 + sx)
    ctx.restore()
