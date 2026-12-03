"""THE TRAVELER — one parametric model, used for every shot and the reference sheet.

Natural proportions: ~1000 units tall, head ~1/7 of the height. Feet at (0, 0).
The model faces RIGHT; pass flip=True to face left.
"""
import math
import cairo
from ink import (INK, STATE, hexc, snoise, noise, shape, stroke_path, noodle, ellipse_pts, rect_pts,
                 spline, jit, clamp, lerp, glow, flame, text)

SKIN = hexc("d9ae8c")
SKIN_SH = hexc("b4876a")
HAIR = hexc("1c1a1d")
HAIR_HI = hexc("3a3438")
COAT = hexc("27303e")
COAT_HI = hexc("3a4558")
COAT_SH = hexc("161b25")
SHIRT = hexc("8c7d68")
TROUSERS = hexc("2e2b2a")
BOOT = hexc("4b3324")
BOOT_HI = hexc("6b4a33")
BAG = hexc("7a4e2b")
BAG_HI = hexc("98663a")
BRASS = hexc("c79a45")
IRIS = hexc("4a3324")

POSE = dict(
    hip=(0.0, -470.0), lean=0.0, lf=(-40, 0), rf=(50, 0), lh=(-50, -420), rh=(62, -415), kb=(-1, -1), ab=(-1, -1),
    walk=None, head_turn=0.55, head_tilt=0.0, look=(0.3, 0.0), brow=0.0, worry=0.2, blink=0.0,
    mouth=0.0, back=False, lantern=None, lantern_lit=1.0, watch=False, light=None,
    hem_sway=0.0, bag=True, hold=None,
)

THIGH, SHIN = 250, 240
UPPER, FORE = 205, 190


def ik(a, t, l1, l2, bend=1):
    dx, dy = t[0] - a[0], t[1] - a[1]
    d = max(1e-3, min(math.hypot(dx, dy), l1 + l2 - 1e-3))
    ca = clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1)
    ang = math.acos(ca)
    phi = math.atan2(dy, dx)
    j = (a[0] + l1 * math.cos(phi - bend * ang), a[1] + l1 * math.sin(phi - bend * ang))
    e = (j[0] + l2 * math.cos(math.atan2(t[1] - j[1], t[0] - j[0])),
         j[1] + l2 * math.sin(math.atan2(t[1] - j[1], t[0] - j[0])))
    return j, e


def walk_feet(ph, stride=95, lift=45):
    def foot(p, base):
        return (base + stride * math.sin(p), -max(0.0, math.cos(p)) * lift)
    return foot(ph, -10), foot(ph + math.pi, 10)


def limb(ctx, pts, w0, w1, color, seed=0, ink_w=5.5):
    """Tapered limb through 3 points."""
    a, b, c = pts
    def side(p, q, w):
        dx, dy = q[0] - p[0], q[1] - p[1]
        L = math.hypot(dx, dy) or 1
        return (-dy / L * w, dx / L * w)
    s0 = side(a, b, w0)
    s1 = side(a, c, (w0 + w1) / 2)
    s2 = side(b, c, w1)
    poly = [(a[0] + s0[0], a[1] + s0[1]), (b[0] + s1[0], b[1] + s1[1]), (c[0] + s2[0], c[1] + s2[1]),
            (c[0] - s2[0], c[1] - s2[1]), (b[0] - s1[0], b[1] - s1[1]), (a[0] - s0[0], a[1] - s0[1])]
    shape(ctx, poly, color, lw=ink_w, seed=seed, amp=1.2)


