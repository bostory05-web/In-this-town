"""Sets + props for HOLD IN THE SNEEZE. The quietest library on earth, and the lawn outside it.

LIBRARY: x 0..1600, y 0..2800, floor at y=2250. Back wall: SILENCE sign, NOISE METER, two tall bookshelves
(every book is listed in BOOKS so the sneeze can blow them all off -- and the librarian's can blow them back).
Gus sits at the reading table (GUS), the librarian behind her desk (LIB). EXIT door on the left.
OUTSIDE: same size, a sunny lawn by the library's front door.
"""
import math
import cairo
from toon import INK, STATE, hexc, noise, snoise, shape, stroke_path, ellipse_pts, rect_pts, text, clamp, lerp, \
    spline, jit
import cast as C

LW = C.LW
RW, RH = 1600, 2800
FLOOR_Y = 2250
GUS = (650, 2150, 0.85)                 # sitting at the table (legs hidden by it)
LIB = (1330, 2130, 0.78)                # the librarian, behind her desk
SIGN = (800, 600)
METER = (1365, 640)
DOOR = (60, 1280, 240, 970)             # x, y, w, h
CART = (450, FLOOR_Y)
TABLE_Y = 1870
RED = hexc("d9302c")
GREEN = hexc("2f9a55")
WOOD = hexc("8a5430")
WOOD_LT = hexc("a86a3e")
WOOD_DK = hexc("6b3f22")
BOOK_COLS = [hexc(h) for h in ("c0392b", "2e6bb0", "e0a23a", "3f8f5a", "7a4a9a", "d9673a", "2a8a8f", "a33a5a",
                                "5a6abf", "b8873a")]
SHELF_UNITS = ((340, 1000), (1040, 1560))
SHELF_TOP = 780
ROWS = (1020, 1265, 1510, 1755, 2000)       # board y (books stand on these)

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


# ------------------------------------------------------------------ the books
def _make_books():
    out = []
    i = 0
    for (x0, x1) in SHELF_UNITS:
        for r, by in enumerate(ROWS):
            x = x0 + 22
            while x < x1 - 60:
                w = 28 + int(noise(i, 1) * 26)
                h = 135 + int(noise(i, 2) * 80)
                lean = 0.0 if noise(i, 3) > 0.12 else 0.18
                out.append(dict(x=x + w / 2, y=by - h / 2, w=w, h=h, col=BOOK_COLS[int(noise(i, 4) * 10) % 10],
                                lean=lean, i=i))
                x += w + 3 + (14 if lean else 0)
                i += 1
    return out


BOOKS = _make_books()


def book_shape(ctx, x, y, w, h, col, rot, seed):
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(rot)
    shape(ctx, rect_pts(-w / 2, -h / 2, w, h, 3), col, lw=4, amp=0.3, seed=seed, smooth=False)
    ctx.rectangle(-w / 2 + 3, -h * 0.3, w - 6, 8)
    ctx.rectangle(-w / 2 + 3, h * 0.2, w - 6, 8)
    ctx.set_source_rgba(1, 0.95, 0.7, 0.55)
    ctx.fill()
    ctx.restore()


def book_flight(b, u, cx, cy):
    """Where book b is at blast progress u (0 = on its shelf, 1 = on the floor pile)."""
    sx, sy = b["x"], b["y"]
    i = b["i"]
    ex = 60 + noise(i, 7) * 1480
    ey = FLOOR_Y + 40 + noise(i, 8) * 420
    dx, dy = sx - cx, sy - cy
    d = math.hypot(dx, dy) + 1e-6
    kx, ky = sx + dx / d * 700 + snoise(i, 9) * 200, sy + dy / d * 500 - 400
    a = (1 - u) ** 2
    bb = 2 * (1 - u) * u
    c = u * u
    x = a * sx + bb * kx + c * ex
    y = a * sy + bb * ky + c * ey
    rot = b["lean"] * (1 - u) + u * (snoise(i, 10) * 9 + (1.57 if noise(i, 11) > 0.5 else 0))
    return x, y, rot


def flying_books(ctx, u, cx, cy):
    for b in BOOKS:
        x, y, rot = book_flight(b, clamp(u * (1 + noise(b["i"], 12) * 0.5)), cx, cy)
        book_shape(ctx, x, y, b["w"], b["h"], b["col"], rot, 300 + b["i"] % 50)


