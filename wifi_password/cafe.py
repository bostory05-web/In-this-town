"""Café set + props + phone UI for THE WI-FI PASSWORD. Static backgrounds are painted once and cached.

World: x 0..1400, y 0..2600. Counter top at y=1380, floor from y=1820. Gus sits at the front-left table.
"""
import math
import cairo
from toon import INK, STATE, hexc, noise, snoise, shape, stroke_path, ellipse_pts, rect_pts, text, text_width, \
    clamp, lerp, spline, jit
import cast as C

LW = C.LW
WW, WH = 1400, 2600
COUNTER_Y = 1380
FLOOR_Y = 1820
BARISTA = (760, 1830, 0.85)
ROUTER = (1150, 800)
SIGN = (720, 600)
GUS_T = (330, 2500, 1.05)          # seated Gus at his table
TABLE = (430, 2150)
CUSTOMER = (1180, 2330, 0.72)
OUTLET = (1230, 1600)

WALL = hexc("f7e7c4")
TEAL = hexc("3f9c94")
TEAL_DK = hexc("2f7d77")
WOOD = hexc("b8703d")
WOOD_DK = hexc("8f5229")
RED = hexc("d6402f")
CREAM = hexc("fbf6ea")
WIFI_BLUE = hexc("3a6fd8")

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


def rectf(c, x, y, w, h, col, lw=LW, r=0, seed=0, smooth=True):
    shape(c, rect_pts(x, y, w, h, r), col, lw=lw, amp=0.5, seed=seed, smooth=smooth and r > 0)


def wifi_icon(c, x, y, s=1.0, col=WIFI_BLUE, bars=3, slash=False, lw=None):
    lw = lw or 10 * s
    c.save()
    c.translate(x, y)
    for i in range(3):
        r = (30 + i * 26) * s
        c.arc(0, 0, r, -math.pi * 0.75, -math.pi * 0.25)
        c.set_source_rgba(*col, 1.0 if i < bars else 0.25)
        c.set_line_width(lw)
        c.set_line_cap(cairo.LINE_CAP_ROUND)
        c.stroke()
    c.arc(0, 0, 9 * s, 0, 2 * math.pi)
    c.set_source_rgb(*col)
    c.fill()
    if slash:
        c.move_to(-60 * s, -100 * s)
        c.line_to(60 * s, 10 * s)
        c.set_source_rgb(*RED)
        c.set_line_width(lw * 1.1)
        c.stroke()
    c.restore()


def battery(c, x, y, s=1.0, pct=1, col=None):
    col = col or (RED if pct <= 5 else hexc("27a35a"))
    c.save()
    c.translate(x, y)
    c.scale(s, s)
    shape(c, rect_pts(-40, -18, 76, 36, 8), None, lw=4, amp=0, seed=0)
    c.rectangle(38, -8, 6, 16)
    c.set_source_rgb(*INK)
    c.fill()
    w = max(4, 68 * pct / 100)
    c.rectangle(-36, -14, w, 28)
    c.set_source_rgb(*col)
    c.fill()
    c.restore()


