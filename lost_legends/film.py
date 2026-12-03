"""LOST LEGENDS — EPISODE 002: THE VILLAGE THAT DISAPPEARED OVERNIGHT.

Shot list, staging, camera, lighting and finishing. All times in seconds.
"""
import math
import cairo
from ink import (W, H, FPS, INK, STATE, set_frame, hexc, noise, snoise, clamp, lerp, prog, k, track, ease_io,
                 ease_out, ease_in, shape, stroke_path, ellipse_pts, rect_pts, spline, poly, text, text_width, glow,
                 fog_band, flame, darkness, paper_texture)
from traveler import (traveler, head, lantern, clock_face, POSE, walk_feet, limb, _hand, SKIN, SKIN_SH, COAT,
                      COAT_SH, BRASS)
import sets as S
from sets import cached, blit

DURATION = 45.0

# narration segment start times (durations measured from the TTS render)
SEG_T = [0.2, 7.35, 13.75, 20.6, 28.65, 34.7, 40.6]
FOGC = (0.66, 0.70, 0.74)
WARM = (1.0, 0.66, 0.30)
GOLDL = (1.0, 0.80, 0.42)


# ------------------------------------------------------------------ camera
def cam(ctx, cx, cy, z, rot=0.0, shake=0.0):
    t = STATE["t"]
    ctx.translate(W / 2 + snoise(t * 31, 1) * shake, H / 2 + snoise(t * 29, 2) * shake)
    ctx.rotate(rot)
    ctx.scale(z, z)
    ctx.translate(-cx, -cy)


def dust(ctx, x0, y0, w, h, t, n=40, color=(1.0, 0.9, 0.7), alpha=0.5, size=4.0, seed=0, fall=0.0):
    for i in range(n):
        px = x0 + (noise(i, seed) * w + math.sin(t * 0.7 + i) * 30) % w
        py = y0 + (noise(i, seed + 1) * h - t * (12 + 20 * noise(i, 3)) + t * fall * (40 + 60 * noise(i, 5))) % h
        a = alpha * (0.4 + 0.6 * abs(math.sin(t * 1.3 + i)))
        ctx.arc(px, py, size * (0.5 + noise(i, 7)), 0, 2 * math.pi)
        ctx.set_source_rgba(*color, a)
        ctx.fill()


def flicker(t, seed=0):
    return 0.88 + 0.07 * math.sin(t * 13 + seed) + 0.05 * math.sin(t * 29 + seed * 2)


def birds(ctx, t, x0, y0, n=5, spread=180, speed=120, s=1.0):
    for i in range(n):
        bx = x0 + t * speed + (i % 3) * spread * 0.6 + noise(i, 1) * spread
        by = y0 + (i * 37 % 90) + math.sin(t * 2 + i) * 10
        f = math.sin(t * 9 + i * 1.7) * 10 * s
        ctx.move_to(bx - 18 * s, by - f)
        ctx.curve_to(bx - 9 * s, by - 6 * s - f * 0.4, bx - 3 * s, by - 4 * s, bx, by)
        ctx.curve_to(bx + 3 * s, by - 4 * s, bx + 9 * s, by - 6 * s - f * 0.4, bx + 18 * s, by - f)
        ctx.set_source_rgb(0.08, 0.08, 0.1)
        ctx.set_line_width(3.5 * s)
        ctx.stroke()


# ------------------------------------------------------------------ set entries
def valley():
    return cached("valley", 1400, 2500, 1.1, S.paint_valley)


def street():
    return cached("street", 1400, 2200, 1.0, S.paint_street)


def row():
    return cached("row", 3600, 2000, 1.3, S.paint_village_row)


def cottage(sc=1.0):
    return cached("cottage", 1400, 2200, sc, S.paint_cottage)


def tunnel():
    return cached("tunnel", 3200, 2000, 1.0, S.paint_tunnel)


def stairs():
    return cached("stairs", 1400, 2400, 1.0, S.paint_stairs)


def door_set():
    return cached("door", 1400, 2400, 1.0, S.paint_door)


def chamber():
    return cached("chamber", 1600, 2400, 1.0, S.paint_chamber)


def map_hi():
    return cached("map", 1600, 1200, 1.6, S.paint_map)


def floor():
    return cached("floor", 1080, 1920, 1.15, S.paint_floor)


def doorwall():
    return cached("doorwall", 1080, 2400, 1.0, S.paint_doorwall)


# ================================================================== SCENE 1 — THE HOOK
def shot_A(ctx, t):          # 0.0–2.7  aerial: fog parts over the isolated village
    cy = k(t, 0, 2.7, 1255, 1585)
    z = k(t, 0, 2.7, 0.79, 1.08)
    cam(ctx, 700, cy, z)
    blit(ctx, valley())
    birds(ctx, t, 150, 1250, n=5, speed=90, s=1.2)
    thick = k(t, 0.0, 1.5, 0.95, 0.35)
    fog_band(ctx, 1600, 260, 0.35, t, speed=25, seed=1, color=FOGC, x0=-600, x1=2200)
    fog_band(ctx, 1880, 320, thick, t, speed=45, seed=2, color=FOGC, x0=-600, x1=2200)
    fog_band(ctx, 2150, 300, 0.6, t, speed=30, seed=3, color=FOGC, x0=-600, x1=2200)


def laundry(ctx, t, x0, y0, x1, y1):
    sag = 60
    pts = [(lerp(x0, x1, u), lerp(y0, y1, u) + math.sin(u * math.pi) * sag) for u in (0, 0.25, 0.5, 0.75, 1)]
    stroke_path(ctx, pts, 2.5, (0.1, 0.08, 0.07), amp=0.5, seed=1)
    cols = [(0.72, 0.68, 0.6), (0.5, 0.42, 0.35), (0.6, 0.62, 0.64), (0.45, 0.38, 0.3)]
    for i, u in enumerate((0.18, 0.38, 0.6, 0.8)):
        x = lerp(x0, x1, u)
        y = lerp(y0, y1, u) + math.sin(u * math.pi) * sag
        w, h = 70, 90 + 20 * (i % 2)
        fl = math.sin(t * 5 + i * 1.3) * 14
        shape(ctx, [(x - w / 2, y), (x + w / 2, y), (x + w / 2 + fl, y + h), (x - w / 2 + fl * 0.6, y + h * 0.92)],
              cols[i], lw=3, seed=10 + i, amp=1)


def leaves(ctx, t, x0, y0, w, h, n=10, seed=0):
    for i in range(n):
        u = (t * (0.25 + 0.2 * noise(i, seed)) + noise(i, seed + 1)) % 1
        x = x0 + u * w
        y = y0 + noise(i, seed + 2) * h + math.sin(t * 4 + i) * 30
        ctx.save()
        ctx.translate(x, y)
        ctx.rotate(t * 5 + i)
        shape(ctx, ellipse_pts(0, 0, 12, 6, 8), (0.45, 0.32, 0.15), lw=2, seed=i, amp=0.5)
        ctx.restore()


