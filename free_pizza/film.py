"""THE FREE PIZZA — shot list, staging, camera and overlays.

All times are in seconds. Each shot draws the full frame for its local time.
"""
import math
import random
import cairo
from toon import (W, H, FPS, INK, STATE, set_frame, hexc, noise, snoise, clamp, lerp, prog, k, track,
                  ease_io, ease_out, ease_in, ease_back, ease_elastic, shape, stroke_path, ellipse_pts,
                  rect_pts, text, soft_shadow)
from characters import gus, cashier, bird, pizza_box, pizza, slice_, disguise, JACKET, COAT, BOX
from world import (exterior, interior, counter, plant, pizza_pile, pile_items, free_sign, GROUND_EXT,
                   FLOOR_INT)

DURATION = 48.6
CASH_X, CASH_Y, CASH_S = 1560, 1450, 1.15
GUS_COUNTER_X = 1330
PLANT_X = 250
PILE_X = 1150
GX_P = 720          # Gus's spot beside the potted plant


# ------------------------------------------------------------------ camera
def cam(ctx, cx, cy, z, rot=0.0, shake=0.0):
    t = STATE["t"]
    sx = snoise(t * 37, 1) * shake
    sy = snoise(t * 41, 2) * shake
    ctx.translate(W / 2 + sx, H / 2 + sy)
    ctx.rotate(rot + snoise(t * 23, 3) * shake * 0.0006)
    ctx.scale(z, z)
    ctx.translate(-cx, -cy)


def walk_phase(t, speed=11.0):
    return t * speed


# ------------------------------------------------------------------ helpers
def held_box(w=190, y=-300, x=0, rot=0.0):
    return lambda c: pizza_box(c, x, y, w, rot=rot)


def int_scene(ctx, gus_draw=None, cash=None, plant_front=False, stash=0, pile=0.0, stack=6,
              bulbs=0.0, flash=0.0, extra_back=None, extra_front=None, rustle=0.0):
    interior(ctx, bulbs, flash)
    if cash is not None:
        cashier(ctx, CASH_X, CASH_Y, CASH_S, **cash)
    counter(ctx, stack=stack)
    if not plant_front:
        plant(ctx, PLANT_X, FLOOR_INT, 1.0, rustle)
    for i in range(stash):
        pizza_box(ctx, 120 + (i % 2) * 40, FLOOR_INT - 30 - i * 42, 190, seed=60 + i)
    if extra_back:
        extra_back(ctx)
    if pile > 0:
        pizza_pile(ctx, PILE_X, FLOOR_INT + 20, 1.0, pile)
    if gus_draw:
        gus_draw(ctx)
    if plant_front:
        plant(ctx, PLANT_X, FLOOR_INT, 1.0, rustle)
    if extra_front:
        extra_front(ctx)


def speed_lines(ctx, amount, cx=W / 2, cy=H / 2, color=(1, 1, 1)):
    if amount <= 0:
        return
    b = STATE["boil"]
    for i in range(46):
        a = i / 46 * 2 * math.pi + snoise(i, b) * 0.05
        r0 = 520 + 220 * noise(i, b)
        r1 = 1500
        ctx.move_to(cx + math.cos(a) * r0, cy + math.sin(a) * r0)
        ctx.line_to(cx + math.cos(a + 0.015) * r1, cy + math.sin(a + 0.015) * r1)
        ctx.line_to(cx + math.cos(a - 0.015) * r1, cy + math.sin(a - 0.015) * r1)
        ctx.close_path()
    ctx.set_source_rgba(*color, 0.75 * amount)
    ctx.fill()


def horiz_lines(ctx, amount):
    if amount <= 0:
        return
    b = STATE["boil"]
    for i in range(24):
        y = noise(i, b) * H
        x = noise(i, b + 9) * W
        ctx.rectangle(x - 300, y, 600 + 400 * noise(i, 3), 6 + 10 * noise(i, 4))
    ctx.set_source_rgba(1, 1, 1, 0.55 * amount)
    ctx.fill()


def star(ctx, x, y, r, rot=0.0, color=(1, 0.97, 0.6)):
    pts = []
    for i in range(8):
        a = rot + i * math.pi / 4
        rr = r if i % 2 == 0 else r * 0.28
        pts.append((x + math.cos(a) * rr, y + math.sin(a) * rr))
    shape(ctx, pts, color, lw=4, smooth=False, amp=0.8, seed=int(x) % 97)


def flying_jacket(ctx, x, y, rot, s=1.0):
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(rot)
    ctx.scale(s, s)
    jk = [(-70, -120), (0, -128), (70, -120), (150, -80), (130, -40), (110, -60), (112, 110), (-112, 110),
          (-110, -60), (-130, -40), (-150, -80)]
    shape(ctx, jk, JACKET, lw=6, seed=777)
    stroke_path(ctx, [(0, -120), (0, 110)], 4)
    ctx.restore()


def coat_flat(ctx, x, y, rot, s=1.0):
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(rot)
    ctx.scale(s, s)
    pts = [(-100, -190), (100, -190), (150, -140), (200, 180), (-200, 180), (-150, -140)]
    shape(ctx, pts, COAT, lw=7, seed=778, shade=(-14, -8, 0.2))
    stroke_path(ctx, [(-190, 20), (190, 20)], 18, hexc("a8864f"))
    ctx.restore()


# ------------------------------------------------------------------ shots
def shot_A(ctx, t):   # 0.0 – 1.6  street, hungry walk, double-take
    if t < 1.1:
        gx = 330 + t * 880
        flip, walk, face = False, walk_phase(t, 13), 0.55
    else:
        gx = 330 + 1.1 * 880 - k(t, 1.1, 1.5, 0, 70, ease_out)
        flip, walk, face = True, (walk_phase(t, 30) if t < 1.45 else None), 0.6
    cx = k(t, 0, 1.6, 620, 1060)
    cam(ctx, cx, 1180, 1.22)
    exterior(ctx)
    growl = 0.2 < t < 0.95
    snap = t > 1.1
    gus(ctx, gx, GROUND_EXT, 0.92, flip=flip, walk=walk, face=face,
        la=(-60, -230) if growl else (-120, -240 + 20 * math.sin(t * 13)),
        ra=(20, -250) if growl else (120, -240 - 20 * math.sin(t * 13)),
        mouth="frown" if not snap else "O", mw=0.8, eyes=1.0 if not snap else 1.35,
        look=(0.1, 0.25) if not snap else (1, -0.3), sad=0.6 if not snap else 0,
        bob=abs(math.sin(t * 13)) * 12 if not snap else 0, lean=0.04 if not snap else -0.12,
        head_tilt=0.0 if not snap else -0.15)
    if growl:
        for i in range(3):
            r = 40 + i * 30 + (t * 120 % 30)
            ctx.arc(gx + 10, GROUND_EXT - 240, r, -0.6, 0.6)
            ctx.set_source_rgba(*INK, 0.6)
            ctx.set_line_width(5)
            ctx.stroke()


