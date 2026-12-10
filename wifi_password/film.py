"""THE WI-FI PASSWORD -- Awkward Cartoon Universe. No dialogue: visual comedy + SFX.

Paced like the posted Free Pizza short: ~1.5 s shots, push-in zooms, numbered attempt cards.
The last frame (Gus at his café table waving his 1% phone for signal) is identical to frame 0, so it loops.
render_frame(n) -> cairo.ImageSurface (1080x1920).
"""
import math
import cairo

from toon import (W, H, FPS, INK, STATE, set_frame, hexc, snoise, noise, clamp, lerp, prog, ease_io, ease_out,
                  ease_in, ease_back, k, track, shape, stroke_path, ellipse_pts, rect_pts, text, noodle, bend)
import cast as C
import cafe as F

DURATION = 45.0
TAU = 2 * math.pi
ORANGE = hexc("f08a24")
ORANGE_DK = hexc("c96a12")


def per(T, cycles):
    """Phase that repeats exactly `cycles` times per film (loop-safe motion)."""
    return TAU * cycles * T / DURATION


# ------------------------------------------------------------------ helpers
def cam(ctx, cx, cy, z, rot=0.0, shake=0.0):
    t = STATE["t"]
    ctx.translate(W / 2 + snoise(t * 31, 1) * shake, H / 2 + snoise(t * 29, 2) * shake)
    ctx.rotate(rot)
    ctx.scale(z, z)
    ctx.translate(-cx, -cy)


def pop_text(ctx, s, x, y, size, lt, color=hexc("ffd23f"), rot=-0.08, dur=0.9, outline=14):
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


def confetti(ctx, t, amount=1.0, seed=0):
    cols = [hexc(h) for h in ("ffd23f", "e2508f", "4fa83d", "3a6fd8", "dc4a34", "ffffff")]
    ctx.save()
    ctx.identity_matrix()
    for i in range(80):
        x = noise(i, seed) * 1400 - 160 + math.sin(t * 2 + i) * 40
        y = (noise(i, seed + 1) * 600 - 300 + t * (500 + noise(i, 2) * 500)) % 2200 - 140
        ctx.save()
        ctx.translate(x, y)
        ctx.rotate(t * (3 + noise(i, 4) * 6) + i)
        ctx.scale(1, abs(math.sin(t * 6 + i)) + 0.2)
        ctx.rectangle(-12, -7, 24, 14)
        ctx.set_source_rgba(*cols[i % len(cols)], amount)
        ctx.fill()
        ctx.restore()
    ctx.restore()


def whip(ctx, lt, d=0.16, color=hexc("4fa83d")):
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


def finishing(ctx):
    ctx.identity_matrix()
    g = cairo.RadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, H * 0.75)
    g.add_color_stop_rgba(0, 0, 0, 0, 0)
    g.add_color_stop_rgba(1, 0.15, 0.08, 0.02, 0.28)
    ctx.set_source(g)
    ctx.paint()
    ctx.set_source_rgba(1.0, 0.92, 0.75, 0.05)
    ctx.paint()


def stars_ring(ctx, x, y, T, r=110):
    for i in range(4):
        a = T * 5 + i * TAU / 4
        sx, sy = x + math.cos(a) * r, y + math.sin(a) * r * 0.35
        pts = []
        for j in range(10):
            rr = 26 if j % 2 == 0 else 11
            aa = j * math.pi / 5 - math.pi / 2
            pts.append((sx + math.cos(aa) * rr, sy + math.sin(aa) * rr))
        shape(ctx, pts, hexc("ffd23f"), lw=3.5, amp=0.2, seed=400 + i, smooth=False)


def lock_icon(ctx, x, y, s=1.0, col=F.RED):
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(s, s)
    ctx.arc(0, -30, 34, math.pi, 0)
    ctx.set_source_rgb(*INK)
    ctx.set_line_width(22)
    ctx.stroke()
    ctx.arc(0, -30, 34, math.pi, 0)
    ctx.set_source_rgb(*col)
    ctx.set_line_width(12)
    ctx.stroke()
    shape(ctx, rect_pts(-58, -34, 116, 96, 14), col, lw=6, amp=0.3, seed=410)
    ctx.arc(0, 8, 12, 0, TAU)
    ctx.set_source_rgb(*INK)
    ctx.fill()
    ctx.restore()


# ------------------------------------------------------------------ cast helpers
def gus_frame0(T):
    """Seated at the table, phone held high, waving for signal (loop-safe)."""
    wave = math.sin(per(T, 34))
    return dict(face=0.35, look=(0.55, -0.85), lid=0.15, brow=0.25, mouth="O", open_=0.5,
                ra=(250 + 50 * wave, -1060 + 20 * abs(wave)), la=(-140, -330), hr="mitt", badge=False)


def phone_at_hand(ctx, gx, gy, s, ra, screen, ps=0.8, rot=0.0, glow=0.0):
    hx, hy = gx + ra[0] * s, gy + ra[1] * s
    C.phone(ctx, hx + 10 * s, hy - 150 * s, ps * s / 1.05, rot=rot, screen=screen, glow=glow)
    C.hand(ctx, (hx, hy), "mitt", 77)


