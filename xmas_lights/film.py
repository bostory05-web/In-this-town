"""THE BRIGHTEST HOUSE ON THE BLOCK -- Awkward Cartoon Universe. No dialogue: visual comedy + SFX.

Paced like the posted Free Pizza short: ~1.4 s shots, push-in / pull-out zooms, numbered attempt cards,
win -> twist -> payback. The last frame (Gus with his one sad bulb, HER house blazing) equals frame 0, so it loops.
render_frame(n) -> cairo.ImageSurface (1080x1920).
"""
import math
import cairo

from toon import (W, H, FPS, INK, STATE, set_frame, hexc, snoise, noise, clamp, lerp, prog, ease_io, ease_out,
                  ease_in, ease_back, k, track, shape, stroke_path, ellipse_pts, rect_pts, text, noodle, bend)
import cast as C
import street as S

DURATION = 45.0
TAU = 2 * math.pi
RED = hexc("d9302c")
GREEN = hexc("2f8a4a")
LOOK = dict(beanie=RED, scarf=GREEN, badge=False)     # Gus's winter outfit
HER = dict(santa_hat=True, tag="BOSS")
GX, GY, GS = S.GUS_POS
BX, BY, BS = 1880, 2840, 0.85
F0_CAM = (1200, 1800, 0.62)


def per(T, cycles):
    return TAU * cycles * T / DURATION


def phase(T):
    return int(T * 4) % 2          # twinkle (180 swaps per film: loop-safe)


# ------------------------------------------------------------------ helpers (shared look)
def cam(ctx, cx, cy, z, rot=0.0, shake=0.0, clampw=True):
    t = STATE["t"]
    if clampw:      # never show past the edges of the street set
        hw, hh = W / 2 / z, H / 2 / z
        cx = clamp(cx, S.WX0 + hw, S.WX0 + S.WW - hw) if S.WW > 2 * hw else S.WX0 + S.WW / 2
        cy = clamp(cy, S.WY0 + hh, S.WY0 + S.WH - hh)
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


def whip(ctx, lt, d=0.16, color=hexc("2f8a4a")):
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
    g.add_color_stop_rgba(1, 0.02, 0.02, 0.1, 0.35)
    ctx.set_source(g)
    ctx.paint()


def snow_screen(ctx, T, amount=1.0, n=70, seed=0):
    """Foreground snowfall in screen space; every flake repeats a whole number of times per film."""
    if amount <= 0:
        return
    ctx.save()
    ctx.identity_matrix()
    for i in range(n):
        cyc = 4 + int(noise(i, seed + 1) * 4)
        y = (noise(i, seed + 2) * 2100 + T * 2100 * cyc / DURATION) % 2100 - 90
        x = noise(i, seed) * 1180 - 50 + math.sin(per(T, 9 + i % 4) + i) * 24
        r = 4 + 7 * noise(i, seed + 3)
        ctx.arc(x, y, r, 0, TAU)
        ctx.set_source_rgba(1, 1, 1, 0.85 * amount)
        ctx.fill()
    ctx.restore()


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


def white_flash(ctx, a, col=(1, 1, 1)):
    if a <= 0:
        return
    ctx.save()
    ctx.identity_matrix()
    ctx.set_source_rgba(*col, clamp(a))
    ctx.paint()
    ctx.restore()


def thought_bubble(ctx, x, y, w, h, s=1.0, tail=(0, 0)):
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(s, s)
    pts = []
    n = 14
    for i in range(n):
        a = i / n * TAU
        r = 1 + 0.08 * math.sin(a * 7)
        pts.append((math.cos(a) * w / 2 * r, math.sin(a) * h / 2 * r))
    shape(ctx, pts, (1, 1, 1), lw=C.LW + 1, amp=0.6, seed=200)
    for i, r in enumerate((34, 22, 14)):
        tx, ty = lerp(0, tail[0], 0.55 + i * 0.18), lerp(h / 2, tail[1], 0.4 + i * 0.25)
        shape(ctx, ellipse_pts(tx, ty, r, r, 10), (1, 1, 1), lw=C.LW, amp=0.4, seed=201 + i)
    ctx.restore()


def remote(ctx, x, y, s=1.0, rot=0.0, press=0.0):
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(rot)
    ctx.scale(s, s)
    shape(ctx, rect_pts(-34, -90, 68, 180, 16), hexc("2a2a32"), lw=C.LW, amp=0.3, seed=470)
    shape(ctx, ellipse_pts(0, -50 + 4 * press, 20, 20, 10), RED, lw=3.5, amp=0.2, seed=471)
    for i in range(3):
        shape(ctx, ellipse_pts(-14 + i * 14, 10, 6, 6, 8), hexc("8a8f9c"), lw=2, amp=0.1, seed=472 + i)
    ctx.restore()


# ------------------------------------------------------------------ scene builder
def gus_f0(T):
    """Frame-0 Gus: holding his single bulb, staring at HER house (loop-safe)."""
    sway = math.sin(per(T, 6))
    return dict(LOOK, face=0.35, look=(0.85, -0.35 + 0.05 * sway), lid=0.35, brow=0.25, mouth="frown",
                ra=(170, -560), la=(-140, -330))


def lone_in_hand(ctx, gx, gy, gs, ra, on=1.0):
    S.lone_bulb(ctx, gx + (ra[0] + 5) * gs, gy + ra[1] * gs + 20, on, 1.3 * gs / 0.9)


