"""HE DECLARED WAR ON ONE MOSQUITO -- Awkward Cartoon Universe. No dialogue: visual comedy + SFX.

Free Pizza pacing: ~1.4 s shots, push-ins, numbered attempt cards, win -> twist -> payback -> crying zoom.
The last frame (3:00 AM, Gus wide awake in bed, one mosquito circling his ear) equals frame 0, so it loops.
render_frame(n) -> cairo.ImageSurface (1080x1920).
"""
import math
import cairo

from toon import (W, H, FPS, INK, STATE, set_frame, hexc, snoise, noise, clamp, lerp, prog, ease_io, ease_out,
                  ease_in, ease_back, k, shape, stroke_path, ellipse_pts, rect_pts, text, noodle)
import cast as C
import room as R
from fx import (BOUNDS, cam, pop_text, chapter, radial_burst, confetti, whip, finishing, stars_ring, white_flash,
                thought_bubble, per, TAU)

DURATION = 45.0
ROOM_B = (0, 0, R.RW, R.RH)
HX, HY, HS = R.HEAD
SX, SY, SS = R.SIT
SHY = SY - 840 * SS                     # head centre when sitting up
F0_CAM = (830, 1420, 1.1)
PJ = dict(cardi=R.PJ, cardi_dk=R.PJ_DK, badge=False)
NIGHT, LAMP, DAY = (1.0, 0.0), (0.0, 1.0), (0.0, 0.0)
HI_BITES = [(-132, -805), (-132, -765), (-132, -725), (-72, -805), (-72, -765), (-72, -725), (-102, -765),
            (104, -805), (104, -765), (104, -725)]


def head_pt(dx, dy, sit=False):
    """World point at head-local offset (dx, dy) from the head centre."""
    if sit:
        return SX + dx * SS, SHY + dy * SS
    return HX + dx * HS, HY + dy * HS


def ear_orbit(T):
    """Frame-0 flight path around his right ear (whole cycles per film, so it loops)."""
    a = per(T, 22)
    ex, ey = head_pt(170, -40)
    return ex + 40 + math.cos(a) * 95, ey + math.sin(2 * a) * 45, math.cos(a) < -0.2


# ------------------------------------------------------------------ the scene
def scene(ctx, T, light=NIGHT, day=0.0, lie=None, sit=None, stand=None, lamp_on=0.0, clock_txt="3:00",
          alarm=0.0, before=None, after=None, net_kw=None, zap_kw=None, post=None, top=None, beam=1.0):
    BOUNDS[0] = ROOM_B
    R.sky(ctx, day, T)
    R.blit(ctx, R.room())
    R.lamp(ctx, lamp_on)
    R.clock(ctx, clock_txt, alarm, T)
    if zap_kw is not None:
        R.zapper(ctx, T=T, **zap_kw)
    if before:
        before(ctx)
    if lie is not None:
        C.gus_head_only(ctx, HX, HY, HS, **dict(dict(face=0.25), **lie))
        tp = R.BLANKET_Y if top is None else top
        R.blanket(ctx, tp, T)
        R.grip_hands(ctx, tp)
    if sit is not None:
        C.gus(ctx, SX, SY, SS, **dict(PJ, legs=False, **sit))
        R.blanket(ctx, 1800 if top is None else top, T, chin=False)
    if stand is not None:
        kw, xy = stand
        R.blanket(ctx, 1830, T, chin=False)
        C.gus(ctx, *xy, **dict(PJ, **kw))
    if net_kw is not None:
        R.net(ctx, T=T, **net_kw)
    if after:
        after(ctx)
    nw, lw_ = light
    R.light(ctx, light)
    R.moonbeam(ctx, nw * beam)
    R.lamp_glow(ctx, lw_ * lamp_on)
    if zap_kw is not None and zap_kw.get("on", 0) > 0:
        ctx.save()
        ctx.set_operator(cairo.OPERATOR_ADD)
        zx = zap_kw.get("x") or R.ZAPPER[0]
        zy = zap_kw.get("y") or R.ZAPPER[1]
        R.glow(ctx, zx, zy, 420, (0.15, 0.3, 0.8), 0.45 * zap_kw["on"])
        ctx.restore()
    if post:
        post(ctx)


def frame0_gus(**kw):
    p = dict(face=0.25, look=(0.85, -0.1), lid=0.0, eyes=1.12, brow=0.35, mouth="flat", pupil=0.8)
    p.update(kw)
    return p


def zz_mosq(T, **kw):
    """The frame-0 mosquito circling his ear + its bzz trail."""
    def draw(c):
        x, y, fl = ear_orbit(T)
        R.mosquito(c, x, y, 1.2, flip=fl, T=T, **dict(dict(mood="smug", look=(-0.6 if fl else 0.6, 0.3)), **kw))
        R.bzz(c, x - (0 if fl else 40), y - 90, 1.1, T, txt="bzz")
    return draw


# ------------------------------------------------------------------ A-C: the hook
def shot_A(ctx, t):          # 0.0-2.0  3:00 AM. eyes WIDE open. one mosquito, circling his ear.
    T = t
    cx, cy, z = F0_CAM
    cam(ctx, cx, cy, k(t, 0, 2.0, z, z + 0.03))
    scene(ctx, T, lie=frame0_gus(), post=zz_mosq(T))


