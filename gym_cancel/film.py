"""HE TRIED TO CANCEL HIS GYM MEMBERSHIP -- Awkward Cartoon Universe. No dialogue: visual comedy + SFX.

Free Pizza pacing: ~1.4 s shots, push-ins, numbered attempt cards, win -> twist -> payback -> crying zoom.
The last frame (Gus on the couch, belly out, phone: IRONPUMP GYM -$60) equals frame 0, so it loops.
render_frame(n) -> cairo.ImageSurface (1080x1920).
"""
import math
import cairo

from toon import (W, H, FPS, INK, STATE, set_frame, hexc, snoise, noise, clamp, lerp, prog, ease_io, ease_out,
                  ease_in, ease_back, k, track, shape, stroke_path, ellipse_pts, rect_pts, text, noodle, bend)
import cast as C
import gym as G
from fx import (BOUNDS, cam, pop_text, chapter, radial_burst, confetti, whip, finishing, stars_ring, white_flash,
                thought_bubble, per, TAU)

DURATION = 45.0
HOME_B = (0, 0, G.HOME_W, G.HOME_H)
GYM_B = (0, G.GYM_Y0, 1400, G.GYM_Y0 + G.GYM_H)
TANK = hexc("ece6d6")
COUCH = dict(tank=TANK, belly=1.0, badge=False, legs=False)
CLERK = dict(jacket=hexc("2f6fd0"), jacket_dk=hexc("214f99"), stripes=True, whistle=True, tag="STAFF")
GX, GY, GS = G.GUS_HOME
F0_CAM = (690, 1740, 0.92)


def set_home():
    BOUNDS[0] = HOME_B


def set_gym():
    BOUNDS[0] = GYM_B


# ------------------------------------------------------------------ home
def notif_card(ctx, x, y, s=1.0, a=1.0):
    """Big readable notification toast (world space, next to the phone)."""
    if a <= 0:
        return
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(s * a, s * a)
    shape(ctx, rect_pts(-250, -95, 500, 190, 30), (1, 1, 1), lw=C.LW + 1, amp=0.4, seed=700)
    shape(ctx, rect_pts(-230, -70, 70, 70, 14), G.ORANGE, lw=4, amp=0.3, seed=701)
    text(ctx, "IP", -195, -35, 36, (1, 1, 1), seed=702)
    text(ctx, "IRONPUMP GYM", 40, -38, 40, INK, outline=0, seed=703)
    text(ctx, "-$60.00", 0, 48, 84, G.RED, outline=6, seed=704)
    ctx.restore()


def couch_gus(T, **kw):
    chew = math.sin(per(T, 15))
    p = dict(COUCH, face=0.3, look=(0.55, -0.7), lid=0.35, brow=0.3, mouth="frown", ra=(230, -720),
             la=(-200, lerp(-330, -620, max(0, chew))), hl="mitt")
    p.update(kw)
    return p


def home_scene(ctx, T, gus=None, phone=None, notif=0.0, after=None, chips=1.0):
    set_home()
    G.blit(ctx, G.home())
    if gus is not None:
        C.gus(ctx, GX, GY, GS, **gus)
        if phone:
            hx, hy = GX + gus["ra"][0] * GS, GY + gus["ra"][1] * GS
            C.phone(ctx, hx + 10, hy - 140, 0.56, rot=0.08, screen=phone)
            C.hand(ctx, (hx, hy), "mitt", 77, color=C.SKIN)
    G.couch_front(ctx)
    G.coffee_table(ctx, chips, T)
    if notif > 0:
        notif_card(ctx, GX + 340, GY - 1250, 1.1, ease_back(clamp(notif)))
    if after:
        after(ctx)
    G.tv_glow(ctx, T)


def phone_cu(ctx, T, screen, s=3.3, rot=0.04, thumb=None, home=True):
    ctx.save()
    if home:
        set_home()
        ctx.translate(-500, -1500)
        ctx.scale(1.6, 1.6)
        G.blit(ctx, G.home())
    else:
        ctx.translate(-200, -2600)
        ctx.scale(1.4, 1.4)
        G.blit(ctx, G.gym())
    ctx.restore()
    ctx.set_source_rgba(0.05, 0.05, 0.1, 0.5)
    ctx.paint()
    C.phone(ctx, W / 2, H / 2 + 60, s, rot=rot, screen=screen)
    if thumb:
        tx, ty, press = thumb
        noodle(ctx, [(W + 200, H + 200), (tx + 260, ty + 360), (tx + 40, ty + 30)], 110, C.SKIN, ink=C.LW, seed=420)
        shape(ctx, ellipse_pts(tx, ty + 8 * press, 70, 52, 14), C.SKIN, lw=C.LW, amp=0.4, seed=421)
        shape(ctx, ellipse_pts(tx - 30, ty - 6 + 8 * press, 30, 22, 10), hexc("f6e3d0"), lw=3, amp=0.3, seed=422)


# ------------------------------------------------------------------ gym
def gym_scene(ctx, T, gus=None, gus_xy=None, clerk=None, sway=0.0, rope_on=True, before=None, after=None,
              equipment=True, tread_speed=0.0):
    set_gym()
    G.blit(ctx, G.gym())
    if equipment:
        G.treadmill(ctx, 270, G.FLOOR_Y + 10, 1.0, T, tread_speed)
        G.rack(ctx, 1120, G.FLOOR_Y + 10)
    G.mat(ctx)
    if clerk is not None:
        bx, by, bs = G.CLERK
        C.boss(ctx, bx, by, bs, **dict(CLERK, **clerk))
        G.desk(ctx)
        G.shaker(ctx, 1290, G.PLAT_Y - 330, 0.7)
    if before:
        before(ctx)
    if rope_on:
        G.rope(ctx, T, sway)
    if gus is not None:
        gx, gy, gs = gus_xy
        C.gus(ctx, gx, gy, gs, **gus)
    if after:
        after(ctx)