def shot_B(ctx, t):          # 2.7–4.7  eye level: nobody. Laundry moves, a sign swings.
    cam(ctx, 700, k(t, 0, 2.0, 1100, 1115), k(t, 0, 2.0, 0.92, 0.99))
    blit(ctx, street())
    laundry(ctx, t, 390, 1330, 1010, 1310)
    # swinging tavern sign on an iron bracket
    stroke_path(ctx, [(1180, 1380), (1030, 1380)], 9, INK, seed=2)
    ang = math.sin(t * 2.6) * 0.16
    ctx.save()
    ctx.translate(1060, 1385)
    ctx.rotate(ang)
    stroke_path(ctx, [(-30, 0), (-30, 50)], 3, seed=3)
    stroke_path(ctx, [(30, 0), (30, 50)], 3, seed=4)
    S.pfill(ctx, rect_pts(-60, 50, 120, 90, 6), S.WOOD, seed=5, lw=4, smooth=False, amp=0.8)
    shape(ctx, [(-22, 72), (18, 72), (14, 122), (-18, 122)], (0.75, 0.6, 0.3), lw=3, seed=6)
    ctx.restore()
    leaves(ctx, t, 200, 1650, 1000, 400, n=8)
    fog_band(ctx, 1150, 160, 0.35, t, speed=18, seed=4, color=FOGC, x0=-200, x1=1700)
    fog_band(ctx, 1900, 260, 0.35, t, speed=30, seed=5, color=FOGC, x0=-200, x1=1700)


def candle(ctx, x, y, s, t, lit=1.0):
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(s, s)
    S.pfill(ctx, [(-50, 0), (50, 0), (40, 18), (-40, 18)], S.WOOD_DK, seed=20, lw=4, smooth=False, amp=0.6)
    shape(ctx, ellipse_pts(0, 0, 60, 14, 12), (0.55, 0.45, 0.3), lw=4, seed=21)
    shape(ctx, [(-20, 0), (-20, -110), (-4, -116), (20, -110), (20, 0)], (0.9, 0.86, 0.74), lw=4, seed=22,
          smooth=False, amp=0.6)
    stroke_path(ctx, [(-14, -112), (-16, -80), (-12, -70)], 7, (0.96, 0.93, 0.84), seed=23)
    stroke_path(ctx, [(0, -116), (2, -130)], 3, seed=24)
    if lit:
        glow(ctx, 0, -150, 160, WARM, 0.55 * lit * flicker(t))
        flame(ctx, 0, -126, 0.8 * lit, t, seed=5)
    ctx.restore()


def steam(ctx, x, y, t, seed=0, alpha=0.25):
    for i in range(3):
        u = (t * 0.45 + i / 3 + noise(seed, i)) % 1
        pts = [(x + math.sin(t * 2 + i + v * 6) * 18 * v + (i - 1) * 20, y - v * 200 - u * 60) for v in
               (0, 0.33, 0.66, 1)]
        stroke_path(ctx, pts, 10, (0.85, 0.85, 0.85, alpha * (1 - u) * 0.8), amp=0, seed=seed + i)


def shot_C(ctx, t):          # 4.7–7.35  untouched dinner, a candle still burning
    cam(ctx, 700, 1250, k(t, 0, 2.65, 1.0, 1.14), rot=k(t, 0, 2.65, 0.0, -0.01))
    ctx.set_source_rgb(0.16, 0.11, 0.08)
    ctx.paint()
    ctx.save()
    ctx.translate(700, 1250)
    ctx.scale(1.5, 1.5)
    ctx.translate(-1000, -1300)
    blit(ctx, cottage(0.8))
    ctx.restore()
    ctx.set_source_rgba(0.02, 0.03, 0.05, 0.45)
    ctx.paint()
    S.rocking_chair(ctx, 1120, 1760, 0.75, 0.0)
    S.table_with_meal(ctx, 700, 1350, 1.25)
    steam(ctx, 700 - 250 * 1.25, 1330, t, 1)
    steam(ctx, 700 + 60 * 1.25, 1330, t, 2)
    candle(ctx, 300, 1300, 1.25, t)
    darkness(ctx, [(300, 1150, 900 * flicker(t), 0.95), (1000, 600, 500, 0.5)], base_alpha=0.6)


# ================================================================== SCENE 2 — THE DISCOVERY
def shot_D(ctx, t):          # 7.35–10.2  the traveler walks into the deserted village
    gx = lerp(520, 1420, t / 2.85)
    cam(ctx, gx + 110, 1205, 1.22)
    blit(ctx, row())
    fog_band(ctx, 1350, 260, 0.35, t, speed=22, seed=6, color=FOGC, x0=-300, x1=3800)
    traveler(ctx, gx, 1625, 0.46, walk=t * 11.5, look=(0.4, -0.1), head_turn=0.5, worry=0.3,
             light=(-0.6, -0.4, 0.25))
    leaves(ctx, t, gx - 700, 1500, 1500, 200, n=6, seed=3)
    fog_band(ctx, 1700, 200, 0.45, t, speed=40, seed=7, color=FOGC, x0=-300, x1=3800)


def shot_E(ctx, t):          # 10.2–11.75  over the shoulder: the door is unlocked
    T = 10.2 + t
    cam(ctx, 560, 1180, k(t, 0, 1.55, 1.0, 1.07))
    blit(ctx, doorwall())
    u = ease_io(prog(T, 10.45, 11.45)) * 0.92
    # warm interior revealed behind the opening door
    ctx.save()
    poly(ctx, S.DOOR_INSIDE)
    ctx.clip()
    ctx.set_source_rgb(0.08, 0.05, 0.04)
    ctx.paint()
    glow(ctx, 560, 1300, 650, WARM, 0.75 * u * flicker(T))
    S.rocking_chair(ctx, 700, 1640, 0.42, math.sin(T * 2.2) * 0.12)
    ctx.restore()
    # the door swings inward on its left hinge
    hx = 380
    wd = 480 * math.cos(u * 1.35)
    dy = 40 * math.sin(u * 1.35)
    door = [(hx, 1720), (hx, 640), (hx + wd * 0.1, 560), (hx + wd * 0.5, 520 + dy * 0.6), (hx + wd, 640 + dy),
            (hx + wd, 1720 - dy)]
    S.pfill(ctx, door, S.WOOD_DK, seed=30, lw=6, smooth=False, amp=1, strength=0.3, angle=1.57)
    for kk in range(1, 4):
        xx = hx + wd * kk / 4
        stroke_path(ctx, [(xx, 600 + dy * kk / 4), (xx, 1720 - dy * kk / 4)], 3, (0, 0, 0, 0.6), amp=1, seed=31 + kk)
    for yy in (800, 1500):
        stroke_path(ctx, [(hx, yy), (hx + wd, yy + dy * (0.2 if yy < 1000 else -0.6))], 14, (0.15, 0.14, 0.13),
                    seed=35 + yy)
    handle = (hx + wd * 0.88, 1160)
    stroke_path(ctx, [(handle[0], handle[1] - 30), (handle[0] + 12, handle[1]), (handle[0], handle[1] + 30)], 8,
                (0.15, 0.14, 0.13), seed=38)
    # the traveler, seen from behind, pushing it open
    s = 1.55
    tx, ty = 250, 2330
    rh = ((handle[0] - tx) / s, (handle[1] - ty) / s)
    traveler(ctx, tx, ty, s, back=True, rh=rh, lh=(-60, -380), head_turn=0.3 + 0.3 * u, lantern=None)
    glow(ctx, 560, 1300, 900, WARM, 0.18 * u)