def shot_B(ctx, t):          # 2.0-3.2  CU: the mosquito, smug, right by his ear
    T = 2.0 + t
    ex, ey = head_pt(170, -40)
    cam(ctx, ex + 20, ey - 30, k(t, 0, 1.2, 2.3, 2.6))

    def post(c):
        x, y = ex + 60 + math.sin(T * 5) * 20, ey - 40 + math.sin(T * 7) * 14
        R.mosquito(c, x, y, 1.0, flip=True, T=T, mood="smug", look=(0.8, 0.5))
        R.bzz(c, x + 140, y - 60, 0.9, T, txt="bzzZZ")
    scene(ctx, T, lie=frame0_gus(lid=0.15 if int(T * 8) % 5 == 0 else 0.0), post=post)


def shot_C(ctx, t):          # 3.2-4.4  push in on Gus: eye twitch ... determined
    T = 3.2 + t
    cam(ctx, HX + 20, HY - 20, k(t, 0, 1.2, 1.8, 2.15))
    det = T > 3.95
    twitch = 3.45 < T < 3.95 and int(T * 20) % 2
    scene(ctx, T, lie=frame0_gus(look=(0.85, -0.1) if not det else (0.0, 0.0), lid=0.7 if twitch else (0.35 if det else 0.0),
                                 brow=-0.35 if det else 0.35, mouth="teeth" if det else "flat",
                                 ear_steam=1.0 if det else 0.0))
    if det:
        pop_text(ctx, "THAT'S IT.", W / 2, 330, 110, T - 3.97, color=hexc("ff5a4a"), dur=0.45)


# ------------------------------------------------------------------ D: ATTEMPT #1 -- the slap
def shot_D1(ctx, t):         # 4.4-6.0  it lands on his cheek ... the hand rises ... SLAP (himself)
    T = 4.4 + t
    slap = T > 5.55
    cam(ctx, HX + 60, HY + 10, k(t, 0, 1.6, 1.55, 1.75), shake=18 if 5.55 < T < 5.8 else 0)
    cheek = head_pt(110, 80)
    land = ease_out(prog(T, 4.5, 4.85))
    flee = ease_in(prog(T, 5.4, 5.6))
    mx = lerp(cheek[0] + 420, cheek[0] + 20, land) + flee * 250
    my = lerp(cheek[1] - 380, cheek[1] - 46, land) - flee * 560
    rise = ease_io(prog(T, 4.95, 5.45))
    hand = (lerp(1000, 1060, rise), lerp(R.BLANKET_Y + 20, 1260, rise))
    if slap:
        hand = (cheek[0] + 10, cheek[1] - 10)

    def after(c):
        if T > 4.9:
            noodle(c, [(985, R.BLANKET_Y + 70), ((hand[0] + 985) / 2 + 30, (hand[1] + R.BLANKET_Y) / 2 + 20), hand],
                   36, R.PJ, ink=6, seed=600)
            C.hand(c, hand, "spread" if T > 5.3 else "mitt", 601)

    def post(c):
        if not slap or T < 5.62:
            R.mosquito(c, mx, my, 0.85, flip=True, T=T, mood="smug" if not flee else "laugh", look=(0.5, 0.6),
                       wings=land < 1 or flee > 0, legs_up=0.0)
    gus = frame0_gus(look=(0.8, 0.75) if not slap else (0.0, 0.0), lid=0.3 if not slap else 0.0,
                     brow=-0.3 if not slap else 0.6, mouth="smirk" if not slap else "O",
                     handprint=1.0 if slap else 0.0, eyes=1.0 if not slap else 1.25)
    scene(ctx, T, lie=gus, after=after, post=post)
    if slap:
        white_flash(ctx, 1 - prog(T, 5.55, 5.7))
        pop_text(ctx, "SLAP!", W / 2 + 120, 520, 160, T - 5.56, color=hexc("ff5a4a"), dur=0.45)
    chapter(ctx, "ATTEMPT #1", t)


def shot_D2(ctx, t):         # 6.0-7.2  dazed. handprint. the mosquito does a victory loop
    T = 6.0 + t
    cam(ctx, HX + 40, HY - 120, k(t, 0, 1.2, 1.3, 1.4))
    a = (T - 6.0) * 5.5

    def post(c):
        x, y = HX + 120 + math.cos(a) * 150, HY - 420 + math.sin(a) * 110
        R.mosquito(c, x, y, 0.95, rot=a * 0.6, T=T, mood="laugh")
        stars_ring(c, HX, HY - 230, T, r=150)
    scene(ctx, T, lie=frame0_gus(look=(0.0, 0.0), lid=0.45, brow=0.5, mouth="wobble", handprint=1.0, pupil=0.6),
          post=post)
    pop_text(ctx, "hehehe", W / 2 + 160, 380, 90, T - 6.3, color=(1, 1, 1), dur=0.8, outline=12)


def shot_D3(ctx, t):         # 7.2-8.6  CLICK. lamp on. he searches ... it is sitting on his head
    T = 7.2 + t
    on = clamp((T - 7.32) / 0.06)
    cam(ctx, 800, 1520, k(t, 0, 1.4, 0.92, 0.98))
    lr = 1 if int((T - 7.4) / 0.32) % 2 == 0 else -1
    sit = dict(face=0.25 * lr, look=(0.9 * lr, 0.1), lid=0.1, brow=-0.3, mouth="teeth", handprint=1.0,
               la=(-220, -420), ra=(240, -640) if T < 7.4 else (220, -420), hl="mitt")

    def post(c):
        R.mosquito(c, SX + 10, SHY - 200 * SS - 50, 0.75, flip=lr > 0, T=T, mood="smug", wings=False,
                   look=(0.4, 0.5))
    scene(ctx, T, light=(1 - on, on), lamp_on=on, sit=sit, post=post)
    white_flash(ctx, 0.5 * (1 - prog(T, 7.32, 7.5)), (1, 0.95, 0.7))