def gymg(**kw):
    d = dict(tank=TANK, belly=1.0, badge=False)
    d.update(kw)
    return d


ROPE_DX = 170       # Gus hangs to the LEFT of the rope so his arms never cross his face


def rope_pose(**kw):
    d = dict(la=(ROPE_DX - 10, -640), ra=(ROPE_DX, -1150), hl="mitt", hr="mitt", lf=(-30, -40), rf=(30, 0),
             look=(0.6, -0.9))
    d.update(kw)
    return d


def week_card(ctx, label, lt, dur=1.2):
    """Calendar page flipping in the corner: WEEK n."""
    if lt < 0 or lt > dur:
        return
    sc = max(0.01, ease_back(clamp(lt / 0.2)))
    ctx.save()
    ctx.identity_matrix()
    ctx.translate(W / 2, 300)
    ctx.scale(sc, sc)
    ctx.rotate(-0.05)
    shape(ctx, rect_pts(-230, -130, 460, 260, 18), G.CREAM, lw=8, amp=0.6, seed=710)
    shape(ctx, rect_pts(-230, -130, 460, 80, 18), G.RED, lw=8, amp=0.6, seed=711)
    for x in (-120, 0, 120):
        stroke_path(ctx, [(x, -150), (x, -110)], 14, amp=0.3, seed=712)
    text(ctx, "TRAINING", 0, -88, 44, (1, 1, 1), outline=5, seed=713)
    text(ctx, label, 0, 40, 100, INK, outline=0, seed=714)
    ctx.restore()


def hand_mirror(ctx, x, y, s=1.0, rot=0.0, gus_kw=None):
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(rot)
    ctx.scale(s, s)
    shape(ctx, rect_pts(-22, 120, 44, 200, 12), hexc("e2508f"), lw=C.LW, amp=0.3, seed=720)
    shape(ctx, ellipse_pts(0, 0, 160, 170, 20), hexc("e2508f"), lw=C.LW, amp=0.3, seed=721)
    ctx.save()
    ctx.arc(0, 0, 132, 0, TAU)
    ctx.clip()
    ctx.set_source_rgb(*hexc("cfe3ee"))
    ctx.paint()
    if gus_kw:
        C.gus_head_only(ctx, 0, 40, 0.75, flip=True, **gus_kw)
    stroke_path(ctx, [(-90, -60), (-40, -110)], 10, (1, 1, 1, 0.6), amp=0.3, seed=722)
    ctx.restore()
    ctx.restore()


# ------------------------------------------------------------------ shots
def shot_A(ctx, t):          # 0.0-2.0  hook: couch, belly, phone: IRONPUMP GYM -$60 (loop point)
    T = t
    cx, cy, z = F0_CAM
    cam(ctx, cx, cy, k(t, 0, 2.0, z, z + 0.03), bounds=HOME_B)
    home_scene(ctx, T, couch_gus(T), phone=G.screen_notif, notif=1.0)


def shot_B(ctx, t):          # 2.0-3.2  phone CU: -$60.00, visits this year: 0
    T = 2.0 + t
    phone_cu(ctx, T, G.screen_notif, s=lerp(3.0, 3.4, ease_out(prog(T, 2.0, 2.4))), rot=0.04 * math.sin(T * 9))
    if T > 2.55:
        ctx.save()
        ctx.translate(W / 2 + 10, H / 2 + 60 + 52 * 3.4)
        r = 120 * ease_back(clamp((T - 2.55) / 0.2))
        ctx.scale(1, 0.55)
        ctx.arc(0, 0, r * 1.6, 0, TAU)
        ctx.restore()
        ctx.set_source_rgb(*G.RED)
        ctx.set_line_width(10)
        ctx.stroke()


def shot_C(ctx, t):          # 3.2-4.4  push in: chip falls out of his mouth ... eye twitch ... determined
    T = 3.2 + t
    cam(ctx, GX + 20, GY - 840 * GS, k(t, 0, 1.2, 1.7, 2.05), bounds=HOME_B)
    det = T > 3.95
    twitch = 3.6 < T < 3.95 and int(T * 20) % 2
    kw = couch_gus(T, look=(0.3, 0.5) if not det else (0.0, 0.0), lid=0.75 if twitch else (0.5 if det else 0.2),
                   brow=-0.3 if det else 0.4, mouth="teeth" if det else "O", open_=0.5, ra=(230, -560),
                   la=(-200, -330), ear_steam=1.0 if det else 0.0)
    home_scene(ctx, T, kw, phone=G.screen_notif)
    if T < 3.9:      # the chip falls
        u = prog(T, 3.25, 3.85)
        cx_, cy_ = GX - 10, GY - 720 * GS + u * u * 600
        shape(ctx, ellipse_pts(cx_, cy_, 26, 16, 8, rot=T * 9), hexc("f2c14e"), lw=3, amp=0.4, seed=730)


