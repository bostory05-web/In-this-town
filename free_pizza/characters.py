"""Character + prop models. Every character is drawn from one parametric
model so the design stays identical in every shot."""
import math
import cairo
from toon import (INK, STATE, hexc, snoise, noise, shape, stroke_path, noodle, bend,
                  ellipse_pts, rect_pts, soft_shadow, text, spline, jit, clamp)

# ------------------------------------------------------------------ palette
SKIN = hexc("f3c79e")
SKIN_SH = hexc("e3a57f")
NOSE = hexc("eea98a")
HAIR = hexc("6e3d1c")
HAIR_HI = hexc("8d5328")
JACKET = hexc("5f9e3a")
JACKET_DK = hexc("4a7f2b")
PANTS = hexc("3d4263")
SHOE = hexc("5a3622")
TANK = hexc("f6f2e6")
COAT = hexc("c9a66b")
COAT_DK = hexc("a8864f")
BOX = hexc("dcae64")
BOX_DK = hexc("b98a43")
RED = hexc("d6402f")
WHITE = (1, 1, 1)

GUS = dict(
    face=0.25, eyes=1.0, look=(0.0, 0.0), lid=0.0, brow=0.0, brow_y=0.0,
    mouth="smile", mw=1.0, jacket=True, glasses=False, stache=None, hat=None,
    coat=False, coat_wob=0.0, coat_lumps=0.0, la=(-120, -250), ra=(120, -250),
    hl="open", hr="open", walk=None, tiptoe=0.0, squash=1.0, lean=0.0, evil=0.0,
    blush=0.0, sweat=0.0, tear=0.0, sparkle=0.0, hold=None, head_tilt=0.0,
    bob=0.0, sad=0.0, wiggle=0.0,
)


def gus(ctx, x, y, s=1.0, flip=False, **kw):
    p = dict(GUS)
    p.update(kw)
    t = STATE["t"]
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(-s if flip else s, s)
    soft_shadow(ctx, 0, 0, 150, 26, 0.28)
    ctx.rotate(p["lean"])
    ctx.scale(1 / p["squash"] ** 0.5, p["squash"])
    ctx.translate(0, -p["bob"])

    # ---- legs
    hipL, hipR = (-30, -150), (30, -150)
    if p["walk"] is not None:
        ph = p["walk"]
        fl = (-15 + 55 * math.sin(ph), -max(0, math.cos(ph)) * 30)
        fr = (15 + 55 * math.sin(ph + math.pi), -max(0, math.cos(ph + math.pi)) * 30)
    else:
        fl, fr = (-42, 0), (42, 0)
    tip = p["tiptoe"]
    fl = (fl[0], fl[1] - tip * 30)
    fr = (fr[0], fr[1] - tip * 30)
    if not p["coat"]:
        for hip, ft, sd in ((hipL, fl, 1), (hipR, fr, 2)):
            noodle(ctx, bend(hip, ft, 8 * (1 if sd == 1 else -1)), 20, PANTS, seed=sd)
    for ft, sd in ((fl, 3), (fr, 4)):
        ctx.save()
        ctx.translate(ft[0] + 14, ft[1] - 4)
        ctx.rotate(-tip * 0.6)
        shape(ctx, ellipse_pts(0, 0, 40, 19, 12), SHOE, lw=5, seed=sd)
        ctx.restore()

    # ---- arms behind body when coat (sleeves drawn later) -> draw arms after torso
    def arm(shoulder, hand, hstyle, sd, sleeve):
        b = 18 if hand[0] < shoulder[0] else -18
        pts = bend(shoulder, hand, b)
        if sleeve is None:
            noodle(ctx, pts, 14, SKIN, seed=sd)
        else:
            noodle(ctx, pts, 34, sleeve, seed=sd)
            shape(ctx, ellipse_pts(hand[0], hand[1], 22, 22, 10), sleeve, lw=5, seed=sd + 1)
        hand_shape(ctx, hand, hstyle, sd, shoulder)

    # ---- torso
    if p["coat"]:
        draw_coat(ctx, p, t)
        sleeve = COAT
    elif p["jacket"]:
        jk = [(-70, -372), (0, -380), (70, -372), (98, -300), (112, -190), (115, -122),
              (40, -118), (-40, -118), (-115, -122), (-112, -190), (-98, -300)]
        shape(ctx, jk, JACKET, lw=6.5, seed=10, shade=(-16, -8, 0.22))
        # lapels + zipper + pockets
        stroke_path(ctx, [(0, -372), (2, -250), (-2, -122)], 4, seed=11)
        shape(ctx, [(-36, -376), (0, -330), (-6, -372)], JACKET_DK, lw=4, seed=12)
        shape(ctx, [(36, -376), (0, -330), (6, -372)], JACKET_DK, lw=4, seed=13)
        stroke_path(ctx, [(-90, -200), (-40, -200)], 4, seed=14)
        stroke_path(ctx, [(40, -200), (90, -200)], 4, seed=15)
        sleeve = JACKET
    else:
        tk = [(-50, -360), (-28, -364), (-20, -330), (20, -330), (28, -364), (50, -360),
              (58, -250), (62, -140), (-62, -140), (-58, -250)]
        shape(ctx, tk, TANK, lw=6, seed=16, shade=(-10, -6, 0.15))
        noodle(ctx, [(-58, -140), (0, -136), (58, -140)], 6, PANTS, seed=17)
        sleeve = None

    shL = (-80, -345) if sleeve is not None else (-52, -345)
    shR = (80, -345) if sleeve is not None else (52, -345)
    arm(shL, p["la"], p["hl"], 20, sleeve)

    # ---- neck + head
    ctx.save()
    ctx.translate(0, -390)
    ctx.rotate(p["head_tilt"])
    ctx.translate(0, 390)
    if not p["coat"]:
        shape(ctx, rect_pts(-22, -420, 44, 60), SKIN, lw=5, seed=30)
    draw_gus_head(ctx, p, t)
    ctx.restore()
    if p["coat"]:
        draw_collar(ctx, p, t)
    arm(shR, p["ra"], p["hr"], 25, sleeve)
    if p["hold"]:
        p["hold"](ctx)
    ctx.restore()