# ------------------------------------------------------------------ the room (painted once)
def _wall(c, books=True):
    c.rectangle(0, 0, RW, FLOOR_Y)
    c.set_source(vgrad(0, FLOOR_Y, hexc("6f8f74"), hexc("5d7a62")))
    c.fill()
    for i in range(18):
        c.rectangle(i * 96, 0, 44, FLOOR_Y)
    c.set_source_rgba(1, 1, 1, 0.05)
    c.fill()
    c.rectangle(0, FLOOR_Y, RW, RH - FLOOR_Y)
    c.set_source(vgrad(FLOOR_Y, RH, hexc("8a5a3a"), hexc("6e4228")))
    c.fill()
    for i in range(12):
        y = FLOOR_Y + 30 + i * 48
        stroke_path(c, [(0, y), (RW, y)], 2.5, hexc("5a3620"), amp=0.5, seed=10 + i)
    shape(c, rect_pts(300, 2330, 1000, 330, 30), hexc("7a2e3a"), lw=LW, amp=0.6, seed=20, smooth=True)
    shape(c, rect_pts(340, 2365, 920, 260, 24), hexc("9a3d4a"), lw=4, amp=0.6, seed=21, smooth=True)
    # shelves
    for j, (x0, x1) in enumerate(SHELF_UNITS):
        rectf(c, x0 - 20, SHELF_TOP - 40, x1 - x0 + 40, FLOOR_Y - SHELF_TOP + 40, WOOD, seed=30 + j)
        rectf(c, x0, SHELF_TOP, x1 - x0, FLOOR_Y - SHELF_TOP - 20, hexc("4a2c18"), seed=32 + j)
        for r, by in enumerate(ROWS):
            rectf(c, x0 - 10, by, x1 - x0 + 20, 26, WOOD_LT, seed=40 + r + j * 7)
        rectf(c, x0 - 34, SHELF_TOP - 70, x1 - x0 + 68, 46, WOOD_LT, seed=60 + j)
    if books:
        for b in BOOKS:
            book_shape(c, b["x"] + (b["h"] * 0.08 if b["lean"] else 0), b["y"], b["w"], b["h"], b["col"],
                       b["lean"], 300 + b["i"] % 50)
    # EXIT door
    x, y, w, h = DOOR
    rectf(c, x - 20, y - 20, w + 40, h + 20, WOOD_DK, seed=70)
    rectf(c, x, y, w, h, hexc("9a6a42"), seed=71)
    for k_ in range(2):
        rectf(c, x + 30, y + 40 + k_ * 460, w - 60, 400, hexc("8a5c38"), lw=4, seed=72 + k_)
    rectf(c, x + w - 60, y + h / 2 - 10, 40, 20, hexc("e8c070"), lw=4, r=8, seed=74)
    rectf(c, x + 10, y - 150, w - 20, 90, GREEN, seed=75)
    text(c, "EXIT", x + w / 2, y - 103, 64, (1, 1, 1), outline=0, rot=0, seed=76)


def library(books=True):
    return cached("lib_full" if books else "lib_empty", RW, RH, lambda c: _wall(c, books))


def _outside(c):
    c.rectangle(0, 0, RW, RH)
    c.set_source(vgrad(0, 1900, hexc("7cc3f0"), hexc("cbeaf8")))
    c.fill()
    glow(c, 1300, 420, 320, (1, 0.95, 0.6), 0.7)
    c.arc(1300, 420, 110, 0, 2 * math.pi)
    c.set_source_rgb(*hexc("ffd84a"))
    c.fill()
    for (cx, cy, s) in ((300, 300, 1.0), (900, 520, 0.8)):
        for (dx, dy, r) in ((-60, 0, 60), (0, -30, 80), (70, 0, 60), (0, 20, 70)):
            c.arc(cx + dx * s, cy + dy * s, r * s, 0, 2 * math.pi)
        c.set_source_rgb(1, 1, 1)
        c.fill()
    # library front (stone) on the left with the door
    rectf(c, -40, 900, 760, 1400, hexc("c9b89a"), seed=80)
    for i in range(9):
        for j in range(5):
            rectf(c, -40 + j * 152 + (76 if i % 2 else 0), 920 + i * 150, 150, 148, hexc("bfae90"), lw=2.5, seed=81 + i * 5 + j)
    rectf(c, -60, 860, 800, 80, hexc("a89a80"), seed=90)
    text(c, "LIBRARY", 340, 902, 70, hexc("4a3a2a"), outline=0, rot=0, seed=91)
    rectf(c, 360, 1500, 280, 760, hexc("6b3f22"), seed=92)
    rectf(c, 380, 1520, 240, 740, hexc("9a6a42"), seed=93)
    # lawn + bushes
    c.rectangle(0, 2200, RW, RH - 2200)
    c.set_source(vgrad(2200, RH, hexc("6fbf5a"), hexc("4f9a42")))
    c.fill()
    for i in range(24):
        stroke_path(c, [(i * 70, 2240), (i * 70 + 8, 2200)], 4, hexc("3f8a35"), amp=0.6, seed=100 + i)
    for (bx, r) in ((900, 150), (1150, 190), (1450, 160)):
        shape(c, ellipse_pts(bx, 2210, r, r * 0.8, 16, wob=0.08, seed=bx), hexc("4f9a42"), lw=LW, amp=0.8,
              seed=110 + bx % 7)
    # a lamp post
    rectf(c, 1580 - 300, 1250, 30, 1000, hexc("3a3a40"), seed=120)
    shape(c, ellipse_pts(1295, 1230, 60, 50, 12), hexc("f2e6a0"), lw=LW, amp=0.4, seed=121)


