"""Sets + props for DON'T TOUCH THE THERMOSTAT. Static backgrounds are painted once and cached.

Desk scene world: x 0..1400, y -1000..2200 (ceiling above y=-40, wall to y=880, partition 880..1500, desk below).
"""
import math
import cairo
from toon import INK, STATE, hexc, noise, snoise, shape, stroke_path, ellipse_pts, rect_pts, text, clamp, lerp, \
    spline, jit
import cast as C
import office as O

LW = C.LW
TH = (860, 430)            # thermostat centre on the wall
PART_Y = 880
DESK_Y = 1500
GUS_X, GUS_Y = 420, 1880   # seated Gus
CEIL_Y = -40
ICE = hexc("cdeeff")
LCD_COLD = hexc("8fe3ff")
LCD_HOT = hexc("ffb347")
BEIGE = hexc("efe6d2")

_CACHE = {}


def cached(name, w, h, painter):
    if name not in _CACHE:
        s = cairo.ImageSurface(cairo.FORMAT_ARGB32, w, h)
        c = cairo.Context(s)
        painter(c)
        _CACHE[name] = s
    return _CACHE[name]


def blit(ctx, surf, x=0, y=0):
    ctx.set_source_surface(surf, x, y)
    ctx.paint()


# ------------------------------------------------------------------ desk scene layers
def _wall(c):
    c.translate(0, 1000)
    # ceiling tiles
    c.set_source_rgb(*hexc("e9e7e1"))
    c.rectangle(0, -1000, 1400, 960)
    c.fill()
    for y in range(-1000, -40, 160):
        stroke_path(c, [(0, y), (1400, y)], 3, hexc("c9c5bb"), amp=0.3, seed=y)
    for x in range(0, 1400, 200):
        stroke_path(c, [(x, -1000), (x, -40)], 3, hexc("c9c5bb"), amp=0.3, seed=x + 7)
    # ceiling vent
    O.rectf(c, 140, -300, 300, 120, hexc("d4d6da"), seed=3, r=8)
    for i in range(5):
        stroke_path(c, [(160, -280 + i * 20), (420, -280 + i * 20)], 4, hexc("8e9198"), amp=0.2, seed=4 + i)
    # wall
    c.set_source_rgb(*O.WALL)
    c.rectangle(0, -40, 1400, 1000)
    c.fill()
    for i in range(0, 1400, 140):
        stroke_path(c, [(i, -40), (i, PART_Y)], 3, O.WALL_DK, amp=0.3, seed=i)
    O.rectf(c, -20, -60, 1440, 30, hexc("d8d2c2"), seed=5)
    # window with a snowstorm outside
    x, y, w, h = 60, 150, 420, 420
    shape(c, rect_pts(x - 16, y - 16, w + 32, h + 32), hexc("f4f4f2"), lw=LW, amp=0.4, seed=6, smooth=False)
    g = cairo.LinearGradient(0, y, 0, y + h)
    g.add_color_stop_rgb(0, *hexc("b9c9d8"))
    g.add_color_stop_rgb(1, *hexc("e8f0f6"))
    c.rectangle(x, y, w, h)
    c.set_source(g)
    c.fill()
    c.save()
    c.rectangle(x, y, w, h)
    c.clip()
    for i in range(3):
        c.rectangle(x + 20 + i * w / 3, y + h * (0.5 + 0.1 * (i % 2)), w / 3 - 40, h)
        c.set_source_rgba(0.7, 0.78, 0.86, 0.8)
        c.fill()
    for i in range(3):     # snow on the roofs
        c.rectangle(x + 20 + i * w / 3, y + h * (0.5 + 0.1 * (i % 2)) - 8, w / 3 - 40, 16)
        c.set_source_rgb(1, 1, 1)
        c.fill()
    c.restore()
    stroke_path(c, [(x + w / 2, y), (x + w / 2, y + h)], LW, amp=0.4, seed=7)
    stroke_path(c, [(x, y + h / 2), (x + w, y + h / 2)], LW, amp=0.4, seed=8)
    shape(c, rect_pts(x, y, w, h), None, lw=LW, amp=0.4, seed=9, smooth=False)
    # frost in the window corners
    for cx, cy in ((x, y), (x + w, y), (x, y + h), (x + w, y + h)):
        g = cairo.RadialGradient(cx, cy, 0, cx, cy, 130)
        g.add_color_stop_rgba(0, 1, 1, 1, 0.95)
        g.add_color_stop_rgba(1, 1, 1, 1, 0)
        c.save()
        c.rectangle(x, y, w, h)
        c.clip()
        c.set_source(g)
        c.paint()
        c.restore()
    # icicles hanging off the sill
    for i in range(9):
        ix = x - 6 + i * 52
        L = 30 + 40 * noise(i, 9)
        shape(c, [(ix, y + h + 16), (ix + 26, y + h + 16), (ix + 12, y + h + 16 + L)], ICE, lw=3, amp=0.3,
              seed=10 + i, smooth=False)
    # wall clock
    O.wall_clock(c, 1250, 200, 64, seed=20)
    O.clock_hands(c, 1250, 200, 64, 3.0)
    # little framed poster
    O.poster_dino(c, 1130, 420, 190, 250, seed=21, caption="STAY COOL")