def street_scene(ctx, T, her=1, her_on=1.0, gus_lvl=0, gus_bulb=1.0, sun=0.0, city=1.0, trophy=True, sign=True,
                 gus=None, gus_xy=None, boss=None, boss_xy=None, santa=None, extra_back=None, extra_front=None,
                 dark=0.0, snow=1.0):
    S.blit(ctx, S.street())
    S.skyline(ctx, city, T)
    a, b = S.houses()
    S.blit(ctx, a)
    S.blit(ctx, b)
    if her and her_on > 0:
        S.window_glow(ctx, "her", her_on)
        S.house_bloom(ctx, "her", her_on * (1.0 + 0.5 * (her >= 2)))
        ctx.push_group()
        S.her_lights(ctx, her, phase(T))
        ctx.pop_group_to_source()
        ctx.paint_with_alpha(her_on)
    if gus_lvl >= 1:
        S.window_glow(ctx, "gus", 1.0)
        S.house_bloom(ctx, "gus", 1.0)
        S.gus_lights(ctx, phase(T + 0.12))
    elif gus_bulb > 0:
        pass
    if extra_back:
        extra_back(ctx)
    if santa is not None:
        inf, sag = santa
        if inf > 0.6 and sag < 0.5:
            S.glow(ctx, 430, 2200, 700, (1, 0.5, 0.45), 0.25)
        S.inflatable_santa(ctx, 430, 2760, 0.85, inf, sag)
    if sign:
        S.lawn_sign(ctx, *S.SIGN)
    if trophy:
        S.trophy(ctx, *S.TROPHY, shine=0.6 + 0.4 * math.sin(per(T, 15)) ** 2)
    if boss is not None:
        bx, by, bs = boss_xy or (BX, BY, BS)
        C.boss(ctx, bx, by, bs, **dict(HER, **boss))
    if gus is not None:
        gx, gy, gs = gus_xy or (GX, GY, GS)
        C.gus(ctx, gx, gy, gs, **gus)
        if gus.get("_bulb", True) and gus_bulb is not None:
            pass
    if extra_front:
        extra_front(ctx)
    S.sun_house(ctx, sun, T)
    if dark > 0:
        ctx.save()
        ctx.identity_matrix()
        ctx.set_source_rgba(0.01, 0.01, 0.05, dark)
        ctx.paint()
        ctx.restore()
    snow_screen(ctx, T, snow)


def g(**kw):
    """Gus kwargs with his outfit."""
    d = dict(LOOK)
    d.update(kw)
    return d


# ------------------------------------------------------------------ shots
def shot_A(ctx, t):          # 0.0-2.0  hook: one sad bulb vs HER house + the trophy (loop point)
    T = t
    cx, cy, z = F0_CAM
    cam(ctx, cx, cy, k(t, 0, 2.0, z, z + 0.03))
    gk = gus_f0(T)
    street_scene(ctx, T, gus=gk, boss=dict(mouth="smile", look=(-0.6, 0)), boss_xy=(BX, BY, BS),
                 extra_front=lambda c: lone_in_hand(c, GX, GY, GS, gk["ra"], 0.75 + 0.25 * math.sin(per(T, 20))))


def shot_B(ctx, t):          # 2.0-3.2  the trophy (push in, gleam)
    T = 2.0 + t
    cam(ctx, 1200, 2470, k(t, 0, 1.2, 1.55, 1.85, ease_out))
    street_scene(ctx, T, gus=None)
    S.glow(ctx, 1200, 2450, 500, (1, 0.85, 0.4), 0.3)
    S.trophy(ctx, *S.TROPHY, shine=1.0)
    stars_ring(ctx, 1200, 2450, T, r=240)


def shot_C(ctx, t):          # 3.2-4.4  Gus: trophy ... his bulb dies (pft) ... determined
    T = 3.2 + t
    cam(ctx, GX + 60, 2150, k(t, 0, 1.2, 1.9, 2.25))
    dead = T > 3.75
    det = T > 4.0
    kw = g(face=0.35, look=(0.9, 0.1) if T < 3.6 else (0.4, 0.8), lid=0.55 if det else 0.2, brow=-0.25 if det else 0.3,
           mouth="teeth" if det else ("O" if dead else "flat"), open_=0.5, ra=(170, -560), la=(-140, -330),
           ear_steam=1.0 if det else 0.0)
    on = 1.0 if T < 3.6 else (0.4 * (int(T * 20) % 2) if T < 3.75 else 0.0)
    street_scene(ctx, T, gus=kw, extra_front=lambda c: lone_in_hand(c, GX, GY, GS, kw["ra"], on))
    if dead and T < 4.2:
        lt = T - 3.75
        bx, by = GX + 175 * GS, GY - 560 * GS + 40
        for j in range(3):
            ctx.arc(bx + 10 * j - 10, by - 40 - lt * 160 - j * 20, 12 + lt * 40, 0, TAU)
            ctx.set_source_rgba(0.6, 0.6, 0.65, 0.6 * (1 - lt / 0.45))
            ctx.fill()


def ladder(ctx, x0, y0, x1, y1):
    for dx in (-45, 45):
        stroke_path(ctx, [(x0 + dx, y0), (x1 + dx, y1)], 12, hexc("b0b5c0"), amp=0.4, seed=480 + dx)
    for i in range(1, 9):
        u = i / 9
        x, y = lerp(x0, x1, u), lerp(y0, y1, u)
        stroke_path(ctx, [(x - 45, y), (x + 45, y)], 9, hexc("b0b5c0"), amp=0.3, seed=490 + i)


def light_ball(ctx, x, y, s=1.0, T=0.0):
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(s, s)
    for i in range(4):
        a0 = i * 0.8
        pts = [(math.cos(a0 + j * 0.9) * 60, math.sin(a0 + j * 1.3) * 50) for j in range(6)]
        S.bulb_string(ctx, pts, 30, phase(T), 0.8, seed=i, sag=6)
    ctx.restore()


def shot_D1(ctx, t):         # 4.4-6.0  ATTEMPT #1: up the ladder, throw 100 strands -> lit
    T = 4.4 + t
    cam(ctx, 560, 1900, k(t, 0, 1.6, 0.82, 0.9))
    thrown = ease_out(prog(T, 5.1, 5.45))
    lit = T > 5.45

    def back(c):
        ladder(c, 820, 2300, 760, 1660)
    gk = g(face=-0.3, look=(-0.6, -0.6), lid=0.2, brow=-0.1, mouth="grin" if lit else "teeth",
           ra=(-110, -620) if T < 5.1 else (-330, -900), la=(-300, -690) if T < 5.1 else (-150, -400))
    street_scene(ctx, T, gus_lvl=1 if lit else 0, gus=gk, gus_xy=(790, 2080, 0.72), extra_back=back, boss=None,
                 trophy=False, sign=False)
    if T < 5.45:
        bx = lerp(790 - 215 * 0.72, 560, thrown)
        by = lerp(2080 - 700 * 0.72, 1500, thrown) - math.sin(thrown * math.pi) * 260
        light_ball(ctx, bx, by, 1.0 + thrown * 0.6, T)
    white_flash(ctx, 0.7 * (1 - prog(T, 5.45, 5.75)) if T > 5.45 else 0)
    chapter(ctx, "ATTEMPT #1", t)


def shot_D2(ctx, t):         # 6.0-7.0  proud (+100 LIGHTS)
    T = 6.0 + t
    cam(ctx, 760, 2100, k(t, 0, 1.0, 0.85, 0.92))
    street_scene(ctx, T, gus_lvl=1, gus=g(face=0.2, look=(0.4, -0.3), lid=0.55, brow=-0.2, mouth="grin",
                                          la=(-150, -420), ra=(150, -420), sparkle=1),
                 boss=None, sign=False)
    pop_text(ctx, "+100 LIGHTS!", W / 2, 330, 110, T - 6.15, dur=0.85)


