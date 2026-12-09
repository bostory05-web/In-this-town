"""PARALLEL PARKING -- Awkward Cartoon Universe. No dialogue: visual comedy + SFX.

The last frame (Gus beside a fresh empty spot, ATTEMPT #1) is identical to frame 0, so the short loops.
render_frame(n) -> cairo.ImageSurface (1080x1920).
"""
import math
import cairo

from toon import (W, H, FPS, INK, STATE, set_frame, hexc, snoise, noise, clamp, lerp, prog, ease_io, ease_out,
                  ease_in, ease_back, k, track, shape, stroke_path, ellipse_pts, rect_pts, text, text_width)
import cast as C
import street as S

DURATION = 30.0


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
    ctx.translate(x, y)
    ctx.scale(sc, sc)
    ctx.push_group()
    text(ctx, s, 0, 0, size, color, outline=outline, rot=rot, wobble=1.5, seed=len(s))
    ctx.pop_group_to_source()
    ctx.paint_with_alpha(a)
    ctx.restore()


def radial_burst(ctx, amount, cx=W / 2, cy=H / 2, color=(1, 0.85, 0.3)):
    if amount <= 0:
        return
    t = STATE["t"]
    ctx.save()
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


def firework(ctx, x, y, lt, col):
    if not 0 < lt < 1.2:
        return
    r = ease_out(clamp(lt / 0.7)) * 260
    a = 1 - clamp((lt - 0.6) / 0.6)
    for i in range(16):
        ang = i * math.pi / 8
        ctx.move_to(x + math.cos(ang) * r * 0.6, y + math.sin(ang) * r * 0.6)
        ctx.line_to(x + math.cos(ang) * r, y + math.sin(ang) * r + lt * 40)
        ctx.set_source_rgba(*col, a)
        ctx.set_line_width(8)
        ctx.set_line_cap(cairo.LINE_CAP_ROUND)
        ctx.stroke()


def flash(ctx, a, color=(1, 1, 1)):
    if a > 0:
        ctx.identity_matrix()
        ctx.set_source_rgba(*color, clamp(a))
        ctx.paint()


# ------------------------------------------------------------------ ATTEMPT counter
ATT_KEYS = [(0.0, 1), (3.3, 1), (3.31, 2), (4.4, 2), (4.41, 3), (5.1, 3), (5.11, 4), (5.8, 4), (5.81, 5),
            (6.5, 6), (9.0, 24), (9.6, 24), (11.3, 97), (11.4, 98)]


def attempt(T):
    if T >= ATT_KEYS[-1][0]:
        return ATT_KEYS[-1][1]
    for (t0, v0), (t1, v1) in zip(ATT_KEYS, ATT_KEYS[1:]):
        if T < t1:
            return int(v0 + (v1 - v0) * (T - t0) / (t1 - t0))
    return 1


def counter(ctx, T):
    ctx.save()
    ctx.identity_matrix()
    if T < 18.2:
        n = attempt(T)
        bump = 0.12 * clamp(1 - (T - max(t for t, v in ATT_KEYS if t <= T)) / 0.25) if T > 3.2 and T < 6.6 else 0
        _banner(ctx, f"ATTEMPT #{n}", (1, 1, 1), hexc("dc4a34"), 1 + bump, hot=n >= 98, T=T)
    elif T < 20.8:
        _banner(ctx, "PARKED! ✓", hexc("4fa83d"), (1, 1, 1), max(0.01, ease_back(clamp((T - 18.2) / 0.25))), T=T)
    elif T >= 29.6:
        _banner(ctx, "ATTEMPT #1", (1, 1, 1), hexc("dc4a34"), max(0.01, ease_back(clamp((T - 29.6) / 0.22))), T=T)
    ctx.restore()


def _banner(ctx, label, bg, fg, sc, hot=False, T=0.0):
    ctx.save()
    ctx.translate(W / 2, 170)
    if hot:
        sc *= 1 + 0.05 * math.sin(T * 16)
    ctx.scale(sc, sc)
    bgc = hexc("dc4a34") if hot else bg
    fgc = hexc("ffd23f") if hot else fg
    shape(ctx, rect_pts(-300, -70, 600, 140, 40), bgc, lw=7, amp=0.4, seed=900)
    text(ctx, label, 0, 0, 72, fgc, outline=10 if hot or bg != (1, 1, 1) else 0, seed=11)
    ctx.restore()