def shot_B(ctx, t):   # 1.6 – 2.5  zoom on the sign
    z = k(t, 0, 0.35, 1.5, 2.25, ease_back)
    cam(ctx, 880, 1000, z, rot=-0.03 * ease_out(prog(t, 0, 0.3)))
    exterior(ctx, sign_glow=0.6 + 0.4 * math.sin(t * 12))


def gus_face_ext(ctx, t, **kw):
    gus(ctx, 1080, GROUND_EXT, 0.92, **kw)


def shot_C(ctx, t):   # 2.5 – 5.0  eyes pop, look left/right, evil smile
    T = 2.5 + t
    pop = ease_elastic(prog(T, 2.58, 3.0))
    eyes = 1.0 + 1.25 * pop - k(T, 3.2, 3.4, 0, 0.9)
    lookx = track(T, [(3.15, 0.0), (3.3, -1.0), (3.6, -1.0), (3.72, 1.0), (4.0, 1.0), (4.15, 0.2)])
    face = track(T, [(3.15, 0.15), (3.3, -0.55), (3.6, -0.55), (3.72, 0.6), (4.0, 0.6), (4.15, 0.2)])
    evil = k(T, 4.1, 4.6, 0, 1)
    mouth = "O" if T < 3.15 else ("flat" if T < 4.15 else ("smile" if T < 4.35 else "evil"))
    z = 2.15 + 0.3 * pop * (1 - prog(T, 3.0, 3.3)) + k(T, 4.15, 5.0, 0, 0.35)
    cam(ctx, 1080 + 20, 1110, z, shake=10 if 2.58 < T < 2.8 else 0)
    exterior(ctx)
    gus_face_ext(ctx, t, eyes=eyes, face=face, look=(lookx, -0.1 if T < 3.1 else 0.15), mouth=mouth,
                 mw=1.0, evil=evil, brow=0.42 * evil - 0.25 * pop * (1 - evil), brow_y=30 * pop * (1 - evil),
                 sweat=0, head_tilt=0.05 * evil)
    if evil > 0:
        ctx.identity_matrix()
        g = cairo.RadialGradient(W / 2, H / 2, 300, W / 2, H / 2, 1200)
        g.add_color_stop_rgba(0, 0.2, 0.05, 0.3, 0)
        g.add_color_stop_rgba(1, 0.2, 0.05, 0.3, 0.6 * evil)
        ctx.set_source(g)
        ctx.paint()


def shot_D(ctx, t):   # 5.0 – 6.6  first pizza, zip away
    T = 5.0 + t
    box_x = k(T, 5.15, 5.5, 1700, 1460, ease_out)
    grabbed = T > 5.6
    zip_u = ease_in(prog(T, 5.85, 6.15))
    gx = lerp(GUS_COUNTER_X, -300, zip_u)
    cam(ctx, 1430, 1120, 1.0 + 0.03 * t)
    cash = dict(lid=0.55, mouth="flat", look=(-0.6, 0.3),
                ra=((box_x + 80 - CASH_X) / CASH_S, (1080 - CASH_Y) / CASH_S) if not grabbed else (170, -330),
                hr="open")

    def g(c):
        if not grabbed:
            pizza_box(c, box_x, 1105, 190, seed=90)
        gus(
            c, gx, FLOOR_INT, 1.0, face=0.6 if not grabbed else 0.6, flip=grabbed and zip_u > 0,
            eyes=1.3 if not grabbed else 1.1, look=(0.8, -0.6) if not grabbed else (1, 0),
            mouth="grin" if T < 5.6 else "evil", mw=0.8, evil=0.4 if grabbed else 0,
            la=(-20, -560) if (T > 5.45 and not grabbed) else ((-90, -300) if grabbed else (-110, -250)),
            ra=(170, -600) if (T > 5.45 and not grabbed) else ((90, -300) if grabbed else (110, -250)),
            hold=held_box(y=-330) if grabbed else None, walk=walk_phase(T, 40) if zip_u > 0 else None,
            lean=-0.25 * zip_u)
    int_scene(ctx, g, cash)
    if 5.85 < T < 6.4:
        for i in range(5):
            u = prog(T, 5.85 + i * 0.03, 6.4)
            r = 50 + 120 * u
            ctx.arc(GUS_COUNTER_X + 40 - i * 50, FLOOR_INT - 40 - (i % 2) * 40, r, 0, 2 * math.pi)
            ctx.set_source_rgba(1, 1, 1, 0.8 * (1 - u))
            ctx.fill()


def shot_E(ctx, t):   # 6.6 – 8.2  behind the plant: sunglasses + fake moustache
    T = 6.6 + t
    glasses = T > 6.95
    stache = "big" if T > 7.45 else None
    sq = 1.0 - 0.12 * math.exp(-12 * max(0, T - 6.95)) * (T > 6.95) - 0.1 * math.exp(-12 * max(0, T - 7.45)) * (T > 7.45)
    cam(ctx, 590, 1230, 1.5, rot=0.02)
    peek = k(T, 6.6, 6.8, -0.25, 0.0, ease_out)
    gl_y = k(T, 6.8, 6.95, -500, 0, ease_in)
    st_y = k(T, 7.3, 7.45, -500, 0, ease_in)

    def g(c):
        gus(c, GX_P, FLOOR_INT, 1.0, face=-0.3, eyes=1.1, look=track(T, [(6.6, (-1.0, 0.0)), (6.8, (1.0, 0.0)),
                                                                          (6.95, (0.0, 0.0))]),
            glasses=glasses, stache=stache, mouth="evil" if T < 7.45 else "grin", mw=0.75, evil=0.25,
            squash=sq, lean=peek, la=(-130, -470) if T < 7.6 else (-120, -260),
            ra=(120, -480) if T < 7.6 else (130, -260), brow=0.3,
            hr="thumb" if T > 7.75 else "open")
        if not glasses and T > 6.8:
            disguise(c, "glasses", GX_P - 60, FLOOR_INT - 590 + gl_y, 1.4)
        if stache is None and T > 7.3:
            disguise(c, "stache", GX_P - 30, FLOOR_INT - 490 + st_y, 1.4)
    int_scene(ctx, g, None, plant_front=True, stash=1, rustle=1.0 if T < 7.6 else 0.2)
    if 6.95 < T < 7.3:
        star(ctx, GX_P - 90, FLOOR_INT - 640, 50 * ease_back(prog(T, 6.95, 7.1)), T * 3)


def gus_disguise_kw(stage):
    if stage == 1:
        return dict(glasses=True, stache="big")
    if stage == 2:
        return dict(jacket=False, hat="bucket", stache="tiny")
    return {}