def barista(ctx, T, **kw):
    x, y, s = F.BARISTA
    p = dict(look=(-0.6, 0.3), lid=0.45, mouth="flat", la=(70, -600), ra=(-70, -580), tag="CAFE", apron=True)
    p.update(kw)
    bx = p.pop("x", x)
    C.boss(ctx, bx, y, s, **p)


def cafe_scene(ctx, T, gus=None, gus_pos=F.GUS_T, gus_draw=None, barista_kw=None, phone=None, table=True,
               customer=True, router_glow=1.0, before_counter=None, after_all=None, barista_draw=None):
    F.blit(ctx, F.cafe())
    F.router(ctx, T, router_glow)
    if barista_draw:
        barista_draw(ctx)
    elif barista_kw is not None:
        barista(ctx, T, **barista_kw)
    # counter top props (counter is part of the bg; re-draw the counter front over the barista's legs)
    ctx.save()
    ctx.rectangle(-50, F.COUNTER_Y, F.WW + 100, F.FLOOR_Y - F.COUNTER_Y)
    ctx.clip()
    F.blit(ctx, F.cafe())
    ctx.restore()
    F.counter_props(ctx, T)
    F.outlet(ctx, *F.OUTLET, caged=True, s=0.8)
    if before_counter:
        before_counter(ctx)
    if customer:
        F.customer(ctx, T)
    if gus is not None:
        gx, gy, gs = gus_pos
        C.gus(ctx, gx, gy, gs, **gus)
        if phone is not None:
            phone_at_hand(ctx, gx, gy, gs, gus["ra"], phone)
    if gus_draw:
        gus_draw(ctx)
    if table:
        F.table(ctx, *F.TABLE)
    if after_all:
        after_all(ctx)


def phone_cu(ctx, T, screen, s=3.4, rot=0.04, bg_dim=0.45, thumb=None, glow=0.0, cx=W / 2, cy=H / 2 + 60):
    """Full-frame phone close-up over a blurred café."""
    ctx.save()
    ctx.translate(-700, -900)
    ctx.scale(1.6, 1.6)
    F.blit(ctx, F.cafe())
    ctx.restore()
    ctx.set_source_rgba(0.1, 0.07, 0.05, bg_dim)
    ctx.paint()
    C.phone(ctx, cx, cy, s, rot=rot, screen=screen, glow=glow)
    if thumb:
        tx, ty, press = thumb
        noodle(ctx, [(W + 200, H + 200), (tx + 260, ty + 360), (tx + 40, ty + 30)], 110, C.SKIN, ink=C.LW, seed=420)
        shape(ctx, ellipse_pts(tx, ty + 8 * press, 70, 52, 14), C.SKIN, lw=C.LW, amp=0.4, seed=421)
        shape(ctx, ellipse_pts(tx - 30, ty - 6 + 8 * press, 30, 22, 10), hexc("f6e3d0"), lw=3, amp=0.3, seed=422)


# ------------------------------------------------------------------ shots
def shot_A(ctx, t):          # 0.0-2.0  hook: no Wi-Fi, 1%, the sign (loop point)
    T = t
    cam(ctx, 700, 1460, k(t, 0, 2.0, 0.9, 0.95))
    cafe_scene(ctx, T, gus_frame0(T), barista_kw=dict(), phone=F.screen_nowifi(1, 0))


def shot_B(ctx, t):          # 2.0-3.2  the phone: CAFE_NONNA (locked) ... password?
    T = 2.0 + t
    scr = F.screen_nowifi(1, 0) if T < 2.55 else F.screen_password("", bars=0)
    phone_cu(ctx, T, scr, s=lerp(3.1, 3.4, ease_out(prog(T, 2.0, 2.3))), rot=0.05 * math.sin(T * 9))
    if T > 2.6:
        lock_icon(ctx, 540, 230, ease_back(clamp((T - 2.6) / 0.2)))


def shot_C(ctx, t):          # 3.2-4.4  push in on Gus ... eyes to the counter ... smirk
    T = 3.2 + t
    gx, gy, gs = F.GUS_T
    cam(ctx, gx + 40, gy - 840 * gs, k(t, 0, 1.2, 1.7, 1.95))
    glance = ease_io(prog(T, 3.45, 3.6))
    smirk = T > 3.85
    cafe_scene(ctx, T, dict(face=0.35, look=(lerp(0, 0.9, glance), lerp(0.2, -0.5, glance)), lid=0.55 if smirk else 0.2,
                            brow=-0.15 if smirk else 0.2, mouth="smirk" if smirk else "flat", ra=(150, -330),
                            la=(-140, -330), badge=False), barista_kw=dict())
    if smirk:
        lt = T - 3.85
        ctx.save()
        ctx.identity_matrix()
        for i in range(3):
            r = 28 * ease_back(clamp(lt / 0.2)) * (1 - clamp((lt - 0.35) / 0.15))
            x, y = 760 + i * 60, 600 - i * 50
            ctx.move_to(x - r, y)
            ctx.line_to(x + r, y)
            ctx.move_to(x, y - r)
            ctx.line_to(x, y + r)
        ctx.set_source_rgb(1, 1, 1)
        ctx.set_line_width(7)
        ctx.stroke()
        ctx.restore()