def shot_D4(ctx, t):         # 8.6-9.8  CLICK. dark. two eyes ... bzzz in his ear
    T = 8.6 + t
    on = 1 - clamp((T - 8.7) / 0.05)
    cam(ctx, 800, 1360, k(t, 0, 1.2, 1.25, 1.45))
    sit = dict(face=0.25, look=(0.9, -0.2), lid=0.0, eyes=1.3, brow=0.5, mouth="O", handprint=1.0,
               la=(-220, -420), ra=(220, -420))
    scene(ctx, T, light=(1 - on, on), lamp_on=on, sit=sit)
    if on < 1:
        ctx.save()      # pitch black ... but his eyes
        ctx.identity_matrix()
        ctx.set_source_rgba(0.01, 0.01, 0.03, 0.93 * (1 - on))
        ctx.paint()
        ctx.restore()
        for (lx, ly, rx, ry) in ((-56 + 8, -18, 42 * 1.3, 48 * 1.3), (52 + 8, -10, 36 * 1.3, 42 * 1.3)):
            x, y = head_pt(lx, ly, sit=True)
            shape(ctx, ellipse_pts(x, y, rx * SS, ry * SS, 14), (1, 1, 1), lw=4, amp=0.4, seed=610)
            ctx.arc(x + rx * SS * 0.55, y - 6, 10, 0, TAU)
            ctx.set_source_rgb(*INK)
            ctx.fill()
        if T > 9.0:
            ex, ey = head_pt(190, -30, sit=True)
            R.bzz(ctx, ex + 170, ey - 30, 1.0, T, txt="bzzzz...")


# ------------------------------------------------------------------ E: ATTEMPT #2 -- bug spray
def shot_E1(ctx, t):         # 9.8-11.4  ATTEMPT #2: stands on the bed, BUG BLAST ... PSSSHHHH
    T = 9.8 + t
    cam(ctx, 820, 1460, k(t, 0, 1.6, 0.9, 1.0), shake=6 if T > 10.8 else 0)
    spray = prog(T, 10.8, 11.4)
    can = (800 + 230 * SS, 1880 - 760 * SS)
    kw = dict(face=0.3, look=(0.8, -0.6), lid=0.25, brow=-0.4, mouth="teeth" if spray <= 0 else "scream",
              handprint=0.6, la=(-200, -420), ra=(230, -760), hl="mitt", hr="mitt", lf=(-70, 0), rf=(70, 0))

    def after(c):
        R.spray_can(c, can[0] + 10, can[1] - 40, 0.8, rot=0.35)

    def post(c):
        if spray < 0.6:
            R.mosquito(c, 1180 + math.sin(T * 6) * 60, 1080 + math.cos(T * 5) * 40, 0.8, flip=True, T=T,
                       mood="smug", look=(-0.5, 0.4))
        R.spray_cloud(c, can[0] + 80, can[1] - 120, spray, T, seed=1)
    scene(ctx, T, light=LAMP, lamp_on=1.0, stand=(kw, R.STAND),
          after=after, post=post)
    if spray > 0:
        pop_text(ctx, "PSSSHHH!", W / 2 - 60, 620, 130, T - 10.82, color=R.GREEN, dur=0.6)
    chapter(ctx, "ATTEMPT #2", t)


def shot_E2(ctx, t):         # 11.4-12.8  the fog clears ... the mosquito is wearing a GAS MASK. thumbs up.
    T = 11.4 + t
    cam(ctx, 1120, 1150, k(t, 0, 1.4, 2.0, 2.3))
    fog = 1 - ease_io(prog(T, 11.6, 12.3))

    def post(c):
        R.mosquito(c, 1100 + math.sin(T * 4) * 12, 1150 + math.sin(T * 6) * 10, 1.1, flip=True, T=T, mood="smug",
                   mask=1.0, wave=1.0 if T > 12.2 else 0.0, look=(-0.4, 0.3))
        R.spray_cloud(c, 1000, 1200, 1.0, T, seed=2, a=0.35 + 0.65 * fog)
    scene(ctx, T, light=LAMP, lamp_on=1.0, post=post)
    if T > 12.3:
        pop_text(ctx, "NOPE.", W / 2 - 140, 400, 120, T - 12.3, color=(1, 1, 1), dur=0.5, outline=14)


def shot_E3(ctx, t):         # 12.8-14.2  green, coughing ... it lands on his forehead ... and DRINKS
    T = 12.8 + t
    cam(ctx, 800, 1260, k(t, 0, 1.4, 1.6, 1.8), shake=4 if int(T * 3) % 2 else 0)
    cough = math.sin(T * 22) * (T < 13.6)
    full = ease_io(prog(T, 13.4, 14.1))
    land = ease_out(prog(T, 12.9, 13.3))
    tip = head_pt(-10, -125, sit=True)
    mx, my = lerp(tip[0] - 500, tip[0] - 90 * 0.85, land), lerp(tip[1] - 300, tip[1] - 30 * 0.85 - 12, land)
    sit = dict(face=0.0, look=(0.0, -0.9), lid=0.35, eyes=1.0, brow=0.6, mouth="O" if cough > 0 else "wobble",
               pale=0.9, pale_col=(0.7, 0.86, 0.45), handprint=0.4, la=(-200, -560 + cough * 40), ra=(220, -420),
               head_tilt=0.04 * cough)

    def post(c):
        R.mosquito(c, mx, my, 0.85, T=T, mood="happy" if full > 0.3 else "smug", mask=1.0 - land,
                   full=full, wings=land < 1, rot=0.25 * land, look=(0.3, 0.6))
        R.spray_cloud(c, 800, 1400, 1.0, T, seed=3, a=0.18)
    scene(ctx, T, light=LAMP, lamp_on=1.0, sit=sit, post=post)
    if full > 0.2:
        pop_text(ctx, "slurp", W / 2 - 200, 420, 90, T - 13.5, color=hexc("ff5a4a"), dur=0.6, outline=12)