def shot_D3(ctx, t):         # 7.0-8.2  her: smirk ... remote ... CLICK -> x1000 (fast zoom-out)
    T = 7.0 + t
    out = ease_in(prog(T, 7.55, 7.75))
    cam(ctx, lerp(BX, 1450, out), lerp(2150, 1700, out), lerp(1.7, 0.58, out), shake=14 if T > 7.6 else 0)
    press = T > 7.5
    lvl = 2 if T > 7.6 else 1
    def front(c):
        hx, hy = BX + 230 * BS, BY - 640 * BS
        remote(c, hx, hy - 40, 1.0, rot=0.2, press=1.0 if press else 0.0)
        C.hand(c, (hx, hy + 20), "thumb", 78, color=C.B_SKIN)
    street_scene(ctx, T, her=lvl, gus_lvl=1, gus=g(face=0.3, look=(0.8, -0.3), lid=0.3, mouth="grin"),
                 boss=dict(mouth="smile", look=(-0.5, 0.1), lid=0.6, brow=-0.15, ra=(230, -620), hr="none",
                           glare=0.4), extra_front=front)
    if T > 7.6:
        radial_burst(ctx, 1 - prog(T, 7.6, 8.2), cx=W / 2 + 200, cy=600)
        pop_text(ctx, "x1000", W / 2 + 120, 360, 150, T - 7.65, color=hexc("ff5fd2"), dur=0.6)


def shot_D4(ctx, t):         # 8.2-9.4  blinded ... sunglasses
    T = 8.2 + t
    cam(ctx, GX + 40, 2150, k(t, 0, 1.2, 1.95, 2.15), shake=6 if T < 8.6 else 0)
    sh = T > 8.75
    kw = g(face=0.45, look=(0.9, -0.2), lid=0.92 if not sh else 0.3, brow=0.35, mouth="frown" if not sh else "flat",
           ra=(150, -900) if T < 8.75 else (80, -820), la=(-140, -330), hr="spread", shades=1.0 if sh else 0.0,
           hair_up=0.3)
    street_scene(ctx, T, her=2, gus_lvl=1, gus=kw)
    ctx.save()
    ctx.identity_matrix()
    g_ = cairo.LinearGradient(W, 0, 0, 0)
    g_.add_color_stop_rgba(0, 1, 0.97, 0.85, 0.75)
    g_.add_color_stop_rgba(1, 1, 0.97, 0.85, 0.15)
    ctx.set_source(g_)
    ctx.paint()
    ctx.restore()


def shot_D5(ctx, t):         # 9.4-10.6  shades off, fists, ear steam (push in)
    T = 9.4 + t
    cam(ctx, GX + 50, 2140, k(t, 0, 1.2, 1.9, 2.4, ease_out))
    kw = g(face=0.3, look=(0.85, -0.1), lid=0.6, brow=-0.3, mouth="teeth", ra=(170, -620), la=(-170, -600),
           hr="mitt", hl="mitt", ear_steam=1.0, shiver=0.6 if T > 9.9 else 0.0)
    street_scene(ctx, T, her=2, gus_lvl=1, gus=kw)


def shot_E1(ctx, t):         # 10.6-12.2  ATTEMPT #2: inflate a GIANT Santa (tilt up as it grows)
    T = 10.6 + t
    inf = ease_back(prog(T, 10.9, 11.9), 1.4)
    cam(ctx, 620, lerp(2450, 1950, ease_io(prog(T, 10.9, 11.9))), lerp(1.0, 0.66, ease_io(prog(T, 10.9, 11.9))))
    pump = math.sin(T * 26)

    def front(c):
        px, py = 900, 2960
        stroke_path(c, [(px - 20, py - 60), (700, py + 40), (500, py - 20)], 12, hexc("2a2a2a"), amp=0.6, seed=500)
        shape(c, rect_pts(px - 40, py - 200, 80, 200, 10), RED, lw=C.LW, amp=0.4, seed=501)
        stroke_path(c, [(px, py - 200), (px, py - 260 - 40 * pump)], 10, amp=0.3, seed=502)
        stroke_path(c, [(px - 60, py - 260 - 40 * pump), (px + 60, py - 260 - 40 * pump)], 14, amp=0.3, seed=503)
    street_scene(ctx, T, her=2, gus_lvl=1, santa=(max(0.02, inf), 0.0), trophy=False,
                 gus=g(face=-0.2, look=(-0.6, -0.8), lid=0.2, mouth="teeth", la=(-60, -560 - 40 * pump),
                       ra=(60, -560 - 40 * pump), squash=1 - 0.05 * pump),
                 gus_xy=(1060, 3000, 0.8), extra_front=front)
    chapter(ctx, "ATTEMPT #2", t)


def shot_E2(ctx, t):         # 12.2-13.6  wide: giant Santa; Gus points at her, smug
    T = 12.2 + t
    cam(ctx, 1150, 1950, k(t, 0, 1.4, 0.6, 0.64))
    street_scene(ctx, T, her=2, gus_lvl=1, santa=(1.0, 0.0),
                 gus=g(face=0.4, look=(0.9, 0), lid=0.55, brow=-0.15, mouth="smirk", ra=(330, -560), hr="point"),
                 boss=dict(mouth="flat", look=(-0.7, -0.4), lid=0.65))


def laser_show(ctx, T, amount=1.0):
    if amount <= 0:
        return
    x0, x1, top, peak = S.HER_HOUSE
    ox, oy = (x0 + x1) / 2, peak - 60
    cols = [hexc("3bff6f"), hexc("ff3b8c"), hexc("3bc4ff"), hexc("ffe03b")]
    ctx.save()
    ctx.set_operator(cairo.OPERATOR_ADD)
    for i in range(6):
        a = -math.pi / 2 + math.sin(T * (1.7 + i * 0.3) + i * 1.3) * 1.1
        ex, ey = ox + math.cos(a) * 4000, oy + math.sin(a) * 4000
        for w, al in ((40, 0.15), (16, 0.4), (6, 0.9)):
            ctx.move_to(ox, oy)
            ctx.line_to(ex, ey)
            ctx.set_source_rgba(*cols[i % 4], al * amount)
            ctx.set_line_width(w)
            ctx.stroke()
    ctx.restore()