def gus_binocs(T, jump=0.0, fly=0.0):
    def draw(ctx):
        gx, gy, gs = F.GUS_T
        y = gy - jump * 300
        kw = dict(face=0.4, look=(0.6, -0.2), lid=0.5 if not jump else 0.0, brow=-0.2, mouth="smirk" if not jump else
                  "scream", open_=0.7, ra=(140, -860), la=(10, -860), badge=False, eyes=1.0 + 0.4 * (jump > 0),
                  pupil=1.0 - 0.5 * (jump > 0), hair_up=jump)
        if jump:
            kw.update(ra=(220, -1000), la=(-220, -1000), hr="spread", hl="spread")
        C.gus(ctx, gx, y, gs, **kw)
        bx, by = gx + 30 * gs, y - 858 * gs
        if fly:
            bx += fly * 300
            by -= fly * 700 - fly * fly * 400
        F.binoculars(ctx, bx, by + 30, 0.95, rot=fly * 6)
    return draw


def shot_D1(ctx, t):         # 4.4-6.0  ATTEMPT #1: binoculars (from two metres away)
    T = 4.4 + t
    cam(ctx, 560, 1640, k(t, 0, 1.6, 1.05, 1.15))
    cafe_scene(ctx, T, None, gus_draw=gus_binocs(T), barista_kw=dict(look=(0.4, 0.3), lid=0.5))
    chapter(ctx, "ATTEMPT #1", t)


def shot_D2(ctx, t):         # 6.0-7.0  binocular POV: the card ... then HER EYE
    T = 6.0 + t
    ctx.save()
    ctx.new_path()
    for cx in (W / 2 - 230, W / 2 + 230):
        ctx.arc(cx, H / 2, 360, 0, TAU)
        ctx.new_sub_path()
    ctx.clip()
    cam(ctx, 450, lerp(1230, 1140, ease_io(prog(T, 6.35, 6.6))), lerp(2.4, 3.1, ease_io(prog(T, 6.0, 6.6))))
    bx = lerp(1100, 450, ease_out(prog(T, 6.35, 6.6)))
    cafe_scene(ctx, T, None, barista_kw=dict(x=bx, look=(-0.1, 0.1), lid=0.15, glare=1.0, mouth="frown"),
               customer=False, table=False,
               before_counter=(lambda c: F.pass_card(c, 450, 1200, 0.45, rot=-0.05, open_=1.0, word="********"))
               if T < 6.38 else None)
    ctx.restore()
    ctx.save()
    ctx.push_group()
    ctx.set_source_rgb(0, 0, 0)
    ctx.paint()
    ctx.set_operator(cairo.OPERATOR_CLEAR)
    for cx in (W / 2 - 230, W / 2 + 230):
        ctx.arc(cx, H / 2, 360, 0, TAU)
        ctx.fill()
    ctx.pop_group_to_source()
    ctx.paint()
    ctx.restore()
    pop_text(ctx, "!", 540, 420, 220, T - 6.6, hexc("ff6b5a"), dur=0.4)


def shot_D3(ctx, t):         # 7.0-8.0  YIKES -- binoculars fly
    T = 7.0 + t
    cam(ctx, 540, 1600, 1.05, shake=10 * (1 - clamp(t / 0.3)))
    jump = ease_out(prog(T, 7.0, 7.15)) * (1 - ease_in(prog(T, 7.5, 7.8)))
    cafe_scene(ctx, T, None, gus_draw=gus_binocs(T, jump, fly=prog(T, 7.05, 7.9)),
               barista_kw=dict(look=(-0.7, 0.4), lid=0.3, glare=1.0, mouth="frown"))
    pop_text(ctx, "YIKES!", 540, 380, 150, T - 7.05, hexc("ffd23f"), dur=0.8)


def shot_D4(ctx, t):         # 8.0-9.4  she slides the menu over: COFFEE $4
    T = 8.0 + t
    x, y, s = F.BARISTA
    cam(ctx, x - 60, y - 640, k(t, 0, 1.4, 1.5, 1.7))
    slide = ease_out(prog(T, 8.2, 8.6))
    cafe_scene(ctx, T, None, barista_kw=dict(look=(-0.4, 0.5), lid=0.55, brow=-0.12, mouth="smile",
                                              la=(-160, -560), ra=(lerp(60, -230, slide), -560), hr="point"),
               customer=False, table=False,
               after_all=lambda c: F.coat_menu(c, lerp(760, 520, slide), 1340, 0.9, rot=-0.06))


def shot_D5(ctx, t):         # 9.4-11.0  Gus opens his wallet: a moth flies out. no.
    T = 9.4 + t
    gx, gy, gs = F.GUS_T
    cam(ctx, gx + 60, gy - 780 * gs, k(t, 0, 1.6, 1.55, 1.7))
    open_ = ease_out(prog(T, 9.55, 9.75))
    shake = math.sin(T * 16) * 0.12 if T > 10.3 else 0.0

    def after(c):
        wx, wy = gx + 40, gy - 560 * gs
        shape(c, rect_pts(wx - 90, wy - 60, 180, 110, 10), hexc("6b4226"), lw=C.LW, amp=0.4, seed=430)
        if open_ > 0:
            shape(c, [(wx - 90, wy - 60), (wx + 90, wy - 60), (wx + 80, wy - 60 - 90 * open_),
                      (wx - 80, wy - 60 - 90 * open_)], hexc("8a5a36"), lw=C.LW, amp=0.4, seed=431, smooth=False)
        if T > 9.75:     # the moth
            u = T - 9.75
            mx, my = wx + math.sin(u * 9) * 60 + u * 140, wy - 120 - u * 260
            flap = abs(math.sin(u * 40))
            for sx in (-1, 1):
                shape(c, [(mx, my), (mx + sx * 50, my - 40 * flap - 10), (mx + sx * 46, my + 20)], hexc("d9cfb8"),
                      lw=3.5, amp=0.3, seed=432 + sx, smooth=False)
            shape(c, ellipse_pts(mx, my, 8, 18, 8), hexc("8a7a60"), lw=3, amp=0.2, seed=434)
    cafe_scene(ctx, T, dict(face=0.1, look=(0.1, 0.6) if T < 10.2 else (0, 0), lid=0.4, brow=0.1, mouth="flat",
                            ra=(90, -560), la=(-30, -560), badge=False, head_tilt=shake), barista_kw=dict(),
               after_all=after)
    pop_text(ctx, "NOPE.", 540, 420, 150, T - 10.3, hexc("ffffff"), dur=0.7)


