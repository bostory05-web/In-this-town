"""HE TRIED TO CATCH SANTA -- Awkward Cartoon Universe. No dialogue, SFX only.

Free Pizza pacing: ~1.4 s shots, push-ins, numbered attempt cards, win -> twist -> payback -> crying zoom.
The last frame (Gus wide awake in his armchair under the CATCH SANTA! banner, 11:59) equals frame 0.
render_frame(n) -> cairo.ImageSurface (1080x1920).
"""
import math
import cairo

from toon import (W, H, FPS, INK, set_frame, hexc, noise, clamp, lerp, prog, ease_io, ease_out, ease_in, ease_back,
                  k, shape, stroke_path, ellipse_pts, rect_pts, text)
import cast as C
import home as Hm
from fx import (BOUNDS, cam, pop_text, chapter, confetti, whip, finishing, white_flash, thought_bubble, per, TAU)

DURATION = 45.0
B = (0, 0, Hm.RW, Hm.RH)
SX, SY, SS = Hm.SEAT
HCX, HCY = SX, SY - 840 * SS            # Gus's head centre in the armchair
FY = Hm.FLOOR_Y
STAND_HY = FY - 840 * 0.85              # head centre of a standing Gus
F0_CAM = (812, 1585, 0.97)
MIDNIGHT = 23.0 + 59 / 60
PJK = dict(cardi=Hm.PJ, cardi_dk=Hm.PJ_DK, badge=False, beanie=Hm.RED)
SOOTY = dict(pale=0.85, pale_col=Hm.SOOT, cardi=tuple(lerp(a, b, 0.6) for a, b in zip(Hm.PJ, Hm.SOOT)),
             cardi_dk=tuple(lerp(a, b, 0.6) for a, b in zip(Hm.PJ_DK, Hm.SOOT)),
             beanie=tuple(lerp(a, b, 0.55) for a, b in zip(Hm.RED, Hm.SOOT)),
             pants=tuple(lerp(a, b, 0.5) for a, b in zip(Hm.PJ_DK, Hm.SOOT)), shoe=(0.5, 0.5, 0.52))
ROPE_END = (1000, 1975)
YELLOW = hexc("ffd23f")
RED_T = hexc("ff5a4a")


def sitter(**kw):
    """Frame-0 Gus: in the armchair, camera in his lap, wide awake, staring at the fireplace."""
    p = dict(PJK, legs=False, face=-0.3, look=(-0.85, 0.15), lid=0.0, eyes=1.12, brow=0.25, mouth="flat", mw=0.8,
             la=(-85, -420), ra=(85, -420))
    p.update(kw)
    return p


def stander(**kw):
    p = dict(PJK, pants=Hm.PJ_DK, shoe=(0.98, 0.96, 0.96), face=-0.4, look=(-0.6, 0.0), lid=0.3, mouth="flat",
             la=(-150, -330), ra=(150, -330))
    p.update(kw)
    return p


def sooty(p, a=1.0):
    """Blend a Gus kwargs dict toward the soot-covered look."""
    if a <= 0:
        return p
    q = dict(p)
    for key, val in SOOTY.items():
        if key == "pale":
            q["pale"] = 0.85 * a
        elif key == "pale_col":
            q["pale_col"] = val
        else:
            base = p.get(key) or {"cardi": Hm.PJ, "cardi_dk": Hm.PJ_DK, "beanie": Hm.RED, "pants": Hm.PJ_DK,
                                  "shoe": (0.98, 0.96, 0.96)}[key]
            q[key] = tuple(lerp(x, y, a) for x, y in zip(base, val))
    return q


def to_local(wx, wy, gx, gy=FY, s=0.85):
    return (wx - gx) / s, (wy - gy) / s


def santa_kw(**kw):
    p = dict(look=(0.6, 0.0), lid=0.3, mouth="smile")
    p.update(kw)
    return p


def scene(ctx, T, night=1.0, fire=1.0, day=0.0, sun=0.0, sleigh=None, hours=MIDNIGHT, bong=0.0,
          gus=None, sit=True, gus_xy=None, kick=0.0, lap_cam=False,
          n_cookies=3, crumbs=0.0, milk=1.0, plate=True, stock_g=0.0, stock_m=0.0, stock_g_gone=False,
          net=None, rope_to=ROPE_END, bells=False, jingle=0.0,
          santa=None, santa_xy=None, santa_clip=False, mouse=None, disguise=None, trap=None, steam=0.0,
          before=None, pre_chair=None, mid=None, after=None):
    BOUNDS[0] = B
    Hm.sky(ctx, day, T, sleigh)
    Hm.blit(ctx, Hm.room())
    Hm.tree_lights(ctx, T, 1.0)
    Hm.fire(ctx, fire, T, steam)
    Hm.candles(ctx, T, night * fire)
    Hm.clock(ctx, hours, T, bong=bong)
    Hm.stockings(ctx, stock_g, stock_m, T, gus_gone=stock_g_gone)
    if net and net[0] == "roll":
        Hm.big_net(ctx, "roll", 0, T, rope_to=rope_to)
    if bells:
        Hm.bells(ctx, jingle, T)
    if plate:
        Hm.cookies(ctx, n_cookies, milk=milk, crumbs=crumbs)
    if before:
        before(ctx)
    if santa is not None:
        x, y, s = santa_xy or Hm.SANTA_XY
        ctx.save()
        if santa_clip:
            ox, oy, ow, oh = Hm.OPEN
            ctx.new_path()
            for i, (px, py) in enumerate(Hm.arch_pts(ox, oy, ow, oh)):
                (ctx.move_to if i == 0 else ctx.line_to)(px, py)
            ctx.close_path()
            ctx.clip()
        Hm.santa(ctx, x, y, s, **santa)
        ctx.restore()
    if trap is not None:
        Hm.box_trap(ctx, Hm.PLATE[0], FY, T=T, **trap)
    if mouse is not None:
        Hm.mouse(ctx, T=T, **mouse)
    if gus is not None and sit:
        C.gus(ctx, *Hm.SEAT, **gus)
        if lap_cam:
            Hm.instant_cam(ctx, SX, 1800, 0.8)
        Hm.chair_front(ctx, True, T, kick)
    else:
        if pre_chair:
            pre_chair(ctx)
        Hm.chair_front(ctx, False, T)
        if mid:
            mid(ctx)
        if gus is not None:
            C.gus(ctx, *(gus_xy or (980, FY, 0.85)), **gus)
    if disguise is not None:
        Hm.disguise(ctx, *Hm.BOX, T=T, **disguise)
    if net and net[0] != "roll":
        Hm.big_net(ctx, net[0], net[1], T, rope_to=rope_to)
    if after:
        after(ctx)
    Hm.light(ctx, night, fire, T)
    Hm.glows(ctx, night, fire, T, sun=sun)


def tears(c, hx, hy, s, T, seed=770):
    for i, sx in enumerate((-56, 52)):
        for j in range(6):
            ph = (T * 2.2 + j / 6) % 1
            tx = hx + (sx + 8 + (-1 if i == 0 else 1) * 20 * ph) * s
            ty = hy + (-10 + ph * 200) * s
            shape(c, [(tx, ty - 14), (tx + 9, ty), (tx, ty + 8), (tx - 9, ty)], C.SWEAT, lw=2.5, amp=0.3, seed=seed + j)


def run_legs(T, speed=16):
    s = math.sin(T * speed)
    return dict(lf=(-55 + 70 * s, -34 * max(0, s)), rf=(55 - 70 * s, -34 * max(0, -s)))