def reindeer(ctx, x, y, s=1.0, T=0.0):
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(s, s)
    gl = (1, 0.85, 0.45)
    S.glow(ctx, 0, 0, 220, gl, 0.25)
    leg = math.sin(T * 14) * 20
    pts = [[(-90, 0), (90, 0)], [(90, 0), (130, -70)], [(130, -70), (170, -60)], [(120, -70), (100, -130)],
           [(100, -130), (80, -160)], [(100, -130), (130, -150)], [(-70, 0), (-90 - leg, 80)], [(-40, 0), (-30 + leg, 80)],
           [(50, 0), (40 - leg, 80)], [(80, 0), (90 + leg, 80)], [(-90, 0), (-120, -30)]]
    for p in pts:
        stroke_path(ctx, p, 14, (1, 0.8, 0.35), amp=0.4, seed=520)
        stroke_path(ctx, p, 6, (1, 1, 0.85), amp=0.4, seed=520)
    shape(ctx, ellipse_pts(172, -60, 12, 12, 8), RED, lw=0, amp=0)
    S.glow(ctx, 172, -60, 50, (1, 0.2, 0.2), 0.7)
    ctx.restore()


def shot_E3(ctx, t):         # 13.6-15.0  her answer: LASER SHOW + flying light reindeer
    T = 13.6 + t
    cam(ctx, 1500, lerp(1900, 1350, ease_io(prog(T, 13.6, 15.0))), lerp(0.62, 0.52, ease_io(prog(T, 13.6, 15.0))))
    las = prog(T, 13.85, 14.05)

    def back(c):
        laser_show(c, T, las)
        for i in range(3):
            u = prog(T, 14.0 + i * 0.12, 15.0 + i * 0.12)
            if u > 0:
                rx = lerp(1900, 300, u) - i * 260
                ry = lerp(700, -100, u) + math.sin(u * 5) * 40 + i * 30
                reindeer(c, rx, ry, 0.9, T)
    street_scene(ctx, T, her=2, gus_lvl=1, santa=(1.0, 0.0), extra_back=back, trophy=True,
                 gus=g(face=0.4, look=(0.9, -0.8), lid=0.0, brow=0.4, mouth="O", eyes=1.25, ra=(150, -400)),
                 boss=dict(mouth="smile", look=(0.3, -0.6), lid=0.55, ra=(200, -780), hr="thumb"))
    S.glow(ctx, 1850, 700, 600, (1, 1, 1), 0.3 * las * (1 - prog(T, 14.1, 14.5)))


def shot_E4(ctx, t):         # 15.0-16.4  a laser slices the Santa -- POP -- it flops onto Gus
    T = 15.0 + t
    cam(ctx, 700, 2350, k(t, 0, 1.4, 0.72, 0.8), shake=16 if 15.35 < T < 15.7 else 0)
    cut = T > 15.3
    sag = ease_in(prog(T, 15.35, 16.0))

    def back(c):
        if T < 15.4:
            u = prog(T, 15.0, 15.35)
            ox, oy = 1850, 740
            px, py = lerp(1100, 380, u), lerp(1300, 2050, u)
            a = math.atan2(py - oy, px - ox)
            c.save()
            c.set_operator(cairo.OPERATOR_ADD)
            for w, al in ((40, 0.2), (16, 0.5), (6, 1)):
                c.move_to(ox, oy)
                c.line_to(ox + math.cos(a) * 3000, oy + math.sin(a) * 3000)
                c.set_source_rgba(0.25, 1, 0.45, al)
                c.set_line_width(w)
                c.stroke()
            c.restore()

    def flop(c):        # the Santa tips over toward Gus while it deflates
        if sag < 0.85:
            c.save()
            c.translate(430, 2760)
            c.rotate(sag * 1.25)
            c.translate(-430, -2760)
            S.inflatable_santa(c, 430, 2760, 0.85, 1.0, sag * 0.7)
            c.restore()
        else:           # a red puddle with Gus's legs sticking out
            for lx in (790, 870):
                noodle(c, [(lx, 2880), (lx + 14, 2975)], 30, C.PANTS, ink=C.LW, seed=lx)
                shape(c, ellipse_pts(lx + 34, 2972, 40, 17, 10), C.SHOE, lw=C.LW, amp=0.4, seed=lx + 1)
            shape(c, [(520, 2900), (600, 2780), (760, 2730), (940, 2750), (1060, 2830), (1080, 2900), (900, 2930),
                      (700, 2935)], RED, lw=C.LW, amp=1.5, seed=620)
            shape(c, rect_pts(560, 2840, 470, 40, 16), (1, 1, 1), lw=C.LW, amp=1.0, seed=621)
            shape(c, ellipse_pts(1000, 2770, 90, 60, 14), hexc("f7d1aa"), lw=C.LW, amp=0.8, seed=622)
            for ex in (975, 1030):
                stroke_path(c, [(ex - 12, 2760), (ex + 12, 2760)], 6, amp=0.3, seed=623)
            shape(c, ellipse_pts(1000, 2820, 80, 30, 12), (1, 1, 1), lw=C.LW, amp=0.8, seed=624)
            sh = ease_out(prog(T, 16.05, 16.35))
            if sh > 0:   # muffled wiggle
                c.save()
                c.translate(800, 2800)
                c.scale(1, 1 + 0.06 * math.sin(T * 30))
                c.restore()
    gk = g(face=0.3, look=(-0.4, -0.9), lid=0.0, eyes=1.25, brow=0.5, mouth="scream", hair_up=0.8,
           ra=(160, -900), la=(-160, -900), hr="spread", hl="spread") if sag > 0.2 else \
        g(face=0.3, look=(-0.5, -0.8), lid=0.1, brow=0.3, mouth="O", ra=(150, -400))
    street_scene(ctx, T, her=2, gus_lvl=1, santa=None, trophy=False, extra_back=back,
                 gus=gk if sag < 0.85 else None, gus_xy=(830, 2960, 0.8), extra_front=flop)
    if cut:
        pop_text(ctx, "POP!", W / 2 - 120, 360, 150, T - 15.32, color=RED, dur=0.6)
    if T > 15.95:
        pop_text(ctx, "pfffft...", W / 2 + 60, 520, 70, T - 15.95, color=(1, 1, 1), dur=0.45, outline=10)