def hand_shape(ctx, hand, style, sd, shoulder=(0, 0)):
    hx, hy = hand
    if style == "none":
        return
    ang = math.atan2(hy - shoulder[1], hx - shoulder[0])
    ctx.save()
    ctx.translate(hx, hy)
    if style == "thumb":
        shape(ctx, ellipse_pts(0, 0, 24, 21, 10), SKIN, lw=5, seed=sd + 2)
        shape(ctx, rect_pts(-8, -58, 17, 48, 8), SKIN, lw=5, seed=sd + 3)
        for i in range(3):
            stroke_path(ctx, [(-14, -6 + i * 8), (12, -6 + i * 8)], 3, seed=sd + i)
    elif style == "point":
        ctx.rotate(ang)
        shape(ctx, ellipse_pts(4, 0, 24, 20, 10), SKIN, lw=5, seed=sd + 2)
        shape(ctx, rect_pts(14, -8, 54, 16, 8), SKIN, lw=5, seed=sd + 3)
    elif style == "fist":
        shape(ctx, ellipse_pts(0, 0, 24, 22, 10), SKIN, lw=5, seed=sd + 2)
    else:
        ctx.rotate(ang)
        shape(ctx, [(0, -20), (30, -24), (50, -12), (54, 6), (40, 22), (8, 22), (-4, 4)], SKIN, lw=5,
              seed=sd + 2)
        shape(ctx, ellipse_pts(14, -26, 11, 16, 8, rot=-0.5), SKIN, lw=4.5, seed=sd + 3)
        stroke_path(ctx, [(30, -4), (48, -2)], 3, seed=sd + 4)
        stroke_path(ctx, [(30, 8), (46, 10)], 3, seed=sd + 5)
    ctx.restore()


