"""Night street set for THE BRIGHTEST HOUSE. Static parts are painted once and cached.

World: x 0..2400, y -600..3800. Ground (snow) from y=2300. Gus's little house on the left,
HER big house on the right, the trophy podium between the lawns in front.
"""
import math
import cairo
from toon import INK, STATE, hexc, noise, snoise, shape, stroke_path, ellipse_pts, rect_pts, text, clamp, lerp, \
    spline, jit
import cast as C

LW = C.LW
WX0, WY0, WW, WH = 0, -600, 2400, 4400
GROUND_Y = 2300
GUS_HOUSE = (150, 1050, 1650, 1150)     # x0, x1, wall top, roof peak y
HER_HOUSE = (1350, 2350, 1350, 800)
TROPHY = (1200, 2760)
SIGN = (1200, 2420)
GUS_POS = (720, 2900, 0.9)
HER_POS = (1720, 2860, 0.9)

SKY_TOP = hexc("0b1230")
SKY_BOT = hexc("2a3a78")
SNOW = hexc("eef4fb")
SNOW_SH = hexc("b9c8e0")
BULBS = [hexc(h) for h in ("ff3b3b", "3bd16f", "3b8cff", "ffd23b", "ff5fd2", "ff8f2b")]
GOLD = C.GOLD
WARM = (1.0, 0.86, 0.45)

_CACHE = {}


def cached(name, w, h, painter, ox=0, oy=0):
    if name not in _CACHE:
        s = cairo.ImageSurface(cairo.FORMAT_ARGB32, w, h)
        c = cairo.Context(s)
        c.translate(-ox, -oy)
        painter(c)
        _CACHE[name] = (s, ox, oy)
    return _CACHE[name]


def blit(ctx, entry, alpha=1.0):
    s, ox, oy = entry
    ctx.set_source_surface(s, ox, oy)
    if alpha >= 1:
        ctx.paint()
    else:
        ctx.paint_with_alpha(alpha)


def rectf(c, x, y, w, h, col, lw=LW, r=0, seed=0):
    shape(c, rect_pts(x, y, w, h, r), col, lw=lw, amp=0.5, seed=seed, smooth=r > 0)


# ------------------------------------------------------------------ sky + skyline
def _sky(c):
    c.rectangle(WX0, WY0, WW, GROUND_Y - WY0 + 10)
    c.set_source(cairo_vgrad(WY0, GROUND_Y, SKY_TOP, SKY_BOT))
    c.fill()
    for i in range(140):
        x = noise(i, 1) * WW
        y = WY0 + noise(i, 2) * 2300
        r = 1.5 + noise(i, 3) * 3
        c.arc(x, y, r, 0, 2 * math.pi)
        c.set_source_rgba(1, 1, 0.9, 0.5 + 0.5 * noise(i, 4))
        c.fill()
    # moon
    g = cairo.RadialGradient(420, 160, 60, 420, 160, 300)
    g.add_color_stop_rgba(0, 1, 1, 0.85, 0.35)
    g.add_color_stop_rgba(1, 1, 1, 0.85, 0)
    c.set_source(g)
    c.arc(420, 160, 300, 0, 2 * math.pi)
    c.fill()
    shape(c, ellipse_pts(420, 160, 110, 110, 20), hexc("fdf6d2"), lw=LW, amp=0.4, seed=5)
    for (dx, dy, r) in ((-30, -20, 22), (35, 30, 15), (10, -55, 10)):
        shape(c, ellipse_pts(420 + dx, 160 + dy, r, r, 10), hexc("ebe0b0"), lw=0, amp=0.3, seed=6)


def cairo_vgrad(y0, y1, c0, c1):
    g = cairo.LinearGradient(0, y0, 0, y1)
    g.add_color_stop_rgb(0, *c0)
    g.add_color_stop_rgb(1, *c1)
    return g


BUILDINGS = []
_x = -40
_i = 0
while _x < WW + 60:
    w_ = 120 + noise(_i, 11) * 150
    h_ = 500 + noise(_i, 12) * 900
    BUILDINGS.append((_x, w_, h_, _i))
    _x += w_ + 10
    _i += 1