def shot_F1(ctx, t):         # 11.75–13.0  inside: fire still burning, the chair still rocking
    T = 11.75 + t
    cam(ctx, 690, 1130, k(t, 0, 1.25, 0.92, 0.97))
    blit(ctx, cottage())
    S.fire(ctx, 340, 1640, 0.85, T)
    S.table_with_meal(ctx, 1090, 1820, 0.55)
    S.rocking_chair(ctx, 640, 2010, 0.78, math.sin(T * 2.2) * 0.13)
    look = math.sin(T * 3.4)
    traveler(ctx, 1080, 2120, 0.8, flip=True, head_turn=0.35 + 0.35 * look, look=(0.8 * look, -0.1),
             worry=0.8, mouth=0.15, light=(1.0, 0, 0.6 * flicker(T)), lh=(-40, -420), rh=(70, -430))
    darkness(ctx, [(340, 1500, 1100 * flicker(T), 0.95), (1000, 640, 500, 0.6), (1060, 1700, 650, 0.8)],
             base_alpha=0.72)


def face_shot(ctx, t, T, bg, look, worry, mouth, light, tilt=0.0, turn=0.25, blink=0.0, z0=1.0, z1=1.08,
              cool=0.0):
    cam(ctx, 540, 960, k(t, 0, 1.2, z0, z1))
    bg(ctx)
    p = dict(POSE)
    p.update(head_turn=turn, look=look, worry=worry, mouth=mouth, light=light, head_tilt=tilt, blink=blink)
    # shoulders + collar in frame
    ctx.save()
    ctx.translate(560, 1080)
    ctx.scale(3.6, 3.6)
    S.pfill(ctx, [(-150, 260), (-130, 120), (-40, 70), (60, 70), (150, 120), (170, 260)], COAT, seed=40, lw=5,
            smooth=True, amp=0.8, scale=0.4)
    shape(ctx, [(-70, 90), (-60, 20), (-10, 50), (-10, 100)], hexc("3a4558"), lw=4, seed=41)
    shape(ctx, [(70, 90), (60, 20), (20, 50), (20, 100)], hexc("3a4558"), lw=4, seed=42)
    stroke_path(ctx, [(60, 80), (-90, 260)], 14, INK, seed=43)
    stroke_path(ctx, [(60, 80), (-90, 260)], 8, hexc("7a4e2b"), seed=43)
    shape(ctx, [(-20, 70), (-18, 20), (24, 20), (24, 72)], SKIN_SH, lw=4, seed=44)
    head(ctx, 2, -60, 1.0, p)
    ctx.restore()
    if cool:
        ctx.set_source_rgba(0.1, 0.18, 0.32, 0.25 * cool)
        ctx.paint()


def bg_cottage_blur(ctx):
    ctx.save()
    ctx.translate(540, 960)
    ctx.scale(1.6, 1.6)
    ctx.translate(-500, -1250)
    blit(ctx, cottage(0.5))
    ctx.restore()
    T = STATE["t"]
    glow(ctx, 60, 1300, 900, WARM, 0.45 * flicker(T))
    ctx.set_source_rgba(0.02, 0.02, 0.04, 0.35)
    ctx.paint()


def shot_F2(ctx, t):         # 13.0–14.2  close-up: he looks around, nervous
    T = 13.0 + t
    dart = track(T, [(13.0, -0.8), (13.25, -0.8), (13.32, 0.85), (13.65, 0.85), (13.72, -0.3), (14.2, -0.3)])
    face_shot(ctx, t, T, bg_cottage_blur, (dart, 0.05), 1.0, 0.2, (-1.0, 0.1, 0.8 * flicker(T)),
              turn=0.25 + 0.15 * dart, blink=0.9 if 13.85 < T < 13.93 else 0.0)


# ================================================================== SCENE 3 — THE CLOCKS
HOUR, MINUTE = 3 + 17 / 60, 17


def shot_G1(ctx, t):         # 14.2–15.3  wall clock in the cottage
    T = 14.2 + t
    cam(ctx, 540, 900, k(t, 0, 1.1, 1.0, 1.07))
    ctx.save()
    ctx.translate(540, 960)
    ctx.scale(2.0, 2.0)
    ctx.translate(-1000, -600)
    blit(ctx, cottage(0.6))
    ctx.restore()
    ctx.set_source_rgba(0.02, 0.02, 0.04, 0.4)
    ctx.paint()
    case = [(280, 1750), (280, 520), (360, 380), (540, 330), (720, 380), (800, 520), (800, 1750)]
    S.pfill(ctx, case, S.WOOD, seed=50, lw=7, smooth=True, amp=1, strength=0.3, angle=1.57)
    shape(ctx, rect_pts(360, 1020, 360, 650, 10), (0.12, 0.1, 0.09), lw=6, seed=51)
    stroke_path(ctx, [(540, 1020), (540, 1480)], 6, S.GOLD, seed=52)            # pendulum: hanging still
    shape(ctx, ellipse_pts(540, 1520, 52, 52, 14), S.GOLD, lw=5, seed=53, shade=(-6, -6, 0.3))
    clock_face(ctx, 540, 690, 230, HOUR, MINUTE)
    dust(ctx, 200, 300, 700, 1500, T, n=30, alpha=0.35)
    darkness(ctx, [(540, 800, 900, 0.85), (900, 200, 600, 0.5)], base_alpha=0.6)


def shot_G2(ctx, t):         # 15.3–16.4  a mantel clock in another house
    T = 15.3 + t
    cam(ctx, 540, 960, k(t, 0, 1.1, 1.04, 1.1))
    blit(ctx, cached("mantelwall", 1080, 1920, 0.8, lambda c: S.stone_wall(c, -100, -100, 1200, 2100, 55,
                                                                           base=(0.36, 0.30, 0.25), block=(150, 85))))
    S.pfill(ctx, rect_pts(-60, 1300, 1200, 90, 8), S.WOOD, seed=56, lw=6, smooth=False, amp=1)
    S.pfill(ctx, rect_pts(-60, 1390, 1200, 600), (0.25, 0.21, 0.18), seed=57, lw=5, smooth=False, amp=1)
    # dome mantel clock
    S.pfill(ctx, [(300, 1300), (300, 1000), (360, 820), (540, 760), (720, 820), (780, 1000), (780, 1300)],
            hexc("5a3a24"), seed=58, lw=6, smooth=True, amp=1)
    S.pfill(ctx, rect_pts(260, 1260, 560, 44, 8), S.GOLD, seed=59, lw=5, smooth=False, amp=1)
    clock_face(ctx, 540, 1010, 190, HOUR, MINUTE, rim=S.GOLD)
    candle(ctx, 140, 1300, 1.0, T)
    candle(ctx, 940, 1300, 0.9, T + 1.3)
    dust(ctx, 0, 500, 1080, 1000, T, n=25, alpha=0.3, seed=4)
    darkness(ctx, [(140, 1150, 700 * flicker(T), 0.9), (940, 1160, 650 * flicker(T + 1), 0.9)], base_alpha=0.7)