def shot_D1(ctx, t):         # 4.4-6.0  ATTEMPT #1: the app. where is cancel? ... there. (tiny)
    T = 4.4 + t
    hl = prog(T, 5.2, 5.4)
    tx = lerp(700, 540 + 56 * 3.3, ease_io(prog(T, 4.6, 5.5)))
    ty = lerp(1500, H / 2 + 60 + 158 * 3.3, ease_io(prog(T, 4.6, 5.5)))
    press = 1.0 if 5.6 < T < 5.75 else 0.0
    phone_cu(ctx, T, lambda c: G.screen_app(c, hl), s=3.3, rot=0.03, thumb=(tx, ty + 40, press))
    if T > 5.2:
        lt = T - 5.2
        ctx.save()
        ctx.translate(540 + 56 * 3.3 - 160, H / 2 + 60 + 158 * 3.3 - 70)
        ctx.scale(min(1, lt / 0.15), min(1, lt / 0.15))
        stroke_path(ctx, [(-70, -70), (-10, -10)], 12, amp=0.3, seed=731)
        shape(ctx, [(-20, -30), (0, 0), (-30, -20)], INK, lw=0, amp=0, smooth=False)
        ctx.restore()
        pop_text(ctx, "tiny...", W / 2 - 250, 1760, 80, lt, color=(1, 1, 1), dur=0.7, outline=10)
    chapter(ctx, "ATTEMPT #1", t)


def shot_D2(ctx, t):         # 6.0-7.6  ARE YOU SURE? x 8
    T = 6.0 + t
    n = min(8, 1 + int((T - 6.0) / 0.17))
    phone_cu(ctx, T, lambda c: G.screen_popups(c, n, T), s=3.3, rot=0.03 + 0.01 * math.sin(T * 40),
             thumb=(540 + 20 * math.sin(T * 13), 1200 + 30 * math.sin(T * 7), 1.0 if int(T * 12) % 2 else 0.0))
    if n >= 4:
        pop_text(ctx, "TAP TAP TAP", W / 2, 300, 90, T - 6.5, color=(1, 1, 1), dur=1.0, outline=12)


def shot_D3(ctx, t):         # 7.6-8.8  "TO CANCEL, VISIT US IN PERSON :)"
    T = 7.6 + t
    phone_cu(ctx, T, G.screen_visit, s=k(t, 0, 1.2, 3.3, 3.8, ease_out), rot=0.02)
    pop_text(ctx, "IN PERSON?!", W / 2, 200, 120, T - 8.1, color=G.RED, dur=0.7)


def shot_D4(ctx, t):         # 8.8-9.8  he springs off the couch, phone flies, fists up
    T = 8.8 + t
    cam(ctx, 700, 1820, k(t, 0, 1.0, 0.95, 1.05), shake=10 if T < 9.1 else 0, bounds=HOME_B)
    up = ease_back(prog(T, 8.85, 9.15))

    def after(c):
        u = prog(T, 8.85, 9.4)
        C.phone(c, lerp(900, 1500, u), lerp(1300, 600, u) + 900 * u * u, 0.5, rot=T * 14, screen=G.screen_visit)
    set_home()
    G.blit(ctx, G.home())
    G.couch_front(ctx)
    C.gus(ctx, 700, lerp(2250, 2620, up), 0.95, **gymg(face=0.2, look=(0.2, -0.2), lid=0.5, brow=-0.35,
                                                       mouth="teeth", ra=(200, -700), la=(-200, -700),
                                                       ear_steam=1.0, squash=lerp(0.9, 1.0, up)))
    G.coffee_table(ctx, 1.0, T)
    after(ctx)
    G.tv_glow(ctx, T)


def shot_E1(ctx, t):         # 9.8-11.4  ATTEMPT #2: the gym, in person. the CANCEL sign points... up
    T = 9.8 + t
    cam(ctx, 700, 1640, k(t, 0, 1.6, 0.8, 0.86), bounds=GYM_B)
    wx = lerp(-150, 520, ease_out(prog(T, 9.85, 10.8)))
    ph = math.sin(T * 12) * (T < 10.8)
    looking = T > 10.9
    gym_scene(ctx, T, gymg(face=0.3, look=(-0.6, -0.8) if looking else (0.8, 0), lid=0.3, brow=0.0,
                           mouth="smirk" if not looking else "O", lf=(-55 + 40 * ph, 0), rf=(55 - 40 * ph, 0),
                           ra=(150, -400), la=(-150, -400)),
              gus_xy=(wx, G.FLOOR_Y + 60, 0.85))
    chapter(ctx, "ATTEMPT #2", t)


def shot_E2(ctx, t):         # 11.4-12.8  tilt up the rope ... up ... UP ... she waves from the top
    T = 11.4 + t
    u = ease_io(prog(T, 11.45, 12.45))
    cam(ctx, lerp(640, 900, u), lerp(1500, -2700, u), 0.85, bounds=GYM_B)
    gym_scene(ctx, T, clerk=dict(mouth="smile", look=(-0.6, 0.6), lid=0.5,
                                 ra=(240, -900 + 60 * math.sin(T * 14)), hr="mitt"))
    if u > 0.2 and u < 0.95:      # speed lines
        ctx.save()
        ctx.identity_matrix()
        for i in range(14):
            x = noise(i, 1) * W
            y = (noise(i, 2) * H + T * 4000) % H
            ctx.move_to(x, y)
            ctx.line_to(x, y + 200)
        ctx.set_source_rgba(1, 1, 1, 0.35)
        ctx.set_line_width(6)
        ctx.stroke()
        ctx.restore()


