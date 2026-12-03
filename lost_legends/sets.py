"""Hand-painted environments for EPISODE 002. Static layers are painted once into cached
surfaces (with brush texture); animated elements are drawn live in film.py."""
import math
import random
import cairo
from ink import (INK, STATE, hexc, noise, snoise, shape, stroke_path, ellipse_pts, rect_pts, spline, poly, jit,
                 vgrad, text, glow, brush_fill, hatch, lerp, clamp, flame)

# muted palette
NIGHT = hexc("1b2433")
DUSK = hexc("2e3a4d")
FOG = (0.70, 0.73, 0.76)
STONE = hexc("6d6962")
STONE_DK = hexc("47443f")
PLASTER = hexc("b7a88c")
PLASTER_DK = hexc("8f826a")
TIMBER = hexc("3b2a1e")
ROOF = hexc("3c3a3d")
ROOF2 = hexc("4a3a2c")
WOOD = hexc("6b4a30")
WOOD_DK = hexc("4a3220")
GOLD = hexc("c9a24f")
PARCH = hexc("d8c49a")
PARCH_DK = hexc("b89f6e")

_CACHE = {}


def cached(name, w, h, scale, painter):
    """Paint once at `scale` px per world unit; returns (surface, scale)."""
    key = (name, w, h, scale)
    if key not in _CACHE:
        surf = cairo.ImageSurface(cairo.FORMAT_ARGB32, int(w * scale), int(h * scale))
        c = cairo.Context(surf)
        c.scale(scale, scale)
        saved = STATE["boil"]
        STATE["boil"] = 0
        painter(c)
        STATE["boil"] = saved
        surf.flush()
        _CACHE[key] = (surf, scale)
    return _CACHE[key]


def blit(ctx, entry, x=0, y=0, alpha=1.0):
    surf, sc = entry
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(1 / sc, 1 / sc)
    ctx.set_source_surface(surf, 0, 0)
    ctx.get_source().set_filter(cairo.FILTER_GOOD)
    ctx.paint_with_alpha(alpha)
    ctx.restore()


def pfill(ctx, pts, color, seed=0, lw=5.0, strength=0.10, angle=0.4, smooth=True, amp=1.6, scale=1.0):
    """Painted fill: flat colour + brush streaks, then ink outline."""
    p = jit(pts, amp, seed) if amp else pts
    draw = (lambda: spline(ctx, p)) if smooth else (lambda: poly(ctx, p))
    brush_fill(ctx, draw, color, seed=seed, strength=strength, angle=angle, scale=scale)
    if lw:
        draw()
        ctx.set_source_rgb(*INK)
        ctx.set_line_width(lw)
        ctx.set_line_join(cairo.LINE_JOIN_ROUND)
        ctx.stroke()


def rnd(seed):
    return random.Random(seed)


# ------------------------------------------------------------------ building blocks
def mountain_range(ctx, y_base, height, x0, x1, seed, color, snow=False, lw=5):
    r = rnd(seed)
    pts = [(x0, y_base + 400)]
    x = x0
    while x < x1:
        pk = y_base - height * (0.45 + 0.55 * r.random())
        pts.append((x, y_base - height * 0.25 * r.random()))
        pts.append((x + 90 + r.random() * 120, pk))
        x += 220 + r.random() * 260
    pts.append((x1, y_base))
    pts.append((x1, y_base + 400))
    pfill(ctx, pts, color, seed=seed, lw=lw, smooth=False, amp=3, strength=0.07, angle=1.1)
    # rock hatching on the shadow sides
    for i in range(1, len(pts) - 3, 2):
        a, b = pts[i], pts[i + 1]
        for k in range(6):
            u = k / 6
            sx, sy = lerp(b[0], a[0], u * 0.6), lerp(b[1], a[1], u * 0.6)
            stroke_path(ctx, [(sx, sy + 10), (sx + 30 + 20 * u, sy + 90 + 40 * u)], 2.2, (0.04, 0.04, 0.06, 0.35),
                        amp=1, seed=seed + i * 10 + k)
        if snow:
            pk = pts[i + 1]
            shape(ctx, [(pk[0] - 50, pk[1] + 55), (pk[0], pk[1]), (pk[0] + 45, pk[1] + 50), (pk[0] + 15, pk[1] + 38),
                        (pk[0] - 10, pk[1] + 60)], hexc("c9ccd0"), lw=3, smooth=False, amp=1.5, seed=seed + i)


def pine(ctx, x, y, h, color=hexc("232b26"), seed=0, lw=3):
    w = h * 0.36
    pts = [(x, y - h)]
    for k in range(4):
        yy = y - h + (k + 1) * h / 4.4
        ww = w * (0.35 + 0.65 * (k + 1) / 4)
        pts.append((x + ww, yy))
        pts.append((x + ww * 0.4, yy - h * 0.04))
    pts.append((x + 4, y))
    pts.append((x - 4, y))
    left = []
    for px, py in reversed(pts[1:-2]):
        left.append((2 * x - px, py))
    shape(ctx, pts[:-2] + [(x + 4, y), (x - 4, y)] + left, color, lw=lw, smooth=False, amp=1, seed=seed)