# ------------------------------------------------------------------ A-C: the hook
def shot_A(ctx, t):          # 0.0-2.0  11:59 PM. Gus, camera in his lap, staring at the fireplace. CATCH SANTA!
    T = t
    cx, cy, z = F0_CAM
    cam(ctx, cx, cy, k(t, 0, 2.0, z, z + 0.05))
    scene(ctx, T, gus=sitter(), kick=0.6, lap_cam=True)


def shot_B(ctx, t):          # 2.0-3.2  CU the clock: 12:00. BONG.
    T = 2.0 + t
    cam(ctx, Hm.CLOCK[0], Hm.CLOCK[1] + 30, k(t, 0, 1.2, 2.5, 2.7), shake=5 if 2.55 < T < 2.9 else 0)
    hrs = MIDNIGHT if T < 2.5 else 24.0
    bong = (1 - prog(T, 2.55, 3.15)) if T > 2.55 else 0.0
    scene(ctx, T, gus=sitter(), lap_cam=True, hours=hrs, bong=bong)
    if T > 2.55:
        pop_text(ctx, "BONG!", W / 2 + 230, 600, 120, T - 2.55, color=(1, 1, 1), dur=0.65, outline=14)
    pop_text(ctx, "MIDNIGHT.", W / 2, 1560, 110, T - 2.65, dur=0.55)


def shot_C(ctx, t):          # 3.2-4.4  CU Gus: a GIANT yawn. eyelids drooping.
    T = 3.2 + t
    cam(ctx, HCX - 20, HCY + 40, k(t, 0, 1.2, 2.0, 2.2))
    y = prog(T, 3.3, 3.95)
    if T < 3.95:
        kw = sitter(mouth="scream", open_=0.4 + 0.6 * ease_out(y), lid=lerp(0.1, 1.0, ease_out(clamp(y * 2))),
                    head_tilt=0.08 * y, brow=-0.3, eyes=1.0)
    else:
        d = prog(T, 3.95, 4.35)
        kw = sitter(mouth="flat", lid=lerp(0.45, 0.72, d), brow=-0.2, eyes=1.0, look=(-0.3, 0.3))
    scene(ctx, T, gus=kw, lap_cam=True, hours=0.02)
    pop_text(ctx, "YAAAWN", W / 2 - 60, 430, 120, T - 3.35, color=(1, 1, 1), dur=0.8, outline=14)


# ------------------------------------------------------------------ D: ATTEMPT #1 -- coffee
def mug_at(c, x, y, s, rot, steam=0.0):
    c.save()
    c.translate(x, y)
    c.rotate(rot)
    C.mug(c, 0, 0, s, label="COFFEE", steam=steam)
    c.restore()


def shot_D1(ctx, t):         # 4.4-6.0  ATTEMPT #1: a bucket-sized coffee. GULP GULP GULP.
    T = 4.4 + t
    cam(ctx, HCX - 110, HCY + 110, k(t, 0, 1.6, 1.42, 1.56))
    r = ease_out(prog(T, 4.45, 4.8))
    drink = T > 4.8
    gl = math.sin(T * 16) * 0.05 * drink
    ms, rot = 1.2, lerp(0.0, 1.2, r) + gl
    mouth = (SX + (-0.3 * 34 - 14) * SS, SY - 730 * SS)
    tx, ty = mouth[0] - 120 * ms * math.sin(rot) - 18, mouth[1] + 120 * ms * math.cos(rot) - 6
    mx, my = lerp(990, tx, r), lerp(1830, ty, r)
    lx, ly = to_local(mx + 10, my + 20, SX, SY)
    rx, ry = to_local(mx + 95 * math.cos(rot) - 10, my + 95 * math.sin(rot) - 30, SX, SY)
    kw = sitter(lid=0.92 if drink else 0.2, eyes=1.0, brow=-0.35, mouth="O", open_=0.5, look=(-0.5, 0.2),
                la=(lx, ly), ra=(rx, ry), head_tilt=0.06 * r + gl)
    scene(ctx, T, gus=kw, hours=0.3, after=lambda c: mug_at(c, mx, my, ms, rot, steam=1 - r))
    for i, (tt_, x) in enumerate(((4.85, W / 2 + 250), (5.2, W / 2 - 240), (5.55, W / 2 + 200))):
        pop_text(ctx, "GULP", x, 1300 - i * 260, 100, T - tt_, color=(1, 1, 1), dur=0.4, outline=12)
    chapter(ctx, "ATTEMPT #1", t)


def shot_D2(ctx, t):         # 6.0-7.4  WIRED. eyes huge, vibrating. the clock spins past 3 AM.
    T = 6.0 + t
    cam(ctx, 930, 1520, k(t, 0, 1.4, 1.15, 1.22), shake=7)
    hrs = lerp(0.3, 3.0, ease_io(prog(T, 6.1, 7.3)))
    tw = 0.55 if int(T * 12) % 6 == 0 else 0.0
    kw = sitter(eyes=1.45, pupil=0.45, lid=tw, hair_up=1.0, shiver=4.0, mouth="teeth", brow=0.1, look=(0, 0),
                face=-0.1)

    def after(c):
        mug_at(c, 1215, 1830, 1.0, 0.25 * math.sin(T * 40))
    scene(ctx, T, gus=kw, hours=hrs, kick=2.5, after=after)
    pop_text(ctx, "WIDE AWAKE!!", W / 2, 330, 110, T - 6.15, dur=1.1)
    pop_text(ctx, "*twitch*", W / 2 + 230, 1450, 70, T - 6.7, color=(1, 1, 1), dur=0.5, outline=10)


def shot_D3(ctx, t):         # 7.4-8.6  ...CRASH. out cold. SNOOORE.
    T = 7.4 + t
    crash = T > 7.75
    sh = 7 if not crash else 14 * (1 - prog(T, 7.75, 8.0))
    cam(ctx, HCX - 40, HCY + 140, k(t, 0, 1.2, 1.32, 1.42), shake=sh)
    if not crash:
        kw = sitter(eyes=1.45, pupil=0.45, lid=0.0, hair_up=1.0, shiver=4.0, mouth="teeth", look=(0, 0), face=-0.1)
    else:
        kw = sitter(lid=1.0, eyes=1.0, mouth="O", open_=0.7 + 0.2 * math.sin(T * 6), head_tilt=-0.22, face=0.1,
                    look=(0, 0), brow=-0.3, zzz=1.0 if T > 7.95 else 0.0, la=(-210, -340), ra=(210, -340),
                    hair_up=0.3)
    scene(ctx, T, gus=kw, hours=3.0, lap_cam=crash)
    if crash:
        pop_text(ctx, "CRASH.", W / 2 - 180, 420, 120, T - 7.75, color=RED_T, dur=0.6)
        pop_text(ctx, "SNOOORE", W / 2 + 140, 620, 100, T - 8.05, color=(1, 1, 1), dur=0.55, outline=12)


def shot_D4(ctx, t):         # 8.6-9.2  jolts awake: !!
    T = 8.6 + t
    cam(ctx, HCX - 20, HCY + 20, k(t, 0, 0.6, 1.9, 2.05), shake=8 * (1 - prog(T, 8.62, 8.9)))
    kw = sitter(lid=0.0, eyes=1.35, hair_up=1.0, mouth="O", open_=0.8, look=(-0.95, 0.5), brow=0.4, face=-0.55)
    scene(ctx, T, gus=kw, lap_cam=True, hours=3.2)
    pop_text(ctx, "!!", W / 2 + 280, 560, 170, T - 8.64, color=RED_T, dur=0.5)