def skyline(ctx, lit=1.0, T=0.0, base=GROUND_Y + 10):
    """Distant city. `lit` 1..0 turns blocks dark from left to right."""
    n = len(BUILDINGS)
    for x, w, h, i in BUILDINGS:
        ctx.rectangle(x, base - h, w, h)
        ctx.set_source_rgb(*hexc("1a2350"))
        ctx.fill()
        on = (i + 0.5) / n < lit
        if not on:
            continue
        for r in range(int(h // 70)):
            for cc in range(int(w // 50)):
                if noise(i, r, cc) < 0.45:
                    continue
                ctx.rectangle(x + 14 + cc * 50, base - h + 26 + r * 70, 22, 30)
        ctx.set_source_rgba(1.0, 0.85, 0.4, 0.85)
        ctx.fill()


def _house(c, x0, x1, top, peak, wall, wall_dk, roof, big=False, seed=0):
    g = GROUND_Y
    w = x1 - x0
    # chimney
    rectf(c, x0 + w * 0.72, peak + (top - peak) * 0.25, 90, 260, hexc("9a4b3a"), seed=seed + 1)
    # roof
    shape(c, [(x0 - 60, top + 10), ((x0 + x1) / 2, peak), (x1 + 60, top + 10)], roof, lw=LW, amp=0.6,
          seed=seed + 2, smooth=False)
    for i in range(1, 6):
        yy = peak + (top - peak) * i / 6
        half = (yy - peak) / (top - peak) * (w / 2 + 60)
        stroke_path(c, [((x0 + x1) / 2 - half + 10, yy), ((x0 + x1) / 2 + half - 10, yy)], 3, tuple(v * 0.8 for v in roof),
                    amp=0.5, seed=seed + 10 + i)
    # snow on roof
    mid = (x0 + x1) / 2
    sn = [(x0 - 72, top + 12), (mid, peak - 16), (x1 + 72, top + 12), (x1 + 64, top + 30)]
    for j in range(9):        # lumpy underside
        u = j / 8
        sn.append((lerp(x1 + 40, mid, u), lerp(top + 26, peak + 26, u) + (10 if j % 2 else 0)))
    for j in range(1, 9):
        u = j / 8
        sn.append((lerp(mid, x0 - 40, u), lerp(peak + 26, top + 26, u) + (10 if j % 2 else 0)))
    sn.append((x0 - 64, top + 30))
    shape(c, sn, SNOW, lw=LW, amp=0.8, seed=seed + 3, smooth=False)
    # walls
    rectf(c, x0, top, w, g - top, wall, seed=seed + 4)
    for i in range(int((g - top) // 46)):
        stroke_path(c, [(x0 + 8, top + 40 + i * 46), (x1 - 8, top + 40 + i * 46)], 2.5, wall_dk, amp=0.6,
                    seed=seed + 20 + i)
    # door
    dx = x0 + w * (0.5 if big else 0.3)
    rectf(c, dx - 70, g - 270, 140, 270, hexc("7a3b22"), r=10, seed=seed + 5)
    c.arc(dx + 40, g - 135, 9, 0, 2 * math.pi)
    c.set_source_rgb(*GOLD)
    c.fill()
    # windows (dark; lights are separate layers)
    wins = []
    if big:
        for wx in (x0 + 120, x1 - 300):
            wins.append((wx, top + 90, 180, 200))
            wins.append((wx, top + 470, 180, 220))
    else:
        wins.append((x0 + w * 0.6, top + 170, 210, 200))
    for (wx, wy, ww, wh) in wins:
        rectf(c, wx, wy, ww, wh, hexc("26304f"), seed=seed + 6)
        stroke_path(c, [(wx + ww / 2, wy), (wx + ww / 2, wy + wh)], 5, amp=0.3, seed=seed + 7)
        stroke_path(c, [(wx, wy + wh / 2), (wx + ww, wy + wh / 2)], 5, amp=0.3, seed=seed + 8)
        rectf(c, wx - 14, wy + wh, ww + 28, 22, SNOW, seed=seed + 9)
    # step
    rectf(c, dx - 100, g - 18, 200, 30, hexc("c9cbd3"), seed=seed + 30)
    return wins


WINS = {}


def _street(c):
    _sky(c)
    skyline_static = False
    # ground snow
    c.rectangle(WX0, GROUND_Y, WW, WY0 + WH - GROUND_Y)
    c.set_source(cairo_vgrad(GROUND_Y, 3800, SNOW, hexc("dfe8f5")))
    c.fill()
    # snow drifts / lawn bumps
    for i in range(10):
        x = noise(i, 21) * WW
        shape(c, ellipse_pts(x, GROUND_Y + 40 + noise(i, 22) * 300, 160, 40, 14), hexc("e4ecf7"), lw=3,
              line=SNOW_SH, amp=0.6, seed=40 + i)
    # sidewalk + street
    c.rectangle(WX0, 3150, WW, 120)
    c.set_source_rgb(*hexc("c7d0de"))
    c.fill()
    c.rectangle(WX0, 3270, WW, 600)
    c.set_source_rgb(*hexc("3b3f52"))
    c.fill()
    for i in range(8):
        c.rectangle(i * 340 + 40, 3480, 180, 26)
    c.set_source_rgb(*hexc("e9e3c0"))
    c.fill()
    stroke_path(c, [(WX0, 3150), (WW, 3150)], 4, amp=0.4, seed=60)
    stroke_path(c, [(WX0, 3270), (WW, 3270)], 4, amp=0.4, seed=61)


def street():
    return cached("street", WW, WH, _street, WX0, WY0)


def _gus_house(c):
    x0, x1, top, peak = GUS_HOUSE
    WINS["gus"] = _house(c, x0, x1, top, peak, hexc("9c8a6e"), hexc("82715a"), hexc("4f3a32"), big=False, seed=100)


def _her_house(c):
    x0, x1, top, peak = HER_HOUSE
    WINS["her"] = _house(c, x0, x1, top, peak, hexc("a59cc0"), hexc("8b82a8"), hexc("4a3068"), big=True, seed=200)
    # garage-style porch columns
    for px in (x0 + 380, x0 + 620):
        rectf(c, px - 16, GROUND_Y - 320, 32, 320, hexc("d6d2dc"), seed=230)
    shape(c, [(x0 + 330, GROUND_Y - 320), (x0 + 500, GROUND_Y - 420), (x0 + 670, GROUND_Y - 320)], hexc("4a3068"),
          lw=LW, amp=0.5, seed=231, smooth=False)


def houses():
    a = cached("gus_house", 1300, 1500, _gus_house, 0, 1000)
    b = cached("her_house", 1300, 1800, _her_house, 1200, 650)
    return a, b


def window_glow(ctx, who, amount, col=WARM):
    if amount <= 0:
        return
    houses()
    for (wx, wy, ww, wh) in WINS[who]:
        ctx.rectangle(wx + 3, wy + 3, ww - 6, wh - 6)
        ctx.set_source_rgba(*col, 0.9 * amount)
        ctx.fill()
        stroke_path(ctx, [(wx + ww / 2, wy), (wx + ww / 2, wy + wh)], 5, amp=0.3, seed=7)
        stroke_path(ctx, [(wx, wy + wh / 2), (wx + ww, wy + wh / 2)], 5, amp=0.3, seed=8)


# ------------------------------------------------------------------ lights
def glow(ctx, x, y, r, col, a):
    if a <= 0:
        return
    g = cairo.RadialGradient(x, y, 0, x, y, r)
    g.add_color_stop_rgba(0, *col, a)
    g.add_color_stop_rgba(1, *col, 0)
    ctx.set_source(g)
    ctx.arc(x, y, r, 0, 2 * math.pi)
    ctx.fill()


def bulb_string(ctx, pts, spacing=48, phase=0, size=1.0, seed=0, sag=24, on=1.0, glow_r=60):
    """Wire with coloured bulbs hanging along a polyline. phase 0/1 swaps which bulbs twinkle."""
    wire = []
    for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
        L = math.hypot(x1 - x0, y1 - y0)
        n = max(1, int(L // spacing))
        for i in range(n):
            u = i / n
            wire.append((lerp(x0, x1, u), lerp(y0, y1, u) + math.sin(u * math.pi) * sag * 0))
    wire.append(pts[-1])
    # drooping scallops
    ctx.set_source_rgb(*INK)
    ctx.set_line_width(3)
    for (x0, y0), (x1, y1) in zip(wire, wire[1:]):
        ctx.move_to(x0, y0)
        ctx.curve_to(x0, y0 + sag * 0.6, x1, y1 + sag * 0.6, x1, y1)
    ctx.stroke()
    for i, (x, y) in enumerate(wire):
        col = BULBS[(i + seed) % len(BULBS)]
        tw = 1.0 if (i + phase) % 3 else 0.55
        a = on * tw
        if a > 0.05:
            glow(ctx, x, y + 14 * size, glow_r * size, col, 0.7 * a)
        ctx.save()
        ctx.translate(x, y + 14 * size)
        ctx.scale(size, size)
        ctx.rectangle(-5, -16, 10, 8)
        ctx.set_source_rgb(*hexc("3a3a3a"))
        ctx.fill()
        ctx.move_to(0, -9)
        ctx.curve_to(10, -6, 11, 10, 0, 16)
        ctx.curve_to(-11, 10, -10, -6, 0, -9)
        lit = tuple(lerp(v * 0.35, min(1, v * 1.15 + 0.1), a) for v in col)
        ctx.set_source_rgb(*lit)
        ctx.fill_preserve()
        ctx.set_source_rgb(*INK)
        ctx.set_line_width(2)
        ctx.stroke()
        if a > 0.5:
            ctx.arc(-3, 0, 3, 0, 2 * math.pi)
            ctx.set_source_rgba(1, 1, 1, 0.8)
            ctx.fill()
        ctx.restore()


def star(ctx, x, y, r, col=GOLD, rot=0.0, lw=LW, glow_a=0.0):
    if glow_a:
        glow(ctx, x, y, r * 3.2, (1, 0.9, 0.5), glow_a)
    pts = []
    for j in range(10):
        rr = r if j % 2 == 0 else r * 0.45
        a = j * math.pi / 5 - math.pi / 2 + rot
        pts.append((x + math.cos(a) * rr, y + math.sin(a) * rr))
    shape(ctx, pts, col, lw=lw, amp=0.4, seed=77, smooth=False)


def roof_lines(x0, x1, top, peak):
    mid = (x0 + x1) / 2
    return [
        [(x0 - 50, top + 10), (mid, peak + 6), (x1 + 50, top + 10)],          # roof edge
        [(x0, top + 16), (x1, top + 16)],                                     # eave
    ]


def _her_lights(c, level, phase):
    x0, x1, top, peak = HER_HOUSE
    houses()
    for ln in roof_lines(x0, x1, top, peak):
        bulb_string(c, ln, 56, phase, 1.6, seed=1, sag=34)
    for (wx, wy, ww, wh) in WINS["her"]:
        bulb_string(c, [(wx - 10, wy - 8), (wx + ww + 10, wy - 8)], 46, phase, 1.2, seed=2)
        bulb_string(c, [(wx - 14, wy - 8), (wx - 14, wy + wh + 8)], 50, phase, 1.2, seed=3, sag=0)
        bulb_string(c, [(wx + ww + 14, wy - 8), (wx + ww + 14, wy + wh + 8)], 50, phase, 1.2, seed=4, sag=0)
    bulb_string(c, [(x0 + 30, GROUND_Y - 330), (x1 - 30, GROUND_Y - 330)], 54, phase, 1.3, seed=5)
    star(c, (x0 + x1) / 2, peak - 70, 90 if level >= 2 else 70, GOLD, glow_a=0.8)
    for i in range(5):     # candy canes along the path
        cx_ = x0 + 60 + i * 110
        stroke_path(c, [(cx_, GROUND_Y + 200), (cx_, GROUND_Y + 60), (cx_ + 30, GROUND_Y + 30), (cx_ + 56, GROUND_Y + 60)],
                    22, INK, amp=0.3, seed=7)
        stroke_path(c, [(cx_, GROUND_Y + 200), (cx_, GROUND_Y + 60), (cx_ + 30, GROUND_Y + 30), (cx_ + 56, GROUND_Y + 60)],
                    13, (1, 1, 1), amp=0.3, seed=7)
        for j in range(4):
            c.move_to(cx_ - 6, GROUND_Y + 180 - j * 36)
            c.line_to(cx_ + 6, GROUND_Y + 166 - j * 36)
        c.set_source_rgb(*hexc("d9302c"))
        c.set_line_width(7)
        c.stroke()
        glow(c, cx_, GROUND_Y + 120, 70, (1, 0.6, 0.6), 0.3)
    for i in range(4):     # porch columns wrapped
        px = x0 + 380 + (i % 2) * 240
        if i < 2:
            bulb_string(c, [(px, GROUND_Y - 310), (px, GROUND_Y - 10)], 34, phase, 0.7, seed=6 + i, sag=0)
    if level >= 2:
        for k_ in range(1, 4):
            yy = top + k_ * (GROUND_Y - top) / 4.2
            bulb_string(c, [(x0 + 20, yy), (x1 - 20, yy)], 40, phase + k_, 1.1, seed=8 + k_)
        for k_ in range(1, 4):
            ln = [(lerp(x0 - 40, (x0 + x1) / 2, k_ / 4), lerp(top + 10, peak, k_ / 4) + 60),
                  (lerp(x1 + 40, (x0 + x1) / 2, k_ / 4), lerp(top + 10, peak, k_ / 4) + 60)]
            bulb_string(c, ln, 44, phase + k_, 1.1, seed=12 + k_)
        # icicle lights hanging from the eave
        for i in range(24):
            ix = x0 + 20 + i * (x1 - x0 - 40) / 23
            L = 60 + 50 * noise(i, 3)
            c.move_to(ix, top + 20)
            c.line_to(ix, top + 20 + L)
            c.set_source_rgba(0.85, 0.95, 1.0, 0.9)
            c.set_line_width(7)
            c.stroke()
            glow(c, ix, top + 20 + L, 18, (0.8, 0.95, 1.0), 0.6)


def her_lights(ctx, level=1, phase=0):
    entry = cached(f"her_l{level}_{phase}", 1500, 2300, lambda c: _her_lights(c, level, phase), 1100, 350)
    blit(ctx, entry)


def _gus_lights(c, phase):
    x0, x1, top, peak = GUS_HOUSE
    houses()
    for ln in roof_lines(x0, x1, top, peak):
        bulb_string(c, ln, 56, phase, 1.5, seed=21, sag=32)
    for (wx, wy, ww, wh) in WINS["gus"]:
        bulb_string(c, [(wx - 10, wy - 8), (wx + ww + 10, wy - 8)], 46, phase, 1.2, seed=22)
        bulb_string(c, [(wx - 14, wy - 8), (wx - 14, wy + wh + 8)], 50, phase, 1.2, seed=24, sag=0)
        bulb_string(c, [(wx + ww + 14, wy - 8), (wx + ww + 14, wy + wh + 8)], 50, phase, 1.2, seed=25, sag=0)
    bulb_string(c, [(x0 + 20, GROUND_Y - 300), (x0 + 420, GROUND_Y - 300)], 50, phase, 1.2, seed=23)


def gus_lights(ctx, phase=0):
    entry = cached(f"gus_l1_{phase}", 1400, 1600, lambda c: _gus_lights(c, phase), 0, 1000)
    blit(ctx, entry)


def lone_bulb(ctx, x, y, on=1.0, s=1.0, col=None):
    """Gus's single sad bulb on a short wire."""
    col = col or BULBS[3]
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(s, s)
    stroke_path(ctx, [(-90, -30), (-40, -10), (0, -4)], 4, amp=0.6, seed=31)
    stroke_path(ctx, [(0, -4), (40, -10), (90, -30)], 4, amp=0.6, seed=32)
    if on > 0.05:
        glow(ctx, 0, 22, 70, col, 0.6 * on)
    ctx.rectangle(-7, -12, 14, 12)
    ctx.set_source_rgb(*hexc("3a3a3a"))
    ctx.fill()
    ctx.move_to(0, 0)
    ctx.curve_to(16, 4, 18, 28, 0, 40)
    ctx.curve_to(-18, 28, -16, 4, 0, 0)
    ctx.set_source_rgb(*tuple(lerp(v * 0.35, min(1, v * 1.15 + 0.1), on) for v in col))
    ctx.fill_preserve()
    ctx.set_source_rgb(*INK)
    ctx.set_line_width(3)
    ctx.stroke()
    ctx.restore()


def house_bloom(ctx, who, amount, T=0.0, col=WARM):
    """Big warm halo over a lit house."""
    if amount <= 0:
        return
    x0, x1, top, peak = HER_HOUSE if who == "her" else GUS_HOUSE
    cx, cy = (x0 + x1) / 2, (top + GROUND_Y) / 2 - 150
    ctx.save()
    ctx.set_operator(cairo.OPERATOR_ADD)
    glow(ctx, cx, cy, 1200, col, 0.3 * amount)
    ctx.restore()


def sun_house(ctx, amount, T):
    """Gus's house plugged into the power plant: blinding."""
    if amount <= 0:
        return
    x0, x1, top, peak = GUS_HOUSE
    cx, cy = (x0 + x1) / 2, (top + GROUND_Y) / 2 - 150
    ctx.save()
    ctx.set_operator(cairo.OPERATOR_ADD)
    for i in range(16):
        a = i * math.pi * 2 / 16 + T * 0.5
        ctx.move_to(cx, cy)
        ctx.line_to(cx + math.cos(a - 0.07) * 4000, cy + math.sin(a - 0.07) * 4000)
        ctx.line_to(cx + math.cos(a + 0.07) * 4000, cy + math.sin(a + 0.07) * 4000)
        ctx.close_path()
    ctx.set_source_rgba(1, 0.92, 0.6, 0.35 * amount)
    ctx.fill()
    glow(ctx, cx, cy, 1700, (1, 0.95, 0.75), 0.9 * amount)
    ctx.restore()


# ------------------------------------------------------------------ props
def trophy(ctx, x, y, s=1.0, shine=0.0, label="BEST LIGHTS", podium=True):
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(s, s)
    if podium:
        rectf(ctx, -120, -110, 240, 110, hexc("7d4aa6"), seed=300)
        text(ctx, "1", 0, -55, 70, GOLD, outline=8, seed=301)
    else:
        ctx.translate(0, 110)
    # cup
    shape(ctx, rect_pts(-60, -160, 120, 50, 8), hexc("5b3a1a"), lw=LW, amp=0.4, seed=302)
    shape(ctx, [(-24, -160), (24, -160), (16, -230), (-16, -230)], GOLD, lw=LW, amp=0.4, seed=303, smooth=False)
    for sx in (-1, 1):
        ctx.arc(sx * 82, -330, 38, 0, 2 * math.pi)
        ctx.set_source_rgb(*INK)
        ctx.set_line_width(18)
        ctx.stroke()
        ctx.arc(sx * 82, -330, 38, 0, 2 * math.pi)
        ctx.set_source_rgb(*GOLD)
        ctx.set_line_width(9)
        ctx.stroke()
    shape(ctx, [(-90, -400), (90, -400), (70, -300), (30, -240), (-30, -240), (-70, -300)], GOLD, lw=LW, amp=0.4,
          seed=304)
    stroke_path(ctx, [(-50, -380), (-40, -300)], 7, (1, 1, 1, 0.7), amp=0.3, seed=305)
    shape(ctx, rect_pts(-60, -205, 120, 34, 4), hexc("f6e6a8"), lw=3, amp=0.3, seed=306)
    text(ctx, label, 0, -188, 17, INK, font="Fredoka", seed=307)
    if shine:
        star(ctx, 50, -380, 26 * shine, (1, 1, 1), rot=STATE["t"] * 3, lw=3)
    ctx.restore()


def lawn_sign(ctx, x, y, s=1.0):
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(s, s)
    stroke_path(ctx, [(0, 0), (0, -200)], 16, hexc("6a3d1f"), amp=0.4, seed=310)
    shape(ctx, rect_pts(-250, -420, 500, 230, 14), hexc("fbf6ea"), lw=LW, amp=0.5, seed=311)
    text(ctx, "BEST LIGHTS", 0, -365, 62, hexc("d9302c"), outline=7, seed=312)
    text(ctx, "ON THE BLOCK", 0, -300, 48, hexc("2f8a4a"), outline=6, seed=313)
    text(ctx, "JUDGING TONIGHT!", 0, -240, 30, INK, font="Fredoka", seed=314)
    ctx.restore()


def inflatable_santa(ctx, x, y, s=1.0, inflate=1.0, sag=0.0):
    """Giant blow-up Santa. inflate 0..1 grows it; sag 0..1 deflates it into a puddle."""
    if inflate <= 0.01:
        shape(ctx, ellipse_pts(x, y - 10, 200 * s, 30 * s, 14), hexc("d9302c"), lw=LW, amp=0.6, seed=320)
        return
    ctx.save()
    ctx.translate(x, y)
    sy = s * inflate * (1 - 0.9 * sag)
    sx_ = s * (0.6 + 0.4 * inflate) * (1 + 0.5 * sag)
    ctx.scale(sx_, sy)
    R = hexc("d9302c")
    shape(ctx, ellipse_pts(0, -420, 330, 420, 20), R, lw=LW / max(0.3, sy), amp=0.6, seed=321)      # body
    shape(ctx, rect_pts(-330, -480, 660, 70, 20), hexc("2a2a2a"), lw=LW / max(0.3, sy), amp=0.6, seed=322)
    shape(ctx, rect_pts(-60, -495, 120, 100, 10), GOLD, lw=LW / max(0.3, sy), amp=0.6, seed=323)
    shape(ctx, ellipse_pts(0, -1000, 230, 230, 20), hexc("f7d1aa"), lw=LW / max(0.3, sy), amp=0.6, seed=324)
    shape(ctx, [(-230, -980), (-160, -820), (0, -760), (160, -820), (230, -980), (120, -900), (0, -880), (-120, -900)],
          (1, 1, 1), lw=LW / max(0.3, sy), amp=0.6, seed=325)                                     # beard
    shape(ctx, [(-230, -1080), (-120, -1300), (120, -1380), (260, -1260), (230, -1080)], R, lw=LW / max(0.3, sy),
          amp=0.6, seed=326)
    shape(ctx, rect_pts(-250, -1120, 500, 70, 30), (1, 1, 1), lw=LW / max(0.3, sy), amp=0.6, seed=327)
    shape(ctx, ellipse_pts(280, -1260, 50, 50, 12), (1, 1, 1), lw=LW / max(0.3, sy), amp=0.6, seed=328)
    for ex in (-70, 70):
        ctx.arc(ex, -1030, 20, 0, 2 * math.pi)
        ctx.set_source_rgb(*INK)
        ctx.fill()
    shape(ctx, ellipse_pts(0, -980, 34, 28, 12), hexc("ef9a92"), lw=LW / max(0.3, sy), amp=0.6, seed=329)
    ctx.restore()


def generator(ctx, x, y, s=1.0, run=0.0, T=0.0):
    ctx.save()
    ctx.translate(x + snoise(T * 40, 3) * 4 * run, y)
    ctx.scale(s, s)
    shape(ctx, rect_pts(-150, -200, 300, 200, 16), hexc("e6b422"), lw=LW, amp=0.5, seed=340)
    shape(ctx, rect_pts(-110, -160, 220, 80, 8), hexc("3a3a3a"), lw=4, amp=0.3, seed=341)
    text(ctx, "GENERATOR", 0, -120, 30, hexc("e6b422"), seed=342)
    for i in range(4):
        stroke_path(ctx, [(-100 + i * 60, -60), (-70 + i * 60, -60)], 6, amp=0.3, seed=343 + i)
    if run:
        for j in range(3):
            ph = (T * 3 + j / 3) % 1
            ctx.arc(160 + ph * 60, -200 - ph * 200, 20 + ph * 40, 0, 2 * math.pi)
            ctx.set_source_rgba(0.6, 0.6, 0.65, 0.6 * (1 - ph) * run)
            ctx.fill()
    ctx.restore()


def spool(ctx, x, y, s=1.0, rot=0.0):
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(s, s)
    ctx.rotate(rot)
    shape(ctx, ellipse_pts(0, 0, 90, 90, 16), hexc("e2731c"), lw=LW, amp=0.4, seed=350)
    for r in (70, 50, 30):
        ctx.arc(0, 0, r, 0, 2 * math.pi)
        ctx.set_source_rgb(*hexc("b85810"))
        ctx.set_line_width(4)
        ctx.stroke()
    stroke_path(ctx, [(-80, 0), (80, 0)], 8, amp=0.3, seed=351)
    ctx.restore()


def plug(ctx, x, y, s=1.0, rot=0.0):
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(rot)
    ctx.scale(s, s)
    shape(ctx, rect_pts(-40, -50, 80, 100, 14), hexc("e2731c"), lw=LW, amp=0.4, seed=355)
    for sx in (-16, 16):
        shape(ctx, rect_pts(sx - 7, -100, 14, 54, 2), hexc("c9ccd4"), lw=3, amp=0.2, seed=356)
    ctx.restore()


def big_lever(ctx, x, y, s=1.0, down=0.0, label="MAX"):
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(s, s)
    shape(ctx, rect_pts(-110, -260, 220, 300, 18), hexc("8a8f9c"), lw=LW, amp=0.4, seed=360)
    text(ctx, "OFF", -40, 10, 30, INK, font="Fredoka", seed=361)
    text(ctx, label, 0, -220, 40, hexc("d9302c"), outline=5, seed=362)
    ang = lerp(-0.9, 0.9, down)
    ctx.save()
    ctx.translate(0, -100)
    ctx.rotate(ang)
    shape(ctx, rect_pts(-12, -230, 24, 230, 8), hexc("c9ccd4"), lw=LW, amp=0.3, seed=363)
    shape(ctx, ellipse_pts(0, -240, 40, 40, 12), hexc("d9302c"), lw=LW, amp=0.3, seed=364)
    ctx.restore()
    ctx.restore()


def mailbox(ctx, x, y, s=1.0, flag=0.0, open_=0.0):
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(s, s)
    stroke_path(ctx, [(0, 0), (0, -260)], 22, hexc("6a3d1f"), amp=0.4, seed=370)
    shape(ctx, [(-110, -260), (110, -260), (110, -390), (60, -440), (-60, -440), (-110, -390)], hexc("3a6fd8"),
          lw=LW, amp=0.4, seed=371)
    shape(ctx, [(-110, -260), (-110, -390), (-60, -440), (-60, -440 + 180 * open_), (-110, -260)], hexc("2a55b0"),
          lw=LW, amp=0.4, seed=372, smooth=False)
    ctx.save()
    ctx.translate(110, -340)
    ctx.rotate(-flag * 1.5)
    shape(ctx, rect_pts(0, -12, 90, 24, 4), hexc("d9302c"), lw=4, amp=0.3, seed=373)
    ctx.restore()
    shape(ctx, rect_pts(-80, -310, 160, 40, 6), (1, 1, 1), lw=3, amp=0.3, seed=374)
    text(ctx, "GUS", 0, -290, 28, INK, font="Fredoka", seed=375)
    ctx.restore()


def bill_roll(ctx, x, y, length, s=1.0, amount="$999,999.99"):
    """Electric bill unrolling down the street (to the right)."""
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(s, s)
    shape(ctx, [(0, -60), (length, -40), (length, 40), (0, 60)], (1, 1, 1), lw=LW, amp=0.5, seed=380, smooth=False)
    for i in range(int(length // 90)):
        stroke_path(ctx, [(30 + i * 90, -24), (80 + i * 90, -22)], 4, (0.6, 0.6, 0.65), amp=0.3, seed=381 + i % 9)
        stroke_path(ctx, [(30 + i * 90, 18), (70 + i * 90, 18)], 4, (0.6, 0.6, 0.65), amp=0.3, seed=391 + i % 9)
    shape(ctx, ellipse_pts(length, 0, 40, 60, 14), (0.95, 0.95, 0.95), lw=LW, amp=0.4, seed=400)
    ctx.restore()


def candle(ctx, x, y, s=1.0, T=0.0, seed=0):
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(s, s)
    glow(ctx, 0, -110, 130, (1, 0.8, 0.4), 0.45)
    shape(ctx, rect_pts(-16, -90, 32, 110, 6), (1, 0.97, 0.9), lw=4, amp=0.3, seed=410 + seed)
    f = 1 + 0.15 * math.sin(T * 23 + seed)
    shape(ctx, [(0, -150 * f), (14, -112), (0, -96), (-14, -112)], hexc("ffb72b"), lw=3, amp=0.5, seed=411 + seed)
    ctx.restore()


def scissors(ctx, x, y, s=1.0, open_=0.5, rot=0.0):
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(rot)
    ctx.scale(s, s)
    for sgn in (-1, 1):
        ctx.save()
        ctx.rotate(sgn * open_ * 0.5)
        shape(ctx, [(0, -10), (220, -6), (230, 4), (0, 10)], hexc("d4d8df"), lw=LW, amp=0.3, seed=420, smooth=False)
        shape(ctx, ellipse_pts(-70, sgn * 40, 50, 36, 12), None, lw=18, line=hexc("d9302c"), amp=0.3, seed=421)
        ctx.restore()
    ctx.restore()


def power_plant(ctx, T, spark=0.0):
    """Separate little set: cooling tower + a huge wall socket."""
    ctx.rectangle(-2000, -3000, 6000, 8000)
    ctx.set_source(cairo_vgrad(-600, 2300, SKY_TOP, SKY_BOT))
    ctx.fill()
    skyline(ctx, 1.0, T)
    ctx.rectangle(-2000, GROUND_Y, 6000, 3000)
    ctx.set_source_rgb(*SNOW)
    ctx.fill()
    shape(ctx, [(200, GROUND_Y), (300, 1500), (260, 1000), (900, 1000), (860, 1500), (960, GROUND_Y)],
          hexc("9aa0ae"), lw=LW, amp=0.6, seed=430)
    for i in range(4):
        ph = (T * 0.4 + i / 4) % 1
        ctx.arc(580 + snoise(i, 2) * 100, 980 - ph * 700, 140 + ph * 160, 0, 2 * math.pi)
        ctx.set_source_rgba(0.85, 0.87, 0.92, 0.7 * (1 - ph))
        ctx.fill()
    rectf(ctx, 900, 1400, 1100, 900, hexc("b9bcc6"), seed=431)
    rectf(ctx, 1150, 1550, 600, 420, hexc("f1ead8"), seed=432)
    text(ctx, "POWER PLANT", 1450, 1640, 70, hexc("d9302c"), outline=7, seed=433)
    text(ctx, "DANGER: HIGH VOLTAGE", 1450, 1730, 34, INK, font="Fredoka", seed=434)
    # giant socket
    shape(ctx, rect_pts(1280, 1990, 340, 270, 30), (1, 1, 1), lw=LW, amp=0.4, seed=435)
    for sx in (1390, 1510):
        shape(ctx, rect_pts(sx - 14, 2060, 28, 90, 4), INK, lw=0, amp=0.2, seed=436)
    shape(ctx, ellipse_pts(1450, 2200, 22, 26, 10), INK, lw=0, amp=0.2, seed=437)
    for i in range(4):     # high-voltage zigzag
        x = 1000 + i * 260
        stroke_path(ctx, [(x, 1420), (x + 30, 1360), (x - 10, 1340), (x + 20, 1280)], 7, GOLD, amp=0.5, seed=438 + i)