def shot_counter_walkin(ctx, t, T0, stage, cash_kw):
    T = T0 + t
    gx = k(T, T0, T0 + 0.8, 820, GUS_COUNTER_X, ease_out)
    walking = T < T0 + 0.8
    cam(ctx, 1380, 1120, k(T, T0, T0 + 1.2, 1.0, 1.06))
    kw = gus_disguise_kw(stage)

    def g(c):
        gus(c, gx, FLOOR_INT, 1.0, face=0.6, walk=walk_phase(T, 12) if walking else None, mouth="grin", mw=0.6, look=(0.8, -0.5), lean=-0.1, bob=abs(math.sin(T * 12)) * 14 * walking,
            la=(-130, -200), ra=(140, -200) if stage == 1 else (150, -330), brow=-0.15,
            hr="open", **kw)
    int_scene(ctx, g, dict(cash_kw, look=(-0.7, 0.4)), stack=5 if stage == 1 else 4)


def shot_F(ctx, t):   # 8.2 – 9.4  back at the counter in disguise #1
    shot_counter_walkin(ctx, t, 8.2, 1, dict(lid=0.5, mouth="flat"))


def cashier_close(ctx, T, **kw):
    hx, hy = CASH_X, CASH_Y - 590 * CASH_S
    return hx, hy


def shot_G(ctx, t):   # 9.4 – 10.8  cashier: suspicious stare
    T = 9.4 + t
    hx, hy = CASH_X, CASH_Y - 560 * CASH_S
    cam(ctx, hx - 60, hy - 20, k(T, 9.4, 10.8, 1.55, 1.95, ease_io))
    sq = k(T, 9.6, 10.1, 0, 0.45)

    def g(c):
        gus(c, GUS_COUNTER_X - 80, FLOOR_INT, 1.0, face=0.6, glasses=True, stache="big", mouth="grin", mw=0.6,
            sweat=1 if T > 10.2 else 0)
    int_scene(ctx, g, dict(lid=0.3, squint=sq, brow=k(T, 9.6, 10.1, 0, 0.8), look=(-0.8, 0.5), mouth="flat"),
              stack=5)


def shot_H(ctx, t):   # 10.8 – 11.8  second pizza, zip away
    T = 10.8 + t
    box_x = k(T, 10.85, 11.15, 1700, 1460, ease_out)
    grabbed = T > 11.25
    zip_u = ease_in(prog(T, 11.35, 11.65))
    gx = lerp(GUS_COUNTER_X, -300, zip_u)
    cam(ctx, 1430, 1120, 1.0)
    cash = dict(lid=0.7, mouth="flat", look=(-0.6, 0.3), squint=0.2, brow=0.5,
                ra=((box_x + 80 - CASH_X) / CASH_S, (1080 - CASH_Y) / CASH_S) if not grabbed else (170, -330))

    def g(c):
        if not grabbed:
            pizza_box(c, box_x, 1105, 190, seed=91)
        gus(c, gx, FLOOR_INT, 1.0, face=0.6, flip=zip_u > 0, glasses=True, stache="big", mouth="grin", mw=0.7,
            la=(-20, -560) if (T > 11.0 and not grabbed) else (-90, -300),
            ra=(170, -600) if (T > 11.0 and not grabbed) else (90, -300),
            hold=held_box(y=-330) if grabbed else None, walk=walk_phase(T, 40) if zip_u > 0 else None,
            lean=-0.25 * zip_u)
    int_scene(ctx, g, cash, stack=4)


def shot_I(ctx, t):   # 11.8 – 15.0  quick-change: jacket off, hat on, draws tiny moustache
    T = 11.8 + t
    jacket = T < 12.05
    hat = "bucket" if T > 12.75 else None
    drawing = 13.3 < T < 14.1
    stache = "tiny" if T > 14.0 else None
    glasses = T < 12.05
    big = "big" if T < 12.05 else None
    cam(ctx, 610, 1210, k(T, 11.8, 15.0, 1.45, 1.58), rot=-0.015)
    hat_y = k(T, 12.5, 12.75, -600, 0, ease_in)
    sq = 1 - 0.15 * math.exp(-14 * max(0, T - 12.75)) * (T > 12.75)

    def g(c):
        mx = GX_P - 0.3 * 38 - 40 + 30 * math.sin(T * 30)
        gus(c, GX_P, FLOOR_INT, 1.0, face=-0.3, jacket=jacket, hat=hat, glasses=glasses,
            stache=stache if not big else big, squash=sq,
            mouth="O" if drawing else ("grin" if T > 14.1 else "evil"), mw=0.7, evil=0.2,
            look=(-0.5, 0.6) if drawing else (0.3, 0), eyes=1.2 if drawing else 1.0,
            la=(-130, -250), ra=((mx - GX_P) + 10, -500) if drawing else ((150, -440) if T > 14.3 else (120, -260)),
            hr="fist" if drawing else ("thumb" if T > 14.3 else "open"))
        if drawing:
            c.save()
            c.translate(mx + 10, FLOOR_INT - 520)
            c.rotate(-0.6)
            shape(c, rect_pts(-12, -90, 24, 110, 8), hexc("1d1a24"), lw=4, seed=5)
            shape(c, rect_pts(-12, -110, 24, 30, 6), hexc("f2f2f2"), lw=4, seed=6)
            c.restore()
        if hat is None and T > 12.5:
            gus_hat_only(c, GX_P, FLOOR_INT + hat_y)
    int_scene(ctx, g, None, plant_front=True, stash=2, rustle=1.0 if T < 12.9 else 0.3)
    if 12.0 < T < 12.9:   # jacket + old disguise flying off
        u = prog(T, 12.05, 12.9)
        flying_jacket(ctx, GX_P - 900 * u, FLOOR_INT - 300 - 900 * u + 1300 * u * u, u * 9)
        disguise(ctx, "glasses", GX_P + 700 * u, FLOOR_INT - 600 - 700 * u + 1100 * u * u, 1.3, u * 12)
        disguise(ctx, "stache", GX_P + 300 * u, FLOOR_INT - 480 - 900 * u + 1400 * u * u, 1.3, -u * 10)


def gus_hat_only(ctx, x, y):
    from characters import draw_hair
    ctx.save()
    ctx.translate(x, y)
    draw_hair(ctx, dict(hat="bucket", wiggle=0), (0, -575))
    ctx.restore()


def shot_J(ctx, t):   # 15.0 – 16.2  walk back with disguise #2
    shot_counter_walkin(ctx, t, 15.0, 2, dict(lid=0.4, mouth="flat", squint=0.3, brow=0.6))