# ------------------------------------------------------------------ top-down world
def driver_gus(wheel=0.0, look=0.0, arms_up=0.0):
    return lambda c, x, y: S.gus_from_above(c, x, y, wheel, look, arms_up)


def driver_boss():
    return lambda c, x, y: S.boss_from_above(c, x, y)


def top_world(ctx, T, gus_pose=None, gus_kw=None, boss_pose=None, b_alarm=0.0, spray=0.0, marks=None,
              spot_glow=0.0, blocks=(0,), a_alarm=0.0):
    for b in blocks:
        oy = b * S.BLOCK
        ctx.save()
        ctx.translate(0, oy)
        ctx.set_source_surface(S.street_top(), 0, 0)
        ctx.paint()
        if spot_glow > 0 and b == 0:
            ctx.set_dash([30, 20], T * 60)
            shape(ctx, rect_pts(S.LANE_P - 130, S.SPOT_Y - 270, 260, 540, 30), (1, 1, 0.6, 0.12 * spot_glow), lw=8,
                  line=(1, 0.9, 0.3, spot_glow), amp=0, seed=0)
            ctx.set_dash([])
        S.sign_top(ctx, *S.SIGN)
        if not (b == 0 and spray > 0):
            S.hydrant_top(ctx, *S.HYDRANT)
        S.car_top(ctx, S.LANE_P, S.CAR_A_Y, 0.0, S.CAR_A, "sedan", seed=10, alarm=a_alarm if b == 0 else 0)
        S.car_top(ctx, S.LANE_P, S.CAR_B_Y, 0.0, S.CAR_B, "sedan", seed=20, alarm=b_alarm if b == 0 else 0)
        ctx.restore()
    if marks:
        S.tire_marks(ctx, marks)
    if spray > 0:
        hx, hy = S.HYDRANT
        S.hydrant_top(ctx, hx, hy)
        for i in range(40):
            a = noise(i, 7) * 2 * math.pi
            r = (noise(i, 8) * 260 + (T * 600) % 260) * spray
            ctx.arc(hx + math.cos(a) * r, hy + math.sin(a) * r, 10 + noise(i, 9) * 18, 0, 2 * math.pi)
            ctx.set_source_rgba(0.6, 0.85, 1.0, 0.75)
            ctx.fill()
    if boss_pose:
        x, y, a = boss_pose
        S.car_top(ctx, x, y, a, S.BOSS_CAR, "tiny", driver=driver_boss(), seed=40)
    if gus_pose:
        x, y, a = gus_pose
        kw = dict(gus_kw or {})
        drv = kw.pop("drv", driver_gus())
        S.car_top(ctx, x, y, a, S.GUS_CAR, "convertible", driver=drv, seed=30, **kw)


def path(T, keys):
    """keys: [(t, (x, y, ang))] eased."""
    return track(T, keys)


START = (S.LANE_D, S.CAR_A_Y, 0.0)
PARKED = (S.LANE_P, S.SPOT_Y, 0.0)


def last_spot_label(ctx, a, dy=0.0):
    if a <= 0:
        return
    ctx.push_group()
    text(ctx, "THE LAST SPOT", 455, S.SPOT_Y + dy, 54, hexc("ffd23f"), outline=10, rot=-1.5708, seed=5)
    ctx.pop_group_to_source()
    ctx.paint_with_alpha(a)


def shot_A(ctx, t):          # 0.0-1.5  the last spot. Reverse lights on.  (loop point)
    T = t
    cam(ctx, 540, 1100, 1.0)
    rev = T > 0.55
    y = S.CAR_A_Y + 60 * ease_in(prog(T, 0.95, 1.5))
    top_world(ctx, T, gus_pose=(S.LANE_D, y, 0.0), gus_kw=dict(reverse=1.0 if rev else 0.0, brake=0.0 if rev else 1.0,
                                                              drv=driver_gus(look=0.0 if T < 0.6 else 2.6)),
              spot_glow=0.6 + 0.4 * math.sin(T * 8))
    last_spot_label(ctx, 1 - clamp((T - 1.1) / 0.3))
    counter(ctx, T)


def gus_in_car_side(pose):
    def draw(c):
        C.gus(c, -40, 100, 0.42, badge=False, legs=False, **pose)
    return draw