def draw_gus_head(ctx, p, t):
    f = p["face"]
    fx = f * 38
    HC = (0, -575)
    # ears
    for sx, sd in ((-1, 31), (1, 32)):
        ex = HC[0] + sx * (166 - (f * sx) * 25)
        shape(ctx, ellipse_pts(ex, -560, 30, 40, 10), SKIN, lw=5.5, seed=sd)
        stroke_path(ctx, [(ex - sx * 4, -578), (ex + sx * 8, -560), (ex - sx * 2, -545)], 3.5, seed=sd)
    head = ellipse_pts(HC[0], HC[1], 172, 190, 22, wob=0.02, seed=33)
    head = [(x, y + (12 if y > HC[1] + 100 else 0)) for x, y in head]
    shape(ctx, head, SKIN, lw=7, seed=34, shade=(-f * 18 - 14, -14, 0.18))

    # evil shadow over the brow line
    if p["evil"] > 0:
        ctx.save()
        spline(ctx, jit(head, 2.2, 34))
        ctx.clip()
        g = cairo.LinearGradient(0, -760, 0, -470)
        g.add_color_stop_rgba(0, 0.18, 0.05, 0.25, 0.75 * p["evil"])
        g.add_color_stop_rgba(1, 0.18, 0.05, 0.25, 0.0)
        ctx.set_source(g)
        ctx.paint()
        ctx.restore()

    # cheeks / blush
    if p["blush"] > 0:
        for cx in (fx - 105, fx + 95):
            ctx.save()
            ctx.translate(cx, -500)
            ctx.scale(1, 0.55)
            ctx.arc(0, 0, 34, 0, 2 * math.pi)
            ctx.set_source_rgba(0.95, 0.42, 0.45, 0.45 * p["blush"])
            ctx.fill()
            ctx.restore()

    # eyes (slightly crooked: different sizes and heights)
    es = p["eyes"]
    eyes = [(fx - 64, -595, 44, 52, 41), (fx + 60, -583, 37, 45, 42)]
    lx, ly = p["look"]
    for ex, ey, rx, ry, sd in eyes:
        rx2, ry2 = rx * es, ry * es
        shape(ctx, ellipse_pts(ex, ey, rx2, ry2, 14), WHITE, lw=5.5, seed=sd)
        pr = (14 + 10 * p["sparkle"]) * (es ** 0.6)
        px = ex + lx * (rx2 - pr - 6)
        py = ey + ly * (ry2 - pr - 6)
        ctx.arc(px, py, pr, 0, 2 * math.pi)
        ctx.set_source_rgb(*INK)
        ctx.fill()
        ctx.arc(px + pr * 0.35, py - pr * 0.4, pr * 0.32, 0, 2 * math.pi)
        ctx.set_source_rgb(1, 1, 1)
        ctx.fill()
        if p["sparkle"] > 0:
            ctx.arc(px - pr * 0.35, py + pr * 0.35, pr * 0.16, 0, 2 * math.pi)
            ctx.fill()
        if p["tear"] > 0:
            ctx.save()
            spline(ctx, ellipse_pts(ex, ey, rx2 - 3, ry2 - 3, 14))
            ctx.clip()
            wl = ey + ry2 - 2 * ry2 * 0.45 * clamp(p["tear"] * 2)
            wpts = [(ex - rx2 - 5, wl + 3 * math.sin(t * 9)), (ex, wl - 3 * math.sin(t * 9)),
                    (ex + rx2 + 5, wl + 3 * math.sin(t * 9 + 1)), (ex + rx2 + 5, ey + ry2 + 5),
                    (ex - rx2 - 5, ey + ry2 + 5)]
            spline(ctx, wpts)
            ctx.set_source_rgba(0.45, 0.75, 1.0, 0.55)
            ctx.fill()
            ctx.restore()
        if p["lid"] > 0:
            ctx.save()
            spline(ctx, ellipse_pts(ex, ey, rx2 + 1, ry2 + 1, 14))
            ctx.clip()
            ctx.rectangle(ex - rx2 - 10, ey - ry2 - 10, rx2 * 2 + 20, (ry2 * 2 + 10) * p["lid"])
            ctx.set_source_rgb(*SKIN)
            ctx.fill()
            ctx.restore()
            ly2 = ey - ry2 + (ry2 * 2) * p["lid"]
            stroke_path(ctx, [(ex - rx2, ly2), (ex, ly2 + 3), (ex + rx2, ly2)], 5, seed=sd)
            shape(ctx, ellipse_pts(ex, ey, rx2, ry2, 14), None, lw=5.5, seed=sd)

    # tears running down
    if p["tear"] > 0.5:
        u = (p["tear"] - 0.5) * 2
        ex, ey = eyes[0][0], eyes[0][1] + eyes[0][3] * es
        stroke_path(ctx, [(ex - 10, ey), (ex - 14, ey + 60 * u), (ex - 12, ey + 120 * u)], 10,
                    (0.45, 0.75, 1.0, 0.8), seed=60)
        dy = ey + 125 * u + (t * 300 % 80)
        shape(ctx, [(ex - 12, dy - 22), (ex - 2, dy), (ex - 12, dy + 10), (ex - 22, dy)],
              (0.55, 0.82, 1.0), lw=3, seed=61)

    # eyebrows (huge)
    for i, (ex, ey, rx, ry, sd) in enumerate(eyes):
        sgn = 1 if i == 0 else -1
        by = ey - ry * es - 34 - p["brow_y"] - p["sad"] * -8
        ang = sgn * p["brow"] - sgn * p["sad"] * 0.45
        ctx.save()
        ctx.translate(ex + sgn * -4, by)
        ctx.rotate(ang)
        bw = 62
        brow = [(-bw, 6), (-bw * 0.6, -14), (0, -22), (bw * 0.6, -18), (bw, -2), (bw * 0.6, 12),
                (0, 10), (-bw * 0.6, 14)]
        shape(ctx, brow, HAIR, lw=5, seed=50 + i)
        ctx.restore()

    # mouth (under the nose)
    draw_mouth(ctx, fx - 4, -462, p["mouth"], p["mw"], t, p)

    # long nose drooping toward the facing side
    nd = 1 if f >= 0 else -1
    base = (fx + nd * 4, -560)
    tip = (fx + nd * (62 + abs(f) * 40), -478)
    ang = math.atan2(tip[1] - base[1], tip[0] - base[0])
    L = math.hypot(tip[0] - base[0], tip[1] - base[1])
    ctx.save()
    ctx.translate(base[0], base[1])
    ctx.rotate(ang)
    npts = [(-6, -14), (L * 0.5, -20), (L + 6, -26), (L + 26, -6), (L + 18, 22), (L * 0.5, 18), (-6, 12)]
    shape(ctx, npts, NOSE, lw=6, seed=55, shade=(0, -8, 0.15))
    ctx.arc(L + 8, -12, 7, 0, 2 * math.pi)
    ctx.set_source_rgba(1, 1, 1, 0.7)
    ctx.fill()
    ctx.restore()

    # sunglasses / moustaches
    if p["glasses"]:
        for ex, ey, rx, ry, sd in eyes:
            shape(ctx, rect_pts(ex - 56, ey - 34, 112, 74, 26), hexc("1d1a24"), lw=6, seed=70 + sd)
            stroke_path(ctx, [(ex - 30, ey - 14), (ex - 6, ey - 24)], 7, (1, 1, 1, 0.6), amp=0)
        stroke_path(ctx, [(eyes[0][0] + 56, eyes[0][1] - 8), (eyes[1][0] - 56, eyes[1][1] - 8)], 8)
        for i, (ex, ey, rx, ry, sd) in enumerate(eyes):
            sx = -1 if i == 0 else 1
            stroke_path(ctx, [(ex + sx * 56, ey - 10), (ex + sx * 110, ey - 6)], 7)
    if p["stache"] == "big":
        sx, sy = fx + nd * 30, -486
        ctx.save()
        ctx.translate(sx, sy)
        ctx.scale(1.35, 1.5)
        ctx.translate(-sx, -sy)
        st = [(sx - 95, sy + 6), (sx - 120, sy - 22), (sx - 98, sy - 30), (sx - 80, sy - 8),
              (sx - 40, sy - 26), (sx, sy - 16), (sx + 40, sy - 26), (sx + 80, sy - 8),
              (sx + 98, sy - 30), (sx + 120, sy - 22), (sx + 95, sy + 6), (sx + 40, sy + 12),
              (sx, sy + 4), (sx - 40, sy + 12)]
        shape(ctx, st, hexc("24170f"), lw=5, seed=80, amp=3)
        for i in range(6):
            stroke_path(ctx, [(sx - 70 + i * 28, sy - 12), (sx - 60 + i * 28, sy + 2)], 3,
                        (0.4, 0.3, 0.22), seed=81 + i)
        ctx.restore()
    elif p["stache"] == "tiny":
        sx, sy = fx - nd * 30, -494
        stroke_path(ctx, [(sx - 18, sy - 2), (sx + 18, sy - 2)], 13, hexc("101018"), amp=1.2, seed=85)

    # messy hair (or hat)
    draw_hair(ctx, p, HC)

    if p["sweat"] > 0:
        sx, sy = fx + 150, -690 + (t * 60 % 30)
        shape(ctx, [(sx, sy - 40), (sx + 18, sy), (sx, sy + 14), (sx - 18, sy)], (0.62, 0.86, 1.0),
              lw=4, seed=90)