def traveler(ctx, x, y, s=1.0, flip=False, **kw):
    p = dict(POSE)
    p.update(kw)
    t = STATE["t"]
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(-s if flip else s, s)

    if p["walk"] is not None:
        lf, rf = walk_feet(p["walk"])
        bob = abs(math.cos(p["walk"])) * 12
        hip = (p["hip"][0], p["hip"][1] + bob - 12)
        p["hem_sway"] = math.sin(p["walk"]) * 0.6
    else:
        lf, rf = p["lf"], p["rf"]
        hip = p["hip"]

    # ground shadow
    ctx.save()
    ctx.scale(1, 0.12)
    g = cairo.RadialGradient(0, 0, 0, 0, 0, 220)
    g.add_color_stop_rgba(0, 0, 0, 0, 0.45)
    g.add_color_stop_rgba(1, 0, 0, 0, 0)
    ctx.set_source(g)
    ctx.arc(0, 0, 220, 0, 2 * math.pi)
    ctx.fill()
    ctx.restore()

    lean = p["lean"]
    neck = (hip[0] + math.sin(lean) * 330, hip[1] - math.cos(lean) * 330)
    sh_far = (neck[0] - 46, neck[1] + 26)
    sh_near = (neck[0] + 40, neck[1] + 30)
    hip_far = (hip[0] - 22, hip[1])
    hip_near = (hip[0] + 18, hip[1] + 4)

    kf, ff = ik(hip_far, lf, THIGH, SHIN, bend=p["kb"][0])
    kn, fn = ik(hip_near, rf, THIGH, SHIN, bend=p["kb"][1])

    if p["back"]:
        _draw_back(ctx, p, hip, neck, sh_far, sh_near, hip_far, hip_near, kf, ff, kn, fn, t)
        ctx.restore()
        return

    # far arm (behind body)
    ef, hf = ik(sh_far, p["lh"], UPPER, FORE, bend=p["ab"][0])
    limb(ctx, (sh_far, ef, hf), 29, 23, COAT_SH, seed=1)
    _hand(ctx, hf, ef, SKIN_SH, 2)

    # far leg
    _leg(ctx, hip_far, kf, ff, 3, shade=True)

    # coat back flap (far side)
    hem_y_far = kf[1] + 70
    # near leg
    _leg(ctx, hip_near, kn, fn, 4)

    # long coat
    hs = p["hem_sway"]
    hem_l = (min(kf[0], kn[0]) - 70 - hs * 25, max(kf[1], kn[1]) + 60)
    hem_r = (max(kf[0], kn[0]) + 60 - hs * 20, max(kf[1], kn[1]) + 50)
    waist_l = (hip[0] - 85, hip[1] - 40)
    waist_r = (hip[0] + 70, hip[1] - 40)
    coat = [(sh_far[0] - 22, sh_far[1] + 2), (neck[0] - 12, neck[1] - 6), (sh_near[0] + 26, sh_near[1] + 4),
            (waist_r[0] + 6, waist_r[1]), (hip[0] + 82, hip[1] + 40), (hem_r[0], hem_r[1]),
            ((hem_l[0] + hem_r[0]) / 2, (hem_l[1] + hem_r[1]) / 2 + 12), (hem_l[0], hem_l[1]),
            (hip[0] - 96, hip[1] + 40), (waist_l[0] - 6, waist_l[1])]
    shape(ctx, coat, COAT, lw=6.5, seed=10, amp=1.6, shade=(16, 0, 0.35))
    # coat folds + lapel + opening
    stroke_path(ctx, [(neck[0] + 16, neck[1] + 20), (hip[0] + 30, hip[1] - 60), (hip[0] + 40, hip[1] + 30),
                      ((hem_l[0] + hem_r[0]) / 2 + 30, hem_r[1] + 4)], 4.5, seed=11)
    stroke_path(ctx, [(hip[0] - 40, hip[1] + 60), (hem_l[0] + 50, hem_l[1] - 10)], 3, (0.03, 0.03, 0.05, 0.7),
                seed=12)
    stroke_path(ctx, [(hip[0] + 10, hip[1] + 90), (hem_r[0] - 70, hem_r[1] - 6)], 3, (0.03, 0.03, 0.05, 0.7),
                seed=13)
    shape(ctx, [(neck[0] + 4, neck[1] + 4), (neck[0] + 34, neck[1] + 14), (neck[0] + 26, neck[1] + 120),
                (neck[0] + 8, neck[1] + 60)], COAT_HI, lw=4.5, seed=14)
    for i in range(3):
        bx, by = neck[0] + 36 + i * 2, neck[1] + 150 + i * 70
        ctx.arc(bx, by, 6, 0, 2 * math.pi)
        ctx.set_source_rgb(*hexc("1a1512"))
        ctx.fill()
    # shirt at collar
    shape(ctx, [(neck[0] - 6, neck[1] - 4), (neck[0] + 18, neck[1] - 2), (neck[0] + 10, neck[1] + 34)], SHIRT,
          lw=4, seed=15)

    # bag strap across chest + satchel at far hip
    if p["bag"]:
        stroke_path(ctx, [(sh_near[0] + 10, sh_near[1] - 4), (neck[0] - 10, neck[1] + 140),
                          (hip[0] - 60, hip[1] - 10)], 18, INK, seed=16)
        stroke_path(ctx, [(sh_near[0] + 10, sh_near[1] - 4), (neck[0] - 10, neck[1] + 140),
                          (hip[0] - 60, hip[1] - 10)], 11, BAG, seed=16)
        bx, by = hip[0] - 110 - hs * 10, hip[1] - 20
        bag = [(bx - 10, by), (bx + 120, by - 6), (bx + 126, by + 110), (bx + 100, by + 126), (bx - 4, by + 124),
               (bx - 16, by + 100)]
        shape(ctx, bag, BAG, lw=5.5, seed=17, shade=(10, -6, 0.3))
        shape(ctx, [(bx - 12, by - 4), (bx + 124, by - 10), (bx + 122, by + 56), (bx + 56, by + 70),
                    (bx - 10, by + 58)], BAG_HI, lw=5, seed=18)
        shape(ctx, rect_pts(bx + 44, by + 46, 24, 26, 4), BRASS, lw=3.5, seed=19)
        for i in range(6):
            stroke_path(ctx, [(bx + i * 20, by + 112), (bx + i * 20 + 8, by + 112)], 2, (0.9, 0.8, 0.6, 0.5),
                        amp=0.4, seed=20 + i)

    # head + neck
    hx, hy = neck[0] + 6, neck[1] - 82
    shape(ctx, [(neck[0] - 18, neck[1] + 6), (neck[0] - 14, neck[1] - 40), (neck[0] + 22, neck[1] - 40),
                (neck[0] + 22, neck[1] + 8)], SKIN_SH, lw=4.5, seed=21)
    # standing coat collar (behind head on far side)
    shape(ctx, [(neck[0] - 46, neck[1] + 18), (neck[0] - 40, neck[1] - 34), (neck[0] - 8, neck[1] - 12),
                (neck[0] - 4, neck[1] + 20)], COAT_HI, lw=4.5, seed=22)
    head(ctx, hx, hy, 1.0, p)

    # near arm (in front)
    en, hn = ik(sh_near, p["rh"], UPPER, FORE, bend=p["ab"][1])
    limb(ctx, (sh_near, en, hn), 30, 24, COAT, seed=23)
    shape(ctx, ellipse_pts(sh_near[0] - 4, sh_near[1] + 10, 34, 30, 12), COAT, lw=0, seed=26)
    stroke_path(ctx, [(en[0] - 10, en[1] - 6), (en[0] + 8, en[1] + 10)], 3, (0.02, 0.02, 0.04, 0.6), seed=24)
    if p["lantern"] == "near":
        lantern(ctx, hn[0], hn[1], 1.0, p["lantern_lit"], t)
    if p["watch"]:
        pocket_watch_small(ctx, hn[0] + 6, hn[1] - 24)
    _hand(ctx, hn, en, SKIN, 25)
    if p["hold"]:
        p["hold"](ctx, hn, hf)
    ctx.restore()