def outside():
    return cached("outside", RW, RH, _outside)


# ------------------------------------------------------------------ live props
def sign(ctx, fall=0.0, T=0.0):
    """SILENCE. fall: 0 = on the wall, 1 = fallen face down onto the floor."""
    x, y = SIGN
    ctx.save()
    if fall > 0:
        ctx.translate(x - 380, y + 90)
        ctx.rotate(-fall * 0.5)
        ctx.translate(0, fall * fall * 1500)
        ctx.translate(-(x - 380), -(y + 90))
    shape(ctx, rect_pts(x - 380, y - 90, 760, 180, 16), RED, lw=LW + 1, amp=0.4, seed=130, smooth=True)
    shape(ctx, rect_pts(x - 360, y - 72, 720, 144, 10), None, lw=4, line=(1, 0.85, 0.85), amp=0.3, seed=131)
    text(ctx, "SILENCE", x, y - 12, 120, (1, 1, 1), outline=0, rot=0, wobble=0.6, seed=132, letter_spacing=6)
    text(ctx, "(this means you)", x, y + 58, 30, (1, 0.85, 0.85), font="Fredoka", outline=0, rot=0, seed=133)
    ctx.restore()


def meter(ctx, level=0.0, boom=0.0, T=0.0):
    """Wall NOISE METER. level 0..1 (green -> yellow -> red). boom: it explodes (0..1)."""
    x, y = METER
    r = 150
    if boom > 0.6:     # smoking, broken frame + springs
        shape(ctx, rect_pts(x - r - 20, y - r - 20, 2 * r + 40, r + 80, 20), hexc("2a2a30"), lw=LW, amp=1.2,
              seed=140, smooth=True)
        for j in range(3):
            pts = [(x - 60 + j * 60 + math.sin(k_ * 2.0 + j) * 18, y - k_ * 22) for k_ in range(8)]
            stroke_path(ctx, pts, 5, (0.75, 0.75, 0.8), amp=0.2, seed=141 + j)
        for j in range(3):
            ph = (T * 0.9 + j / 3) % 1
            ctx.arc(x + snoise(j, 5) * 40, y - 140 - ph * 260, 34 + ph * 50, 0, 2 * math.pi)
            ctx.set_source_rgba(0.3, 0.3, 0.32, 0.55 * (1 - ph))
            ctx.fill()
        return
    shape(ctx, rect_pts(x - r - 20, y - r - 20, 2 * r + 40, r + 80, 20), hexc("2a2a30"), lw=LW, amp=0.4,
          seed=140, smooth=True)
    for (a0, a1, col) in ((math.pi, math.pi * 1.5, GREEN), (math.pi * 1.5, math.pi * 1.8, hexc("f0c030")),
                          (math.pi * 1.8, math.pi * 2.0, RED)):
        ctx.arc(x, y + 20, r - 20, a0, a1)
        ctx.set_source_rgb(*col)
        ctx.set_line_width(36)
        ctx.stroke()
    text(ctx, "NOISE", x, y + 56, 34, (1, 1, 1), outline=0, rot=0, seed=142)
    sh = boom * 30 * math.sin(T * 70)
    ang = math.pi + math.pi * clamp(level, 0, 1.08) + sh * 0.01
    stroke_path(ctx, [(x, y + 20), (x + math.cos(ang) * (r - 30), y + 20 + math.sin(ang) * (r - 30))], 10, RED,
                amp=0.0, seed=143)
    ctx.arc(x, y + 20, 16, 0, 2 * math.pi)
    ctx.set_source_rgb(*INK)
    ctx.fill()


