"""Cast for REPLY ALL, drawn to match the posted Awkward Cartoon Universe look:
thin clean ink, flat colour, round heads, long pink-tipped noses.

Every character is one parametric model, so it stays identical in every shot.
Coordinates: origin at the feet (or the waist for the seated/desk models), y up is negative.
"""
import math
import cairo
from toon import (INK, STATE, hexc, snoise, noise, shape, stroke_path, noodle, bend, ellipse_pts, rect_pts,
                  soft_shadow, text, spline, jit, clamp, lerp)

LW = 5.0           # standard outline weight
AMP = 1.1          # outline wobble: crisp, only a hint of boil

# ------------------------------------------------------------------ palette
SKIN = hexc("f7d1aa")
SKIN_SH = hexc("e8b48a")
NOSE_TIP = hexc("ef9a92")
HAIR = hexc("8a5428")
HAIR_DK = hexc("5c3517")
CARDI = hexc("4fa83d")
CARDI_DK = hexc("3c8a2e")
SHIRT = hexc("fbf8f0")
PANTS = hexc("2f3b73")
SHOE = hexc("6a3d1f")
WHITE = (1, 1, 1)
MOUTH = hexc("6a1f22")
SWEAT = (0.55, 0.82, 1.0)

B_SKIN = hexc("c48a5c")
B_HAIR = hexc("7d4aa6")
B_HAIR_DK = hexc("5b3283")
B_RED = hexc("dc4a34")
B_RED_DK = hexc("b5372a")
B_PINK = hexc("e2508f")
GOLD = hexc("f0c23a")
DINO = hexc("6cc04a")
DINO_DK = hexc("4c9a35")


def _eye(ctx, ex, ey, rx, ry, look, pupil, lid, lid_color, seed, sparkle=0.0):
    shape(ctx, ellipse_pts(ex, ey, rx, ry, 14), WHITE, lw=LW, amp=AMP, seed=seed)
    pr = 11 * pupil
    px = ex + look[0] * (rx - pr - 7)
    py = ey + look[1] * (ry - pr - 7)
    ctx.arc(px, py, pr, 0, 2 * math.pi)
    ctx.set_source_rgb(*INK)
    ctx.fill()
    if pupil >= 0.8:
        ctx.arc(px + pr * 0.35, py - pr * 0.4, pr * 0.3, 0, 2 * math.pi)
        ctx.set_source_rgb(1, 1, 1)
        ctx.fill()
    if sparkle:
        ctx.arc(px - pr * 0.3, py + pr * 0.35, pr * 0.18, 0, 2 * math.pi)
        ctx.set_source_rgb(1, 1, 1)
        ctx.fill()
    if lid > 0:
        ctx.save()
        spline(ctx, ellipse_pts(ex, ey, rx + 1, ry + 1, 14))
        ctx.clip()
        ctx.rectangle(ex - rx - 10, ey - ry - 10, rx * 2 + 20, (ry * 2 + 10) * lid)
        ctx.set_source_rgb(*lid_color)
        ctx.fill()
        ctx.restore()
        ly = ey - ry + 2 * ry * lid
        stroke_path(ctx, [(ex - rx, ly), (ex, ly + 3), (ex + rx, ly)], LW, amp=AMP * 0.6, seed=seed + 1)
        shape(ctx, ellipse_pts(ex, ey, rx, ry, 14), None, lw=LW, amp=AMP, seed=seed)


def mouth(ctx, mx, my, kind, w=46, t=0.0, open_=1.0):
    if kind == "smile":
        stroke_path(ctx, [(mx - w, my - 8), (mx, my + 16), (mx + w, my - 10)], LW + 0.5, amp=AMP, seed=140)
    elif kind == "smirk":
        stroke_path(ctx, [(mx - w * 0.6, my + 4), (mx + w * 0.3, my + 6), (mx + w * 0.9, my - 12)], LW + 0.5,
                    amp=AMP, seed=148)
    elif kind == "flat":
        stroke_path(ctx, [(mx - w * 0.55, my + 4), (mx + w * 0.55, my + 2)], LW + 0.5, amp=AMP, seed=141)
    elif kind == "frown":
        stroke_path(ctx, [(mx - w * 0.6, my + 14), (mx, my), (mx + w * 0.6, my + 16)], LW + 0.5, amp=AMP,
                    seed=142)
    elif kind == "wobble":
        pts = [(mx - w * 0.8 + i * w * 0.2, my + 8 - 6 * math.sin(i / 8 * math.pi) + 4 * math.sin(t * 34 + i * 1.9))
               for i in range(9)]
        stroke_path(ctx, pts, LW, amp=0.3, seed=143)
    elif kind == "O":
        shape(ctx, ellipse_pts(mx, my + 10, 16 * open_, 22 * open_, 12), MOUTH, lw=LW, amp=AMP, seed=144)
    elif kind == "scream":
        shape(ctx, ellipse_pts(mx, my + 30, 42 * open_, 58 * open_, 16), MOUTH, lw=LW, amp=AMP, seed=145)
        shape(ctx, ellipse_pts(mx, my + 62 * open_, 26 * open_, 14 * open_, 10), hexc("e46a6a"), lw=0, amp=0)
        ctx.save()
        spline(ctx, ellipse_pts(mx, my + 30, 42 * open_, 58 * open_, 16))
        ctx.clip()
        ctx.rectangle(mx - 50, my + 30 - 58 * open_ - 2, 100, 16)
        ctx.set_source_rgb(1, 1, 1)
        ctx.fill()
        ctx.restore()
        shape(ctx, ellipse_pts(mx, my + 30, 42 * open_, 58 * open_, 16), None, lw=LW, amp=AMP, seed=145)
    elif kind in ("grin", "teeth"):
        ww = w * (1.25 if kind == "grin" else 0.9)
        up = 14 if kind == "grin" else 0
        depth = 36 if kind == "grin" else 24
        pts = [(mx - ww, my - up), (mx - ww * 0.5, my + depth * 0.75), (mx, my + depth),
               (mx + ww * 0.5, my + depth * 0.75), (mx + ww, my - up), (mx, my + 2)]
        if kind == "teeth":       # clenched: a flat box of teeth
            pts = [(mx - ww, my - 4), (mx + ww, my - 4), (mx + ww, my + depth), (mx - ww, my + depth)]
        shape(ctx, pts, WHITE, lw=LW, amp=AMP * 0.5, seed=146, smooth=kind == "grin")
        for i in range(-2, 3):
            stroke_path(ctx, [(mx + i * ww / 3, my - 6), (mx + i * ww / 3, my + depth * 0.7)], 2.5, amp=0.4,
                        seed=147 + i)
        if kind == "teeth":
            stroke_path(ctx, [(mx - ww, my + depth * 0.45), (mx + ww, my + depth * 0.45)], 2.5, amp=0.4, seed=152)


