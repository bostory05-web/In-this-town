"""REPLY ALL -- Awkward Cartoon Universe. No dialogue: pure visual comedy + SFX.

The last frame (cursor on Send, Reply All to 347 people... again) loops straight back into frame 0.
render_frame(n) -> cairo.ImageSurface (1080x1920).
"""
import math
import cairo

from toon import (W, H, FPS, INK, STATE, set_frame, hexc, snoise, noise, clamp, lerp, prog, ease_io, ease_out,
                  ease_in, ease_back, k, track, shape, stroke_path, ellipse_pts, rect_pts, text, text_width)
import cast as C
import office as O

DURATION = 30.4
TOTAL = 347


# ------------------------------------------------------------------ helpers
def cam(ctx, cx, cy, z, rot=0.0, shake=0.0):
    t = STATE["t"]
    ctx.translate(W / 2 + snoise(t * 31, 1) * shake, H / 2 + snoise(t * 29, 2) * shake)
    ctx.rotate(rot)
    ctx.scale(z, z)
    ctx.translate(-cx, -cy)


def pop_text(ctx, s, x, y, size, lt, color=hexc("ffd23f"), rot=-0.08, dur=0.9, outline=14):
    """Comic SFX lettering that pops in (ease_back) and fades out."""
    if lt < 0 or lt > dur:
        return
    sc = max(0.01, ease_back(clamp(lt / 0.18)) * (1 + 0.05 * math.sin(lt * 30)))
    a = 1 - clamp((lt - dur + 0.2) / 0.2)
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(sc, sc)
    ctx.push_group()
    text(ctx, s, 0, 0, size, color, outline=outline, rot=rot, wobble=1.5, seed=len(s))
    ctx.pop_group_to_source()
    ctx.paint_with_alpha(a)
    ctx.restore()


def speed_lines(ctx, amount, horizontal=True, seed=0, color=(1, 1, 1)):
    if amount <= 0:
        return
    t = STATE["t"]
    for i in range(16):
        y = (noise(i, seed) * H)
        x0 = ((noise(i, 3) * 2000 + t * 3000) % 2400) - 600
        ctx.set_source_rgba(*color, 0.55 * amount)
        ctx.set_line_width(4 + noise(i, 5) * 6)
        ctx.set_line_cap(cairo.LINE_CAP_ROUND)
        if horizontal:
            ctx.move_to(W - x0, y)
            ctx.line_to(W - x0 + 220 + noise(i) * 260, y)
        else:
            ctx.move_to(y * W / H, x0)
            ctx.line_to(y * W / H, x0 + 300)
        ctx.stroke()


def radial_burst(ctx, amount, cx=W / 2, cy=H / 2, color=(1, 0.85, 0.3)):
    if amount <= 0:
        return
    t = STATE["t"]
    ctx.save()
    ctx.translate(cx, cy)
    for i in range(18):
        a = i * math.pi * 2 / 18 + t * 0.6
        ctx.move_to(math.cos(a - 0.06) * 200, math.sin(a - 0.06) * 200)
        ctx.line_to(math.cos(a) * 2000, math.sin(a) * 2000)
        ctx.line_to(math.cos(a + 0.06) * 200, math.sin(a + 0.06) * 200)
        ctx.close_path()
    ctx.set_source_rgba(*color, 0.35 * amount)
    ctx.fill()
    ctx.restore()


def flash(ctx, a, color=(1, 1, 1)):
    if a > 0:
        ctx.set_source_rgba(*color, clamp(a))
        ctx.paint()


def confetti(ctx, t, amount=1.0, seed=0):
    cols = [hexc(h) for h in ("ffd23f", "e2508f", "4fa83d", "3a6fd8", "dc4a34", "ffffff")]
    for i in range(70):
        x = (noise(i, seed) * 1400 - 160 + math.sin(t * 2 + i) * 40)
        y = (noise(i, seed + 1) * 600 - 300 + t * (500 + noise(i, 2) * 500)) % 2200 - 140
        ctx.save()
        ctx.translate(x, y)
        ctx.rotate(t * (3 + noise(i, 4) * 6) + i)
        ctx.scale(1, abs(math.sin(t * 6 + i)) + 0.2)
        ctx.rectangle(-12, -7, 24, 14)
        ctx.set_source_rgba(*cols[i % len(cols)], amount)
        ctx.fill()
        ctx.restore()


# ------------------------------------------------------------------ "SEEN BY" counter
SEEN_KEYS = [(3.4, 0), (5.1, 3), (7.1, 48), (9.6, 97), (10.6, 156), (11.6, 233), (12.6, 318), (13.6, 346),
             (17.04, 346), (17.08, 347)]


def seen(T):
    if T <= SEEN_KEYS[0][0]:
        return 0
    for (t0, v0), (t1, v1) in zip(SEEN_KEYS, SEEN_KEYS[1:]):
        if T <= t1:
            return int(round(lerp(v0, v1, (T - t0) / (t1 - t0))))
    return TOTAL


def counter(ctx, T):
    if not (3.45 <= T < 18.4):
        return
    ctx.save()
    ctx.identity_matrix()
    _counter(ctx, T)
    ctx.restore()