def shot_E3(ctx, t):         # 12.8-14.2  grab the rope. strain. 4 cm.
    T = 12.8 + t
    lift = ease_out(prog(T, 13.0, 13.9)) * 40
    cam(ctx, 640, 1500 - lift, k(t, 0, 1.4, 1.15, 1.35), shake=5 if T > 13.2 else 0, bounds=GYM_B)
    strain = prog(T, 13.0, 13.4)
    gym_scene(ctx, T, gymg(**rope_pose(face=0.2, lid=0.7, brow=-0.3, mouth="teeth", cheeks=strain,
                                         pale=0.55 * strain, pale_col=(1.0, 0.45, 0.4), sweat=1.0, shiver=strain,
                                         ear_steam=strain)),
              gus_xy=(G.ROPE_X - ROPE_DX * 0.85, G.FLOOR_Y + 40 - lift, 0.85))
    if T > 13.5:
        pop_text(ctx, "+4 cm", W / 2 + 200, 520, 80, T - 13.5, color=(1, 1, 1), dur=0.7, outline=10)


def shot_E4(ctx, t):         # 14.2-15.6  rope burn slide ... THUD on the mat
    T = 14.2 + t
    cam(ctx, 700, 2000, k(t, 0, 1.4, 1.0, 1.08), shake=18 if 14.55 < T < 14.85 else 0, bounds=GYM_B)
    fall = ease_in(prog(T, 14.25, 14.55))
    down = T > 14.55
    if not down:
        kw = gymg(**rope_pose(face=0.2, lid=0.0, eyes=1.25, brow=0.5, mouth="scream", hair_up=0.6))
        xy = (G.ROPE_X - ROPE_DX * 0.85, G.FLOOR_Y + 40 - 300 * (1 - fall), 0.85)
    else:
        kw = gymg(face=0.0, look=(0.0, -0.9), lid=0.3, brow=0.3, mouth="wobble", lean=-1.5, squash=0.95,
                  la=(-160, -330), ra=(160, -330))
        xy = (980, G.FLOOR_Y + 110, 0.85)
    gym_scene(ctx, T, kw, gus_xy=xy, sway=math.sin(T * 9) * (1 - prog(T, 14.6, 15.6)))
    if not down:          # rope-burn smoke
        for j in range(4):
            ctx.arc(G.ROPE_X + snoise(j, T) * 30, G.FLOOR_Y - 1150 * 0.85 + 300 * (1 - fall) - j * 50, 30 + j * 10, 0, TAU)
            ctx.set_source_rgba(0.8, 0.8, 0.85, 0.5)
            ctx.fill()
    else:
        stars_ring(ctx, 980 - 840 * 0.85, G.FLOOR_Y + 60, T, r=100)
        pop_text(ctx, "THUD", W / 2, 360, 150, T - 14.57, color=(1, 1, 1), dur=0.6)


def shot_E5(ctx, t):         # 15.6-17.2  top: protein-shake sip ... points at NO ELEVATOR
    T = 15.6 + t
    cam(ctx, 820, -2560, k(t, 0, 1.6, 0.9, 0.96), bounds=GYM_B)
    sip = T < 16.4
    gym_scene(ctx, T, clerk=dict(mouth="smile", look=(-0.8, 0.2), lid=0.75 if sip else 0.45, brow=-0.15,
                                 la=(-60, -700) if sip else (-360, -560), hl="mitt" if sip else "point"),
              after=(lambda c: G.shaker(c, G.CLERK[0] - 60, G.PLAT_Y - 560, 0.75)) if sip else None)
    if not sip:
        pop_text(ctx, "NO ELEVATOR", W / 2, 330, 100, T - 16.5, color=G.RED, dur=0.7)


def shot_F1(ctx, t):         # 17.2-18.8  THE MASTER PLAN (flat on the mat, dreaming of muscles)
    T = 17.2 + t
    cam(ctx, 760, 1900, k(t, 0, 1.6, 1.0, 1.06), bounds=GYM_B)
    gym_scene(ctx, T, gymg(face=0.0, look=(0.0, -0.9), lid=0.4, brow=-0.2, mouth="smirk", lean=-1.5,
                           la=(-160, -330), ra=(160, -330)), gus_xy=(980, G.FLOOR_Y + 110, 0.85))
    pop = ease_back(clamp((T - 17.35) / 0.25))
    if pop > 0.01:
        bx, by = 560, 820
        ctx.save()
        ctx.identity_matrix()
        ctx.translate(bx, by)
        ctx.scale(pop, pop)
        ctx.translate(-bx, -by)
        thought_bubble(ctx, bx, by, 700, 520, 1.0, tail=(-60, 560))
        flex = math.sin(T * 10) * 30
        C.gus(ctx, bx, by + 230, 0.38, tank=(0.96, 0.96, 0.96), ripped=1.0, badge=False, mouth="grin", lid=0.4,
              la=(-260, -760 - flex), ra=(260, -760 - flex))
        stars_ring(ctx, bx, by - 120, T, r=150)
        ctx.restore()
    chapter(ctx, "THE MASTER PLAN", t, dur=1.6)