# ================================================================== GUS
GUS = dict(
    face=0.25, look=(0.0, 0.0), pupil=1.0, lid=0.35, brow=0.0, brow_y=0.0, eyes=1.0, mouth="flat", mw=1.0,
    open_=1.0, la=(-140, -330), ra=(140, -330), lf=(-55, 0), rf=(55, 0), lean=0.0, squash=1.0, hair_up=0.0,
    sweat=0.0, blush=0.0, sparkle=0.0, head_tilt=0.0, hl="mitt", hr="mitt", badge=True, sit=False,
    shiver=0.0, pale=0.0, legs=True, pale_col=(0.86, 0.92, 0.88), shades=0.0, halo=0.0,
    cardi=None, cardi_dk=None, stache=0.0, cap=None, foil=0.0, foil_crumple=0.0,
    beanie=None, scarf=None, belly=0.0, ripped=0.0, tank=None, bites=(), bump=0.0, handprint=0.0, cheeks=0.0,
    ear_steam=0.0, nose_red=0.0, zzz=0.0, arm_w=40, pants=None, shoe=None,
)


def hand(ctx, h, style, sd, color=SKIN, toward=(0, 0)):
    hx, hy = h
    if style == "none":
        return
    if style == "point":
        ang = math.atan2(hy - toward[1], hx - toward[0])
        ctx.save()
        ctx.translate(hx, hy)
        ctx.rotate(ang)
        shape(ctx, ellipse_pts(0, 0, 24, 22, 10), color, lw=LW, amp=AMP, seed=sd)
        shape(ctx, rect_pts(12, -8, 46, 16, 8), color, lw=LW, amp=AMP, seed=sd + 1)
        ctx.restore()
        return
    if style == "thumb":
        shape(ctx, ellipse_pts(hx, hy, 25, 23, 10), color, lw=LW, amp=AMP, seed=sd)
        shape(ctx, rect_pts(hx - 8, hy - 56, 16, 40, 8), color, lw=LW, amp=AMP, seed=sd + 1)
        return
    if style == "spread":     # panicked open hand, fingers out
        for i in range(4):
            a = -2.2 + i * 0.45
            stroke_path(ctx, [(hx, hy), (hx + math.cos(a) * 46, hy + math.sin(a) * 46)], 16, INK, amp=0.5, seed=sd + i)
            stroke_path(ctx, [(hx, hy), (hx + math.cos(a) * 46, hy + math.sin(a) * 46)], 8, color, amp=0.5, seed=sd + i)
    shape(ctx, ellipse_pts(hx, hy, 26, 26, 12), color, lw=LW, amp=AMP, seed=sd + 5)


def gus(ctx, x, y, s=1.0, flip=False, **kw):
    p = dict(GUS)
    p.update(kw)
    t = STATE["t"]
    ctx.save()
    ctx.translate(x + (math.sin(t * 70) * 3 * p["shiver"]), y)
    ctx.scale(-s if flip else s, s)
    if not p["sit"]:
        soft_shadow(ctx, 0, 0, 150, 22, 0.22)
    ctx.rotate(p["lean"])
    ctx.scale(1 / p["squash"] ** 0.5, p["squash"])

    # legs
    if not p["legs"]:
        pass
    elif p["sit"]:
        hips = ((-40, -330), (40, -330))
        knees = ((-10, -300 + 0), (70, -300))
        for (hx, hy), (kx, ky), ft, sd in zip(hips, knees, (p["lf"], p["rf"]), (1, 2)):
            noodle(ctx, [(hx, hy), (hx + 60, hy + 10), (kx + 120, ky + 20)], 36, PANTS, ink=LW, seed=sd)
            noodle(ctx, [(kx + 120, ky + 20), (kx + 125, ky + 150), ft], 36, PANTS, ink=LW, seed=sd + 2)
    else:
        for hip, ft, sd in (((-38, -330), p["lf"], 1), ((38, -330), p["rf"], 2)):
            noodle(ctx, bend(hip, ft, 6 * (1 if sd == 1 else -1)), 36, p["pants"] or PANTS, ink=LW, seed=sd)
    for ft, sd in ((p["lf"], 3), (p["rf"], 4)) if p["legs"] else ():
        shape(ctx, ellipse_pts(ft[0] + 14, ft[1] - 6, 44, 19, 12), p["shoe"] or SHOE, lw=LW, amp=AMP, seed=sd)

    sh_l, sh_r = (-108, -615), (108, -615)
    skin_c = tuple(lerp(a, b, p["pale"]) for a, b in zip(SKIN, p["pale_col"]))

    CD = p["cardi"] or CARDI
    CDK = p["cardi_dk"] or CARDI_DK

    rip = p["ripped"]
    sleeve = skin_c if p["tank"] else CD
    aw = p["arm_w"] + 26 * rip

    def arm(sh, hnd, style, sd):
        b = 16 if hnd[0] < sh[0] else -16
        pts = bend(sh, hnd, b)
        noodle(ctx, pts, aw, sleeve, ink=LW, seed=sd)
        if rip > 0.3:           # bicep bump
            mx, my = pts[1]
            shape(ctx, ellipse_pts(mx, my - 6, aw * 0.62, aw * 0.5, 12), sleeve, lw=LW, amp=AMP, seed=sd + 7)
        hand(ctx, hnd, style, sd + 3, color=skin_c, toward=sh)

    arm(sh_l, p["la"], p["hl"], 20)

    # cardigan + shirt
    body = [(-92, -660), (0, -668), (92, -660), (122, -600), (128, -440), (132, -300), (0, -294), (-132, -300),
            (-128, -440), (-122, -600)]
    bl = p["belly"]
    if bl or rip:
        def bw(x, y):
            wb = math.exp(-((y + 400) / 120) ** 2) * bl * 0.55
            wr = math.exp(-((y + 620) / 90) ** 2) * rip * 0.35 - math.exp(-((y + 330) / 90) ** 2) * rip * 0.12
            return (x * (1 + wb + wr), y + (40 * bl if y > -310 else 0))
        body = [bw(x, y) for x, y in body]
    if p["tank"]:
        shape(ctx, body, p["tank"], lw=LW, amp=AMP, seed=10)
        shape(ctx, [(-40, -664), (40, -664), (0, -610)], skin_c, lw=LW * 0.8, amp=AMP, seed=11, smooth=False)
        if rip > 0.3:
            for sx in (-1, 1):
                stroke_path(ctx, [(sx * 10, -590), (sx * 60, -560), (sx * 104, -580)], 4, amp=0.5, seed=60 + sx)
            for r in range(3):
                for sx in (-1, 1):
                    shape(ctx, rect_pts(sx * 8 + (sx < 0) * -44, -520 + r * 56, 44, 44, 12), None, lw=3.5,
                          amp=0.4, seed=63 + r * 2 + sx)
        if bl > 0.1:
            stroke_path(ctx, [(-6, -400 + 20 * bl), (4, -392 + 20 * bl)], 4, amp=0.3, seed=69)
    else:
        shape(ctx, body, CD, lw=LW, amp=AMP, seed=10)
        shape(ctx, [(-48, -664), (48, -664), (8, -520), (-8, -520)], SHIRT, lw=LW * 0.8, amp=AMP, seed=11,
              smooth=False)
        stroke_path(ctx, [(8, -520), (14, -300 + 40 * bl)], LW * 0.8, amp=AMP, seed=12)
    for by in (() if p["tank"] else (-470, -390)):
        ctx.arc(34, by, 9, 0, 2 * math.pi)
        ctx.set_source_rgb(*CDK)
        ctx.fill_preserve()
        ctx.set_source_rgb(*INK)
        ctx.set_line_width(3)
        ctx.stroke()
    if not p["tank"]:
        stroke_path(ctx, [(-100, -360), (-60, -360)], 3.5, CDK, amp=AMP, seed=13)
    if p["badge"] and not p["tank"]:     # office lanyard
        stroke_path(ctx, [(-40, -660), (-62, -520)], 4, hexc("3a6fd8"), amp=0.6, seed=14)
        shape(ctx, rect_pts(-92, -522, 58, 70, 6), WHITE, lw=3.5, amp=0.6, seed=15)
        shape(ctx, rect_pts(-84, -510, 22, 26, 3), hexc("bcd3f2"), lw=2, amp=0.3, seed=16)
        for i in range(2):
            stroke_path(ctx, [(-84, -474 + i * 10), (-46, -474 + i * 10)], 2.5, (0.5, 0.5, 0.55), amp=0.3, seed=17 + i)

    # neck + head
    ctx.save()
    ctx.translate(0, -680)
    ctx.rotate(p["head_tilt"])
    ctx.translate(0, 680)
    shape(ctx, rect_pts(-24, -706, 48, 50, 6), skin_c, lw=LW, amp=AMP, seed=30)
    gus_head(ctx, p, t)
    ctx.restore()
    if p["scarf"]:
        sc = p["scarf"]
        shape(ctx, [(-70, -690), (70, -690), (82, -650), (0, -636), (-82, -650)], sc, lw=LW, amp=AMP, seed=70)
        shape(ctx, [(30, -660), (70, -660), (84, -520), (40, -520)], sc, lw=LW, amp=AMP, seed=71)
        for i in range(3):
            stroke_path(ctx, [(38 + i * 14, -520), (40 + i * 14, -500)], 4, amp=0.3, seed=72 + i)
        stroke_path(ctx, [(-50, -670), (50, -670)], 6, WHITE, amp=0.4, seed=75)
    arm(sh_r, p["ra"], p["hr"], 25)
    ctx.restore()


