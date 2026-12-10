"""DON'T TOUCH THE THERMOSTAT -- Awkward Cartoon Universe. No dialogue: visual comedy + SFX.

Paced like the posted Free Pizza short: ~1.5 s shots, push-in zooms, numbered attempt cards.
The last frame (frozen Gus at his desk next to the caged 60° thermostat) is identical to frame 0, so it loops.
render_frame(n) -> cairo.ImageSurface (1080x1920).
"""
import math
import cairo

from toon import (W, H, FPS, INK, STATE, set_frame, hexc, snoise, noise, clamp, lerp, prog, ease_io, ease_out,
                  ease_in, ease_back, k, track, shape, stroke_path, ellipse_pts, rect_pts, text, noodle, bend)
import cast as C
import office as O
import sets as S

DURATION = 45.0
COLD = (0.72, 0.86, 1.0)


# ------------------------------------------------------------------ helpers
def cam(ctx, cx, cy, z, rot=0.0, shake=0.0):
    t = STATE["t"]
    ctx.translate(W / 2 + snoise(t * 31, 1) * shake, H / 2 + snoise(t * 29, 2) * shake)
    ctx.rotate(rot)
    ctx.scale(z, z)
    ctx.translate(-cx, -cy)


def pop_text(ctx, s, x, y, size, lt, color=hexc("ffd23f"), rot=-0.08, dur=0.9, outline=14):
    """Screen-space pop-in word."""
    if lt < 0 or lt > dur:
        return
    sc = max(0.01, ease_back(clamp(lt / 0.18)) * (1 + 0.05 * math.sin(lt * 30)))
    a = 1 - clamp((lt - dur + 0.2) / 0.2)
    ctx.save()
    ctx.identity_matrix()
    ctx.translate(x, y)
    ctx.scale(sc, sc)
    ctx.push_group()
    text(ctx, s, 0, 0, size, color, outline=outline, rot=rot, wobble=1.5, seed=len(s))
    ctx.pop_group_to_source()
    ctx.paint_with_alpha(a)
    ctx.restore()


def chapter(ctx, label, lt, dur=1.7, color=hexc("ffd23f")):
    """Free-Pizza style chapter card ('ATTEMPT #1') at the top of the frame."""
    if lt < 0 or lt > dur:
        return
    sc = max(0.01, ease_back(clamp(lt / 0.22)))
    a = 1 - clamp((lt - dur + 0.25) / 0.25)
    ctx.save()
    ctx.identity_matrix()
    ctx.translate(W / 2, 250)
    ctx.scale(sc, sc)
    ctx.push_group()
    text(ctx, label, 0, 0, 104, color, outline=18, rot=-0.04, wobble=1.2, seed=len(label) + 3)
    ctx.pop_group_to_source()
    ctx.paint_with_alpha(a)
    ctx.restore()


def radial_burst(ctx, amount, cx=W / 2, cy=H / 2, color=(1, 0.85, 0.3)):
    if amount <= 0:
        return
    t = STATE["t"]
    ctx.save()
    ctx.identity_matrix()
    ctx.translate(cx, cy)
    for i in range(18):
        a = i * math.pi * 2 / 18 + t * 0.6
        ctx.move_to(math.cos(a - 0.06) * 200, math.sin(a - 0.06) * 200)
        ctx.line_to(math.cos(a) * 3000, math.sin(a) * 3000)
        ctx.line_to(math.cos(a + 0.06) * 200, math.sin(a + 0.06) * 200)
        ctx.close_path()
    ctx.set_source_rgba(*color, 0.35 * amount)
    ctx.fill()
    ctx.restore()


def flash(ctx, a, color=(1, 1, 1)):
    if a > 0:
        ctx.save()
        ctx.identity_matrix()
        ctx.set_source_rgba(*color, clamp(a))
        ctx.paint()
        ctx.restore()


def whip(ctx, lt, d=0.16, color=hexc("4fa83d")):
    """Green swipe transition (as in the posted short) during the first `d` s of a shot."""
    if lt >= d:
        return
    u = lt / d
    ctx.save()
    ctx.identity_matrix()
    x = lerp(-200, W + 1400, u)
    ctx.move_to(x - 1200, 0)
    ctx.line_to(x, 0)
    ctx.line_to(x - 400, H)
    ctx.line_to(x - 1600, H)
    ctx.close_path()
    ctx.set_source_rgb(*color)
    ctx.fill()
    for i in range(6):
        y = 200 + i * 300
        ctx.move_to(x - 300, y)
        ctx.line_to(x + 200, y)
        ctx.set_source_rgba(1, 1, 1, 0.6)
        ctx.set_line_width(10)
        ctx.stroke()
    ctx.restore()


def finishing(ctx, cold=1.0, warm=0.0):
    ctx.identity_matrix()
    S.cold_overlay(ctx, W, H, 0.6 * cold)
    S.warm_overlay(ctx, W, H, warm)
    g = cairo.RadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, H * 0.75)
    g.add_color_stop_rgba(0, 0, 0, 0, 0)
    g.add_color_stop_rgba(1, 0.05, 0.08, 0.15, 0.3)
    ctx.set_source(g)
    ctx.paint()


# ------------------------------------------------------------------ Gus poses
def gus_cold(**over):
    """The frame-0 pose: hugging himself, chattering, blue."""
    p = dict(face=0.25, look=(0.15, 0.05), lid=0.3, brow=0.28, mouth="teeth", mw=0.9, pale=0.75, pale_col=COLD,
             shiver=1.0, la=(70, -470), ra=(-95, -470), hl="mitt", hr="mitt", badge=True)
    p.update(over)
    return p