def shot_F2(ctx, t):         # 18.8-20.2  WEEK 1: treadmill ... launched into the wall
    T = 18.8 + t
    cam(ctx, 600, 1950, 0.9, bounds=GYM_B)
    fly = prog(T, 19.55, 19.9)
    spd = lerp(0.6, 2.4, prog(T, 18.8, 19.5))
    splat = T > 19.9
    if fly <= 0:
        ph = math.sin(T * (14 + 10 * spd))
        kw = gymg(belly=0.95, face=0.4, look=(0.7, 0), lid=0.2, brow=0.4, mouth="O" if T > 19.2 else "teeth",
                  sweat=1.0, lf=(-60 + 60 * ph, 0), rf=(60 - 60 * ph, -20), la=(-190, -420 + 80 * ph),
                  ra=(190, -420 - 80 * ph), lean=0.05 + 0.15 * prog(T, 19.0, 19.5))
        xy = (300, G.FLOOR_Y - 60, 0.8)
    elif not splat:
        kw = gymg(belly=0.95, face=0.4, lid=0.0, eyes=1.25, brow=0.5, mouth="scream", hair_up=1.0,
                  la=(-200, -900), ra=(200, -900), hl="spread", hr="spread", lean=-fly * 2.0)
        xy = (lerp(300, 200, fly), G.FLOOR_Y - 60 - math.sin(fly * math.pi * 0.5) * 500, 0.8 * (1 - 0.15 * fly))
    else:     # pancaked on the wall, sliding down
        slide = ease_in(prog(T, 19.95, 20.2)) * 120
        kw = gymg(belly=0.95, face=0.0, look=(0, 0), lid=0.5, eyes=1.0, brow=0.3, mouth="wobble", squash=0.92,
                  la=(-260, -900), ra=(260, -900), hl="spread", hr="spread", lf=(-150, 0), rf=(150, 0))
        xy = (200, G.FLOOR_Y - 500 + slide, 0.68)
    def cracks(c):       # impact crater on the wall, drawn behind him
        if not splat:
            return
        cx, cy = 200, G.FLOOR_Y - 500 - 330
        c.save()
        c.set_source_rgba(0, 0, 0, 0.35)
        c.arc(cx, cy, 300, 0, TAU)
        c.fill()
        c.restore()
        for j in range(11):
            a = j / 11 * TAU + 0.2
            r0, r1 = 240, 420 + 90 * ((j * 7) % 3)
            mid = (cx + math.cos(a + 0.12) * (r0 + r1) / 2, cy + math.sin(a + 0.12) * (r0 + r1) / 2)
            stroke_path(c, [(cx + math.cos(a) * r0, cy + math.sin(a) * r0), mid,
                            (cx + math.cos(a) * r1, cy + math.sin(a) * r1)], 9, (0.08, 0.08, 0.1), amp=0.4, seed=900 + j)

    gym_scene(ctx, T, kw, gus_xy=xy, tread_speed=spd, before=cracks)
    if splat:
        pop_text(ctx, "SPLAT!", W / 2 + 120, 640, 130, T - 19.9, color=G.RED, dur=0.3)
    week_card(ctx, "WEEK 1", t)


def shot_F3(ctx, t):         # 20.2-21.4  WEEK 4: tiny pink dumbbells. sweat.
    T = 20.2 + t
    cam(ctx, 1060, 1900, k(t, 0, 1.2, 1.05, 1.15), bounds=GYM_B)
    curl = (math.sin(T * 9) + 1) / 2

    def after(c):
        gx, gy, gs = 1060, G.FLOOR_Y + 40, 0.85
        for sx, hy in ((-1, lerp(-330, -640, curl)), (1, lerp(-330, -640, 1 - curl))):
            G.dumbbell(c, gx + sx * 150 * gs, gy + hy * gs, 0.45, col=hexc("ff7ac0"), seed=740 + sx)
    gym_scene(ctx, T, gymg(belly=0.6, face=0.2, look=(0, 0), lid=0.5, brow=-0.2, mouth="teeth", sweat=1.0,
                           la=(-150, lerp(-330, -640, curl)), ra=(150, lerp(-330, -640, 1 - curl))),
              gus_xy=(1060, G.FLOOR_Y + 40, 0.85), after=after, rope_on=False)
    week_card(ctx, "WEEK 4", t)


def shot_F4(ctx, t):         # 21.4-22.6  WEEK 8: jumping jacks, belly almost gone
    T = 21.4 + t
    cam(ctx, 640, 1850, k(t, 0, 1.2, 0.95, 1.02), bounds=GYM_B)
    jj = (math.sin(T * 14) + 1) / 2
    hop = abs(math.sin(T * 14)) * 40
    gym_scene(ctx, T, gymg(belly=0.2, ripped=0.35, face=0.2, look=(0.1, -0.2), lid=0.3, brow=-0.1, mouth="grin",
                           la=(lerp(-150, -270, jj), lerp(-330, -1000, jj)), ra=(lerp(150, 270, jj), lerp(-330, -1000, jj)),
                           lf=(lerp(-55, -150, jj), 0), rf=(lerp(55, 150, jj), 0), sparkle=1),
              gus_xy=(640, G.FLOOR_Y + 80 - hop, 0.85), rope_on=False)
    week_card(ctx, "WEEK 8", t)


RIPPED = dict(tank=(0.97, 0.97, 0.97), ripped=1.0, belly=0.0, badge=False)