def _counter(ctx, T):
    n = seen(T)
    a = clamp((T - 3.45) / 0.15) * (1 - clamp((T - 18.2) / 0.2))
    pop = max(0.01, ease_back(clamp((T - 3.45) / 0.25)))
    hot = n >= 346
    ctx.save()
    ctx.translate(W / 2, 170)
    ctx.scale(pop, pop)
    if hot:
        sc = 1 + 0.06 * math.sin(T * 18)
        ctx.scale(sc, sc)
    ctx.push_group()
    shape(ctx, rect_pts(-330, -70, 660, 140, 40), hexc("dc4a34") if hot else (1, 1, 1), lw=7, amp=0.4, seed=900)
    # eye icon
    ex = -250
    shape(ctx, [(ex - 50, 0), (ex, -32), (ex + 50, 0), (ex, 32)], (1, 1, 1), lw=5, amp=0.3, seed=901)
    ctx.arc(ex, 0, 16, 0, 2 * math.pi)
    ctx.set_source_rgb(*INK)
    ctx.fill()
    col = (1, 1, 1) if hot else INK
    text(ctx, "SEEN BY", -90, 0, 48, col, font="Luckiest Guy", seed=11)
    text(ctx, f"{n}/{TOTAL}", 175, 0, 60, hexc("ffd23f") if hot else hexc("dc4a34"), outline=10 if hot else 0,
         font="Luckiest Guy", seed=12)
    ctx.pop_group_to_source()
    ctx.paint_with_alpha(a)
    ctx.restore()
    if 13.6 <= T < 16.8:
        lt = T - 13.6
        pop_text(ctx, "ONLY ONE LEFT...", W / 2, 290, 56, lt, hexc("ffd23f"), rot=0.0, dur=3.2, outline=10)


# ------------------------------------------------------------------ the computer close-up
FIRST = dict(title="New Message", subject="lol", body="my boss is a dinosaur")
LAST = dict(title="RE: lol", subject="RE: lol", body="she's STILL a dinosaur")
SCR_X, SCR_Y, SCR_W, SCR_H = 60, 230, 960, 1180
SEND_POS = (SCR_X + 40 + SCR_W * 0.15, SCR_Y + SCR_H * 0.9)     # centre of the Send button (world)


def computer_cu(ctx, T, mail, typed=None, cursor=None, click=0.0, sent=0.0, hot_to=0.0, reply=False,
                hand_press=0.0):
    ctx.set_source_rgb(*hexc("cfa06a"))
    ctx.paint()
    ctx.set_source_rgb(*hexc("ead39f"))
    ctx.rectangle(-400, -600, 1900, 1900)
    ctx.fill()
    shape(ctx, rect_pts(SCR_X - 40, SCR_Y - 40, SCR_W + 80, SCR_H + 90, 24), O.MON, lw=6, amp=0.4, seed=910)
    ctx.save()
    ctx.rectangle(SCR_X, SCR_Y, SCR_W, SCR_H)
    ctx.clip()
    ctx.translate(SCR_X, SCR_Y)
    cur = None if cursor is None else (cursor[0] - SCR_X, cursor[1] - SCR_Y)
    O.email_screen(ctx, SCR_W, SCR_H, "ALL STAFF (347)", mail["subject"], mail["body"], typed=typed, cursor=cur,
                   click=click, sent=sent, hot_to=hot_to, title=mail["title"], reply=reply)
    ctx.restore()
    # screen glare
    ctx.move_to(SCR_X + SCR_W * 0.62, SCR_Y)
    ctx.line_to(SCR_X + SCR_W * 0.8, SCR_Y)
    ctx.line_to(SCR_X + SCR_W * 0.55, SCR_Y + SCR_H)
    ctx.line_to(SCR_X + SCR_W * 0.37, SCR_Y + SCR_H)
    ctx.close_path()
    ctx.set_source_rgba(1, 1, 1, 0.06)
    ctx.fill()
    # desk, keyboard, Gus's hand on the mouse
    shape(ctx, rect_pts(-200, 1560, 1500, 800), O.DESK, lw=6, amp=0.4, seed=911)
    C.keyboard(ctx, 420, 1720, 700)
    mx, my = 900 + (cursor[0] - SEND_POS[0]) * 0.12 if cursor else 900, 1720
    shape(ctx, ellipse_pts(mx, my, 70, 95, 16), hexc("e9ebf0"), lw=6, amp=0.4, seed=912)
    stroke_path(ctx, [(mx, my - 95), (mx, my - 30)], 4, amp=0, seed=0)
    C.noodle(ctx, [(mx + 40, my + 260), (mx + 20, my + 140), (mx + 10, my + 60)], 70, C.CARDI, ink=6, seed=913)
    shape(ctx, ellipse_pts(mx, my + 10 + hand_press * 10, 62, 58, 14), C.SKIN, lw=6, amp=0.4, seed=914)
    shape(ctx, rect_pts(mx - 44, my - 70 + hand_press * 18, 28, 60, 14), C.SKIN, lw=5, amp=0.4, seed=915)


def shot_A(ctx, t):          # 0.0-1.5  SEND. (the loop point)
    T = t
    cam(ctx, 540, 960, k(t, 0, 1.5, 1.0, 1.06))
    press = clamp(t / 0.12) * (1 - clamp((t - 0.25) / 0.12))
    computer_cu(ctx, T, FIRST, cursor=SEND_POS, click=1.0 + clamp((t - 0.25) / 0.1), sent=1.0 if t > 0.3 else 0.0,
                hand_press=press)
    # paper plane flies out of the screen at the viewer
    if 0.3 < t < 1.4:
        u = ease_in(prog(t, 0.3, 1.25))
        C.paper_plane(ctx, lerp(300, 820, u), lerp(1260, 380, u), lerp(1.0, 6.0, u), lerp(-0.5, -0.9, u))
    pop_text(ctx, "WHOOSH!", 760, 700, 90, t - 0.35, hexc("ffffff"), rot=-0.12, dur=0.9)


def chair_back(ctx, x, y, s=1.0):
    shape(ctx, rect_pts(x - 170 * s, y - 560 * s, 340 * s, 520 * s, 60 * s), hexc("3b3f4c"), lw=C.LW, amp=0.5, seed=920)