def shot_D5(ctx, t):         # 9.2-9.8  the plate: a cookie is GONE. crumbs ... a tail whisks into the wall.
    T = 9.2 + t
    cam(ctx, 430, 2040, k(t, 0, 0.6, 1.38, 1.46))
    u = ease_in(prog(T, 9.2, 9.6))

    def before(c):
        c.save()
        c.rectangle(Hm.HOLE[0] + 44, 0, 3000, 3000)
        c.clip()
        Hm.mouse(c, lerp(230, 70, u), FY, 1.15, flip=True, T=T, mood="smug", cookie=True, run=1.0)
        c.restore()
    scene(ctx, T, gus=sitter(), lap_cam=True, hours=3.2, n_cookies=2, crumbs=1.0, before=before)
    pop_text(ctx, "SANTA?!", W / 2, 520, 130, T - 9.28, dur=0.55)


# ------------------------------------------------------------------ E: ATTEMPT #2 -- the box trap
PEEK = (880, 1655)
PEEK_HAND = (842, 1738)


def peek_head(**kw):
    p = dict(PJK, face=-0.6, look=(-0.9, 0.6), lid=0.45, brow=0.3, mouth="smirk", mw=0.8)
    p.update(kw)
    return lambda c: C.gus_head_only(c, PEEK[0], PEEK[1], 0.85, **p)


def shot_E1(ctx, t):         # 9.8-11.4  ATTEMPT #2: box on a stick, cookie bait. Gus hides behind the armrest.
    T = 9.8 + t
    cam(ctx, 760, 1930, k(t, 0, 1.6, 1.2, 1.3))
    scene(ctx, T, sit=False, hours=3.5, trap=dict(prop=1.0, string_to=PEEK_HAND), pre_chair=peek_head(),
          after=lambda c: C.hand(c, PEEK_HAND, "mitt", 700))
    chapter(ctx, "ATTEMPT #2", t)


def shot_E2(ctx, t):         # 11.4-12.8  tip tip tip... something goes under the box. NOW! -- THUNK.
    T = 11.4 + t
    slam_t = 12.25
    sh = 14 * (1 - prog(T, slam_t + 0.07, slam_t + 0.4)) if T > slam_t + 0.07 else 0
    cam(ctx, 760, 1980, k(t, 0, 1.4, 1.3, 1.4), shake=sh)
    mu = ease_io(prog(T, 11.45, 12.1))
    yank = ease_out(prog(T, slam_t - 0.05, slam_t + 0.05))
    slam = ease_in(prog(T, slam_t, slam_t + 0.07))
    hand = (PEEK_HAND[0] + 70 * yank, PEEK_HAND[1] - 30 * yank)
    now = T > slam_t - 0.1
    head = peek_head(look=(-0.9, 0.7), lid=0.0 if now else 0.5, eyes=1.25 if now else 1.0,
                     mouth="grin" if now else "smirk", brow=0.5 if now else 0.3)
    mouse = None if slam >= 1 else dict(x=lerp(320, 700, mu), y=FY, s=1.15, mood="smug", run=1.0 if mu < 1 else 0.0)
    scene(ctx, T, sit=False, hours=3.6, trap=dict(prop=1 - slam, string_to=hand), mouse=mouse, pre_chair=head,
          after=lambda c: C.hand(c, hand, "mitt", 700))
    if T < 12.1:
        pop_text(ctx, "tip tip tip", W / 2 - 160, 1500, 64, T - 11.55, color=(1, 1, 1), dur=0.55, outline=8, rot=0)
    if now:
        pop_text(ctx, "NOW!!", W / 2 + 200, 520, 130, T - slam_t + 0.1, color=RED_T, dur=0.45)
    if T > slam_t + 0.07:
        pop_text(ctx, "THUNK", W / 2 - 140, 1250, 120, T - slam_t - 0.07, color=(1, 1, 1), dur=0.5, outline=14)


def shot_E3(ctx, t):         # 12.8-14.2  he lifts the box: GOTCHA, SANT-- ...it's a mouse. chewing.
    T = 12.8 + t
    cam(ctx, 800, 1900, k(t, 0, 1.4, 1.25, 1.35))
    lift = ease_out(prog(T, 12.85, 13.15))
    gx = 930
    bx, by = lerp(735, 700, lift), lerp(2170, 1240, lift)
    lx, ly = to_local(bx - 125, by + 10, gx)
    rx, ry = to_local(bx + 125, by - 10, gx)
    seen = T > 13.25
    kw = stander(face=-0.5, look=(-0.6, 0.85), lid=0.0 if not seen else 0.45, eyes=1.2 if not seen else 1.0,
                 mouth="grin" if not seen else "flat", brow=0.4 if not seen else 0.0, la=(lx, ly), ra=(rx, ry),
                 sparkle=0 if seen else 1)
    mouse = dict(x=715, y=FY - 18, s=1.15, mood="smug" if T < 13.6 else "happy", cookie=True, chew=1.0)
    scene(ctx, T, sit=False, gus=kw, gus_xy=(gx, FY, 0.85), hours=3.7, n_cookies=1, mouse=mouse,
          after=lambda c: Hm.box_trap(c, 0, 0, held=(bx, by, 0.1 * (1 - lift))))
    if not seen:
        pop_text(ctx, "GOTCHA, SAN--", W / 2, 360, 100, T - 12.9, dur=0.45)
    else:
        pop_text(ctx, "...", W / 2 + 220, 600, 150, T - 13.3, color=(1, 1, 1), dur=0.8, outline=14)
        pop_text(ctx, "nom nom", W / 2 - 200, 1500, 70, T - 13.5, color=(1, 1, 1), dur=0.6, outline=10, rot=0.05)


def shot_E4(ctx, t):         # 14.2-15.6  the mouse leaps -- CHOMP -- right on the nose. YEOWWW!
    T = 14.2 + t
    gx = 930
    bite_t = 14.45
    sh = 12 * (1 - prog(T, bite_t, bite_t + 0.3)) if T > bite_t else 0
    cam(ctx, gx - 70, 1660, k(t, 0, 1.4, 1.5, 1.62), shake=sh)
    bite = T > bite_t
    face = -0.5
    nose = (gx + (face * 34 - (58 + abs(face) * 30) - 4) * 0.85, FY - 772 * 0.85)
    ms = 1.35
    if not bite:
        u = ease_out(prog(T, 14.25, bite_t))
        mx = lerp(715, nose[0] - 88 * ms, u)
        my = lerp(FY - 18, nose[1] + 74 * ms, u) - math.sin(u * math.pi) * 160
        mouse = dict(x=mx, y=my, s=ms, mood="shock" if u > 0.5 else "smug", rot=-0.3 * u)
    elif T < 14.95:
        mouse = dict(x=nose[0] - 88 * ms, y=nose[1] + 74 * ms, s=ms, mood="eat", rot=math.sin(T * 30) * 0.15)
    else:
        u = ease_in(prog(T, 14.95, 15.2))
        r = prog(T, 15.2, 15.6)
        mouse = dict(x=lerp(nose[0] - 88 * ms, 640, u) - r * 600, y=lerp(nose[1] + 74 * ms, FY, u), s=ms, flip=r > 0,
                     mood="laugh", run=1.0 if r > 0 else 0.0)
    if not bite:
        kw = stander(face=face, look=(-0.7, 0.6), lid=0.0, eyes=1.2, mouth="O", open_=0.6, brow=0.4)
    else:
        hop = abs(math.sin(T * 14)) * 30
        kw = stander(face=face, look=(-0.3, -0.2), lid=0.0, eyes=1.45, pupil=0.5, mouth="scream", open_=0.9,
                     hair_up=1.0, nose_red=1.0, la=(-330, -520), ra=(250, -820), hl="spread", hr="spread",
                     lf=(-60, -hop / 0.85), rf=(60, 0))
    scene(ctx, T, sit=False, gus=kw, gus_xy=(gx, FY, 0.85), hours=3.7, n_cookies=1, mouse=mouse)
    if bite:
        pop_text(ctx, "CHOMP", W / 2 - 220, 640, 120, T - bite_t, color=(1, 1, 1), dur=0.5, outline=14)
        pop_text(ctx, "YEOWWW!!", W / 2 + 60, 330, 130, T - bite_t - 0.25, color=RED_T, dur=0.9)