def _leg(ctx, hip, knee, foot, sd, shade=False):
    col = TROUSERS if not shade else hexc("1f1d1d")
    limb(ctx, (hip, knee, foot), 34, 24, col, seed=sd)
    # boot
    ang = math.atan2(foot[1] - knee[1], foot[0] - knee[0])
    ctx.save()
    ctx.translate(*foot)
    ctx.rotate(ang - math.pi / 2)
    boot = [(-24, -120), (24, -120), (28, -20), (70, 4), (66, 26), (-28, 26), (-30, 0)]
    shape(ctx, boot, BOOT if not shade else hexc("35241a"), lw=5, seed=sd + 30, shade=(-8, -4, 0.3))
    stroke_path(ctx, [(-26, -96), (26, -96)], 3, BOOT_HI, seed=sd + 31)
    stroke_path(ctx, [(-28, 24), (64, 24)], 6, hexc("1a1410"), seed=sd + 32)
    ctx.restore()


def _hand(ctx, h, e, col, sd):
    ang = math.atan2(h[1] - e[1], h[0] - e[0])
    ctx.save()
    ctx.translate(*h)
    ctx.rotate(ang)
    shape(ctx, [(-4, -16), (24, -18), (40, -8), (42, 8), (26, 18), (-2, 16)], col, lw=4.5, seed=sd)
    stroke_path(ctx, [(16, -16), (26, -30), (34, -26)], 4.5, seed=sd + 1)
    ctx.restore()