def desk_scene(ctx, T, gus_kw=None, therm_kw=None, snow_amt=1.0, boss=None, boss_front=None, gus_extra=None,
               icicle_L=1.0, gus_pos=(S.GUS_X, S.GUS_Y), gus_s=1.0, breath_on=True, pile=0.0, before_desk=None,
               after_all=None, ceiling_hole=0.0, hang=None):
    S.blit(ctx, S.wall(), 0, -1000)
    if ceiling_hole > 0:
        shape(ctx, rect_pts(540, -260, 200 * ceiling_hole, 200, 4), hexc("2b2620"), lw=C.LW, amp=0.4, seed=300)
    S.thermostat(ctx, **(therm_kw or {}))
    if hang:
        hang(ctx)
    if boss:                       # behind the partition
        boss(ctx)
    S.blit(ctx, S.partition())
    if boss_front:
        boss_front(ctx)
    if gus_kw is not None:
        gx, gy = gus_pos
        C.gus(ctx, gx, gy, gus_s, **gus_kw)
        sh = gus_kw.get("shiver", 0.0)
        if icicle_L > 0:
            nx, ny = S.gus_nose_tip(gx, gy, gus_s, gus_kw.get("face", 0.25), sh, T)
            S.icicle(ctx, nx, ny, gus_s, icicle_L)
        if breath_on:
            fx = gus_kw.get("face", 0.25) * 34
            S.breath(ctx, gx + (fx - 14) * gus_s, gy - 738 * gus_s, gus_s, T)
        S.snow_pile_on_gus(ctx, gx, gy, gus_s, pile)
        if gus_extra:
            gus_extra(ctx)
    if before_desk:
        before_desk(ctx)
    S.desk_front(ctx)
    S.snow(ctx, T, -100, -1000, 1600, 3200, n=int(140 * snow_amt), seed=1)
    if after_all:
        after_all(ctx)


def boss_rising(T, t0, x=1180, s=0.8, **kw):
    def draw(ctx):
        rise = ease_back(prog(T, t0, t0 + 0.3))
        y = S.PART_Y + 830 * s - 200 * rise + (1 - rise) * 400
        p = dict(look=(-0.7, 0.25), lid=0.3, glare=1.0, mouth="frown")
        p.update(kw)
        C.boss(ctx, x, y, s, **p)
    return draw


def boss_standing(x=1150, y=1900, s=0.9, **kw):
    def draw(ctx):
        p = dict(look=(-0.6, 0.2), lid=0.45, la=(60, -460), ra=(-60, -440))
        p.update(kw)
        C.boss(ctx, x, y, s, **p)
    return draw


# ------------------------------------------------------------------ shots
def shot_A(ctx, t):          # 0.0-2.0  hook: frozen Gus + the caged 60° thermostat (loop point)
    T = t
    cam(ctx, 620, 880, k(t, 0, 2.0, 1.25, 1.32))
    desk_scene(ctx, T, gus_cold(), dict(temp=60))


def shot_B(ctx, t):          # 2.0-3.3  push in ... eyes slide to the thermostat ... smirk
    T = 2.0 + t
    cam(ctx, 470, 1000, k(t, 0, 1.3, 1.8, 2.05))
    glance = ease_io(prog(T, 2.45, 2.6))
    smirk = T > 2.85
    desk_scene(ctx, T, gus_cold(look=(lerp(0.15, 0.85, glance), lerp(0.05, -0.6, glance)),
                                 lid=0.55 if smirk else 0.3, brow=-0.15 if smirk else 0.28,
                                 mouth="smirk" if smirk else "teeth", shiver=0.4 if smirk else 1.0), dict(temp=60))
    if smirk:
        lt = T - 2.85
        ctx.save()
        ctx.identity_matrix()
        for i in range(3):
            a = lt * 6 + i * 2.1
            r = 26 * ease_back(clamp(lt / 0.2)) * (1 - clamp((lt - 0.3) / 0.15))
            x, y = 720 + i * 50, 640 - i * 40
            ctx.move_to(x - r, y)
            ctx.line_to(x + r, y)
            ctx.move_to(x, y - r)
            ctx.line_to(x, y + r)
        ctx.set_source_rgb(1, 1, 1)
        ctx.set_line_width(7)
        ctx.stroke()
        ctx.restore()


def shot_C(ctx, t):          # 3.3-4.2  snap zoom: the thermostat, the cage, the sign
    T = 3.3 + t
    z = lerp(1.25, 1.75, ease_out(prog(T, 3.3, 3.5))) + 0.06 * t
    cam(ctx, 860, 560, z)
    desk_scene(ctx, T, None, dict(temp=60, blink=1.0 if T > 3.6 else 0.0))


RULER_BTN = (S.TH[0] - 48, S.TH[1] + 62)


def shot_D1(ctx, t):         # 4.2-5.8  ATTEMPT #1: the extendable ruler
    T = 4.2 + t
    cam(ctx, 640, 820, k(t, 0, 1.6, 0.95, 1.02))
    hand = (S.GUS_X + 190, S.GUS_Y - 900)
    ext = ease_io(prog(T, 4.5, 5.6))
    tip = (lerp(hand[0] + 60, RULER_BTN[0], ext), lerp(hand[1] - 60, RULER_BTN[1], ext))

    def extra(c):
        S.ruler(c, (hand[0] - 30, hand[1] + 30), tip)
        C.hand(c, hand, "mitt", 77, color=tuple(lerp(a, b, 0.75) for a, b in zip(C.SKIN, COLD)))
    desk_scene(ctx, T, gus_cold(look=(0.8, -0.7), lid=0.1, brow=-0.1, mouth="O", open_=0.5, shiver=0.5,
                                 ra=(190, -900), hr="mitt", face=0.4), dict(temp=60), gus_extra=extra)
    chapter(ctx, "ATTEMPT #1", t)


def shot_D2(ctx, t):         # 5.8-6.8  boop. 61°
    T = 5.8 + t
    cam(ctx, 840, 470, 2.0 + 0.1 * t)
    press = clamp((T - 6.05) / 0.06) * (1 - clamp((T - 6.3) / 0.08))
    temp = 61 if T > 6.1 else 60

    def extra(c):
        S.ruler(c, (380, 1150), (RULER_BTN[0] - 4 + 8 * press, RULER_BTN[1] + 10 * press))
    desk_scene(ctx, T, None, dict(temp=temp, up=press), after_all=extra, snow_amt=0.7)
    pop_text(ctx, "BOOP", 280, 380, 130, T - 6.1, hexc("ffffff"), dur=0.6)


def shot_D3(ctx, t):         # 6.8-7.8  the beehive rises over the partition. glare.
    T = 6.8 + t
    z = lerp(1.05, 1.5, ease_out(prog(T, 7.15, 7.35)))
    cam(ctx, lerp(820, 1040, ease_io(prog(T, 6.8, 7.3))), lerp(900, 700, ease_io(prog(T, 6.8, 7.3))), z,
        shake=8 * clamp((T - 7.15) / 0.03) * (1 - clamp((T - 7.4) / 0.2)))
    desk_scene(ctx, T, gus_cold(look=(0.8, -0.6), mouth="O", ra=(190, -900), lid=0.0, eyes=1.2, pupil=0.6),
               dict(temp=61), boss=boss_rising(T, 6.95))
    if T > 7.15:
        lt = T - 7.15
        ctx.save()
        ctx.translate(1096, 618)
        ctx.rotate(lt * 5)
        r = 46 * (1 - clamp((lt - 0.25) / 0.2))
        for i in range(8):
            a = i * math.pi / 4
            rr = r if i % 2 == 0 else r * 0.22
            (ctx.move_to if i == 0 else ctx.line_to)(math.cos(a) * rr, math.sin(a) * rr)
        ctx.close_path()
        ctx.set_source_rgb(1, 1, 1)
        ctx.fill()
        ctx.restore()