# ------------------------------------------------------------------ café
def _cafe(c):
    c.set_source_rgb(*WALL)
    c.paint()
    # wallpaper stripes
    for x in range(0, WW, 90):
        c.rectangle(x, 0, 36, COUNTER_Y)
        c.set_source_rgba(0.95, 0.85, 0.66, 0.6)
        c.fill()
    # teal wainscot
    c.rectangle(0, 1000, WW, COUNTER_Y - 1000)
    c.set_source_rgb(*TEAL)
    c.fill()
    for x in range(0, WW, 120):
        stroke_path(c, [(x, 1010), (x, COUNTER_Y)], 3, TEAL_DK, amp=0.3, seed=x)
    stroke_path(c, [(0, 1000), (WW, 1000)], LW, amp=0.3, seed=1)
    # chalkboard menu
    rectf(c, 60, 300, 420, 520, WOOD, seed=2, smooth=False)
    rectf(c, 80, 320, 380, 480, hexc("2e3a33"), lw=3, seed=3, smooth=False)
    text(c, "MENU", 270, 380, 56, (1, 1, 1), font="Luckiest Guy", seed=4)
    for i, (item, price) in enumerate((("COFFEE", "$4"), ("LATTE", "$5"), ("CROISSANT", "$3"), ("MUFFIN", "$3"))):
        text(c, item, 110, 470 + i * 78, 34, (0.95, 0.95, 0.9), font="Fredoka", align="left", seed=5 + i)
        text(c, price, 430, 470 + i * 78, 34, hexc("ffd23f"), font="Fredoka", align="right", seed=9 + i)
    # hanging lamps
    for i, lx in enumerate((300, 760, 1220)):
        stroke_path(c, [(lx, 0), (lx, 150)], 4, amp=0.2, seed=20 + i)
        shape(c, [(lx - 70, 230), (lx - 40, 150), (lx + 40, 150), (lx + 70, 230)], TEAL, lw=LW, amp=0.4, seed=23 + i,
              smooth=False)
        g = cairo.RadialGradient(lx, 260, 0, lx, 260, 360)
        g.add_color_stop_rgba(0, 1, 0.95, 0.7, 0.45)
        g.add_color_stop_rgba(1, 1, 0.95, 0.7, 0)
        c.set_source(g)
        c.paint()
        shape(c, ellipse_pts(lx, 236, 30, 14, 10), hexc("fff3b0"), lw=3, amp=0.3, seed=26 + i)
    # router shelf
    rectf(c, 990, 840, 340, 24, WOOD_DK, seed=30, smooth=False)
    for bx in (1020, 1300):
        shape(c, [(bx - 10, 864), (bx + 10, 864), (bx, 920)], WOOD_DK, lw=3, amp=0.2, seed=31, smooth=False)
    C.plant(c, 1270, 840, 0.3, seed=4)
    # the WI-FI sign (big, readable)
    sx, sy = SIGN
    rectf(c, sx - 230, sy - 170, 460, 330, CREAM, seed=40, r=18)
    wifi_icon(c, sx - 130, sy - 30, 0.9, WIFI_BLUE)
    text(c, "WI-FI", sx + 60, sy - 70, 86, WIFI_BLUE, font="Luckiest Guy", seed=41)
    text(c, "PAYING", sx, sy + 30, 46, RED, font="Luckiest Guy", seed=42)
    text(c, "CUSTOMERS ONLY", sx, sy + 92, 46, RED, font="Luckiest Guy", seed=43)
    # counter: top + panelled front
    rectf(c, -20, COUNTER_Y, WW + 40, 40, hexc("e9e3d6"), seed=50, smooth=False)
    rectf(c, -20, COUNTER_Y + 40, WW + 40, FLOOR_Y - COUNTER_Y - 40, WOOD, seed=51, smooth=False)
    for i in range(6):
        rectf(c, 40 + i * 230, COUNTER_Y + 90, 190, 300, WOOD_DK, lw=4, seed=52 + i, smooth=False)
        rectf(c, 56 + i * 230, COUNTER_Y + 106, 158, 268, WOOD, lw=3, seed=58 + i, smooth=False)
    # checkered floor (red / white, like the pizza place)
    for r in range(10):
        for k_ in range(16):
            x = k_ * 100
            y = FLOOR_Y + r * 90
            c.rectangle(x, y, 100, 90)
            c.set_source_rgb(*(hexc("e04b3a") if (k_ + r) % 2 else hexc("f6efe2")))
            c.fill()
    stroke_path(c, [(-20, FLOOR_Y), (WW + 20, FLOOR_Y)], LW, amp=0.3, seed=70)


def cafe():
    return cached("cafe", WW, WH, _cafe)