def side_cu_gus(ctx, T, pose, z=2.3, extra=None, sunset=False):
    gx, gy = 1300, S.LANE_Y
    hx, hy = gx - 40, gy + 100 - 840 * 0.42
    cam(ctx, hx + 40, hy + 130, z * 1.15)
    ctx.set_source_surface(S.street_side(sunset), 0, 0)
    ctx.paint()
    S.car_side(ctx, 1960, S.PARK_Y, S.CAR_B, "sedan", seed=50)
    S.car_side(ctx, gx, gy, S.GUS_CAR, "convertible", driver=gus_in_car_side(pose), seed=60)
    if extra:
        extra(ctx, hx, hy)


def shot_B(ctx, t):          # 1.5-2.3  side close-up: arm over the seat, smug glance back
    T = 1.5 + t
    side_cu_gus(ctx, T, dict(face=-0.55, look=(-0.9, 0.1), lid=0.45, mouth="smirk", brow=0.15,
                             ra=(-240, -560), la=(160, -420), hr="mitt", sparkle=1.0), z=lerp(2.1, 2.3, t / 0.8))
    pop_text(ctx, "*click*", 1380, 2330, 40, T - 1.6, hexc("ffffff"), rot=0.1, dur=0.5, outline=8)
    counter(ctx, T)


def shot_C(ctx, t):          # 2.3-3.7  ... BONK
    T = 2.3 + t
    hit = 3.1
    keys = [(2.3, (S.LANE_D, S.CAR_A_Y + 60, 0.0)), (2.75, (S.LANE_D + 30, 900, 0.05)),
            (hit, (560, 1180, 0.62))]
    if T < hit:
        pose = path(T, keys)
    else:
        b = ease_out(prog(T, hit, hit + 0.15)) - ease_in(prog(T, hit + 0.15, hit + 0.3))
        pose = (560 - 10 * b, 1180 - 40 * b, 0.62)
    cam(ctx, 540, 1150, 1.0, shake=22 * clamp((T - hit) / 0.03) * (1 - clamp((T - hit - 0.35) / 0.2)))
    top_world(ctx, T, gus_pose=pose, gus_kw=dict(reverse=1.0, steer=0.5, drv=driver_gus(wheel=1.2, look=2.8)),
              b_alarm=1.0 if T > hit else 0.0)
    pop_text(ctx, "BONK!", 760, 1420, 130, T - hit, rot=0.1)
    counter(ctx, T)


def montage(ctx, T, t0, end_pose, label, lx, ly, kw=None, spray=0.0, extra=None):
    """A failed attempt: car swings from the lane into end_pose in 0.45s, then the punch."""
    u = ease_io(prog(T, t0, t0 + 0.42))
    x0, y0, a0 = S.LANE_D, S.CAR_A_Y + 60, 0.0
    x1, y1, a1 = end_pose
    mid = (lerp(x0, x1, 0.5) + 40, lerp(y0, y1, 0.5), (a0 + a1) * 0.5 + 0.3)
    if u < 0.5:
        v = u * 2
        pose = (lerp(x0, mid[0], v), lerp(y0, mid[1], v), lerp(a0, mid[2], v))
    else:
        v = (u - 0.5) * 2
        pose = (lerp(mid[0], x1, v), lerp(mid[1], y1, v), lerp(mid[2], a1, v))
    landed = T > t0 + 0.42
    cam(ctx, 540, 1150, 1.0, shake=12 * clamp((T - t0 - 0.42) / 0.03) * (1 - clamp((T - t0 - 0.6) / 0.1)))
    top_world(ctx, T, gus_pose=pose, gus_kw=dict(kw or {}, reverse=1.0, drv=driver_gus(wheel=0.8 * math.sin(T * 9),
                                                                                       look=2.6 if not landed else 0.4)),
              spray=spray if landed else 0.0)
    if extra:
        extra(ctx, landed)
    pop_text(ctx, label, lx, ly, 120, T - t0 - 0.42, rot=0.08 if int(t0 * 10) % 2 else -0.08, dur=0.35)
    counter(ctx, T)