def shot_E4(ctx, t):         # 14.2-15.6  the bump. ITCH ITCH ITCH
    T = 14.2 + t
    cam(ctx, 800, 1300, k(t, 0, 1.4, 1.45, 1.6), shake=5)
    bump = ease_back(prog(T, 14.25, 14.6))
    sc = math.sin(T * 40)
    sit = dict(face=0.0, look=(0.0, -0.5), lid=0.7, brow=0.5, mouth="teeth", pale=0.4, pale_col=(0.7, 0.86, 0.45),
               bump=bump, handprint=0.4, la=(-120 + sc * 30, -980), ra=(120 - sc * 30, -990), hl="spread",
               hr="spread")
    scene(ctx, T, light=LAMP, lamp_on=1.0, sit=sit)
    pop_text(ctx, "ITCH", 260, 360, 110, T - 14.5, color=(1, 1, 1), dur=1.1, outline=12, rot=-0.15)
    pop_text(ctx, "ITCH", 760, 520, 110, T - 14.7, color=(1, 1, 1), dur=0.9, outline=12, rot=0.1)
    pop_text(ctx, "ITCH!", 420, 1600, 130, T - 14.9, color=hexc("ff5a4a"), dur=0.7, outline=14)


def shot_E5(ctx, t):         # 15.6-17.2  fat, red, happy, it flies off slowly. *hic*. steam out of his ears
    T = 15.6 + t
    cam(ctx, 920, 1320, k(t, 0, 1.6, 1.05, 1.15))
    u = prog(T, 15.7, 17.1)
    sit = dict(face=0.3, look=(0.9, -0.6), lid=0.3, brow=-0.45, mouth="teeth", bump=1.0, handprint=0.3,
               ear_steam=1.0, la=(-220, -420), ra=(230, -420))

    def post(c):
        x = lerp(880, 1380, u)
        y = lerp(1120, 1000, u) + math.sin(T * 5) * 30 + 40 * math.sin(u * math.pi)
        R.mosquito(c, x, y, 0.85, T=T, mood="happy", full=1.0, rot=math.sin(T * 4) * 0.15, wave=1.0)
        if T > 16.3:
            pop_text(c, "*hic*", 820, 560, 80, T - 16.3, color=(1, 1, 1), dur=0.6, outline=10)
    scene(ctx, T, light=LAMP, lamp_on=1.0, sit=sit, post=post)


# ------------------------------------------------------------------ F: THE MASTER PLAN
def shot_F1(ctx, t):         # 17.2-18.8  THE MASTER PLAN: a fortress
    T = 17.2 + t
    cam(ctx, 800, 1300, k(t, 0, 1.6, 1.0, 1.06))
    scene(ctx, T, lie=frame0_gus(look=(0.6, -0.9), lid=0.4, brow=-0.3, mouth="smirk", bump=1.0, eyes=1.0))
    pop = ease_back(clamp((T - 17.35) / 0.25))
    if pop > 0.01:
        bx, by = 560, 780
        ctx.save()
        ctx.identity_matrix()
        ctx.translate(bx, by)
        ctx.scale(pop, pop)
        ctx.translate(-bx, -by)
        thought_bubble(ctx, bx, by, 760, 560, 1.0, tail=(80, 600))
        ctx.save()
        ctx.translate(bx, by + 40)
        ctx.scale(0.34, 0.34)
        ctx.translate(-800, -1500)
        C.gus_head_only(ctx, HX, HY, HS, face=0.25, lid=1.0, mouth="smile", zzz=1.0)
        R.blanket(ctx, 1560, T)
        R.net(ctx, drop=1.0, T=T)
        R.zapper(ctx, x=1330, y=1450, on=1.0, T=T)
        ctx.restore()
        R.tiny_mosquito(ctx, bx + 250, by - 150, 0.8, T)
        ctx.arc(bx + 265, by - 150, 60, 0, TAU)
        ctx.move_to(bx + 225, by - 190)
        ctx.line_to(bx + 305, by - 110)
        ctx.set_source_rgb(*R.RED)
        ctx.set_line_width(12)
        ctx.stroke()
        ctx.restore()
    chapter(ctx, "THE MASTER PLAN", t, dur=1.6)


def build_card(ctx, label, lt):
    pop_text(ctx, label, W / 2, 330, 120, lt, color=hexc("ffd23f"), dur=1.0)


def shot_F2(ctx, t):         # 18.8-20.2  + NET: it drops over the bed
    T = 18.8 + t
    cam(ctx, 800, 1480, k(t, 0, 1.4, 0.88, 0.94))
    drop = ease_out(prog(T, 18.95, 19.45))
    sit = dict(face=0.1, look=(0.0, -0.9), lid=0.3, brow=-0.3, mouth="grin", bump=1.0, la=(-230, -760),
               ra=(230, -760))
    scene(ctx, T, light=LAMP, lamp_on=1.0, sit=sit, net_kw=dict(drop=drop, sway=1 - drop))
    if T > 19.4:
        build_card(ctx, "+ NET", T - 19.45)