def _draw_back(ctx, p, hip, neck, sh_far, sh_near, hip_far, hip_near, kf, ff, kn, fn, t):
    """View from behind (over-the-shoulder shots)."""
    _leg(ctx, hip_far, kf, ff, 3, shade=True)
    _leg(ctx, hip_near, kn, fn, 4)
    ef, hf = ik(sh_far, (p["lh"][0] - 20, p["lh"][1] + 40), UPPER, FORE, bend=-1)
    en, hn = ik(sh_near, (p["rh"][0] + 20, p["rh"][1] + 40), UPPER, FORE, bend=1)
    hem_l = (min(kf[0], kn[0]) - 70, max(kf[1], kn[1]) + 60)
    hem_r = (max(kf[0], kn[0]) + 70, max(kf[1], kn[1]) + 60)
    coat = [(sh_far[0] - 50, sh_far[1] + 6), (neck[0], neck[1] - 10), (sh_near[0] + 50, sh_near[1] + 6),
            (hip[0] + 90, hip[1] - 30), (hip[0] + 96, hip[1] + 50), hem_r,
            ((hem_l[0] + hem_r[0]) / 2, hem_l[1] + 14), hem_l, (hip[0] - 96, hip[1] + 50), (hip[0] - 90, hip[1] - 30)]
    shape(ctx, coat, COAT, lw=6.5, seed=40, shade=(14, 0, 0.35))
    stroke_path(ctx, [(neck[0], neck[1] + 120), (hip[0] + 4, hip[1] + 40), ((hem_l[0] + hem_r[0]) / 2, hem_l[1] + 10)],
                4, seed=41)
    stroke_path(ctx, [(hip[0] - 80, hip[1] - 26), (hip[0] + 80, hip[1] - 26)], 4, (0.02, 0.02, 0.04, 0.7), seed=42)
    if p["bag"]:
        stroke_path(ctx, [(sh_near[0] + 10, sh_near[1]), (hip[0] - 70, hip[1] - 30)], 18, INK, seed=43)
        stroke_path(ctx, [(sh_near[0] + 10, sh_near[1]), (hip[0] - 70, hip[1] - 30)], 11, BAG, seed=43)
    for sh, e, h, sd in ((sh_far, ef, hf, 44), (sh_near, en, hn, 46)):
        limb(ctx, (sh, e, h), 30, 24, COAT, seed=sd)
        _hand(ctx, h, e, SKIN_SH, sd + 1)
    if p["lantern"] == "near":
        lantern(ctx, hn[0], hn[1], 1.0, p["lantern_lit"], t)
    # collar + back of head
    shape(ctx, [(neck[0] - 50, neck[1] + 20), (neck[0] - 44, neck[1] - 36), (neck[0] + 44, neck[1] - 36),
                (neck[0] + 50, neck[1] + 20)], COAT_HI, lw=5, seed=48)
    hx, hy = neck[0], neck[1] - 86
    tilt = p["head_turn"] * 0.15
    ctx.save()
    ctx.translate(hx, hy)
    ctx.rotate(tilt)
    shape(ctx, ellipse_pts(-66, 4, 13, 22, 10), SKIN_SH, lw=4, seed=49)
    shape(ctx, ellipse_pts(66, 4, 13, 22, 10), SKIN_SH, lw=4, seed=50)
    shape(ctx, ellipse_pts(0, 0, 70, 86, 18), SKIN_SH, lw=5, seed=51)
    _hair_back(ctx)
    ctx.restore()