def shot_E1(ctx, t):         # 11.0-12.6  ATTEMPT #2: tinfoil hat antenna
    T = 11.0 + t
    gx, gy, gs = F.GUS_T
    cam(ctx, gx + 120, gy - 900 * gs, k(t, 0, 1.6, 1.25, 1.35))
    bars = 1 if int(T * 6) % 3 == 0 else 0
    cafe_scene(ctx, T, dict(face=0.3, look=(0.5, -0.9), lid=0.2, brow=-0.1, mouth="smirk", foil=1.0,
                            ra=(240, -1050), la=(-140, -330), badge=False), barista_kw=dict(),
               phone=F.screen_nowifi(1, bars, "Searching..."))
    chapter(ctx, "ATTEMPT #2", t)


TOWER = (430, 2150)


def tower(T, wob=0.0, fall=0.0, bars=1):
    """Chair on the table, Gus on the chair, reaching up toward the router."""
    def draw(ctx):
        ctx.save()
        ctx.translate(*TOWER)
        ctx.rotate(wob + fall * 1.35)
        ctx.translate(-TOWER[0], -TOWER[1])
        # chair on the table
        cx, cy = TOWER[0], TOWER[1] - 20
        shape(ctx, rect_pts(cx - 110, cy - 220, 220, 30, 6), hexc("8f5229"), lw=C.LW, amp=0.4, seed=440)
        for lx in (cx - 95, cx + 75):
            shape(ctx, rect_pts(lx, cy - 190, 20, 190, 4), hexc("8f5229"), lw=4, amp=0.3, seed=441)
        shape(ctx, rect_pts(cx + 80, cy - 480, 26, 270, 6), hexc("8f5229"), lw=4, amp=0.3, seed=442)
        F.table(ctx, cx, TOWER[1], 1.0)
        gy = cy - 220
        kw = dict(face=0.4, look=(0.7, -0.8), lid=0.0, eyes=1.1, brow=0.2, mouth="teeth", foil=1.0,
                  ra=(260, -1120), la=(-260, -700), hl="spread", badge=False, sweat=1.0,
                  lean=math.sin(T * 7) * 0.04)
        C.gus(ctx, cx - 20, gy, 1.0, **kw)
        phone_at_hand(ctx, cx - 20, gy, 1.0, kw["ra"], F.screen_nowifi(1, bars, "Searching..."))
        ctx.restore()
    return draw


def shot_E2(ctx, t):         # 12.6-14.2  table + chair tower: one bar ... two ... three!
    T = 12.6 + t
    cam(ctx, 700, 1320, 0.86)
    bars = 1 + (T > 13.2) + (T > 13.75)
    cafe_scene(ctx, T, None, barista_kw=dict(look=(-0.7, -0.3), lid=0.2, mouth="O"), table=False,
               gus_draw=tower(T, wob=math.sin(T * 6) * 0.05, bars=bars))
    pop_text(ctx, "+1 BAR", 800, 520, 100, T - 13.2, hexc("8fe3ff"), dur=0.5)
    pop_text(ctx, "+1 BAR", 820, 420, 110, T - 13.75, hexc("8fe3ff"), dur=0.45)


def shot_E3(ctx, t):         # 14.2-15.4  full bars! ... it still wants the password
    T = 14.2 + t
    phone_cu(ctx, T, F.screen_password("", bars=3), s=3.3, rot=-0.04)
    if T > 14.6:
        lock_icon(ctx, 540, 230, ease_back(clamp((T - 14.6) / 0.2)) * 1.1)
    pop_text(ctx, "...STILL LOCKED", 540, 1700, 96, T - 14.7, hexc("ff6b5a"), dur=0.7, rot=-0.03)


