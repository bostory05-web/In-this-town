"""Sets + the email client for REPLY ALL. Static backgrounds are painted once and cached."""
import math
import cairo
from toon import INK, STATE, hexc, shape, stroke_path, ellipse_pts, rect_pts, text, text_width, clamp, lerp
import cast as C

LW = C.LW
WALL = hexc("f6e6be")
WALL_DK = hexc("ead39f")
PANEL = hexc("9fb3c8")        # cubicle partition fabric
PANEL_DK = hexc("8399b0")
PANEL_TRIM = hexc("dfe3e8")
CARPET = hexc("6f7f99")
DESK = hexc("d9a56a")
DESK_DK = hexc("b9844a")
GLASS = (0.72, 0.88, 0.95, 0.55)
MON = hexc("2d2f38")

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


def rectf(c, x, y, w, h, col, lw=LW, r=0, seed=0):
    shape(c, rect_pts(x, y, w, h, r), col, lw=lw, amp=0.5, seed=seed)


# ------------------------------------------------------------------ pieces
def window(c, x, y, w, h, blinds=0.45, seed=0):
    rectf(c, x - 14, y - 14, w + 28, h + 28, hexc("f4f4f2"), seed=seed)
    g = cairo.LinearGradient(0, y, 0, y + h)
    g.add_color_stop_rgb(0, *hexc("9fd3ee"))
    g.add_color_stop_rgb(1, *hexc("d6eef8"))
    c.rectangle(x, y, w, h)
    c.set_source(g)
    c.fill()
    for i in range(3):     # far skyline
        bx = x + 20 + i * w / 3
        c.rectangle(bx, y + h * (0.45 + 0.12 * (i % 2)), w / 3 - 40, h)
        c.set_source_rgba(0.55, 0.7, 0.82, 0.6)
        c.fill()
    c.save()
    c.rectangle(x, y, w, h)
    c.clip()
    for i in range(int(h * blinds / 22)):
        c.rectangle(x, y + i * 22, w, 15)
    c.set_source_rgb(*hexc("eef0f2"))
    c.fill()
    c.restore()
    stroke_path(c, [(x + w / 2, y), (x + w / 2, y + h)], LW, amp=0.4, seed=seed + 1)
    shape(c, rect_pts(x, y, w, h), None, lw=LW, amp=0.4, seed=seed + 2)


def wall_clock(c, x, y, r=60, seed=0):
    shape(c, ellipse_pts(x, y, r, r, 20), (1, 1, 1), lw=LW + 1, amp=0.4, seed=seed)
    for i in range(12):
        a = i * math.pi / 6
        stroke_path(c, [(x + math.cos(a) * r * 0.78, y + math.sin(a) * r * 0.78),
                        (x + math.cos(a) * r * 0.9, y + math.sin(a) * r * 0.9)], 3, amp=0, seed=0)


def clock_hands(ctx, x, y, r, t):
    for L, a, w in ((r * 0.5, t * 0.05 - 1.2, 6), (r * 0.75, t * 0.6 - 2.0, 4)):
        stroke_path(ctx, [(x, y), (x + math.cos(a) * L, y + math.sin(a) * L)], w, amp=0, seed=0)


def poster_dino(c, x, y, w=220, h=290, seed=0, caption="BE BOLD"):
    rectf(c, x, y, w, h, hexc("fff7e6"), seed=seed)
    rectf(c, x + 14, y + 14, w - 28, h - 80, hexc("ffd36b"), lw=3, seed=seed + 1)
    C.dino_doodle(c, x + w / 2 + 10, y + h / 2 - 10, w / 330, happy=True)
    text(c, caption, x + w / 2, y + h - 36, w * 0.15, hexc("d6402f"), seed=seed)