def house(ctx, x, yb, w, h, roof_h, seed, wall=PLASTER, roof=ROOF, lw=5, door=True, windows_lit=False,
          chimney=True, detail=1.0):
    """Medieval timber-framed house, front facade, base at (x..x+w, yb)."""
    r = rnd(seed)
    # stone ground floor + overhanging timber upper floor
    gh = h * 0.45
    pfill(ctx, rect_pts(x, yb - gh, w, gh), STONE, seed=seed, lw=lw, smooth=False, amp=1.2, strength=0.22)
    if detail > 0.5:
        for row in range(int(gh / 34)):
            for col in range(int(w / 60) + 1):
                bx = x + col * 60 + (30 if row % 2 else 0)
                by = yb - gh + row * 34 + 4
                if bx + 50 < x + w:
                    stroke_path(ctx, [(bx, by + 30), (bx + 54, by + 30)], 1.6, (0.05, 0.05, 0.05, 0.35), amp=1,
                                seed=seed + row * 7 + col)
    ov = w * 0.05
    ux0, ux1, uy0, uy1 = x - ov, x + w + ov, yb - h, yb - gh
    pfill(ctx, rect_pts(ux0, uy0, ux1 - ux0, uy1 - uy0), wall, seed=seed + 1, lw=lw, smooth=False, amp=1.2,
          strength=0.18)
    # timber frame
    tw = max(5, w * 0.03)
    for xx in (ux0 + tw / 2, ux0 + (ux1 - ux0) / 3, ux0 + 2 * (ux1 - ux0) / 3, ux1 - tw / 2):
        stroke_path(ctx, [(xx, uy0), (xx, uy1)], tw, TIMBER, amp=1.2, seed=seed + int(xx))
    stroke_path(ctx, [(ux0, uy0 + (uy1 - uy0) / 2), (ux1, uy0 + (uy1 - uy0) / 2)], tw, TIMBER, amp=1.2, seed=seed + 2)
    stroke_path(ctx, [(ux0, uy1), (ux1, uy1)], tw * 1.4, TIMBER, amp=1, seed=seed + 3)
    third = (ux1 - ux0) / 3
    for k in range(3):
        if r.random() < 0.7:
            a = ux0 + k * third
            stroke_path(ctx, [(a, uy1), (a + third, uy0 + (uy1 - uy0) / 2)], tw * 0.8, TIMBER, amp=1, seed=seed + 4 + k)
    # roof
    rp = [(ux0 - w * 0.08, uy0 + 4), (x + w / 2 + (r.random() - 0.5) * 12, uy0 - roof_h), (ux1 + w * 0.08, uy0 + 4)]
    pfill(ctx, rp, roof, seed=seed + 5, lw=lw, smooth=False, amp=1.6, strength=0.25, angle=-0.6)
    if detail > 0.5:
        for k in range(1, 6):
            u = k / 6
            stroke_path(ctx, [(lerp(rp[0][0], rp[1][0], u), lerp(rp[0][1], rp[1][1], u)),
                              (lerp(rp[2][0], rp[1][0], u), lerp(rp[2][1], rp[1][1], u))], 1.8,
                        (0.02, 0.02, 0.03, 0.45), amp=1.5, seed=seed + 10 + k)
    if chimney and r.random() < 0.8:
        cx = x + w * (0.25 + 0.5 * r.random())
        top = uy0 - roof_h * 0.75 - 30
        pfill(ctx, rect_pts(cx, top, w * 0.09, roof_h * 0.6), STONE_DK, seed=seed + 6, lw=lw * 0.8, smooth=False)
    # windows (dark — nobody home)
    nwin = 2 if w > 160 else 1
    for k in range(nwin):
        wx = ux0 + (k + 0.5) * (ux1 - ux0) / nwin - w * 0.08
        wy = uy0 + (uy1 - uy0) * 0.22
        ww, wh = w * 0.16, (uy1 - uy0) * 0.42
        col = hexc("e0a54a") if windows_lit else hexc("141a24")
        shape(ctx, rect_pts(wx, wy, ww, wh, 3), col, lw=lw * 0.8, smooth=False, amp=1, seed=seed + 20 + k)
        stroke_path(ctx, [(wx + ww / 2, wy), (wx + ww / 2, wy + wh)], 2.5, TIMBER, amp=0.6, seed=seed + 22 + k)
        stroke_path(ctx, [(wx, wy + wh / 2), (wx + ww, wy + wh / 2)], 2.5, TIMBER, amp=0.6, seed=seed + 24 + k)
        shape(ctx, rect_pts(wx - ww * 0.45, wy, ww * 0.42, wh), WOOD_DK, lw=lw * 0.6, smooth=False, amp=1,
              seed=seed + 26 + k)
    if door:
        dw, dh = w * 0.22, gh * 0.78
        dx = x + w * (0.15 + 0.5 * r.random())
        shape(ctx, [(dx, yb), (dx, yb - dh * 0.8), (dx + dw / 2, yb - dh), (dx + dw, yb - dh * 0.8), (dx + dw, yb)],
              WOOD_DK, lw=lw * 0.9, smooth=True, amp=1, seed=seed + 30)
        for k in range(1, 3):
            stroke_path(ctx, [(dx + dw * k / 3, yb - dh * 0.85), (dx + dw * k / 3, yb)], 2, (0, 0, 0, 0.5), amp=0.6,
                        seed=seed + 31 + k)
    return (x, yb, w, h)


# ------------------------------------------------------------------ SET: aerial valley
def paint_valley(c):
    W_, H_ = 1400, 2500
    c.set_source(vgrad(0, 1300, [(0, hexc("141c2a")), (0.55, hexc("37445a")), (0.82, hexc("8a7d63")),
                                 (1, hexc("a99260"))]))
    c.paint()
    glow(c, 980, 1080, 700, (0.85, 0.68, 0.38), 0.35)
    mountain_range(c, 1150, 520, -200, 1700, 11, hexc("4a5568"), snow=True, lw=4)
    mountain_range(c, 1350, 430, -300, 1800, 12, hexc("3a4352"), snow=True, lw=5)
    mountain_range(c, 1650, 380, -300, 1800, 13, hexc("2f3631"), lw=5)
    r = rnd(5)
    for i in range(140):
        x = r.random() * 1500 - 50
        y = 1500 + r.random() * 380
        if abs(x - 700) < 330 and y > 1600:
            continue
        pine(c, x, y, 50 + r.random() * 60, hexc("1e2621"), seed=i, lw=2.5)
    # plateau
    pfill(c, [(240, 1950), (380, 1740), (700, 1680), (1020, 1730), (1200, 1960), (1300, 2600), (100, 2600)],
          hexc("4d4a3a"), seed=14, lw=5, strength=0.25)
    # village: houses arranged around a church, back to front
    spots = []
    for i in range(34):
        a = r.random() * 2 * math.pi
        rr = 60 + r.random() * 330
        spots.append((700 + math.cos(a) * rr * 1.15, 1870 + math.sin(a) * rr * 0.36))
    spots.sort(key=lambda p: p[1])
    church_drawn = False
    for i, (hx, hy) in enumerate(spots):
        if not church_drawn and hy > 1860:
            church(c, 650, 1880, 0.55)
            church_drawn = True
        sc = 0.32 + (hy - 1740) / 600
        house(c, hx - 60 * sc, hy, 140 * sc, 150 * sc, 100 * sc, seed=100 + i,
              roof=ROOF if i % 3 else ROOF2, lw=3, detail=0.3)
    # village wall
    stroke_path(c, [(280, 2010), (460, 2080), (700, 2100), (950, 2080), (1130, 2000)], 12, STONE_DK, seed=15)
    stroke_path(c, [(280, 2010), (460, 2080), (700, 2100), (950, 2080), (1130, 2000)], 3, seed=16)
    # road winding out of the village into the fog
    stroke_path(c, [(700, 2100), (640, 2250), (760, 2400), (700, 2550)], 30, hexc("6b6250"), seed=17)