def shot_E4(ctx, t):         # 15.4-17.0  TIMBERRR -- crash
    T = 15.4 + t
    fall = ease_in(prog(T, 15.45, 15.9))
    crashed = T > 15.9
    cam(ctx, 760 if not crashed else 700, 1500 if not crashed else 1765, 0.86 if not crashed else 1.15,
        shake=16 * clamp((T - 15.9) / 0.03) * (1 - clamp((T - 16.3) / 0.3)))
    if not crashed:
        cafe_scene(ctx, T, None, barista_kw=dict(look=(-0.7, 0.0), lid=0.1, mouth="O"), table=False,
                   gus_draw=tower(T, wob=0.05, fall=fall, bars=3))
    else:
        def heap(c):
            # table on its side
            c.save()
            c.translate(560, 2300)
            c.rotate(1.45)
            F.table(c, 0, 0, 0.9)
            c.restore()
            c.save()
            c.translate(1180, 2200)
            c.rotate(3.0)
            shape(c, rect_pts(-110, -30, 220, 30, 6), hexc("8f5229"), lw=C.LW, amp=0.4, seed=450)
            for lx in (-95, 75):
                shape(c, rect_pts(lx, 0, 20, 190, 4), hexc("8f5229"), lw=4, amp=0.3, seed=451)
            c.restore()
            c.save()
            c.translate(1150, 2380)
            c.rotate(-1.4)
            C.gus(c, 0, 0, 1.0, face=0.0, look=(0, 0), lid=0.0, eyes=1.1, pupil=0.6, mouth="wobble", foil=1.0,
                  foil_crumple=1.0, la=(-220, -500), ra=(240, -460), hl="spread", hr="spread", badge=False)
            c.restore()
            stars_ring(c, 323, 2060, T)
        cafe_scene(ctx, T, None, barista_kw=dict(look=(-0.6, 0.6), lid=0.6, mouth="flat"), table=False,
                   gus_draw=heap)
    pop_text(ctx, "CRASH!", 540, 420, 170, T - 15.9, hexc("ffd23f"), dur=0.8)


def shot_E5(ctx, t):         # 17.0-19.0  she sips ... and taps the sign
    T = 17.0 + t
    cam(ctx, 740, 950, k(t, 0, 2.0, 1.05, 1.15))
    sip = ease_io(prog(T, 17.1, 17.4)) * (1 - ease_io(prog(T, 17.8, 18.0)))
    tap = T > 18.1
    tp = abs(math.sin((T - 18.1) * 12)) if tap else 0
    x, y, s = F.BARISTA

    def mugd(c):
        C.mug(c, x + lerp(150, 60, sip) * s, y + lerp(-560, -760, sip) * s, 0.55, label="$4", steam=1.0)
    cafe_scene(ctx, T, None, barista_kw=dict(look=(-0.5, 0.4) if not tap else (-0.2, -0.8), lid=0.6, mouth="smile",
                                              brow=-0.1, ra=(lerp(170, 70, sip), lerp(-560, -760, sip)),
                                              la=(-170, -1380 + 25 * tp) if tap else (-70, -580),
                                              hl="point" if tap else "mitt"),
               customer=False, table=False, after_all=mugd)


def shot_F1(ctx, t):         # 19.0-20.8  THE MASTER PLAN
    T = 19.0 + t
    gx, gy, gs = F.GUS_T
    cam(ctx, 600, 1500, k(t, 0, 1.8, 1.0, 1.06))
    cafe_scene(ctx, T, dict(face=0.3, look=(0.5, -0.9), lid=0.5, brow=-0.2, mouth="smirk", foil=1.0,
                            foil_crumple=1.0, ra=(150, -330), la=(-140, -330), badge=False), barista_kw=dict())
    pop = ease_back(clamp((T - 19.15) / 0.25))
    if pop > 0.01:
        bx, by = 640, 900
        ctx.save()
        ctx.translate(bx, by)
        ctx.scale(pop, pop)
        ctx.translate(-bx, -by)
        F.thought_bubble(ctx, bx, by, 680, 460, 1.0, tail=(-260, 480))
        # inside: Gus in a WI-FI REPAIR cap + moustache  ->  card
        C.gus(ctx, bx - 150, by + 400, 0.36, face=0.3, lid=0.4, brow=-0.2, mouth="smirk", stache=1.0, cap="WI-FI",
              shades=1.0, cardi=ORANGE, cardi_dk=ORANGE_DK, badge=False, la=(-140, -330), ra=(150, -500),
              legs=False)
        stroke_path(ctx, [(bx - 10, by - 10), (bx + 70, by - 10)], 10, INK, amp=0.3, seed=460)
        shape(ctx, [(bx + 70, by - 34), (bx + 110, by - 10), (bx + 70, by + 14)], INK, lw=0, amp=0, smooth=False)
        F.pass_card(ctx, bx + 230, by - 10, 0.55, rot=0.05, open_=1.0, word="********")
        if T > 19.8:
            text(ctx, "?", bx + 210, by + 90, 70, F.RED, outline=6, seed=461)
        ctx.restore()
    chapter(ctx, "THE MASTER PLAN", t, dur=1.8)


DISGUISE = dict(cardi=ORANGE, cardi_dk=ORANGE_DK, stache=1.0, cap="WI-FI", shades=1.0, badge=False)


def disguised(x, y, s=1.0, **kw):
    p = dict(DISGUISE)
    p.update(face=0.3, look=(0.4, -0.2), lid=0.3, brow=-0.15, mouth="smirk")
    p.update(kw)
    return lambda c: C.gus(c, x, y, s, **p)