def gus_head(ctx, p, t):
    f = p["face"]
    fx = f * 34
    HC = (0, -840)
    skin = tuple(lerp(a, b, p["pale"]) for a, b in zip(SKIN, p["pale_col"]))
    for sx, sd in ((-1, 31), (1, 32)):
        ex = sx * (146 - f * sx * 18)
        shape(ctx, ellipse_pts(ex, -830, 26, 36, 10), skin, lw=LW, amp=AMP, seed=sd)
        stroke_path(ctx, [(ex - sx * 4, -846), (ex + sx * 6, -830), (ex - sx * 2, -816)], 3, amp=0.6, seed=sd)
    head = ellipse_pts(HC[0], HC[1], 150, 158, 22, wob=0.015, seed=33)
    head = [(x, y + (10 if y > HC[1] + 90 else 0)) for x, y in head]
    shape(ctx, head, skin, lw=LW + 0.5, amp=AMP, seed=34)

    if p["blush"] > 0:
        for cx in (fx - 92, fx + 86):
            ctx.save()
            ctx.translate(cx, -770)
            ctx.scale(1, 0.55)
            ctx.arc(0, 0, 28, 0, 2 * math.pi)
            ctx.set_source_rgba(0.95, 0.45, 0.48, 0.45 * p["blush"])
            ctx.fill()
            ctx.restore()

    es = p["eyes"]
    eyes = [(fx - 56, -858, 42 * es, 48 * es, 41), (fx + 52, -850, 36 * es, 42 * es, 42)]
    for ex, ey, rx, ry, sd in eyes:
        _eye(ctx, ex, ey, rx, ry, p["look"], p["pupil"], p["lid"], skin, sd, p["sparkle"])
    # brows: thick, slightly uneven
    for i, (ex, ey, rx, ry, sd) in enumerate(eyes):
        sgn = 1 if i == 0 else -1
        by = ey - ry - 26 - p["brow_y"]
        ctx.save()
        ctx.translate(ex - sgn * 2, by)
        ctx.rotate(sgn * p["brow"])
        bw = 48
        brow = [(-bw, 6), (-bw * 0.5, -10), (0, -14), (bw * 0.5, -11), (bw, 0), (bw * 0.5, 6), (0, 4),
                (-bw * 0.5, 9)]
        shape(ctx, brow, HAIR_DK, lw=LW * 0.8, amp=AMP, seed=50 + i)
        ctx.restore()

    mouth(ctx, fx - 14, -738, p["mouth"], 40 * p["mw"], t, p["open_"])

    # the long nose, drooping toward the facing side, pink tip
    nd = 1 if f >= 0 else -1
    base = (fx + nd * 2, -836)
    tip = (fx + nd * (58 + abs(f) * 30), -770)
    ang = math.atan2(tip[1] - base[1], tip[0] - base[0])
    L = math.hypot(tip[0] - base[0], tip[1] - base[1])
    ctx.save()
    ctx.translate(*base)
    ctx.rotate(ang)
    npts = [(-4, -12), (L * 0.5, -15), (L + 4, -18), (L + 20, -2), (L + 12, 18), (L * 0.5, 14), (-4, 10)]
    shape(ctx, npts, skin, lw=LW, amp=AMP, seed=55)
    ctx.save()
    spline(ctx, jit(npts, AMP, 55))
    ctx.clip()
    ctx.arc(L + 8, 0, 22, 0, 2 * math.pi)
    ctx.set_source_rgb(*NOSE_TIP)
    ctx.fill()
    ctx.restore()
    shape(ctx, npts, None, lw=LW, amp=AMP, seed=55)
    nr = p["nose_red"]
    if nr > 0:      # swollen, throbbing red tip (it got bitten)
        r = (22 + 16 * nr) * (1 + 0.06 * math.sin(t * 14))
        shape(ctx, ellipse_pts(L + 10, 0, r, r * 0.92, 12), hexc("e8433a"), lw=LW, amp=AMP, seed=56)
        ctx.arc(L + 2, -r * 0.4, r * 0.25, 0, 2 * math.pi)
        ctx.set_source_rgba(1, 1, 1, 0.6)
        ctx.fill()
    ctx.restore()

    # spiky hair
    up = p["hair_up"]
    pts = []
    n = 14
    for i in range(n + 1):
        a = math.radians(196 + i / n * 148)
        r = 150 if i % 2 == 0 else 196 + 14 * noise(i, 3) + up * 70
        r += (6 * math.sin(t * 40 + i) * up)
        pts.append((HC[0] + math.cos(a) * r * 1.02, HC[1] + 4 + math.sin(a) * r))
    pts += [(HC[0] + 120, HC[1] - 60), (HC[0] + 40, HC[1] - 92), (HC[0] - 40, HC[1] - 86), (HC[0] - 122, HC[1] - 58)]
    shape(ctx, pts, HAIR, lw=LW, amp=AMP, seed=100, smooth=False)
    for i in range(4):
        x0 = -80 + i * 52
        stroke_path(ctx, [(x0, -960), (x0 + 10, -930), (x0 + 2, -905)], 3, HAIR_DK, amp=0.6, seed=101 + i)
    stroke_path(ctx, [(20, -1010 - up * 60), (36, -1050 - up * 80), (62, -1040 - up * 70)], 5, amp=0.6, seed=110)

    if p["sweat"] > 0:
        for k_, (sx, sy) in enumerate(((fx + 140, -930), (fx - 150, -900))[: 1 + (p["sweat"] > 0.6)]):
            sy += (t * 70 + k_ * 13) % 40
            shape(ctx, [(sx, sy - 34), (sx + 15, sy), (sx, sy + 12), (sx - 15, sy)], SWEAT, lw=3.5, amp=0.5, seed=90 + k_)
    if p["stache"] > 0:
        mx, my = fx + 30, -768
        for sgn in (-1, 1):
            shape(ctx, [(mx, my - 6), (mx + sgn * 40, my - 14), (mx + sgn * 78, my + 4), (mx + sgn * 92, my - 18),
                        (mx + sgn * 88, my + 20), (mx + sgn * 40, my + 18), (mx, my + 10)], hexc("2a1c18"), lw=3,
                  amp=0.5, seed=98 + sgn)
    if p["cap"]:
        shape(ctx, [(-150, -900), (-140, -990), (-80, -1040), (0, -1052), (90, -1036), (150, -985), (156, -900)],
              hexc("f08a24"), lw=LW, amp=AMP, seed=210)
        shape(ctx, [(fx + 20, -912), (fx + 230, -900), (fx + 230, -872), (fx + 10, -884)], hexc("d9701a"), lw=LW,
              amp=AMP, seed=211)
        shape(ctx, rect_pts(-80, -1000, 160, 60, 10), WHITE, lw=3, amp=0.4, seed=212)
        text(ctx, p["cap"], 0, -970, 30, hexc("d9701a"), font="Luckiest Guy", seed=213)
    if p["foil"] > 0:
        cr = p["foil_crumple"]
        hat = [(-150, -930), (-120, -1010 + cr * 40), (-60, -1120 + cr * 120), (0, -1260 + cr * 220),
               (60, -1120 + cr * 120), (120, -1010 + cr * 40), (150, -930), (0, -950)]
        shape(ctx, hat, hexc("d7dbe2"), lw=LW, amp=AMP + cr * 4, seed=215)
        for i in range(5):
            stroke_path(ctx, [(-100 + i * 45, -960), (-80 + i * 40 + 10 * math.sin(i * 3), -1040 + cr * 60)], 3,
                        (1, 1, 1, 0.8), amp=1.0, seed=216 + i)
        tip = (0, -1260 + cr * 220)
        ant = [tip, (10 + cr * 80, -1420 + cr * 260), (-30 + cr * 160, -1520 + cr * 380)]
        stroke_path(ctx, ant, 9, INK, amp=0.5, seed=222)
        stroke_path(ctx, ant, 4, hexc("b9bec7"), amp=0.5, seed=222)
        shape(ctx, ellipse_pts(ant[-1][0], ant[-1][1], 22, 22, 10), hexc("dc4a34"), lw=4, amp=0.3, seed=223)
    if p["shades"] > 0:
        for ex, ey, rx in ((fx - 56, -858, 62), (fx + 52, -850, 56)):
            shape(ctx, [(ex - rx, ey - 34), (ex + rx, ey - 38), (ex + rx * 0.8, ey + 30), (ex - rx * 0.8, ey + 34)],
                  hexc("1d1d24"), lw=LW, amp=AMP, seed=95)
            stroke_path(ctx, [(ex - rx * 0.5, ey - 20), (ex - rx * 0.1, ey - 24)], 5, (1, 1, 1, 0.6), amp=0.3, seed=96)
        stroke_path(ctx, [(fx - 2, -880), (fx + 6, -880)], LW + 3, amp=0.3, seed=97)
    if p["halo"] > 0:
        ctx.save()
        ctx.translate(0, -1080 - 8 * math.sin(t * 5))
        ctx.scale(1, 0.28)
        ctx.arc(0, 0, 120 * p["halo"], 0, 2 * math.pi)
        ctx.set_source_rgb(*INK)
        ctx.set_line_width(26)
        ctx.stroke_preserve()
        ctx.set_source_rgb(*GOLD)
        ctx.set_line_width(14)
        ctx.stroke()
        ctx.restore()
    gus_extras(ctx, p, t, fx)