def table(ctx, book_open=1.0, book=True, dust=0.0, T=0.0):
    x0, x1 = 330, 1010
    if book:
        big_book(ctx, GUS[0], TABLE_Y - 6, 1.0, book_open)
    rectf(ctx, x0 - 20, TABLE_Y - 10, x1 - x0 + 40, 46, WOOD_LT, seed=150)
    rectf(ctx, x0, TABLE_Y + 36, x1 - x0, FLOOR_Y - TABLE_Y - 36, WOOD, seed=151)
    rectf(ctx, x0 + 40, TABLE_Y + 80, x1 - x0 - 80, 220, hexc("7a4828"), lw=4, seed=152)
    # green banker's lamp
    lx = 930
    rectf(ctx, lx - 50, TABLE_Y - 40, 100, 30, hexc("c9a050"), seed=153)
    stroke_path(ctx, [(lx, TABLE_Y - 40), (lx, TABLE_Y - 150)], 10, hexc("c9a050"), amp=0.2, seed=154)
    shape(ctx, [(lx - 90, TABLE_Y - 150), (lx + 90, TABLE_Y - 150), (lx + 60, TABLE_Y - 210), (lx - 60, TABLE_Y - 210)],
          hexc("2f7a4a"), lw=LW, amp=0.3, seed=155, smooth=False)


def big_book(ctx, x, y, s=1.0, open_=1.0, rot=0.0, dusty=True):
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(rot)
    ctx.scale(s, s)
    w = lerp(120, 230, open_)
    shape(ctx, [(-w - 10, 10), (w + 10, 10), (w + 4, -150), (-w - 4, -150)], hexc("7a2e2a"), lw=LW, amp=0.4,
          seed=160, smooth=False)
    for sx in (-1, 1):
        if open_ < 0.5 and sx == 1:
            continue
        pts = [(0, 0), (sx * w, -6), (sx * (w - 6), -140), (0, -150)]
        shape(ctx, pts, hexc("f4ead0"), lw=LW, amp=0.4, seed=161 + sx, smooth=False)
        for k_ in range(5):
            yy = -120 + k_ * 22
            stroke_path(ctx, [(sx * 24, yy), (sx * (w - 30), yy + 2)], 3, (0.55, 0.5, 0.42), amp=0.4,
                        seed=163 + k_ + sx)
    ctx.restore()


def lib_desk(ctx, T=0.0):
    x0, x1 = 1110, 1540
    rectf(ctx, x0 - 20, TABLE_Y - 10, x1 - x0 + 40, 46, WOOD_LT, seed=170)
    rectf(ctx, x0, TABLE_Y + 36, x1 - x0, FLOOR_Y - TABLE_Y - 36, WOOD_DK, seed=171)
    rectf(ctx, x0 + 80, TABLE_Y + 110, x1 - x0 - 160, 110, hexc("f4ead0"), lw=4, seed=172)
    text(ctx, "QUIET", (x0 + x1) / 2, TABLE_Y + 166, 64, RED, outline=0, rot=0, seed=173)
    # bell + stack of books
    shape(ctx, ellipse_pts(1180, TABLE_Y - 30, 40, 30, 12), hexc("e8c070"), lw=LW, amp=0.3, seed=174)
    for k_ in range(3):
        rectf(ctx, 1420 + (k_ % 2) * 8, TABLE_Y - 40 - k_ * 34, 110, 34, BOOK_COLS[k_ + 2], lw=4, seed=175 + k_)


def cart(ctx, x=None, y=None):
    x = CART[0] if x is None else x
    y = CART[1] if y is None else y
    rectf(ctx, x - 140, y - 230, 280, 26, WOOD_LT, seed=180)
    rectf(ctx, x - 140, y - 110, 280, 26, WOOD_LT, seed=181)
    for k_ in range(6):
        rectf(ctx, x - 130 + k_ * 44, y - 380 + (k_ % 2) * 20, 38, 150 - (k_ % 2) * 20, BOOK_COLS[k_], lw=4,
              seed=182 + k_)
    for sx in (-1, 1):
        stroke_path(ctx, [(x + sx * 130, y - 230), (x + sx * 130, y - 30)], 10, INK, amp=0.2, seed=190 + sx)
        shape(ctx, ellipse_pts(x + sx * 110, y - 18, 20, 20, 10), hexc("3a3a40"), lw=4, amp=0.2, seed=192 + sx)