def shot_F3(ctx, t):         # 20.2-21.4  + ZAPPER: click, blue glow
    T = 20.2 + t
    cam(ctx, 1100, 1460, k(t, 0, 1.2, 1.1, 1.2))
    on = clamp((T - 20.55) / 0.08) * (0.85 + 0.15 * (int(T * 15) % 2))
    sit = dict(face=0.5, look=(0.9, 0.0), lid=0.3, brow=-0.2, mouth="grin", bump=1.0, la=(-200, -420),
               ra=(260, -560), hr="thumb")
    scene(ctx, T, light=LAMP, lamp_on=1.0, sit=sit, net_kw=dict(drop=1.0),
          zap_kw=dict(x=1330, y=1450, on=on))
    if T > 20.55:
        build_card(ctx, "+ ZAPPER", T - 20.6)


def shot_F4(ctx, t):         # 21.4-22.6  ZIIIP. sealed in. thumbs up.
    T = 21.4 + t
    cam(ctx, 900, 1520, k(t, 0, 1.2, 1.3, 1.4))
    zy = lerp(2150, R.zip_line()[0][1] + 10, ease_io(prog(T, 21.5, 22.0)))
    zipping = T < 22.1
    sit = dict(face=0.5, look=(0.8, 0.6) if zipping else (0.2, 0.0), lid=0.25, brow=-0.3, mouth="grin", bump=1.0,
               la=(-200, -420) if zipping else (-230, -640),
               ra=((R.zip_x(zy) - SX) / SS - 30, (zy - SY) / SS) if zipping else (230, -420),
               hl="mitt" if zipping else "thumb", sparkle=0 if zipping else 1)
    scene(ctx, T, light=LAMP, lamp_on=1.0, sit=sit, net_kw=dict(drop=1.0, zip_y=zy),
          zap_kw=dict(x=1330, y=1450, on=1.0))
    if T > 21.55:
        build_card(ctx, "ZIIIP!", T - 21.55)


def shot_F5(ctx, t):         # 22.6-24.2  it can't get in. BONK. BONK. BONK.
    T = 22.6 + t
    cam(ctx, 900, 1420, k(t, 0, 1.6, 1.15, 1.25))
    hits = (23.0, 23.45, 23.85)
    x0 = 1240
    off = 0.0
    for h in hits:
        if T >= h - 0.2:
            u = (T - (h - 0.2)) / 0.45
            off = (1 - abs(1 - 2 * clamp(u))) if u < 1 else 0
    x = x0 - off * 120
    bonked = any(h <= T < h + 0.2 for h in hits)
    gus = frame0_gus(look=(0.9, -0.3), lid=0.4, brow=-0.2, mouth="smirk", bump=1.0, eyes=1.0)

    def post(c):
        R.mosquito(c, x, 1300 + math.sin(T * 7) * 12, 1.0, flip=True, T=T, mood="angry" if not bonked else "shock",
                   look=(-0.6, 0.2), rot=0.3 if bonked else 0.0)
        if bonked:
            stars_ring(c, x + 30, 1220, T, r=70)
    scene(ctx, T, lie=gus, net_kw=dict(drop=1.0), zap_kw=dict(x=1330, y=1450, on=1.0), post=post)
    for i, h in enumerate(hits):
        pop_text(ctx, "BONK", 700 + i * 60, 500 + i * 140, 100 + i * 15, T - h, color=(1, 1, 1), dur=0.35,
                 outline=12)


def shot_F6(ctx, t):         # 24.2-26.0  peace. Zzz. the mosquito gives up and leaves
    T = 24.2 + t
    cam(ctx, 800, 1400, k(t, 0, 1.8, 0.95, 1.08))
    u = prog(T, 24.6, 25.9)
    gus = frame0_gus(look=(0, 0), lid=1.0, brow=-0.1, mouth="smile", bump=1.0, zzz=1.0, eyes=1.0)

    def post(c):
        x = lerp(1180, 1700, ease_in(u))
        R.mosquito(c, x, 1250 + u * 80, 0.9, T=T, mood="sad", look=(0.4, 0.6), rot=0.15)
    scene(ctx, T, lie=gus, net_kw=dict(drop=1.0), zap_kw=dict(x=1330, y=1450, on=1.0), post=post)
    if T > 24.9:
        pop_text(ctx, "VICTORY.", W / 2, 330, 120, T - 24.9, color=hexc("ffd23f"), dur=1.0)


# ------------------------------------------------------------------ G: the twist
def shot_G1(ctx, t):         # 26.0-27.4  ... inside the net. a mosquito. waving.
    T = 26.0 + t
    cam(ctx, 690, 1180, k(t, 0, 1.4, 1.35, 1.9, ease_in))
    gus = frame0_gus(look=(0, 0), lid=1.0, brow=-0.1, mouth="smile", bump=1.0, zzz=1.0, eyes=1.0)

    def after(c):        # it is INSIDE (drawn behind the mesh)
        R.mosquito(c, 640 + math.sin(T * 3) * 10, 1120 + math.sin(T * 5) * 8, 0.75, T=T, mood="evil", wave=1.0,
                   look=(0.4, 0.4))
    scene(ctx, T, lie=gus, net_kw=dict(drop=1.0), zap_kw=dict(x=1330, y=1450, on=1.0))
    # re-draw the inside mosquito *under* a fresh net pass so it reads as inside
    if T > 26.5:
        pop_text(ctx, "hi.", W / 2 - 160, 520, 110, T - 26.6, color=(1, 1, 1), dur=0.8, outline=12)
    _inside_overlay(ctx, T, after)


def _inside_overlay(ctx, T, draw):
    """Draw something lit, then the net mesh over it (so it is clearly behind the net)."""
    draw(ctx)
    R.net(ctx, drop=1.0, T=T, alpha=0.5)