def church(c, x, yb, s):
    c.save()
    c.translate(x, yb)
    c.scale(s, s)
    pfill(c, rect_pts(-120, -260, 240, 260), STONE, seed=200, lw=5, smooth=False, amp=1)
    pfill(c, [(-140, -255), (0, -380), (140, -255)], ROOF, seed=201, lw=5, smooth=False)
    pfill(c, rect_pts(80, -520, 90, 520), STONE, seed=202, lw=5, smooth=False, amp=1)
    pfill(c, [(70, -515), (125, -760), (180, -515)], ROOF, seed=203, lw=5, smooth=False)
    shape(c, [(108, -430), (108, -470), (125, -490), (142, -470), (142, -430)], hexc("141a24"), lw=4, seed=204)
    stroke_path(c, [(125, -760), (125, -820)], 5, seed=205)
    stroke_path(c, [(105, -800), (145, -800)], 5, seed=206)
    c.restore()


# ------------------------------------------------------------------ SET: empty street (perspective)
def paint_street(c):
    """Eye-level street receding to a vanishing point. 1400 x 2200."""
    c.set_source(vgrad(0, 1300, [(0, hexc("1c2534")), (0.6, hexc("4c5668")), (1, hexc("9a9077"))]))
    c.paint()
    mountain_range(c, 900, 420, -300, 1800, 21, hexc("566173"), snow=True, lw=4)
    VP = (700, 1060)
    # cobbled road trapezoid
    road = [(VP[0] - 40, VP[1]), (VP[0] + 40, VP[1]), (1500, 2250), (-100, 2250)]
    pfill(c, road, hexc("5d574c"), seed=22, lw=0, smooth=False, amp=0, strength=0.25)
    for k in range(26):
        u = (k / 26) ** 1.8
        y = lerp(VP[1], 2250, u)
        hw = lerp(40, 800, u)
        stroke_path(c, [(VP[0] - hw, y), (VP[0] + hw, y)], 1.5 + 3 * u, (0.05, 0.04, 0.04, 0.45), amp=2, seed=300 + k)
        n = int(4 + 22 * u)
        for j in range(n):
            xx = VP[0] - hw + (j + (k % 2) * 0.5) * 2 * hw / n
            stroke_path(c, [(xx, y), (xx + 2, y + 10 + 50 * u)], 1.2 + 2 * u, (0.05, 0.04, 0.04, 0.35), amp=1,
                        seed=400 + k * 40 + j)
    # rows of houses on both sides, far to near
    for side in (-1, 1):
        for i in range(6, -1, -1):
            u = (i / 6) ** 1.6
            depth_scale = lerp(0.18, 1.25, u)
            yb = lerp(VP[1] + 30, 2050, u)
            xin = VP[0] + side * lerp(60, 420, u)
            w = 330 * depth_scale
            x = xin if side > 0 else xin - w
            house(c, x, yb, w, 520 * depth_scale, 260 * depth_scale, seed=500 + i * 13 + (side > 0) * 7,
                  roof=ROOF if (i + side) % 2 else ROOF2, lw=2 + 4 * depth_scale, detail=depth_scale)
    # well in the square + abandoned cart
    pfill(c, [(560, 1500), (840, 1500), (830, 1580), (570, 1580)], STONE, seed=23, lw=5, smooth=False)


def paint_village_row(c):
    """Side-on street of facades for tracking shots. 3600 x 2000, ground at y=1600."""
    c.set_source(vgrad(0, 1400, [(0, hexc("1a2332")), (0.55, hexc("465163")), (1, hexc("8f876f"))]))
    c.paint()
    mountain_range(c, 900, 500, -300, 3900, 31, hexc("525d70"), snow=True, lw=4)
    mountain_range(c, 1100, 300, -300, 3900, 32, hexc("3d4553"), lw=4)
    x = -120
    i = 0
    r = rnd(33)
    while x < 3700:
        w = 300 + r.random() * 160
        h = 640 + r.random() * 220
        house(c, x, 1600, w, h, 260 + r.random() * 120, seed=700 + i, roof=ROOF if i % 2 else ROOF2, lw=5)
        x += w + 30 + r.random() * 60
        i += 1
    c.set_source_rgb(*hexc("4f4a40"))
    c.rectangle(-200, 1600, 4000, 500)
    c.fill()
    for k in range(4):
        y = 1610 + k * 70 + k * k * 10
        for j in range(60):
            xx = j * 70 + (k % 2) * 35 + snoise(j, k) * 8
            shape(c, ellipse_pts(xx, y + 18, 30 + 4 * k, 12 + 4 * k, 8, wob=0.15, seed=j + k * 60), hexc("5c564a"),
                  lw=2.5, seed=800 + j + k * 60, amp=1)