def shot_D4(ctx, t):         # 7.8-8.8  ruler behind the back, innocent whistle
    T = 7.8 + t
    cam(ctx, 470, 980, k(t, 0, 1.0, 1.55, 1.7))
    desk_scene(ctx, T, gus_cold(look=(-0.3, -0.9), lid=0.2, brow=-0.2, mouth="O", open_=0.4, sweat=1.0,
                                 la=(-150, -330), ra=(150, -330), shiver=0.4, face=0.1), dict(temp=61))
    ctx.save()
    ctx.identity_matrix()
    for i in range(2):
        lt = (T - 7.9 - i * 0.35)
        if lt > 0:
            x, y = 690 + i * 70 + lt * 60, 760 - lt * 160
            ctx.arc(x, y, 18, 0, 2 * math.pi)
            ctx.set_source_rgb(*INK)
            ctx.fill()
            ctx.rectangle(x + 12, y - 70, 8, 70)
            ctx.fill()
            ctx.move_to(x + 20, y - 70)
            ctx.line_to(x + 50, y - 50)
            ctx.set_line_width(8)
            ctx.stroke()
    ctx.restore()


def boss_arm_to(ctx, tip, press=0.0, start=(1500, 800)):
    tip = (tip[0], tip[1] + 6 * press)
    noodle(ctx, bend(start, (tip[0] + 30, tip[1] + 10), -20), 42 * 0.8, C.B_RED, ink=C.LW, seed=310)
    C.hand(ctx, tip, "point", 313, color=C.B_SKIN, toward=start)


def shot_D5(ctx, t):         # 8.8-10.0  her finger: down, down, down. 55°.
    T = 8.8 + t
    cam(ctx, 880, 480, 1.9)
    presses = [9.1, 9.35, 9.6]
    press = max(clamp((T - p) / 0.05) * (1 - clamp((T - p - 0.12) / 0.05)) for p in presses)
    temp = 61 - 2 * sum(T > p + 0.05 for p in presses)
    btn = (S.TH[0] + 48, S.TH[1] + 62)
    arrive = ease_out(prog(T, 8.8, 9.05))
    tip = (lerp(1400, btn[0] + 10, arrive), lerp(700, btn[1] - 10, arrive))
    desk_scene(ctx, T, None, dict(temp=temp, down=press), snow_amt=lerp(1.0, 1.8, prog(T, 9.1, 9.8)),
               after_all=lambda c: boss_arm_to(c, tip, press))
    pop_text(ctx, "BEEP", 250, 300, 110, T - 9.15, hexc("8fe3ff"), dur=0.35)
    pop_text(ctx, "BEEP", 330, 470, 120, T - 9.4, hexc("8fe3ff"), dur=0.35)
    pop_text(ctx, "BEEP", 410, 640, 130, T - 9.65, hexc("8fe3ff"), dur=0.35)


def shot_D6(ctx, t):         # 10.0-11.0  colder. icicle grows. sad.
    T = 10.0 + t
    cam(ctx, 450, 1000, k(t, 0, 1.0, 1.75, 2.0))
    desk_scene(ctx, T, gus_cold(pale=1.0, brow=0.4, lid=0.45, mouth="wobble", look=(0, 0.3), shiver=1.5),
               dict(temp=55), snow_amt=1.8, icicle_L=lerp(1.0, 2.0, ease_out(prog(T, 10.1, 10.6))))


GUS_STAND = (560, 1700)


def shot_E1(ctx, t):         # 11.0-12.6  ATTEMPT #2: the hair dryer
    T = 11.0 + t
    cam(ctx, 820, 760, k(t, 0, 1.6, 0.95, 1.05))
    rise = ease_out(prog(T, 11.1, 11.45))
    gx, gy = GUS_STAND[0], GUS_STAND[1] + (1 - rise) * 500
    sneak = math.sin(T * 7) * 0.5
    blow = clamp((T - 12.2) / 0.1)

    def extra(c):
        hx, hy = gx + 190 * 1.15, gy - 900 * 1.15
        S.hair_dryer(c, hx - 20, hy + 30, 0.8, rot=-1.2, blow=blow, T=T)
    desk_scene(ctx, T, gus_cold(look=(sneak, -0.3) if T < 12.0 else (0.6, -0.9), lid=0.4, brow=-0.15,
                                 mouth="smirk", ra=(190, -900), la=(-140, -400), hr="mitt", shiver=0.3, face=0.4),
               dict(temp=55), gus_pos=(gx, gy), gus_s=1.15, gus_extra=extra, snow_amt=1.6)
    chapter(ctx, "ATTEMPT #2", t)


def shot_E2(ctx, t):         # 12.6-14.2  the display climbs ... 99° ... AC: MAX
    T = 12.6 + t
    shake = 6 * clamp((T - 13.55) / 0.05)
    cam(ctx, 860, 470, 1.9 + 0.12 * t, shake=shake)
    temp = lerp(55, 99, ease_in(prog(T, 12.7, 13.45)))
    acmax = T > 13.55
    desk_scene(ctx, T, None, dict(temp=temp, mode="acmax" if acmax else ("hot" if temp > 70 else "cold"),
                                  label="AC MAX" if acmax else None, blink=1.0 if acmax else 0.0), snow_amt=1.0,
               after_all=lambda c: S.hair_dryer(c, 560, 760, 1.0, rot=-0.85, blow=1.0 - clamp((T - 13.6) / 0.1),
                                                T=T))
    if acmax:
        ctx.save()
        ctx.identity_matrix()
        ctx.set_source_rgba(1, 0.2, 0.2, 0.18 * (int(T * 8) % 2))
        ctx.paint()
        ctx.restore()
    pop_text(ctx, "UH OH", 540, 330, 150, T - 13.6, hexc("ff6b5a"), dur=0.6)