def gus_desk_scene(ctx, T, gus_kw, glow=1.0, mon_text=True):
    O.blit(ctx, O.gus_cubicle())
    O.clock_hands(ctx, 1050, 260, 70, T)
    chair_back(ctx, 760, 1500)
    C.gus(ctx, 760, 1880, 1.0, **gus_kw)
    shape(ctx, rect_pts(-20, 1500, 1440, 700), O.DESK, lw=C.LW, amp=0.5, seed=921)
    stroke_path(ctx, [(-20, 1524), (1440, 1524)], 4, O.DESK_DK, amp=0.3, seed=922)
    O.monitor_back(ctx, 260, 1170, 420, 290, seed=923)
    C.mug(ctx, 1180, 1560, 0.9, hexc("9be3ff"), label="", steam=0.7)
    C.keyboard(ctx, 520, 1580, 380, 0.9)
    if glow:
        g = cairo.RadialGradient(260, 1250, 0, 260, 1250, 900)
        g.add_color_stop_rgba(0, 0.7, 0.85, 1.0, 0.16 * glow)
        g.add_color_stop_rgba(1, 0.7, 0.85, 1.0, 0)
        ctx.set_source(g)
        ctx.paint()


def shot_B(ctx, t):          # 1.5-3.1  smug lean-back ... then a glance at the screen
    T = 1.5 + t
    cam(ctx, 700, 1150, k(t, 0, 1.6, 1.0, 1.1))
    glance = ease_io(prog(T, 2.3, 2.45))
    drop = ease_io(prog(T, 2.55, 2.75))
    gus_desk_scene(ctx, T, dict(
        face=-0.35, look=(lerp(0.2, -0.9, glance), lerp(-0.3, 0.2, glance)), lid=lerp(0.45, 0.2, drop),
        mouth="grin" if drop < 0.5 else "flat", brow=lerp(0.15, -0.1, drop), lean=-0.06 * (1 - drop),
        la=(-185, -900), ra=(180, -905), hl="mitt", hr="mitt", head_tilt=-0.05 * (1 - drop) + 0.04 * drop,
        sparkle=0.0 if drop else 1.0))
    if T < 2.3:
        pop_text(ctx, "*whistles*", 980, 780, 50, T - 1.6, hexc("ffffff"), rot=0.1, dur=0.8, outline=10)


def shot_C(ctx, t):          # 3.1-4.1  push in: To: ALL STAFF (347)
    T = 3.1 + t
    u = ease_io(prog(t, 0, 0.55))
    chip = (SCR_X + 330, SCR_Y + 150)
    cx, cy = lerp(540, chip[0], u), lerp(960, chip[1], u)
    cam(ctx, cx, cy, lerp(1.06, 2.2, u), shake=6 * clamp((t - 0.55) / 0.1))
    computer_cu(ctx, T, FIRST, sent=1.0, hot_to=clamp((t - 0.35) / 0.2))


def shot_D(ctx, t):          # 4.1-5.1  the scream
    T = 4.1 + t
    z = 1.0 + 0.12 * ease_out(clamp(t / 0.15))
    cam(ctx, 540, 960, z, shake=18 * clamp((t - 0.1) / 0.1))
    ctx.set_source_rgb(*hexc("fbe08a"))
    ctx.paint()
    radial_burst(ctx, 1.0, color=(1, 0.95, 0.75))
    shock = ease_back(clamp((t - 0.05) / 0.18))
    C.gus(ctx, 540, 960 + 840 * 2.2 - 120, 2.2, face=0.0, eyes=lerp(1.0, 1.38, shock), pupil=lerp(1, 0.4, shock),
          lid=0.0, hair_up=shock, mouth="scream", open_=lerp(0.4, 1.15, shock), brow=-0.32, brow_y=30 * shock,
          sweat=1.0, pale=0.35 * shock, la=(-220, -700), ra=(220, -720), hl="spread", hr="spread")


# ------------------------------------------------------------------ the open office
ROW_PEOPLE = {0: [0, 2, 4, 1], 1: [3, 5, 0, 2, 4], 2: [1, None, 5]}   # None = Gus's empty desk / Gus himself
O.ROWS[2] = (1700, 480, 0.95, [400, 1150, 1900])
GUS_X = 1150


def office_scene(ctx, T, mode, gus_draw=None, boss_kw=None, notify_t0=5.2):
    """mode: 'work' | 'notify' | 'laugh' | 'cheer'."""
    O.blit(ctx, O.office_wide_back())
    O.clock_hands(ctx, 1260, 260, 60, T)
    # boss inside her glass office
    if boss_kw is not None:
        bx = boss_kw.pop("x", 1960)
        by = boss_kw.pop("y", 1180)
        O.rectf(ctx, 1760, 1000, 420, 40, O.DESK, seed=930)
        C.boss(ctx, bx, by, 0.42, **boss_kw)
        O.monitor_back(ctx, 2120, 870, 150, 105, seed=931)
    O.glass_front(ctx)

    def people(r):
        def draw(c, i, x, waist, s):
            who = ROW_PEOPLE[r][i] if i < len(ROW_PEOPLE[r]) else i
            if who is None:
                if gus_draw:
                    gus_draw(c, x, waist, s)
                return
            ph = noise(i, r) * 0.6
            kw = {}
            if mode == "work":
                kw = dict(look=(0.6 if i % 2 else -0.6, 0.2))
            elif mode == "notify":
                lt = T - (notify_t0 + ph + r * 0.25)
                kw = dict(look=(0.6 if i % 2 else -0.6, 0.2 if lt < 0 else -0.6),
                          eyes="dot" if lt < 0.3 else "wide", mouth="flat" if lt < 0.3 else "O")
            elif mode == "laugh":
                kw = dict(eyes="happy", cheer=1, bob=abs(math.sin(T * 14 + i * 2)) * 10,
                          ra=(150, -420), hr="mitt")
            elif mode == "cheer":
                kw = dict(eyes="happy", cheer=1, bob=abs(math.sin(T * 12 + i * 2)) * 22,
                          la=(-170, -640 - 30 * math.sin(T * 12 + i)), ra=(170, -650 - 30 * math.cos(T * 12 + i)))
            C.coworker(c, x, waist, s, who, **kw)
            if mode == "laugh":
                C.paper_sheet(c, x + 150 * s, waist - 430 * s, s * 0.9, rot=0.15 * math.sin(T * 9 + i), seed=i + r)
            if mode == "notify":
                lt = T - (notify_t0 + ph + r * 0.25)
                if lt > 0:
                    a = clamp(lt / 0.1) * (1 - clamp((lt - 1.1) / 0.3))
                    C.bubble(c, x + 120 * s, waist - 700 * s - 30 * ease_out(clamp(lt / 0.3)),
                             s * ease_back(clamp(lt / 0.2)) * 1.2, "dino", a)
        return draw

    for r in range(3):
        O.cubicle_row(ctx, r, people=people(r))