def shot_E5(ctx, t):         # 16.4-18.0  her: sip of cocoa ... points at the trophy
    T = 16.4 + t
    cam(ctx, 1640, 2250, k(t, 0, 1.6, 1.1, 1.2))
    sip = T < 17.1
    def front(c):
        if sip:
            C.mug(c, BX - 60, BY - 700 * BS, 0.55, label="#1", steam=1.0)
    street_scene(ctx, T, her=2, gus_lvl=1, trophy=True, sign=False,
                 boss=dict(mouth="smile", look=(-0.6, 0.2), lid=0.75 if sip else 0.5, brow=-0.1,
                           la=(-60, -640) if sip else (-330, -520), hl="mitt" if sip else "point"),
                 extra_front=front)
    if not sip:
        stars_ring(ctx, 1200, 2450, T, r=200)


def mini_house(ctx, x, y, s, rays=0.0):
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(s, s)
    if rays:
        for i in range(10):
            a = i * TAU / 10
            stroke_path(ctx, [(math.cos(a) * 120, -100 + math.sin(a) * 120), (math.cos(a) * 200, -100 + math.sin(a) * 200)],
                        8, hexc("ffc21f"), amp=0.4, seed=530 + i)
    shape(ctx, rect_pts(-80, -120, 160, 120, 4), hexc("ffe27a"), lw=4, amp=0.4, seed=535)
    shape(ctx, [(-100, -120), (0, -210), (100, -120)], hexc("4f3a32"), lw=4, amp=0.4, seed=536, smooth=False)
    ctx.restore()


def shot_F1(ctx, t):         # 18.0-19.6  THE MASTER PLAN (thought bubble: plug the house into the power plant)
    T = 18.0 + t
    cam(ctx, GX + 120, 2100, k(t, 0, 1.6, 1.25, 1.33))
    street_scene(ctx, T, her=2, gus_lvl=1,
                 gus=g(face=0.3, look=(0.5, -0.9), lid=0.55, brow=-0.25, mouth="smirk", la=(-140, -330),
                       ra=(60, -760), hr="mitt"))
    pop = ease_back(clamp((T - 18.15) / 0.25))
    if pop > 0.01:
        bx, by = 600, 760
        ctx.save()
        ctx.identity_matrix()
        ctx.translate(bx, by)
        ctx.scale(pop, pop)
        ctx.translate(-bx, -by)
        thought_bubble(ctx, bx, by, 760, 470, 1.0, tail=(-200, 420))
        # power plant icon -> cord -> tiny house with rays
        shape(ctx, [(bx - 300, by + 120), (bx - 280, by - 20), (bx - 300, by - 90), (bx - 170, by - 90),
                    (bx - 190, by - 20), (bx - 170, by + 120)], hexc("9aa0ae"), lw=4, amp=0.4, seed=540)
        text(ctx, "ZAP", bx - 235, by + 30, 34, hexc("e6b422"), outline=4, seed=541)
        cord = [(bx - 170, by + 90), (bx - 60, by + 150), (bx + 40, by + 60), (bx + 120, by + 120)]
        stroke_path(ctx, cord, 9, hexc("e2731c"), amp=0.6, seed=542)
        mini_house(ctx, bx + 210, by + 150, 0.9, rays=1.0 if T > 18.8 else 0.0)
        ctx.restore()
    chapter(ctx, "THE MASTER PLAN", t, dur=1.6)


def runner(T, x, y, s=0.8, cycle=10):
    ph = math.sin(T * cycle)
    return dict(LOOK, face=0.6, look=(0.9, 0), lid=0.3, brow=-0.3, mouth="teeth", lean=0.12,
                lf=(-55 + 70 * ph, 0), rf=(55 - 70 * ph, -20 * max(0, ph)), la=(-200, -560), ra=(220, -520),
                hl="mitt", hr="mitt")


def shot_F2(ctx, t):         # 19.6-21.0  running the extension cord across town to the power plant
    T = 19.6 + t
    gx = lerp(-200, 1050, prog(T, 19.6, 21.0))
    cam(ctx, gx + 260, 1950, 0.7, clampw=False)
    S.power_plant(ctx, T)
    gy = S.GROUND_Y + 330
    stroke_path(ctx, [(-3000, gy - 20), (gx - 400, gy - 30), (gx - 180, gy - 60), (gx + 120, gy - 380)], 12,
                hexc("e2731c"), amp=1.0, seed=550)
    bob = abs(math.sin(T * 10)) * 30
    C.gus(ctx, gx, gy - bob, 0.85, **runner(T, gx, gy))
    S.spool(ctx, gx + 200, gy - 480 - bob, 0.8, rot=T * 12)
    snow_screen(ctx, T)


def shot_F3(ctx, t):         # 21.0-22.2  CU: the plug goes into the giant socket -- CLUNK, sparks
    T = 21.0 + t
    cam(ctx, 1450, 2200, k(t, 0, 1.2, 2.1, 2.3), shake=12 if 21.55 < T < 21.85 else 0, clampw=False)
    S.power_plant(ctx, T)
    u = ease_in(prog(T, 21.2, 21.55))
    py = lerp(2420, 2220, u)
    stroke_path(ctx, [(1300, 2800), (1420, 2600), (1450, py + 50)], 16, hexc("e2731c"), amp=0.6, seed=551)
    S.plug(ctx, 1450, py, 1.4)
    C.hand(ctx, (1520, py + 30), "mitt", 79)
    if T > 21.55:
        lt = T - 21.55
        for i in range(10):
            a = i * TAU / 10 + lt * 3
            r = 80 + lt * 500
            ctx.move_to(1450 + math.cos(a) * r * 0.5, 2100 + math.sin(a) * r * 0.5)
            ctx.line_to(1450 + math.cos(a) * r, 2100 + math.sin(a) * r)
        ctx.set_source_rgba(1, 0.85, 0.2, 1 - clamp(lt / 0.6))
        ctx.set_line_width(10)
        ctx.stroke()
        pop_text(ctx, "CLUNK!", W / 2, 360, 140, lt, color=hexc("ffd23f"), dur=0.6)
    snow_screen(ctx, T)


def shot_F4(ctx, t):         # 22.2-23.2  back home: the lever marked MAX
    T = 22.2 + t
    cam(ctx, 860, 2420, k(t, 0, 1.0, 1.05, 1.2))
    down = ease_in(prog(T, 22.65, 22.85))

    def front(c):
        S.big_lever(c, 1080, 2930, 1.0, down=down)
    hy = lerp(-930, -700, down)
    street_scene(ctx, T, her=2, gus_lvl=1, trophy=False, sign=False, extra_front=front,
                 gus=g(face=0.5, look=(0.7, -0.3), lid=0.5, brow=-0.3, mouth="grin", ra=(340, hy), la=(300, hy + 30),
                       shades=1.0), gus_xy=(760, 2960, 0.9))
    if down > 0.95:
        pop_text(ctx, "CLICK", W / 2, 330, 110, T - 22.85, color=(1, 1, 1), dur=0.4)