# ------------------------------------------------------------------ SET: cottage interior
def paint_cottage(c):
    """1400 x 2200. Fireplace left, table right-centre, window, clock on wall. Floor at y=1700."""
    pfill(c, rect_pts(-50, -50, 1500, 1800), hexc("4b4337"), seed=40, lw=0, smooth=False, amp=0, strength=0.3)
    # stone wall blocks
    r = rnd(41)
    for row in range(26):
        y = row * 66
        off = (row % 2) * 60
        for col in range(14):
            xx = col * 120 - off + r.random() * 10
            shape(c, rect_pts(xx + 4, y + 4, 110, 58, 10), (0.40 + 0.06 * r.random(), 0.33 + 0.05 * r.random(),
                                                             0.27, 1), lw=2.5, smooth=True, amp=1.5, seed=900 + row * 20 + col)
    # beams
    for bx in (60, 700, 1340):
        pfill(c, rect_pts(bx - 30, -50, 60, 1760), WOOD_DK, seed=42 + bx, lw=5, smooth=False, amp=1)
    pfill(c, rect_pts(-50, 120, 1500, 70), WOOD_DK, seed=43, lw=5, smooth=False, amp=1)
    # window (cold blue dawn)
    shape(c, rect_pts(820, 420, 360, 440, 6), hexc("6f88a6"), lw=7, smooth=False, amp=1, seed=44)
    glow(c, 1000, 640, 300, (0.55, 0.65, 0.8), 0.35)
    stroke_path(c, [(1000, 420), (1000, 860)], 10, TIMBER, amp=0.8, seed=45)
    stroke_path(c, [(820, 640), (1180, 640)], 10, TIMBER, amp=0.8, seed=46)
    # fireplace (stone arch)
    pfill(c, [(60, 1700), (60, 820), (620, 820), (620, 1700)], hexc("5c564d"), seed=47, lw=6, smooth=False, amp=1.5)
    pfill(c, rect_pts(20, 760, 640, 80, 6), WOOD, seed=48, lw=6, smooth=False, amp=1)
    pfill(c, [(150, 1700), (150, 1180), (340, 1030), (530, 1180), (530, 1700)], hexc("120d0b"), seed=49, lw=6,
          smooth=True, amp=1)
    # floor
    pfill(c, rect_pts(-50, 1700, 1500, 600), hexc("3e2d20"), seed=50, lw=5, smooth=False, amp=1, strength=0.3)
    for k in range(9):
        stroke_path(c, [(-50, 1700 + k * k * 9 + k * 30), (1450, 1700 + k * k * 9 + k * 30)], 2.5,
                    (0.05, 0.03, 0.02, 0.6), amp=1.5, seed=51 + k)


def table_with_meal(c, x, y, s=1.0):
    """Table top seen from the front/above. (x, y) = centre of table top."""
    c.save()
    c.translate(x, y)
    c.scale(s, s)
    pfill(c, [(-420, -60), (420, -60), (470, 70), (-470, 70)], WOOD, seed=60, lw=6, smooth=False, amp=1.2,
          strength=0.3, angle=0.05)
    pfill(c, rect_pts(-470, 70, 940, 40), WOOD_DK, seed=61, lw=5, smooth=False, amp=1)
    for lx in (-420, 400):
        pfill(c, rect_pts(lx, 110, 40, 380), WOOD_DK, seed=62 + lx, lw=5, smooth=False, amp=1)
    for k in range(4):
        stroke_path(c, [(-440 + k * 10, -30 + k * 28), (440 - k * 10, -30 + k * 28)], 1.6, (0.1, 0.05, 0.02, 0.5),
                    amp=1.5, seed=64 + k)
    # bowls of stew, bread, cups, spoon left in the bowl
    for i, bx in enumerate((-250, 60)):
        shape(c, ellipse_pts(bx, 0, 105, 34, 16), hexc("8c7a62"), lw=5, seed=70 + i)
        shape(c, ellipse_pts(bx, -6, 88, 24, 16), hexc("6e4524"), lw=3, seed=72 + i)
        for k in range(5):
            shape(c, ellipse_pts(bx - 50 + k * 24, -8 + (k % 2) * 6, 10, 5, 8), hexc("c38a46"), lw=1.5, seed=74 + k)
    stroke_path(c, [(60, -10), (150, -60)], 8, hexc("9c9a95"), seed=80)
    shape(c, ellipse_pts(250, 20, 90, 40, 14, rot=-0.15, wob=0.05, seed=3), hexc("a9783e"), lw=5, seed=81)
    for k in range(3):
        stroke_path(c, [(200 + k * 35, 0), (220 + k * 35, 35)], 3, (0.3, 0.18, 0.05, 0.8), seed=82 + k)
    shape(c, [(-430, -40), (-370, -40), (-376, 30), (-424, 30)], hexc("7a6a58"), lw=4, seed=85, smooth=False)
    c.restore()


def rocking_chair(c, x, y, s, ang):
    c.save()
    c.translate(x, y)
    c.rotate(ang)
    c.scale(s, s)
    rk = [(-170, -10), (-90, 14), (0, 20), (90, 14), (170, -10)]
    stroke_path(c, rk, 22, INK, seed=90)
    stroke_path(c, rk, 13, WOOD, seed=90)
    for lx in (-100, 90):
        stroke_path(c, [(lx, 10), (lx * 0.9, -200)], 16, INK, seed=91 + lx)
        stroke_path(c, [(lx, 10), (lx * 0.9, -200)], 9, WOOD, seed=91 + lx)
    pfill(c, rect_pts(-120, -230, 240, 40, 6), WOOD, seed=93, lw=5, smooth=False)
    for k in range(5):
        stroke_path(c, [(-110 + k * 50, -230), (-120 + k * 52, -560)], 12, INK, seed=94 + k)
        stroke_path(c, [(-110 + k * 50, -230), (-120 + k * 52, -560)], 6, WOOD, seed=94 + k)
    pfill(c, rect_pts(-140, -600, 280, 50, 14), WOOD, seed=99, lw=5, smooth=True)
    c.restore()


def fire(c, x, y, s, t):
    glow(c, x, y - 80 * s, 420 * s, (1.0, 0.55, 0.2), 0.6)
    pfill(c, [(x - 150 * s, y - 20 * s), (x + 140 * s, y - 50 * s), (x + 150 * s, y - 10 * s),
              (x - 140 * s, y + 20 * s)], hexc("3b2414"), seed=101, lw=4, smooth=True, amp=1, strength=0.1)
    for i, (fx, fs) in enumerate(((-70, 1.6), (0, 2.6), (60, 1.9), (-20, 1.2), (100, 1.1))):
        flame(c, x + fx * s, y - 20 * s, fs * s * 1.4, t, seed=i * 3)
    # sparks
    for i in range(8):
        u = (t * 0.6 + noise(i, 3)) % 1
        sx = x + (noise(i, 4) - 0.5) * 200 * s + math.sin(t * 3 + i) * 20 * s
        sy = y - 60 * s - u * 380 * s
        c.arc(sx, sy, 3.5 * s * (1 - u), 0, 2 * math.pi)
        c.set_source_rgba(1, 0.8, 0.4, 1 - u)
        c.fill()