def wall():
    return cached("wall", 1400, 3200, _wall)


def _partition(c):
    O.partition(c, -20, PART_Y, 1440, DESK_Y - PART_Y + 20, seed=30)
    C.sticky(c, 150, PART_Y + 130, 1.0, -0.1, seed=1)
    C.sticky(c, 1240, PART_Y + 160, 0.9, 0.12, hexc("9be3ff"), seed=2)
    O.rectf(c, 1040, PART_Y + 250, 200, 150, (1, 1, 1), lw=4, seed=31)
    c.rectangle(1054, PART_Y + 264, 172, 122)
    c.set_source_rgb(*hexc("bfe3c4"))
    c.fill()
    C.plant(c, 1140, PART_Y + 380, 0.32, seed=3)
    # snow piled on the partition cap
    for i in range(14):
        shape(c, ellipse_pts(40 + i * 100, PART_Y - 20, 70, 18 + 6 * noise(i, 2), 10), (1, 1, 1), lw=3, amp=0.5,
              seed=32 + i)


def partition():
    return cached("part", 1400, 2200, _partition)


def desk_front(ctx, frozen_mug=True):
    shape(ctx, rect_pts(-20, DESK_Y, 1440, 760), O.DESK, lw=LW, amp=0.5, seed=40)
    stroke_path(ctx, [(-20, DESK_Y + 24), (1440, DESK_Y + 24)], 4, O.DESK_DK, amp=0.3, seed=41)
    # frost on the desk edge
    for i in range(10):
        shape(ctx, ellipse_pts(60 + i * 140, DESK_Y + 4, 60, 12, 10), (1, 1, 1), lw=2.5, amp=0.4, seed=42 + i)
    C.keyboard(ctx, 420, 1590, 380, 0.9)
    C.mug(ctx, 960, 1560, 0.9, hexc("9be3ff"), label="", steam=0.0)
    if frozen_mug:     # coffee frozen solid, spoon stuck upright
        shape(ctx, rect_pts(904, 1438, 112, 26, 6), ICE, lw=3, amp=0.3, seed=55)
        stroke_path(ctx, [(980, 1450), (1000, 1360)], 10, hexc("a8adb6"), amp=0.2, seed=56)
        stroke_path(ctx, [(980, 1450), (1000, 1360)], 4, hexc("d9dce2"), amp=0.2, seed=56)
    O.monitor_back(ctx, 60, 1220, 300, 210, seed=57)


# ------------------------------------------------------------------ the thermostat
def snowflake(ctx, x, y, r, col=(1, 1, 1), lw=4):
    for i in range(3):
        a = i * math.pi / 3
        ctx.move_to(x - math.cos(a) * r, y - math.sin(a) * r)
        ctx.line_to(x + math.cos(a) * r, y + math.sin(a) * r)
    ctx.set_source_rgb(*col)
    ctx.set_line_width(lw)
    ctx.set_line_cap(cairo.LINE_CAP_ROUND)
    ctx.stroke()