def shot_G3(ctx, t):         # 16.4–17.5  a grandfather clock in a hallway
    T = 16.4 + t
    cam(ctx, 540, k(t, 0, 1.1, 1000, 930), 1.0)
    blit(ctx, cached("hall", 1080, 1920, 0.8, lambda c: S.stone_wall(c, -100, -100, 1200, 2100, 77,
                                                                     base=(0.27, 0.27, 0.29), block=(120, 70))))
    # banister + stairs in the background
    for i in range(9):
        stroke_path(ctx, [(820 + i * 40, 1500 - i * 60), (820 + i * 40, 1300 - i * 60)], 7, S.WOOD_DK, seed=60 + i)
    stroke_path(ctx, [(800, 1300), (1200, 760)], 16, S.WOOD_DK, seed=70)
    case = [(330, 2000), (330, 800), (300, 420), (380, 280), (540, 240), (700, 280), (780, 420), (750, 800),
            (750, 2000)]
    S.pfill(ctx, case, hexc("4a2c1a"), seed=71, lw=7, smooth=False, amp=1, strength=0.3, angle=1.57)
    # moon-phase arch
    ctx.save()
    ctx.arc(540, 520, 150, math.pi, 2 * math.pi)
    ctx.close_path()
    ctx.set_source_rgb(0.12, 0.17, 0.3)
    ctx.fill_preserve()
    ctx.set_source_rgb(*INK)
    ctx.set_line_width(5)
    ctx.stroke()
    ctx.restore()
    shape(ctx, ellipse_pts(470, 450, 36, 36, 12), (0.9, 0.85, 0.65), lw=4, seed=72)
    for i in range(6):
        ctx.arc(560 + i * 22, 420 + (i % 2) * 30, 3, 0, 2 * math.pi)
        ctx.set_source_rgb(0.9, 0.85, 0.65)
        ctx.fill()
    clock_face(ctx, 540, 780, 200, HOUR, MINUTE)
    shape(ctx, rect_pts(420, 1080, 240, 760, 10), (0.1, 0.08, 0.07), lw=5, seed=73)
    stroke_path(ctx, [(540, 1080), (540, 1600)], 5, S.GOLD, seed=74)
    shape(ctx, ellipse_pts(540, 1640, 60, 60, 14), S.GOLD, lw=5, seed=75, shade=(-6, -6, 0.3))
    dust(ctx, 100, 200, 900, 1600, T, n=30, alpha=0.35, seed=7)
    darkness(ctx, [(540, 800, 900, 0.85)], base_alpha=0.65, color=(0.01, 0.02, 0.05))


def shot_H(ctx, t):          # 17.5–19.95  his pocket watch ticks... and stops at 3:17
    T = 17.5 + t
    ticks = min(9, int((T - 17.5) / 0.24) + 1)
    sec = 51 + ticks
    stopped = ticks >= 9
    jit_ = 0.6 * math.sin((T - 19.66) * 80) * math.exp(-12 * (T - 19.66)) if stopped and T > 19.66 else 0
    minute = 16 + sec / 60
    cam(ctx, 540, 980, k(t, 0, 2.45, 1.0, 1.12))
    ctx.save()
    ctx.translate(540, 960)
    ctx.scale(1.9, 1.9)
    ctx.translate(-1300, -1150)
    blit(ctx, row())
    ctx.restore()
    ctx.set_source_rgba(0.03, 0.05, 0.1, 0.62)
    ctx.paint()
    # forearm + hand from the lower right
    ctx.save()
    ctx.translate(540, 960)
    s = 3.0
    ctx.scale(s, s)
    limb(ctx, ((200, 400), (150, 250), (95, 140)), 44, 34, COAT, seed=80)
    ctx.restore()
    # chain
    stroke_path(ctx, [(540, 1290), (620, 1500), (760, 1620), (900, 1700)], 6, BRASS, amp=1, seed=81)
    # open lid with the engraving (his name)
    shape(ctx, ellipse_pts(540, 470, 300, 230, 24), BRASS, lw=6, seed=82, shade=(-8, -8, 0.35))
    shape(ctx, ellipse_pts(540, 470, 255, 190, 24), hexc("b08a3e"), lw=3, seed=83)
    text(ctx, "Elias Vane", 540, 470, 74, hexc("4a3416"), font="Homemade Apple", wobble=0.4, seed=11)
    stroke_path(ctx, [(380, 540), (700, 540)], 2.5, (0.3, 0.2, 0.08, 0.7), amp=1, seed=84)
    # hinge + case
    shape(ctx, rect_pts(500, 680, 80, 40, 10), BRASS, lw=4, seed=85)
    shape(ctx, ellipse_pts(540, 1000, 320, 320, 28), BRASS, lw=7, seed=86, shade=(-10, -10, 0.35))
    clock_face(ctx, 540, 1000, 275, 3 + minute / 60, minute, second=(sec % 60) + jit_, rim=hexc("a98638"))
    text(ctx, "VANE & SONS", 540, 1140, 26, (0.2, 0.15, 0.1), font="Cinzel", seed=12)
    # fingers curled around the case edge, thumb on the rim
    for i, (a, ln) in enumerate(((0.35, 70), (0.62, 78), (0.9, 74), (1.18, 62))):
        fx, fy = 540 + math.cos(a) * 318, 1000 + math.sin(a) * 318
        ctx.save()
        ctx.translate(fx, fy)
        ctx.rotate(a + math.pi * 0.62)
        shape(ctx, [(-10, -26), (ln, -24), (ln + 18, 0), (ln, 24), (-10, 26)], SKIN, lw=5, seed=120 + i, amp=0.5)
        stroke_path(ctx, [(ln * 0.55, -20), (ln * 0.55, 20)], 2, (0.35, 0.2, 0.15, 0.6), seed=124 + i, amp=0.3)
        ctx.restore()
    shape(ctx, [(820, 1180), (900, 1110), (960, 1130), (930, 1210), (850, 1260)], SKIN, lw=5, seed=128)
    glow(ctx, 200, 300, 700, (0.55, 0.68, 0.9), 0.18)


def bg_street_dark(ctx):
    ctx.save()
    ctx.translate(540, 960)
    ctx.scale(1.7, 1.7)
    ctx.translate(-1300, -1150)
    blit(ctx, row())
    ctx.restore()
    ctx.set_source_rgba(0.03, 0.05, 0.1, 0.55)
    ctx.paint()


def shot_I(ctx, t):          # 19.95–20.9  reaction
    T = 19.95 + t
    face_shot(ctx, t, T, bg_street_dark, (track(T, [(19.95, (0.1, 0.7)), (20.3, (0.0, -0.1))])), 1.0,
              k(T, 20.2, 20.4, 0.0, 0.35), (0.6, -0.4, 0.25), turn=0.18, z0=1.05, z1=1.15, cool=1.0)