def shot_D1(ctx, t):         # 3.7-4.4  #2: two metres from the curb
    T = 3.7 + t

    def gap(c, landed):
        if landed:
            y = S.SPOT_Y
            stroke_path(c, [(560, y), (S.CURB_X - 10, y)], 8, hexc("ffd23f"), amp=0, seed=0)
            for x_, d in ((560, 1), (S.CURB_X - 10, -1)):
                shape(c, [(x_, y), (x_ + d * 30, y - 20), (x_ + d * 30, y + 20)], hexc("ffd23f"), lw=3, amp=0, seed=0,
                      smooth=False)
            text(c, "2 m", 670, y - 50, 56, hexc("ffd23f"), outline=8, seed=1)
    montage(ctx, T, 3.7, (450, S.SPOT_Y, 0.0), "...", 300, 900, extra=gap)


def shot_D2(ctx, t):         # 4.4-5.1  #3: on the sidewalk
    T = 4.4 + t
    montage(ctx, T, 4.4, (S.CURB_X + 60, S.SPOT_Y + 20, 0.12), "BUMP!", 700, 820)


def shot_D3(ctx, t):         # 5.1-5.8  #4: perpendicular
    T = 5.1 + t
    montage(ctx, T, 5.1, (600, S.SPOT_Y, 1.57), "HONK!", 330, 760)


def shot_D4(ctx, t):         # 5.8-6.5  #5: the hydrant
    T = 5.8 + t
    montage(ctx, T, 5.8, (S.HYDRANT[0] - 150, S.HYDRANT[1] - 120, 0.35), "SPLOOSH!", 560, 1650, spray=1.0)


# ------------------------------------------------------------------ side-view street
def crowd_people(ctx, T, n, mode="watch", sunset=False):
    """n people on the sidewalk (behind the parked cars), filling in over time."""
    xs = [180, 420, 760, 1760, 2000, 2250, 300, 560, 880, 1880, 2130, 650, 2350, 100]
    for i in range(min(n, len(xs))):
        x = xs[i]
        row_back = i >= 6
        s = 0.46 if row_back else 0.54
        waist = 2290 if row_back else 2345
        kw = dict(look=(0.4 if x < 1300 else -0.4, 0.5))
        if mode == "watch":
            kw.update(eyes="dot", mouth=["flat", "O", "wobble"][i % 3])
        elif mode == "hush":
            kw.update(eyes="wide", mouth="flat", la=(-40, -470), hl="point") if i % 3 == 0 else kw.update(eyes="wide",
                                                                                                          mouth="flat")
        elif mode == "cheer":
            kw.update(eyes="happy", cheer=1, bob=abs(math.sin(T * 12 + i)) * 26,
                      la=(-170, -640 - 30 * math.sin(T * 12 + i)), ra=(170, -650 - 30 * math.cos(T * 12 + i)))
        elif mode == "ooh":
            kw.update(eyes="wide", mouth="O")
        C.coworker(ctx, x, waist, s, i % 6, **kw)
        if mode in ("watch", "cheer") and sunset and i in (2, 8):
            S.foam_finger(ctx, x + 120 * s, waist - 560 * s, 0.8, rot=0.2 * math.sin(T * 6 + i), label="GUS")


def window_heads(ctx, T, n, mode="watch"):
    for i, (wx, wy) in enumerate(S.WINDOWS[: n]):
        j = (i * 7) % len(S.WINDOWS)
        wx, wy = S.WINDOWS[j]
        ctx.save()
        ctx.rectangle(wx - 70, wy - 170, 140, 170)
        ctx.clip()
        kw = dict(eyes="happy", cheer=1) if mode == "cheer" else dict(eyes="dot", mouth="O" if i % 2 else "flat",
                                                                       look=(0, 0.8))
        C.coworker(ctx, wx, wy + 60, 0.42, (i + 2) % 6, **kw)
        ctx.restore()


def side_street(ctx, T, sunset, crowd=0, mode="watch", windows=0, gus=None, gus_x=1300, gus_base=None,
                gus_tilt=0.0, cart=False, boss=None, sign=True):
    S.street_side(sunset)                         # make sure WINDOWS is filled
    ctx.set_source_surface(S.street_side(sunset), 0, 0)
    ctx.paint()
    window_heads(ctx, T, windows, "cheer" if mode == "cheer" else "watch")
    if cart:
        S.popcorn_cart(ctx, 1120, 2330, 0.8)
    if sign:
        S.sign_side(ctx, s=0.75)
    crowd_people(ctx, T, crowd, mode, sunset)
    S.car_side(ctx, 690, S.PARK_Y, S.CAR_A, "sedan", seed=70)
    S.car_side(ctx, 1960, S.PARK_Y, S.CAR_B, "sedan", seed=80)
    if gus:
        S.car_side(ctx, gus_x, gus_base or S.LANE_Y, S.GUS_CAR, "convertible", driver=gus_in_car_side(gus),
                   tilt=gus_tilt, seed=60, exhaust=1.0, wheel_rot=gus_x * 0.01)
    if boss:
        boss(ctx)