def wide_office(ctx, T, blizz=1.0, gus_kw=None, boss_kw=None):
    O.blit(ctx, O.office_wide_back())
    O.clock_hands(ctx, 1260, 260, 60, T)
    # ceiling vents, blasting
    for vx in (420, 1100):
        O.rectf(ctx, vx - 150, 40, 300, 90, hexc("d4d6da"), seed=340 + vx, r=8)
        for i in range(4):
            stroke_path(ctx, [(vx - 130, 60 + i * 18), (vx + 130, 60 + i * 18)], 4, hexc("8e9198"), amp=0.2, seed=0)
    if boss_kw is not None:
        O.rectf(ctx, 1760, 1000, 420, 40, O.DESK, seed=930)
        C.boss(ctx, 1960, 1180, 0.42, **boss_kw)
        C.mug(ctx, 1960 + 70, 1180 - 470 * 0.42 + 26, 0.3, label="", steam=1.0)
        g = cairo.RadialGradient(1870, 800, 0, 1870, 800, 600)
        g.add_color_stop_rgba(0, 1, 0.6, 0.2, 0.3)
        g.add_color_stop_rgba(1, 1, 0.6, 0.2, 0)
        ctx.set_source(g)
        ctx.rectangle(O.GLASS_X0, O.GLASS_Y0, O.GLASS_X1 - O.GLASS_X0, O.GLASS_Y1 - O.GLASS_Y0)
        ctx.fill()
    O.glass_front(ctx)
    rows = [[0, 1, 2, 3], [4, 5, 0, 1, 2], [3, None, 4]]

    def people(r):
        def draw(c, i, x, waist, s):
            who = rows[r][i] if i < len(rows[r]) else i
            if who is None:
                if gus_kw is not None:
                    C.gus(c, x, waist + 330 * s, s, **gus_kw)
                    nx, ny = S.gus_nose_tip(x, waist + 330 * s, s, gus_kw.get("face", 0.25), 1.0, T)
                    S.icicle(c, nx, ny, s, 1.6)
                return
            C.coworker(c, x + math.sin(T * 60 + i) * 3, waist, s, who, pale=0.7, eyes="wide", mouth="teeth",
                       look=(-0.5, 0), la=(70, -260), ra=(-70, -250))
        return draw

    for r in range(3):
        O.cubicle_row(ctx, r, people=people(r))
    S.blizzard(ctx, T, -200, 0, 2800, 2400, blizz)
    # flying paper
    for i in range(6):
        u = ((T * 0.9 + i * 0.37) % 1)
        C.paper_sheet(ctx, lerp(200, 2400, u), 600 + i * 230 + math.sin(T * 6 + i) * 60, 0.8, rot=T * 6 + i,
                      dino=False, seed=i)


def shot_E3(ctx, t):         # 14.2-16.2  BLIZZARD
    T = 14.2 + t
    cam(ctx, lerp(1000, 1250, t / 2.0), 1250, lerp(0.95, 0.82, ease_out(prog(T, 14.2, 14.6))), shake=10)
    wide_office(ctx, T, blizz=clamp(t / 0.3), gus_kw=gus_cold(pale=1.0, look=(0, -0.3), eyes=1.25, pupil=0.5,
                                                              lid=0.0, mouth="scream", open_=0.8, hair_up=1.0,
                                                              la=(-200, -700), ra=(200, -720), hl="spread",
                                                              hr="spread", lean=-0.15),
                boss_kw=dict(look=(-0.4, 0.2), lid=0.7, mouth="smile", la=(-150, -420), ra=(60, -470)))
    pop_text(ctx, "WHOOOSH!", 540, 520, 150, t - 0.1, hexc("ffffff"), dur=1.6)


def shot_E4(ctx, t):         # 16.2-17.4  a Gus-shaped snowdrift. blink.
    T = 16.2 + t
    cam(ctx, 430, 980, k(t, 0, 1.2, 1.6, 1.8))
    blink = 0.95 if (16.6 < T < 16.7 or 16.95 < T < 17.05) else 0.2
    desk_scene(ctx, T, gus_cold(pale=1.0, lid=blink, mouth="flat", shiver=0.15, brow=0.1, look=(0, 0)),
               dict(temp=55), snow_amt=2.0, icicle_L=2.0, pile=1.0, breath_on=False)


def shot_E5(ctx, t):         # 17.4-19.0  meanwhile: the boss, toasty, sipping coffee
    T = 17.4 + t
    cam(ctx, 700, 1250, k(t, 0, 1.6, 1.0, 1.08))
    O.blit(ctx, O.boss_office())
    sip = ease_io(prog(T, 17.8, 18.2)) * (1 - ease_io(prog(T, 18.6, 18.9)))
    C.boss(ctx, 700, 1830, 1.0, look=(0, -0.2), lid=0.9, mouth="smile", la=(-170, -330),
           ra=(lerp(170, 60, sip), lerp(-330, -700, sip)))
    C.mug(ctx, lerp(700 + 190, 700 + 70, sip), lerp(1500, 1180, sip), 1.0, label="#1 BOSS", steam=1.0)
    O.boss_desk(ctx)
    # space heater, glowing
    O.rectf(ctx, 1020, 1250, 240, 200, hexc("d9dce2"), seed=350, r=14)
    for i in range(4):
        stroke_path(ctx, [(1045, 1290 + i * 40), (1235, 1290 + i * 40)], 12, hexc("ff7a2f"), amp=0.3, seed=351 + i)
    g = cairo.RadialGradient(1140, 1350, 0, 1140, 1350, 700)
    g.add_color_stop_rgba(0, 1, 0.55, 0.15, 0.35)
    g.add_color_stop_rgba(1, 1, 0.55, 0.15, 0)
    ctx.set_source(g)
    ctx.paint()
    if T > 18.3:
        pop_text(ctx, "AHH", 300, 700, 110, T - 18.3, hexc("ffffff"), dur=0.7)