def shot_E5(ctx, t):         # 15.6-17.2  rubbing his red nose... jingle jingle. a SLEIGH crosses the moon.
    T = 15.6 + t
    cam(ctx, 1060, 1270, k(t, 0, 1.6, 1.3, 1.4))
    su = prog(T, 15.75, 16.9)
    gx = 1060
    det = T > 16.75
    if not det:
        kw = stander(face=0.2, look=(0.25, -0.95), lid=0.0, eyes=1.0 + 0.25 * clamp(su * 3), mouth="O",
                     open_=0.4 + 0.4 * clamp(su * 3), nose_red=0.8, la=(-110, -760), ra=(150, -330), hl="mitt")
    else:
        kw = stander(face=0.0, look=(0.0, 0.0), lid=0.45, brow=0.4, mouth="smirk", nose_red=0.8,
                     la=(-150, -330), ra=(150, -330))
    scene(ctx, T, sit=False, gus=kw, gus_xy=(gx, FY, 0.85), hours=3.8, n_cookies=1,
          sleigh=su if 0 < su < 1 else None)
    pop_text(ctx, "jingle jingle...", W / 2 + 60, 300, 80, T - 15.8, color=(1, 1, 1), dur=1.0, outline=10, rot=0.03)
    if det:
        pop_text(ctx, "HE'S REAL.", W / 2, 1640, 110, T - 16.78, dur=0.42)


# ------------------------------------------------------------------ F: THE MASTER PLAN
def blueprint(ctx, bx, by, T):
    # chimney with a little Santa in a net
    shape(ctx, rect_pts(bx - 330, by - 170, 170, 300, 6), hexc("b5533c"), lw=4, amp=0.4, seed=1500, smooth=False)
    shape(ctx, rect_pts(bx - 300, by - 60, 110, 190, 4), hexc("2a1812"), lw=4, amp=0.3, seed=1501, smooth=False)
    sx, sy = bx - 245, by + 40
    shape(ctx, ellipse_pts(sx, sy, 36, 34, 12), Hm.SANTA_SKIN, lw=3.5, amp=0.3, seed=1502)
    shape(ctx, [(sx - 34, sy), (sx, sy + 56), (sx + 34, sy)], (1, 1, 1), lw=3.5, amp=0.4, seed=1503)
    shape(ctx, [(sx - 34, sy - 18), (sx, sy - 66), (sx + 40, sy - 40), (sx + 34, sy - 18)], Hm.RED, lw=3.5,
          amp=0.3, seed=1504, smooth=False)
    ctx.save()
    ctx.rectangle(bx - 330, by - 70, 170, 200)
    ctx.clip()
    for i in range(8):
        stroke_path(ctx, [(bx - 360 + i * 30, by - 80), (bx - 260 + i * 30, by + 140)], 3, hexc("9a8660"), amp=0.0,
                    seed=1505 + i)
        stroke_path(ctx, [(bx - 160 - i * 30, by - 80), (bx - 260 - i * 30, by + 140)], 3, hexc("9a8660"), amp=0.0,
                    seed=1515 + i)
    ctx.restore()
    stroke_path(ctx, [(bx - 140, by - 10), (bx - 20, by - 10)], 9, INK, amp=0.3, seed=1525)
    shape(ctx, [(bx - 30, by - 34), (bx + 6, by - 10), (bx - 30, by + 14)], INK, lw=0, amp=0.2, seed=1526,
          smooth=False)
    Hm.instant_cam(ctx, bx + 170, by + 10, 0.85, flash=0.5 + 0.5 * math.sin(T * 12) ** 2)
    text(ctx, "PROOF!", bx + 170, by - 150, 64, hexc("d6312b"), outline=6, rot=-0.06, seed=1527)


def shot_F1(ctx, t):         # 17.2-18.8  THE MASTER PLAN
    T = 17.2 + t
    cam(ctx, 1060, 1660, k(t, 0, 1.6, 1.12, 1.2))
    rub = math.sin(T * 26) * 14
    kw = stander(face=0.0, look=(-0.6, -0.9), lid=0.45, brow=0.35, mouth="smirk", nose_red=0.6,
                 la=(-40 + rub, -560), ra=(40 - rub, -570))
    scene(ctx, T, sit=False, gus=kw, gus_xy=(1060, FY, 0.85), hours=3.9, n_cookies=1)
    pop = ease_back(clamp((T - 17.35) / 0.25))
    if pop > 0.01:
        bx, by = 540, 780
        ctx.save()
        ctx.identity_matrix()
        ctx.translate(bx, by)
        ctx.scale(pop, pop)
        ctx.translate(-bx, -by)
        thought_bubble(ctx, bx, by, 860, 560, 1.0, tail=(100, 640))
        blueprint(ctx, bx, by, T)
        ctx.restore()
    chapter(ctx, "THE MASTER PLAN", t, dur=1.6)


def shot_F2(ctx, t):         # 18.8-20.2  step 1: no fire (safety first). TSSSSS. the room goes dark blue.
    T = 18.8 + t
    cam(ctx, 600, 1850, k(t, 0, 1.4, 1.15, 1.22))
    pour = ease_out(prog(T, 18.95, 19.3))
    fire = 1 - ease_io(prog(T, 19.05, 19.5))
    steam = prog(T, 19.1, 20.2)
    gx = 900
    bxw, byw, rot = lerp(760, 690, pour), lerp(1950, 1880, pour), -1.7 * pour
    lx, ly = to_local(bxw - 30, byw - 70, gx)
    rx, ry = to_local(bxw + 50, byw + 40, gx)
    kw = stander(face=-0.6, look=(-0.85, 0.5), lid=0.4, mouth="smirk", brow=0.3, nose_red=0.5,
                 la=(lx, ly), ra=(rx, ry))
    scene(ctx, T, sit=False, gus=kw, gus_xy=(gx, FY, 0.85), fire=fire, steam=steam, hours=3.9, n_cookies=1,
          after=lambda c: Hm.bucket(c, bxw, byw, 1.0, rot, pour=clamp(pour * 2 - 0.6) * (T < 19.6), T=T))
    if T > 19.15:
        pop_text(ctx, "TSSSSSS", W / 2 - 150, 900, 110, T - 19.15, color=(1, 1, 1), dur=0.8, outline=14)
    pop_text(ctx, "+ NO FIRE", W / 2, 330, 110, T - 19.45, dur=0.75)