def shot_F5(ctx, t):         # 23.2-24.8  BLINDING. the house becomes the sun. YESSS
    T = 23.2 + t
    sun = ease_out(prog(T, 23.25, 23.7))
    cx, cy, z = F0_CAM
    cam(ctx, 1000, 1950, lerp(0.75, 0.56, ease_out(prog(T, 23.2, 24.8))), shake=20 * (1 - prog(T, 23.3, 24.4)))
    street_scene(ctx, T, her=2, gus_lvl=1, sun=sun,
                 gus=g(face=0.2, look=(0.3, -0.5), lid=0.3, mouth="grin", shades=1.0, la=(-230, -950), ra=(230, -950),
                       hl="mitt", hr="mitt", sparkle=1))
    white_flash(ctx, 0.9 * (1 - prog(T, 23.25, 23.6)) if T > 23.25 else 0)
    pop_text(ctx, "YESSS!", W / 2, 330, 150, T - 23.6, color=hexc("ffd23f"), dur=1.1)


def shot_F6(ctx, t):         # 24.8-26.0  her: blasted by the light -- hair blown, mug drops
    T = 24.8 + t
    cam(ctx, BX - 40, 2120, k(t, 0, 1.2, 1.7, 1.95), shake=10)
    drop = prog(T, 25.2, 25.6)

    def front(c):
        mx = BX - 60
        my = BY - 700 * BS + drop * drop * 900
        C.mug(c, mx, my, 0.55, label="#1", steam=0.0)
    street_scene(ctx, T, her=2, gus_lvl=1, sun=1.0, trophy=False, sign=False,
                 boss=dict(roar=0.8, look=(-0.6, 0), lid=0.0, brow=0.4, hive_blow=lerp(0.2, 0.55, prog(T, 24.8, 25.4)),
                           la=(-60, -640) if drop == 0 else (-260, -800), hl="spread", ra=(260, -800), hr="spread"),
                 extra_front=front)
    white_flash(ctx, 0.35)


def shot_F7(ctx, t):         # 26.0-27.6  slow-mo: Gus reaches for the trophy, victory glow
    T = 26.0 + t
    cam(ctx, 1050, 2350, k(t, 0, 1.6, 1.0, 1.12))
    walk = prog(T, 26.0, 27.6)
    gx = lerp(820, 960, walk)
    street_scene(ctx, T, her=2, gus_lvl=1, sun=0.65, sign=False,
                 gus=g(face=0.5, look=(0.9, -0.1), lid=0.3, mouth="grin", shades=1.0, ra=(lerp(200, 330, walk), -640),
                       hr="spread", sparkle=1, lf=(-55 + 30 * math.sin(T * 3), 0), rf=(55 - 30 * math.sin(T * 3), 0)),
                 gus_xy=(gx, 2960, 0.9))
    S.glow(ctx, 1200, 2450, 420, (1, 0.9, 0.5), 0.4)
    stars_ring(ctx, 1200, 2450, T * 0.5, r=220)


def shot_G1(ctx, t):         # 27.6-28.8  the city goes dark, block by block
    T = 27.6 + t
    city = 1 - prog(T, 27.75, 28.55)
    flick = 1.0 if T < 28.3 else (0.5 + 0.5 * (int(T * 24) % 2) if T < 28.6 else 0.0)
    cam(ctx, 950, 1450, k(t, 0, 1.2, 0.8, 0.86))
    street_scene(ctx, T, her=2 if T < 28.6 else 0, her_on=1.0 if T < 28.6 else 0, gus_lvl=1 if T < 28.6 else 0,
                 sun=0.5 * flick, city=city, trophy=False, sign=False)
    if T > 28.6:
        ctx.save()
        ctx.identity_matrix()
        ctx.set_source_rgba(0, 0, 0.03, 0.8)
        ctx.paint()
        ctx.restore()


def blackout_eyes(ctx, x, y, s, T, blink_t, kind="gus", look=(0.0, 0.0)):
    ctx.save()
    ctx.identity_matrix()
    ctx.translate(x, y)
    ctx.scale(s, s)
    bl = 1.0
    for bt in blink_t:
        if bt <= T < bt + 0.14:
            bl = abs(math.cos((T - bt) / 0.14 * math.pi))
    for ex, rx, ry in ((-60, 46, 54), (60, 40, 48)):
        ctx.save()
        ctx.translate(ex, 0)
        ctx.scale(1, max(0.05, bl))
        if kind == "her":
            octo = [(math.cos(a) * 66, math.sin(a) * 62) for a in [i * math.pi / 4 + math.pi / 8 for i in range(8)]]
            shape(ctx, octo, None, lw=8, line=C.B_PINK, amp=0.4, seed=560, smooth=False)
        shape(ctx, ellipse_pts(0, 0, rx, ry, 14), (1, 1, 1), lw=0, amp=0.3, seed=561)
        ctx.arc(look[0] * 18, look[1] * 18, 14, 0, TAU)
        ctx.set_source_rgb(*INK)
        ctx.fill()
        ctx.restore()
    ctx.restore()


def shot_G2(ctx, t):         # 28.8-30.2  BLACKOUT. just eyes, blinking. crickets.
    T = 28.8 + t
    ctx.set_source_rgb(0.0, 0.0, 0.02)
    ctx.paint()
    blackout_eyes(ctx, 360, 900, 1.1, T, (29.2, 29.75), "gus", look=(0.2 if T < 29.5 else 0.8, 0))
    if T > 29.4:
        blackout_eyes(ctx, 760, 820, 1.0, T, (29.9,), "her", look=(-0.6, 0))
    pop_text(ctx, "...", W / 2, 1400, 130, T - 29.0, color=(1, 1, 1), dur=1.2, outline=0)