def draw_hair(ctx, p, HC):
    hat = p["hat"]
    if hat != "fedora":
        pts = []
        n = 15
        for i in range(n + 1):
            a = math.radians(192 + i / n * 156)
            r = 186 if i % 2 == 0 else 240 + 18 * noise(i, 3)
            r += 8 * math.sin(STATE["t"] * 3 + i) * p["wiggle"]
            pts.append((HC[0] + math.cos(a) * r * 0.95, HC[1] + 10 + math.sin(a) * r))
        pts += [(HC[0] + 150, HC[1] - 70), (HC[0] + 60, HC[1] - 120), (HC[0] - 40, HC[1] - 105),
                (HC[0] - 150, HC[1] - 70)]
        shape(ctx, pts, HAIR, lw=6.5, seed=100, amp=2.5, smooth=False)
        for i in range(5):
            x0 = -100 + i * 50
            stroke_path(ctx, [(x0, -720), (x0 + 12, -680), (x0 + 4, -650)], 4, HAIR_HI, seed=101 + i)
        # stray strand
        stroke_path(ctx, [(10, -760), (30, -810), (60, -800)], 7, seed=110)
    if hat == "bucket":
        shape(ctx, [(-150, -690), (-120, -770), (-40, -805), (40, -805), (120, -770), (150, -690)],
              hexc("f2c230"), lw=6, seed=120, shade=(-10, -6, 0.2))
        shape(ctx, [(-200, -690), (-150, -710), (150, -710), (200, -690), (160, -662), (-160, -662)],
              hexc("e8b11f"), lw=6, seed=121)
        shape(ctx, rect_pts(-148, -722, 296, 26, 8), hexc("d6402f"), lw=4, seed=122)
    elif hat == "fedora":
        shape(ctx, [(-235, -660), (-170, -690), (170, -690), (235, -660), (180, -640), (-180, -640)],
              hexc("6b4a32"), lw=6, seed=130)
        shape(ctx, [(-140, -680), (-128, -790), (-60, -830), (0, -800), (60, -830), (128, -790), (140, -680)],
              hexc("7d5a3e"), lw=6, seed=131, shade=(-12, -6, 0.25))
        shape(ctx, rect_pts(-140, -716, 280, 34, 6), hexc("2b2030"), lw=4, seed=132)