# ------------------------------------------------------------------ SET: underground
SYMBOLS = ["circle_eye", "spiral", "triangle", "hand", "moon", "rune", "clock"]


def symbol(c, kind, x, y, s, color, lw=4):
    c.save()
    c.translate(x, y)
    c.scale(s, s)
    c.set_source_rgba(*color)
    c.set_line_width(lw / s if s else lw)
    c.set_line_cap(cairo.LINE_CAP_ROUND)
    if kind == "circle_eye":
        c.arc(0, 0, 40, 0, 2 * math.pi)
        c.stroke()
        c.move_to(-30, 0)
        c.curve_to(-10, -22, 10, -22, 30, 0)
        c.curve_to(10, 22, -10, 22, -30, 0)
        c.stroke()
        c.arc(0, 0, 8, 0, 2 * math.pi)
        c.fill()
    elif kind == "spiral":
        for i in range(60):
            a = i * 0.3
            r = 2 + i * 0.7
            (c.move_to if i == 0 else c.line_to)(math.cos(a) * r, math.sin(a) * r)
        c.stroke()
    elif kind == "triangle":
        c.move_to(0, -40)
        c.line_to(36, 26)
        c.line_to(-36, 26)
        c.close_path()
        c.stroke()
        c.move_to(0, -40)
        c.line_to(0, 26)
        c.stroke()
    elif kind == "hand":
        for k in range(5):
            c.move_to(-24 + k * 12, 0)
            c.line_to(-30 + k * 15, -40 + abs(k - 2) * 6)
        c.stroke()
        c.arc(0, 10, 22, 0, math.pi)
        c.stroke()
    elif kind == "moon":
        c.arc(0, 0, 34, 0.6, 2 * math.pi - 0.6)
        c.arc_negative(14, 0, 26, 2 * math.pi - 0.9, 0.9)
        c.close_path()
        c.stroke()
    elif kind == "clock":
        c.arc(0, 0, 34, 0, 2 * math.pi)
        c.stroke()
        c.move_to(0, 0)
        c.line_to(22, 6)        # 3
        c.move_to(0, 0)
        c.line_to(-14, 28)      # ~17 min... the hour of disappearance
        c.stroke()
    else:
        c.move_to(-20, -40)
        c.line_to(-20, 40)
        c.move_to(-20, -10)
        c.line_to(20, -40)
        c.move_to(-20, 0)
        c.line_to(20, 40)
        c.stroke()
    c.restore()


def stone_wall(c, x0, y0, x1, y1, seed, base=(0.33, 0.31, 0.29), block=(120, 70)):
    pfill(c, rect_pts(x0, y0, x1 - x0, y1 - y0), base, seed=seed, lw=0, smooth=False, amp=0, strength=0.3)
    r = rnd(seed)
    bw, bh = block
    for row in range(int((y1 - y0) / bh) + 1):
        y = y0 + row * bh
        off = (row % 2) * bw / 2
        for col in range(int((x1 - x0) / bw) + 2):
            xx = x0 + col * bw - off
            v = 0.85 + 0.25 * r.random()
            shape(c, rect_pts(xx + 4, y + 4, bw - 8, bh - 8, 12), (base[0] * v, base[1] * v, base[2] * v), lw=2.5,
                  amp=2, seed=seed * 7 + row * 40 + col)


def tunnel_symbols():
    r = rnd(62)
    out = []
    for i in range(22):
        x = 120 + i * 145 + r.random() * 40
        y = 760 + r.random() * 520
        out.append((SYMBOLS[i % len(SYMBOLS)], x, y, 0.9 + r.random() * 0.6))
    return out


def stairs_symbols():
    r = rnd(72)
    out = []
    for i in range(12):
        x = 150 + r.random() * 1100
        y = 200 + i * 170
        if y < x + 700 - 60:          # only on the wall above the steps
            out.append((SYMBOLS[(i * 3) % len(SYMBOLS)], x, y, 0.9))
    return out


def paint_tunnel(c):
    """Side-on tunnel 3200 x 2000; floor at y=1500, ceiling arch at ~600."""
    c.set_source_rgb(0.08, 0.08, 0.09)
    c.paint()
    stone_wall(c, -100, 500, 3300, 1520, 61, base=(0.30, 0.28, 0.26))
    for kind, x, y, sc in tunnel_symbols():
        symbol(c, kind, x, y, sc, (0.06, 0.05, 0.04, 0.85), lw=7)
    # arched ceiling ribs
    for x in range(0, 3300, 420):
        stroke_path(c, [(x, 1500), (x, 700), (x + 40, 560)], 26, STONE_DK, amp=1.5, seed=63 + x)
        stroke_path(c, [(x, 1500), (x, 700), (x + 40, 560)], 4, amp=1.5, seed=64 + x)
    pfill(c, rect_pts(-100, 1500, 3400, 500), (0.22, 0.2, 0.18), seed=65, lw=5, smooth=False, amp=1, strength=0.3)
    pfill(c, rect_pts(-100, 300, 3400, 230), (0.12, 0.11, 0.11), seed=66, lw=5, smooth=False, amp=1)