def shot_F1(ctx, t):         # 19.0-20.8  THE MASTER PLAN (thought bubble blueprint)
    T = 19.0 + t
    cam(ctx, 600, 780, k(t, 0, 1.8, 1.0, 1.06))
    desk_scene(ctx, T, gus_cold(pale=0.9, look=(0.6, -0.9), lid=0.5, brow=-0.2, mouth="smirk", shiver=0.3,
                                 la=(-150, -330), ra=(150, -330)), dict(temp=55), pile=0.6, snow_amt=1.2)
    pop = ease_back(clamp((T - 19.15) / 0.25))
    if pop > 0.01:
        ctx.save()
        S.thought_bubble(ctx, 470, 330, 560, 420, pop, tail=(-60, 420))
        ctx.translate(470, 330)
        ctx.scale(pop, pop)
        shape(ctx, rect_pts(-220, -150, 440, 300, 12), hexc("2f63b8"), lw=4, amp=0.3, seed=360)
        for i in range(1, 6):
            stroke_path(ctx, [(-220 + i * 73, -150), (-220 + i * 73, 150)], 1.5, (1, 1, 1, 0.25), amp=0, seed=0)
            stroke_path(ctx, [(-220, -150 + i * 50), (220, -150 + i * 50)], 1.5, (1, 1, 1, 0.25), amp=0, seed=0)
        stroke_path(ctx, [(-200, -110), (200, -110)], 5, (1, 1, 1), amp=0.3, seed=361)
        shape(ctx, rect_pts(60, -10, 70, 90, 8), None, lw=5, line=(1, 1, 1), amp=0.3, seed=362)
        ctx.set_dash([14, 12])
        draw_u = clamp((T - 19.4) / 0.9)
        pts = [(-150, -110), (-150, -40), (-60, -40), (-60, 20), (40, 20)]
        n = max(2, int(2 + draw_u * 3))
        stroke_path(ctx, pts[:n], 5, hexc("ffd23f"), amp=0, seed=0)
        ctx.set_dash([])
        for lx in (-110, -20):
            stroke_path(ctx, [(lx - 40, -80), (lx + 40, 60)], 4, hexc("ff5050"), amp=0, seed=0)
        if draw_u >= 1:
            text(ctx, "X", 95, 35, 70, hexc("ff5050"), outline=6, seed=363)
        ctx.restore()
    chapter(ctx, "THE MASTER PLAN", t, dur=1.8)


ROPE_X = 630
LASERS = [((0, 120), (1400, 300)), ((0, 380), (1400, 160)), ((0, 560), (1400, 610)), ((0, 250), (1400, 470))]


def hanging_gus(T, rope_y, s=0.6, **kw):
    def draw(ctx):
        S.rope(ctx, ROPE_X, -260, rope_y)
        ctx.save()
        ctx.translate(ROPE_X, rope_y)
        ctx.rotate(math.pi + 0.05 * math.sin(T * 2.5))
        p = gus_cold(pale=0.85, la=(-120, -200), ra=(120, -200), lf=(-20, 0), rf=(20, 0), hl="spread", hr="spread",
                     mouth="O", open_=0.5, shiver=0.3, look=(0, 0.6), face=0.0)
        p.update(kw)
        C.gus(ctx, 0, 0, s, **p)
        ctx.restore()
    return draw


def laser_beams(ctx, alpha=1.0):
    for p0, p1 in LASERS:
        S.laser(ctx, p0, p1, alpha)
    for p0, p1 in LASERS:      # emitters (tiny dinos with laser pointers, naturally)
        for (x, y), fl in ((p0, False), (p1, True)):
            C.dino_doodle(ctx, x + (-60 if fl else 60), y + 40, 0.3, color=hexc("c56ad8") if fl else C.DINO)


def shot_F2(ctx, t):         # 20.8-22.4  ceiling tile slides; Gus rappels down through the lasers
    T = 20.8 + t
    cam(ctx, 760, 260, 0.9)
    open_ = ease_io(prog(T, 20.85, 21.15))
    rope_y = lerp(-900, -60, ease_out(prog(T, 21.1, 22.0)))
    desk_scene(ctx, T, None, dict(temp=55), ceiling_hole=open_, snow_amt=1.0,
               hang=None)
    ctx.save()
    ctx.rectangle(-200, -260, 2000, 4000)
    ctx.clip()
    hanging_gus(T, rope_y, s=0.6, look=(0.3, 0.7))(ctx)
    ctx.restore()
    laser_beams(ctx)


def shot_F3(ctx, t):         # 22.4-23.6  contorting past a laser, inches from his nose
    T = 22.4 + t
    cam(ctx, 650, 470, k(t, 0, 1.2, 1.7, 1.9), rot=0.04)
    twist = math.sin(T * 5) * 0.08
    desk_scene(ctx, T, None, dict(temp=55), snow_amt=1.0)
    hanging_gus(T, -60, s=0.6, look=(0.9, -0.2), eyes=1.25, pupil=0.5, lid=0.0, sweat=1.0, mouth="teeth",
                head_tilt=twist, lean=twist)(ctx)
    laser_beams(ctx)


def shot_F4(ctx, t):         # 23.6-24.6  paperclip pick ... click. the cage swings open
    T = 23.6 + t
    cam(ctx, 860, 640, 2.0)
    click = T > 24.0
    desk_scene(ctx, T, None, dict(temp=55, lock=0.0 if click else 1.0,
                                  cage_open=ease_back(prog(T, 24.05, 24.45))), snow_amt=1.0)
    if not click:
        jig = math.sin(T * 40) * 6
        lx, ly = S.TH[0] + 0, S.TH[1] + 165 + 30
        stroke_path(ctx, [(lx - 140, ly + 90), (lx - 20 + jig, ly + 10), (lx, ly)], 6, hexc("c9ced6"), amp=0.2,
                    seed=370)
        C.hand(ctx, (lx - 150, ly + 100), "mitt", 371, color=tuple(lerp(a, b, 0.85) for a, b in zip(C.SKIN, COLD)))
    pop_text(ctx, "CLICK!", 300, 400, 140, T - 24.0, hexc("ffd23f"), dur=0.6)


def shot_F5(ctx, t):         # 24.6-25.8  up up up up ... 85° (sun!)
    T = 24.6 + t
    cam(ctx, 850, 470, 2.2 + 0.1 * t)
    temp = min(85, 55 + int(max(0, T - 24.7) * 32))
    press = 1.0 if (T < 25.6 and int(T * 16) % 2) else 0.0
    btn = (S.TH[0] - 48, S.TH[1] + 62)
    desk_scene(ctx, T, None, dict(temp=temp, cage=0.0, up=press, mode="hot" if temp > 70 else "cold"), snow_amt=0.8,
               after_all=lambda c: C.hand(c, (btn[0] - 6, btn[1] + 14 + 6 * press), "point", 372,
                                          color=tuple(lerp(a, b, 0.85) for a, b in zip(C.SKIN, COLD)),
                                          toward=(btn[0] - 200, btn[1] + 300)))
    if temp >= 85:
        radial_burst(ctx, 0.8, color=(1, 0.7, 0.2))