def sun_icon(ctx, x, y, r, col=LCD_HOT):
    for i in range(8):
        a = i * math.pi / 4
        ctx.move_to(x + math.cos(a) * r * 1.3, y + math.sin(a) * r * 1.3)
        ctx.line_to(x + math.cos(a) * r * 1.8, y + math.sin(a) * r * 1.8)
    ctx.set_source_rgb(*col)
    ctx.set_line_width(4)
    ctx.set_line_cap(cairo.LINE_CAP_ROUND)
    ctx.stroke()
    ctx.arc(x, y, r, 0, 2 * math.pi)
    ctx.fill()


def thermostat(ctx, temp=60, s=1.0, cage=1.0, cage_open=0.0, sign=True, cover=1.0, cover_drop=0.0, mode="cold",
               up=0.0, down=0.0, blink=0.0, lock=1.0, label=None):
    """Drawn around TH. cage_open 0..1 swings the cage door. cover 0 shows the empty DECOY box.
    mode: cold | hot | acmax."""
    t = STATE["t"]
    ctx.save()
    ctx.translate(*TH)
    ctx.scale(s, s)
    if sign:
        ctx.save()
        ctx.translate(0, 300)
        ctx.rotate(-0.03)
        shape(ctx, rect_pts(-190, -70, 380, 150, 10), (1, 1, 1), lw=LW, amp=0.4, seed=60)
        text(ctx, "DO NOT TOUCH", 0, -22, 52, hexc("d6402f"), seed=61)
        text(ctx, "— THE BOSS", -20, 38, 32, INK, font="Fredoka", seed=62)
        C.dino_doodle(ctx, 130, 52, 0.28, rot=0.1)
        ctx.restore()
    # box back / decoy interior
    shape(ctx, rect_pts(-110, -130, 220, 260, 24), hexc("cfc6b2"), lw=LW, amp=0.4, seed=63)
    if cover < 1 or cover_drop > 0:
        shape(ctx, rect_pts(-96, -116, 192, 232, 16), hexc("5a4632"), lw=3, amp=0.3, seed=64)
        # cobweb + a single unplugged wire
        for i in range(4):
            stroke_path(ctx, [(-96, -116), (-96 + 60 * math.cos(i * 0.4), -116 + 60 * math.sin(i * 0.4))], 1.5,
                        (1, 1, 1, 0.6), amp=0, seed=0)
        stroke_path(ctx, [(60, -116), (70, -40), (40, 20), (54, 60)], 6, hexc("d6402f"), amp=0.3, seed=65)
        ctx.save()
        ctx.translate(-10, 10)
        ctx.rotate(-0.12)
        shape(ctx, rect_pts(-80, -40, 160, 80, 10), hexc("ffd23f"), lw=4, amp=0.3, seed=66)
        text(ctx, "DECOY", -6, -6, 44, hexc("d6402f"), seed=67)
        text(ctx, "lol", 30, 26, 22, INK, font="Fredoka", seed=68)
        C.dino_doodle(ctx, 62, 20, 0.16, happy=True)
        ctx.restore()
    if cover > 0:
        ctx.save()
        if cover_drop > 0:      # cover falls off and tumbles
            ctx.translate(cover_drop * 60, cover_drop ** 2 * 1400)
            ctx.rotate(cover_drop * 2.6)
        _cover(ctx, temp, mode, up, down, blink, t, label)
        ctx.restore()
    # cage
    if cage > 0:
        ctx.save()
        cw, ch = 300, 330
        x0 = -150
        ang = cage_open * 1.25
        ctx.translate(x0, 0)
        ctx.scale(max(0.05, math.cos(ang)), 1)
        for i in range(12):
            gx = i * cw / 11
            stroke_path(ctx, [(gx, -ch / 2), (gx, ch / 2)], 7, INK, amp=0.2, seed=70 + i)
            stroke_path(ctx, [(gx, -ch / 2), (gx, ch / 2)], 3.5, hexc("b9bec7"), amp=0.2, seed=70 + i)
        for yy in (-ch / 2, 0, ch / 2):
            stroke_path(ctx, [(0, yy), (cw, yy)], 12, INK, amp=0.2, seed=90)
            stroke_path(ctx, [(0, yy), (cw, yy)], 6, hexc("9aa0aa"), amp=0.2, seed=90)
        if lock > 0:
            ctx.save()
            ctx.translate(cw / 2, ch / 2 + 30)
            ctx.rotate(0.15 * math.sin(t * 8) * (1 - cage_open))
            ctx.arc(0, -26, 24, math.pi, 0)
            ctx.set_source_rgb(*INK)
            ctx.set_line_width(14)
            ctx.stroke()
            ctx.arc(0, -26, 24, math.pi, 0)
            ctx.set_source_rgb(*hexc("b9bec7"))
            ctx.set_line_width(7)
            ctx.stroke()
            shape(ctx, rect_pts(-36, -28, 72, 58, 8), C.GOLD, lw=4, amp=0.3, seed=91)
            ctx.arc(0, 0, 7, 0, 2 * math.pi)
            ctx.set_source_rgb(*INK)
            ctx.fill()
            ctx.restore()
        ctx.restore()
    ctx.restore()