def draw_mouth(ctx, mx, my, kind, mw, t, p):
    w = 60 * mw
    if kind == "smile":
        stroke_path(ctx, [(mx - w, my - 6), (mx, my + 22), (mx + w, my - 10)], 7, seed=140)
    elif kind == "flat":
        stroke_path(ctx, [(mx - w * 0.7, my + 6), (mx + w * 0.7, my + 4)], 7, seed=141)
    elif kind == "frown":
        stroke_path(ctx, [(mx - w * 0.8, my + 22), (mx, my), (mx + w * 0.8, my + 22)], 7, seed=142)
    elif kind == "wobble":
        pts = [(mx - w + i * w / 4, my + 16 - 14 * math.sin(i / 8 * math.pi) + 5 * math.sin(t * 30 + i * 1.7))
               for i in range(9)]
        stroke_path(ctx, pts, 7, amp=0.5, seed=143)
    elif kind == "O":
        shape(ctx, ellipse_pts(mx, my + 14, 22 * mw, 28 * mw, 12), hexc("5a1e1e"), lw=6, seed=144)
    elif kind == "innocent":
        stroke_path(ctx, [(mx - 22, my + 4), (mx - 11, my + 13), (mx, my + 5), (mx + 11, my + 13),
                          (mx + 22, my + 4)], 6, seed=145)
    elif kind in ("evil", "grin", "open"):
        ww = w * (1.6 if kind == "evil" else 1.25)
        up = 34 if kind == "evil" else 18
        depth = 60 if kind == "open" else 38
        pts = [(mx - ww, my - up), (mx - ww * 0.5, my + depth * 0.7), (mx, my + depth),
               (mx + ww * 0.5, my + depth * 0.7), (mx + ww, my - up), (mx, my + 4)]
        shape(ctx, pts, hexc("6a1f22"), lw=6.5, seed=146)
        ctx.save()
        spline(ctx, jit(pts, 2.2, 146))
        ctx.clip()
        if kind == "open":
            shape(ctx, ellipse_pts(mx, my + depth, 40, 22, 10), hexc("e46a6a"), lw=0, amp=0)
        ctx.rectangle(mx - ww, my - 40, ww * 2, 40 + (16 if kind == "evil" else 14))
        ctx.set_source_rgb(1, 1, 1)
        ctx.fill()
        for i in range(-3, 4):
            stroke_path(ctx, [(mx + i * ww / 4, my - 30), (mx + i * ww / 4, my + 16)], 3, seed=147 + i)
        ctx.restore()
        shape(ctx, pts, None, lw=6.5, seed=146)


def draw_coat(ctx, p, t):
    wob = p["coat_wob"]

    def w(x, y, i):
        return (x + wob * 22 * math.sin(t * 17 + y * 0.03 + i),
                y + wob * 8 * math.sin(t * 13 + i * 1.3))
    raw = [(-90, -380), (0, -386), (90, -380), (140, -300), (170, -180), (195, -60), (205, -18),
           (100, -8), (0, -6), (-100, -8), (-205, -18), (-195, -60), (-170, -180), (-140, -300)]
    pts = [w(x, y, i) for i, (x, y) in enumerate(raw)]
    shape(ctx, pts, COAT, lw=7, seed=200, shade=(-20, -10, 0.25))
    # lumps of hidden pizza boxes
    if p["coat_lumps"] > 0:
        for i, (lx, ly) in enumerate(((-110, -250), (120, -180), (-130, -110), (100, -300), (20, -90))):
            lx2, ly2 = w(lx, ly, i * 2)
            stroke_path(ctx, [(lx2 - 30, ly2 - 10), (lx2, ly2 - 22), (lx2 + 34, ly2 - 8)], 4.5,
                        COAT_DK, seed=210 + i)
    stroke_path(ctx, [w(4, -360, 1), w(10, -200, 2), w(6, -10, 3)], 5, seed=220)
    stroke_path(ctx, [w(-170, -200, 4), w(0, -205, 5), w(175, -200, 6)], 26, COAT_DK, amp=1, seed=221)
    stroke_path(ctx, [w(-170, -200, 4), w(0, -205, 5), w(175, -200, 6)], 4, seed=222)
    shape(ctx, rect_pts(*w(-20, -222, 5), 44, 40, 6), hexc("8a6a2c"), lw=4, seed=223)
    for i, by in enumerate((-320, -270, -150, -90)):
        bx, by2 = w(26, by, i)
        ctx.arc(bx, by2, 9, 0, 2 * math.pi)
        ctx.set_source_rgb(*hexc("6b4a32"))
        ctx.fill_preserve()
        ctx.set_source_rgb(*INK)
        ctx.set_line_width(3)
        ctx.stroke()