def gus_in_office(pose):
    def draw(c, x, waist, s):
        C.gus(c, x + pose.get("dx", 0), waist + 330 * s + pose.get("dy", 0), s,
              **{k_: v for k_, v in pose.items() if k_ not in ("dx", "dy")})
    return draw


def shot_E(ctx, t):          # 5.1-7.1  pings everywhere; the boss strolls in with her coffee; Gus springs up
    T = 5.1 + t
    cam(ctx, 1550, 1150, 0.85, shake=4 * clamp((t - 1.3) / 0.1) * (1 - clamp((t - 1.6) / 0.2)))
    jump = ease_out(prog(T, 6.35, 6.6)) - ease_in(prog(T, 6.75, 7.1)) * 0.2
    bwalk = prog(T, 5.1, 7.1)
    office_scene(ctx, T, "notify", gus_draw=gus_in_office(dict(
        dy=-320 * jump, face=0.5, look=(0.6, -0.4), eyes=1.25, pupil=0.5, lid=0, hair_up=0.8, mouth="scream",
        open_=0.7, sweat=1, la=(-200, -720), ra=(200, -740), hl="spread", hr="spread", badge=True)),
        boss_kw=dict(x=lerp(2260, 2010, bwalk), look=(-0.4, 0.2), lid=0.55, la=(-150, -420), ra=(160, -470),
                     y=1180 + 6 * abs(math.sin(T * 9))))
    # coffee in the boss's hand
    C.mug(ctx, lerp(2260, 2010, bwalk) + 160 * 0.42 + 10, 1180 - 470 * 0.42 + 26, 0.32, label="", steam=1.0)
    counter(ctx, T)


def coworker_desk_bg(ctx):
    ctx.set_source_rgb(*O.WALL)
    ctx.paint()
    O.partition(ctx, -40, 380, 1500, 1500, seed=940)
    C.sticky(ctx, 1080, 640, 0.9, 0.1, seed=5)
    C.sticky(ctx, 220, 560, 0.9, -0.1, hexc("ffb3c7"), seed=6)
    ctx.set_source_rgb(*O.CARPET)
    ctx.rectangle(-200, 1880, 1600, 600)
    ctx.fill()


def shot_F(ctx, t):          # 7.1-9.6  belly-slide across the desk, YANK the plug
    T = 7.1 + t
    cam(ctx, 600, 1150, 0.95, shake=14 * clamp((T - 8.55) / 0.05) * (1 - clamp((T - 8.8) / 0.2)))
    coworker_desk_bg(ctx)
    yank = T > 8.55
    off = clamp((T - 8.58) / 0.08)
    reach = ease_io(prog(T, 7.2, 8.3)) * (0 if yank else 1)
    # coworker #0 behind the desk, reaching for her mouse
    C.coworker(ctx, 830, 1360, 0.95, 0, look=(-0.6, 0.2) if not yank else (-0.9, 0.5), eyes="dot" if not yank else "wide",
               mouth="flat" if not yank else "O", ra=(lerp(150, 60, reach), lerp(-380, -170, reach)))
    O.monitor_front(ctx, 420, 760, 420, 290, screen=lambda c, w, h: O.mini_mail(c, w, h), off=off, seed=941)
    O.desk_front(ctx, -40, 1260, 1600, 70, 560, seed=942)
    # socket + cable under the desk
    O.socket(ctx, 1080, 1700, seed=943)
    plug_x, plug_y = (1080, 1700) if not yank else (lerp(1080, 960, ease_out(prog(T, 8.55, 8.8))),
                                                       lerp(1700, 1480, ease_out(prog(T, 8.55, 8.8))))
    stroke_path(ctx, [(420, 1100), (560, 1330), (800, 1520), (plug_x, plug_y)], 9, hexc("2d2f38"), amp=1, seed=944)
    O.rectf(ctx, plug_x - 30, plug_y - 22, 60, 44, (1, 1, 1), lw=4, seed=945, r=6)
    # Gus slides in on his belly across the desk, papers everywhere, then drops and yanks
    if T < 8.3:
        u = ease_out(prog(T, 7.1, 7.9))
        gx = lerp(-300, 760, u)
        ctx.save()
        ctx.translate(gx - 520, 1180)
        ctx.rotate(1.57 + 0.04 * math.sin(T * 30))
        C.gus(ctx, 0, 0, 0.62, face=0.0, look=(0, 0), eyes=1.2, pupil=0.6, lid=0, mouth="teeth", la=(-60, -1100),
              ra=(60, -1120), lf=(-40, 40), rf=(30, 60), hair_up=0.6, brow=0.25)
        ctx.restore()
        for i in range(6):
            pu = prog(T, 7.4 + i * 0.05, 8.3)
            if pu > 0:
                C.paper_sheet(ctx, 500 + i * 70 + pu * 200 * (i - 2.5), 1230 - ease_out(pu) * (300 + i * 60) + pu * pu * 500,
                              0.8, rot=pu * 4 + i, dino=False, seed=i)
        speed_lines(ctx, 1 - prog(T, 7.7, 8.0))
    else:
        dive = ease_io(prog(T, 8.3, 8.5))
        gx, gy = lerp(760, 620, dive), lerp(1240, 2280, dive)
        pull = ease_out(prog(T, 8.55, 8.75))
        C.gus(ctx, gx, gy, 0.85, face=0.6, look=(0.8, 0.4) if not yank else (-0.5, -0.6), eyes=1.15, pupil=0.6,
              lid=0, mouth="teeth" if not yank else "grin", brow=0.3 if not yank else -0.1, lean=-0.1 * pull,
              la=((plug_x - gx) / 0.85 - 40, (plug_y - gy) / 0.85 + 30),
              ra=((plug_x - gx) / 0.85 + 10, (plug_y - gy) / 0.85 - 10), hl="mitt", hr="mitt", sweat=1)
    if yank:
        pop_text(ctx, "YANK!", 860, 1560, 120, T - 8.55, rot=0.1)
        if T > 8.85:
            pop_text(ctx, "?", 1000, 640, 150, T - 8.85, hexc("ffffff"), rot=0.1, dur=1.0)
    counter(ctx, T)