def gus_extras(ctx, p, t, fx):
    if p["cheeks"] > 0:
        cs = p["cheeks"]
        skin = tuple(lerp(a, b, p["pale"]) for a, b in zip(SKIN, p["pale_col"]))
        for cx, sd in ((fx - 100, 230), (fx + 84, 231)):
            shape(ctx, ellipse_pts(cx, -748, 40 + 38 * cs, 36 + 34 * cs, 14), skin, lw=LW, amp=AMP, seed=sd)
            ctx.arc(cx, -742, 24 + 18 * cs, 0, 2 * math.pi)
            ctx.set_source_rgba(0.95, 0.4, 0.42, 0.35 * cs)
            ctx.fill()
    if p["handprint"] > 0:
        ctx.save()
        ctx.translate(fx - 96, -780)
        ctx.rotate(-0.2)
        a = p["handprint"]
        ctx.set_source_rgba(0.9, 0.2, 0.2, 0.55 * a)
        ctx.arc(0, 0, 34, 0, 2 * math.pi)
        ctx.fill()
        for i in range(4):
            ang = -2.3 + i * 0.42
            ctx.move_to(0, 0)
            ctx.line_to(math.cos(ang) * 72, math.sin(ang) * 72)
            ctx.set_line_width(20)
            ctx.set_line_cap(cairo.LINE_CAP_ROUND)
            ctx.stroke()
        ctx.move_to(0, 0)
        ctx.line_to(56, 18)
        ctx.stroke()
        ctx.restore()
    for (bx, by) in p["bites"]:
        shape(ctx, ellipse_pts(bx, by, 15, 13, 10), hexc("f2867c"), lw=3, amp=0.3, seed=int(bx * 7 + by) % 97 + 240)
        ctx.arc(bx - 3, by - 3, 4, 0, 2 * math.pi)
        ctx.set_source_rgba(1, 1, 1, 0.6)
        ctx.fill()
    if p["bump"] > 0:
        b = p["bump"]
        shape(ctx, ellipse_pts(fx - 10, -960 + 10 * (1 - b), 46 * b, 40 * b, 14), hexc("f39a8e"), lw=LW, amp=0.5,
              seed=250)
        ctx.arc(fx - 22, -972, 10 * b, 0, 2 * math.pi)
        ctx.set_source_rgba(1, 1, 1, 0.6)
        ctx.fill()
    if p["ear_steam"] > 0:
        for sx in (-1, 1):
            for j in range(3):
                ph = (t * 2.5 + j / 3) % 1
                r = 14 + ph * 34
                ctx.arc(sx * (190 + ph * 120), -830 - ph * 60, r, 0, 2 * math.pi)
                ctx.set_source_rgba(1, 1, 1, 0.75 * (1 - ph) * p["ear_steam"])
                ctx.fill()
    if p["beanie"]:
        bc = p["beanie"]
        shape(ctx, [(-156, -900), (-150, -980), (-100, -1040), (0, -1062), (100, -1040), (150, -980), (156, -900)],
              bc, lw=LW, amp=AMP, seed=260)
        shape(ctx, rect_pts(-166, -930, 332, 52, 22), WHITE, lw=LW, amp=AMP, seed=261)
        shape(ctx, ellipse_pts(14, -1078, 40, 38, 12), WHITE, lw=LW, amp=AMP, seed=262)
    if p["zzz"] > 0:
        for j in range(3):
            ph = (t * 0.7 + j / 3) % 1
            text(ctx, "Z", 170 + ph * 160, -1000 - ph * 260, 50 + 40 * ph, (1, 1, 1, (1 - ph) * p["zzz"]),
                 outline=8, seed=j)