def counter_props(ctx, T, cup=True):
    # register
    rectf(ctx, 330, 1240, 200, 140, hexc("4a4f5c"), seed=80, r=12)
    rectf(ctx, 350, 1255, 160, 60, hexc("9fe3b3"), lw=3, seed=81, r=6)
    text(ctx, "$4.00", 430, 1285, 34, INK, font="Fredoka", seed=82)
    # espresso machine
    rectf(ctx, 1020, 1150, 260, 230, hexc("c9ced6"), seed=83, r=18)
    rectf(ctx, 1040, 1170, 220, 70, hexc("e7eaef"), lw=3, seed=84, r=10)
    for i, gx in enumerate((1080, 1220)):
        rectf(ctx, gx - 20, 1240, 40, 50, INK, lw=3, seed=85 + i, r=4)
    # steam
    for i in range(3):
        pts = [(1100 + i * 40 + 10 * math.sin(T * 4 + i + j), 1140 - j * 30) for j in range(5)]
        stroke_path(ctx, pts, 6, (1, 1, 1, 0.5), amp=0.2, seed=88 + i)
    # pastry dome
    shape(ctx, [(600, 1380), (610, 1300), (680, 1260), (760, 1300), (770, 1380)], (0.85, 0.95, 1.0, 0.6), lw=4, amp=0.3,
          seed=90)
    shape(ctx, ellipse_pts(690, 1350, 50, 26, 10), hexc("e8b05a"), lw=3, amp=0.3, seed=91)


def router(ctx, T, glow=1.0, pulse=0.0):
    x, y = ROUTER
    for i, ax in enumerate((-70, 70)):
        stroke_path(ctx, [(x + ax, y - 10), (x + ax * 1.2, y - 140)], 14, INK, amp=0.2, seed=100 + i)
        stroke_path(ctx, [(x + ax, y - 10), (x + ax * 1.2, y - 140)], 7, hexc("3a3d48"), amp=0.2, seed=100 + i)
    rectf(ctx, x - 120, y - 30, 240, 70, hexc("2d2f38"), seed=102, r=14)
    for i in range(5):
        on = (int(T * 8 + i * 3) % 4) != 0
        ctx.arc(x - 80 + i * 40, y + 6, 8, 0, 2 * math.pi)
        ctx.set_source_rgb(*(hexc("5ad65a") if on else hexc("1e5a1e")))
        ctx.fill()
    if glow:   # signal rings
        for i in range(3):
            ph = (T * 0.8 + i / 3) % 1
            ctx.arc(x, y - 60, 40 + ph * 260, -math.pi * 0.8, -math.pi * 0.2)
            ctx.set_source_rgba(*WIFI_BLUE, 0.6 * (1 - ph) * glow)
            ctx.set_line_width(10)
            ctx.stroke()


def outlet(ctx, x, y, caged=True, s=1.0):
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(s, s)
    rectf(ctx, -50, -70, 100, 140, (1, 1, 1), lw=4, seed=110, r=10)
    for dy in (-30, 30):
        for dx in (-14, 14):
            ctx.rectangle(dx - 4, dy - 12, 8, 24)
    ctx.set_source_rgb(*INK)
    ctx.fill()
    if caged:
        for i in range(6):
            gx = -70 + i * 28
            stroke_path(ctx, [(gx, -90), (gx, 90)], 6, INK, amp=0.2, seed=111 + i)
            stroke_path(ctx, [(gx, -90), (gx, 90)], 3, hexc("b9bec7"), amp=0.2, seed=111 + i)
        shape(ctx, rect_pts(-26, 80, 52, 42, 6), C.GOLD, lw=4, amp=0.3, seed=118)
        ctx.arc(0, 80, 16, math.pi, 0)
        ctx.set_source_rgb(*INK)
        ctx.set_line_width(8)
        ctx.stroke()
    ctx.restore()


def table(ctx, x, y, s=1.0):
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(s, s)
    rectf(ctx, -18, 0, 36, 480, hexc("3a3d48"), seed=120)
    shape(ctx, ellipse_pts(0, 470, 120, 24, 14), hexc("3a3d48"), lw=LW, amp=0.4, seed=121)
    shape(ctx, ellipse_pts(0, 0, 270, 56, 20), hexc("f4efe4"), lw=LW, amp=0.4, seed=122)
    shape(ctx, [(-270, 0), (270, 0), (268, 22), (-268, 22)], hexc("d9d1bf"), lw=LW, amp=0.4, seed=123, smooth=False)
    ctx.restore()