def shot_G3(ctx, t):         # 30.2-31.6  VROOM: her generator. Only HER house is lit in the whole city.
    T = 30.2 + t
    run = T > 30.55
    cam(ctx, 1500, 1900, k(t, 0, 1.4, 0.66, 0.6))

    def front(c):
        S.generator(c, 2230, 2980, 0.9, run=1.0 if run else 0.0, T=T)
    street_scene(ctx, T, her=2 if run else 0, her_on=1.0 if run else 0.0, gus_lvl=0, city=0.0, trophy=True,
                 sign=False, extra_front=front,
                 boss=dict(mouth="smile", look=(-0.6, 0), lid=0.6, ra=(260, -330) if run else (300, -200), hr="mitt"),
                 gus=g(face=0.3, look=(0.9, -0.2), lid=0.0, eyes=1.2, mouth="O", ra=(150, -400)), dark=0.0)
    if not run:
        white_flash(ctx, 0.85, (0, 0, 0.03))
    else:
        # darkness everywhere except her side
        ctx.save()
        ctx.identity_matrix()
        g_ = cairo.LinearGradient(0, 0, W, 0)
        g_.add_color_stop_rgba(0, 0, 0, 0.04, 0.82)
        g_.add_color_stop_rgba(0.45, 0, 0, 0.04, 0.7)
        g_.add_color_stop_rgba(0.62, 0, 0, 0.04, 0.0)
        ctx.set_source(g_)
        ctx.paint()
        ctx.restore()
        pop_text(ctx, "VROOOM!", W / 2 + 120, 330, 120, T - 30.6, color=hexc("e6b422"), dur=0.8)


def shot_G4(ctx, t):         # 31.6-33.2  she lifts the trophy in the only light on the block
    T = 31.6 + t
    cam(ctx, 1560, 2250, k(t, 0, 1.6, 0.95, 1.05))
    lift = ease_back(prog(T, 31.75, 32.15))

    def front(c):
        if lift > 0:
            S.trophy(c, 1700, lerp(2760, 1880, lift), 0.8, shine=1.0, podium=False)
        S.generator(c, 2230, 2980, 0.9, run=1.0, T=T)
    street_scene(ctx, T, her=2, gus_lvl=0, city=0.0, trophy=lift <= 0, sign=False, extra_front=front,
                 boss=dict(mouth="smile", look=(0.0, -0.8), lid=0.5, la=(lerp(-170, -110, lift), lerp(-330, -1110, lift)),
                           ra=(lerp(170, 110, lift), lerp(-330, -1110, lift)), hl="mitt", hr="mitt"),
                 boss_xy=(1700, 2900, 0.85))
    ctx.save()
    ctx.identity_matrix()
    g_ = cairo.LinearGradient(0, 0, W, 0)
    g_.add_color_stop_rgba(0, 0, 0, 0.04, 0.85)
    g_.add_color_stop_rgba(0.3, 0, 0, 0.04, 0.0)
    ctx.set_source(g_)
    ctx.paint()
    ctx.restore()
    if lift > 0.5:
        confetti(ctx, T - 31.9, 1.0, seed=3)
    blackout_eyes(ctx, 120, 1250, 0.7, T, (32.4,), "gus", look=(0.8, -0.2))


def shot_G5(ctx, t):         # 33.2-34.6  the mailbox: ELECTRIC BILL
    T = 33.2 + t
    cam(ctx, 520, 2640, k(t, 0, 1.4, 1.35, 1.5))
    env = prog(T, 33.5, 33.8)

    def front(c):
        S.mailbox(c, 360, 3120, 1.1, flag=1.0, open_=env)
        if env > 0:
            ex = lerp(300, 520, ease_out(prog(T, 33.6, 34.0)))
            ey = lerp(2640, 2470, ease_out(prog(T, 33.6, 34.0)))
            shape(c, rect_pts(ex - 130, ey - 80, 260, 160, 8), (1, 1, 1), lw=C.LW, amp=0.4, seed=570)
            stroke_path(c, [(ex - 130, ey - 80), (ex, ey), (ex + 130, ey - 80)], 4, amp=0.3, seed=571)
            text(c, "ELECTRIC", ex, ey + 30, 34, RED, outline=4, seed=572)
            text(c, "BILL", ex, ey + 64, 30, RED, outline=4, seed=573)
    street_scene(ctx, T, her=1, gus_lvl=0, city=1.0, trophy=False, sign=False, extra_front=front,
                 gus=g(face=0.4, look=(-0.3, 0.2) if T < 33.9 else (0.2, -0.2), lid=0.3, brow=0.25, mouth="flat",
                       ra=(-80, -560) if T > 33.9 else (-260, -560), hr="mitt"),
                 gus_xy=(700, 3180, 0.95))


def shot_G6(ctx, t):         # 34.6-36.4  the bill unrolls ... and unrolls ... $999,999.99
    T = 34.6 + t
    roll = ease_out(prog(T, 34.75, 35.9))
    cam(ctx, lerp(820, 1350, roll), lerp(2820, 2650, roll), lerp(1.2, 0.62, roll))
    L = 80 + roll * 2600

    def front(c):
        S.bill_roll(c, 820, 3060, L, 1.0)
    shock = T > 35.5
    street_scene(ctx, T, her=1, gus_lvl=0, city=1.0, trophy=False, sign=False, extra_front=front,
                 gus=g(face=0.5, look=(0.9, 0.3), lid=0.0, eyes=1.3 if shock else 1.0, pupil=0.6 if shock else 1.0,
                       brow=0.5, mouth="scream" if shock else "O", open_=0.8, hair_up=1.0 if shock else 0.2,
                       ra=(160, -560), la=(120, -540)),
                 gus_xy=(700, 3180, 0.95))
    if T > 35.2:
        lt = T - 35.2
        ctx.save()
        ctx.identity_matrix()
        sc = max(0.01, ease_back(clamp(lt / 0.2)))
        ctx.translate(W / 2, 360)
        ctx.scale(sc, sc)
        shape(ctx, rect_pts(-420, -110, 840, 220, 16), (1, 1, 1), lw=8, amp=0.5, seed=580)
        text(ctx, "TOTAL DUE:", 0, -50, 52, INK, font="Fredoka", seed=581)
        text(ctx, "$999,999.99", 0, 40, 104, RED, outline=8, seed=582)
        ctx.restore()