def montage_bg(ctx, tint):
    ctx.set_source_rgb(*tint)
    ctx.paint()
    radial_burst(ctx, 0.6, color=(1, 1, 1))


def shot_G1(ctx, t):         # 9.6-10.6  sticky notes over the glasses
    T = 9.6 + t
    cam(ctx, 540, 960, 1.0 + 0.04 * t)
    montage_bg(ctx, hexc("9fd3ee"))
    slap = [9.85, 10.05, 10.25]
    C.coworker(ctx, 600, 1900, 1.9, 4, look=(0.3, 0.3), eyes="dot", mouth="flat" if T < 9.85 else "wobble")
    for i, ts in enumerate(slap):
        if T > ts:
            C.sticky(ctx, 600 + [-84, 84, 0][i] * 1.9, 1900 - 490 * 1.9 + [0, 0, 40][i], 1.6 + 0.1 * i,
                     [-0.2, 0.15, -0.05][i] * ease_out(clamp((T - ts) / 0.1)), color=[hexc("ffe666"), hexc("ffb3c7"),
                                                                                       hexc("9be3ff")][i],
                     seed=10 + i)
    # Gus's hand slapping in from the left
    hit = min([abs(T - s_) for s_ in slap])
    hx = lerp(420, -200, clamp(hit / 0.12))
    C.noodle(ctx, [(-300, 1500), (hx - 100, 1100), (hx, 1000)], 80, C.CARDI, ink=6, seed=950)
    shape(ctx, ellipse_pts(hx, 1000, 70, 66, 14), C.SKIN, lw=6, amp=0.4, seed=951)
    for i, ts in enumerate(slap):
        pop_text(ctx, "SLAP!", 860, 520 + i * 120, 90, T - ts, rot=0.12 - i * 0.1, dur=0.45)
    counter(ctx, T)


def shot_G2(ctx, t):         # 10.6-11.6  phone into the coffee
    T = 10.6 + t
    cam(ctx, 540, 960, 1.0)
    montage_bg(ctx, hexc("ffc7a8"))
    C.coworker(ctx, 360, 1900, 1.6, 2, look=(0.7, 0.5) if T < 10.85 else (0.9, -0.3),
               mouth="smile" if T < 10.85 else "O", eyes="dot" if T < 10.85 else "wide")
    grab = ease_io(prog(T, 10.8, 11.05))
    drop = ease_in(prog(T, 11.05, 11.25))
    px = lerp(560, 820, grab)
    py = lerp(1300, 980, grab) + drop * 420
    C.mug(ctx, 820, 1600, 2.2, hexc("ffffff"), label="", steam=1.0 if T < 11.25 else 0.3,
          splash=clamp((T - 11.25) / 0.3) * (1 - clamp((T - 11.55) / 0.1)))
    if T < 11.27:
        C.phone(ctx, px, py, 0.95, rot=lerp(0.1, 0.6, grab) + drop * 2,
                screen=lambda c: O.phone_mail(c, "Gus", "lol", show_dino=1.0), glow=1.0 - grab)
        if grab > 0:
            shape(ctx, ellipse_pts(px + 60, py - 40, 66, 62, 14), C.SKIN, lw=6, amp=0.4, seed=960)
            C.noodle(ctx, [(1300, 700), (px + 300, py - 200), (px + 80, py - 50)], 80, C.CARDI, ink=6, seed=961)
    pop_text(ctx, "PLOP!", 820, 1050, 120, T - 11.25, hexc("ffffff"), rot=-0.1, dur=0.6)
    counter(ctx, T)


def printer(ctx, x, y, s=1.0, shake=0.0):
    t = STATE["t"]
    ctx.save()
    ctx.translate(x + math.sin(t * 80) * shake * 6, y)
    ctx.scale(s, s)
    O.rectf(ctx, -260, -300, 520, 300, hexc("e6e8ee"), seed=970, r=20)
    O.rectf(ctx, -200, -360, 400, 70, hexc("cfd3dc"), seed=971, r=10)
    O.rectf(ctx, -220, -150, 440, 30, hexc("3b3f4c"), seed=972, r=8)
    for i in range(3):
        ctx.arc(170 - i * 40, -240, 10, 0, 2 * math.pi)
        ctx.set_source_rgb(*[hexc("4fd166"), hexc("ffd23f"), hexc("ff6b5a")][i])
        ctx.fill()
    ctx.restore()