def shot_F6(ctx, t):         # 25.8-28.0  the dream: 85°, a beach
    T = 25.8 + t
    ctx.save()
    sky = cairo.LinearGradient(0, 0, 0, H)
    sky.add_color_stop_rgb(0, *hexc("ffb04f"))
    sky.add_color_stop_rgb(0.55, *hexc("ffe08a"))
    ctx.set_source(sky)
    ctx.paint()
    radial_burst(ctx, 1.0, 540, 520, (1, 0.95, 0.6))
    shape(ctx, ellipse_pts(540, 520, 160, 160, 20), hexc("fff3a0"), lw=C.LW, amp=0.5, seed=380)
    ctx.rectangle(0, 1080, W, 200)
    ctx.set_source_rgb(*hexc("3fb6d8"))
    ctx.fill()
    for i in range(5):
        stroke_path(ctx, [(i * 260 - 40 + (T * 80) % 260, 1120 + i % 2 * 50), (i * 260 + 60 + (T * 80) % 260,
                                                                                1120 + i % 2 * 50)],
                    6, (1, 1, 1, 0.7), amp=0.3, seed=381 + i)
    shape(ctx, [(-50, 1260), (W + 50, 1240), (W + 50, H + 50), (-50, H + 50)], hexc("f3d28c"), lw=C.LW, amp=0.5,
          seed=386)
    S.palm(ctx, 60, 1500, 1.1)
    S.palm(ctx, 1040, 1450, 1.0, flip=True)
    bob = math.sin(T * 3) * 10
    C.gus(ctx, 540, 2300 + bob, 1.25, face=0.0, look=(0, 0), lid=0.85, brow=-0.2, mouth="grin", pale=0.0,
          shades=1.0, la=(-250, -430), ra=(250, -520), hl="mitt", hr="mitt", badge=False, blush=0.6)
    # coconut drink with a tiny umbrella
    dx, dy = 540 + 250 * 1.25, 2300 + bob - 560 * 1.25
    shape(ctx, ellipse_pts(dx, dy, 60, 54, 14), hexc("8a5428"), lw=C.LW, amp=0.4, seed=388)
    stroke_path(ctx, [(dx + 10, dy - 40), (dx + 40, dy - 150)], 6, hexc("e2508f"), amp=0.2, seed=389)
    shape(ctx, [(dx - 20, dy - 130), (dx + 40, dy - 190), (dx + 100, dy - 130)], hexc("ffd23f"), lw=4, amp=0.3,
          seed=390, smooth=False)
    # beach ball
    bx, by = 860, 1500 - abs(math.sin(T * 4)) * 260
    shape(ctx, ellipse_pts(bx, by, 70, 70, 16), (1, 1, 1), lw=C.LW, amp=0.4, seed=387)
    for i, col in enumerate(("dc4a34", "3a6fd8", "ffd23f")):
        ctx.save()
        ctx.arc(bx, by, 64, i * 2.1 + T * 4, i * 2.1 + T * 4 + 0.9)
        ctx.line_to(bx, by)
        ctx.close_path()
        ctx.set_source_rgb(*hexc(col))
        ctx.fill()
        ctx.restore()
    # dreamy cloud border
    for i in range(26):
        a = i / 26 * 2 * math.pi
        x = W / 2 + math.cos(a) * W * 0.62
        y = H / 2 + math.sin(a) * H * 0.58
        r = 170 + 40 * math.sin(T * 3 + i)
        ctx.arc(x, y, r, 0, 2 * math.pi)
        ctx.set_source_rgba(1, 1, 1, 0.92)
        ctx.fill()
    ctx.restore()
    pop_text(ctx, "85°", 540, 330, 200, t - 0.15, hexc("ffffff"), dur=2.0, rot=-0.06)


def shot_F7(ctx, t):         # 28.0-28.8  scratch. reality: still snowing at "85°"
    T = 28.0 + t
    cam(ctx, 720, 420, 1.15, shake=8 * (1 - clamp(t / 0.25)))
    desk_scene(ctx, T, None, dict(temp=85, mode="hot", cage=1.0, cage_open=1.0, lock=0.0), snow_amt=2.0)
    hanging_gus(T, -60, s=0.6, look=(0.6, 0.3), eyes=1.2, pupil=0.6, lid=0.0, mouth="flat", pale=1.0, shiver=1.0,
                brow=0.3)(ctx)
    pop_text(ctx, "?", 300, 1000, 240, t - 0.25, hexc("ffffff"), dur=0.7, rot=0.1)


def shot_F8(ctx, t):         # 28.8-30.0  tap. tap. the cover falls off: it's a DECOY.
    T = 28.8 + t
    z = lerp(1.3, 1.85, ease_out(prog(T, 29.15, 29.4)))
    cam(ctx, lerp(790, 860, ease_io(prog(T, 29.2, 29.6))), 470, z)
    tap = clamp((T - 28.95) / 0.05) * (1 - clamp((T - 29.05) / 0.05))
    drop = clamp((T - 29.12) / 0.6)
    revealed = T > 29.15
    desk_scene(ctx, T, None, dict(temp=85, mode="hot", cage=1.0, cage_open=1.0, lock=0.0, cover=1.0,
                                  cover_drop=drop if revealed else 0.0), snow_amt=1.6)
    hanging_gus(T, -60, s=0.6, look=(0.9, 0.0), eyes=1.35 if revealed else 1.0, pupil=0.45 if revealed else 1.0,
                lid=0.0, mouth="scream" if revealed else "flat", open_=0.7, pale=1.0,
                ra=(-60, -180) if not revealed else (120, -200), hr="point" if not revealed else "spread")(ctx)
    if not revealed:
        C.hand(ctx, (S.TH[0] - 110 + 10 * tap, S.TH[1]), "point", 373,
               color=tuple(lerp(a, b, 0.85) for a, b in zip(C.SKIN, COLD)), toward=(400, S.TH[1]))
    pop_text(ctx, "TAP", 300, 1300, 100, T - 28.97, hexc("ffffff"), dur=0.3)
    pop_text(ctx, "DECOY?!", 600, 300, 140, T - 29.35, hexc("ffd23f"), dur=0.65)
    if revealed:
        radial_burst(ctx, 0.6 * (1 - clamp((T - 29.6) / 0.4)), color=(1, 0.3, 0.3))