def _cover(ctx, temp, mode, up, down, blink, t, label):
    shape(ctx, rect_pts(-110, -130, 220, 260, 24), BEIGE, lw=LW, amp=0.4, seed=80)
    hot = mode in ("hot",)
    lcd = hexc("ff6b5a") if mode == "acmax" else (LCD_HOT if hot else LCD_COLD)
    shape(ctx, rect_pts(-88, -108, 176, 120, 12), hexc("26332e"), lw=4, amp=0.3, seed=81)
    on = not (blink and int(t * 6) % 2)
    if on:
        if label:
            text(ctx, label, 0, -66, 34, lcd, font="Fredoka", seed=82)
            snowflake(ctx, -50, -24, 12, LCD_COLD, 3)
            snowflake(ctx, 0, -24, 12, LCD_COLD, 3)
            snowflake(ctx, 50, -24, 12, LCD_COLD, 3)
        else:
            text(ctx, f"{int(round(temp))}°", 10, -44, 76, lcd, font="Fredoka", seed=83)
            if hot:
                sun_icon(ctx, -62, -86, 8)
            else:
                snowflake(ctx, -64, -86, 12, LCD_COLD, 3)
    for bx, pressed, d in ((-48, up, -1), (48, down, 1)):
        py = 62 + 6 * pressed
        shape(ctx, ellipse_pts(bx, py, 34, 30, 12), hexc("d9d3c4") if not pressed else hexc("c4bca9"), lw=4, amp=0.3,
              seed=84 + (bx > 0))
        shape(ctx, [(bx - 14, py - 6 * d), (bx + 14, py - 6 * d), (bx, py + 12 * d)], INK, lw=0, amp=0, smooth=False)
    ctx.arc(80, 106, 6, 0, 2 * math.pi)
    ctx.set_source_rgb(*(hexc("5ad65a") if int(t * 2) % 2 else hexc("2f7a2f")))
    ctx.fill()


# ------------------------------------------------------------------ weather
def snow(ctx, T, x0, y0, w, h, n=90, size=1.0, speed=1.0, drift=0.0, seed=0, period=45.0):
    """Falling flakes that loop exactly every `period` seconds."""
    for i in range(n):
        cyc = 1 + int(noise(i, seed + 1) * 3 * speed)
        fx = x0 + noise(i, seed) * w
        fy = y0 + ((noise(i, seed + 2) * h + T * h * cyc / period) % h)
        fx += math.sin(T * 2 * math.pi * (2 + i % 3) / period * 6 + i) * 22 + drift * ((fy - y0) / h) * 300
        r = (5 + 7 * noise(i, seed + 3)) * size
        ctx.arc(fx, fy, r, 0, 2 * math.pi)
        ctx.set_source_rgba(1, 1, 1, 0.92)
        ctx.fill_preserve()
        ctx.set_source_rgba(0.55, 0.7, 0.85, 0.6)
        ctx.set_line_width(1.5)
        ctx.stroke()


def blizzard(ctx, T, x0, y0, w, h, amount=1.0, seed=0):
    """Sideways streaks of snow (AC on max)."""
    for i in range(int(160 * amount)):
        sp = 2500 + 1500 * noise(i, seed)
        fx = x0 + ((noise(i, seed + 1) * w + T * sp) % w)
        fy = y0 + noise(i, seed + 2) * h + math.sin(T * 7 + i) * 30
        L = 40 + 80 * noise(i, seed + 3)
        ctx.move_to(fx, fy)
        ctx.line_to(fx - L, fy - L * 0.15)
        ctx.set_source_rgba(1, 1, 1, 0.85)
        ctx.set_line_width(5 + 5 * noise(i, seed + 4))
        ctx.set_line_cap(cairo.LINE_CAP_ROUND)
        ctx.stroke()