def shot_F2(ctx, t):         # 20.8-22.4  *ding ding* -- the WI-FI REPAIR guy strides in
    T = 20.8 + t
    cam(ctx, 640, 1550, 0.92)
    u = ease_out(prog(T, 20.85, 21.6))
    x = lerp(-250, 700, u)
    step = abs(math.sin(T * 9)) * (1 - u) * 30
    lf = (-55 + 40 * math.sin(T * 9) * (1 - u), 0)
    rf = (55 - 40 * math.sin(T * 9) * (1 - u), 0)

    def g(c):
        disguised(x, 2380 - step, 1.0, lf=lf, rf=rf, ra=(200, -380), la=(-200, -360))(c)
        F.toolbox(c, x + 210, 2380 - 330 - step + 120, 0.8)
        F.clipboard(c, x - 210, 2380 - 360 - step, 0.7, rot=-0.15)
    cafe_scene(ctx, T, None, barista_kw=dict(look=(-0.8, 0.2), lid=0.2, mouth="O"), table=True, gus_draw=g)
    pop_text(ctx, "DING DING", 300, 420, 110, T - 20.85, hexc("ffd23f"), dur=0.6)


def shot_F3(ctx, t):         # 22.4-23.6  "ROUTER CHECK." (taps clipboard, points at the router)
    T = 22.4 + t
    cam(ctx, 700, 1250, k(t, 0, 1.2, 1.0, 1.08))
    point = T > 22.9

    def g(c):
        disguised(460, 2380, 1.0, ra=(250, -1000) if point else (160, -620), hr="point" if point else "mitt",
                  la=(-120, -620), look=(0.8, -0.8) if point else (0.6, -0.3))(c)
        F.clipboard(c, 460 - 100, 2380 - 640, 0.75, rot=0.1)
    cafe_scene(ctx, T, None, barista_kw=dict(look=(-0.7, 0.3), lid=0.55, glare=0.4, mouth="flat"), table=False,
               gus_draw=g)
    pop_text(ctx, "TAP TAP", 330, 1500, 90, T - 22.5, hexc("ffffff"), dur=0.4)


def shot_F4(ctx, t):         # 23.6-24.2  her: suspicious squint
    T = 23.6 + t
    x, y, s = F.BARISTA
    cam(ctx, x, y - 830 * s, lerp(1.8, 2.15, ease_out(prog(T, 23.6, 23.8))))
    cafe_scene(ctx, T, None, barista_kw=dict(look=(-0.8, 0.4), lid=0.55, glare=1.0, brow=0.25, mouth="frown",
                                              lean=-0.08),
               customer=False, table=False)


def shot_F5(ctx, t):         # 24.2-24.8  him: sweating, the moustache slips
    T = 24.2 + t
    cam(ctx, 470, 2380 - 830, lerp(1.8, 2.1, ease_out(prog(T, 24.2, 24.4))))

    def g(c):
        disguised(460, 2380, 1.0, sweat=1.0, mouth="teeth", look=(0.6, -0.2), lid=0.2,
                  head_tilt=0.04 * math.sin(T * 30))(c)
    cafe_scene(ctx, T, None, barista_kw=dict(), table=False, customer=False, gus_draw=g)


def shot_F6(ctx, t):         # 24.8-26.4  ...fine. she slides the folded card over. tiny victory.
    T = 24.8 + t
    cam(ctx, 650, 1300, k(t, 0, 1.6, 1.05, 1.12))
    slide = ease_out(prog(T, 25.0, 25.4))
    got = T > 25.5
    x, y, s = F.BARISTA

    def g(c):
        disguised(460, 2380, 1.0, ra=(200, -700) if got else (230, -600), hr="mitt",
                  la=(-200, -980) if T > 25.8 else (-120, -620), hl="mitt", mouth="grin" if got else "smirk",
                  look=(0.7, 0.2))(c)
        if not got:
            F.pass_card(c, lerp(x - 40, 640, slide), 1350, 0.5, rot=-0.05, open_=0.5)
        else:
            F.pass_card(c, 460 + 200, 2380 - 760, 0.5, rot=-0.2, open_=0.5)
    cafe_scene(ctx, T, None, barista_kw=dict(look=(-0.6, 0.4), lid=0.65, mouth="flat", ra=(lerp(70, -300, slide), -600),
                                              hr="mitt"), table=False, gus_draw=g)
    pop_text(ctx, "YESSS", 760, 600, 120, T - 25.85, hexc("ffd23f"), dur=0.55)


def shot_F7(ctx, t):         # 26.4-28.0  the card unfolds: "buyacoffee"
    T = 26.4 + t
    ctx.set_source_rgb(*hexc("f7e7c4"))
    ctx.paint()
    radial_burst(ctx, 0.5)
    op = ease_out(prog(T, 26.55, 26.9))
    z = lerp(2.3, 2.5, t / 1.6)
    F.pass_card(ctx, W / 2, H / 2, z, rot=-0.04, open_=op)
    for sx, sgn in ((W / 2 - 200 * z, -1), (W / 2 + 200 * z, 1)):
        shape(ctx, ellipse_pts(sx + sgn * 20, H / 2 + 40, 60, 70, 12), C.SKIN, lw=C.LW, amp=0.4, seed=470 + sgn)