# ================================================================== SCENE 4 — THE DIARY
def arm_from_bottom(ctx, shoulder, hand, s, seed=0, near=True, grip=False):
    """Foreshortened arm reaching in from the bottom of frame (top-down / close shots)."""
    sx, sy = shoulder
    hx, hy = hand
    mx, my = (sx + hx) / 2 + 30 * s, (sy + hy) / 2 + 10 * s
    limb(ctx, ((sx, sy), (mx, my), (hx, hy)), 70 * s, 52 * s, COAT if near else COAT_SH, seed=seed, ink_w=6)
    ang = math.atan2(hy - my, hx - mx)
    shape(ctx, ellipse_pts(hx - math.cos(ang) * 6 * s, hy - math.sin(ang) * 6 * s, 30 * s, 30 * s, 12),
          COAT if near else COAT_SH, lw=5, seed=seed + 2)
    big_hand(ctx, hx, hy, ang, s, SKIN if near else SKIN_SH, seed + 3, grip)


def big_hand(ctx, x, y, ang, s, col, seed, grip=False):
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(ang)
    ctx.scale(s, s)
    palm = [(0, -26), (34, -30), (56, -22), (60, 0), (56, 24), (30, 30), (0, 24), (-8, 0)]
    shape(ctx, palm, col, lw=4.5, seed=seed, amp=0.6)
    curl = 0.55 if grip else 1.0
    for i, (fy, ln) in enumerate(((-20, 34), (-6, 40), (8, 38), (21, 30))):
        fx0 = 54
        fx1 = fx0 + ln * curl
        shape(ctx, [(fx0 - 4, fy - 6), (fx1, fy - 6 + (6 if grip else 0)), (fx1 + 6, fy), (fx1, fy + 6),
                    (fx0 - 4, fy + 6)], col, lw=3.5, seed=seed + 1 + i, amp=0.4)
    shape(ctx, [(20, -26), (38, -50), (52, -58), (60, -52), (44, -34), (34, -20)], col, lw=3.5, seed=seed + 6,
          amp=0.4)
    stroke_path(ctx, [(14, -8), (30, 4)], 2, (0.3, 0.18, 0.12, 0.6), amp=0.3, seed=seed + 7)
    ctx.restore()


def shot_J(ctx, t):          # 20.9–24.1  a loose board in the oldest house
    T = 20.9 + t
    cx, cy = 540, k(t, 0, 3.2, 960, 1080)
    cam(ctx, cx, cy, k(t, 0, 3.2, 1.0, 1.16))
    blit(ctx, floor())
    lx, ly, lw_, lh = S.LOOSE
    # the hollow beneath
    lift = ease_io(prog(T, 21.6, 22.5))
    slide = ease_io(prog(T, 22.5, 23.1))
    ctx.rectangle(lx, ly, lw_, lh)
    ctx.set_source_rgb(0.04, 0.03, 0.02)
    ctx.fill()
    if lift > 0.3:
        # the diary inside
        ctx.save()
        ctx.translate(lx + lw_ / 2, ly + lh / 2 + 40)
        ctx.rotate(0.08)
        S.pfill(ctx, rect_pts(-70, -170, 140, 300, 10), hexc("4a2a18"), seed=90, lw=5, smooth=False, amp=0.8)
        stroke_path(ctx, [(-70, 40), (70, 40)], 10, hexc("2a1a10"), seed=91)
        shape(ctx, rect_pts(40, 30, 22, 22, 4), S.GOLD, lw=3, seed=92)
        for i in range(5):
            stroke_path(ctx, [(-64, -160 + i * 6), (-64, 120 - i * 4)], 1.2, (0.85, 0.75, 0.55, 0.6), seed=93 + i)
        ctx.restore()
    # the board: lifts at one end, then is pulled aside
    bx = lx + slide * 260
    rise = lift * 60
    shadow_off = 18 + lift * 40
    ctx.rectangle(bx + shadow_off, ly + shadow_off * 0.5, lw_, lh)
    ctx.set_source_rgba(0, 0, 0, 0.45 * (lift if slide < 1 else 1))
    ctx.fill()
    board = [(bx, ly - rise * 0.2), (bx + lw_, ly - rise * 0.2), (bx + lw_ + rise * 0.15, ly + lh), (bx - rise * 0.15,
                                                                                                   ly + lh)]
    S.pfill(ctx, board, (0.46 + 0.1 * lift, 0.32 + 0.06 * lift, 0.19), seed=94, lw=5, smooth=False, amp=0.8,
            strength=0.2, angle=1.57)
    for kk in range(6):
        gx = bx + 20 + kk * 26
        stroke_path(ctx, [(gx, ly + 20), (gx + 5, ly + lh - 20)], 1.5, (0.1, 0.06, 0.03, 0.5), amp=1.5, seed=95 + kk)
    # dust from the gap
    if lift > 0:
        dust(ctx, lx - 100, ly - 100, lw_ + 200, lh + 200, T, n=40, alpha=0.5 * (1 - slide * 0.5), size=5, seed=9)
    # hands: knife prying, then reaching in
    if T < 22.6:
        hand = (lx + lw_ + 10, ly + 120 - rise)
        ctx.save()
        ctx.translate(hand[0] + 20, hand[1] - 10)
        ctx.rotate(-2.3)
        shape(ctx, [(0, -10), (190, -22), (210, -2), (0, 12)], (0.75, 0.75, 0.78), lw=4, seed=96, smooth=False)
        shape(ctx, rect_pts(-90, -16, 96, 34, 10), S.WOOD_DK, lw=4, seed=105)
        ctx.restore()
        arm_from_bottom(ctx, (1000, 2250), hand, 1.6, seed=97, grip=True)
        arm_from_bottom(ctx, (120, 2250), (lx - 60, ly + 300), 1.6, seed=99, near=False)
    else:
        reach = ease_io(prog(T, 23.2, 24.0))
        hand = (lerp(980, lx + lw_ / 2 + 20, reach), lerp(1500, ly + lh / 2 + 60, reach))
        arm_from_bottom(ctx, (1000, 2350), hand, 1.6, seed=101)
    # lantern standing on the floor (top-down): light pool
    glow(ctx, 230, 420, 260, (1.0, 0.8, 0.45), 0.8 * flicker(T))
    shape(ctx, ellipse_pts(230, 420, 92, 92, 16), (0.24, 0.2, 0.16), lw=6, seed=103)
    shape(ctx, ellipse_pts(230, 420, 60, 60, 14), (1.0, 0.86, 0.5), lw=4, seed=104)
    flame(ctx, 230, 440, 0.7, T, seed=2)
    stroke_path(ctx, [(150, 420), (230, 330), (310, 420)], 7, seed=106)
    darkness(ctx, [(300, 600, 1500 * flicker(T), 0.95)], base_alpha=0.85)