def cold_overlay(ctx, W, H, amount=1.0):
    """Screen-space: icy tint + frosted corners."""
    if amount <= 0:
        return
    ctx.save()
    ctx.identity_matrix()
    ctx.set_source_rgba(0.55, 0.75, 1.0, 0.12 * amount)
    ctx.paint()
    for cx, cy in ((0, 0), (W, 0), (0, H), (W, H)):
        g = cairo.RadialGradient(cx, cy, 0, cx, cy, 420)
        g.add_color_stop_rgba(0, 1, 1, 1, 0.75 * amount)
        g.add_color_stop_rgba(0.5, 0.9, 0.96, 1, 0.3 * amount)
        g.add_color_stop_rgba(1, 1, 1, 1, 0)
        ctx.set_source(g)
        ctx.paint()
    # frost crystals in the corners
    for k_, (cx, cy, sx, sy) in enumerate(((0, 0, 1, 1), (W, 0, -1, 1), (0, H, 1, -1), (W, H, -1, -1))):
        for i in range(7):
            a = (i / 6) * math.pi / 2
            L = 120 + 120 * noise(i, k_)
            px, py = cx + sx * math.cos(a) * L, cy + sy * math.sin(a) * L
            ctx.move_to(cx + sx * math.cos(a) * 20, cy + sy * math.sin(a) * 20)
            ctx.line_to(px, py)
            for j in (0.45, 0.7):
                bx, by = cx + sx * math.cos(a) * L * j, cy + sy * math.sin(a) * L * j
                ctx.move_to(bx, by)
                ctx.line_to(bx + sx * math.cos(a + 0.6) * 30, by + sy * math.sin(a + 0.6) * 30)
        ctx.set_source_rgba(1, 1, 1, 0.55 * amount)
        ctx.set_line_width(3)
        ctx.stroke()
    ctx.restore()


def warm_overlay(ctx, W, H, amount=1.0):
    if amount <= 0:
        return
    ctx.save()
    ctx.identity_matrix()
    ctx.set_source_rgba(1.0, 0.6, 0.2, 0.18 * amount)
    ctx.paint()
    ctx.restore()


def breath(ctx, x, y, s, T, period=1.25, phase=0.0):
    lt = ((T + phase) % period) / period
    if lt > 0.6:
        return
    u = lt / 0.6
    for i in range(3):
        r = (18 + 26 * u + i * 8) * s
        ctx.arc(x + (40 + 90 * u + i * 26) * s, y + (-10 * u - i * 6) * s, r, 0, 2 * math.pi)
        ctx.set_source_rgba(1, 1, 1, 0.4 * (1 - u))
        ctx.fill()


def gus_nose_tip(x, y, s, face=0.25, shiver=0.0, T=0.0):
    fx = face * 34
    nd = 1 if face >= 0 else -1
    tipx = fx + nd * (58 + abs(face) * 30) + nd * 12
    return x + math.sin(T * 70) * 3 * shiver + tipx * s, y + (-770 + 14) * s


def icicle(ctx, x, y, s, L=1.0):
    shape(ctx, [(x - 16 * s, y), (x + 16 * s, y), (x + 3 * s, y + 70 * s * L)], ICE, lw=3.5 * max(0.6, s),
          amp=0.3, seed=100, smooth=False)
    stroke_path(ctx, [(x - 6 * s, y + 6 * s), (x - 1 * s, y + 40 * s * L)], 3 * s, (1, 1, 1, 0.9), amp=0, seed=0)


def snow_pile_on_gus(ctx, x, y, s, amount):
    """Snow heaped on Gus's head + shoulders (Gus at x,y scale s)."""
    if amount <= 0:
        return
    a = amount
    shape(ctx, [(x - 190 * s, y - 1000 * s), (x - 120 * s, y - (1050 + 80 * a) * s), (x, y - (1080 + 140 * a) * s),
                (x + 130 * s, y - (1050 + 80 * a) * s), (x + 190 * s, y - 990 * s), (x, y - 1010 * s)],
          (1, 1, 1), lw=LW, amp=0.8, seed=110)
    for sx in (-1, 1):
        shape(ctx, ellipse_pts(x + sx * 110 * s, y - 640 * s, 70 * s * a + 10, 26 * s * a + 6, 10), (1, 1, 1), lw=LW,
              amp=0.5, seed=111 + sx)