def paint_stairs(c):
    """Stone staircase descending to the right. 1400 x 2400."""
    c.set_source_rgb(0.07, 0.07, 0.08)
    c.paint()
    stone_wall(c, -100, -100, 1500, 2500, 71, base=(0.31, 0.29, 0.27), block=(110, 64))
    for kind, x, y, sc in stairs_symbols():
        symbol(c, kind, x, y, sc, (0.06, 0.05, 0.04, 0.85), lw=7)
    # steps: one stepped profile descending to the lower right
    prof = [(-100, 700)]
    for k in range(17):
        x, y = -60 + k * 100, 700 + k * 100
        prof += [(x + 100, y), (x + 100, y + 100)]
    prof += [(1600, 2600), (-100, 2600)]
    pfill(c, prof, (0.36, 0.33, 0.30), seed=73, lw=5, smooth=False, amp=1, strength=0.2)
    for k in range(17):
        x, y = -60 + k * 100, 700 + k * 100
        c.rectangle(x + 100, y + 6, 1600, 94)
        c.set_source_rgba(0.02, 0.02, 0.03, 0.28)
        c.fill()
        stroke_path(c, [(x, y), (x + 100, y)], 6, (0.62, 0.56, 0.48, 0.7), amp=1, seed=90 + k)
        stroke_path(c, [(x + 100, y), (x + 100, y + 100), (1600, y + 100)], 3, amp=1, seed=110 + k)


def paint_door(c):
    """Massive door at the end of the tunnel. 1400 x 2400. Door centre x=700, floor y=1900."""
    c.set_source_rgb(0.06, 0.06, 0.07)
    c.paint()
    stone_wall(c, -100, -100, 1500, 1920, 81, base=(0.28, 0.26, 0.25), block=(130, 74))
    # carved arch frame
    arch = [(170, 1900), (170, 700), (300, 420), (700, 300), (1100, 420), (1230, 700), (1230, 1900)]
    stroke_path(c, arch, 90, STONE_DK, amp=1.5, seed=82)
    stroke_path(c, arch, 6, amp=1.5, seed=83)
    for i in range(9):
        a = math.pi + (i + 0.5) / 9 * math.pi
        symbol(c, SYMBOLS[i % len(SYMBOLS)], 700 + math.cos(a) * 520, 900 + math.sin(a) * 560 * 1.05, 0.55,
               (0.75, 0.6, 0.3, 0.35), lw=5)
    # planks
    door = [(240, 1900), (240, 740), (340, 520), (700, 410), (1060, 520), (1160, 740), (1160, 1900)]
    pfill(c, door, hexc("4a3423"), seed=84, lw=8, smooth=True, amp=1, strength=0.35, angle=1.57)
    c.save()
    spline(c, door)
    c.clip()
    for k in range(1, 8):
        x = 240 + k * 115
        stroke_path(c, [(x, 380), (x + 4, 1900)], 6, (0.03, 0.02, 0.02, 0.9), amp=2, seed=85 + k)
        for j in range(12):
            stroke_path(c, [(x - 100 + 20 * noise(k, j), 480 + j * 120), (x - 40, 520 + j * 120)], 1.5,
                        (0.1, 0.06, 0.03, 0.5), amp=1, seed=200 + k * 12 + j)
    for y in (700, 1250, 1750):
        pfill(c, rect_pts(220, y, 960, 54, 6), hexc("2b2826"), seed=86 + y, lw=5, smooth=False, amp=1)
        for k in range(9):
            c.arc(260 + k * 110, y + 27, 9, 0, 2 * math.pi)
            c.set_source_rgb(0.45, 0.42, 0.38)
            c.fill_preserve()
            c.set_source_rgb(*INK)
            c.set_line_width(2.5)
            c.stroke()
    c.restore()
    # iron ring handle
    stroke_path(c, [(880, 1200), (920, 1290), (880, 1360), (840, 1290), (880, 1200)], 14, hexc("2b2826"), seed=87)
    pfill(c, rect_pts(-100, 1900, 1600, 600), (0.2, 0.18, 0.17), seed=88, lw=5, smooth=False, amp=1)


DOOR_CRACKS = [(355, 520, 1900), (470, 470, 1900), (585, 430, 1900), (815, 430, 1900), (930, 470, 1900),
               (1045, 520, 1900)]