def shot_F3(ctx, t):         # 20.2-21.4  + BIG NET  + BELLS
    T = 20.2 + t
    cam(ctx, 590, 1640, k(t, 0, 1.2, 1.0, 1.06))
    npop = ease_back(prog(T, 20.3, 20.5))
    bpop = ease_back(prog(T, 20.8, 21.0))

    def before(c):
        if npop > 0.01:
            cx_, cy_ = (Hm.NET_ROLL[0] + Hm.NET_ROLL[1]) / 2, Hm.NET_ROLL[2]
            c.save()
            c.translate(cx_, cy_)
            c.scale(npop, npop)
            c.translate(-cx_, -cy_)
            Hm.big_net(c, "roll", 0, T, rope_to=(1010, FY - 10))
            c.restore()
        if bpop > 0.01:
            c.save()
            c.translate(510, 1760)
            c.scale(bpop, bpop)
            c.translate(-510, -1760)
            Hm.bells(c, 0.6 * (1 - prog(T, 21.0, 21.4)), T)
            c.restore()
    scene(ctx, T, sit=False, fire=0.0, hours=3.95, n_cookies=1, before=before)
    pop_text(ctx, "+ BIG NET", W / 2, 330, 110, T - 20.32, dur=0.8)
    pop_text(ctx, "+ BELLS", W / 2 + 120, 1500, 100, T - 20.82, dur=0.58)


def shot_F4(ctx, t):         # 21.4-22.6  + DISGUISE. (a present with eyes.) ...waiting... eyelids drooping.
    T = 21.4 + t
    cam(ctx, 880, 1880, k(t, 0, 1.2, 1.2, 1.28))
    pop = ease_back(prog(T, 21.45, 21.65))
    lid = lerp(0.2, 0.78, prog(T, 21.9, 22.55))

    def after(c):
        if pop > 0.01:
            bx, by = Hm.BOX
            c.save()
            c.translate(bx, by)
            c.scale(pop, pop)
            c.translate(-bx, -by)
            Hm.disguise(c, bx, by, look=(-0.85, 0.2), lid=lid, T=T)
            c.restore()
    scene(ctx, T, sit=False, fire=0.0, hours=4.0, n_cookies=1, net=("roll", 0), bells=True, after=after)
    pop_text(ctx, "+ DISGUISE", W / 2, 330, 110, T - 21.47, dur=0.7)
    pop_text(ctx, "...", W / 2 + 250, 1150, 120, T - 22.05, color=(1, 1, 1), dur=0.55, outline=12)


def soot_fall(c, T, amt):
    if amt <= 0:
        return
    ox, oy, ow, oh = Hm.OPEN
    for i in range(22):
        ph = (T * 2.0 + noise(i, 1)) % 1
        x = ox + 30 + noise(i, 2) * (ow - 60)
        y = oy + 20 + ph * (oh - 60)
        c.arc(x, y, 4 + 4 * noise(i, 3), 0, TAU)
        c.set_source_rgba(0.12, 0.11, 0.12, 0.85 * amt)
        c.fill()


def shot_F5(ctx, t):         # 22.6-23.8  jingle! soot falls ... two black boots come down the chimney. eyes snap open.
    T = 22.6 + t
    cam(ctx, 700, 1880, k(t, 0, 1.2, 1.12, 1.2), shake=3 if T < 23.5 else 0)
    jin = 1.0 if 22.65 < T < 23.7 else 0.0
    d = ease_out(prog(T, 22.95, 23.55))
    sy = lerp(1500, 1930, d) + math.sin(T * 9) * 14 * d
    wake = T > 22.78
    santa = santa_kw(legs=True)
    scene(ctx, T, sit=False, fire=0.0, hours=4.1, n_cookies=1, net=("roll", 0), bells=True, jingle=jin,
          santa=santa, santa_xy=(510, sy, 0.85), santa_clip=True,
          disguise=dict(look=(-0.9, 0.1), lid=0.78 if not wake else 0.0, eyes=1.0 if not wake else 1.35),
          after=lambda c: soot_fall(c, T, prog(T, 22.7, 22.9)))
    pop_text(ctx, "jingle!", W / 2 - 230, 1080, 90, T - 22.68, color=(1, 1, 1), dur=0.6, outline=10)
    if wake:
        pop_text(ctx, "!!", W / 2 + 290, 1160, 140, T - 22.8, color=RED_T, dur=0.5)


def shot_F6(ctx, t):         # 23.8-25.0  FWUMP -- Santa lands. Gus bursts out of the present, yanks: GOTCHA!!!
    T = 23.8 + t
    land_t, burst_t, drop_t = 23.86, 24.05, 24.2
    hit_t = drop_t + 0.25
    sh = (8 * (1 - prog(T, land_t, land_t + 0.25)) if T > land_t else 0) + \
         (16 * (1 - prog(T, hit_t, hit_t + 0.35)) if T > hit_t else 0)
    cam(ctx, 720, 1800, k(t, 0, 1.2, 1.0, 1.04), shake=sh)
    land = T > land_t
    sy = FY if land else lerp(1930, FY, prog(T, 23.8, land_t))
    du = ease_in(prog(T, drop_t, hit_t))
    caught = T > hit_t
    santa = santa_kw(look=(0.2, -0.3) if not caught else (0.5, -0.3), lid=0.3 if not caught else 0.0,
                     eyes=1.0 if not caught else 1.25, mouth="smile" if not caught else "O", soot=0.25,
                     ra=(220, -330) if not caught else (200, -700), hr="mitt")
    burst = prog(T, burst_t, burst_t + 0.4)
    out = T > burst_t
    yank = ease_out(prog(T, drop_t - 0.05, drop_t + 0.08))
    gx = Hm.BOX[0]
    hand = (gx + 40 * 0.85, FY - lerp(930, 640, yank) * 0.85)
    gus = None
    if out:
        gus = stander(face=-0.5, look=(-0.9, -0.1), lid=0.0, eyes=1.3, mouth="grin" if caught else "scream",
                      open_=0.8, brow=0.5, hair_up=0.6, ra=to_local(*hand, gx), la=(-210, -600), hl="spread")

    def before(c):
        if land and T < land_t + 0.6:
            pu = prog(T, land_t, land_t + 0.6)
            Hm.puff(c, 510, FY - 80, 0.8 + 1.4 * pu, T, col=(0.3, 0.28, 0.3), a=1 - pu, seed=4)


    def after(c):
        if out:
            Hm.box_remains(c, gx, FY + 2)
    scene(ctx, T, sit=False, fire=0.0, hours=4.1, n_cookies=1, bells=True, jingle=1.0 if T < 24.2 else 0.0,
          santa=santa, santa_xy=(510, sy, 0.85), santa_clip=not land,
          net=("roll", 0) if T < drop_t else (("drop", du) if not caught else ("on", 1)), rope_to=hand,
          gus=gus, gus_xy=(gx, FY, 0.85), disguise=None if burst >= 1 else dict(look=(-0.9, 0.0), lid=0.0, eyes=1.35,
                                                                                burst=burst),
          before=before, after=after)
    if land:
        pop_text(ctx, "FWUMP", W / 2 - 200, 1500, 100, T - land_t, color=(0.75, 0.73, 0.78), dur=0.4, outline=12)
    if out and not caught:
        pop_text(ctx, "NOW!!", W / 2 + 230, 560, 120, T - burst_t, color=RED_T, dur=0.4)
    if caught:
        pop_text(ctx, "GOTCHA!!!", W / 2, 360, 150, T - hit_t, dur=0.55 + (25.0 - hit_t - 0.55))