def _hair_back(ctx):
    pts = []
    n = 18
    for i in range(n + 1):
        a = math.radians(160 + i / n * 220)
        r = 80 + (12 if i % 2 else 0) + 6 * noise(i, 5)
        pts.append((math.cos(a) * r * 0.95, math.sin(a) * r * 0.98 - 6))
    pts += [(56, 40), (30, 62), (0, 58), (-30, 64), (-58, 38)]
    shape(ctx, pts, HAIR, lw=5, seed=52, smooth=False, amp=1.6)
    for i in range(7):
        x0 = -50 + i * 16
        stroke_path(ctx, [(x0, -60), (x0 + 8, -10), (x0 + 2, 40)], 2.5, HAIR_HI, seed=53 + i)


# ------------------------------------------------------------------ the face
def head(ctx, x, y, s, p):
    """Head centred at (x,y). Facing right; head_turn 0 = frontal, 1 = profile.
    Negative head_turn looks to the left (mirrored)."""
    t = STATE["t"]
    turn = p["head_turn"]
    sgn = -1 if turn < 0 else 1
    u = clamp(abs(turn), 0, 1)
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(s * sgn, s)
    ctx.rotate(p["head_tilt"] * sgn)

    # face outline: blend front (u=0) and 3/4-profile (u=1)
    front = [(-62, -70), (-70, -20), (-66, 28), (-48, 64), (-20, 86), (0, 90), (20, 86), (48, 64), (66, 28), (70, -20),
             (62, -70), (30, -96), (-30, -96)]
    prof = [(-60, -70), (-70, -20), (-60, 30), (-36, 66), (4, 88), (34, 86), (52, 66), (60, 40), (70, 18), (62, -6),
            (66, -46), (40, -94), (-20, -100)]
    face = [(lerp(a[0], b[0], u), lerp(a[1], b[1], u)) for a, b in zip(front, prof)]
    # ear (far side hidden when turned)
    ear_x = lerp(-70, -40, u)
    shape(ctx, ellipse_pts(ear_x, -4, 13, 22, 10), SKIN_SH, lw=4.5, seed=60)
    if u < 0.4:
        shape(ctx, ellipse_pts(70, -4, 13, 22, 10), SKIN_SH, lw=4.5, seed=61)
    shape(ctx, face, SKIN, lw=5.5, seed=62, amp=1.0, shade=(-10 - 10 * u, -4, 0.28))
    # jaw shadow + stubble
    ctx.save()
    spline(ctx, jit(face, 1.0, 62))
    ctx.clip()
    g = cairo.LinearGradient(0, 30, 0, 95)
    g.add_color_stop_rgba(0, 0.16, 0.12, 0.12, 0.0)
    g.add_color_stop_rgba(1, 0.16, 0.12, 0.12, 0.35)
    ctx.set_source(g)
    ctx.rectangle(-90, 20, 180, 90)
    ctx.fill()
    for i in range(60):
        sx = -50 + noise(i, 1) * 110 + u * 10
        sy = 40 + noise(i, 2) * 50
        ctx.rectangle(sx, sy, 1.8, 1.8)
    ctx.set_source_rgba(0.12, 0.09, 0.08, 0.45)
    ctx.fill()
    # light from a lantern / fire (warm rim)
    if p.get("light"):
        lx, ly, la = p["light"]
        g = cairo.RadialGradient(lx * 90, ly * 90, 0, lx * 90, ly * 90, 170)
        g.add_color_stop_rgba(0, 1.0, 0.72, 0.35, 0.45 * la)
        g.add_color_stop_rgba(1, 1.0, 0.72, 0.35, 0)
        ctx.set_source(g)
        ctx.paint()
    ctx.restore()

    # eyes: near (viewer-left) and far (beyond the nose)
    eyes = [(lerp(-28, -2, u), -12, lerp(19, 20, u), 0), (lerp(28, 44, u), -12, lerp(19, 12, u), 1)]
    lx, ly = p["look"]
    blink = p["blink"]
    for ex, ey, ew, i in eyes:
        eh = 9.5
        # tired under-eye
        stroke_path(ctx, [(ex - ew * 0.8, ey + eh + 5), (ex, ey + eh + 9), (ex + ew * 0.8, ey + eh + 5)], 2,
                    (0.35, 0.22, 0.2, 0.6), seed=63 + i)
        alm = [(ex - ew, ey + 1), (ex - ew * 0.4, ey - eh), (ex + ew * 0.5, ey - eh * 0.9), (ex + ew, ey),
               (ex + ew * 0.3, ey + eh * 0.8), (ex - ew * 0.5, ey + eh * 0.7)]
        shape(ctx, alm, hexc("efe6d8"), lw=0, seed=64 + i, amp=0.5)
        ctx.save()
        spline(ctx, alm)
        ctx.clip()
        ix = ex + lx * ew * 0.55
        iy = ey + ly * eh * 0.5
        ctx.arc(ix, iy, 7.5, 0, 2 * math.pi)
        ctx.set_source_rgb(*IRIS)
        ctx.fill()
        ctx.arc(ix, iy, 3.6, 0, 2 * math.pi)
        ctx.set_source_rgb(0.03, 0.02, 0.02)
        ctx.fill()
        ctx.arc(ix + 2.2, iy - 2.4, 1.8, 0, 2 * math.pi)
        ctx.set_source_rgb(1, 1, 1)
        ctx.fill()
        # lid
        lid = clamp(blink + 0.18, 0, 1)
        ctx.rectangle(ex - ew - 4, ey - eh - 4, ew * 2 + 8, (eh * 2 + 6) * lid)
        ctx.set_source_rgb(*SKIN_SH)
        ctx.fill()
        ctx.restore()
        ly2 = ey - eh + (eh * 2) * clamp(blink + 0.18, 0, 1) * 0.9
        stroke_path(ctx, [(ex - ew - 2, ey + 1), (ex - ew * 0.3, ly2 - 1), (ex + ew * 0.6, ly2), (ex + ew + 2, ey)],
                    4.2, seed=66 + i, amp=0.6)
        stroke_path(ctx, [(ex - ew * 0.7, ey + eh * 0.75), (ex + ew * 0.6, ey + eh * 0.7)], 1.6,
                    (0.2, 0.12, 0.1, 0.7), seed=68 + i, amp=0.4)
    # brows (worry raises inner ends)
    for ex, ey, ew, i in eyes:
        inner = 1 if i == 0 else -1   # inner end direction (toward nose)
        by = ey - 24 - p["brow"] * 8
        wr = p["worry"] * 9
        a = (ex - ew - 2, by + 2 + (wr if inner < 0 else -0) * 0.3)
        b = (ex, by - 4)
        c = (ex + ew + 2, by + (-wr if inner > 0 else 2))
        if inner > 0:
            pts = [a, b, (c[0], by - wr)]
        else:
            pts = [(a[0], by - wr), b, c]
        stroke_path(ctx, pts, 7.5, HAIR, seed=70 + i, amp=0.8)
    # nose
    nose = [(lerp(-4, 40, u), -10), (lerp(-9, 58, u), 6), (lerp(-8, 70, u), lerp(22, 18, u)),
            (lerp(2, 56, u), 30)]
    stroke_path(ctx, nose, 4.2, seed=72, amp=0.5)
    stroke_path(ctx, [(lerp(4, 50, u), 29), (lerp(12, 46, u), 24)], 3, seed=73, amp=0.3)
    # mouth
    mx = lerp(0, 40, u)
    m = p["mouth"]
    if m > 0.05:
        shape(ctx, ellipse_pts(mx, 54, 12 - 3 * u, 4 + 9 * m, 10), hexc("3a1c1a"), lw=3.5, seed=73)
    else:
        stroke_path(ctx, [(mx - 20 + 8 * u, 53), (mx, 55), (mx + 18 - 6 * u, 52)], 4, seed=74, amp=0.6)
    stroke_path(ctx, [(mx - 10, 66), (mx + 8, 66)], 2, (0.3, 0.18, 0.15, 0.5), seed=75, amp=0.4)

    # messy dark hair
    _hair_front(ctx, u, t)
    ctx.restore()