def shot_F5(ctx, t):         # 22.6-24.2  WEEK 12: the mirror. RIPPED. *ping*
    T = 22.6 + t
    cam(ctx, 1000, 1700, k(t, 0, 1.6, 0.9, 1.0), bounds=GYM_B)
    flex = ease_back(prog(T, 22.9, 23.2))
    pose = dict(RIPPED, face=0.3, look=(0.5, -0.2), lid=0.45, brow=-0.15, mouth="grin", sparkle=1,
                la=(lerp(-150, -270, flex), lerp(-330, -770, flex)), ra=(lerp(150, 270, flex), lerp(-330, -770, flex)))

    def before(c):
        mx, my, mw, mh = G.MIRROR
        c.save()
        c.rectangle(mx, my, mw, mh)
        c.clip()
        c.push_group()
        C.gus(c, mx + mw / 2 - 20, my + mh + 240, 0.75, flip=True, **pose)
        c.pop_group_to_source()
        c.paint_with_alpha(0.75)
        c.set_source_rgba(0.6, 0.8, 0.9, 0.2)
        c.paint()
        c.restore()
    gym_scene(ctx, T, pose, gus_xy=(720, G.FLOOR_Y + 70, 0.9), before=before, rope_on=False)
    if T > 23.2:
        lt = T - 23.2
        for (x, y) in ((560, 980), (860, 1100)):
            sc = ease_back(clamp(lt / 0.15)) * (1 - clamp((lt - 0.5) / 0.3))
            if sc > 0:
                ctx.save()
                ctx.identity_matrix()
                ctx.translate(x, y)
                ctx.rotate(lt * 3)
                ctx.scale(sc, sc)
                pts = [(math.cos(j * math.pi / 4) * (60 if j % 2 == 0 else 18),
                        math.sin(j * math.pi / 4) * (60 if j % 2 == 0 else 18)) for j in range(8)]
                shape(ctx, pts, (1, 1, 1), lw=4, amp=0.2, seed=750, smooth=False)
                ctx.restore()
    week_card(ctx, "WEEK 12", t)


def shot_F6(ctx, t):         # 24.2-26.0  up the rope. one hand. the camera can barely keep up
    T = 24.2 + t
    u = ease_in(prog(T, 24.35, 25.7))
    gy = lerp(G.FLOOR_Y + 40, G.PLAT_Y + 420, u)
    cam(ctx, 760, gy - 700, k(t, 0, 1.8, 0.95, 0.85), bounds=GYM_B)
    pull = math.sin(T * 22)
    kw = dict(RIPPED, face=0.4, look=(0.6, -0.9), lid=0.35, brow=-0.2, mouth="grin", la=(-230, -760),
              ra=(ROPE_DX, -1200 + 80 * pull), hl="thumb", hr="mitt", lf=(-30, -40), rf=(30, 0), sparkle=1)
    gym_scene(ctx, T, kw, gus_xy=(G.ROPE_X - ROPE_DX * 0.85, gy, 0.85), clerk=dict(mouth="O", look=(-0.6, 0.6), lid=0.1))
    if 0.1 < u < 0.98:
        ctx.save()
        ctx.identity_matrix()
        for i in range(16):
            x = noise(i, 1) * W
            y = (noise(i, 2) * H + T * 5000) % H
            ctx.move_to(x, y)
            ctx.line_to(x, y + 240)
        ctx.set_source_rgba(1, 1, 1, 0.4)
        ctx.set_line_width(6)
        ctx.stroke()
        ctx.restore()


def shot_F7(ctx, t):         # 26.0-27.4  slaps the card down -- BAM: CANCELLED
    T = 26.0 + t
    cam(ctx, 960, G.PLAT_Y - 420, k(t, 0, 1.4, 1.7, 1.9), shake=14 if 26.55 < T < 26.8 else 0, bounds=GYM_B)
    st = T > 26.55
    up = 200 * ease_out(prog(T, 26.2, 26.4)) * (1 - ease_in(prog(T, 26.45, 26.55))) + 320 * ease_out(prog(T, 26.75, 27.0))

    def after(c):
        G.paper(c, 960, G.PLAT_Y - 420, 0.6, rot=-0.05, title="MEMBERSHIP", lines=("Gus", ("$60/month", 30, G.RED)),
                stamp_txt="CANCELLED" if st else None)
        G.stamp(c, 960, G.PLAT_Y - 420, 1.0, up=up)
    gym_scene(ctx, T, dict(RIPPED, face=0.5, look=(0.7, 0.4), lid=0.3, mouth="grin", la=(-150, -330),
                           ra=(330, -620), hr="mitt"),
              gus_xy=(740, G.PLAT_Y + 10, 0.82),
              clerk=dict(mouth="flat", look=(-0.4, 0.6), lid=0.6, ra=(-160, -560) if T > 26.2 else (200, -400),
                         hr="mitt"), after=after)
    if st:
        pop_text(ctx, "BAM!", W / 2 + 160, 330, 140, T - 26.56, color=G.RED, dur=0.6)


def shot_F8(ctx, t):         # 27.4-28.8  victory! arms up, confetti
    T = 27.4 + t
    cam(ctx, 880, G.PLAT_Y - 650, k(t, 0, 1.4, 1.0, 1.1), bounds=GYM_B)
    gym_scene(ctx, T, dict(RIPPED, face=0.2, look=(0, -0.6), lid=0.25, mouth="grin", la=(-270, -1000),
                           ra=(270, -1000), sparkle=1),
              gus_xy=(760, G.PLAT_Y + 10, 0.85), clerk=dict(mouth="flat", look=(-0.6, 0.2), lid=0.6))
    confetti(ctx, T - 27.4, 1.0, seed=2)
    pop_text(ctx, "CANCELLED!!", W / 2, 330, 120, T - 27.5, color=hexc("ffd23f"), dur=1.2)