def storm_cloud(ctx, x, y, s, T, rain=1.0):
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(s, s)
    puffs = [(-150, 10, 80), (-70, -40, 100), (40, -50, 110), (140, 0, 85), (0, 30, 120)]
    for i, (px, py, r) in enumerate(puffs):
        shape(ctx, ellipse_pts(px, py, r, r * 0.8, 14), hexc("6e7685"), lw=LW, amp=0.6, seed=120 + i)
    for i, (px, py, r) in enumerate(puffs):
        ctx.arc(px, py + 6, r - 10, 0, 2 * math.pi)
        ctx.set_source_rgb(*hexc("6e7685"))
        ctx.fill()
    shape(ctx, [(-60, 10), (-20, 30), (30, 24), (70, 0)], None, lw=0, amp=0)
    # scowl
    for ex in (-40, 40):
        stroke_path(ctx, [(ex - 20, -30 + (ex > 0) * 0), (ex + 20, -20 - (ex > 0) * 10)], 7, amp=0.3, seed=125)
        ctx.arc(ex, -8, 8, 0, 2 * math.pi)
        ctx.set_source_rgb(*INK)
        ctx.fill()
    ctx.restore()
    if rain > 0:
        snow(ctx, T, x - 170 * s, y + 60 * s, 340 * s, 700 * s, n=int(50 * rain), size=0.9 * s / 0.8, speed=3,
             seed=130)


# ------------------------------------------------------------------ props
def ruler(ctx, p0, p1, w=28):
    dx, dy = p1[0] - p0[0], p1[1] - p0[1]
    L = math.hypot(dx, dy)
    ctx.save()
    ctx.translate(*p0)
    ctx.rotate(math.atan2(dy, dx))
    shape(ctx, rect_pts(0, -w / 2, L, w, 3), hexc("ffd23f"), lw=4, amp=0.3, seed=140, smooth=False)
    for i in range(int(L / 18)):
        stroke_path(ctx, [(i * 18, -w / 2), (i * 18, -w / 2 + (12 if i % 5 == 0 else 7))], 2, amp=0, seed=0)
    for j in range(1, int(L / 200) + 1):      # tape joints
        ctx.rectangle(j * 200 - 12, -w / 2 - 4, 24, w + 8)
        ctx.set_source_rgba(0.85, 0.85, 0.8, 0.85)
        ctx.fill()
    ctx.restore()


def hair_dryer(ctx, x, y, s=1.0, rot=0.0, blow=0.0, T=0.0):
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(rot)
    ctx.scale(s, s)
    shape(ctx, rect_pts(-30, 0, 60, 150, 20), hexc("e2508f"), lw=LW, amp=0.4, seed=150)
    shape(ctx, ellipse_pts(-40, -10, 80, 70, 16), hexc("f07ab0"), lw=LW, amp=0.4, seed=151)
    shape(ctx, rect_pts(30, -50, 130, 80, 14), hexc("f07ab0"), lw=LW, amp=0.4, seed=152)
    shape(ctx, ellipse_pts(160, -10, 14, 40, 10), hexc("3a3440"), lw=4, amp=0.3, seed=153)
    if blow > 0:
        for i in range(4):
            ph = (T * 3 + i * 0.25) % 1
            pts = [(180 + ph * 340 + j * 30, -40 + i * 26 + 12 * math.sin(j * 1.3 + T * 20)) for j in range(5)]
            stroke_path(ctx, pts, 12, (1, 0.5, 0.1, 0.9 * blow * (1 - ph)), amp=0.3, seed=154 + i)
    ctx.restore()