def shot_F7(ctx, t):         # 25.0-26.2  FLASH! proof. CAUGHT HIM!! victory.
    T = 25.0 + t
    cam(ctx, 760, 1760, k(t, 0, 1.2, 1.06, 1.12))
    f_t = 25.25
    flash = (1 - prog(T, f_t, f_t + 0.3)) if T > f_t else 0.0
    gx = Hm.BOX[0]
    cx_, cy_ = gx - 60, FY - 640 * 0.85
    kw = stander(face=-0.4, look=(-0.6, 0.0), lid=0.25 if T < f_t else 0.1, mouth="grin", sparkle=1, brow=-0.1,
                 la=to_local(cx_ - 70, cy_ + 10, gx), ra=to_local(cx_ + 70, cy_ + 10, gx), hair_up=0.4)
    santa = santa_kw(look=(0.6, 0.0) if T < f_t else (0.0, 0.0), lid=0.0, eyes=1.25 if T < f_t else 1.0,
                     mouth="O", soot=0.25, ra=(200, -700), la=(-200, -700), hl="spread", hr="spread",
                     brow=-0.2)

    def after(c):
        Hm.box_remains(c, gx, FY + 2)
        Hm.instant_cam(c, cx_, cy_, 0.8, rot=-0.1, flash=flash, photo=prog(T, f_t + 0.2, 26.0))
    scene(ctx, T, sit=False, fire=0.0, hours=4.1, n_cookies=1, bells=True, santa=santa, net=("on", 1),
          gus=kw, gus_xy=(gx, FY, 0.85), after=after)
    white_flash(ctx, 0.85 * flash)
    if T > f_t:
        pop_text(ctx, "FLASH!", W / 2 + 200, 1250, 90, T - f_t, color=(1, 1, 1), dur=0.45, outline=12)
        confetti(ctx, T - f_t, 0.9 * (1 - prog(T, 25.9, 26.2)), seed=3)
        pop_text(ctx, "CAUGHT HIM!!", W / 2, 360, 130, T - f_t - 0.1, dur=0.85)


# ------------------------------------------------------------------ G: the twist
SANTA_HAND = (Hm.SANTA_XY[0] + 250 * 0.85, FY - 560 * 0.85)


def shot_G1(ctx, t):         # 26.2-27.6  Santa is not impressed. he pulls out THE LIST. it unrolls... and unrolls.
    T = 26.2 + t
    cam(ctx, 760, 1780, k(t, 0, 1.4, 1.05, 1.12))
    un = ease_io(prog(T, 26.45, 27.3))
    froze = T > 26.7
    gx = Hm.BOX[0]
    kw = stander(face=-0.4, look=(-0.6, 0.0) if not froze else (-0.7, 0.75), lid=0.1 if not froze else 0.3,
                 mouth="grin" if not froze else "flat", sparkle=0 if froze else 1, sweat=1.0 if T > 27.0 else 0.0,
                 la=(-120, -560), ra=(60, -560))
    santa = santa_kw(look=(0.8, 0.1), lid=0.55, brow=0.3, mouth="flat", soot=0.25, ra=(250, -560),
                     la=(-200, -330))

    def after(c):
        Hm.box_remains(c, gx, FY + 2)
        Hm.instant_cam(c, gx - 40, FY - 560 * 0.85, 0.8, rot=0.0)
        Hm.santa_list(c, *SANTA_HAND, 0.85, unroll=un, T=T)
    scene(ctx, T, sit=False, fire=0.0, hours=4.2, n_cookies=1, bells=True, santa=santa, net=("on", 1),
          gus=kw, gus_xy=(gx, FY, 0.85), after=after)
    if T > 27.0:
        pop_text(ctx, "...?", W / 2 + 250, 640, 130, T - 27.0, color=(1, 1, 1), dur=0.6, outline=14)


def list_closeup(ctx, T):
    """Screen-space insert: the NICE / NAUGHTY list. GUS gets crossed off and moved."""
    z = 1 + 0.04 * prog(T, 27.6, 29.0)
    ctx.save()
    ctx.translate(W / 2, H / 2)
    ctx.scale(z, z)
    ctx.translate(-W / 2, -H / 2)
    ctx.rectangle(-50, -50, W + 100, H + 100)
    ctx.set_source_rgb(*hexc("f3e6c4"))
    ctx.fill()
    g = cairo.RadialGradient(W / 2, H / 2, 400, W / 2, H / 2, 1150)
    g.add_color_stop_rgba(0, 0, 0, 0, 0)
    g.add_color_stop_rgba(1, 0.45, 0.28, 0.1, 0.55)
    ctx.set_source(g)
    ctx.paint()
    for i in range(30):
        stroke_path(ctx, [(60, 420 + i * 52), (W - 60, 420 + i * 52)], 2, (0.6, 0.5, 0.35, 0.35), amp=0.4,
                    seed=1600 + i)
    stroke_path(ctx, [(W / 2, 260), (W / 2, H - 120)], 5, (0.45, 0.32, 0.2), amp=0.8, seed=1640)
    text(ctx, "NICE", W / 4 + 10, 330, 110, hexc("2f8a4a"), outline=0, rot=-0.02, seed=1641)
    text(ctx, "NAUGHTY", W * 3 / 4, 330, 96, hexc("c22a24"), outline=0, rot=0.02, seed=1642)
    names = ("TIMMY", "ROSA", "DEV", "GUS", "LILY", "SAM")
    for i, nm in enumerate(names):
        y = 560 + i * 190
        text(ctx, nm, W / 4 - 20, y, 82, hexc("3a2a1a"), outline=0, rot=0, seed=1650 + i)
        stroke_path(ctx, [(W / 4 + 150, y - 4), (W / 4 + 172, y + 22), (W / 4 + 214, y - 32)], 9, hexc("2f8a4a"),
                    amp=0.6, seed=1660 + i)
    gy = 560 + 3 * 190
    cross = ease_io(prog(T, 27.85, 28.15))
    if cross > 0:
        x0, x1 = W / 4 - 140, W / 4 + 230
        stroke_path(ctx, [(x0, gy + 6), (lerp(x0, x1, cross), gy - 4)], 16, hexc("d6312b"), amp=0.8, seed=1670)
    wr = prog(T, 28.25, 28.75)
    pen = None
    if wr > 0:
        ctx.save()
        x0 = W * 3 / 4 - 130
        ctx.rectangle(x0 - 20, 0, 290 * wr + 20, H)
        ctx.clip()
        text(ctx, "GUS", W * 3 / 4, 560, 110, hexc("c22a24"), outline=0, rot=-0.04, seed=1671)
        stroke_path(ctx, [(x0, 630), (x0 + 270, 620)], 10, hexc("c22a24"), amp=0.8, seed=1672)
        ctx.restore()
        pen = (W * 3 / 4 - 130 + 290 * wr, 580 + 20 * math.sin(T * 40))
    elif cross > 0:
        pen = (lerp(W / 4 - 140, W / 4 + 230, cross), gy - 10)
    if pen is None:
        pen = (W / 4 + 260, gy - 40)
    # Santa's gloved hand + a quill
    px, py = pen
    stroke_path(ctx, [(px, py), (px + 150, py - 260)], 14, INK, amp=0.3, seed=1680)
    shape(ctx, [(px + 60, py - 110), (px + 190, py - 380), (px + 230, py - 330), (px + 120, py - 90)], (1, 1, 1),
          lw=5, amp=0.8, seed=1681)
    for j in range(4):
        stroke_path(ctx, [(px + 100 + j * 25, py - 160 - j * 50), (px + 150 + j * 25, py - 170 - j * 50)], 3,
                    (0.7, 0.7, 0.75), amp=0.3, seed=1682 + j)
    shape(ctx, ellipse_pts(px + 70, py - 90, 62, 52, 14), (1, 1, 1), lw=C.LW + 1, amp=0.8, seed=1690)
    shape(ctx, ellipse_pts(px + 140, py - 40, 50, 64, 14, rot=0.6), Hm.RED, lw=C.LW + 1, amp=0.8, seed=1691)
    ctx.restore()


