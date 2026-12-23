"""Shared shot helpers (camera, pop text, chapter cards, transitions) -- same look as the posted shorts."""
import math
import cairo

from toon import W, H, INK, STATE, hexc, snoise, noise, clamp, lerp, ease_back, shape, ellipse_pts, text
import cast as C

DURATION = 45.0
TAU = 2 * math.pi


def per(T, cycles):
    """Phase that repeats exactly `cycles` times per film (loop-safe motion)."""
    return TAU * cycles * T / DURATION


BOUNDS = [None]       # (x0, y0, x1, y1) of the current set; cam() never shows past it


def cam(ctx, cx, cy, z, rot=0.0, shake=0.0, bounds="auto"):
    t = STATE["t"]
    bd = BOUNDS[0] if bounds == "auto" else bounds
    if bd:
        x0, y0, x1, y1 = bd
        hw, hh = W / 2 / z, H / 2 / z
        cx = clamp(cx, x0 + hw, x1 - hw) if x1 - x0 > 2 * hw else (x0 + x1) / 2
        cy = clamp(cy, y0 + hh, y1 - hh) if y1 - y0 > 2 * hh else (y0 + y1) / 2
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


def whip(ctx, lt, d=0.16, color=hexc("f2802a")):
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