def shot_G2(ctx, t):         # 27.4-28.8  it flies to the zipper ... and UNZIPS it. his eyes snap open.
    T = 27.4 + t
    cam(ctx, 800, 1450, k(t, 0, 1.4, 1.15, 1.25))
    pull = ease_io(prog(T, 27.8, 28.4))
    z0 = R.zip_line()[0][1]
    zy = lerp(z0 + 20, 2150, pull)
    awake = T > 28.35
    gus = frame0_gus(look=(0.0, 0.7) if awake else (0, 0), lid=0.0 if awake else 1.0, eyes=1.3 if awake else 1.0,
                     brow=0.6 if awake else -0.1, mouth="O" if awake else "smile", bump=1.0,
                     zzz=0.0 if awake else 1.0)
    fly = ease_out(prog(T, 27.45, 27.8))

    def draw(c):
        R.mosquito(c, lerp(640, R.zip_x(zy) - 90, fly), lerp(1120, zy - 60, fly) if T < 27.8 else zy - 60, 0.75, T=T,
                   mood="evil", look=(0.3, 0.8), legs_up=0.6 if T > 27.8 else 0)
    scene(ctx, T, lie=gus, net_kw=dict(drop=1.0, zip_y=zy, open_=pull * 0.9),
          zap_kw=dict(x=1330, y=1450, on=1.0))
    _inside_overlay(ctx, T, draw)
    if T > 27.85:
        pop_text(ctx, "zzzzip", W / 2 + 120, 1650, 100, T - 27.85, color=(1, 1, 1), dur=0.6, outline=12)


def shot_G3(ctx, t):         # 28.8-30.4  THE SWARM pours in. he screams.
    T = 28.8 + t
    cam(ctx, 800, 1420, k(t, 0, 1.6, 1.0, 1.1), shake=10)
    gus = frame0_gus(look=(0.0, 0.4), lid=0.0, eyes=1.35, brow=0.7, mouth="scream", hair_up=1.0, bump=1.0)
    u = prog(T, 28.85, 29.9)

    def post(c):
        R.swarm(c, 46, 800, 1350, 420, 520, T, s=0.55, seed=1, pour=(R.zip_x(1850), 1850, u))
    scene(ctx, T, lie=gus, net_kw=dict(drop=1.0, open_=0.9, zip_y=2150), zap_kw=dict(x=1330, y=1450, on=1.0),
          post=post)
    pop_text(ctx, "BZZZZZZZ", W / 2, 330, 140, T - 29.0, color=hexc("ff5a4a"), dur=1.3)


def shot_G4(ctx, t):         # 30.4-31.8  chaos: flailing, the net comes down
    T = 30.4 + t
    cam(ctx, 820, 1450, 0.95, shake=16, rot=math.sin(T * 9) * 0.03)
    fl = math.sin(T * 26)
    slump = ease_in(prog(T, 30.6, 31.4))
    kw = dict(face=0.3 * fl, look=(fl, -0.5), lid=0.0, eyes=1.3, brow=0.7, mouth="scream", hair_up=1.0, bump=1.0,
              la=(-260, -760 + fl * 200), ra=(260, -760 - fl * 200), hl="spread", hr="spread", lf=(-80, 0),
              rf=(80, -40 * fl))

    def post(c):
        R.swarm(c, 46, 820, 1350, 520, 600, T, s=0.55, seed=2)
    scene(ctx, T, stand=(kw, (800 + fl * 30, 1880, SS)), net_kw=dict(drop=1.0, open_=0.9, zip_y=2150, sway=3.0,
                                                                     slump=slump),
          zap_kw=dict(x=1330, y=1450, on=1.0), post=post)


def shot_G5(ctx, t):         # 31.8-33.4  tangled, he stumbles into the zapper. ZAP.
    T = 31.8 + t
    zap = T > 32.3
    cam(ctx, 1150, 1500, k(t, 0, 1.6, 1.15, 1.3), shake=22 if 32.3 < T < 32.7 else 0)
    stumble = ease_in(prog(T, 31.85, 32.3))
    x = lerp(860, 1150, stumble)
    fry = zap and int(T * 24) % 2 == 0 and T < 32.7
    kw = dict(face=0.6, look=(0.0, 0.0), lid=0.0 if not zap else 0.3, eyes=1.2, brow=0.6,
              mouth="scream" if not zap else "O", hair_up=1.0, bump=1.0, lean=0.2 * stumble,
              pale=1.0 if zap else 0.0, pale_col=(0.32, 0.3, 0.3), la=(-220, -700), ra=(260, -720),
              hl="spread", hr="spread", lf=(-70, 0), rf=(70, 0))

    def after(c):        # tangled in the net
        for j in range(5):
            stroke_path(c, [(x - 220, 2250 - 300 - j * 160), (x + 40, 2250 - 400 - j * 120),
                            (x + 220, 2250 - 250 - j * 150)], 6, (0.95, 0.96, 1.0, 0.7), amp=1.0, seed=640 + j)

    def post(c):
        R.swarm(c, 24, 1100, 1300, 450, 450, T, s=0.5, seed=3)
        if zap and T < 33.0:
            for j in range(4):
                ph = (T * 1.3 + j / 4) % 1
                c.arc(x + snoise(j, 3) * 80, 2250 - 1000 - ph * 300, 40 + ph * 60, 0, TAU)
                c.set_source_rgba(0.3, 0.3, 0.32, 0.6 * (1 - ph))
                c.fill()
    scene(ctx, T, light=NIGHT, stand=(kw, (x, 2250, SS)), zap_kw=dict(x=1330, y=1450, on=1.0, zap=1.0 if zap and T < 32.8 else 0.0),
          after=after, post=post)
    if fry:
        white_flash(ctx, 0.55, (0.6, 0.8, 1.0))
    if zap:
        pop_text(ctx, "ZAP!", W / 2, 360, 170, T - 32.3, color=hexc("8fc0ff"), dur=0.8)