def customer(ctx, T, mode="sip"):
    """A paying customer: coffee + laptop, very happy with the Wi-Fi."""
    x, y, s = CUSTOMER
    table(ctx, x - 20, y - 230 * s + 90, 0.6)
    C.coworker(ctx, x, y - 120, s, 2, eyes="happy", mouth="smile", la=(-120, -260), ra=(130, -300),
               bob=abs(math.sin(T * 3)) * 3)
    # laptop
    shape(ctx, [(x - 150, y - 230), (x + 30, y - 230), (x + 10, y - 360), (x - 130, y - 360)], hexc("c9ced6"), lw=4,
          amp=0.3, seed=130, smooth=False)
    wifi_icon(ctx, x - 60, y - 280, 0.45, WIFI_BLUE)
    C.mug(ctx, x + 120, y - 200, 0.45, label="", steam=1.0)


# ------------------------------------------------------------------ props
def binoculars(ctx, x, y, s=1.0, rot=0.0):
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(rot)
    ctx.scale(s, s)
    for sx in (-55, 55):
        shape(ctx, rect_pts(sx - 42, -60, 84, 120, 20), hexc("2d2f38"), lw=LW, amp=0.3, seed=140)
        shape(ctx, ellipse_pts(sx, -60, 38, 16, 12), hexc("9fd3ee"), lw=4, amp=0.2, seed=141)
    rectf(ctx, -20, -30, 40, 40, hexc("4a4f5c"), lw=4, seed=142, r=6)
    ctx.restore()


def coat_menu(ctx, x, y, s=1.0, rot=0.0):
    """Small menu card: COFFEE $4."""
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(rot)
    ctx.scale(s, s)
    rectf(ctx, -130, -90, 260, 180, CREAM, seed=150, r=12)
    text(ctx, "COFFEE", 0, -30, 48, RED, font="Luckiest Guy", seed=151)
    text(ctx, "$4", 0, 40, 64, INK, font="Luckiest Guy", seed=152)
    ctx.restore()


def toolbox(ctx, x, y, s=1.0):
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(s, s)
    shape(ctx, rect_pts(-120, -90, 240, 110, 10), RED, lw=LW, amp=0.3, seed=160)
    stroke_path(ctx, [(-50, -90), (-40, -140), (40, -140), (50, -90)], 12, INK, amp=0.2, seed=161)
    stroke_path(ctx, [(-120, -40), (120, -40)], 4, hexc("a8322a"), amp=0.2, seed=162)
    ctx.restore()


def clipboard(ctx, x, y, s=1.0, rot=0.0, label="ROUTER CHECK"):
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(rot)
    ctx.scale(s, s)
    rectf(ctx, -90, -120, 180, 240, WOOD, seed=170, r=8)
    rectf(ctx, -74, -96, 148, 200, (1, 1, 1), lw=3, seed=171)
    rectf(ctx, -30, -132, 60, 30, hexc("b9bec7"), lw=3, seed=172, r=6)
    text(ctx, label.split()[0], 0, -60, 26, INK, font="Luckiest Guy", seed=173)
    text(ctx, label.split()[-1], 0, -28, 26, INK, font="Luckiest Guy", seed=174)
    for i in range(3):
        stroke_path(ctx, [(-54, 10 + i * 28), (-34, 26 + i * 28), (-4, -6 + i * 28)], 5, hexc("27a35a"), amp=0.3,
                    seed=175 + i)
    ctx.restore()