def shot_E(ctx, t):          # 6.5-9.0  people start to gather. Back... forth... back...
    T = 6.5 + t
    cam(ctx, 1300, 1960, lerp(0.8, 0.84, t / 2.5))
    gx = 1300 + 160 * math.sin(T * 5.5)
    n = int(lerp(2, 8, t / 2.5))
    side_street(ctx, T, False, crowd=n, windows=int(lerp(0, 5, t / 2.5)), gus=dict(
        face=-0.4 if math.cos(T * 5.5) > 0 else 0.5, look=(-0.9, 0.2), lid=0.2, mouth="teeth", brow=0.3, sweat=1,
        la=(160, -420), ra=(130, -430)), gus_x=gx, gus_tilt=0.03 * math.sin(T * 11))
    counter(ctx, T)


def shot_F(ctx, t):          # 9.0-11.4  3 HOURS LATER: a crowd, popcorn, foam fingers, sunset
    T = 9.0 + t
    cam(ctx, 1300, 1960, 0.8)
    gx = 1300 + 120 * math.sin(T * 7)
    side_street(ctx, T, True, crowd=14, windows=14, cart=True, gus=dict(
        face=-0.4, look=(-0.9, 0.3), lid=0.5, mouth="wobble", brow=-0.2, sweat=1, hair_up=0.5,
        la=(160, -420), ra=(130, -430), pale=0.2), gus_x=gx)
    if T < 9.6:
        ctx.identity_matrix()
        a = 1 - clamp((T - 9.45) / 0.15)
        ctx.set_source_rgba(0.08, 0.06, 0.06, 0.85 * a)
        ctx.paint()
        pop_text(ctx, "3 HOURS LATER...", W / 2, H / 2, 96, T - 9.0, hexc("ffd23f"), rot=-0.04, dur=0.6, outline=12)
    counter(ctx, T)


def shot_G(ctx, t):          # 11.4-13.4  the commentators
    T = 11.4 + t
    cam(ctx, 540, 960, lerp(1.0, 1.05, t / 2))
    g = cairo.LinearGradient(0, 0, 0, H)
    g.add_color_stop_rgb(0, *hexc("f08a5d"))
    g.add_color_stop_rgb(1, *hexc("fde3a7"))
    ctx.set_source(g)
    ctx.paint()
    radial_burst(ctx, 0.5, cy=700, color=(1, 1, 1))
    S.scoreboard(ctx, 540, 470, 1.0, 97, 0)
    for i, (x, who) in enumerate(((300, 1), (780, 4))):
        bob = abs(math.sin(T * 9 + i)) * 12
        C.coworker(ctx, x, 1560 - bob, 1.15, who, eyes="wide", mouth="scream" if i == 0 else "O",
                   la=(-140, -480) if i == 1 else None, ra=(160, -620) if i == 0 else None, hr="spread")
        S.headset(ctx, x, 1560 - bob - 470 * 1.15, 1.15)
    shape(ctx, rect_pts(-40, 1500, 1160, 500), hexc("2b3a67"), lw=C.LW, amp=0.5, seed=1100)
    shape(ctx, rect_pts(320, 1560, 440, 110, 20), hexc("dc4a34"), lw=C.LW, amp=0.5, seed=1101)
    text(ctx, "● LIVE", 540, 1615, 70, (1, 1, 1), seed=21)
    S.speech(ctx, 360, 1020, "HE'S GOING FOR IT!!", 46, tail=(-20, 110), alpha=clamp((T - 11.55) / 0.1))
    S.speech(ctx, 760, 820, "ATTEMPT 98!!!", 44, tail=(10, 110), alpha=clamp((T - 12.3) / 0.1))
    counter(ctx, T)