# ------------------------------------------------------------------ the map (also the twist)
def paint_map(c):
    """The great map. 1600 x 1200 parchment."""
    edge = [(20, 30), (400, 10), (800, 24), (1200, 8), (1580, 30), (1592, 400), (1575, 800), (1590, 1180),
            (1200, 1192), (800, 1178), (400, 1195), (14, 1170), (28, 800), (10, 400)]
    pfill(c, edge, PARCH, seed=300, lw=6, smooth=False, amp=2, strength=0.3, angle=0.2)
    c.save()
    poly(c, edge)
    c.clip()
    g = cairo.RadialGradient(800, 600, 300, 800, 600, 950)
    g.add_color_stop_rgba(0, 0.4, 0.28, 0.12, 0)
    g.add_color_stop_rgba(1, 0.32, 0.2, 0.08, 0.55)
    c.set_source(g)
    c.paint()
    for i in range(14):
        glow(c, noise(i, 1) * 1600, noise(i, 2) * 1200, 60 + noise(i, 3) * 90, (0.4, 0.25, 0.1), 0.18)
    c.restore()
    INKC = (0.2, 0.13, 0.08)
    stroke_path(c, [(60, 70), (1540, 70), (1540, 1130), (60, 1130), (60, 70)], 4, INKC, amp=1, seed=301)
    stroke_path(c, [(80, 90), (1520, 90), (1520, 1110), (80, 1110), (80, 90)], 2, INKC, amp=1, seed=302)
    text(c, "THE VILLAGE OF HOLLOWMERE", 800, 160, 62, INKC, font="Cinzel", wobble=0.8, seed=5)
    # mountains on the map
    for i in range(9):
        mx = 180 + i * 150
        my = 330 + (i % 2) * 30
        stroke_path(c, [(mx - 70, my + 50), (mx, my - 50), (mx + 70, my + 50)], 4, INKC, amp=1.2, seed=310 + i)
        for k in range(4):
            stroke_path(c, [(mx + 6 + k * 12, my - 30 + k * 18), (mx + 18 + k * 12, my - 10 + k * 18)], 1.5, INKC,
                        amp=0.5, seed=320 + i * 4 + k)
    # village plan: houses as little blocks around the church
    r = rnd(330)
    for i in range(30):
        a = r.random() * 2 * math.pi
        rr = 60 + r.random() * 230
        hx, hy = 760 + math.cos(a) * rr * 1.4, 680 + math.sin(a) * rr * 0.75
        c.save()
        c.translate(hx, hy)
        c.rotate(r.random() * 0.4)
        stroke_path(c, [(-22, 14), (-22, -10), (0, -26), (22, -10), (22, 14), (-22, 14)], 2.5, INKC, amp=0.6,
                    seed=340 + i)
        c.restore()
    stroke_path(c, [(760, 610), (760, 540), (745, 560), (775, 560)], 4, INKC, seed=380)
    stroke_path(c, [(430, 620), (560, 940), (760, 990), (980, 930), (1110, 640), (900, 450), (620, 450), (430, 620)],
                3, INKC, amp=2, seed=381)
    stroke_path(c, [(760, 990), (700, 1120)], 3, INKC, amp=1.5, seed=382)
    # the hidden entrance, marked with an X and the same drawing as the diary
    stroke_path(c, [(1010, 770), (1050, 810)], 6, hexc("7a1f16"), seed=383)
    stroke_path(c, [(1050, 770), (1010, 810)], 6, hexc("7a1f16"), seed=384)
    c.arc(1030, 790, 46, 0, 2 * math.pi)
    c.set_source_rgba(0.48, 0.12, 0.09, 0.8)
    c.set_line_width(3)
    c.stroke()
    # compass rose
    cx, cy = 1340, 980
    for a in range(8):
        ang = a * math.pi / 4
        ln = 90 if a % 2 == 0 else 50
        c.move_to(cx, cy)
        c.line_to(cx + math.cos(ang) * ln, cy + math.sin(ang) * ln)
    c.set_source_rgb(*INKC)
    c.set_line_width(3)
    c.stroke()
    text(c, "N", cx, cy - 110, 34, INKC, font="Cinzel", seed=6)
    # cartouche with the DATE (the twist)
    shape(c, [(140, 900), (560, 900), (580, 1000), (560, 1090), (140, 1090), (120, 1000)], (0.86, 0.78, 0.6), lw=3,
          line=INKC, smooth=True, seed=390)
    text(c, "Anno Domini", 350, 945, 36, INKC, font="EB Garamond", wobble=0.5, seed=7)
    text(c, "1826", 350, 1030, 84, hexc("5a1a12"), font="Cinzel", wobble=0.6, seed=8)
    # surveyor's signature (his name)
    text(c, "surveyed by", 1010, 1040, 30, INKC, font="EB Garamond", seed=9)
    text(c, "Elias Vane", 1030, 1085, 46, hexc("2a1a10"), font="Homemade Apple", wobble=0.6, seed=10)
    # stains + pin holes
    for i in range(4):
        c.arc(60 + (i % 2) * 1480, 50 + (i // 2) * 1100, 10, 0, 2 * math.pi)
        c.set_source_rgb(0.25, 0.2, 0.15)
        c.fill()


NAME_POS = (1030, 1080)
DATE_POS = (350, 1030)


# ------------------------------------------------------------------ diary
DIARY_PAGE_L = [
    "12th October 1726",
    "The bells were silent",
    "at supper. Mother says",
    "it is only the wind",
    "beneath the stones.",
    "",
    "13th October",
    "Knocking again. Always",
    "after three o'clock.",
]
DIARY_PAGE_R = [
    "14th October 1726",
    "The noises come from",
    "beneath the village.",
    "Tonight they are louder.",
    "Father has gone down",
    "with the others.",
    "The clocks...",
]


def diary_spread(c, w=1000, h=700, page=0, sketch=1.0):
    """Open diary, centre at origin. page 0: first spread, 1: final entry with drawing."""
    INKC = (0.16, 0.1, 0.07)
    pfill(c, [(-w / 2 - 30, -h / 2 - 20), (w / 2 + 30, -h / 2 - 20), (w / 2 + 34, h / 2 + 26), (-w / 2 - 34, h / 2 + 26)],
          hexc("4a2a18"), seed=500, lw=6, smooth=False, amp=1.5, strength=0.3)
    for sx, sd in ((-1, 501), (1, 502)):
        pg = [(0, -h / 2), (sx * w / 2, -h / 2 + 6), (sx * w / 2, h / 2 - 4), (0, h / 2)]
        pfill(c, pg, PARCH, seed=sd, lw=4, smooth=False, amp=1, strength=0.2)
    c.save()
    c.rectangle(-w / 2, -h / 2, w, h)
    c.clip()
    g = cairo.LinearGradient(-60, 0, 60, 0)
    g.add_color_stop_rgba(0, 0, 0, 0, 0)
    g.add_color_stop_rgba(0.5, 0.15, 0.08, 0.02, 0.45)
    g.add_color_stop_rgba(1, 0, 0, 0, 0)
    c.set_source(g)
    c.rectangle(-60, -h / 2, 120, h)
    c.fill()
    c.restore()
    if page == 0:
        lines_l, lines_r = DIARY_PAGE_L, ["", "", "", "", "", ""]
        for i, ln in enumerate(lines_l):
            text(c, ln, -w / 2 + 50, -h / 2 + 70 + i * 66, 27, INKC, font="Homemade Apple", align="left",
                 wobble=0.4, seed=40 + i)
        for i in range(9):
            stroke_path(c, [(60, -h / 2 + 70 + i * 66), (w / 2 - 60 - 120 * noise(i, 3), -h / 2 + 70 + i * 66)], 2,
                        (0.2, 0.12, 0.08, 0.6), amp=2, seed=60 + i)
    else:
        for i, ln in enumerate(DIARY_PAGE_R):
            col = hexc("6a1a10") if i == 0 else INKC
            text(c, ln, -w / 2 + 40, -h / 2 + 64 + i * 72, 27 if i else 30, col, font="Homemade Apple", align="left",
                 wobble=0.4, seed=70 + i)
        # the drawing: an underground entrance with steps descending, symbols around the arch
        c.save()
        c.translate(w / 4 + 10, 20)
        strokes = [
            [(-170, 200), (-170, -40), (-110, -150), (0, -190), (110, -150), (170, -40), (170, 200)],
            [(-120, 200), (-120, -20), (-70, -100), (0, -126), (70, -100), (120, -20), (120, 200)],
            [(-120, 40), (120, 40)], [(-100, 80), (100, 80)], [(-80, 120), (80, 120)], [(-60, 160), (60, 160)],
            [(-40, 190), (40, 190)],
        ]
        total = len(strokes)
        for i, st in enumerate(strokes):
            u = clamp(sketch * total - i)
            if u <= 0:
                break
            n = max(2, int(len(st) * u + 0.999))
            pts = st[:n]
            stroke_path(c, pts, 4, INKC, amp=1, seed=80 + i)
        if sketch > 0.6:
            a = clamp((sketch - 0.6) / 0.4)
            for k, kind in enumerate(("spiral", "circle_eye", "clock", "moon")):
                symbol(c, kind, -200 + k * 133, -250, 0.55, (0.16, 0.1, 0.07, a), lw=3)
            c.rectangle(-120, -20, 240, 220)
            c.set_source_rgba(0.08, 0.05, 0.03, 0.5 * a)
            c.fill()
            text(c, "below", 0, 250, 26, (0.4, 0.1, 0.06, a), font="Homemade Apple", seed=90)
        c.restore()


# ------------------------------------------------------------------ SET: chamber with the great map
MAP_X, MAP_Y, MAP_S = 160, 480, 0.8        # map placement on the chamber wall
LEDGE_Y = 1560


def paint_chamber(c):
    """1600 x 2400. Map on the wall, stone ledge below, floor at y=2000."""
    c.set_source_rgb(0.06, 0.06, 0.07)
    c.paint()
    stone_wall(c, -100, -100, 1700, 2020, 91, base=(0.30, 0.28, 0.26), block=(140, 80))
    # carved symbols ringing the map
    for i, kind in enumerate(SYMBOLS * 2):
        a = i / 14 * 2 * math.pi
        symbol(c, kind, 800 + math.cos(a) * 760, 960 + math.sin(a) * 640, 0.7, (0.06, 0.05, 0.04, 0.8), lw=6)
    c.save()
    c.translate(MAP_X + 14, MAP_Y + 18)
    c.scale(MAP_S, MAP_S)
    c.rectangle(0, 0, 1600, 1200)
    c.set_source_rgba(0, 0, 0, 0.5)
    c.fill()
    c.restore()
    c.save()
    c.translate(MAP_X, MAP_Y)
    c.scale(MAP_S, MAP_S)
    paint_map(c)
    c.restore()
    pfill(c, rect_pts(80, LEDGE_Y, 1440, 70, 6), (0.38, 0.35, 0.31), seed=92, lw=6, smooth=False, amp=1)
    pfill(c, rect_pts(120, LEDGE_Y + 70, 1360, 40), (0.2, 0.18, 0.17), seed=93, lw=5, smooth=False, amp=1)
    pfill(c, rect_pts(-100, 2000, 1800, 500), (0.19, 0.17, 0.16), seed=94, lw=5, smooth=False, amp=1, strength=0.3)
    # old candle stubs + a skull-less, quiet clutter on the ledge
    for i, x in enumerate((210, 260, 1380)):
        pfill(c, rect_pts(x, LEDGE_Y - 50 - i * 8, 26, 50 + i * 8, 4), (0.85, 0.8, 0.66), seed=95 + i, lw=3,
              smooth=False)


# ------------------------------------------------------------------ SET: floorboards (top-down)
PLANK_W = 180
LOOSE = (450, 700, 180, 760)       # x, y, w, h of the loose board


def paint_floor(c):
    """1080 x 1920 top-down floorboards."""
    c.set_source_rgb(0.18, 0.12, 0.08)
    c.paint()
    r = rnd(95)
    for i in range(-1, 8):
        x = i * PLANK_W - 90
        off = r.random() * 900
        for j in range(-1, 3):
            y = j * 900 - off
            col = (0.36 + 0.08 * r.random(), 0.25 + 0.05 * r.random(), 0.15 + 0.03 * r.random())
            pfill(c, rect_pts(x + 3, y + 3, PLANK_W - 6, 894), col, seed=1000 + i * 10 + j, lw=4, smooth=False,
                  amp=1, strength=0.22, angle=1.57)
            for k in range(7):
                gx = x + 18 + k * 24 + snoise(i, j, k) * 6
                stroke_path(c, [(gx, y + 20), (gx + 6, y + 300), (gx - 4, y + 600), (gx + 3, y + 880)], 1.5,
                            (0.1, 0.06, 0.03, 0.45), amp=2, seed=1100 + i * 50 + j * 7 + k)
            for k in (40, 850):
                for nx in (40, PLANK_W - 40):
                    c.arc(x + nx, y + k, 6, 0, 2 * math.pi)
                    c.set_source_rgb(0.12, 0.1, 0.09)
                    c.fill()


def paint_doorwall(c):
    """Exterior wall of the first house with its wooden door. 1080 x 2400. Door 380..860, 520..1720."""
    pfill(c, rect_pts(-50, -50, 1180, 2500), PLASTER, seed=96, lw=0, smooth=False, amp=0, strength=0.3)
    for x in (120, 960):
        stroke_path(c, [(x, -50), (x, 2450)], 46, TIMBER, amp=1.5, seed=97 + x)
    stroke_path(c, [(-50, 330), (1130, 330)], 46, TIMBER, amp=1.5, seed=98)
    stroke_path(c, [(120, 330), (380, 30)], 36, TIMBER, amp=1.5, seed=99)
    stroke_path(c, [(960, 330), (700, 30)], 36, TIMBER, amp=1.5, seed=100)
    pfill(c, rect_pts(-50, 1720, 1180, 800), STONE, seed=101, lw=5, smooth=False, amp=1, strength=0.25)
    # stone door frame
    frame = [(330, 1730), (330, 640), (400, 500), (620, 440), (840, 500), (910, 640), (910, 1730)]
    stroke_path(c, frame, 60, STONE_DK, amp=1.2, seed=102)
    stroke_path(c, frame, 5, amp=1.2, seed=103)
    # dark interior behind the door
    inside = [(380, 1720), (380, 660), (430, 550), (620, 500), (810, 550), (860, 660), (860, 1720)]
    pfill(c, inside, hexc("140f0c"), seed=104, lw=0, smooth=True, amp=0)


DOOR_INSIDE = [(380, 1720), (380, 660), (430, 550), (620, 500), (810, 550), (860, 660), (860, 1720)]