def shot_K(ctx, t):   # 16.2 – 17.5  cashier: confused
    T = 16.2 + t
    hx, hy = CASH_X, CASH_Y - 560 * CASH_S
    cam(ctx, hx - 40, hy - 40, k(T, 16.2, 17.5, 1.6, 1.8), rot=k(T, 16.2, 16.6, 0, 0.04))
    conf = ease_elastic(prog(T, 16.35, 16.8))

    def g(c):
        gus(c, GUS_COUNTER_X - 80, FLOOR_INT, 1.0, face=0.6, jacket=False, hat="bucket", stache="tiny",
            mouth="grin", mw=0.6)
    int_scene(ctx, g, dict(lid=0.0, confused=conf, look=(-0.6, 0.3), mouth="O" if T > 16.5 else "flat",
                           brow=0.0), stack=4)
    for i, t0 in enumerate((16.5, 16.75, 17.0)):
        if T > t0:
            sc = ease_back(prog(T, t0, t0 + 0.2))
            qx = hx + 40 + i * 120
            qy = hy - 420 - i * 40 + math.sin(T * 6 + i) * 10
            text(ctx, "?", qx, qy, 170 * sc, hexc("ffd23f"), outline=10, rot=-0.2 + i * 0.2, seed=60 + i)


def shot_L(ctx, t):   # 17.5 – 18.8  Gus: confident thumbs-up + teeth sparkle
    T = 17.5 + t
    hy = FLOOR_INT - 575
    cam(ctx, GUS_COUNTER_X + 60, hy + 70, k(T, 17.5, 17.8, 2.4, 1.95, ease_back))

    def g(c):
        gus(c, GUS_COUNTER_X, FLOOR_INT, 1.0, face=0.1, jacket=False, hat="bucket", stache="tiny",
            mouth="grin", mw=1.0, ra=(270, -470), hr="thumb", la=(-130, -250), brow=-0.2, look=(0, 0),
            lid=0.15 if int(T * 3) % 5 else 0.6)
    int_scene(ctx, g, dict(lid=0.0, confused=1.0, look=(-0.6, 0.3), mouth="O"), stack=4)
    if T > 17.8:
        sc = ease_back(prog(T, 17.8, 18.0))
        star(ctx, GUS_COUNTER_X + 40, FLOOR_INT - 440, 70 * sc, T * 4)
        star(ctx, GUS_COUNTER_X + 200, FLOOR_INT - 640, 45 * sc, -T * 4)


def shot_M(ctx, t):   # 18.8 – 21.6  the trench coat + stuffing everything inside
    T = 18.8 + t
    coat_on = T > 19.45
    drop = k(T, 19.15, 19.45, -1300, 0, ease_in)
    fedora = T > 19.9
    lumps = clamp((T - 20.0) / 1.3)
    sq = 1 - 0.18 * math.exp(-10 * max(0, T - 19.45)) * coat_on
    cam(ctx, 420, 1200, k(T, 18.8, 21.6, 1.35, 1.5), rot=0.01)
    flies = [(20.05, "box"), (20.25, "stache"), (20.4, "box"), (20.55, "glasses"), (20.7, "wig"),
             (20.85, "hat"), (21.0, "box"), (21.15, "nose")]

    def g(c):
        bump = sum(math.exp(-14 * max(0, T - (tf + 0.18))) for tf, _ in flies if T > tf + 0.18)
        gus(c, 520, FLOOR_INT, 1.0, face=-0.2, coat=coat_on, coat_lumps=lumps, coat_wob=0.15 * bump,
            hat="fedora" if fedora else None, glasses=fedora, squash=sq - 0.05 * bump,
            mouth="O" if T < 19.9 else "evil", mw=0.8, evil=0.3 if fedora else 0,
            eyes=1.4 if T < 19.9 else 1.0, look=(0, -1) if T < 19.5 else (-0.6, 0.2),
            la=(-170, -300), ra=(170, -300), brow=0.35 if fedora else -0.2)
        if not coat_on and T > 19.15:
            coat_flat(c, 520, FLOOR_INT - 400 + drop, 0.1)
        if T > 19.7 and not fedora:
            from characters import draw_hair
            c.save()
            c.translate(520, FLOOR_INT + k(T, 19.7, 19.9, -500, 0, ease_in))
            draw_hair(c, dict(hat="fedora", wiggle=0), (0, -575))
            c.restore()
    stash = 2 - sum(1 for tf, kd in flies if kd == "box" and T > tf)

    def front(c):
        for tf, kd in flies:
            if tf < T < tf + 0.2:
                u = prog(T, tf, tf + 0.2)
                x = lerp(150, 520, u)
                y = lerp(FLOOR_INT - 100, FLOOR_INT - 300, u) - math.sin(u * math.pi) * 420
                if kd == "box":
                    pizza_box(c, x, y, 190, rot=u * 6)
                else:
                    disguise(c, kd, x, y, 1.2, u * 8)
    int_scene(ctx, g, None, plant_front=False, stash=max(0, stash), extra_front=front)


def agent_kw(T, wob=0.0, lumps=1.0):
    return dict(coat=True, coat_lumps=lumps, coat_wob=wob, hat="fedora", glasses=True, mouth="evil", mw=0.7,
                evil=0.3, brow=0.35)


def shot_N(ctx, t):   # 21.6 – 24.2  secret-agent tiptoe to the counter
    T = 21.6 + t
    gx = k(T, 21.6, 24.0, 450, 1180, lambda u: u)
    step = T * 7.5
    hop = abs(math.sin(step)) * 40
    cam(ctx, lerp(560, 1150, prog(T, 21.6, 24.2)), 1180, 1.02)

    def g(c):
        gus(c, gx, FLOOR_INT, 1.0, face=0.5, walk=step * 0.9, tiptoe=1.0, bob=hop, lean=0.12 * math.sin(step),
            look=(math.sin(T * 3.5), 0), la=(-40, -560), ra=(60, -470), hl="point", hr="fist",
            **agent_kw(T, 0.15))
    int_scene(ctx, g, dict(lid=0.6, look=(-0.8, 0.4), squint=0.3, brow=0.5), stack=4)


def shot_O(ctx, t):   # 24.2 – 26.6  coat wobbles, one pizza slides out... then another
    T = 24.2 + t
    wob = k(T, 24.2, 24.6, 0.2, 1.0) + k(T, 26.1, 26.6, 0, 1.5)
    cam(ctx, 1230, 1330, k(T, 24.2, 26.6, 1.35, 1.55))
    drops = [(24.85, -60), (25.55, 70)]

    def g(c):
        nervous = T > 24.95
        for i, (td, dx) in enumerate(drops):
            if T > td:
                u = prog(T, td, td + 0.25)
                y = lerp(FLOOR_INT - 60, FLOOR_INT - 20, ease_in(u))
                pizza_box(c, 1190 + dx + 90 * u * (1 if dx > 0 else -1), y, 190, rot=(1 - u) * 0.6 * (1 if dx > 0 else -1),
                          seed=70 + i)
        look = (0, 1) if (24.95 < T < 25.3 or 25.65 < T < 26.0) else (0.7, -0.3)
        kw = agent_kw(T, wob)
        kw.update(mouth="grin" if nervous else "evil", sweat=1 if nervous else 0,
                  eyes=1.0 + 0.4 * (look[1] > 0), brow=-0.2 if nervous else 0.35, evil=0 if nervous else 0.3)
        gus(c, 1190, FLOOR_INT, 1.0, face=0.5, look=look, la=(-180, -260), ra=(180, -260), **kw)
    int_scene(ctx, g, dict(lid=0.4, look=(-0.6, 0.8), squint=0.3, brow=0.6), stack=4)