def _hair_front(ctx, u, t):
    pts = []
    n = 16
    for i in range(n + 1):
        a = math.radians(150 + i / n * 250)
        r = 92 + (14 if i % 2 else 0) + 7 * noise(i, 7)
        pts.append((math.cos(a) * r * 0.8 - 4 * u, math.sin(a) * r * 0.9 - 24))
    # fringe falling over the forehead
    fr = [(lerp(64, 62, u), -54), (lerp(40, 54, u), -36), (lerp(28, 30, u), -60), (6, -40), (-14, -62), (-34, -42),
          (-52, -64), (-66, -40), (-74, -10)]
    pts += fr
    shape(ctx, pts, HAIR, lw=5, seed=80, smooth=False, amp=1.8)
    for i in range(6):
        x0 = -50 + i * 20
        stroke_path(ctx, [(x0, -96), (x0 + 10, -76), (x0 + 6, -56)], 2.5, HAIR_HI, seed=81 + i)
    # stray strands
    stroke_path(ctx, [(10, -50), (22, -26), (16, -14)], 3.5, HAIR, seed=88)
    stroke_path(ctx, [(-30, -108), (-40, -128), (-26, -136)], 3.5, HAIR, seed=89)


# ------------------------------------------------------------------ props
def lantern(ctx, x, y, s, lit, t):
    """Lantern hanging from a hand at (x, y)."""
    ctx.save()
    ctx.translate(x, y)
    sway = math.sin(t * 2.3) * 0.06
    ctx.rotate(sway)
    ctx.scale(s, s)
    stroke_path(ctx, [(0, 0), (0, 26)], 4, seed=90)
    shape(ctx, ellipse_pts(0, 30, 16, 8, 10), hexc("2c2620"), lw=4, seed=91)
    shape(ctx, [(-26, 40), (26, 40), (20, 52), (-20, 52)], hexc("3b3128"), lw=4, seed=92, smooth=False)
    body = [(-24, 52), (24, 52), (28, 120), (-28, 120)]
    if lit > 0:
        glow(ctx, 0, 92, 120, (1.0, 0.72, 0.32), 0.55 * lit)
    shape(ctx, body, (1.0, 0.82, 0.45, 0.25 + 0.6 * lit) if lit > 0 else (0.25, 0.25, 0.28, 0.6), lw=4, seed=93,
          smooth=False)
    if lit > 0:
        ctx.save()
        poly = body
        ctx.move_to(*poly[0])
        for q in poly[1:]:
            ctx.line_to(*q)
        ctx.close_path()
        ctx.clip()
        flame(ctx, 0, 112, 0.65 * lit, t, seed=3)
        ctx.restore()
    for xx in (-24, 0, 24):
        stroke_path(ctx, [(xx, 52), (xx * 1.15, 120)], 3.5, hexc("2c2620"), seed=94 + xx)
    shape(ctx, [(-32, 118), (32, 118), (28, 132), (-28, 132)], hexc("3b3128"), lw=4, seed=97, smooth=False)
    ctx.restore()