def shot_H1(ctx, t):         # 13.4-14.4  total concentration
    T = 13.4 + t
    side_cu_gus(ctx, T, dict(face=-0.55, look=(-0.95, 0.3), lid=0.55, mouth="O", open_=0.5, brow=0.35, sweat=1.0,
                             ra=(-240, -560), la=(160, -420)), z=lerp(2.3, 2.8, t), sunset=True)
    counter(ctx, T)


def shot_H2(ctx, t):         # 14.4-15.2  the crowd holds its breath
    T = 14.4 + t
    cam(ctx, 1800, 1980, 1.15)
    side_street(ctx, T, True, crowd=14, mode="hush", windows=14, cart=True)
    pop_text(ctx, "SHHH!", 1700, 1620, 110, T - 14.5, hexc("ffffff"), rot=0.06, dur=0.7, outline=12)
    counter(ctx, T)


def shot_I(ctx, t):          # 15.2-18.2  slow motion... perfection. 1 cm.
    T = 15.2 + t
    u = ease_io(prog(T, 15.3, 17.6))
    p0 = (S.LANE_D, S.CAR_A_Y + 60, 0.0)
    # a proper S-curve into the spot
    if u < 0.5:
        v = u * 2
        pose = (lerp(p0[0], 540, v), lerp(p0[1], 960, v), 0.55 * math.sin(v * math.pi / 2))
    else:
        v = (u - 0.5) * 2
        pose = (lerp(540, PARKED[0], v), lerp(960, PARKED[1], v), 0.55 * (1 - v))
    cam(ctx, 540, 1100, lerp(1.0, 1.08, t / 3))
    ctx.save()
    top_world(ctx, T, gus_pose=pose, gus_kw=dict(reverse=1.0 if u < 1 else 0.0, brake=1.0 if u >= 1 else 0.0,
                                                 steer=0.5 * (1 - 2 * u), drv=driver_gus(wheel=1.2 - 2.4 * u, look=2.7)))
    ctx.restore()
    if T > 17.6:
        lt = T - 17.6
        for (y1, y2) in ((S.CAR_A_Y + 235, S.SPOT_Y - 220), (S.SPOT_Y + 220, S.CAR_B_Y - 235)):
            ym = (y1 + y2) / 2
            shape(ctx, rect_pts(820, ym - 40, 170, 80, 20), (1, 1, 1), lw=5, amp=0.3, seed=1110)
            text(ctx, "1 cm", 905, ym, 46, hexc("4fa83d"), seed=22)
            stroke_path(ctx, [(S.LANE_P + 120, ym), (820, ym)], 4, amp=0.3, seed=1111)
        pop_text(ctx, "PERFECT.", 540, 1700, 120, lt - 0.1, hexc("7be37b"), rot=-0.04, dur=0.6)
    # slow-mo letterbox
    ctx.identity_matrix()
    ctx.set_source_rgb(0, 0, 0)
    ctx.rectangle(0, H - 120, W, 120)
    ctx.fill()
    counter(ctx, T)


def shot_J(ctx, t):          # 18.2-20.8  the crowd goes WILD
    T = 18.2 + t
    cam(ctx, 1300, 1940, 0.78, shake=6 * (1 - clamp(t / 0.6)))
    side_street(ctx, T, True, crowd=14, mode="cheer", windows=14, cart=True, gus=dict(
        face=0.1, look=(0, -0.4), lid=0.2, mouth="grin", brow=-0.1, sparkle=1, blush=0.5,
        la=(-200, -720 - 30 * math.sin(T * 10)), ra=(200, -730 - 30 * math.cos(T * 10)), hl="spread", hr="spread"),
        gus_x=1325, gus_base=S.PARK_Y + 40)
    for i in range(5):
        firework(ctx, 300 + i * 450, 500 + 150 * (i % 2), (T - 18.3 - i * 0.35) % 1.4,
                 [hexc("ffd23f"), hexc("e2508f"), hexc("7be37b"), hexc("6aa8e0"), (1, 1, 1)][i])
    ctx.identity_matrix()
    confetti(ctx, T)
    pop_text(ctx, "WOOOO!", 300, 600, 110, T - 18.25, rot=-0.15, dur=2.2)
    pop_text(ctx, "GUS! GUS!", 760, 800, 80, T - 18.7, hexc("ffffff"), rot=0.1, dur=1.8, outline=12)
    counter(ctx, T)