def shot_F8(ctx, t):         # 28.0-29.4  deadpan. the moustache falls off.
    T = 28.0 + t
    cam(ctx, 470, 2380 - 840, k(t, 0, 1.4, 1.9, 2.05))
    fall = ease_in(prog(T, 28.5, 28.9))

    def g(c):
        disguised(460, 2380, 1.0, look=(0, 0), lid=0.55, brow=0.15, mouth="flat", stache=0.0)(c)
        mx, my = 460 + (0.3 * 34 + 30), 2380 - 768 + fall * 500
        c.save()
        c.translate(mx, my)
        c.rotate(fall * 2.0)
        for sgn in (-1, 1):
            shape(c, [(0, -6), (sgn * 40, -14), (sgn * 78, 4), (sgn * 92, -18), (sgn * 88, 20), (sgn * 40, 18),
                      (0, 10)], hexc("2a1c18"), lw=3, amp=0.5, seed=98 + sgn)
        c.restore()
    cafe_scene(ctx, T, None, barista_kw=dict(), table=False, customer=False, gus_draw=g)
    pop_text(ctx, "fwip", 640, 1500, 90, T - 28.55, hexc("ffffff"), dur=0.5, rot=0.1)


def shot_F9(ctx, t):         # 29.4-31.0  she raises her coffee: cheers.
    T = 29.4 + t
    x, y, s = F.BARISTA
    cam(ctx, x + 20, y - 760 * s, k(t, 0, 1.6, 1.6, 1.75))
    lift = ease_back(prog(T, 29.55, 29.85))

    def mugd(c):
        C.mug(c, x + 110 * s, y + lerp(-560, -980, lift) * s, 0.6, label="$4", steam=1.0)
    cafe_scene(ctx, T, None, barista_kw=dict(look=(-0.5, 0.2), lid=0.55, mouth="smile", brow=-0.15,
                                              ra=(110, lerp(-560, -980, lift)), la=(-70, -580)),
               customer=False, table=False, after_all=mugd)
    if T > 30.0:
        lt = T - 30.0
        ctx.save()
        ctx.identity_matrix()
        r = 40 * ease_back(clamp(lt / 0.2)) * (1 - clamp((lt - 0.5) / 0.2))
        for i in range(8):
            a = i * math.pi / 4
            rr = r if i % 2 == 0 else r * 0.25
            (ctx.move_to if i == 0 else ctx.line_to)(760 + math.cos(a) * rr, 520 + math.sin(a) * rr)
        ctx.close_path()
        ctx.set_source_rgb(1, 1, 1)
        ctx.fill()
        ctx.restore()


def shot_G1(ctx, t):         # 31.0-32.6  fine. b-u-y-a-c-o-f-f-e-e ... CONNECT
    T = 31.0 + t
    word = "buyacoffee"
    n = int(clamp((T - 31.1) / 0.9) * len(word))
    press = clamp((T - 32.2) / 0.05) * (1 - clamp((T - 32.4) / 0.08))
    typing = 31.1 < T < 32.0
    tx = W / 2 + (-120 + 60 * math.sin(T * 40)) if typing else W / 2
    ty = H / 2 + (330 if typing else 150)
    phone_cu(ctx, T, F.screen_password(word[:n], bars=3, highlight=press), s=3.3, rot=0.03,
             thumb=(tx, ty, press if not typing else abs(math.sin(T * 40))))


def shot_G2(ctx, t):         # 32.6-33.8  connecting ... CONNECTED!
    T = 32.6 + t
    ok = T > 33.1
    if ok:
        ctx.set_source_rgb(*hexc("ffe08a"))
        ctx.paint()
        radial_burst(ctx, 1.0)
        C.phone(ctx, W / 2, H / 2 + 60, 3.3 * (1 + 0.04 * math.sin(T * 20)), rot=0.03, screen=F.screen_connected(),
                glow=1.0)
        confetti(ctx, T - 33.1, 1.0, seed=2)
    else:
        phone_cu(ctx, T, F.screen_connecting(T, 32.6), s=3.3, rot=0.03)
    pop_text(ctx, "CONNECTED!", 540, 330, 130, T - 33.1, hexc("4fa83d"), dur=0.7, outline=16)


def shot_G3(ctx, t):         # 33.8-35.4  joy! notifications pour in. bzzt bzzt
    T = 33.8 + t
    gx, gy, gs = F.GUS_T
    cam(ctx, gx + 90, gy - 900 * gs, k(t, 0, 1.6, 1.35, 1.5), shake=3)
    n = 1 + (T - 33.8) * 18
    buzz = math.sin(T * 90) * 6

    def after(c):
        for i in range(int(min(12, (T - 33.9) * 8))):
            a = i * 2.4
            r = 160 + 40 * (i % 3)
            bx = gx + 250 * gs + math.cos(a) * r
            by = gy - 1160 * gs + math.sin(a) * r * 0.8
            C.bubble(c, bx, by, 0.9, ("mail", "heart", "dino")[i % 3], 1.0)
    cafe_scene(ctx, T, dict(face=0.3, look=(0.4, -0.6), lid=0.0, eyes=1.2, sparkle=1.0, brow=-0.2, mouth="grin",
                            ra=(250 + buzz, -1060), la=(-260, -900), hl="spread", badge=False, blush=0.6),
               barista_kw=dict(), phone=F.screen_connected(n, T), after_all=after)
    pop_text(ctx, "BZZT!", 260, 520, 110, (T - 34.0) % 0.5, hexc("ffffff"), dur=0.35)