# ------------------------------------------------------------------ H: the morning after
def shot_H1(ctx, t):         # 33.4-34.8  MORNING. 7:00. the alarm.
    T = 33.4 + t
    cam(ctx, 470, 1300, k(t, 0, 1.4, 1.15, 1.3), shake=4 if T < 34.3 else 0)
    ring = 1.0 if T < 34.3 else 0.0

    def post(c):
        if T > 34.25:
            C.hand(c, (330, lerp(1300, 1530, ease_in(prog(T, 34.25, 34.35)))), "mitt", 650)
    gus = frame0_gus(look=(0, 0), lid=1.0, eyes=1.0, brow=0.4, mouth="O", bites=HI_BITES, bump=1.0, hair_up=0.6,
                     pupil=1.0)
    scene(ctx, T, light=DAY, day=1.0, clock_txt="7:00", alarm=ring, post=post, lie=gus)
    if T > 34.3:
        pop_text(ctx, "SLAM", W / 2 - 160, 1150, 120, T - 34.3, color=(1, 1, 1), dur=0.5, outline=12)


def bitten(**kw):
    p = dict(face=0.0, look=(0.0, 0.0), lid=0.55, eyes=1.0, brow=0.45, mouth="flat", hair_up=0.6, bump=1.0,
             bites=HI_BITES, la=(-220, -420), ra=(220, -420))
    p.update(kw)
    return p


def shot_H2(ctx, t):         # 34.8-36.4  he sits up. his face. the bites spell "HI".
    T = 34.8 + t
    cam(ctx, 800, SHY + 20, k(t, 0, 1.6, 1.35, 2.1, ease_in))
    scene(ctx, T, light=DAY, day=1.0, clock_txt="7:01", sit=bitten())
    if T > 35.75:
        pop_text(ctx, "\"HI\"", W / 2 + 330, 700, 110, T - 35.75, color=hexc("ff8a7a"), dur=0.65, outline=12, rot=0.1)


def shot_H3(ctx, t):         # 36.4-38.0  on the pillow: the fat mosquito, asleep. he raises the swatter.
    T = 36.4 + t
    cam(ctx, 900, 1340, k(t, 0, 1.6, 1.25, 1.35))
    raise_ = ease_io(prog(T, 36.9, 37.6))
    kw = bitten(face=0.5, look=(0.8, 0.9), lid=0.45, brow=-0.4, mouth="smirk", ra=(230, lerp(-420, -980, raise_)),
                hr="mitt")
    hand = (SX + 230 * SS, SY - lerp(420, 980, raise_) * SS)

    def after(c):
        R.mosquito(c, 1010, 1440 + math.sin(T * 3) * 5, 0.8, T=T, mood="sleep", full=1.0, wings=False, rot=0.1)
        text(c, "z", 1080 + (T * 60) % 40, 1300 - (T * 80) % 60, 40, (1, 1, 1), outline=6, seed=3)
        if raise_ > 0:
            R.swatter(c, hand[0] + 10, hand[1] + 30, 0.8, rot=lerp(0.2, -0.25, raise_))
            C.hand(c, hand, "mitt", 660)
    scene(ctx, T, light=DAY, day=1.0, clock_txt="7:02", sit=kw, after=after)


def shot_H4(ctx, t):         # 38.0-39.6  SWING -- it floats up -- THWACK. right on his own bump.
    T = 38.0 + t
    hit = T > 38.4
    cam(ctx, 860, 1300, k(t, 0, 1.6, 1.35, 1.45), shake=22 if 38.4 < T < 38.7 else 0)
    rot = lerp(-0.25, 0.55, ease_in(prog(T, 38.25, 38.4)))
    face_c = head_pt(10, -60, sit=True)
    kw = bitten(face=0.0, look=(0.0, 0.0), lid=0.0 if not hit else 0.4, eyes=1.0 if not hit else 1.2,
                brow=-0.4 if not hit else 0.6, mouth="smirk" if not hit else "O", ra=(200, -900), hr="mitt",
                pupil=1.0 if not hit else 0.5)
    lift = ease_out(prog(T, 38.75, 39.0))

    def after(c):
        u = prog(T, 38.3, 39.5)
        R.mosquito(c, 1010 + u * 260, 1440 - ease_out(u) * 520, 0.8, T=T, mood="happy" if u > 0 else "sleep",
                   full=1.0, wings=u > 0, wave=1.0 if u > 0.4 else 0.0, rot=0.1)

    def post(c):
        if hit:
            r = 0.55
            hx = face_c[0] - 375 * 0.8 * math.sin(r) * (1 - lift) + 300 * lift
            hy = face_c[1] + 375 * 0.8 * math.cos(r) - 600 * lift
            if lift < 1:
                R.swatter(c, hx, hy, 0.8, rot=r)
            if lift > 0:
                c.save()
                c.translate(face_c[0], face_c[1])
                c.rotate(r)
                for i in range(-3, 4):
                    c.move_to(i * 22, -70)
                    c.line_to(i * 22, 70)
                    c.move_to(-66, i * 22)
                    c.line_to(66, i * 22)
                c.set_source_rgba(0.85, 0.15, 0.2, 0.55 * lift)
                c.set_line_width(6)
                c.stroke()
                c.restore()
                stars_ring(c, face_c[0], face_c[1] - 200, T, r=140)
        else:
            sx, sy = SX + 200 * SS, SY - 900 * SS
            R.swatter(c, sx + 10, sy + 30, 0.8, rot=rot)
    scene(ctx, T, light=DAY, day=1.0, clock_txt="7:02", sit=kw, after=after, post=post)
    if hit:
        white_flash(ctx, 0.8 * (1 - prog(T, 38.4, 38.55)))
        pop_text(ctx, "THWACK!", W / 2, 330, 140, T - 38.42, color=hexc("ff5a4a"), dur=0.6)