def boss_tiny_side(x, point=0.0):
    def drw(c):
        def head(cc):
            C.boss(cc, -30, -90, 0.36, look=(-0.8, 0.0), lid=0.6)
        S.car_side(c, x, S.LANE_Y, S.BOSS_CAR, "tiny", flip=True, front_driver=head, seed=90, exhaust=0.6,
                   wheel_rot=x * 0.015)
        if point > 0:
            sx, sy = x - 20, S.LANE_Y - 200
            hx, hy = sx - 40 * point, sy - 330 * point
            C.noodle(c, [(sx, sy), (sx - 30, sy - 160 * point), (hx, hy)], 30, C.B_RED, ink=C.LW, seed=1120)
            C.hand(c, (hx, hy), "point", 1121, color=C.B_SKIN, toward=(sx, sy + 300))
    return drw


def shot_K(ctx, t):          # 20.8-22.8  a tiny purple car putters up. Guess who.
    T = 20.8 + t
    bx = lerp(2700, 1640, ease_out(prog(T, 20.9, 21.9)))
    cam(ctx, lerp(1450, 1520, t / 2), 2250, 1.0)
    point = ease_back(clamp((T - 22.15) / 0.25))
    side_street(ctx, T, True, crowd=14, mode="cheer" if T < 21.6 else "ooh", windows=14, cart=True, gus=dict(
        face=0.45, look=(0.8, 0.2), lid=0.1 if T > 21.6 else 0.2, mouth="grin" if T < 21.8 else "flat", brow=0.0,
        la=(-150, -500), ra=(150, -480)), gus_x=1325, gus_base=S.PARK_Y + 40,
        boss=boss_tiny_side(bx, point))
    pop_text(ctx, "beep beep", bx + 40, 2160, 50, T - 21.95, hexc("ffffff"), rot=0.05, dur=0.5, outline=10)


def shot_L(ctx, t):          # 22.8-24.4  ...tilt up. RESERVED: THE BOSS
    T = 22.8 + t
    u = ease_io(prog(T, 22.85, 23.5))
    sx, sbase = S.SIGN_X, S.SIDE_CURB - 20
    cy = lerp(2250, sbase - 0.75 * 560, u)
    cam(ctx, lerp(1520, sx, u), cy, lerp(1.0, 3.0, u), shake=10 * clamp((T - 23.55) / 0.05) * (1 - clamp((T - 23.9) / 0.2)))
    side_street(ctx, T, True, crowd=14, mode="ooh", windows=14, cart=True, sign=False,
                gus=dict(face=0.45, look=(0.6, -0.9), lid=0.0, mouth="flat", la=(-150, -500), ra=(150, -480)),
                gus_x=1325, gus_base=S.PARK_Y + 40, boss=boss_tiny_side(1640, 1.0))
    S.sign_side(ctx, s=0.75)
    if T > 23.55:
        ctx.save()
        ctx.translate(sx, sbase - 0.55 * 580)
        ctx.scale(1 + 0.04 * math.sin(T * 20), 1 + 0.04 * math.sin(T * 20))
        ctx.restore()
        pop_text(ctx, "!!!", sx + 120, sbase - 560, 50, T - 23.55, hexc("dc4a34"), rot=0.1, dur=0.85, outline=10)


def shot_M(ctx, t):          # 24.4-25.8  heartbreak
    T = 24.4 + t
    fall = ease_io(prog(T, 24.5, 24.9))

    def tear(c, hx, hy):
        if T > 24.9:
            u = clamp((T - 24.9) / 0.6)
            ex, ey = hx - 0.42 * (34 * -0.55 + 56) - 6, hy - 18 * 0.42 + 18
            stroke_path(c, [(ex, ey), (ex - 2, ey + 40 * u)], 7, (0.45, 0.75, 1.0, 0.85), amp=0.3, seed=1130)
            shape(c, [(ex - 2, ey + 40 * u - 4), (ex + 5, ey + 40 * u + 8), (ex - 2, ey + 40 * u + 14),
                      (ex - 9, ey + 40 * u + 8)], (0.55, 0.82, 1.0), lw=2, amp=0.2, seed=1131)
    side_cu_gus(ctx, T, dict(face=0.2, look=(0.5, -0.6), lid=lerp(0.1, 0.45, fall), mouth="grin" if fall < 0.4 else "wobble",
                             brow=lerp(0.0, -0.35, fall), blush=0.0, la=(-150, -500), ra=(150, -480), pale=0.2 * fall),
                z=lerp(2.4, 2.7, t / 1.4), extra=tear, sunset=True)
    pop_text(ctx, "...", 1340, 2300, 60, T - 24.95, hexc("ffffff"), rot=0, dur=0.8, outline=8)