def shot_G3(ctx, t):         # 11.6-12.6  the printer won't stop
    T = 11.6 + t
    cam(ctx, 540, 1000, 1.0)
    montage_bg(ctx, hexc("d8c3f2"))
    printer(ctx, 540, 1450, 1.4, shake=1.0)
    C.gus(ctx, 540, 2200, 1.05, face=0.0, look=(0, -0.6), eyes=1.15, pupil=0.6, lid=0, mouth="teeth", brow=0.3,
          la=(-330, -470), ra=(330, -480), hl="mitt", hr="mitt", sweat=1, hair_up=0.4, badge=False)
    for i in range(14):
        lt = T - (11.62 + i * 0.065)
        if lt > 0:
            a = noise(i, 3) * 2 * math.pi
            sp = 900 + noise(i, 4) * 900
            C.paper_sheet(ctx, 540 + math.cos(a) * sp * lt, 1060 - 1400 * lt + 1600 * lt * lt + math.sin(a) * 200 * lt,
                          0.9, rot=lt * (6 + i), dino=True, seed=i)
    pop_text(ctx, "BRRRRT!", 540, 700, 110, T - 11.65, hexc("ffd23f"), rot=-0.05, dur=0.95)
    counter(ctx, T)


def shot_H(ctx, t):          # 12.6-14.4  everyone has seen it... except one. She sits. He crouches.
    T = 12.6 + t
    cx = lerp(1550, 1620, ease_io(t / 1.8))
    cam(ctx, cx, 1150, lerp(0.85, 0.9, ease_io(t / 1.8)))
    sit = ease_io(prog(T, 12.9, 13.4))
    reach = ease_io(prog(T, 13.6, 14.2))
    crouch = ease_io(prog(T, 13.7, 14.1))
    office_scene(ctx, T, "laugh", gus_draw=gus_in_office(dict(
        dy=120 * crouch, face=0.6, look=(0.9, -0.5), eyes=1.1, pupil=0.7, lid=0.1 * crouch, mouth="teeth",
        brow=0.35 * crouch, la=(-160, -400), ra=(150, -350), sweat=1, lean=0.25 * crouch)),
        boss_kw=dict(x=1960, y=1180 + 70 * sit, look=(0.6, 0.3), lid=0.55, ra=(lerp(160, 300, reach),
                                                                                lerp(-470, -380, reach))))
    C.mug(ctx, 1840, 1004, 0.32, label="", steam=1.0)
    counter(ctx, T)


def shot_I(ctx, t):          # 14.4-16.8  SLOW-MOTION DIVE
    T = 14.4 + t
    u = t / 2.4
    cam(ctx, 1200 + u * 260, 1150, 0.92)
    O.blit(ctx, O.office_wide_back())
    O.glass_front(ctx, door_label=True)
    O.partition(ctx, -40, 1500, 2500, 900, seed=980)
    # Gus flies horizontally, arms out, in slow motion
    gx = lerp(560, 1700, u)
    gy = 1180 - 80 * math.sin(u * math.pi)
    ctx.save()
    ctx.translate(gx - 520, gy)
    ctx.rotate(1.5 + 0.03 * math.sin(T * 2))
    C.gus(ctx, 0, 0, 0.82, face=0.0, look=(0, -1), eyes=1.3, pupil=0.45, lid=0, mouth="scream", open_=1.1,
          hair_up=1.0, brow=-0.25, sweat=1, la=(-70, -1120), ra=(70, -1140), lf=(-50, 60), rf=(40, 80), hl="spread",
          hr="spread", badge=True)
    ctx.restore()
    for i in range(5):           # floating papers + sweat beads, nearly still
        C.paper_sheet(ctx, 900 + i * 220 + u * 60, 820 + 90 * math.sin(i * 2 + u * 2), 0.7, rot=i + u * 0.6, seed=i)
    ctx.identity_matrix()
    speed_lines(ctx, 0.5, seed=3)
    # slow-mo letterbox + caption
    ctx.set_source_rgb(0, 0, 0)
    ctx.rectangle(0, 0, W, 150)
    ctx.rectangle(0, H - 150, W, 150)
    ctx.fill()
    text(ctx, "NOOOOOOOOO", W / 2, H - 330, 110 + 6 * math.sin(T * 3), hexc("ffd23f"), outline=14,
         wobble=1.2, seed=31, letter_spacing=4)
    counter(ctx, T)


def boss_desk_scene(ctx, T, boss_kw, gus_peek=None, screen_glow=1.0, typing=0.0):
    O.blit(ctx, O.boss_office())
    C.boss(ctx, 700, 1830, 1.0, **boss_kw)
    O.boss_desk(ctx)
    O.monitor_back(ctx, 1080, 1080, 380, 270, seed=990)
    C.mug(ctx, 260, 1500, 1.0, label="#1 BOSS", steam=0.8)
    C.dino_doodle(ctx, 420, 1430, 0.45, color=hexc("e88a3a"))
    # mouse
    shape(ctx, ellipse_pts(950, 1505, 46, 30, 12), hexc("e9ebf0"), lw=C.LW, amp=0.4, seed=991)
    if screen_glow:
        g = cairo.RadialGradient(1050, 1150, 0, 1050, 1150, 900)
        g.add_color_stop_rgba(0, 0.7, 0.85, 1.0, 0.14 * screen_glow)
        g.add_color_stop_rgba(1, 0.7, 0.85, 1.0, 0)
        ctx.set_source(g)
        ctx.paint()
    if gus_peek is not None:
        rise, kw = gus_peek
        C.gus(ctx, 320, 2450 - rise, 1.0, **kw)