def partition(c, x, y, w, h, seed=0, pins=True):
    """Cubicle partition seen face-on: fabric panel + light trim cap."""
    rectf(c, x, y, w, h, PANEL, seed=seed)
    for i in range(1, int(w // 160)):
        stroke_path(c, [(x + i * w / int(w // 160), y + 8), (x + i * w / int(w // 160), y + h)], 3, PANEL_DK, amp=0.3,
                    seed=seed + i)
    rectf(c, x - 8, y - 18, w + 16, 26, PANEL_TRIM, seed=seed + 20, r=6)


def desk_front(c, x, y, w, h=60, legs=260, seed=0):
    rectf(c, x, y, w, h, DESK, seed=seed)
    stroke_path(c, [(x + 10, y + 16), (x + w - 10, y + 16)], 3, DESK_DK, amp=0.3, seed=seed + 1)
    for lx in (x + 30, x + w - 70):
        rectf(c, lx, y + h, 40, legs, hexc("8e8f98"), seed=seed + 2)


def monitor_back(c, x, y, w=260, h=180, seed=0):
    """A monitor seen from behind (stand + case)."""
    rectf(c, x - 18, y + h - 10, 36, 70, hexc("5b5e69"), seed=seed)
    rectf(c, x - 70, y + h + 50, 140, 22, hexc("5b5e69"), seed=seed + 1, r=8)
    rectf(c, x - w / 2, y, w, h, MON, seed=seed + 2, r=12)
    rectf(c, x - w * 0.25, y + h * 0.25, w * 0.5, h * 0.4, hexc("3a3d48"), lw=3, seed=seed + 3, r=10)


def monitor_front(c, x, y, w=300, h=200, screen=None, seed=0, glow=None, off=0.0):
    """Monitor facing the camera; `screen(ctx, w, h)` draws the screen contents."""
    rectf(c, x - 18, y + h - 10, 36, 70, hexc("5b5e69"), seed=seed)
    rectf(c, x - 80, y + h + 50, 160, 22, hexc("5b5e69"), seed=seed + 1, r=8)
    rectf(c, x - w / 2 - 14, y - 14, w + 28, h + 28, MON, seed=seed + 2, r=12)
    c.save()
    c.rectangle(x - w / 2, y, w, h)
    c.clip()
    c.translate(x - w / 2, y)
    c.set_source_rgb(*hexc("f2f5fa"))
    c.paint()
    if screen:
        screen(c, w, h)
    if off > 0:
        c.set_source_rgba(0.06, 0.06, 0.08, off)
        c.paint()
    c.restore()


def mini_mail(c, w, h, dino=True):
    """Tiny email client for background monitors."""
    c.set_source_rgb(*hexc("3a6fd8"))
    c.rectangle(0, 0, w, h * 0.16)
    c.fill()
    for i in range(4):
        c.set_source_rgb(*(hexc("dfe7f5") if i else hexc("fff2b3")))
        c.rectangle(8, h * 0.22 + i * h * 0.19, w - 16, h * 0.15)
        c.fill()
    if dino:
        C.dino_doodle(c, w * 0.8, h * 0.36, w / 1400, happy=True)


def socket(c, x, y, seed=0):
    rectf(c, x - 40, y - 55, 80, 110, (1, 1, 1), lw=4, seed=seed, r=8)
    for dy in (-22, 22):
        for dx in (-10, 10):
            c.rectangle(x + dx - 3, y + dy - 9, 6, 18)
    c.set_source_rgb(*INK)
    c.fill()


# ------------------------------------------------------------------ backgrounds
def _gus_cubicle(c):
    """Behind Gus at his desk (1400 x 2200, desk top at y=1500)."""
    c.set_source_rgb(*WALL)
    c.paint()
    for i in range(0, 1400, 140):
        stroke_path(c, [(i, 0), (i, 900)], 3, WALL_DK, amp=0.3, seed=i)
    window(c, 140, 150, 520, 420, seed=1)
    wall_clock(c, 1050, 260, 70, seed=3)
    poster_dino(c, 820, 400, 200, 260, seed=4)
    partition(c, -20, 760, 1440, 1000, seed=5)
    # pinned stuff on the partition
    C.sticky(c, 230, 950, 1.0, -0.1, seed=1)
    C.sticky(c, 340, 1010, 0.9, 0.12, hexc("9be3ff"), seed=2)
    rectf(c, 1000, 880, 200, 150, (1, 1, 1), lw=4, seed=6)      # photo of Gus + plant
    c.rectangle(1014, 894, 172, 122)
    c.set_source_rgb(*hexc("bfe3c4"))
    c.fill()
    C.plant(c, 1100, 1010, 0.32, seed=3)
    # calendar
    rectf(c, 560, 900, 220, 250, (1, 1, 1), lw=4, seed=7)
    rectf(c, 560, 900, 220, 52, hexc("d6402f"), lw=4, seed=8)
    for r in range(4):
        for k in range(5):
            c.rectangle(580 + k * 40, 970 + r * 42, 30, 32)
    c.set_source_rgb(*hexc("eeeeee"))
    c.fill()
    rectf(c, -20, 1500, 1440, 700, DESK, seed=9)
    stroke_path(c, [(-20, 1524), (1440, 1524)], 4, DESK_DK, amp=0.3, seed=10)


def gus_cubicle():
    return cached("gus_cub", 1400, 2200, _gus_cubicle)


WIDE_W, WIDE_H = 2400, 2400
GLASS_X0, GLASS_X1, GLASS_Y0, GLASS_Y1 = 1450, 2300, 380, 1180


def _office_wide_back(c):
    c.set_source_rgb(*WALL)
    c.paint()
    for i in range(0, WIDE_W, 160):
        stroke_path(c, [(i, 0), (i, 1200)], 3, WALL_DK, amp=0.3, seed=i)
    window(c, 120, 180, 420, 360, seed=11)
    window(c, 680, 180, 420, 360, seed=12)
    wall_clock(c, 1260, 260, 60, seed=13)
    # the boss's glass office (inside is drawn live, glass drawn by glass_front)
    rectf(c, GLASS_X0, GLASS_Y0, GLASS_X1 - GLASS_X0, GLASS_Y1 - GLASS_Y0, hexc("fbefd2"), seed=14)
    poster_dino(c, 1980, 450, 170, 220, seed=15, caption="RAWR")
    for i in range(3):     # dino figurines on a shelf
        rectf(c, 1560, 560, 260, 16, DESK_DK, lw=3, seed=16)
        C.dino_doodle(c, 1600 + i * 80, 540, 0.22 + 0.03 * i, color=[C.DINO, hexc("e88a3a"), hexc("6aa8e0")][i])
    c.set_source_rgb(*CARPET)
    c.rectangle(0, 1180, WIDE_W, WIDE_H - 1180)
    c.fill()
    stroke_path(c, [(0, 1180), (WIDE_W, 1180)], LW, amp=0.3, seed=17)


def office_wide_back():
    return cached("wide_back", WIDE_W, WIDE_H, _office_wide_back)


def glass_front(ctx, door_label=True, alpha=1.0):
    x0, x1, y0, y1 = GLASS_X0, GLASS_X1, GLASS_Y0, GLASS_Y1
    ctx.save()
    ctx.rectangle(x0, y0, x1 - x0, y1 - y0)
    ctx.set_source_rgba(*GLASS[:3], GLASS[3] * 0.55 * alpha)
    ctx.fill()
    for gx in (x0 + 60, x0 + 380):
        ctx.move_to(gx, y0 + 40)
        ctx.line_to(gx + 120, y0 + 40)
        ctx.line_to(gx + 20, y1 - 40)
        ctx.line_to(gx - 100, y1 - 40)
        ctx.close_path()
    ctx.set_source_rgba(1, 1, 1, 0.22 * alpha)
    ctx.fill()
    for xx in (x0, x0 + 320, x0 + 640, x1):
        stroke_path(ctx, [(xx, y0), (xx, y1)], 12, hexc("c9ced6"), amp=0, seed=0)
        stroke_path(ctx, [(xx, y0), (xx, y1)], 3, INK, amp=0, seed=0)
    stroke_path(ctx, [(x0, y0), (x1, y0)], 14, hexc("c9ced6"), amp=0, seed=0)
    shape(ctx, rect_pts(x0, y0, x1 - x0, y1 - y0), None, lw=LW, amp=0.3, seed=18)
    if door_label:
        shape(ctx, rect_pts(x0 + 380, y0 + 80, 180, 50, 6), hexc("f7f2e6"), lw=3.5, amp=0.3, seed=19)
        text(ctx, "THE BOSS", x0 + 470, y0 + 106, 30, INK, font="Fredoka", seed=5)
    ctx.restore()


ROWS = [  # (partition top y, height, scale for the people in this row, x positions of desks)
    (1060, 220, 0.42, [180, 560, 940, 1320]),
    (1330, 320, 0.62, [120, 620, 1120, 1620, 2120]),
    (1700, 480, 0.95, [260, 1000, 1740]),
]


def cubicle_row(ctx, r, people=None, mon_screen=None):
    """people(ctx, i, x, waist_y, s) draws the occupant of desk i (behind the partition)."""
    top, hgt, s, xs = ROWS[r]
    for i, x in enumerate(xs):
        if people:
            people(ctx, i, x, top + hgt * 0.35, s)
        mw = 300 * s
        monitor_back(ctx, x + 170 * s, top - 120 * s * 1.1 - 40 * s, mw, mw * 0.62, seed=40 + i + r * 10) \
            if r < 2 else None
    partition(ctx, -40, top, WIDE_W + 80, hgt, seed=60 + r, pins=False)
    if r == 2:
        for i, (sx_, col) in enumerate(((700, "ffe666"), (820, "9be3ff"), (1480, "ffb3c7"), (2160, "ffe666"))):
            C.sticky(ctx, sx_, top + 120 + 40 * (i % 2), 0.9, 0.12 * (-1) ** i, hexc(col), seed=30 + i)
        for i, x in enumerate(xs):
            shape(ctx, rect_pts(x - 90, top + 300, 180, 54, 6), hexc("f7f2e6"), lw=3.5, amp=0.3, seed=80 + i)
            text(ctx, ["DANA", "GUS", "MO"][i % 3], x, top + 328, 32, INK, font="Fredoka", seed=81 + i)


def _boss_office(c):
    """Inside the boss's office (1400 x 2200). Desk top at y=1450."""
    c.set_source_rgb(*hexc("fbefd2"))
    c.paint()
    for i in range(0, 1400, 140):
        stroke_path(c, [(i, 0), (i, 1100)], 3, WALL_DK, amp=0.3, seed=i)
    poster_dino(c, 860, 240, 300, 380, seed=21, caption="RAWR")
    rectf(c, 120, 520, 520, 18, DESK_DK, lw=4, seed=22)
    for i, col in enumerate((C.DINO, hexc("e88a3a"), hexc("6aa8e0"), hexc("c56ad8"))):
        C.dino_doodle(c, 190 + i * 120, 500, 0.32 + 0.04 * (i % 2), color=col)
    rectf(c, 120, 300, 240, 170, (1, 1, 1), lw=4, seed=23)      # framed certificate
    text(c, "BOSS", 240, 360, 40, hexc("d6402f"), seed=6)
    text(c, "of the year", 240, 410, 26, INK, font="Fredoka", seed=7)
    c.set_source_rgb(*hexc("c7b48f"))
    c.rectangle(0, 1100, 1400, 1100)
    c.fill()
    stroke_path(c, [(0, 1100), (1400, 1100)], LW, amp=0.3, seed=24)


def boss_office():
    return cached("boss_off", 1400, 2200, _boss_office)


def boss_desk(ctx, x0=-20, top=1450, w=1440, plate=True):
    shape(ctx, rect_pts(x0, top, w, 760), DESK, lw=LW, amp=0.5, seed=25)
    stroke_path(ctx, [(x0, top + 26), (x0 + w, top + 26)], 4, DESK_DK, amp=0.3, seed=26)
    if plate:
        shape(ctx, [(560, top + 120), (840, top + 120), (860, top + 200), (540, top + 200)], hexc("3c3a44"), lw=4,
              amp=0.3, seed=27, smooth=False)
        text(ctx, "THE BOSS", 700, top + 162, 40, C.GOLD, font="Luckiest Guy", seed=8)


# ------------------------------------------------------------------ the email client
UI_BLUE = hexc("3a6fd8")
UI_RED = hexc("e0413a")


def email_screen(c, w, h, to_text, subject, body, typed=None, cursor=None, click=0.0, sent=0.0, hot_to=0.0,
                 dino=1.0, title="New Message", body2=None, reply=False):
    """Full-screen compose window. w,h in px. typed: number of body characters shown (None = all).
    cursor: (x, y) mouse pointer in screen px. hot_to: 0..1 red pulse on the To field."""
    t = STATE["t"]
    c.set_source_rgb(*hexc("eef2f8"))
    c.paint()
    # title bar
    c.set_source_rgb(*hexc("2b2f3a"))
    c.rectangle(0, 0, w, h * 0.075)
    c.fill()
    text(c, title, 40, h * 0.0375, h * 0.03, (1, 1, 1), font="Inter", align="left")
    for i, col in enumerate(("ff5f57", "febc2e", "28c840")):
        c.arc(w - 60 - i * 50, h * 0.0375, 13, 0, 2 * math.pi)
        c.set_source_rgb(*hexc(col))
        c.fill()
    fs = h * 0.034
    y = h * 0.13
    # To:
    if hot_to > 0:
        pulse = 0.5 + 0.5 * math.sin(t * 14)
        c.set_source_rgba(1, 0.25, 0.2, (0.18 + 0.2 * pulse) * hot_to)
        c.rectangle(0, y - fs * 1.1, w, fs * 2.2)
        c.fill()
    text(c, "To:", 40, y, fs, (0.45, 0.47, 0.55), font="Inter", align="left")
    chip_x = 40 + text_width(c, "To: ", fs, "Inter") + 10
    cw = text_width(c, to_text, fs * 0.92, "Inter") + 50
    shape(c, rect_pts(chip_x, y - fs * 0.85, cw, fs * 1.7, fs * 0.8),
          hexc("ffd9d6") if hot_to > 0.3 else hexc("dce6fb"), lw=2.5, amp=0.2,
          line=UI_RED if hot_to > 0.3 else UI_BLUE, seed=700)
    text(c, to_text, chip_x + 25, y, fs * 0.92, UI_RED if hot_to > 0.3 else UI_BLUE, font="Inter", align="left")
    if hot_to > 0.3:
        stroke_path(c, [(chip_x, y + fs * 1.05), (chip_x + cw * 0.5, y + fs * 1.15), (chip_x + cw, y + fs * 1.02)],
                    6 * hot_to, UI_RED, amp=1.5, seed=701)
    stroke_path(c, [(30, y + fs * 1.4), (w - 30, y + fs * 1.4)], 2, (0.82, 0.84, 0.88), amp=0, seed=0)
    y2 = y + fs * 2.9
    text(c, "Subject:", 40, y2, fs, (0.45, 0.47, 0.55), font="Inter", align="left")
    text(c, subject, 40 + text_width(c, "Subject: ", fs, "Inter") + 6, y2, fs, INK, font="Inter", align="left")
    stroke_path(c, [(30, y2 + fs * 1.4), (w - 30, y2 + fs * 1.4)], 2, (0.82, 0.84, 0.88), amp=0, seed=0)
    # body
    by = y2 + fs * 3.4
    bfs = h * 0.05
    shown = body if typed is None else body[: int(typed)]
    text(c, shown, 40, by, bfs, INK, font="Inter", align="left")
    if typed is not None and int(t * 2.5) % 2 == 0:
        cx = 40 + text_width(c, shown, bfs, "Inter") + 6
        c.rectangle(cx, by - bfs * 0.6, 4, bfs * 1.2)
        c.set_source_rgb(*INK)
        c.fill()
    if body2:
        text(c, body2, 40, by + bfs * 1.4, bfs * 0.8, (0.35, 0.37, 0.45), font="Inter", align="left")
    if dino > 0 and (typed is None or typed >= len(body)):
        C.dino_doodle(c, w * 0.5, by + bfs * 4.3, w / 700 * dino, happy=False)
    # send button
    bx, byy, bw, bh = 40, h * 0.86, w * 0.3, h * 0.08
    press = clamp(click) * (1 - clamp(click - 1))
    shape(c, rect_pts(bx, byy + press * 6, bw, bh, bh * 0.5), UI_BLUE if sent < 0.5 else hexc("27a35a"), lw=3,
          amp=0.2, seed=702)
    label = "Send" if sent < 0.5 else "Sent ✓"
    text(c, label, bx + bw / 2, byy + bh / 2 + press * 6, bh * 0.45, (1, 1, 1), font="Inter")
    text(c, "Reply All" if reply else "", bx + bw + 40, byy + bh / 2, bh * 0.32, (0.45, 0.47, 0.55), font="Inter",
         align="left")
    if cursor:
        mouse_pointer(c, cursor[0], cursor[1], h / 900)


def mouse_pointer(c, x, y, s=1.0):
    pts = [(0, 0), (0, 64), (16, 50), (28, 76), (40, 70), (28, 46), (48, 46)]
    shape(c, [(x + a * s, y + b * s) for a, b in pts], (1, 1, 1), lw=4 * s, amp=0, seed=0, smooth=False)


def phone_mail(c, frm, subj, show_dino=1.0, heart_pop=0.0, rawr=0.0):
    """Phone screen content (in phone-local coords, screen box -96..96 x -180..180)."""
    c.set_source_rgb(*hexc("f6f7fb"))
    c.paint()
    c.set_source_rgb(*UI_BLUE)
    c.rectangle(-96, -180, 192, 56)
    c.fill()
    text(c, "Inbox", -80, -150, 20, (1, 1, 1), font="Inter", align="left")
    text(c, frm, -80, -100, 15, INK, font="Inter", align="left")
    text(c, subj, -80, -78, 12, (0.4, 0.42, 0.5), font="Inter", align="left")
    stroke_path(c, [(-90, -64), (90, -64)], 1.5, (0.8, 0.8, 0.85), amp=0, seed=0)
    if show_dino > 0:
        C.dino_doodle(c, -10, 40, 0.75 * show_dino, happy=True)
    if heart_pop > 0:
        sc = heart_pop * (1 + 0.15 * math.sin(STATE["t"] * 12))
        C.heart(c, 52, -12, 0.75 * sc)
    if rawr > 0:
        text(c, "RAWR!", 0, 140, 30 * rawr, hexc("d6402f"), font="Luckiest Guy", seed=9)