def shot_G1(ctx, t):         # 28.8-30.4  she raises a little mirror ... he sees himself ... hearts
    T = 28.8 + t
    cam(ctx, 820, G.PLAT_Y - 800, k(t, 0, 1.6, 1.55, 1.75), bounds=GYM_B)
    m_in = ease_out(prog(T, 28.85, 29.2))
    love = T > 29.5
    me = dict(RIPPED, face=-0.2, lid=0.3, mouth="grin", sparkle=1)

    def after(c):
        hand_mirror(c, lerp(1250, 1010, m_in), G.PLAT_Y - 780, 0.85, rot=-0.15, gus_kw=me)
    gym_scene(ctx, T, dict(RIPPED, face=0.5, look=(0.9, 0.0), lid=0.0 if love else 0.3, eyes=1.15 if love else 1.0,
                           brow=0.3, mouth="grin" if love else "O", blush=1.0 if love else 0.0, sparkle=1,
                           la=(-150, -330), ra=(220, -640)),
              gus_xy=(760, G.PLAT_Y + 10, 0.85), clerk=dict(mouth="smile", look=(-0.8, 0), lid=0.6, ra=(-200, -600)),
              after=after)
    if love:
        for i in range(5):
            lt = (T - 29.5 + i * 0.18) % 0.9
            C.heart(ctx, 700 + i * 30 + math.sin(lt * 9 + i) * 30, G.PLAT_Y - 1000 - lt * 400, 0.8)


def shot_G2(ctx, t):         # 30.4-31.8  he looks down at the gym. heavenly light. then the CANCELLED paper. lip wobble.
    T = 30.4 + t
    cam(ctx, 760, G.PLAT_Y - 700, k(t, 0, 1.4, 1.6, 1.8), bounds=GYM_B)
    sad = T > 31.0
    gym_scene(ctx, T, dict(RIPPED, face=0.2, look=(0.0, 0.9) if not sad else (0.6, 0.7), lid=0.1 if not sad else 0.4,
                           brow=0.0 if not sad else 0.5, mouth="O" if not sad else "wobble", blush=0.6, sparkle=1,
                           la=(-150, -330), ra=(220, -520)),
              gus_xy=(760, G.PLAT_Y + 10, 0.85), clerk=dict(mouth="smile", look=(-0.8, 0.3), lid=0.6))
    radial_burst(ctx, 0.8 if not sad else 0.3, cx=W / 2, cy=H + 200, color=(1, 0.95, 0.6))
    if not sad:
        pop_text(ctx, "aaahh...", W / 2, 330, 100, T - 30.5, color=(1, 1, 1), dur=0.8, outline=10)


def shot_G3(ctx, t):         # 31.8-33.4  she slides a new contract: 5 YEARS. NO REFUNDS. evil smile.
    T = 31.8 + t
    cam(ctx, 1000, G.PLAT_Y - 420, k(t, 0, 1.6, 1.5, 1.7), bounds=GYM_B)
    slide = ease_out(prog(T, 31.85, 32.3))

    def after(c):
        G.paper(c, lerp(1260, 930, slide), G.PLAT_Y - 430, 0.65, rot=-0.04, title="5-YEAR PLAN",
                lines=(("$60 / month", 34, G.RED), "no refunds", "no cancelling", ("(ever)", 20, (0.6, 0.6, 0.65))))
        stroke_path(c, [(lerp(1330, 1000, slide), G.PLAT_Y - 340), (lerp(1420, 1090, slide), G.PLAT_Y - 380)], 10,
                    hexc("2a55b0"), amp=0.3, seed=760)
    gym_scene(ctx, T, dict(RIPPED, face=0.5, look=(0.6, 0.6), lid=0.2, brow=0.2, mouth="O", sparkle=1,
                           la=(-150, -330), ra=(220, -560)),
              gus_xy=(740, G.PLAT_Y + 10, 0.82),
              clerk=dict(mouth="smile", look=(-0.7, 0.3), lid=0.65, brow=-0.3, glare=0.6, la=(-260, -560)),
              after=after)
    if T > 32.6:
        lt = T - 32.6
        ctx.save()      # evil glint on her glasses
        ctx.identity_matrix()
        ctx.translate(W / 2 + 330, 520)
        ctx.rotate(lt * 4)
        sc = ease_back(clamp(lt / 0.15)) * (1 - clamp((lt - 0.4) / 0.3))
        ctx.scale(max(0.01, sc), max(0.01, sc))
        pts = [(math.cos(j * math.pi / 4) * (50 if j % 2 == 0 else 14), math.sin(j * math.pi / 4) * (50 if j % 2 == 0 else 14))
               for j in range(8)]
        shape(ctx, pts, (1, 1, 1), lw=4, amp=0.2, seed=761, smooth=False)
        ctx.restore()


def shot_G4(ctx, t):         # 33.4-34.8  he signs. happily. she stamps APPROVED.
    T = 33.4 + t
    cam(ctx, 940, G.PLAT_Y - 440, k(t, 0, 1.4, 2.2, 2.4), shake=10 if 34.2 < T < 34.4 else 0, bounds=GYM_B)
    sign = prog(T, 33.45, 34.0)
    st = T > 34.2

    def after(c):
        G.paper(c, 930, G.PLAT_Y - 430, 0.65, rot=-0.04, title="5-YEAR PLAN",
                lines=(("$60 / month", 34, G.RED), "no refunds", "no cancelling", ("(ever)", 20, (0.6, 0.6, 0.65))),
                sign=sign, stamp_txt="APPROVED" if st else None)
        px = 930 + (-110 + sign * 16 * 13) * 0.65
        py = G.PLAT_Y - 430 + 150 * 0.65
        stroke_path(c, [(px, py), (px + 60, py - 90)], 10, hexc("2a55b0"), amp=0.3, seed=762)
        C.hand(c, (px + 50, py - 70), "mitt", 763, color=C.SKIN)
    gym_scene(ctx, T, None, clerk=dict(mouth="smile", look=(-0.6, 0.6), lid=0.6, glare=0.6), after=after)
    if st:
        pop_text(ctx, "APPROVED", W / 2, 330, 120, T - 34.22, color=G.GREEN, dur=0.55)