def shot_N(ctx, t):          # 25.8-28.2  he pulls out; she zips in. First try.
    T = 25.8 + t
    cam(ctx, 540, 1100, 1.0)
    out = ease_io(prog(T, 25.9, 26.7))
    g = (lerp(PARKED[0], S.LANE_D, out), lerp(PARKED[1], 760, out), -0.45 * math.sin(out * math.pi))
    zip_u = ease_io(prog(T, 26.9, 27.25))
    bp = (lerp(S.LANE_D, S.LANE_P, zip_u), lerp(1980, S.SPOT_Y, zip_u), 0.0)
    top_world(ctx, T, gus_pose=g, gus_kw=dict(drv=driver_gus(wheel=-0.6 * out, look=0.3 + 0.9 * clamp((T - 27.0) / 0.3))),
              boss_pose=bp if T > 26.7 else None)
    if 26.9 < T < 27.3:
        for i in range(6):
            stroke_path(ctx, [(bp[0] - 60 + i * 24, bp[1] + 190), (bp[0] - 60 + i * 24, bp[1] + 420)], 6,
                        (1, 1, 1, 0.7), amp=0, seed=0)
    pop_text(ctx, "ZIP!", 820, 1250, 110, T - 27.0, rot=0.08, dur=0.6)
    pop_text(ctx, "FIRST TRY.", 540, 1750, 90, T - 27.4, hexc("ffffff"), rot=-0.04, dur=0.8, outline=12)
    ctx.identity_matrix()
    if T > 27.3:
        confetti(ctx, T, 0.8, seed=3)


def shot_O(ctx, t):          # 28.2-30.0  he drives on... to the next block's empty spot (= frame 0)
    T = 28.2 + t
    u = ease_io(prog(T, 28.3, 29.6))
    y = lerp(760, S.CAR_A_Y - S.BLOCK, u)
    cam(ctx, 540, y + (1100 - S.CAR_A_Y), 1.0)
    bp = (S.LANE_P, S.SPOT_Y, 0.0)
    top_world(ctx, T, gus_pose=(S.LANE_D, y, 0.0), gus_kw=dict(brake=1.0 if T > 29.6 else 0.0,
                                                               drv=driver_gus(look=0.0)),
              boss_pose=None, blocks=(0, -1))
    # the boss's car stays parked in block 0
    S.car_top(ctx, bp[0], bp[1], 0.0, S.BOSS_CAR, "tiny", driver=driver_boss(), seed=40)
    # (block -1 has the same empty spot: glow it as in frame 0)
    if T > 29.6:
        ctx.save()
        ctx.translate(0, -S.BLOCK)
        ctx.set_dash([30, 20], T * 60)
        g = 0.6 + 0.4 * math.sin((T - 30.0) * 8)
        shape(ctx, rect_pts(S.LANE_P - 130, S.SPOT_Y - 270, 260, 540, 30), (1, 1, 0.6, 0.12 * g), lw=8,
              line=(1, 0.9, 0.3, g), amp=0, seed=0)
        ctx.set_dash([])
        last_spot_label(ctx, 1.0)
        ctx.restore()
    counter(ctx, T)


SHOTS = [
    (0.0, 1.5, shot_A), (1.5, 2.3, shot_B), (2.3, 3.7, shot_C), (3.7, 4.4, shot_D1), (4.4, 5.1, shot_D2),
    (5.1, 5.8, shot_D3), (5.8, 6.5, shot_D4), (6.5, 9.0, shot_E), (9.0, 11.4, shot_F), (11.4, 13.4, shot_G),
    (13.4, 14.4, shot_H1), (14.4, 15.2, shot_H2), (15.2, 18.2, shot_I), (18.2, 20.8, shot_J), (20.8, 22.8, shot_K),
    (22.8, 24.4, shot_L), (24.4, 25.8, shot_M), (25.8, 28.2, shot_N), (28.2, DURATION + 1, shot_O),
]


def finishing(ctx):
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