def shot_H1(ctx, t):         # 36.4-38.2  the whole street, holding candles, glaring at Gus
    T = 36.4 + t
    cam(ctx, 1200, 2720, k(t, 0, 1.8, 0.82, 0.92))
    ctx.save()
    S.blit(ctx, S.street())
    S.skyline(ctx, 0.0, T)
    a, b = S.houses()
    S.blit(ctx, a)
    S.blit(ctx, b)
    ctx.restore()
    ctx.save()
    ctx.identity_matrix()
    ctx.set_source_rgba(0, 0, 0.04, 0.75)
    ctx.paint()
    ctx.restore()
    for i, who in enumerate((0, 1, 2, 3, 5)):
        x = 600 + i * 300
        y = 3300 + (i % 2) * 40
        ph = math.sin(T * 2 + i)
        C.coworker(ctx, x, y, 0.95, who, eyes="dot", mouth="frown", look=(-0.6, 0), ra=(70, -180), hr="mitt",
                   bob=4 * ph)
        S.candle(ctx, x + 70 * 0.95, y - 200 * 0.95, 1.0, T, seed=i)
        # angry brows
        for sx in (-1, 1):
            stroke_path(ctx, [(x + sx * 70 * 0.95, y - 525 * 0.95), (x + sx * 18 * 0.95, y - 505 * 0.95)], 9,
                        amp=0.3, seed=590 + i)
    snow_screen(ctx, T, 0.6)


def shot_H2(ctx, t):         # 38.2-39.6  SNIP: they cut his cord. his house goes dark.
    T = 38.2 + t
    cam(ctx, 760, 2900, k(t, 0, 1.4, 1.5, 1.65))
    street_scene(ctx, T, her=1, gus_lvl=1 if T < 38.75 else 0, city=1.0, trophy=False, sign=False)
    cut = T > 38.7
    yy = 3000
    if not cut:
        stroke_path(ctx, [(300, yy - 20), (760, yy), (1300, yy - 10)], 14, hexc("e2731c"), amp=0.6, seed=600)
    else:
        sep = ease_out(prog(T, 38.7, 39.0)) * 40
        stroke_path(ctx, [(300, yy - 20), (740 - sep, yy + sep * 0.5)], 14, hexc("e2731c"), amp=0.6, seed=600)
        stroke_path(ctx, [(780 + sep, yy + sep * 0.5), (1300, yy - 10)], 14, hexc("e2731c"), amp=0.6, seed=601)
        for i in range(6):
            a = i * TAU / 6
            r = 20 + (T - 38.7) * 300
            ctx.move_to(760 + math.cos(a) * r * 0.5, yy + math.sin(a) * r * 0.5)
            ctx.line_to(760 + math.cos(a) * r, yy + math.sin(a) * r)
        ctx.set_source_rgba(1, 0.85, 0.2, 1 - clamp((T - 38.7) / 0.4))
        ctx.set_line_width(7)
        ctx.stroke()
    op = 0.9 if not cut else 0.05
    noodle(ctx, [(1350, 2560), (1200, 2780), (1060, 2880)], 46, C.CREW[1]["shirt"], ink=C.LW, seed=602)
    S.scissors(ctx, 1010, 2900, 1.5, open_=op, rot=math.pi - 0.38)
    C.hand(ctx, (1060, 2880), "mitt", 603, color=C.CREW[1]["skin"])
    if cut:
        pop_text(ctx, "SNIP!", W / 2, 360, 140, T - 38.72, color=(1, 1, 1), dur=0.6)


def shot_H3(ctx, t):         # 39.6-41.4  alone in the dark. he plugs his one bulb back in. a tear. (push in)
    T = 39.6 + t
    cam(ctx, GX + 60, 2160, k(t, 0, 1.8, 1.65, 2.1))
    on = 0.0 if T < 40.2 else (0.4 * (int(T * 16) % 2) if T < 40.45 else 0.85)
    kw = g(face=0.35, look=(0.3, 0.5), lid=0.55, brow=0.45, mouth="wobble", ra=(170, -560), la=(-140, -330))
    street_scene(ctx, T, her=1, gus_lvl=0, city=1.0, gus=kw,
                 extra_front=lambda c: lone_in_hand(c, GX, GY, GS, kw["ra"], on))
    if T > 40.6:          # single tear rolls down
        u = prog(T, 40.6, 41.3)
        tx, ty = GX + (0.35 * 34 - 56) * GS, GY + (-858 + 50 + u * 120) * GS
        shape(ctx, [(tx, ty - 22), (tx + 12, ty), (tx, ty + 10), (tx - 12, ty)], C.SWEAT, lw=3, amp=0.3, seed=610)


def shot_H4(ctx, t):         # 41.4-45.0  NEXT YEAR... pull back to frame 0
    T = 41.4 + t
    u = ease_io(prog(T, 41.4, 43.6))
    cx, cy, z = F0_CAM
    cam(ctx, lerp(GX + 60, cx, u), lerp(2160, cy, u), lerp(2.1, z, u))
    gk = gus_f0(T)
    street_scene(ctx, T, gus=gk, boss=dict(mouth="smile", look=(-0.6, 0)), boss_xy=(BX, BY, BS),
                 extra_front=lambda c: lone_in_hand(c, GX, GY, GS, gk["ra"], 0.75 + 0.25 * math.sin(per(T, 20))))
    if 41.7 < T < 43.4:
        lt = T - 41.7
        a = clamp(lt / 0.25) * (1 - clamp((lt - 1.4) / 0.3))
        ctx.save()
        ctx.identity_matrix()
        ctx.push_group()
        text(ctx, "NEXT YEAR...", W / 2, 300, 96, (1, 1, 1), outline=14, rot=-0.03, wobble=1.0, seed=9)
        ctx.pop_group_to_source()
        ctx.paint_with_alpha(a)
        ctx.restore()


SHOTS = [
    (0.0, 2.0, shot_A), (2.0, 3.2, shot_B), (3.2, 4.4, shot_C), (4.4, 6.0, shot_D1), (6.0, 7.0, shot_D2),
    (7.0, 8.2, shot_D3), (8.2, 9.4, shot_D4), (9.4, 10.6, shot_D5), (10.6, 12.2, shot_E1), (12.2, 13.6, shot_E2),
    (13.6, 15.0, shot_E3), (15.0, 16.4, shot_E4), (16.4, 18.0, shot_E5), (18.0, 19.6, shot_F1),
    (19.6, 21.0, shot_F2), (21.0, 22.2, shot_F3), (22.2, 23.2, shot_F4), (23.2, 24.8, shot_F5),
    (24.8, 26.0, shot_F6), (26.0, 27.6, shot_F7), (27.6, 28.8, shot_G1), (28.8, 30.2, shot_G2),
    (30.2, 31.6, shot_G3), (31.6, 33.2, shot_G4), (33.2, 34.6, shot_G5), (34.6, 36.4, shot_G6),
    (36.4, 38.2, shot_H1), (38.2, 39.6, shot_H2), (39.6, 41.4, shot_H3), (41.4, DURATION + 1, shot_H4),
]
WHIPS = {10.6, 18.0, 33.2}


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