# ================================================================== THE BOSS
BOSS = dict(look=(0, 0), lid=0.5, brow=0.0, mouth="flat", la=(-170, -330), ra=(170, -330), hl="mitt", hr="mitt",
            lean=0.0, hood=0.0, roar=0.0, glare=0.0, head_turn=0.0, coffee=False, tag="BOSS", apron=False,
            santa_hat=False, jacket=None, jacket_dk=None, hive_blow=0.0, shades=0.0, whistle=False, stripes=False)


def boss(ctx, x, y, s=1.0, flip=False, **kw):
    """The purple-beehive lady from the pizza shop -- now running the office."""
    p = dict(BOSS)
    p.update(kw)
    t = STATE["t"]
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(-s if flip else s, s)
    soft_shadow(ctx, 0, 0, 170, 24, 0.22)
    ctx.rotate(p["lean"])
    for hip, ft, sd in (((-50, -320), (-60, 0), 1), ((50, -320), (60, 0), 2)):
        noodle(ctx, [hip, ft], 40, hexc("33303a"), ink=LW, seed=300 + sd)
        shape(ctx, ellipse_pts(ft[0] + 10, ft[1] - 6, 46, 18, 10), hexc("2a1c18"), lw=LW, amp=AMP, seed=302 + sd)

    JK = p["jacket"] or B_RED
    JKD = p["jacket_dk"] or B_RED_DK

    def arm(sh, hnd, style, sd):
        b = 18 if hnd[0] < sh[0] else -18
        noodle(ctx, bend(sh, hnd, b), 42, JK, ink=LW, seed=sd)
        if p["stripes"]:
            stroke_path(ctx, bend(sh, hnd, b), 6, WHITE, amp=0.4, seed=sd + 9)
        hand(ctx, hnd, style, sd + 3, color=B_SKIN, toward=sh)

    arm((-130, -610), p["la"], p["hl"], 310)
    body = [(-110, -655), (0, -662), (110, -655), (150, -580), (165, -420), (170, -300), (0, -292), (-170, -300),
            (-165, -420), (-150, -580)]
    shape(ctx, body, JK, lw=LW, amp=AMP, seed=320)
    shape(ctx, [(-56, -658), (56, -658), (40, -300), (-40, -300)], SHIRT, lw=LW * 0.8, amp=AMP, seed=321, smooth=False)
    stroke_path(ctx, [(-56, -658), (-20, -560), (-40, -300)], LW * 0.8, JKD, amp=AMP, seed=322)
    stroke_path(ctx, [(56, -658), (20, -560), (40, -300)], LW * 0.8, JKD, amp=AMP, seed=323)
    if p["stripes"]:
        for sx in (-1, 1):
            stroke_path(ctx, [(sx * 150, -580), (sx * 168, -300)], 7, WHITE, amp=0.4, seed=329 + sx)
    if p["whistle"]:
        stroke_path(ctx, [(-40, -660), (0, -560), (40, -660)], 4, hexc("3a6fd8"), amp=0.4, seed=331)
        shape(ctx, rect_pts(-20, -575, 40, 26, 8), hexc("c9ccd4"), lw=3.5, amp=0.3, seed=332)
    if p["apron"]:
        shape(ctx, [(-100, -520), (100, -520), (130, -292), (-130, -292)], hexc("f4efe4"), lw=LW, amp=AMP, seed=325)
        stroke_path(ctx, [(-56, -640), (-80, -520)], 4, INK, amp=0.3, seed=326)
        stroke_path(ctx, [(56, -640), (80, -520)], 4, INK, amp=0.3, seed=327)
        C_ = hexc("7a4a2a")
        shape(ctx, ellipse_pts(0, -440, 30, 22, 10), C_, lw=3, amp=0.3, seed=328)
    shape(ctx, rect_pts(56, -560, 54, 30, 5), GOLD, lw=3.5, amp=0.5, seed=324)
    text(ctx, p["tag"], 83, -545, 16, INK, font="Fredoka", seed=3)

    ctx.save()
    ctx.translate(0, -700)
    ctx.rotate(p["head_turn"] * 0.1)
    ctx.translate(0, 700)
    shape(ctx, rect_pts(-26, -705, 52, 50, 6), B_SKIN, lw=LW, amp=AMP, seed=330)
    boss_head(ctx, p, t)
    ctx.restore()
    arm((130, -610), p["ra"], p["hr"], 360)
    ctx.restore()