def pocket_watch_small(ctx, x, y):
    stroke_path(ctx, [(x, y), (x - 30, y - 40), (x - 50, y - 30)], 2.5, BRASS, seed=98)
    shape(ctx, ellipse_pts(x, y, 20, 20, 12), BRASS, lw=4, seed=99)
    shape(ctx, ellipse_pts(x, y, 14, 14, 12), hexc("efe3c8"), lw=2.5, seed=100)


def clock_face(ctx, x, y, r, hour, minute, second=None, style="wall", t=0.0, numerals=True, rim=BRASS):
    """Hand-inked clock face. Times are floats; hour hand includes minutes."""
    shape(ctx, ellipse_pts(x, y, r * 1.12, r * 1.12, 24), rim, lw=6, seed=110, amp=1.2, shade=(-6, -6, 0.35))
    shape(ctx, ellipse_pts(x, y, r, r, 24), hexc("e9dcc0"), lw=5, seed=111, amp=1.0)
    g = cairo.RadialGradient(x - r * 0.3, y - r * 0.3, r * 0.1, x, y, r)
    g.add_color_stop_rgba(0, 1, 1, 1, 0.0)
    g.add_color_stop_rgba(1, 0.35, 0.25, 0.12, 0.45)
    ctx.set_source(g)
    ctx.arc(x, y, r, 0, 2 * math.pi)
    ctx.fill()
    roman = ["XII", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI"]
    for i in range(60):
        a = i / 60 * 2 * math.pi - math.pi / 2
        r0 = r * (0.86 if i % 5 == 0 else 0.92)
        ctx.move_to(x + math.cos(a) * r0, y + math.sin(a) * r0)
        ctx.line_to(x + math.cos(a) * r * 0.97, y + math.sin(a) * r * 0.97)
    ctx.set_source_rgba(*INK, 0.85)
    ctx.set_line_width(max(1.5, r * 0.012))
    ctx.stroke()
    if numerals:
        for i in range(12):
            a = i / 12 * 2 * math.pi - math.pi / 2
            text(ctx, roman[i], x + math.cos(a) * r * 0.72, y + math.sin(a) * r * 0.72, r * 0.15, INK,
                 font="Cinzel", rot=a + math.pi / 2, wobble=0.3, seed=i)
    # hands
    ha = (hour % 12) / 12 * 2 * math.pi - math.pi / 2
    ma = minute / 60 * 2 * math.pi - math.pi / 2
    for ang, ln, wd in ((ha, 0.5, 0.06), (ma, 0.78, 0.04)):
        ex, ey = x + math.cos(ang) * r * ln, y + math.sin(ang) * r * ln
        px, py = -math.sin(ang) * r * wd, math.cos(ang) * r * wd
        pts = [(x - math.cos(ang) * r * 0.1 + px * 0.5, y - math.sin(ang) * r * 0.1 + py * 0.5),
               (x + math.cos(ang) * r * ln * 0.6 + px, y + math.sin(ang) * r * ln * 0.6 + py), (ex, ey),
               (x + math.cos(ang) * r * ln * 0.6 - px, y + math.sin(ang) * r * ln * 0.6 - py),
               (x - math.cos(ang) * r * 0.1 - px * 0.5, y - math.sin(ang) * r * 0.1 - py * 0.5)]
        shape(ctx, pts, hexc("1a1410"), lw=2, seed=112, smooth=False, amp=0.3)
    if second is not None:
        sa = second / 60 * 2 * math.pi - math.pi / 2
        ctx.move_to(x - math.cos(sa) * r * 0.15, y - math.sin(sa) * r * 0.15)
        ctx.line_to(x + math.cos(sa) * r * 0.85, y + math.sin(sa) * r * 0.85)
        ctx.set_source_rgb(*hexc("8a2a1e"))
        ctx.set_line_width(max(1.5, r * 0.015))
        ctx.stroke()
    ctx.arc(x, y, r * 0.05, 0, 2 * math.pi)
    ctx.set_source_rgb(*BRASS)
    ctx.fill_preserve()
    ctx.set_source_rgb(*INK)
    ctx.set_line_width(2)
    ctx.stroke()
    # glass glint
    ctx.save()
    ctx.arc(x, y, r, 0, 2 * math.pi)
    ctx.clip()
    ctx.move_to(x - r, y - r * 0.2)
    ctx.line_to(x - r * 0.2, y - r)
    ctx.line_to(x + r * 0.05, y - r)
    ctx.line_to(x - r, y + r * 0.05)
    ctx.close_path()
    ctx.set_source_rgba(1, 1, 1, 0.12)
    ctx.fill()
    ctx.restore()