def page_turn(ctx, u, w, h):
    """Draw the page currently being turned (u: 0 right -> 1 left)."""
    side = 1 if u < 0.5 else -1
    span = w / 2 * abs(math.cos(u * math.pi))
    lift = math.sin(u * math.pi) * 40
    pts = [(0, -h / 2), (side * span * 0.6, -h / 2 - lift), (side * span, -h / 2 + 8 - lift * 0.5),
           (side * span, h / 2 - 4 - lift * 0.3), (side * span * 0.6, h / 2 - lift * 0.6), (0, h / 2)]
    S.pfill(ctx, pts, S.PARCH, seed=110, lw=4, smooth=True, amp=0.6, strength=0.15)
    g = cairo.LinearGradient(0, 0, side * span, 0)
    g.add_color_stop_rgba(0, 0.2, 0.1, 0.02, 0.4)
    g.add_color_stop_rgba(1, 0.2, 0.1, 0.02, 0.0)
    spline(ctx, pts)
    ctx.set_source(g)
    ctx.fill()


def shot_K(ctx, t):          # 24.1–26.4  the diary opens; pages turn to the final entry
    T = 24.1 + t
    cam(ctx, 540, 980, k(t, 0, 2.3, 1.02, 1.1))
    blit(ctx, floor())
    ctx.save()
    ctx.translate(540, 980)
    ctx.scale(0.98, 0.98)
    ctx.rotate(-0.03)
    w, h = 1000, 700
    u = ease_io(prog(T, 24.55, 25.35))
    ctx.save()
    ctx.rectangle(-w, -h, w, 2 * h)          # left half
    ctx.clip()
    S.diary_spread(ctx, w, h, page=0 if u < 0.5 else 1, sketch=0.0)
    ctx.restore()
    ctx.save()
    ctx.rectangle(0, -h, w, 2 * h)           # right half
    ctx.clip()
    S.diary_spread(ctx, w, h, page=1 if u > 0.02 else 0, sketch=0.0)
    ctx.restore()
    if 0 < u < 1:
        page_turn(ctx, u, w, h)
    ctx.restore()
    glow(ctx, 160, 300, 300, (1.0, 0.8, 0.45), 0.6 * flicker(T))
    darkness(ctx, [(300, 500, 1400 * flicker(T), 0.95)], base_alpha=0.85)


def shot_L(ctx, t):          # 26.4–28.9  the final entry ... and the drawing
    T = 26.4 + t
    sk = ease_io(prog(T, 26.9, 28.3))
    # diary in world space at scale 1.7; camera glides from the text to the drawing
    cx = k(T, 26.4, 27.4, 540 - 1.7 * 250, 540 + 1.7 * 260, ease_io)
    cy = k(T, 26.4, 27.4, 960 - 1.7 * 60, 960 - 1.7 * 20, ease_io)
    cam(ctx, cx, cy, k(T, 26.4, 28.9, 1.05, 1.18))
    ctx.set_source_rgb(0.1, 0.07, 0.05)
    ctx.paint()
    ctx.save()
    ctx.translate(540, 960)
    ctx.scale(1.7, 1.7)
    S.diary_spread(ctx, 1000, 700, page=1, sketch=sk)
    ctx.restore()
    darkness(ctx, [(cx - 300, cy - 500, 1300 * flicker(T), 0.95)], base_alpha=0.85)


# ================================================================== SCENE 5 — UNDERGROUND
def lantern_world(x, y, s, rh, swing_t):
    """World position of the lantern glass for a traveler at (x,y) scale s holding it at rh."""
    return (x + rh[0] * s, y + (rh[1] + 92) * s)


def symbol_glow(ctx, syms, lx, ly, radius, t):
    for kind, x, y, sc in syms:
        d = math.hypot(x - lx, y - ly)
        a = clamp(1 - d / radius) ** 1.5
        if a > 0.02:
            glow(ctx, x, y, 90 * sc, (1.0, 0.75, 0.35), 0.35 * a)
            S.symbol(ctx, kind, x, y, sc, (1.0, 0.78, 0.4, 0.75 * a * flicker(t, int(x))), lw=6)


def shot_M(ctx, t):          # 28.9–31.2  down the stairs, lantern in hand
    T = 28.9 + t
    u = t / 2.3
    gx = lerp(150, 640, u)
    gy = gx + 760
    s = 0.6
    ph = T * 8.5
    lf, rf = walk_feet(ph, stride=80, lift=30)
    lf = (lf[0], lf[1] + lf[0] * 1.0)
    rf = (rf[0], rf[1] + rf[0] * 1.0)
    rh = (120, -430)
    cam(ctx, gx + 120, gy - 380, 1.0)
    blit(ctx, stairs())
    lx, ly = lantern_world(gx, gy, s, rh, T)
    symbol_glow(ctx, S.stairs_symbols(), lx, ly, 700, T)
    traveler(ctx, gx, gy, s, lf=lf, rf=rf, hip=(0, -460 + abs(math.cos(ph)) * 10), lantern="near", rh=rh,
             head_turn=0.55, look=(0.6, 0.6), worry=0.6, light=(0.8, 0.5, 0.8), lh=(-40, -420))
    darkness(ctx, [(lx, ly, 1150 * flicker(T), 0.97)], base_alpha=0.92)


def shot_N(ctx, t):          # 31.2–32.5  the tunnel of symbols
    T = 31.2 + t
    gx = lerp(700, 1080, t / 1.3)
    s = 0.62
    rh = (130, -440)
    cam(ctx, gx + 160, 1150, 1.0)
    blit(ctx, tunnel())
    lx, ly = lantern_world(gx, 1530, s, rh, T)
    symbol_glow(ctx, S.tunnel_symbols(), lx, ly, 650, T)
    traveler(ctx, gx, 1530, s, walk=T * 9, lantern="near", rh=rh, head_turn=0.2, look=(-0.6, -0.4), worry=0.7,
             light=(0.8, 0.4, 0.8))
    darkness(ctx, [(lx, ly, 950 * flicker(T), 0.97)], base_alpha=0.96)