def draw_collar(ctx, p, t):
    shape(ctx, [(-150, -330), (-170, -420), (-125, -450), (-70, -400), (-40, -360)], COAT,
          lw=6.5, seed=230, shade=(10, 0, 0.18))
    shape(ctx, [(150, -330), (170, -420), (125, -450), (70, -400), (40, -360)], COAT,
          lw=6.5, seed=231, shade=(-10, 0, 0.18))


# ------------------------------------------------------------------ cashier
CASH = dict(look=(0, 0), lid=0.45, brow=0.0, brow_y=0.0, mouth="flat", squint=0.0,
            la=(-170, -330), ra=(170, -330), hl="open", hr="open", lean=0.0, confused=0.0,
            sweat=0.0, glow=0.0)

C_SKIN = hexc("c98c62")
C_SHIRT = hexc("e9e2d4")
C_STRIPE = hexc("d6402f")
C_HAIR = hexc("7b3fa0")


def cashier(ctx, x, y, s=1.0, **kw):
    p = dict(CASH)
    p.update(kw)
    t = STATE["t"]
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(s, s)
    ctx.rotate(p["lean"])
    # body: big pear shape with striped shirt + apron
    body = [(-110, -420), (0, -432), (110, -420), (180, -300), (210, -140), (190, 0), (-190, 0),
            (-210, -140), (-180, -300)]
    shape(ctx, body, C_SHIRT, lw=7, seed=300)
    ctx.save()
    spline(ctx, jit(body, 2.2, 300))
    ctx.clip()
    for i in range(-6, 7):
        ctx.rectangle(i * 40 - 9, -440, 18, 460)
    ctx.set_source_rgb(*C_STRIPE)
    ctx.fill()
    ctx.restore()
    shape(ctx, body, None, lw=7, seed=300, shade=None)
    shape(ctx, [(-120, -300), (120, -300), (150, 0), (-150, 0)], hexc("f7f3ea"), lw=6, seed=301)
    text(ctx, "SLICE", 0, -230, 56, hexc("d6402f"), wobble=1.5, seed=9)
    text(ctx, "PALACE", 0, -180, 40, hexc("2b6e8f"), wobble=1.5, seed=10)
    # name tag
    shape(ctx, rect_pts(70, -380, 70, 34, 6), hexc("f2c230"), lw=4, seed=302)

    def arm(sh, hand, style, sd):
        b = 22 if hand[0] < sh[0] else -22
        noodle(ctx, bend(sh, hand, b), 34, C_STRIPE, seed=sd)
        hand_shape(ctx, hand, style, sd, sh)
    arm((-140, -380), p["la"], p["hl"], 310)

    # head
    ctx.save()
    ctx.translate(0, 50)
    HC = (0, -640)
    # hair puffs
    for sx in (-1, 1):
        shape(ctx, ellipse_pts(sx * 175, -650, 70, 80, 12, wob=0.1, seed=320 + sx), C_HAIR, lw=6, seed=321 + sx)
    shape(ctx, ellipse_pts(HC[0], HC[1], 190, 172, 22, wob=0.02, seed=322), C_SKIN, lw=7, seed=323,
          shade=(-16, -14, 0.18))
    # freckles
    for i in range(6):
        fx = -110 + (i % 3) * 18 + (150 if i >= 3 else 0)
        ctx.arc(fx, -575 + (i % 2) * 14, 4, 0, 2 * math.pi)
        ctx.set_source_rgba(0.45, 0.25, 0.15, 0.6)
        ctx.fill()
    # eyes
    eyes = [(-70, -660, 46, 44), (70, -660, 46, 44)]
    lx, ly = p["look"]
    for i, (ex, ey, rx, ry) in enumerate(eyes):
        sz = 1 + (0.35 if i == 0 else -0.25) * p["confused"]
        rx2, ry2 = rx * sz, ry * sz
        shape(ctx, ellipse_pts(ex, ey, rx2, ry2, 14), WHITE, lw=5.5, seed=330 + i)
        pr = 14 * sz
        ctx.arc(ex + lx * (rx2 - pr - 6), ey + ly * (ry2 - pr - 6), pr, 0, 2 * math.pi)
        ctx.set_source_rgb(*INK)
        ctx.fill()
        lid = p["lid"] + (p["squint"] if i == 1 else p["squint"] * 0.3)
        lid = clamp(lid, 0, 0.9)
        if lid > 0:
            ctx.save()
            spline(ctx, ellipse_pts(ex, ey, rx2 + 1, ry2 + 1, 14))
            ctx.clip()
            ctx.rectangle(ex - rx2 - 10, ey - ry2 - 10, rx2 * 2 + 20, (ry2 * 2 + 10) * lid)
            ctx.set_source_rgb(*C_SKIN)
            ctx.fill()
            ctx.restore()
            ly2 = ey - ry2 + 2 * ry2 * lid
            stroke_path(ctx, [(ex - rx2, ly2), (ex, ly2 + 4), (ex + rx2, ly2)], 6, seed=335 + i)
    # unibrow
    by = -730 - p["brow_y"]
    b = p["brow"]
    cb = p["confused"]
    ub = [(-130, by + 10 - b * 10 + cb * 26), (-70, by - 14 - b * 4 + cb * 10), (0, by - 4 + b * 22),
          (70, by - 14 - b * 4 - cb * 24), (130, by + 10 - b * 10 - cb * 30),
          (70, by + 12 - b * 4 - cb * 24), (0, by + 20 + b * 22), (-70, by + 12 - b * 4 + cb * 10)]
    shape(ctx, ub, hexc("3a1f45"), lw=5, seed=340)
    # nose bulb
    shape(ctx, ellipse_pts(0, -590, 34, 30, 12), hexc("b87650"), lw=5.5, seed=341)
    draw_mouth(ctx, 0, -540, p["mouth"], 0.9, t, p)
    # paper hat
    shape(ctx, [(-150, -770), (-120, -930), (0, -950), (120, -930), (150, -770)], WHITE, lw=6, seed=350,
          shade=(-10, -6, 0.15))
    shape(ctx, rect_pts(-160, -800, 320, 42, 8), C_STRIPE, lw=5, seed=351)
    if p["sweat"] > 0:
        shape(ctx, [(170, -740), (188, -700), (170, -686), (152, -700)], (0.62, 0.86, 1.0), lw=4, seed=352)
    ctx.restore()
    arm((140, -380), p["ra"], p["hr"], 360)
    ctx.restore()