def shot_J(ctx, t):          # 16.8-17.8  click.
    T = 16.8 + t
    z = lerp(1.0, 1.35, ease_out(prog(T, 16.8, 17.0)))
    cam(ctx, 660, 1320, z, shake=10 * clamp((T - 17.35) / 0.05) * (1 - clamp((T - 17.6) / 0.15)))
    press = clamp((T - 17.0) / 0.05) * (1 - clamp((T - 17.12) / 0.05))
    boss_desk_scene(ctx, T, dict(look=(0.7, 0.4), lid=0.55, ra=(250, -330 + 12 * press), hr="point"),
                    gus_peek=(clamp((T - 17.35) / 0.04) * 520, dict(face=0.7, look=(0.9, -0.6), eyes=1.25, pupil=0.5,
                                                                      lid=0, mouth="O", hair_up=0.6, sweat=1,
                                                                      squash=0.92)) if T > 17.35 else None)
    pop_text(ctx, "CLICK.", 900, 1380, 100, T - 17.02, hexc("ffffff"), rot=-0.06, dur=0.75)
    if T > 17.35:
        pop_text(ctx, "THUD!", 560, 1760, 90, T - 17.35, rot=0.12, dur=0.45)
    counter(ctx, T)


def shot_K(ctx, t):          # 17.8-20.6  she reads. She looks at him. She types.
    T = 17.8 + t
    cam(ctx, 640, 1180, lerp(1.08, 1.2, t / 2.8))
    to_gus = ease_io(prog(T, 18.7, 18.95)) * (1 - ease_io(prog(T, 19.75, 19.95)))
    typing = T > 20.0
    boss_desk_scene(ctx, T, dict(look=(lerp(0.7, -0.85, to_gus), lerp(0.4, 0.55, to_gus)), lid=lerp(0.55, 0.62, to_gus),
                                 head_turn=-0.4 * to_gus, mouth="flat",
                                 ra=(250 + (12 * math.sin(T * 40) if typing else 0), -330), hr="mitt",
                                 la=(-170, -330 + (10 * math.sin(T * 37) if typing else 0))),
                    gus_peek=(520 + 20 * math.sin(T * 2), dict(face=0.7, look=(0.9, -0.6), eyes=1.15, pupil=0.55,
                                                                 lid=0.0, mouth="wobble", sweat=1, shiver=1.0,
                                                                 blush=0.0, pale=0.25)))
    if 18.95 < T < 19.75:
        pop_text(ctx, "...", 560, 640, 120, T - 18.95, hexc("ffffff"), rot=0, dur=0.8, outline=10)
    if typing:
        pop_text(ctx, "tap tap tap", 960, 1240, 54, T - 20.02, hexc("ffffff"), rot=-0.1, dur=0.6, outline=10)


def shot_L(ctx, t):          # 20.6-22.2  his phone buzzes: the boss replied... to everyone
    T = 20.6 + t
    cam(ctx, 540, 960, lerp(1.0, 1.08, t / 1.6), rot=0.02 * math.sin(T * 50) * (T < 21.2))
    g = cairo.LinearGradient(0, 0, 0, H)
    g.add_color_stop_rgb(0, *hexc("f6e6be"))
    g.add_color_stop_rgb(1, *hexc("9fb3c8"))
    ctx.set_source(g)
    ctx.paint()
    for i in range(8):           # soft bokeh office
        ctx.arc(noise(i, 1) * W, noise(i, 2) * H, 60 + noise(i, 3) * 120, 0, 2 * math.pi)
        ctx.set_source_rgba(1, 1, 1, 0.18)
        ctx.fill()
    opened = T > 21.0
    heart = ease_back(clamp((T - 21.35) / 0.3))
    rawr = ease_back(clamp((T - 21.65) / 0.25))
    shake = math.sin(T * 60) * 6 * (1 - clamp((T - 21.4) / 0.3))
    C.phone(ctx, 540 + shake, 980, 2.5, rot=-0.04,
            screen=(lambda c: O.phone_mail(c, "THE BOSS", "RE: lol  (Reply All)", show_dino=ease_back(clamp((T - 21.05) / 0.3)),
                                           heart_pop=heart, rawr=rawr)) if opened else
            (lambda c: O.phone_mail(c, "THE BOSS", "RE: lol  (Reply All)", show_dino=0)), glow=1.0)
    # his trembling hands
    for sx in (-1, 1):
        hx = 540 + sx * 290 + shake
        C.noodle(ctx, [(540 + sx * 520, 2100), (hx + sx * 60, 1600), (hx, 1300)], 110, C.CARDI, ink=6, seed=1000 + sx)
        shape(ctx, ellipse_pts(hx, 1260, 90, 100, 16), C.SKIN, lw=6, amp=0.4, seed=1002 + sx)
    if not opened:
        pop_text(ctx, "BZZT BZZT", 540, 330, 96, T - 20.62, rot=-0.05, dur=0.4)
        pop_text(ctx, "BZZT BZZT", 540, 330, 96, T - 20.82, rot=0.05, dur=0.2)