def shot_O(ctx, t):          # 32.5–34.9  the massive door — something behind it is moving
    T = 32.5 + t
    hit = 33.95
    after = T - hit
    shake = 10 * math.exp(-5 * after) if after > 0 else 0
    cam(ctx, 700, k(t, 0, 2.4, 1260, 1200), k(t, 0, 2.4, 0.8, 0.9), shake=shake)
    blit(ctx, door_set())
    pulse = 0.55 + 0.25 * math.sin(T * 3.1) + (0.6 * math.exp(-3 * after) if after > 0 else 0)
    lights = []
    for x, ytop, ybot in S.DOOR_CRACKS:
        ctx.move_to(x, ytop + 40)
        ctx.line_to(x + 2, ybot)
        ctx.set_source_rgba(1.0, 0.82, 0.45, clamp(pulse))
        ctx.set_line_width(5)
        ctx.stroke()
        ctx.move_to(x, ytop + 40)
        ctx.line_to(x + 2, ybot)
        ctx.set_source_rgba(1.0, 0.75, 0.35, 0.25 * clamp(pulse))
        ctx.set_line_width(22)
        ctx.stroke()
        # light shafts on the floor
        ctx.move_to(x - 4, 1900)
        ctx.line_to(x + 4, 1900)
        ctx.line_to(x + (x - 700) * 0.9 + 60, 2500)
        ctx.line_to(x + (x - 700) * 0.9 - 60, 2500)
        ctx.close_path()
        ctx.set_source_rgba(1.0, 0.8, 0.45, 0.12 * clamp(pulse))
        ctx.fill()
        lights.append((x, (ytop + ybot) / 2, 420, 0.5 * clamp(pulse)))
    if after > 0:
        dust(ctx, 240, 400, 920, 1500, T, n=60, alpha=0.6 * math.exp(-1.2 * after), size=5, seed=13, fall=3.0)
    s = 0.72
    rh = (110, -470)
    traveler(ctx, 700, 2200, s, back=True, lantern="near", rh=rh, lh=(-60, -380),
             head_turn=0.0 if after < 0 else -0.3 * clamp(after * 3))
    lx, ly = 700 + (rh[0] + 20) * s, 2200 + (rh[1] + 40 + 92) * s
    darkness(ctx, [(lx, ly, 800 * flicker(T), 0.95)] + lights, base_alpha=0.93)


# ================================================================== SCENE 6 — THE TWIST
LEDGE_LANTERN = (640, S.LEDGE_Y - 4)
TX, TY, TS = 330, 2160, 0.86


def chamber_scene(ctx, T, placed, hand_u, shadow=0.0, lit=1.0, turn=0.45, look=(0.6, -0.3), worry=0.5):
    blit(ctx, chamber())
    hold = (110, -440)
    target = ((LEDGE_LANTERN[0] - TX) / TS, (LEDGE_LANTERN[1] - 140 - TY) / TS)
    if not placed:
        rh = (lerp(hold[0], target[0], hand_u), lerp(hold[1], target[1], hand_u))
    else:
        rh = (lerp(target[0], 60, hand_u), lerp(target[1], -420, hand_u))
    if shadow > 0:
        # a tall figure's shadow rises across the wall and map, from behind him
        ctx.save()
        sx = lerp(-150, 470, ease_out(shadow))
        sy = lerp(2500, 1900, ease_out(shadow))
        ctx.translate(sx, sy)
        ctx.scale(2.0, 2.0)
        sil = [(-90, 0), (-110, -260), (-70, -360), (-40, -380), (-34, -430), (-60, -440), (-90, -470),
               (-20, -480), (0, -560), (40, -560), (60, -480), (130, -470), (100, -440), (74, -430), (70, -380),
               (110, -360), (150, -260), (120, 0)]
        spline(ctx, sil)
        ctx.set_source_rgba(0.0, 0.0, 0.02, 0.78 * clamp(shadow * 1.5))
        ctx.fill()
        ctx.restore()
    traveler(ctx, TX, TY, TS, lantern="near" if not placed else None, rh=rh, lh=(-50, -420), head_turn=turn,
             look=look, worry=worry, light=(1.0, -0.2, 0.9 * lit), lantern_lit=lit)
    if placed:
        lantern(ctx, LEDGE_LANTERN[0], LEDGE_LANTERN[1] - 132, 1.0, lit, T)
        lx, ly = LEDGE_LANTERN[0], LEDGE_LANTERN[1] - 40
    else:
        lx, ly = TX + rh[0] * TS, TY + (rh[1] + 92) * TS
    return lx, ly


def shot_P(ctx, t):          # 34.9–37.0  the chamber: he sets the lantern beside an enormous map
    T = 34.9 + t
    cam(ctx, k(t, 0, 2.1, 760, 800), k(t, 0, 2.1, 1380, 1300), k(t, 0, 2.1, 0.74, 0.8))
    placed = T > 35.95
    hu = ease_io(prog(T, 35.3, 35.95)) if not placed else ease_io(prog(T, 35.95, 36.5))
    lx, ly = chamber_scene(ctx, T, placed, hu)
    darkness(ctx, [(lx, ly, 1700 * flicker(T), 0.97)], base_alpha=0.93)


def map_shot(ctx, cx, cy, z, T, light_from=(1700, 1300)):
    cam(ctx, cx, cy, z)
    ctx.set_source_rgb(0.08, 0.075, 0.07)
    ctx.paint()
    blit(ctx, map_hi())
    darkness(ctx, [(light_from[0], light_from[1], 1700 * flicker(T), 0.95)], base_alpha=0.8)


def shot_Q(ctx, t):          # 37.0–40.6  the map: the village ... dated 1826 (diary: 1726)
    T = 37.0 + t
    if T < 38.3:
        map_shot(ctx, k(T, 37.0, 38.3, 640, 860), k(T, 37.0, 38.3, 560, 700), 1.45, T)
    elif T < 38.95:
        u = ease_io(prog(T, 38.3, 38.95))
        map_shot(ctx, lerp(860, S.DATE_POS[0], u), lerp(700, S.DATE_POS[1] - 20, u), lerp(1.45, 2.0, u), T,
                 light_from=(900, 1300))
    elif T < 39.45:
        # match cut: the diary's last date
        cam(ctx, 540, 960, k(T, 38.95, 39.45, 1.85, 1.95))
        ctx.set_source_rgb(0.1, 0.07, 0.05)
        ctx.paint()
        ctx.save()
        ctx.translate(540 + 300, 960 + 280)
        S.diary_spread(ctx, 1000, 700, page=1, sketch=1.0)
        ctx.restore()
        darkness(ctx, [(540, 960, 900, 0.9)], base_alpha=0.8)
    else:
        map_shot(ctx, S.DATE_POS[0], S.DATE_POS[1] - 20, k(T, 39.45, 40.6, 2.1, 2.45), T, light_from=(900, 1300))


def shot_R(ctx, t):          # 40.6–41.7  "His own name was already written on it."
    T = 40.6 + t
    map_shot(ctx, S.NAME_POS[0] - 10, S.NAME_POS[1] - 30, k(T, 40.6, 41.7, 2.3, 2.75), T, light_from=(1500, 1300))


def shot_S(ctx, t):          # 41.7–43.0  a shadow behind him; the lantern dies
    T = 41.7 + t
    sh = prog(T, 41.85, 42.55)
    lit = 1.0 if T < 42.6 else clamp(1 - (T - 42.6) / 0.35) * (0.6 + 0.4 * math.sin(T * 60))
    turn = k(T, 42.25, 42.6, 0.45, -0.55)
    cam(ctx, 700, 1450, k(t, 0, 1.3, 0.92, 1.0))
    lx, ly = chamber_scene(ctx, T, True, 1.0, shadow=sh, lit=max(0, lit), turn=turn,
                           look=(-0.9, 0) if T > 42.4 else (0.6, -0.3), worry=1.0)
    darkness(ctx, [(lx, ly, 1700 * max(0.0, lit) * flicker(T), 0.97)], base_alpha=0.93 + 0.07 * (1 - lit))
    if T > 42.95:
        ctx.set_source_rgb(0, 0, 0)
        ctx.paint()