# ------------------------------------------------------------------ bird
def bird(ctx, x, y, s=1.0, flap=0.0, flip=False, carrying=False, look=(0.3, 0), beak_open=0.0):
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(-s if flip else s, s)
    if carrying:
        pizza_box(ctx, 0, 190, 330, rot=0.05)
        for sx in (-40, 40):
            stroke_path(ctx, [(sx, 40), (sx, 110)], 6, hexc("e8962e"), seed=401)
    wing_a = math.sin(flap) * 0.9
    ctx.save()
    ctx.translate(-10, -10)
    ctx.rotate(-0.4 - wing_a)
    shape(ctx, [(0, 0), (-60, -70), (-150, -90), (-120, -40), (-150, -20), (-80, 20)], hexc("b9bcc6"),
          lw=6, seed=402)
    ctx.restore()
    shape(ctx, ellipse_pts(0, 0, 100, 72, 16), hexc("e8eaf0"), lw=6.5, seed=403, shade=(-10, -12, 0.2))
    shape(ctx, [(-90, -10), (-170, -30), (-160, 10), (-95, 25)], hexc("9da0ab"), lw=5, seed=404)
    shape(ctx, ellipse_pts(70, -70, 58, 54, 14), hexc("e8eaf0"), lw=6, seed=405)
    shape(ctx, [(110, -80), (190, -62 + beak_open * -10), (118, -56)], hexc("f0a030"), lw=5, seed=406)
    if beak_open:
        shape(ctx, [(112, -54), (180, -40), (118, -44)], hexc("f0a030"), lw=5, seed=407)
    shape(ctx, ellipse_pts(88, -86, 18, 20, 10), WHITE, lw=4, seed=408)
    ctx.arc(88 + look[0] * 8, -86 + look[1] * 8, 8, 0, 2 * math.pi)
    ctx.set_source_rgb(*INK)
    ctx.fill()
    stroke_path(ctx, [(64, -112), (100, -104)], 7, seed=409)  # smug brow
    ctx.save()
    ctx.translate(-10, -10)
    ctx.rotate(0.3 + wing_a)
    shape(ctx, [(0, 0), (-40, -60), (-130, -100), (-110, -50), (-140, -20), (-70, 25)], hexc("cfd2da"),
          lw=6, seed=410)
    ctx.restore()
    ctx.restore()