def remote(ctx, x, y, s=1.0, rot=0.0, press=0.0, glint=0.0):
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(rot)
    ctx.scale(s, s)
    shape(ctx, rect_pts(-70, -170, 140, 340, 40), hexc("2b2c33"), lw=LW, amp=0.4, seed=160)
    shape(ctx, rect_pts(-50, -140, 100, 50, 10), hexc("26332e"), lw=3, amp=0.3, seed=161)
    text(ctx, "REAL", 0, -114, 34, LCD_COLD, font="Fredoka", seed=162)
    py = 6 * press
    shape(ctx, ellipse_pts(0, -10 + py, 44, 44, 14), hexc("3a6fd8"), lw=4, amp=0.3, seed=163)
    snowflake(ctx, 0, -10 + py, 22, (1, 1, 1), 5)
    shape(ctx, ellipse_pts(0, 90, 34, 34, 12), hexc("dc4a34"), lw=4, amp=0.3, seed=164)
    sun_icon(ctx, 0, 90, 9, (1, 1, 1))
    if glint > 0:
        ctx.save()
        ctx.translate(40, -140)
        ctx.rotate(STATE["t"] * 4)
        for i in range(4):
            a = i * math.pi / 2
            ctx.move_to(0, 0)
            ctx.line_to(math.cos(a) * 60 * glint, math.sin(a) * 60 * glint)
        ctx.set_source_rgba(1, 1, 1, glint)
        ctx.set_line_width(8)
        ctx.stroke()
        ctx.restore()
    ctx.restore()


def laser(ctx, p0, p1, alpha=1.0):
    for w, a in ((22, 0.18), (10, 0.35), (4, 1.0)):
        ctx.move_to(*p0)
        ctx.line_to(*p1)
        ctx.set_source_rgba(1, 0.15, 0.15, a * alpha)
        ctx.set_line_width(w)
        ctx.stroke()


def rope(ctx, x, y0, y1):
    stroke_path(ctx, [(x, y0), (x + 2, (y0 + y1) / 2), (x, y1)], 16, INK, amp=0.5, seed=170)
    stroke_path(ctx, [(x, y0), (x + 2, (y0 + y1) / 2), (x, y1)], 9, hexc("c8a06a"), amp=0.5, seed=170)


def scissors(ctx, x, y, s=1.0, open_=0.5):
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(s, s)
    for sgn in (-1, 1):
        ctx.save()
        ctx.rotate(sgn * open_ * 0.5)
        shape(ctx, [(0, -6), (120, -4), (130, 0), (0, 6)], hexc("c9ced6"), lw=4, amp=0.2, seed=180, smooth=False)
        shape(ctx, ellipse_pts(-40, 0, 30, 20, 10), hexc("dc4a34"), lw=4, amp=0.2, seed=181)
        ctx.restore()
    ctx.restore()


def palm(ctx, x, y, s=1.0, flip=False):
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(-s if flip else s, s)
    stroke_path(ctx, [(0, 0), (30, -200), (80, -420)], 52, INK, amp=0.5, seed=190)
    stroke_path(ctx, [(0, 0), (30, -200), (80, -420)], 40, hexc("a86b3c"), amp=0.5, seed=190)
    for i in range(6):
        a = -math.pi / 2 + (i - 2.5) * 0.55
        tip = (80 + math.cos(a) * 300, -420 + math.sin(a) * 160 + 90)
        mid = (80 + math.cos(a) * 160, -420 + math.sin(a) * 140 - 10)
        shape(ctx, [(80, -420), mid, tip, (mid[0], mid[1] + 50)], hexc("3fa04a"), lw=LW, amp=0.5, seed=191 + i)
    ctx.restore()


def thought_bubble(ctx, x, y, w, h, s=1.0, tail=(0, 0)):
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(s, s)
    pts = []
    n = 14
    for i in range(n):
        a = i / n * 2 * math.pi
        r = 1 + 0.08 * math.sin(a * 7)
        pts.append((math.cos(a) * w / 2 * r, math.sin(a) * h / 2 * r))
    shape(ctx, pts, (1, 1, 1), lw=LW + 1, amp=0.6, seed=200)
    for i, r in enumerate((34, 22, 14)):
        tx, ty = lerp(0, tail[0], 0.55 + i * 0.18), lerp(h / 2, tail[1], 0.4 + i * 0.25)
        shape(ctx, ellipse_pts(tx, ty, r, r, 10), (1, 1, 1), lw=LW, amp=0.4, seed=201 + i)
    ctx.restore()