def pass_card(ctx, x, y, s=1.0, rot=0.0, open_=1.0, word="buyacoffee"):
    """Folded password card; open_ 0 folded .. 1 open."""
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(rot)
    ctx.scale(s, s)
    rectf(ctx, -200, -60, 400, 120 * max(0.05, open_) + 2, CREAM, seed=180, smooth=False)
    if open_ > 0.6:
        text(ctx, "WI-FI PASSWORD:", 0, -28, 30, WIFI_BLUE, font="Fredoka", seed=181)
        text(ctx, word, 0, 24, 54, RED, font="Fredoka", seed=182)
    else:
        text(ctx, "WI-FI", 0, -60 + 60 * max(0.05, open_), 40, WIFI_BLUE, font="Luckiest Guy", seed=183)
    ctx.restore()


def coin(ctx, x, y, s=1.0):
    shape(ctx, ellipse_pts(x, y, 34 * s, 34 * s, 14), C.GOLD, lw=4, amp=0.3, seed=190)
    text(ctx, "$", x, y, 34 * s, hexc("a8801a"), font="Luckiest Guy", seed=191)


def door(ctx, open_=0.0, T=0.0):
    """Café door on the left wall (bell above)."""
    x, y, w, h = 30, 700, 300, 680
    ctx.save()
    ctx.rectangle(x, y, w, h)
    ctx.set_source_rgb(*hexc("cfe8f2"))
    ctx.fill()
    ctx.restore()
    ww = w * (1 - 0.8 * open_)
    rectf(ctx, x, y, ww, h, TEAL, seed=200, smooth=False)
    if ww > 60:
        rectf(ctx, x + 30 * ww / w, y + 40, ww - 60 * ww / w, 300, hexc("cfe8f2"), lw=3, seed=201, smooth=False)
    # bell
    sw = math.sin(T * 30) * 0.4 * open_
    ctx.save()
    ctx.translate(x + w / 2, y - 30)
    ctx.rotate(sw)
    shape(ctx, [(-24, 0), (-18, -30), (0, -40), (18, -30), (24, 0)], C.GOLD, lw=4, amp=0.3, seed=202)
    ctx.restore()


# ------------------------------------------------------------------ phone UI (phone-local coords, screen -96..96 x -180..180)
def status_bar(c, pct=1, wifi=0, blink=False):
    c.set_source_rgb(*hexc("f6f7fb"))
    c.rectangle(-96, -180, 192, 40)
    c.fill()
    if not (blink and int(STATE["t"] * 4) % 2):
        battery(c, 62, -160, 0.5, pct)
        text(c, f"{pct}%", 22, -160, 20, RED if pct <= 5 else INK, font="Fredoka", align="right", seed=210)
    wifi_icon(c, -70, -150, 0.22, INK if wifi else (0.6, 0.6, 0.65), bars=wifi, slash=not wifi, lw=4)


def screen_nowifi(pct=1, bars=0, msg="No Internet"):
    def draw(c):
        c.set_source_rgb(*hexc("f6f7fb"))
        c.paint()
        status_bar(c, pct, bars, blink=pct <= 1)
        wifi_icon(c, 0, 40, 0.9, WIFI_BLUE if bars else (0.55, 0.57, 0.62), bars=bars, slash=bars == 0, lw=12)
        text(c, msg, 0, 100, 26 if len(msg) < 13 else 19, INK, font="Fredoka", seed=211)
    return draw


def screen_password(typed="", cursor=True, bars=0, pct=1, highlight=0.0):
    def draw(c):
        c.set_source_rgb(*hexc("f6f7fb"))
        c.paint()
        status_bar(c, pct, bars)
        text(c, "CAFE_NONNA", 0, -110, 26, INK, font="Fredoka", seed=212)
        text(c, "Password:", -80, -60, 20, (0.45, 0.47, 0.55), font="Fredoka", align="left", seed=213)
        shape(c, rect_pts(-84, -44, 168, 44, 8), (1, 1, 1), lw=3, amp=0, line=WIFI_BLUE, seed=214)
        text(c, typed, -74, -22, 24, INK, font="Fredoka", align="left", seed=215)
        if cursor and int(STATE["t"] * 2.5) % 2 == 0:
            cx = -74 + text_width(c, typed, 24, "Fredoka") + 3
            c.rectangle(cx, -36, 3, 28)
            c.set_source_rgb(*INK)
            c.fill()
        bc = hexc("27a35a") if highlight else WIFI_BLUE
        shape(c, rect_pts(-70, 20, 140, 46, 22), bc, lw=3, amp=0, seed=216)
        text(c, "CONNECT", 0, 43, 22, (1, 1, 1), font="Fredoka", seed=217)
        for r in range(3):       # keyboard
            for k_ in range(9 - r):
                c.rectangle(-90 + r * 10 + k_ * 20, 96 + r * 26, 17, 22)
        c.set_source_rgb(*hexc("dfe3ea"))
        c.fill()
    return draw