# ------------------------------------------------------------------ props
def pizza_box(ctx, x, y, w=170, rot=0.0, open_lid=0.0, seed=0, label=True):
    """Front-ish view of a pizza box: top face + front band."""
    h = w * 0.24
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(rot)
    top = [(-w / 2, -h / 2), (-w / 2 + w * 0.08, -h / 2 - w * 0.16), (w / 2 - w * 0.08, -h / 2 - w * 0.16),
           (w / 2, -h / 2)]
    shape(ctx, top, BOX, lw=max(3, w * 0.03), seed=500 + seed, smooth=False, amp=1.5)
    front = [(-w / 2, -h / 2), (w / 2, -h / 2), (w / 2, h / 2), (-w / 2, h / 2)]
    shape(ctx, front, BOX_DK, lw=max(3, w * 0.03), seed=501 + seed, smooth=False, amp=1.5)
    if label:
        ctx.save()
        ctx.translate(0, -h / 2 - w * 0.08)
        ctx.scale(1, 0.32)
        ctx.arc(0, 0, w * 0.2, 0, 2 * math.pi)
        ctx.set_source_rgb(*RED)
        ctx.fill()
        ctx.restore()
        if w > 120:
            text(ctx, "PIZZA", 0, 0, w * 0.13, hexc("7a3d12"), wobble=0.5, seed=seed)
    ctx.restore()


def pizza(ctx, x, y, r=60, rot=0.0, seed=0, squash=0.45):
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(rot)
    ctx.scale(1, squash)
    shape(ctx, ellipse_pts(0, 0, r, r, 14, wob=0.04, seed=seed), hexc("e0a24a"), lw=6, seed=600 + seed)
    shape(ctx, ellipse_pts(0, 0, r * 0.82, r * 0.82, 14, wob=0.05, seed=seed + 1), hexc("f6d35b"), lw=0,
          seed=601 + seed)
    for i in range(6):
        a = i * 1.1 + seed
        rr = r * (0.25 + 0.4 * noise(seed, i))
        ctx.arc(math.cos(a) * rr, math.sin(a) * rr, r * 0.13, 0, 2 * math.pi)
        ctx.set_source_rgb(*hexc("c23a2c"))
        ctx.fill()
    ctx.restore()


def slice_(ctx, x, y, s=1.0, rot=0.0, seed=0):
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(rot)
    ctx.scale(s, s)
    shape(ctx, [(-50, -40), (50, -40), (0, 70)], hexc("f6d35b"), lw=5, seed=650 + seed)
    stroke_path(ctx, [(-54, -42), (0, -52), (54, -42)], 16, hexc("d9963f"), seed=651 + seed)
    for px, py in ((-18, -15), (16, -10), (0, 22)):
        ctx.arc(px, py, 9, 0, 2 * math.pi)
        ctx.set_source_rgb(*hexc("c23a2c"))
        ctx.fill()
    ctx.restore()


def disguise(ctx, kind, x, y, s=1.0, rot=0.0):
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(rot)
    ctx.scale(s, s)
    if kind == "stache":
        st = [(-70, 6), (-90, -18), (-70, -24), (-50, -4), (0, -16), (50, -4), (70, -24), (90, -18), (70, 6),
              (0, 8)]
        shape(ctx, st, hexc("24170f"), lw=4, seed=700)
    elif kind == "glasses":
        for sx in (-40, 40):
            shape(ctx, rect_pts(sx - 34, -22, 68, 44, 16), hexc("1d1a24"), lw=4, seed=701 + sx)
        stroke_path(ctx, [(-6, -6), (6, -6)], 6)
    elif kind == "wig":
        shape(ctx, ellipse_pts(0, 0, 80, 55, 14, wob=0.18, seed=3), hexc("f2d13a"), lw=5, seed=703)
    elif kind == "hat":
        shape(ctx, [(-90, 10), (-60, -60), (60, -60), (90, 10)], hexc("2f6fa8"), lw=5, seed=704)
        shape(ctx, rect_pts(-110, 0, 220, 22, 8), hexc("2f6fa8"), lw=5, seed=705)
    elif kind == "nose":
        shape(ctx, ellipse_pts(0, 0, 40, 30, 12), hexc("f07a7a"), lw=5, seed=706)
        for sx in (-50, 50):
            shape(ctx, ellipse_pts(sx, -20, 26, 22, 10), WHITE, lw=4, seed=707)
            stroke_path(ctx, [(sx - 26, -26), (sx + 26, -26)], 10, hexc("1d1a24"))
    ctx.restore()