def shot_G1(ctx, t):         # 30.0-31.6  the boss was right there. snip. THUD. glare.
    T = 30.0 + t
    snip = T > 30.35
    fall = ease_in(prog(T, 30.35, 30.65))
    landed = T > 30.65
    push = ease_io(prog(T, 30.95, 31.3))
    cam(ctx, lerp(720, 1110, push), lerp(760, 1060, push), lerp(0.95, 1.6, push),
        shake=12 * clamp((T - 30.65) / 0.03) * (1 - clamp((T - 30.9) / 0.15)))

    def boss_front(c):
        boss_standing(1150, 1900, 0.9, look=(-0.6, -0.4) if not landed else (-0.7, 0.3), lid=0.35, glare=1.0,
                      mouth="frown", la=(60, -460), ra=(-60, -440), hr="mitt")(c)

    if not landed:
        rope_y = -60 + fall * 1200
        rot = math.pi * (1 - fall)

        def hang(c):
            S.rope(c, ROPE_X, -260, -60 if not snip else -160)
            c.save()
            gx, gy = lerp(ROPE_X, S.GUS_X, fall), lerp(-60, S.GUS_Y, fall)
            c.translate(gx, gy)
            c.rotate(rot)
            C.gus(c, 0, 0, lerp(0.6, 1.0, fall), **gus_cold(pale=1.0, la=(-200, -700), ra=(200, -700),
                                                            hl="spread", hr="spread", mouth="scream", open_=0.6,
                                                            eyes=1.3, pupil=0.5, lid=0.0, hair_up=1.0))
            c.restore()
        desk_scene(ctx, T, None, dict(temp=85, mode="hot", cage=1.0, cage_open=1.0, lock=0.0, cover=0.0),
                   boss_front=boss_front, after_all=hang, snow_amt=1.4)
    else:
        desk_scene(ctx, T, gus_cold(pale=1.0, squash=lerp(0.8, 1.0, ease_out(prog(T, 30.65, 30.85))),
                                    look=(0.8, -0.3), eyes=1.2, pupil=0.6, lid=0.0, mouth="O", open_=0.6,
                                    shiver=0.4),
                   dict(temp=85, mode="hot", cage=1.0, cage_open=1.0, lock=0.0, cover=0.0), boss_front=boss_front,
                   snow_amt=1.4)
    pop_text(ctx, "AHEM.", 760, 560, 120, T - 30.05, hexc("ffffff"), dur=0.6)
    pop_text(ctx, "THUD!", 300, 1500, 150, T - 30.65, hexc("ffd23f"), dur=0.5)


def shot_G2(ctx, t):         # 31.6-33.0  puppy eyes + halo (worked for the pizza...)
    T = 31.6 + t
    cam(ctx, 430, 1000, k(t, 0, 1.4, 1.7, 1.95))
    desk_scene(ctx, T, gus_cold(pale=0.9, eyes=1.45, pupil=1.25, sparkle=1.0, lid=0.0, brow=0.45, mouth="smile",
                                 mw=0.6, blush=1.0, halo=ease_back(clamp((T - 31.9) / 0.3)), shiver=0.2,
                                 head_tilt=0.12, look=(0.2, -0.3)),
               dict(temp=85, mode="hot", cage=1.0, cage_open=1.0, lock=0.0, cover=0.0), snow_amt=1.0)


BOSS_POS = (1150, 1900, 0.9)


def shot_G3(ctx, t):         # 33.0-35.0  she pulls the REAL remote out of her beehive
    T = 33.0 + t
    bx, by, bs = BOSS_POS
    cam(ctx, 1030, by - 860 * bs, k(t, 0, 2.0, 1.45, 1.6))
    reach = ease_io(prog(T, 33.2, 33.55))
    pull = ease_out(prog(T, 33.6, 34.1))
    hand_loc = (lerp(-60, 60, reach), lerp(-440, -1060, reach) - 120 * pull)
    rem_w = (bx + hand_loc[0] * bs + 10, by + hand_loc[1] * bs - 40)

    def front(c):
        C.boss(c, bx, by, bs, look=(-0.6, 0.1), lid=0.5 + 0.2 * pull, glare=0.3, mouth="smile" if pull > 0.5 else "flat",
               la=(60, -460), ra=hand_loc, hr="mitt", brow=-0.1)
        if pull > 0:
            S.remote(c, rem_w[0], rem_w[1] - 60, 0.8, rot=0.2, glint=clamp((T - 34.2) / 0.15) *
                     (1 - clamp((T - 34.6) / 0.2)))
    desk_scene(ctx, T, None, dict(temp=85, mode="hot", cage=1.0, cage_open=1.0, lock=0.0, cover=0.0),
               boss_front=front, snow_amt=1.0)
    pop_text(ctx, "TING!", 760, 520, 110, T - 34.2, hexc("ffffff"), dur=0.6)


def shot_G4(ctx, t):         # 35.0-36.2  CU: her thumb on the snowflake button
    T = 35.0 + t
    ctx.set_source_rgb(*hexc("ead39f"))
    ctx.paint()
    radial_burst(ctx, 0.5, color=(0.6, 0.85, 1.0))
    press = clamp((T - 35.55) / 0.06) * (1 - clamp((T - 35.85) / 0.1))
    z = lerp(2.6, 2.9, t / 1.2)
    S.remote(ctx, W / 2, H / 2 + 120, z, rot=0.12, press=press)
    th = (W / 2 + 140 + lerp(160, 0, ease_out(prog(T, 35.05, 35.45))), H / 2 + 60 + 14 * press)
    noodle(ctx, [(W + 200, H / 2 + 500), (th[0] + 200, th[1] + 140), (th[0] + 30, th[1] + 10)], 70, C.B_SKIN,
           ink=C.LW, seed=380)
    shape(ctx, ellipse_pts(th[0], th[1], 54, 40, 12), C.B_SKIN, lw=C.LW, amp=0.4, seed=381)
    shape(ctx, ellipse_pts(th[0] - 24, th[1] - 6, 22, 16, 10), hexc("e2508f"), lw=3, amp=0.3, seed=382)
    pop_text(ctx, "BEEP.", 540, 420, 140, T - 35.6, hexc("8fe3ff"), dur=0.6)