def shot_T(ctx, t):          # 43.0–45.0  black. The question.
    T = 43.0 + t
    ctx.set_source_rgb(0, 0, 0)
    ctx.paint()
    a = ease_io(prog(T, 43.45, 44.2))
    ctx.save()
    ctx.identity_matrix()
    glow(ctx, W / 2, 900, 520, (0.55, 0.42, 0.2), 0.12 * a)
    words = ["WOULD YOU", "HAVE ENTERED?"]
    for i, w in enumerate(words):
        text(ctx, w, W / 2, 860 + i * 110, 92, (0.88, 0.78, 0.55, a), font="Cinzel", wobble=0.6, seed=20 + i,
             letter_spacing=6)
    b = ease_io(prog(T, 44.0, 44.6))
    text(ctx, "LOST LEGENDS  ·  EPISODE 002", W / 2, 1120, 30, (0.6, 0.55, 0.45, b), font="Cinzel", seed=30,
         letter_spacing=4)
    text(ctx, "an original tale", W / 2, 1168, 30, (0.5, 0.46, 0.4, b), font="EB Garamond", seed=31)
    ctx.restore()


SHOTS = [
    (0.0, 2.7, shot_A), (2.7, 4.7, shot_B), (4.7, 7.35, shot_C),
    (7.35, 10.2, shot_D), (10.2, 11.75, shot_E), (11.75, 13.0, shot_F1), (13.0, 14.2, shot_F2),
    (14.2, 15.3, shot_G1), (15.3, 16.4, shot_G2), (16.4, 17.5, shot_G3), (17.5, 19.95, shot_H),
    (19.95, 20.9, shot_I),
    (20.9, 24.1, shot_J), (24.1, 26.4, shot_K), (26.4, 28.9, shot_L),
    (28.9, 31.2, shot_M), (31.2, 32.5, shot_N), (32.5, 34.9, shot_O),
    (34.9, 37.0, shot_P), (37.0, 40.6, shot_Q), (40.6, 41.7, shot_R), (41.7, 43.0, shot_S),
    (43.0, DURATION + 1, shot_T),
]


# ------------------------------------------------------------------ captions
def build_captions():
    from narration import LINES
    import json
    import os
    durs = None
    p = os.environ.get("LL_DURATIONS")
    if p and os.path.exists(p):
        durs = json.load(open(p))
    if durs is None:
        durs = [6.9, 6.15, 6.6, 7.8, 5.76, 4.98, 2.17]
    caps = []
    for t0, line, d in zip(SEG_T, LINES, durs):
        sents = [s.strip() for s in line.replace("... ", "...|").replace(". ", ".|").split("|") if s.strip()]
        tot = sum(len(s) for s in sents)
        tt = t0
        for s_ in sents:
            dd = d * len(s_) / tot
            caps.append((tt, tt + dd, s_))
            tt += dd
    return caps


CAPS = None


def wrap(ctx, s, size, maxw, font):
    words = s.split()
    lines, cur = [], ""
    for w in words:
        cand = (cur + " " + w).strip()
        if text_width(ctx, cand, size, font) > maxw and cur:
            lines.append(cur)
            cur = w
        else:
            cur = cand
    lines.append(cur)
    return lines


def captions(ctx, gt):
    global CAPS
    if CAPS is None:
        CAPS = build_captions()
    for t0, t1, s in CAPS:
        if t0 <= gt < t1 + 0.15 and gt < 43.0:
            a = min(1, prog(gt, t0, t0 + 0.15), 1 - prog(gt, t1, t1 + 0.15))
            ctx.identity_matrix()
            size = 50
            font = "EB Garamond"
            lines = wrap(ctx, s, size, 900, font)
            y0 = 1460 - (len(lines) - 1) * 32
            g = cairo.LinearGradient(0, y0 - 140, 0, y0 + len(lines) * 64 + 100)
            g.add_color_stop_rgba(0, 0, 0, 0, 0)
            g.add_color_stop_rgba(0.5, 0, 0, 0, 0.42 * a)
            g.add_color_stop_rgba(1, 0, 0, 0, 0)
            ctx.set_source(g)
            ctx.rectangle(0, y0 - 140, W, len(lines) * 64 + 240)
            ctx.fill()
            for i, ln in enumerate(lines):
                y = y0 + i * 64
                for dx, dy in ((0, 3), (2, 2)):
                    text(ctx, ln, W / 2 + dx, y + dy, size, (0, 0, 0, 0.75 * a), font=font, wobble=0, seed=i)
                text(ctx, ln, W / 2, y, size, (0.96, 0.92, 0.84, a), font=font, wobble=0, seed=i)
            break


# ------------------------------------------------------------------ finishing
_FX = {}


def finishing(ctx, gt):
    ctx.identity_matrix()
    if "vig" not in _FX:
        vs = cairo.ImageSurface(cairo.FORMAT_ARGB32, W, H)
        vc = cairo.Context(vs)
        g = cairo.RadialGradient(W / 2, H / 2, 420, W / 2, H / 2, 1200)
        g.add_color_stop_rgba(0, 0.02, 0.03, 0.06, 0)
        g.add_color_stop_rgba(1, 0.02, 0.03, 0.06, 0.62)
        vc.set_source(g)
        vc.paint()
        _FX["vig"] = vs
    ctx.set_source_surface(_FX["vig"], 0, 0)
    ctx.paint()
    # paper / brush texture over everything (shifts slightly with the line boil)
    tex = paper_texture()
    b = STATE["boil"] % 3
    ctx.save()
    ctx.scale(2, 2)
    ctx.set_source_surface(tex, -b * 3, -b * 2)
    ctx.get_source().set_extend(cairo.EXTEND_REFLECT)
    ctx.paint_with_alpha(0.55)
    ctx.restore()
    # subtle cool grade in the shadows
    ctx.set_source_rgba(0.05, 0.08, 0.16, 0.08)
    ctx.paint()
    # cuts: short dips at scene changes are avoided; just a tiny exposure flicker like old film
    f = 0.015 * snoise(STATE["boil"], 4)
    if f > 0:
        ctx.set_source_rgba(1, 0.95, 0.85, f)
    else:
        ctx.set_source_rgba(0, 0, 0, -f)
    ctx.paint()


def timestamp(ctx, gt):
    show = 14.25 <= gt < 17.5 or 19.7 <= gt < 20.9
    if not show:
        return
    a = min(1, prog(gt, 14.25, 14.5) if gt < 17.5 else prog(gt, 19.7, 19.9))
    ctx.identity_matrix()
    text(ctx, "3:17", W / 2, 250, 76, (0.92, 0.78, 0.45, 0.9 * a), font="Cinzel", wobble=0.3, seed=50,
         letter_spacing=6)
    stroke_path(ctx, [(W / 2 - 110, 305), (W / 2 + 110, 305)], 2, (0.92, 0.78, 0.45, 0.6 * a), amp=0.5, seed=51)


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
    if gt < 43.0:
        timestamp(ctx, gt)
        captions(ctx, gt)
        finishing(ctx, gt)
    surf.flush()
    return surf