def shot_G2(ctx, t):         # 27.6-29.0  CU the list: GUS -- crossed off NICE -- written in under NAUGHTY.
    T = 27.6 + t
    BOUNDS[0] = None
    list_closeup(ctx, T)
    if T > 27.88:
        pop_text(ctx, "scribble scribble", W / 2, H - 200, 80, T - 27.88, color=(1, 1, 1), dur=0.9, outline=10,
                 rot=0.02)


def twinkle(c, x, y, a, s=1.0):
    if a <= 0:
        return
    pts = []
    for j in range(8):
        rr = (60 if j % 2 == 0 else 14) * s * a
        ang = j * math.pi / 4
        pts.append((x + math.cos(ang) * rr, y + math.sin(ang) * rr))
    shape(c, pts, (1, 1, 0.85), lw=3, amp=0.2, seed=1700, smooth=False)


def shot_G3(ctx, t):         # 29.0-30.4  NOOOOO -- Santa taps the side of his nose. *wink*
    T = 29.0 + t
    cam(ctx, 740, 1770, k(t, 0, 1.4, 1.08, 1.0))
    reach = ease_io(prog(T, 29.05, 29.6))
    gx = lerp(Hm.BOX[0], 930, reach)
    kw = stander(face=-0.6, look=(-0.9, 0.1), lid=0.0, eyes=1.3, brow=-0.3, mouth="scream", open_=0.9,
                 la=(-320, -700), ra=(-260, -780), hl="spread", hr="spread", lean=-0.2 * reach)
    tap = T > 29.65
    wink = 1.0 if T > 29.9 else 0.0
    santa = santa_kw(look=(0.7, 0.0), lid=0.4, mouth="smirk" if tap else "flat", soot=0.25, wink=wink,
                     ra=(115, -800) if tap else (250, -560), hr="point" if tap else "mitt", brow=0.1)

    def after(c):
        Hm.santa_list(c, *SANTA_HAND, 0.85, unroll=1.0, T=T) if not tap else \
            Hm.santa_list(c, *SANTA_HAND, 0.85, unroll=1.0 - ease_io(prog(T, 29.65, 29.9)), T=T)
        Hm.box_remains(c, Hm.BOX[0], FY + 2)
        if wink:
            twinkle(c, 510 + 40 * 0.85, FY - 812 * 0.85, ease_back(prog(T, 29.9, 30.1)) * (1 - prog(T, 30.2, 30.4)))
    scene(ctx, T, sit=False, fire=0.0, hours=4.2, n_cookies=1, bells=True, santa=santa, net=("on", 1),
          gus=kw, gus_xy=(gx, FY, 0.85), after=after)
    pop_text(ctx, "NOOOOO!!", W / 2 + 120, 360, 130, T - 29.1, color=RED_T, dur=0.75, rot=0.05)
    if wink:
        pop_text(ctx, "*wink*", W / 2 - 250, 820, 80, T - 29.92, color=(1, 1, 1), dur=0.45, outline=10)


def shot_G4(ctx, t):         # 30.4-31.6  POOF -- up the chimney in a cloud of soot. the net drops empty.
    T = 30.4 + t
    p_t = 30.45
    cam(ctx, 720, 1800, k(t, 0, 1.2, 1.0, 0.95), shake=20 * (1 - prog(T, p_t, 31.0)))
    poof = prog(T, p_t, 31.5)
    gx = 930
    s_a = clamp((T - 30.6) / 0.2)
    kw = sooty(stander(face=-0.6, look=(-0.9, 0.1), lid=0.0, eyes=1.3, mouth="scream", open_=0.9,
                       la=(-320, -700), ra=(-260, -780), hl="spread", hr="spread", lean=-0.2, hair_up=0.6), s_a)
    santa = santa_kw(look=(0.7, 0.0), mouth="smirk", soot=0.25, wink=1.0) if T < p_t + 0.05 else None
    net = ("on", 1) if T < p_t + 0.05 else ("heap", ease_out(prog(T, p_t + 0.05, 30.9)))

    def after(c):
        Hm.box_remains(c, Hm.BOX[0], FY + 2)
        if T > p_t:
            Hm.puff(c, 600, 1820, 0.6 + 3.2 * ease_out(poof), T, col=(0.26, 0.25, 0.27), a=1.15 - poof ** 1.5,
                    seed=9, n=12)
            for i in range(6):   # streaks shooting up the chimney
                yy = lerp(1700, -200, clamp((T - p_t) * 3 - i * 0.1))
                stroke_path(c, [(420 + i * 32, yy), (420 + i * 32, yy + 260)], 12, (0.2, 0.2, 0.22, 0.8), amp=0.5,
                            seed=1710 + i)
    scene(ctx, T, sit=False, fire=0.0, hours=4.3, n_cookies=1, santa=santa, net=net,
          gus=kw, gus_xy=(gx, FY, 0.85), after=after)
    pop_text(ctx, "POOF!", W / 2, 420, 160, T - p_t, color=(1, 1, 1), dur=0.75, outline=16)


def shot_G5(ctx, t):         # 31.6-32.8  sooty Gus blinks. outside: the sleigh flies off. HO HO HO!
    T = 31.6 + t
    cam(ctx, 990, 1240, k(t, 0, 1.2, 1.28, 1.36))
    gx = 930
    blink = 1.0 if (31.85 < T < 31.95 or 32.15 < T < 32.25) else 0.0
    kw = sooty(stander(face=0.1, look=(0.35, -0.9), lid=max(0.15, blink), eyes=1.1, mouth="flat", brow=0.0))
    su = prog(T, 31.7, 32.75)
    scene(ctx, T, sit=False, fire=0.0, hours=4.3, n_cookies=1, net=("heap", 1), sleigh=su if 0 < su < 1 else None,
          gus=kw, gus_xy=(gx, FY, 0.85), after=lambda c: Hm.box_remains(c, Hm.BOX[0], FY + 2))
    pop_text(ctx, "HO HO HO!", W / 2 + 100, 300 - 60 * prog(T, 31.9, 32.8), 100, T - 31.9, dur=0.9, rot=0.04)
    pop_text(ctx, "*blink*", W / 2 - 230, 1350, 70, T - 31.86, color=(1, 1, 1), dur=0.4, outline=10)


# ------------------------------------------------------------------ H: Christmas morning -- the payback
MORN = dict(night=0.0, fire=0.0, day=1.0, sun=1.0, hours=7.0, n_cookies=0, milk=0.0, stock_m=1.0, net=("heap", 1))
GIFT = (1335, 2335)


def mouse_gift(c, T, wave=1.0, mood="happy", s=1.25):
    Hm.present(c, GIFT[0], GIFT[1], 290, 210, hexc("4a7fe0"), label="MOUSE", seed=1800)
    Hm.cheese(c, GIFT[0] - 60, GIFT[1] - 250, 0.75, seed=1)
    Hm.mouse(c, GIFT[0] + 40, GIFT[1] - 250, s, flip=True, T=T, mood=mood, wave=wave)


def shot_H1(ctx, t):         # 32.8-34.2  CHRISTMAS MORNING. the mouse is sitting on a HUGE present. Gus runs in.
    T = 32.8 + t
    cam(ctx, 860, 1760, k(t, 0, 1.4, 0.92, 0.98))
    run = ease_out(prog(T, 32.85, 33.4))
    gx = lerp(250, 640, run)
    legs = run_legs(T) if run < 1 else {}
    kw = sooty(stander(face=-0.1, look=(0.6, 0.0), lid=0.0, eyes=1.2, mouth="grin", sparkle=1, la=(-220, -700),
                       ra=(220, -700), hl="spread", hr="spread", **legs), 0.35)
    scene(ctx, T, **MORN, stock_g=0.6, sit=False, gus=kw, gus_xy=(gx, FY, 0.85),
          after=lambda c: mouse_gift(c, T))
    chapter(ctx, "CHRISTMAS MORNING", t, dur=1.4)
    pop_text(ctx, "PRESENTS!!", W / 2 - 120, 1250, 110, T - 33.45, color=(1, 1, 1), dur=0.7, outline=14)