def shot_H1(ctx, t):         # 34.8-36.2  5 YEARS LATER...
    T = 34.8 + t
    ctx.set_source_rgb(*hexc("2a2118"))
    ctx.paint()
    a = clamp((T - 34.9) / 0.25)
    ctx.save()
    ctx.push_group()
    text(ctx, "5 YEARS", W / 2, 860, 150, hexc("f2d9a6"), outline=0, rot=-0.03, wobble=1.0, seed=11)
    text(ctx, "LATER...", W / 2, 1040, 150, hexc("f2d9a6"), outline=0, rot=-0.03, wobble=1.0, seed=12)
    ctx.pop_group_to_source()
    ctx.paint_with_alpha(a)
    ctx.restore()
    # tick-tock clock hand
    ctx.arc(W / 2, 1400, 90, 0, TAU)
    ctx.set_source_rgba(0.95, 0.85, 0.65, a)
    ctx.set_line_width(8)
    ctx.stroke()
    ang = T * 12
    ctx.move_to(W / 2, 1400)
    ctx.line_to(W / 2 + math.cos(ang) * 70, 1400 + math.sin(ang) * 70)
    ctx.stroke()


def shot_H2(ctx, t):         # 36.2-38.0  the couch again. belly's back. chips. cobwebs on the gym bag.
    T = 36.2 + t
    cam(ctx, 560, 1800, k(t, 0, 1.8, 0.9, 0.98), bounds=HOME_B)
    home_scene(ctx, T, couch_gus(T, look=(0.2, -0.1), lid=0.6, brow=0.0, mouth="flat", ra=(220, -420),
                                 la=(-200, lerp(-330, -620, max(0, math.sin(T * 6))))))


def shot_H3(ctx, t):         # 38.0-39.6  BZZT. the phone: IRONPUMP GYM -$60.00
    T = 38.0 + t
    cx, cy, z = F0_CAM
    cam(ctx, cx + 60, cy - 80, k(t, 0, 1.6, 0.95, 1.0), shake=6 if 38.1 < T < 38.5 else 0, bounds=HOME_B)
    lift = ease_out(prog(T, 38.15, 38.4))
    kw = couch_gus(T, ra=(220, lerp(-420, -720, lift)), look=(0.55, -0.7) if lift > 0.5 else (0.2, -0.1),
                   lid=0.0 if T > 38.7 else 0.5, eyes=1.2 if T > 38.7 else 1.0, mouth="O")
    home_scene(ctx, T, kw, phone=G.screen_notif, notif=prog(T, 38.45, 38.7))


def shot_H4(ctx, t):         # 39.6-41.2  crying zoom
    T = 39.6 + t
    cam(ctx, GX + 20, GY - 840 * GS, k(t, 0, 1.6, 1.8, 2.6, ease_in), bounds=HOME_B)
    kw = couch_gus(T, look=(0.3, -0.2), lid=0.55, brow=0.6, mouth="wobble", la=(-200, -330))
    home_scene(ctx, T, kw, phone=G.screen_notif)
    for i, sx in enumerate((-56, 52)):        # streams of tears
        for j in range(6):
            ph = (T * 2.2 + j / 6) % 1
            tx = GX + (0.3 * 34 + sx + (-1 if i == 0 else 1) * 20 * ph) * GS
            ty = GY + (-830 + ph * 200) * GS
            shape(ctx, [(tx, ty - 14), (tx + 9, ty), (tx, ty + 8), (tx - 9, ty)], C.SWEAT, lw=2.5, amp=0.3,
                  seed=770 + j)


def shot_H5(ctx, t):         # 41.2-45.0  pull back to frame 0
    T = 41.2 + t
    u = ease_io(prog(T, 41.2, 43.4))
    cx, cy, z = F0_CAM
    cam(ctx, lerp(GX + 20, cx, u), lerp(GY - 840 * GS, cy, u), lerp(2.0, z, u), bounds=HOME_B)
    home_scene(ctx, T, couch_gus(T), phone=G.screen_notif, notif=1.0)


SHOTS = [
    (0.0, 2.0, shot_A), (2.0, 3.2, shot_B), (3.2, 4.4, shot_C), (4.4, 6.0, shot_D1), (6.0, 7.6, shot_D2),
    (7.6, 8.8, shot_D3), (8.8, 9.8, shot_D4), (9.8, 11.4, shot_E1), (11.4, 12.8, shot_E2), (12.8, 14.2, shot_E3),
    (14.2, 15.6, shot_E4), (15.6, 17.2, shot_E5), (17.2, 18.8, shot_F1), (18.8, 20.2, shot_F2),
    (20.2, 21.4, shot_F3), (21.4, 22.6, shot_F4), (22.6, 24.2, shot_F5), (24.2, 26.0, shot_F6),
    (26.0, 27.4, shot_F7), (27.4, 28.8, shot_F8), (28.8, 30.4, shot_G1), (30.4, 31.8, shot_G2),
    (31.8, 33.4, shot_G3), (33.4, 34.8, shot_G4), (34.8, 36.2, shot_H1), (36.2, 38.0, shot_H2),
    (38.0, 39.6, shot_H3), (39.6, 41.2, shot_H4), (41.2, DURATION + 1, shot_H5),
]
WHIPS = {9.8, 17.2, 34.8}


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