def shot_H5(ctx, t):         # 39.6-41.2  crying zoom
    T = 39.6 + t
    cam(ctx, 800, SHY - 10, k(t, 0, 1.6, 1.8, 2.6, ease_in))
    kw = bitten(look=(0.0, -0.3), lid=0.55, brow=0.7, mouth="wobble")
    scene(ctx, T, light=DAY, day=1.0, clock_txt="7:03", sit=kw)
    for i, sx in enumerate((-56, 52)):        # streams of tears
        for j in range(6):
            ph = (T * 2.2 + j / 6) % 1
            tx, ty = head_pt(sx + (-1 if i == 0 else 1) * 20 * ph, -10 + ph * 200, sit=True)
            shape(ctx, [(tx, ty - 14), (tx + 9, ty), (tx, ty + 8), (tx - 9, ty)], C.SWEAT, lw=2.5, amp=0.3,
                  seed=770 + j)
    # the grid imprint is still there
    fc = head_pt(10, -60, sit=True)
    ctx.save()
    ctx.translate(*fc)
    ctx.rotate(0.55)
    for i in range(-3, 4):
        ctx.move_to(i * 22, -70)
        ctx.line_to(i * 22, 70)
        ctx.move_to(-66, i * 22)
        ctx.line_to(66, i * 22)
    ctx.set_source_rgba(0.85, 0.15, 0.2, 0.5)
    ctx.set_line_width(6)
    ctx.stroke()
    ctx.restore()


CLOCK_ROLL = ["7:03", "9:15", "11:40", "1:20", "4:05", "6:30", "8:45", "10:10", "11:55", "1:30", "2:40", "2:59",
              "3:00"]


def shot_H6(ctx, t):         # 41.2-45.0  the day flies by ... night ... 3:00 AM. it's back. (= frame 0)
    T = 41.2 + t
    u = ease_io(prog(T, 41.2, 43.4))
    cx, cy, z = F0_CAM
    cam(ctx, lerp(HX + 20, cx, u), lerp(HY - 20, cy, u), lerp(2.0, z, u))
    dl = ease_io(prog(T, 41.3, 43.1))
    day = 1 - dl
    ci = min(len(CLOCK_ROLL) - 1, int(prog(T, 41.3, 43.2) * (len(CLOCK_ROLL) - 1) + 0.0001))
    heal = prog(T, 41.3, 43.0)
    bites = HI_BITES[: int(round(len(HI_BITES) * (1 - heal)))]
    settle = prog(T, 42.6, 43.2)
    gus = frame0_gus(lid=lerp(0.55, 0.0, settle), eyes=lerp(1.0, 1.12, settle), brow=lerp(0.7, 0.35, settle),
                     look=(0.85 * settle, -0.1 * settle), mouth="wobble" if settle < 0.5 else "flat", bites=bites,
                     bump=1 - heal)
    back = prog(T, 42.4, 43.4)

    def post(c):
        x, y, fl = ear_orbit(T)
        if back < 1:      # flies back in through the window to its spot by his ear
            sx, sy = 1300, 700
            x, y = lerp(sx, x, ease_out(back)), lerp(sy, y, ease_out(back))
        if back > 0:
            R.mosquito(c, x, y, 1.2, flip=fl, T=T, mood="smug", look=(-0.6 if fl else 0.6, 0.3))
            if back >= 1:
                R.bzz(c, x - (0 if fl else 40), y - 90, 1.1, T, txt="bzz")
    scene(ctx, T, light=(dl, 0.0), day=day, clock_txt=CLOCK_ROLL[ci], lie=gus, post=post)


SHOTS = [
    (0.0, 2.0, shot_A), (2.0, 3.2, shot_B), (3.2, 4.4, shot_C), (4.4, 6.0, shot_D1), (6.0, 7.2, shot_D2),
    (7.2, 8.6, shot_D3), (8.6, 9.8, shot_D4), (9.8, 11.4, shot_E1), (11.4, 12.8, shot_E2), (12.8, 14.2, shot_E3),
    (14.2, 15.6, shot_E4), (15.6, 17.2, shot_E5), (17.2, 18.8, shot_F1), (18.8, 20.2, shot_F2),
    (20.2, 21.4, shot_F3), (21.4, 22.6, shot_F4), (22.6, 24.2, shot_F5), (24.2, 26.0, shot_F6),
    (26.0, 27.4, shot_G1), (27.4, 28.8, shot_G2), (28.8, 30.4, shot_G3), (30.4, 31.8, shot_G4),
    (31.8, 33.4, shot_G5), (33.4, 34.8, shot_H1), (34.8, 36.4, shot_H2), (36.4, 38.0, shot_H3),
    (38.0, 39.6, shot_H4), (39.6, 41.2, shot_H5), (41.2, DURATION + 1, shot_H6),
]
WHIPS = {9.8, 17.2, 33.4}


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