def boss_head(ctx, p, t):
    turn = p["head_turn"]
    fx = turn * 40
    HC = (0, -830)
    hood = p["hood"]
    # beehive (behind head)
    hb = p["hive_blow"]
    if hood < 1:
        bh = [(-104, -880), (-118, -960), (-140, -1050), (-120, -1140), (-60, -1190), (0, -1198), (60, -1190),
              (120, -1140), (140, -1050), (118, -960), (104, -880)]
        bh = [(x_ + hb * ((-880 - y_) * 0.9), y_ + hb * ((-880 - y_) * 0.25)) for x_, y_ in bh]
        shape(ctx, bh, B_HAIR, lw=LW, amp=AMP, seed=340)
        for i, yy in enumerate((-1150, -1080, -1000)):
            stroke_path(ctx, [(-70 + i * 6, yy + 14), (-10, yy - 10), (60 - i * 6, yy + 10)], 4, B_HAIR_DK, amp=0.7,
                        seed=341 + i)
        # pencil
        ctx.save()
        ctx.translate(-40, -1110)
        ctx.rotate(-0.75)
        shape(ctx, rect_pts(-110, -9, 150, 18, 2), GOLD, lw=3.5, amp=0.4, seed=345, smooth=False)
        shape(ctx, [(-110, -9), (-132, 0), (-110, 9)], hexc("f3d3a5"), lw=3.5, amp=0.3, seed=346, smooth=False)
        shape(ctx, rect_pts(40, -9, 16, 18, 3), hexc("f08fa8"), lw=3.5, amp=0.3, seed=347)
        ctx.restore()
        if p["santa_hat"]:
            ctx.save()
            ctx.translate(hb * 280, -1170 + hb * 60)
            ctx.rotate(0.25 + hb * 1.2)
            shape(ctx, [(-80, 20), (-50, -60), (10, -130), (90, -150), (130, -110), (60, -80), (70, 20)],
                  hexc("d9302c"), lw=LW, amp=AMP, seed=348)
            shape(ctx, rect_pts(-100, 0, 190, 44, 20), WHITE, lw=LW, amp=AMP, seed=349)
            shape(ctx, ellipse_pts(136, -110, 30, 28, 10), WHITE, lw=LW, amp=AMP, seed=349)
            ctx.restore()
    # ears + hoop earrings
    for sx, sd in ((-1, 350), (1, 351)):
        ex = sx * 148
        shape(ctx, ellipse_pts(ex, -820, 24, 32, 10), B_SKIN, lw=LW, amp=AMP, seed=sd)
        ctx.arc(ex + sx * 4, -770, 18, 0, 2 * math.pi)
        ctx.set_source_rgb(*INK)
        ctx.set_line_width(9)
        ctx.stroke()
        ctx.arc(ex + sx * 4, -770, 18, 0, 2 * math.pi)
        ctx.set_source_rgb(*GOLD)
        ctx.set_line_width(5)
        ctx.stroke()
    shape(ctx, ellipse_pts(HC[0], HC[1], 150, 150, 22, wob=0.015, seed=352), B_SKIN, lw=LW + 0.5, amp=AMP, seed=353)
    # front hair swoop (under hood)
    if hood < 0.5:
        shape(ctx, [(-140, -880), (-110, -950), (-30, -985), (60, -975), (130, -920), (142, -870), (90, -905),
                    (20, -930), (-60, -920)], B_HAIR, lw=LW, amp=AMP, seed=354)
    # eyes behind pink glasses
    lid = clamp(p["lid"] - p["roar"] * 0.6)
    eyes = [(fx - 52, -840, 34, 34, 360), (fx + 52, -840, 34, 34, 361)]
    for ex, ey, rx, ry, sd in eyes:
        _eye(ctx, ex, ey, rx, ry, p["look"], 0.95, lid, B_SKIN, sd)
    brow = p["brow"] + p["glare"] * 0.35
    for i, (ex, ey, rx, ry, sd) in enumerate(eyes):
        sgn = 1 if i == 0 else -1
        ctx.save()
        ctx.translate(ex, ey - 50 + lid * 18 - p["roar"] * 16)
        ctx.rotate(sgn * brow)
        stroke_path(ctx, [(-34, 6), (0, -4), (34, 4)], 9, B_HAIR_DK, amp=0.6, seed=362 + i)
        ctx.restore()
    for ex, ey, rx, ry, sd in eyes:
        octo = [(ex + math.cos(a) * 54, ey + math.sin(a) * 50) for a in [i * math.pi / 4 + math.pi / 8 for i in range(8)]]
        shape(ctx, octo, None, lw=9, line=INK, amp=0.5, seed=sd + 10, smooth=False)
        shape(ctx, octo, None, lw=5, line=B_PINK, amp=0.5, seed=sd + 10, smooth=False)
    stroke_path(ctx, [(fx - 4, -842), (fx + 4, -842)], 9, INK, amp=0.3, seed=370)
    stroke_path(ctx, [(fx - 4, -842), (fx + 4, -842)], 5, B_PINK, amp=0.3, seed=370)
    if p["shades"] > 0:
        for ex in (fx - 52, fx + 52):
            shape(ctx, ellipse_pts(ex, -840, 58, 46, 14), hexc("1d1d24"), lw=LW, amp=0.4, seed=375)
            stroke_path(ctx, [(ex - 30, -860), (ex - 6, -868)], 5, (1, 1, 1, 0.6), amp=0.3, seed=376)
    # nose (short, round) + mole + red lips
    shape(ctx, ellipse_pts(fx + 4, -780, 26, 20, 12), hexc("a8693f"), lw=LW, amp=AMP, seed=371)
    ctx.arc(fx + 70, -738, 6, 0, 2 * math.pi)
    ctx.set_source_rgb(*INK)
    ctx.fill()
    if p["roar"] > 0:
        r = p["roar"]
        shape(ctx, ellipse_pts(fx, -706, 50 * r + 10, 50 * r + 8, 14), MOUTH, lw=LW, amp=AMP, seed=372)
        for i in range(-2, 3):
            shape(ctx, [(fx + i * 18 - 8, -706 - 50 * r), (fx + i * 18, -706 - 50 * r + 18), (fx + i * 18 + 8, -706 - 50 * r)],
                  WHITE, lw=2.5, amp=0.2, seed=373 + i, smooth=False)
    elif p["mouth"] == "smile":
        stroke_path(ctx, [(fx - 40, -730), (fx, -712), (fx + 40, -732)], 9, hexc("c92f3a"), amp=0.5, seed=380)
    else:
        lips = [(fx - 36, -722), (fx - 12, -732), (fx, -728), (fx + 12, -732), (fx + 36, -722), (fx + 10, -714),
                (fx - 10, -714)]
        if p["mouth"] == "frown":
            lips = [(x_, y_ + (abs(x_ - fx) < 20) * -6) for x_, y_ in lips]
        shape(ctx, lips, hexc("c92f3a"), lw=3.5, amp=0.6, seed=381)
    # dinosaur hood
    if hood > 0:
        ctx.save()
        ctx.translate(0, (1 - hood) * -500)
        hd = [(-176, -760), (-180, -900), (-140, -1010), (-60, -1060), (60, -1060), (140, -1010), (180, -900),
              (176, -760), (130, -790), (120, -900), (60, -960), (-60, -960), (-120, -900), (-130, -790)]
        shape(ctx, hd, DINO, lw=LW, amp=AMP, seed=390)
        for i in range(5):        # yellow back spikes
            a = math.radians(205 + i * 32)
            bx, by = math.cos(a) * 170, -890 + math.sin(a) * 170
            shape(ctx, [(bx - 26, by + 10), (bx + math.cos(a) * 60, by + math.sin(a) * 60), (bx + 26, by + 10)],
                  GOLD, lw=4, amp=0.5, seed=391 + i, smooth=False)
        for sx in (-1, 1):        # googly hood eyes
            shape(ctx, ellipse_pts(sx * 60, -1030, 30, 30, 10), WHITE, lw=4, amp=0.5, seed=397 + sx)
            ctx.arc(sx * 60 + 6, -1026, 12, 0, 2 * math.pi)
            ctx.set_source_rgb(*INK)
            ctx.fill()
        for i in range(-3, 4):    # felt teeth along the rim
            shape(ctx, [(i * 34 - 14, -962), (i * 34, -940), (i * 34 + 14, -962)], WHITE, lw=2.5, amp=0.3, seed=400 + i,
                  smooth=False)
        ctx.restore()


# ================================================================== COWORKERS
CREW = [
    dict(skin=hexc("f2c9a0"), hair="bob", hc=hexc("e0b13a"), shirt=hexc("4d86d6"), glasses=False, beard=False),
    dict(skin=hexc("9a6440"), hair="bald", hc=hexc("2b1e18"), shirt=hexc("e8a33d"), glasses=True, beard=True),
    dict(skin=hexc("f5d2b5"), hair="bun", hc=hexc("c0462b"), shirt=hexc("8a5cc7"), glasses=False, beard=False),
    dict(skin=hexc("d9a173"), hair="curly", hc=hexc("2a2220"), shirt=hexc("3fa58f"), glasses=False, beard=False),
    dict(skin=hexc("f0c7a6"), hair="cap", hc=hexc("3a62b0"), shirt=hexc("d65252"), glasses=True, beard=False),
    dict(skin=hexc("b77a52"), hair="flat", hc=hexc("1f1a1a"), shirt=hexc("f1ead8"), glasses=False, beard=True),
]
CO = dict(look=(0, 0), mouth="flat", eyes="dot", ra=None, la=None, hr="mitt", hl="mitt", bob=0.0, blind=0.0,
          pale=0.0, cheer=0.0)