def shot_G4(ctx, t):         # 35.4-36.6  1% ... 0% ... *bwoomp*
    T = 35.4 + t
    if T < 35.8:
        scr = F.screen_battery(1)
    elif T < 36.15:
        scr = F.screen_battery(0, dim=clamp((T - 35.95) / 0.2) * 0.85)
    else:
        scr = F.screen_dead()
    phone_cu(ctx, T, scr, s=lerp(3.2, 3.5, t / 1.2), rot=0.02, bg_dim=lerp(0.45, 0.75, prog(T, 35.9, 36.2)))
    pop_text(ctx, "0%", 540, 360, 160, T - 35.8, hexc("ff6b5a"), dur=0.5)


def shot_G5(ctx, t):         # 36.6-38.4  his own sad face in the black screen
    T = 36.6 + t
    z = lerp(3.4, 3.9, t / 1.8)

    def reflect(c):
        c.save()
        c.push_group()
        C.gus(c, 0, 230, 0.26, face=0.0, look=(0, 0.1), lid=0.45, brow=0.5, mouth="wobble", badge=False,
              legs=False, la=(-140, -330), ra=(140, -330))
        c.pop_group_to_source()
        c.paint_with_alpha(0.32)
        c.restore()
    phone_cu(ctx, T, F.screen_dead(reflect), s=z, rot=0.0, bg_dim=0.75)


def shot_G6(ctx, t):         # 38.4-40.4  the outlet! ... caged. PAYING CUSTOMERS ONLY. pat pat.
    T = 38.4 + t
    ox, oy = F.OUTLET
    push = ease_out(prog(T, 38.4, 38.6))
    cam(ctx, 960, 1300, lerp(1.1, 1.27, push))
    pat = abs(math.sin((T - 39.4) * 12)) if T > 39.4 else 0

    def after(c):
        # tiny sign above the caged outlet
        shape(c, rect_pts(ox - 160, oy - 210, 320, 100, 8), F.CREAM, lw=4, amp=0.3, seed=480)
        text(c, "PAYING", ox, oy - 178, 36, F.RED, font="Luckiest Guy", seed=481)
        text(c, "CUSTOMERS ONLY", ox, oy - 136, 30, F.RED, font="Luckiest Guy", seed=482)
    cafe_scene(ctx, T, None, barista_kw=dict(look=(0.8, 0.6), lid=0.55, mouth="smile", brow=-0.15,
                                              ra=(160, -620 - 40 * pat) if T > 39.4 else (-70, -580)),
               table=False, customer=False, after_all=after)
    pop_text(ctx, "NOPE.", 540, 330, 150, T - 39.5, hexc("ffffff"), dur=0.7)


def shot_G7(ctx, t):         # 40.4-42.0  mash the power button: boot ... 1% ... Wi-Fi forgotten
    T = 40.4 + t
    if T < 40.75:
        scr = F.screen_dead()
    elif T < 41.25:
        scr = F.screen_boot(T, 40.75)
    else:
        scr = F.screen_nowifi(1, 0, "Network forgotten")
    mash = abs(math.sin(T * 30)) if T < 40.8 else 0
    phone_cu(ctx, T, scr, s=3.3, rot=-0.03, thumb=(W / 2 + 330, H / 2 - 220 + 30 * mash, mash))
    pop_text(ctx, "1%", 540, 330, 150, T - 41.3, hexc("ff6b5a"), dur=0.6)


def shot_G8(ctx, t):         # 42.0-45.0  pull back ... phone up again, waving for signal (= frame 0)
    T = 42.0 + t
    gx, gy, gs = F.GUS_T
    u = ease_io(prog(T, 42.1, 44.3))
    cam(ctx, lerp(gx + 60, 700, u), lerp(gy - 900 * gs, 1460, u), lerp(1.7, 0.9, u))
    p = gus_frame0(T)
    lift = ease_out(prog(T, 42.2, 42.7))
    p["ra"] = (lerp(150, p["ra"][0], lift), lerp(-560, p["ra"][1], lift))
    p["brow"] = lerp(0.5, 0.25, prog(T, 42.0, 43.0))
    cafe_scene(ctx, T, p, barista_kw=dict(), phone=F.screen_nowifi(1, 0))


SHOTS = [
    (0.0, 2.0, shot_A), (2.0, 3.2, shot_B), (3.2, 4.4, shot_C), (4.4, 6.0, shot_D1), (6.0, 7.0, shot_D2),
    (7.0, 8.0, shot_D3), (8.0, 9.4, shot_D4), (9.4, 11.0, shot_D5), (11.0, 12.6, shot_E1), (12.6, 14.2, shot_E2),
    (14.2, 15.4, shot_E3), (15.4, 17.0, shot_E4), (17.0, 19.0, shot_E5), (19.0, 20.8, shot_F1),
    (20.8, 22.4, shot_F2), (22.4, 23.6, shot_F3), (23.6, 24.2, shot_F4), (24.2, 24.8, shot_F5),
    (24.8, 26.4, shot_F6), (26.4, 28.0, shot_F7), (28.0, 29.4, shot_F8), (29.4, 31.0, shot_F9),
    (31.0, 32.6, shot_G1), (32.6, 33.8, shot_G2), (33.8, 35.4, shot_G3), (35.4, 36.6, shot_G4),
    (36.6, 38.4, shot_G5), (38.4, 40.4, shot_G6), (40.4, 42.0, shot_G7), (42.0, DURATION + 1, shot_G8),
]
WHIPS = {11.0, 19.0, 38.4}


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