BURST_T = 26.7


def shot_P(ctx, t):   # 26.6 – 28.8  everything bursts out
    T = 26.6 + t
    burst = T > BURST_T
    shake = 26 * math.exp(-4 * max(0, T - BURST_T)) if burst else 6
    z = k(T, BURST_T, BURST_T + 0.6, 1.5, 0.98, ease_out)
    cam(ctx, lerp(1230, 1250, prog(T, BURST_T, 28)), lerp(1330, 1200, prog(T, BURST_T, BURST_T + 0.6)), z,
        shake=shake)
    items = pile_items()
    gx = 1190

    def back(c):
        if not burst:
            return
        for i, it in enumerate(items):
            kd, ix, iy, rot, sz = it
            t0 = BURST_T + (i % 9) * 0.05 + (i // 9) * 0.12
            u = prog(T, t0, t0 + 0.55)
            if u <= 0:
                continue
            sx, sy = gx, FLOOR_INT - 300
            ex, ey = PILE_X + ix, FLOOR_INT + 20 + iy
            x = lerp(sx, ex, u)
            y = lerp(sy, ey, u) - math.sin(u * math.pi) * (500 + 300 * noise(i, 1))
            r = rot + (1 - u) * 8 * snoise(i, 3)
            if kd == "box":
                pizza_box(c, x, y, sz, rot=r, seed=40 + i, label=False)
            elif kd == "pizza":
                pizza(c, x, y, sz, rot=r, seed=i)
            else:
                disguise(c, kd, x, y - 20, 0.8, r)

    def g(c):
        if burst:
            u = prog(T, BURST_T, BURST_T + 0.7)
            coat_flat(c, gx + 400 * u, FLOOR_INT - 500 - 900 * u + 1300 * u * u, u * 5, 1.1)
            gus(c, gx, FLOOR_INT, 1.0, face=0.3, jacket=True, eyes=1.9, mouth="O", mw=1.2, look=(0, -0.3),
                la=(-230, -560), ra=(230, -560), squash=1 + 0.15 * math.exp(-8 * (T - BURST_T)), sweat=1)
        else:
            kw = agent_kw(T, 2.2)
            kw.update(mouth="grin", sweat=1, brow=-0.3, evil=0, coat_lumps=1)
            gus(c, gx, FLOOR_INT, 1.0, face=0.5, squash=1 + 0.08 * math.sin(T * 50), la=(-200, -260),
                ra=(200, -260), **kw)
            for i, (td, dx) in enumerate([(24.85, -60), (25.55, 70)]):
                pizza_box(c, 1190 + dx + 90 * (1 if dx > 0 else -1), FLOOR_INT - 20, 190, seed=70 + i)
    int_scene(ctx, g, dict(lid=0.0, look=(-0.6, 0.6), brow=0.2, mouth="O"), stack=4, extra_back=back)


def frozen_pile_scene(ctx, gus_kw=None, cash_kw=None, bulbs=0.0, flash=0.0):
    base = dict(face=0.3, jacket=True, la=(-120, -260), ra=(120, -260))
    base.update(gus_kw or {})

    def g(c):
        gus(c, 1190, FLOOR_INT, 1.0, **base)
    int_scene(ctx, g, cash_kw or dict(lid=0.0, brow=1.0, look=(-0.5, 0.6), mouth="frown"), stack=4, pile=1.0,
              bulbs=bulbs, flash=flash)


def shot_Q(ctx, t):   # 28.8 – 30.4  record scratch, freeze, cashier looms
    T = 28.8 + t
    if T < 29.25:
        cam(ctx, 1250, 1200, 0.98)
        frozen_pile_scene(ctx, dict(eyes=1.9, mouth="O", mw=1.2, look=(0, -0.3), la=(-230, -560), ra=(230, -560),
                                    sweat=1), dict(lid=0.0, look=(-0.6, 0.6), brow=0.2, mouth="O"))
        ctx.identity_matrix()
        ctx.set_operator(cairo.OPERATOR_HSL_SATURATION)
        ctx.set_source_rgb(0.5, 0.5, 0.5)
        ctx.paint_with_alpha(0.8)
        ctx.set_operator(cairo.OPERATOR_OVER)
        return
    # low angle: cashier looms over the counter
    hy = CASH_Y - 560 * CASH_S
    z = k(T, 29.25, 30.4, 1.25, 1.45)
    cam(ctx, CASH_X - 120, hy + 260, z, rot=-0.07)
    cash = dict(lid=0.0, brow=1.2, look=(-0.6, 0.8), mouth="frown", lean=-0.05 + 0.05 * prog(T, 29.25, 30.4),
                la=(-200, -230), ra=(200, -230))
    frozen_pile_scene(ctx, dict(eyes=1.0, mouth="flat", look=(0.5, -0.8), la=(-120, -240), ra=(120, -240)), cash)
    ctx.identity_matrix()
    g = cairo.LinearGradient(0, 0, 0, H)
    g.add_color_stop_rgba(0, 0.1, 0.02, 0.15, 0.0)
    g.add_color_stop_rgba(1, 0.1, 0.02, 0.15, 0.45)
    ctx.set_source(g)
    ctx.paint()


def shot_R(ctx, t):   # 30.4 – 32.6  Gus slowly looks up: maximum innocence
    T = 30.4 + t
    hy = FLOOR_INT - 575
    cam(ctx, 1190, hy + 20, k(T, 30.4, 32.6, 2.1, 2.45))
    up = ease_io(prog(T, 30.6, 31.6))
    inn = ease_out(prog(T, 31.5, 32.0))
    frozen_pile_scene(ctx, dict(face=lerp(0.3, 0.05, up), look=(0.15 * up, lerp(0.6, -0.85, up)), eyes=1.0 + 0.35 * inn,
                                sparkle=inn, blush=inn, mouth="innocent" if inn > 0.2 else "flat",
                                brow=-0.35 * inn, brow_y=20 * inn, head_tilt=-0.12 * inn, la=(-60, -330),
                                ra=(60, -330), sweat=0 if inn > 0.3 else 1),
                      dict(lid=0.0, brow=1.2, look=(-0.6, 0.8), mouth="frown"))
    if inn > 0:
        for i in range(5):
            a = T * 1.5 + i * 1.256
            star(ctx, 1190 + math.cos(a) * 240, hy - 60 + math.sin(a) * 260, 22 * inn, a, (1, 0.85, 0.95))


def shot_S(ctx, t):   # 32.6 – 34.9  cashier points up -> camera tilts to the GIANT sign
    T = 32.6 + t
    reach = ease_back(prog(T, 32.65, 33.0))
    arm_y = lerp(-330, -1150, reach)
    tilt = ease_io(prog(T, 33.05, 33.95))
    cy = lerp(CASH_Y - 560 * CASH_S, -680, tilt)
    z = lerp(1.25, 0.86, tilt)
    slam = T > 33.95
    shake = 18 * math.exp(-6 * (T - 33.95)) if slam else 0
    cam(ctx, lerp(CASH_X - 60, 1450, tilt), cy, z + (0.06 * math.exp(-8 * (T - 33.95)) if slam else 0),
        shake=shake)
    frozen_pile_scene(ctx, dict(face=0.05, look=(0.15, -0.85), sparkle=1, blush=1, mouth="innocent",
                                eyes=1.35, la=(-60, -330), ra=(60, -330)),
                      dict(lid=0.2, brow=0.2, look=(0.2, -0.9), mouth="flat", ra=(60, arm_y), hr="point"),
                      bulbs=1.0 if slam else 0.0, flash=math.exp(-3 * (T - 33.95)) if slam else 0.0)


def shot_T(ctx, t):   # 34.9 – 38.8  sign... cashier... the mountain of pizza
    T = 34.9 + t
    hy = FLOOR_INT - 575
    if T < 36.75:
        if T < 35.8:
            look, face = (0.1, -1.0), 0.05
        else:
            u = ease_out(prog(T, 35.8, 35.95))
            look, face = (lerp(0.1, 1.0, u), lerp(-1.0, -0.2, u)), lerp(0.05, 0.7, u)
        whip = math.exp(-20 * abs(T - 35.85)) if T > 35.7 else 0
        cam(ctx, 1190 + 30 * face, hy + 30, 2.25)
        frozen_pile_scene(ctx, dict(face=face, look=look, eyes=1.3, mouth="flat", mw=0.6,
                                    lid=0.0 if int(T * 10) % 14 else 0.8, la=(-60, -330), ra=(60, -330)),
                          dict(lid=0.0, look=(-0.5, 0.6), mouth="grin", brow=-0.4, ra=(170, -560), hr="open"),
                          bulbs=1.0)
        ctx.identity_matrix()
        horiz_lines(ctx, whip)
        return
    if T < 37.85:
        # wide: the mountain of pizzas he dropped
        z = k(T, 36.75, 37.85, 1.6, 1.05, ease_out)
        cam(ctx, PILE_X, FLOOR_INT - 150, z)
        slide = prog(T, 37.0, 37.6)

        def top_slide(c):
            pizza_box(c, PILE_X + 60 + 260 * slide, FLOOR_INT - 260 + 230 * ease_in(slide), 170, rot=slide * 0.8,
                      seed=95, label=False)
        base = dict(face=0.3, jacket=True, la=(-90, -260), ra=(90, -260), look=(-0.4, 0.8), mouth="flat",
                    eyes=1.1)

        def g(c):
            gus(c, 1190, FLOOR_INT, 1.0, **base)
            top_slide(c)
        int_scene(ctx, g, dict(lid=0.0, look=(-0.5, 0.6), mouth="grin"), stack=4, pile=1.0, bulbs=1.0)
        return
    # deadpan back on Gus
    cam(ctx, 1190, hy + 30, 2.35)
    blink = 0.9 if 38.2 < T < 38.32 else 0.45
    frozen_pile_scene(ctx, dict(face=0.0, look=(0, 0), lid=blink, mouth="flat", mw=0.5, eyes=1.0,
                                la=(-60, -330), ra=(60, -330)),
                      dict(lid=0.0, look=(-0.5, 0.6), mouth="grin"), bulbs=1.0)


def shot_U(ctx, t):   # 38.8 – 40.4  cashier hands over a GIANT pizza box
    T = 38.8 + t
    u = ease_back(prog(T, 38.9, 39.4))
    bx = lerp(1700, 1300, u)
    by = lerp(900, 980, u)
    cam(ctx, 1330, 1080, k(T, 38.8, 40.4, 0.98, 1.08))
    joy = ease_out(prog(T, 39.4, 39.7))

    def back(c):
        pass

    def g(c):
        gus(c, 1190, FLOOR_INT, 1.0, face=0.5, eyes=1.0 + 0.6 * joy, sparkle=joy, mouth="open" if joy > 0.3 else "O",
            mw=1.0, look=(0.6, -0.8), la=(-60, -640) if joy > 0.5 else (-120, -260),
            ra=(230, -640) if joy > 0.5 else (120, -260), blush=joy)

    def front(c):
        pizza_box(c, bx, by, 700, rot=-0.05 * (1 - u), seed=99)
        c.save()
        stroke_path(c, [(CASH_X + 120, 990), (bx + 300, by - 20)], 40, INK)
        stroke_path(c, [(CASH_X + 120, 990), (bx + 300, by - 20)], 30, hexc("d6402f"))
        c.restore()
    int_scene(ctx, g, dict(lid=0.0, look=(-0.6, 0.6), mouth="grin", brow=-0.4, la=(-200, -400), ra=(200, -400)),
              stack=4, pile=1.0, bulbs=1.0, extra_front=front)
    if T > 39.45:
        for i in range(4):
            star(ctx, bx - 280 + i * 190, by - 260 - (i % 2) * 60, 34 * ease_back(prog(T, 39.45 + i * 0.05, 39.65)),
                 T * 3 + i)


CONFETTI = [(noise(i, 1) * 1400 - 160, noise(i, 2) * 900, noise(i, 3), i) for i in range(90)]


def confetti(ctx, t, amount=1.0):
    cols = [hexc(c) for c in ("ff6f91", "ffd23f", "4ecdc4", "5f9e3a", "ff9f43", "6c8cff")]
    for x, y0, sp, i in CONFETTI:
        y = y0 - 900 + t * (500 + 400 * sp)
        if y > H + 50:
            continue
        ctx.save()
        ctx.translate(x + math.sin(t * 3 + i) * 40, y)
        ctx.rotate(t * (3 + sp * 5) + i)
        ctx.rectangle(-12, -6, 24, 12)
        ctx.set_source_rgba(*cols[i % 6], amount)
        ctx.fill()
        ctx.restore()


def shot_V(ctx, t):   # 40.4 – 41.8  celebration!
    T = 40.4 + t
    jump = abs(math.sin((T - 40.4) * 4.6)) * 160
    cam(ctx, 1250, 1050, 1.0, rot=0.02 * math.sin(T * 9))

    def g(c):
        gus(c, 1190, FLOOR_INT, 1.0, face=0.1, eyes=1.5, sparkle=1, mouth="open", mw=1.1, look=(0, -0.3),
            la=(-150, -780), ra=(150, -780), bob=jump, squash=1 + 0.08 * math.sin(T * 9.2), blush=1,
            hold=held_box(w=560, y=-860), tiptoe=0.5 if jump > 40 else 0)
    int_scene(ctx, g, dict(lid=0.0, look=(-0.6, 0.6), mouth="grin", brow=-0.4, la=(-230, -600), ra=(230, -600)),
              stack=4, pile=1.0, bulbs=1.0)
    ctx.identity_matrix()
    confetti(ctx, T - 40.4)


SEAGULL_PERCH = (1790, 640)


def proud_gus(c, gx, T, holding=True, eyes_open=False, look=(0.3, 0)):
    gus(c, gx, GROUND_EXT, 0.92, face=0.5, walk=walk_phase(T, 8) if holding else None,
        bob=abs(math.sin(T * 8)) * 16 if holding else 0, lean=-0.12, eyes=1.0 if not eyes_open else 1.3,
        lid=0.65 if not eyes_open else 0.0, mouth="grin", mw=0.8, look=look, la=(-250, -740), ra=(250, -740),
        hold=held_box(w=540, y=-840) if holding else None, blush=0.5)


def shot_W(ctx, t):   # 41.8 – 43.9  proud strut outside; a bird is watching
    T = 41.8 + t
    gx = k(T, 41.8, 43.9, 1450, 1950, lambda u: u)
    cam(ctx, lerp(1450, 1820, prog(T, 41.8, 43.9)), 1150, 1.0)
    exterior(ctx)
    proud_gus(ctx, gx, T)
    bl = (math.sin(T * 2) * 0.3 + 0.5, 0.5)
    bird(ctx, SEAGULL_PERCH[0], SEAGULL_PERCH[1] - 60, 0.6, flap=0, flip=True, look=(-0.8, 0.6))


def shot_X(ctx, t):   # 43.9 – 45.3  the bird steals the pizza
    T = 43.9 + t
    gx = 1950 + k(T, 43.9, 44.3, 0, 40)
    grab = 44.3
    z = k(T, grab - 0.05, grab + 0.1, 1.0, 1.25, ease_out)
    cam(ctx, 1950, 1150, z, shake=14 * math.exp(-8 * max(0, T - grab)) if T > grab else 0)
    exterior(ctx)
    holding = T < grab
    proud_gus(ctx, gx, T, holding=holding, eyes_open=T > 44.75)
    if T < grab:
        u = ease_in(prog(T, 43.95, grab))
        bx = lerp(SEAGULL_PERCH[0], gx + 40, u)
        by = lerp(SEAGULL_PERCH[1] - 60, GROUND_EXT - 0.92 * 840 - 170, u)
        bird(ctx, bx, by, 0.6 + 0.2 * u, flap=T * 30, flip=False, look=(0.5, 0.8))
    else:
        u = prog(T, grab, grab + 0.9)
        bx = lerp(gx + 40, gx + 1300, ease_in(u))
        by = lerp(GROUND_EXT - 0.92 * 840 - 170, 200, ease_out(u))
        bird(ctx, bx, by, 0.85, flap=T * 32, carrying=True, look=(0.7, -0.2), beak_open=0.0)
    if T > grab:
        for i in range(6):
            a = i * 1.05
            r = 120 + 400 * prog(T, grab, grab + 0.4)
            ctx.arc(gx + math.cos(a) * r, GROUND_EXT - 780 + math.sin(a) * r, 18 * (1 - prog(T, grab, grab + 0.4)),
                    0, 2 * math.pi)
            ctx.set_source_rgba(1, 1, 1, 0.9)
            ctx.fill()
        # a lone feather drifting down
        fu = prog(T, grab, grab + 1.2)
        fx = gx + 60 + math.sin(T * 6) * 50
        fy = GROUND_EXT - 900 + fu * 300
        ctx.save()
        ctx.translate(fx, fy)
        ctx.rotate(math.sin(T * 6) * 0.6)
        shape(ctx, ellipse_pts(0, 0, 40, 12, 10), hexc("e8eaf0"), lw=4, seed=8)
        stroke_path(ctx, [(-44, 0), (40, 0)], 3)
        ctx.restore()


def shot_Y(ctx, t):   # 45.3 – 48.6  slow heartbreak, looks into the camera
    T = 45.3 + t
    gx = 1990
    hy = GROUND_EXT - 0.92 * 575
    sad = ease_io(prog(T, 45.9, 47.0))
    tear = ease_io(prog(T, 46.3, 47.9))
    to_cam = ease_io(prog(T, 47.1, 47.5))
    cam(ctx, gx, hy + 40, k(T, 45.3, 48.6, 2.05, 2.55))
    exterior(ctx)
    # the bird + pizza, far away in the sky behind him
    bird(ctx, gx + 380 + (T - 45.3) * 40, hy - 330 - (T - 45.3) * 20, 0.22, flap=T * 25, carrying=True)
    gus(ctx, gx, GROUND_EXT, 0.92, face=lerp(0.5, 0.0, to_cam), eyes=1.0 + 0.2 * sad, lid=0.0,
        mouth="grin" if sad < 0.15 else ("flat" if sad < 0.45 else "wobble"), mw=0.8 if sad < 0.15 else 1.0,
        sad=sad, tear=tear, look=(lerp(0.4, 0.0, to_cam), lerp(-0.6, 0.0, to_cam)),
        la=(-250, -740 + 420 * sad), ra=(250, -740 + 420 * sad), head_tilt=-0.05 * sad)
    ctx.identity_matrix()
    if sad > 0:
        g = cairo.RadialGradient(W / 2, H / 2, 350, W / 2, H / 2, 1250)
        g.add_color_stop_rgba(0, 0.1, 0.15, 0.35, 0)
        g.add_color_stop_rgba(1, 0.1, 0.15, 0.35, 0.55 * sad)
        ctx.set_source(g)
        ctx.paint()


SHOTS = [
    (0.0, 1.6, shot_A), (1.6, 2.5, shot_B), (2.5, 5.0, shot_C),
    (5.0, 6.6, shot_D), (6.6, 8.2, shot_E), (8.2, 9.4, shot_F), (9.4, 10.8, shot_G),
    (10.8, 11.8, shot_H), (11.8, 15.0, shot_I), (15.0, 16.2, shot_J), (16.2, 17.5, shot_K),
    (17.5, 18.8, shot_L),
    (18.8, 21.6, shot_M), (21.6, 24.2, shot_N), (24.2, 26.6, shot_O), (26.6, 28.8, shot_P),
    (28.8, 30.4, shot_Q), (30.4, 32.6, shot_R), (32.6, 34.9, shot_S), (34.9, 38.8, shot_T),
    (38.8, 40.4, shot_U), (40.4, 41.8, shot_V), (41.8, 43.9, shot_W), (43.9, 45.3, shot_X),
    (45.3, DURATION, shot_Y),
]

# ------------------------------------------------------------------ screen-space overlays
CAPTIONS = [
    (0.15, 1.5, "Gus was hungry."),
    (5.05, 6.5, "Gus had a plan."),
    (11.85, 13.6, "Then he got... creative."),
    (18.85, 21.2, "And then... the MASTER plan."),
]

# (time, duration, word, x, y, size, colour, rotation)
POPS = [
    (0.35, 0.6, "GRRRUMBLE", 300, 1330, 70, "ffd23f", -0.12),
    (2.58, 0.55, "POP!", 830, 520, 150, "ffffff", 0.15),
    (6.95, 0.4, "CLIK!", 760, 620, 110, "ffd23f", -0.1),
    (7.45, 0.45, "BOING!", 300, 560, 120, "ff6f91", 0.12),
    (12.05, 0.45, "FWIP!", 270, 520, 120, "ffffff", -0.15),
    (12.75, 0.4, "PLONK", 780, 460, 110, "ffd23f", 0.1),
    (13.35, 0.7, "SQUEAK SQUEAK", 540, 1500, 84, "ffffff", -0.05),
    (17.82, 0.6, "TING!", 820, 760, 120, "ffd23f", 0.15),
    (19.45, 0.45, "FWUMP!", 540, 420, 130, "ffffff", -0.1),
    (24.85, 0.4, "PLOP", 380, 1470, 100, "ffd23f", -0.1),
    (25.55, 0.4, "PLOP", 720, 1500, 100, "ffd23f", 0.1),
    (26.72, 0.9, "KA-BLAM!!", 540, 520, 170, "ff6f91", -0.12),
    (28.82, 0.45, "SCRRRTCH", 540, 960, 140, "ffffff", 0.08),
    (36.95, 0.6, "...plop.", 820, 1380, 80, "ffffff", 0.05),
    (44.3, 0.55, "SWOOSH!", 640, 520, 140, "ffffff", -0.12),
    (44.35, 0.7, "CAW!", 860, 330, 90, "ffd23f", 0.15),
]


def overlays(ctx, gt):
    ctx.identity_matrix()
    # speed lines on the big zooms
    for t0, dur, amt in ((1.6, 0.35, 1.0), (2.58, 0.3, 0.9), (26.7, 0.5, 1.0), (33.95, 0.4, 0.8), (44.3, 0.35, 0.9)):
        if t0 <= gt < t0 + dur:
            speed_lines(ctx, amt * (1 - prog(gt, t0, t0 + dur)))
    # flashes
    for t0, dur in ((26.7, 0.15), (28.8, 0.1), (33.95, 0.15)):
        if t0 <= gt < t0 + dur:
            ctx.set_source_rgba(1, 1, 1, 0.85 * (1 - prog(gt, t0, t0 + dur)))
            ctx.paint()
    for t0, dur, word, x, y, sz, col, rot in POPS:
        if t0 <= gt < t0 + dur:
            u = prog(gt, t0, t0 + dur)
            sc = ease_back(prog(gt, t0, t0 + 0.15)) * (1 - ease_in(prog(u, 0.8, 1.0)))
            text(ctx, word, x, y - 20 * u, sz * sc, hexc(col), outline=max(1, 12 * sc), rot=rot, wobble=2,
                 seed=hash(word) % 50)
    for t0, t1, line in CAPTIONS:
        if t0 <= gt < t1:
            a = min(1, prog(gt, t0, t0 + 0.12), 1 - prog(gt, t1 - 0.12, t1))
            caption(ctx, line, gt - t0, a)


def caption(ctx, line, lt, alpha):
    words = line.split(" ")
    size = 76
    ws = [text_width_cached(ctx, w + " ", size) for w in words]
    total = sum(ws)
    if total > 940:
        size = int(size * 940 / total)
        ws = [text_width_cached(ctx, w + " ", size) for w in words]
        total = sum(ws)
    x = W / 2 - total / 2
    y = 250
    pw = total + 70
    shape(ctx, rect_pts(W / 2 - pw / 2, y - size * 0.85, pw, size * 1.6, size * 0.55),
          (0.12, 0.07, 0.05, 0.55 * alpha), lw=0, amp=0)
    for i, w in enumerate(words):
        appear = prog(lt, i * 0.12, i * 0.12 + 0.12)
        if appear <= 0:
            break
        sc = ease_back(appear)
        col = hexc("ffd23f") if w.isupper() and len(w) > 2 else (1, 1, 1)
        text(ctx, w, x + ws[i] / 2 - size * 0.12, y, size * sc, col + (alpha,), outline=14 * sc, wobble=1, seed=i,
             font="Luckiest Guy")
        x += ws[i]


_TW = {}


def text_width_cached(ctx, s, size):
    key = (s, size)
    if key not in _TW:
        from toon import text_width
        _TW[key] = text_width(ctx, s, size)
    return _TW[key]


# ------------------------------------------------------------------ finishing
_FX = {}


def finishing(ctx):
    if "vig" not in _FX:
        vs = cairo.ImageSurface(cairo.FORMAT_ARGB32, W, H)
        vc = cairo.Context(vs)
        g = cairo.RadialGradient(W / 2, H / 2, 500, W / 2, H / 2, 1250)
        g.add_color_stop_rgba(0, 0.35, 0.15, 0.0, 0)
        g.add_color_stop_rgba(1, 0.35, 0.15, 0.0, 0.32)
        vc.set_source(g)
        vc.paint()
        _FX["vig"] = vs
        import numpy as np
        rng = np.random.default_rng(1)
        grains = []
        for i in range(4):
            arr = np.zeros((H // 2, W // 2, 4), dtype=np.uint8)
            n = rng.integers(0, 255, (H // 2, W // 2), dtype=np.uint8)
            a = (np.abs(n.astype(np.int16) - 128) // 10).astype(np.uint8)
            dark = n < 128
            arr[..., 3] = a
            arr[..., 0] = np.where(dark, 0, a)
            arr[..., 1] = np.where(dark, 0, a)
            arr[..., 2] = np.where(dark, 0, a)
            surf = cairo.ImageSurface.create_for_data(memoryview(arr.copy()), cairo.FORMAT_ARGB32, W // 2, H // 2)
            grains.append((surf, arr))
        _FX["grain"] = grains
    ctx.identity_matrix()
    ctx.set_source_surface(_FX["vig"], 0, 0)
    ctx.paint()
    surf, _ = _FX["grain"][STATE["boil"] % 4]
    ctx.save()
    ctx.scale(2, 2)
    ctx.set_source_surface(surf, 0, 0)
    ctx.paint_with_alpha(0.6)
    ctx.restore()


def render_frame(frame):
    set_frame(frame)
    gt = frame / FPS
    surf = cairo.ImageSurface(cairo.FORMAT_ARGB32, W, H)
    ctx = cairo.Context(surf)
    ctx.set_source_rgb(1, 0.95, 0.85)
    ctx.paint()
    for t0, t1, fn in SHOTS:
        if t0 <= gt < t1 or (fn is SHOTS[-1][2] and gt >= t0):
            ctx.save()
            fn(ctx, gt - t0)
            ctx.restore()
            break
    overlays(ctx, gt)
    finishing(ctx)
    surf.flush()
    return surf