def coworker(ctx, x, y, s, who, **kw):
    """Upper body (origin = waist line). Round 'cut-out' heads with dot eyes, like the crowd in ep.1."""
    p = dict(CO)
    p.update(kw)
    c = CREW[who % len(CREW)]
    t = STATE["t"]
    sd = 500 + who * 40
    ctx.save()
    ctx.translate(x, y - p["bob"])
    ctx.scale(s, s)
    skin = tuple(lerp(a, b, p["pale"]) for a, b in zip(c["skin"], (0.85, 0.92, 0.86)))

    def arm(sh, hnd, style, k_):
        noodle(ctx, bend(sh, hnd, 14 if hnd[0] < sh[0] else -14), 34, c["shirt"], ink=LW, seed=sd + k_)
        hand(ctx, hnd, style, sd + k_ + 3, color=skin, toward=sh)

    if p["la"]:
        arm((-92, -300), p["la"], p["hl"], 1)
    shape(ctx, [(-70, -340), (70, -340), (108, -280), (118, 0), (-118, 0), (-108, -280)], c["shirt"], lw=LW, amp=AMP,
          seed=sd + 5)
    shape(ctx, [(-30, -340), (30, -340), (0, -300)], skin, lw=LW * 0.7, amp=AMP, seed=sd + 6, smooth=False)
    # head
    HC = (0, -470)
    if c["hair"] in ("bob", "curly"):
        n = 14 if c["hair"] == "curly" else 10
        pts = [(math.cos(a) * (150 + (14 * (i % 2) if c["hair"] == "curly" else 0)),
                -470 + math.sin(a) * 150 + (50 if math.sin(a) > 0 else 0))
               for i, a in enumerate([math.pi + i / n * math.pi * 2 for i in range(n)])]
        shape(ctx, pts, c["hc"], lw=LW, amp=AMP, seed=sd + 7)
    if c["hair"] == "bun":
        shape(ctx, ellipse_pts(0, -625, 50, 44, 12), c["hc"], lw=LW, amp=AMP, seed=sd + 8)
    for sx in (-1, 1):
        shape(ctx, ellipse_pts(sx * 128, -470, 20, 28, 10), skin, lw=LW, amp=AMP, seed=sd + 9 + sx)
    shape(ctx, ellipse_pts(HC[0], HC[1], 130, 135, 20), skin, lw=LW + 0.5, amp=AMP, seed=sd + 12)
    if c["hair"] in ("bob", "bun", "curly", "flat"):
        cap = [(-126, -490), (-110, -560), (-50, -600), (40, -604), (108, -566), (128, -490), (60, -540), (-40, -545)]
        shape(ctx, cap, c["hc"], lw=LW, amp=AMP, seed=sd + 13)
    elif c["hair"] == "cap":
        shape(ctx, [(-128, -500), (-118, -580), (-40, -612), (50, -610), (120, -572), (130, -500)], c["hc"], lw=LW,
              amp=AMP, seed=sd + 14)
        shape(ctx, [(60, -510), (200, -505), (190, -480), (60, -486)], c["hc"], lw=LW, amp=AMP, seed=sd + 15)
        ctx.arc(0, -612, 12, 0, 2 * math.pi)
        ctx.set_source_rgb(1, 1, 1)
        ctx.fill()
    else:
        stroke_path(ctx, [(-60, -590), (-40, -598)], 3, (1, 1, 1, 0.6), amp=0.3, seed=sd + 16)
    if c["beard"]:
        shape(ctx, [(-110, -470), (-90, -380), (0, -340), (90, -380), (110, -470), (60, -420), (0, -410), (-60, -420)],
              c["hc"], lw=LW, amp=AMP, seed=sd + 17)
    lx, ly = p["look"]
    if p["blind"] > 0:
        pass
    elif p["eyes"] == "dot":
        for ex in (-44, 44):
            ctx.arc(ex + lx * 10, -490 + ly * 10, 11, 0, 2 * math.pi)
            ctx.set_source_rgb(*INK)
            ctx.fill()
    elif p["eyes"] == "wide":
        for i, ex in enumerate((-46, 46)):
            _eye(ctx, ex, -490, 26, 30, p["look"], 0.7, 0.0, skin, sd + 20 + i)
    elif p["eyes"] == "happy":
        for ex in (-44, 44):
            stroke_path(ctx, [(ex - 16, -484), (ex, -500), (ex + 16, -484)], LW + 1, amp=0.5, seed=sd + 22)
    if c["glasses"] and not p["blind"]:
        for ex in (-44, 44):
            shape(ctx, ellipse_pts(ex, -490, 34, 30, 12), None, lw=4, amp=0.4, seed=sd + 24)
        stroke_path(ctx, [(-10, -492), (10, -492)], 4, amp=0.3, seed=sd + 25)
    shape(ctx, ellipse_pts(0, -455, 16, 13, 10), tuple(v * 0.9 for v in skin), lw=LW * 0.8, amp=AMP, seed=sd + 26)
    my = -412
    if p["cheer"] > 0:
        mouth(ctx, 0, my - 10, "grin", 34)
    else:
        mouth(ctx, 0, my, p["mouth"], 30, t)
    if p["ra"]:
        arm((92, -300), p["ra"], p["hr"], 30)
    ctx.restore()


# ================================================================== PROPS
def dino_doodle(ctx, x, y, s=1.0, rot=0.0, color=DINO, happy=False):
    """A friendly little T-rex (the 'emoji' in the email)."""
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(rot)
    ctx.scale(s, s)
    body = [(-60, 20), (-110, 40), (-150, 30), (-100, 0), (-70, -30), (-30, -50), (0, -80), (10, -120), (50, -130),
            (90, -118), (95, -95), (60, -90), (50, -70), (40, -40), (40, 10), (20, 40), (-20, 44)]
    shape(ctx, body, color, lw=4, amp=0.6, seed=600)
    for i in range(4):
        bx, by = -80 + i * 28, 6 - i * 28
        shape(ctx, [(bx - 10, by - 6), (bx - 4, by - 26), (bx + 10, by - 10)], GOLD, lw=3, amp=0.3, seed=601 + i,
              smooth=False)
    stroke_path(ctx, [(40, -40), (58, -36), (60, -26)], 4, amp=0.3, seed=605)     # tiny arm
    for lx in (-30, 10):
        stroke_path(ctx, [(lx, 36), (lx, 64), (lx + 14, 64)], 9, INK, amp=0.3, seed=606)
        stroke_path(ctx, [(lx, 36), (lx, 64), (lx + 14, 64)], 5, color, amp=0.3, seed=606)
    ctx.arc(55, -112, 6, 0, 2 * math.pi)
    ctx.set_source_rgb(*INK)
    ctx.fill()
    if happy:
        stroke_path(ctx, [(62, -98), (78, -92), (92, -100)], 3, amp=0.3, seed=607)
    else:
        stroke_path(ctx, [(64, -98), (92, -102)], 3, amp=0.3, seed=607)
    ctx.restore()


def heart(ctx, x, y, s=1.0, color=hexc("ee3d55")):
    pts = [(0, 30), (-40, 0), (-46, -26), (-28, -42), (0, -30), (28, -42), (46, -26), (40, 0)]
    shape(ctx, [(x + a * s, y + b * s) for a, b in pts], color, lw=4, amp=0.4, seed=610)
    ctx.arc(x - 20 * s, y - 24 * s, 7 * s, 0, 2 * math.pi)
    ctx.set_source_rgba(1, 1, 1, 0.7)
    ctx.fill()