def shot_M1(ctx, t):         # 22.2-24.0  the dino hood ... RAWR!
    T = 22.2 + t
    roar = ease_back(clamp((T - 23.0) / 0.2))
    cam(ctx, 700, 1100, lerp(0.95, 1.05, t / 1.8), shake=16 * clamp((T - 23.0) / 0.05) * (1 - clamp((T - 23.6) / 0.3)))
    O.blit(ctx, O.boss_office())
    radial_burst(ctx, roar, cx=700, cy=900, color=(0.55, 0.85, 0.4))
    hood = ease_out(prog(T, 22.35, 22.7))
    arms = ease_back(clamp((T - 22.95) / 0.2))
    C.boss(ctx, 700, 2050, 1.0, hood=hood, roar=roar, lid=lerp(0.55, 0.0, roar), look=(0, 0),
           la=(lerp(-190, -330, arms), lerp(-340, -900, arms)), ra=(lerp(190, 330, arms), lerp(-340, -900, arms)),
           hl="spread" if arms > 0.5 else "mitt", hr="spread" if arms > 0.5 else "mitt")
    O.boss_desk(ctx, top=1700, plate=True)
    pop_text(ctx, "RAWR!!", 700, 420, 190, T - 23.0, hexc("6cc04a"), rot=-0.06, dur=1.2, outline=16)


def shot_M2(ctx, t):         # 24.0-25.6  the whole office goes wild
    T = 24.0 + t
    cam(ctx, 1550, 1150, 0.85)
    relief = ease_out(prog(T, 24.4, 24.8))
    office_scene(ctx, T, "cheer", gus_draw=gus_in_office(dict(
        face=0.2, look=(0.3, -0.4), eyes=1.0, lid=lerp(0.1, 0.35, relief), mouth="wobble" if relief < 0.5 else "grin",
        la=(-170, -640 - 30 * math.sin(T * 12)), ra=(170, -650 - 30 * math.cos(T * 12)), sweat=1 - relief,
        blush=relief, pupil=1.0)),
        boss_kw=dict(x=1960, y=1180, hood=1.0, roar=0.6 + 0.4 * abs(math.sin(T * 6)), lid=0.0,
                     la=(-300, -880), ra=(300, -880), hl="spread", hr="spread"))
    ctx.identity_matrix()
    confetti(ctx, T, 1.0)
    pop_text(ctx, "WOOO!", 300, 430, 110, T - 24.05, hexc("ffd23f"), rot=-0.15, dur=1.5)
    pop_text(ctx, "RAWR!", 820, 640, 90, T - 24.35, hexc("6cc04a"), rot=0.1, dur=1.2)


def shot_N(ctx, t):          # 25.6-27.6  phew. ...then he gets cocky.
    T = 25.6 + t
    cam(ctx, 700, 1150, lerp(1.05, 1.0, t / 2))
    wipe = prog(T, 25.7, 26.3)
    smug = ease_io(prog(T, 26.6, 26.9))
    crack = 26.9 < T < 27.25
    gus_desk_scene(ctx, T, dict(
        face=-0.35, look=(lerp(0.1, -0.8, smug), lerp(-0.3, 0.25, smug)), lid=lerp(0.6, 0.4, smug),
        mouth="smile" if smug < 0.5 else "smirk", brow=lerp(-0.15, 0.2, smug), sparkle=1.0 if T < 26.6 else 0.0,
        la=(lerp(-60, -160, wipe), lerp(-1000, -960, wipe)) if T < 26.4 else ((-150, -640) if not crack else (-30, -650)),
        ra=(150, -560) if not crack else (30, -660), hl="mitt", sweat=1 - clamp(wipe * 1.5), blush=0.4))
    if T < 26.4:
        pop_text(ctx, "phew...", 420, 640, 70, T - 25.7, hexc("ffffff"), rot=-0.1, dur=0.8, outline=10)
    if crack:
        pop_text(ctx, "CRACK!", 980, 1000, 70, T - 26.9, hexc("ffffff"), rot=0.1, dur=0.35, outline=10)


def shot_O(ctx, t):          # 27.6-30.4  he types... Reply All is still on. Cursor -> Send. (loop)
    T = 27.6 + t
    typed = clamp((T - 27.75) / 1.5) * len(LAST["body"])
    move = ease_io(prog(T, 29.4, 30.25))
    start = (SCR_X + SCR_W * 0.72, SCR_Y + SCR_H * 0.55)
    cur = (lerp(start[0], SEND_POS[0], move), lerp(start[1], SEND_POS[1], move))
    z = lerp(1.0, 1.0, 0)
    cam(ctx, 540, 960, z)
    computer_cu(ctx, T, LAST, typed=typed, cursor=cur, reply=True, hot_to=0.0)
    if 29.5 < T:
        # tiny highlight on the To chip that he never notices
        pass


SHOTS = [
    (0.0, 1.5, shot_A), (1.5, 3.1, shot_B), (3.1, 4.1, shot_C), (4.1, 5.1, shot_D), (5.1, 7.1, shot_E),
    (7.1, 9.6, shot_F), (9.6, 10.6, shot_G1), (10.6, 11.6, shot_G2), (11.6, 12.6, shot_G3), (12.6, 14.4, shot_H),
    (14.4, 16.8, shot_I), (16.8, 17.8, shot_J), (17.8, 20.6, shot_K), (20.6, 22.2, shot_L), (22.2, 24.0, shot_M1),
    (24.0, 25.6, shot_M2), (25.6, 27.6, shot_N), (27.6, DURATION + 1, shot_O),
]


def finishing(ctx):
    """Warm grade + soft vignette + faint grain, like the posted episode."""
    ctx.identity_matrix()
    g = cairo.RadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, H * 0.75)
    g.add_color_stop_rgba(0, 0, 0, 0, 0)
    g.add_color_stop_rgba(1, 0.15, 0.08, 0.02, 0.28)
    ctx.set_source(g)
    ctx.paint()
    ctx.set_source_rgba(1.0, 0.92, 0.75, 0.05)
    ctx.paint()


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
            break
    ctx.identity_matrix()
    finishing(ctx)
    return surf