def dust_bunny(ctx, x, y, s=1.0, T=0.0, face=True, rot=0.0, a=1.0):
    """A literal dust bunny: a grey fluff ball with two floppy ears and a tiny smile."""
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(rot + math.sin(T * 3) * 0.15)
    ctx.scale(s, s)
    ctx.push_group()
    for sx in (-1, 1):
        shape(ctx, ellipse_pts(sx * 14, -44, 9, 22, 10, rot=sx * 0.35), (0.72, 0.72, 0.76), lw=3, amp=0.4,
              seed=200 + sx)
    pts = []
    for i in range(22):
        ang = i / 22 * 2 * math.pi
        r = 34 if i % 2 == 0 else 26 + 4 * noise(i, 3)
        pts.append((math.cos(ang) * r, math.sin(ang) * r))
    shape(ctx, pts, (0.78, 0.78, 0.82), lw=3, amp=0.6, seed=203, smooth=False)
    if face:
        for sx in (-1, 1):
            ctx.arc(sx * 10, -4, 4, 0, 2 * math.pi)
        ctx.set_source_rgb(*INK)
        ctx.fill()
        stroke_path(ctx, [(-6, 8), (0, 12), (6, 8)], 2.5, INK, amp=0.2, seed=204)
    ctx.pop_group_to_source()
    ctx.paint_with_alpha(a)
    ctx.restore()


def dust_cloud(ctx, x, y, amount, T, seed=0, a=0.85, col=(0.8, 0.78, 0.74)):
    if amount <= 0:
        return
    ctx.save()
    ctx.push_group()
    for i in range(18):
        ang = i / 18 * 2 * math.pi + snoise(i, seed) * 0.5
        d = amount * (40 + (i * 37 % 160))
        r = 30 + amount * (30 + (i * 23 % 60))
        ctx.arc(x + math.cos(ang) * d + snoise(i, T) * 10, y + math.sin(ang) * d * 0.7 - amount * 40, r, 0, 2 * math.pi)
        ctx.set_source_rgb(*col)
        ctx.fill()
    ctx.pop_group_to_source()
    ctx.paint_with_alpha(a)
    ctx.restore()


def fine_ticket(ctx, x, y, s=1.0, rot=0.0):
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(rot)
    ctx.scale(s, s)
    shape(ctx, rect_pts(-120, -80, 240, 160, 6), hexc("ffe666"), lw=LW, amp=0.4, seed=210, smooth=False)
    text(ctx, "NOISE FINE", 0, -36, 34, RED, outline=0, rot=0, seed=211)
    text(ctx, "$500", 0, 26, 72, INK, outline=0, rot=0, seed=212)
    ctx.restore()


def bird(ctx, x, y, s=1.0, T=0.0, flap=True, flip=False):
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(-s if flip else s, s)
    shape(ctx, ellipse_pts(0, 0, 34, 26, 12), hexc("5aa0e0"), lw=4, amp=0.3, seed=220)
    shape(ctx, ellipse_pts(26, -18, 18, 16, 10), hexc("5aa0e0"), lw=4, amp=0.3, seed=221)
    shape(ctx, [(42, -20), (58, -14), (42, -10)], hexc("f2b030"), lw=3, amp=0.2, seed=222, smooth=False)
    ctx.arc(30, -22, 4, 0, 2 * math.pi)
    ctx.set_source_rgb(*INK)
    ctx.fill()
    wing = math.sin(T * 30) * 0.8 if flap else 0.2
    ctx.save()
    ctx.translate(-4, -6)
    ctx.rotate(-0.6 + wing)
    shape(ctx, ellipse_pts(-16, -6, 24, 12, 10), hexc("3f7fc0"), lw=3, amp=0.3, seed=223)
    ctx.restore()
    for sx in (-6, 6):
        stroke_path(ctx, [(sx, 24), (sx, 40)], 3, INK, amp=0.1, seed=224)
    ctx.restore()


def shockwave(ctx, x, y, u, col=(1, 1, 1)):
    """Rings blasting out from (x, y) (screen space)."""
    if u <= 0 or u >= 1:
        return
    ctx.save()
    ctx.identity_matrix()
    for j in range(3):
        r = (u * 1.4 - j * 0.15) * 2200
        if r <= 0:
            continue
        ctx.arc(x, y, r, 0, 2 * math.pi)
        ctx.set_source_rgba(*col, 0.65 * (1 - u))
        ctx.set_line_width(60 - j * 15)
        ctx.stroke()
    ctx.restore()