def mug(ctx, x, y, s=1.0, color=hexc("f4f1ea"), label="#1 BOSS", steam=0.0, splash=0.0):
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(s, s)
    ctx.arc(62, -55, 26, -math.pi / 2, math.pi / 2)
    ctx.set_source_rgb(*INK)
    ctx.set_line_width(16)
    ctx.stroke()
    ctx.arc(62, -55, 26, -math.pi / 2, math.pi / 2)
    ctx.set_source_rgb(*color)
    ctx.set_line_width(8)
    ctx.stroke()
    shape(ctx, rect_pts(-60, -120, 124, 120, 10), color, lw=LW, amp=0.6, seed=620)
    shape(ctx, ellipse_pts(0, -118, 60, 12, 12), hexc("6b3f22"), lw=3.5, amp=0.4, seed=621)
    if label:
        text(ctx, label, 0, -58, 24, hexc("d6402f"), font="Luckiest Guy", seed=4)
    for i in range(3 if steam else 0):
        sx = -26 + i * 26
        pts = [(sx + 8 * math.sin(STATE["t"] * 5 + i + j * 0.9), -140 - j * 22) for j in range(5)]
        stroke_path(ctx, pts, 4, (1, 1, 1, 0.55 * steam), amp=0.3, seed=622 + i)
    if splash:
        for i in range(7):
            a = -math.pi / 2 + (i - 3) * 0.35
            r = 40 + splash * 120
            ctx.arc(math.cos(a) * r * 0.8, -120 + math.sin(a) * r, 10 * (1 - splash * 0.5), 0, 2 * math.pi)
            ctx.set_source_rgb(*hexc("6b3f22"))
            ctx.fill()
    ctx.restore()


def phone(ctx, x, y, s=1.0, rot=0.0, screen=None, glow=0.0):
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(rot)
    ctx.scale(s, s)
    if glow:
        g = cairo.RadialGradient(0, 0, 0, 0, 0, 260)
        g.add_color_stop_rgba(0, 0.7, 0.85, 1.0, 0.35 * glow)
        g.add_color_stop_rgba(1, 0.7, 0.85, 1.0, 0)
        ctx.set_source(g)
        ctx.paint()
    shape(ctx, rect_pts(-110, -200, 220, 400, 30), hexc("26262e"), lw=LW, amp=0.5, seed=630)
    shape(ctx, rect_pts(-96, -180, 192, 360, 18), hexc("f6f7fb"), lw=2.5, amp=0.3, seed=631)
    if screen:
        ctx.save()
        ctx.rectangle(-96, -180, 192, 360)
        ctx.clip()
        screen(ctx)
        ctx.restore()
    ctx.restore()


def sticky(ctx, x, y, s=1.0, rot=0.0, color=hexc("ffe666"), scribble=True, seed=0):
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(rot)
    ctx.scale(s, s)
    shape(ctx, [(-50, -50), (50, -50), (50, 40), (40, 50), (-50, 50)], color, lw=3.5, amp=0.4, seed=640 + seed,
          smooth=False)
    if scribble:
        for i in range(3):
            stroke_path(ctx, [(-34, -24 + i * 22), (-10, -20 + i * 22), (30 - i * 12, -26 + i * 22)], 3,
                        (0.25, 0.25, 0.4), amp=1.2, seed=645 + seed + i)
    ctx.restore()


def keyboard(ctx, x, y, w=420, s=1.0, pressed=None):
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(s, s)
    h = w * 0.3
    shape(ctx, rect_pts(-w / 2, -h / 2, w, h, 10), hexc("d9dbe2"), lw=LW, amp=0.5, seed=650)
    cols, rows = 12, 4
    kw_ = (w - 30) / cols
    for r in range(rows):
        for c in range(cols):
            kx = -w / 2 + 15 + c * kw_
            ky = -h / 2 + 12 + r * (h - 24) / rows
            ctx.rectangle(kx + 2, ky + 2, kw_ - 4, (h - 24) / rows - 4)
    ctx.set_source_rgb(*hexc("f6f6f9"))
    ctx.fill_preserve()
    ctx.set_source_rgb(*hexc("9da0aa"))
    ctx.set_line_width(1.5)
    ctx.stroke()
    ctx.restore()


def plant(ctx, x, y, s=1.0, rustle=0.0, seed=0):
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(s, s)
    t = STATE["t"]
    for i in range(7):
        a = -math.pi / 2 + (i - 3) * 0.32 + math.sin(t * 9 + i) * 0.06 * rustle
        L = 230 - abs(i - 3) * 25
        tip = (math.cos(a) * L, -110 + math.sin(a) * L)
        mid = (math.cos(a) * L * 0.5 + 18, -110 + math.sin(a) * L * 0.5)
        shape(ctx, [(0, -110), mid, tip, (mid[0] - 30, mid[1])], hexc("4caf50") if i % 2 else hexc("3c9442"), lw=4,
              amp=0.6, seed=660 + i + seed)
    shape(ctx, [(-70, -120), (70, -120), (55, 0), (-55, 0)], hexc("c96f3f"), lw=LW, amp=0.6, seed=670 + seed,
          smooth=False)
    shape(ctx, rect_pts(-80, -138, 160, 30, 6), hexc("d98250"), lw=LW, amp=0.6, seed=671 + seed)
    ctx.restore()


def paper_sheet(ctx, x, y, s=1.0, rot=0.0, dino=True, seed=0):
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(rot)
    ctx.scale(s, s)
    shape(ctx, rect_pts(-70, -95, 140, 190, 3), WHITE, lw=3.5, amp=0.4, seed=680 + seed)
    for i in range(3):
        stroke_path(ctx, [(-50, -70 + i * 16), (50 - (i == 2) * 40, -70 + i * 16)], 3, (0.6, 0.6, 0.65), amp=0.4,
                    seed=684 + seed + i)
    if dino:
        dino_doodle(ctx, 0, 40, 0.42)
    ctx.restore()


def paper_plane(ctx, x, y, s=1.0, rot=0.0):
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(rot)
    ctx.scale(s, s)
    shape(ctx, [(-70, -10), (80, 0), (-70, 40), (-40, 8)], WHITE, lw=4, amp=0.3, seed=690, smooth=False)
    shape(ctx, [(-40, 8), (80, 0), (-60, 22)], hexc("dfe6f2"), lw=3.5, amp=0.3, seed=691, smooth=False)
    ctx.restore()


def bubble(ctx, x, y, s=1.0, kind="mail", alpha=1.0):
    """Notification bubble that pops over a monitor."""
    if alpha <= 0:
        return
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(s, s)
    ctx.push_group()
    shape(ctx, [(-56, -46), (56, -46), (56, 34), (14, 34), (0, 58), (-10, 34), (-56, 34)], WHITE, lw=4, amp=0.3,
          seed=700, smooth=False)
    if kind == "mail":
        shape(ctx, rect_pts(-34, -28, 68, 44, 3), hexc("ffd34d"), lw=3, amp=0.2, seed=701)
        stroke_path(ctx, [(-34, -28), (0, 0), (34, -28)], 3, amp=0.2, seed=702)
    elif kind == "dino":
        dino_doodle(ctx, 0, 0, 0.3, happy=True)
    elif kind == "heart":
        heart(ctx, 0, -4, 0.55)
    ctx.pop_group_to_source()
    ctx.paint_with_alpha(alpha)
    ctx.restore()


def gus_head_only(ctx, x, y, s=1.0, flip=False, **kw):
    """Just Gus's head (centre at x, y) -- for the bed and tight close-ups."""
    p = dict(GUS)
    p.update(kw)
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(-s if flip else s, s)
    ctx.rotate(p["head_tilt"])
    ctx.translate(0, 840)
    gus_head(ctx, p, STATE["t"])
    ctx.restore()