def shot_H1(ctx, t):         # 36.2-38.6  a personal storm cloud. just for Gus.
    T = 36.2 + t
    cam(ctx, 640, 860, k(t, 0, 2.4, 0.98, 1.05))
    form = ease_back(clamp((T - 36.35) / 0.35))
    pile = ease_io(prog(T, 36.8, 38.2))

    def cloud(c):
        if form > 0.01:
            S.storm_cloud(c, S.GUS_X, 560, 0.9 * form, T, rain=1.0 if T > 36.7 else 0.0)
            if 37.2 < T < 37.35 or 37.9 < T < 38.0:
                stroke_path(c, [(S.GUS_X + 20, 640), (S.GUS_X - 30, 720), (S.GUS_X + 10, 730), (S.GUS_X - 40, 820)],
                            10, hexc("fff27a"), amp=0, seed=0)
    desk_scene(ctx, T, gus_cold(pale=1.0, look=(0, -0.9), eyes=1.15, pupil=0.6, lid=0.0, mouth="wobble", brow=0.4),
               dict(temp=85, mode="hot", cage=1.0, cage_open=1.0, lock=0.0, cover=0.0),
               boss_front=boss_standing(1150, 1900, 0.9, look=(-0.7, -0.2), lid=0.7, mouth="smile",
                                        ra=(-80, -560), la=(60, -460)),
               pile=pile, snow_amt=0.8, after_all=cloud)
    pop_text(ctx, "POOF", 640, 420, 110, T - 36.35, hexc("ffffff"), dur=0.5)


def shot_H2(ctx, t):         # 38.6-40.0  click. cover back on. cage shut. 60°. pat pat.
    T = 38.6 + t
    cam(ctx, 860, 520, k(t, 0, 1.4, 1.6, 1.75))
    on = ease_out(prog(T, 38.65, 38.95))
    shut = ease_io(prog(T, 39.05, 39.35))
    pat = abs(math.sin((T - 39.5) * 14)) if T > 39.5 else 0
    desk_scene(ctx, T, None, dict(temp=60, cage=1.0, cage_open=1.0 - shut, lock=1.0 if T > 39.4 else 0.0,
                                  cover=1.0, cover_drop=(1 - on) * 0.35), snow_amt=1.0,
               after_all=lambda c: boss_arm_to(c, (S.TH[0] + 160, S.TH[1] - 40 - 30 * pat) if T > 39.45 else
                                               (S.TH[0] + 110, S.TH[1] + 40), 0.0))
    pop_text(ctx, "CLICK", 300, 380, 120, T - 38.95, hexc("ffffff"), dur=0.4)


def shot_H3(ctx, t):         # 40.0-42.4  a tear freezes ... clink.
    T = 40.0 + t
    cam(ctx, 440, 940, k(t, 0, 2.4, 1.8, 2.1))
    tear_u = prog(T, 40.3, 41.2)
    fall = ease_in(prog(T, 41.25, 41.6))

    def tear(c):
        ex, ey = S.GUS_X + (0.25 * 34 - 56), S.GUS_Y - 858 + 48
        y = ey + tear_u * 90 + fall * 520
        x = ex - 8
        frozen = T > 41.0
        if T > 40.3:
            if frozen:
                shape(c, rect_pts(x - 18, y - 18, 36, 36, 6), S.ICE, lw=3.5, amp=0.3, seed=390, smooth=False)
            else:
                shape(c, [(x, y - 22), (x + 13, y), (x, y + 10), (x - 13, y)], C.SWEAT, lw=3.5, amp=0.3, seed=391)
        S.storm_cloud(c, S.GUS_X, 560, 0.9, T, rain=0.8)
    desk_scene(ctx, T, gus_cold(pale=1.0, lid=0.45, brow=0.5, mouth="wobble", look=(0, 0.2), shiver=0.6),
               dict(temp=60), pile=1.0, snow_amt=0.8, after_all=tear, icicle_L=1.6)
    pop_text(ctx, "clink.", 500, 1560, 90, T - 41.6, hexc("ffffff"), dur=0.7, rot=0.0)


def shot_H4(ctx, t):         # 42.4-45.0  shake it off ... pull back to frame 0 (loop)
    T = 42.4 + t
    u = ease_io(prog(T, 42.5, 44.4))
    cam(ctx, lerp(440, 620, u), lerp(940, 880, u), lerp(2.1, 1.25, u))
    shake_off = prog(T, 42.6, 43.3)
    pile = 1.0 - ease_in(shake_off)
    cloud_s = 1.0 - ease_in(prog(T, 42.8, 43.5))
    sh = 1.0 + 3.0 * math.sin(math.pi * shake_off)
    icicle_L = lerp(1.6, 1.0, prog(T, 42.6, 43.4))

    def cloud(c):
        if cloud_s > 0.02:
            S.storm_cloud(c, S.GUS_X, 560, 0.9 * cloud_s, T, rain=cloud_s)
    desk_scene(ctx, T, gus_cold(shiver=sh, pale=lerp(1.0, 0.75, prog(T, 43.0, 44.0)),
                                 brow=lerp(0.5, 0.28, prog(T, 43.0, 44.0))),
               dict(temp=60), pile=pile, snow_amt=1.0, after_all=cloud, icicle_L=icicle_L)


SHOTS = [
    (0.0, 2.0, shot_A), (2.0, 3.3, shot_B), (3.3, 4.2, shot_C), (4.2, 5.8, shot_D1), (5.8, 6.8, shot_D2),
    (6.8, 7.8, shot_D3), (7.8, 8.8, shot_D4), (8.8, 10.0, shot_D5), (10.0, 11.0, shot_D6), (11.0, 12.6, shot_E1),
    (12.6, 14.2, shot_E2), (14.2, 16.2, shot_E3), (16.2, 17.4, shot_E4), (17.4, 19.0, shot_E5),
    (19.0, 20.8, shot_F1), (20.8, 22.4, shot_F2), (22.4, 23.6, shot_F3), (23.6, 24.6, shot_F4),
    (24.6, 25.8, shot_F5), (25.8, 28.0, shot_F6), (28.0, 28.8, shot_F7), (28.8, 30.0, shot_F8),
    (30.0, 31.6, shot_G1), (31.6, 33.0, shot_G2), (33.0, 35.0, shot_G3), (35.0, 36.2, shot_G4),
    (36.2, 38.6, shot_H1), (38.6, 40.0, shot_H2), (40.0, 42.4, shot_H3), (42.4, DURATION + 1, shot_H4),
]
WHIPS = {11.0, 19.0, 25.8}
WARM = {shot_E5: 0.6, shot_F6: 0.0, shot_G4: 0.0}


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
            ctx.identity_matrix()
            cold = 0.0 if fn in (shot_E5, shot_F6, shot_G4) else 1.0
            finishing(ctx, cold=cold, warm=WARM.get(fn, 0.0))
            if t0 in WHIPS:
                whip(ctx, gt - t0)
            break
    return surf