def screen_connecting(T, t0):
    def draw(c):
        c.set_source_rgb(*hexc("f6f7fb"))
        c.paint()
        status_bar(c, 1, 0)
        for i in range(8):
            a = i * math.pi / 4 + (T - t0) * 8
            c.arc(math.cos(a) * 40, 10 + math.sin(a) * 40, 9, 0, 2 * math.pi)
            c.set_source_rgba(*WIFI_BLUE, (i + 1) / 8)
            c.fill()
        text(c, "Connecting...", 0, 100, 24, INK, font="Fredoka", seed=218)
    return draw


def screen_connected(notifs=0, T=0.0):
    def draw(c):
        c.set_source_rgb(*hexc("f6f7fb"))
        c.paint()
        status_bar(c, 1, 3)
        if notifs <= 0:
            shape(c, ellipse_pts(0, 0, 60, 60, 16), hexc("27a35a"), lw=4, amp=0.3, seed=219)
            stroke_path(c, [(-26, 2), (-6, 24), (30, -22)], 12, (1, 1, 1), amp=0.2, seed=220)
            text(c, "CONNECTED!", 0, 100, 26, hexc("27a35a"), font="Luckiest Guy", seed=221)
        else:
            cols = ("3a6fd8", "e2508f", "27a35a", "f0a020", "8a5cc7", "dc4a34")
            n = int(notifs)
            for i in range(min(n, 7)):
                y = -120 + i * 44
                shape(c, rect_pts(-86, y, 172, 38, 10), (1, 1, 1), lw=2.5, amp=0, line=(0.8, 0.8, 0.85), seed=222)
                c.arc(-66, y + 19, 12, 0, 2 * math.pi)
                c.set_source_rgb(*hexc(cols[(i + n) % 6]))
                c.fill()
                c.rectangle(-46, y + 12, 100 - (i * 13 % 40), 6)
                c.rectangle(-46, y + 22, 70 - (i * 7 % 30), 5)
                c.set_source_rgb(0.6, 0.6, 0.65)
                c.fill()
            shape(c, ellipse_pts(70, -130, 30, 22, 12), RED, lw=3, amp=0, seed=223)
            text(c, f"{min(999, n * 7)}+", 70, -130, 18, (1, 1, 1), font="Fredoka", seed=224)
    return draw


def screen_battery(pct=0, dim=0.0):
    def draw(c):
        c.set_source_rgb(*hexc("f6f7fb"))
        c.paint()
        battery(c, 0, 0, 2.0, pct)
        text(c, f"{pct}%", 0, 80, 40, RED, font="Luckiest Guy", seed=225)
        if dim:
            c.set_source_rgba(0, 0, 0, dim)
            c.paint()
    return draw


def screen_dead(reflect=None):
    def draw(c):
        c.set_source_rgb(*hexc("15161a"))
        c.paint()
        c.move_to(-96, -60)
        c.line_to(-20, -180)
        c.line_to(10, -180)
        c.line_to(-96, 0)
        c.close_path()
        c.set_source_rgba(1, 1, 1, 0.08)
        c.fill()
        if reflect:
            reflect(c)
    return draw


def screen_boot(T, t0):
    def draw(c):
        lt = T - t0
        c.set_source_rgb(*hexc("15161a"))
        c.paint()
        if lt > 0.15:
            C.dino_doodle(c, 0, 10, 0.55, color=(1, 1, 1))
    return draw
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