def shot_H2(ctx, t):         # 34.2-35.6  his stocking ... he tips it out: CLUNK. one lump of coal.
    T = 34.2 + t
    gx = 470
    cam(ctx, gx - 20, 1700, k(t, 0, 1.4, 1.35, 1.45))
    tip = ease_io(prog(T, 34.5, 34.85))
    drop = prog(T, 34.85, 35.0)
    caught = T > 35.0
    hx, hy = gx + lerp(190, 230, tip) * 0.85, FY - lerp(820, 1000, tip) * 0.85
    cx_, cy_ = gx - 70 * 0.85, FY - 560 * 0.85
    kw = sooty(stander(face=-0.2, look=(0.4, -0.7) if T < 34.85 else (-0.3, 0.6), lid=0.0 if not caught else 0.4,
                       eyes=1.15, mouth="grin" if not caught else "flat", sparkle=0 if caught else 1,
                       ra=to_local(hx, hy, gx), la=to_local(cx_, cy_ + 20, gx)), 0.35)

    def after(c):
        Hm.stocking(c, hx, hy, 1.0, Hm.RED, "GUS", 0.6 if not caught else 0.0, seed=440, rot=math.pi * tip)
        if T > 34.85:
            yy = lerp(hy + 20, cy_, ease_in(drop))
            Hm.coal(c, lerp(hx, cx_, drop), yy, 0.75, seed=1, rot=T * 3 if not caught else 0.3)
    scene(ctx, T, **MORN, stock_g_gone=True, sit=False, gus=kw, gus_xy=(gx, FY, 0.85), after=after)
    if caught:
        pop_text(ctx, "CLUNK", W / 2 + 180, 1250, 120, T - 35.0, color=(1, 1, 1), dur=0.5, outline=14)


def shot_H3(ctx, t):         # 35.6-37.0  CU: the coal has a tag. "NICE TRY. -S"
    T = 35.6 + t
    gx = 470
    cx_, cy_ = gx - 70 * 0.85, FY - 560 * 0.85
    cam(ctx, gx + 30, 1690, k(t, 0, 1.4, 1.55, 1.68))
    kw = sooty(stander(face=-0.2, look=(-0.3, 0.7), lid=0.45, eyes=1.0, mouth="wobble", brow=0.5,
                       la=to_local(cx_, cy_ + 20, gx), ra=(150, -330)), 0.35)

    def after(c):
        Hm.coal(c, cx_, cy_, 0.75, seed=1, rot=0.3)
        sway = math.sin(T * 3) * 0.06
        stroke_path(c, [(cx_ + 20, cy_ + 10), (cx_ + 60, cy_ + 120)], 3, INK, amp=0.2, seed=1820)
        Hm.gift_tag(c, cx_ + 205, cy_ + 175, 0.95, rot=0.1 + sway)
    scene(ctx, T, **MORN, stock_g_gone=True, sit=False, gus=kw, gus_xy=(gx, FY, 0.85), after=after)


def shot_H4(ctx, t):         # 37.0-38.4  the mouse, on its present, waves its cheese at him. squeak!
    T = 37.0 + t
    cam(ctx, GIFT[0] - 40, GIFT[1] - 250, k(t, 0, 1.4, 1.7, 1.82))
    scene(ctx, T, **MORN, stock_g_gone=True, sit=False, after=lambda c: mouse_gift(c, T, mood="laugh"))
    pop_text(ctx, "squeak!", W / 2 - 200, 600, 90, T - 37.2, color=(1, 1, 1), dur=0.6, outline=12)
    pop_text(ctx, "MERRY CHRISTMAS!", W / 2, 360, 90, T - 37.7, dur=0.7)


def shot_H5(ctx, t):         # 38.4-39.8  crying zoom
    T = 38.4 + t
    gx = 470
    cx_, cy_ = gx - 70 * 0.85, FY - 560 * 0.85
    cam(ctx, gx, STAND_HY - 20, k(t, 0, 1.4, 2.0, 2.7, ease_in))
    kw = sooty(stander(face=-0.1, look=(0, -0.2), lid=0.55, brow=0.7, mouth="wobble",
                       la=to_local(cx_, cy_ + 20, gx), ra=(150, -330)), 0.35)

    def after(c):
        Hm.coal(c, cx_, cy_, 0.75, seed=1, rot=0.3)
        hx, hy = gx + (-0.1 * 34) * 0, STAND_HY
        tears(c, gx, hy, 0.85, T)
    scene(ctx, T, **MORN, stock_g_gone=True, sit=False, gus=kw, gus_xy=(gx, FY, 0.85), after=after)


def shot_H6(ctx, t):         # 39.8-45.0  ONE YEAR LATER ... the banner ... pull back to frame 0.
    T = 39.8 + t
    u = ease_io(prog(T, 40.7, 43.8))
    cx, cy, z = F0_CAM
    cam(ctx, lerp(510, cx, u), lerp(1150, cy, u), lerp(1.85, z, u))
    s = prog(T, 41.5, 43.4)
    kw = sitter(lid=lerp(0.35, 0.0, s), brow=lerp(0.5, 0.25, s), mouth="smirk" if s < 0.6 else "flat",
                eyes=lerp(1.0, 1.12, s))
    scene(ctx, T, gus=kw, kick=0.6, lap_cam=True)
    pop_text(ctx, "ONE YEAR LATER...", W / 2, 1500, 100, T - 39.9, dur=1.6)


SHOTS = [
    (0.0, 2.0, shot_A), (2.0, 3.2, shot_B), (3.2, 4.4, shot_C),
    (4.4, 6.0, shot_D1), (6.0, 7.4, shot_D2), (7.4, 8.6, shot_D3), (8.6, 9.2, shot_D4), (9.2, 9.8, shot_D5),
    (9.8, 11.4, shot_E1), (11.4, 12.8, shot_E2), (12.8, 14.2, shot_E3), (14.2, 15.6, shot_E4),
    (15.6, 17.2, shot_E5),
    (17.2, 18.8, shot_F1), (18.8, 20.2, shot_F2), (20.2, 21.4, shot_F3), (21.4, 22.6, shot_F4),
    (22.6, 23.8, shot_F5), (23.8, 25.0, shot_F6), (25.0, 26.2, shot_F7),
    (26.2, 27.6, shot_G1), (27.6, 29.0, shot_G2), (29.0, 30.4, shot_G3), (30.4, 31.6, shot_G4),
    (31.6, 32.8, shot_G5),
    (32.8, 34.2, shot_H1), (34.2, 35.6, shot_H2), (35.6, 37.0, shot_H3), (37.0, 38.4, shot_H4),
    (38.4, 39.8, shot_H5), (39.8, DURATION + 1, shot_H6),
]
WHIPS = {9.8, 17.2, 32.8}


def render_frame(frame):
    set_frame(frame)
    gt = frame / FPS
    surf = cairo.ImageSurface(cairo.FORMAT_ARGB32, W, H)
    ctx = cairo.Context(surf)
    ctx.set_source_rgb(0, 0, 0)
    ctx.paint()
    for t0, t1, fn in SHOTS:
        if t0 <= gt < t1:
            ctx.save()
            fn(ctx, gt - t0)
            ctx.restore()
            finishing(ctx)
            if t0 in WHIPS:
                whip(ctx, gt - t0)
            break
    return surf
