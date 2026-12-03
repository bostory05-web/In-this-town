"""Ink + paint primitives for LOST LEGENDS (adapted from the cartoon toolkit).

Everything is vector-drawn with pycairo. Outlines are Catmull-Rom splines
whose control points jitter a little every few frames ("line boil"), which
gives the imperfect, hand-inked look.
"""
import math
import cairo

W, H = 1080, 1920
FPS = 30

INK = (0.06, 0.05, 0.05)
STATE = {"boil": 0, "t": 0.0}


def set_frame(frame):
    STATE["boil"] = frame // 3          # outlines re-ink 10x per second
    STATE["t"] = frame / FPS


def hexc(h, a=None):
    h = h.lstrip("#")
    c = tuple(int(h[i:i + 2], 16) / 255 for i in (0, 2, 4))
    return c if a is None else c + (a,)


def noise(a, b=0.0, c=0.0):
    x = math.sin(a * 12.9898 + b * 78.233 + c * 37.719) * 43758.5453
    return x - math.floor(x)


def snoise(a, b=0.0, c=0.0):
    return noise(a, b, c) * 2 - 1


# ---------------------------------------------------------------- easing
def clamp(x, a=0.0, b=1.0):
    return max(a, min(b, x))


def lerp(a, b, u):
    return a + (b - a) * u


def prog(t, t0, t1):
    if t1 <= t0:
        return 1.0 if t >= t1 else 0.0
    return clamp((t - t0) / (t1 - t0))


def ease_io(u):
    u = clamp(u)
    return u * u * (3 - 2 * u)


def ease_out(u):
    u = clamp(u)
    return 1 - (1 - u) ** 3


def ease_in(u):
    u = clamp(u)
    return u ** 3


def ease_back(u, s=1.9):
    u = clamp(u) - 1
    return u * u * ((s + 1) * u + s) + 1


def ease_elastic(u):
    u = clamp(u)
    if u in (0, 1):
        return u
    return 2 ** (-10 * u) * math.sin((u * 10 - 0.75) * (2 * math.pi) / 3) + 1


def k(t, t0, t1, a, b, ease=ease_io):
    return lerp(a, b, ease(prog(t, t0, t1)))


def track(t, keys, ease=ease_io):
    """keys: list of (time, value) — value may be a number or tuple."""
    if t <= keys[0][0]:
        return keys[0][1]
    for (t0, v0), (t1, v1) in zip(keys, keys[1:]):
        if t <= t1:
            u = ease(prog(t, t0, t1))
            if isinstance(v0, tuple):
                return tuple(lerp(a, b, u) for a, b in zip(v0, v1))
            return lerp(v0, v1, u)
    return keys[-1][1]


# ---------------------------------------------------------------- paths
def jit(pts, amp=2.5, seed=0):
    b = STATE["boil"]
    return [(x + snoise(seed, i, b) * amp, y + snoise(seed + 0.37, i, b + 0.5) * amp)
            for i, (x, y) in enumerate(pts)]


def spline(ctx, pts, closed=True):
    n = len(pts)
    if n < 2:
        return
    ctx.move_to(*pts[0])
    rng = range(n) if closed else range(n - 1)
    for i in rng:
        p0 = pts[(i - 1) % n] if (closed or i > 0) else pts[0]
        p1 = pts[i]
        p2 = pts[(i + 1) % n]
        p3 = pts[(i + 2) % n] if (closed or i + 2 < n) else pts[-1]
        c1 = (p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6)
        c2 = (p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6)
        ctx.curve_to(c1[0], c1[1], c2[0], c2[1], p2[0], p2[1])
    if closed:
        ctx.close_path()


def poly(ctx, pts, closed=True):
    ctx.move_to(*pts[0])
    for p in pts[1:]:
        ctx.line_to(*p)
    if closed:
        ctx.close_path()


def ellipse_pts(cx, cy, rx, ry, n=16, rot=0.0, wob=0.0, seed=0):
    out = []
    for i in range(n):
        a = i / n * 2 * math.pi
        r = 1 + wob * snoise(seed, i)
        x, y = math.cos(a) * rx * r, math.sin(a) * ry * r
        cr, sr = math.cos(rot), math.sin(rot)
        out.append((cx + x * cr - y * sr, cy + x * sr + y * cr))
    return out


def rect_pts(x, y, w, h, r=0.0):
    """Rounded-ish rectangle as a point list suitable for spline."""
    if r <= 0:
        return [(x, y), (x + w / 2, y), (x + w, y), (x + w, y + h / 2),
                (x + w, y + h), (x + w / 2, y + h), (x, y + h), (x, y + h / 2)]
    pts = []
    for cx, cy, a0 in ((x + w - r, y + r, -90), (x + w - r, y + h - r, 0),
                       (x + r, y + h - r, 90), (x + r, y + r, 180)):
        for d in (0, 45, 90):
            a = math.radians(a0 + d)
            pts.append((cx + math.cos(a) * r, cy + math.sin(a) * r))
    return pts


def shape(ctx, pts, fill=None, lw=6.0, line=INK, closed=True, amp=2.2, seed=0,
          smooth=True, shade=None):
    """Fill + ink a (jittered) shape. shade=(dx,dy,alpha) adds a crescent shadow."""
    p = jit(pts, amp, seed) if amp else pts
    draw = spline if smooth else poly
    if fill is not None:
        draw(ctx, p, closed)
        if isinstance(fill, cairo.Pattern):
            ctx.set_source(fill)
        else:
            ctx.set_source_rgba(*fill) if len(fill) == 4 else ctx.set_source_rgb(*fill)
        ctx.fill()
        if shade:
            dx, dy, al = shade
            ctx.save()
            draw(ctx, p, closed)
            ctx.clip()
            ctx.set_fill_rule(cairo.FILL_RULE_EVEN_ODD)
            ctx.rectangle(-1e5, -1e5, 2e5, 2e5)
            draw(ctx, [(x + dx, y + dy) for x, y in p], closed)
            ctx.set_source_rgba(0.04, 0.05, 0.10, al)
            ctx.fill()
            ctx.restore()
    if lw:
        draw(ctx, p, closed)
        ctx.set_source_rgb(*line) if len(line) == 3 else ctx.set_source_rgba(*line)
        ctx.set_line_width(lw)
        ctx.set_line_join(cairo.LINE_JOIN_ROUND)
        ctx.set_line_cap(cairo.LINE_CAP_ROUND)
        ctx.stroke()


def stroke_path(ctx, pts, lw, color=INK, amp=1.5, seed=0, closed=False):
    p = jit(pts, amp, seed) if amp else pts
    spline(ctx, p, closed)
    ctx.set_source_rgb(*color) if len(color) == 3 else ctx.set_source_rgba(*color)
    ctx.set_line_width(lw)
    ctx.set_line_cap(cairo.LINE_CAP_ROUND)
    ctx.set_line_join(cairo.LINE_JOIN_ROUND)
    ctx.stroke()


def noodle(ctx, pts, width, color, ink=6.0, seed=0):
    """Outlined tube (arms, legs): fat ink stroke then colour stroke."""
    p = jit(pts, 1.6, seed)
    for w, c in ((width + ink * 2, INK), (width, color)):
        spline(ctx, p, False)
        ctx.set_source_rgb(*c)
        ctx.set_line_width(w)
        ctx.set_line_cap(cairo.LINE_CAP_ROUND)
        ctx.set_line_join(cairo.LINE_JOIN_ROUND)
        ctx.stroke()


def bend(p0, p1, amount, n=5):
    """Points along a gently bent line from p0 to p1 (for noodle limbs)."""
    dx, dy = p1[0] - p0[0], p1[1] - p0[1]
    L = math.hypot(dx, dy) or 1
    nx, ny = -dy / L, dx / L
    out = []
    for i in range(n):
        u = i / (n - 1)
        b = math.sin(u * math.pi) * amount
        out.append((p0[0] + dx * u + nx * b, p0[1] + dy * u + ny * b))
    return out


def soft_shadow(ctx, x, y, rx, ry, alpha=0.25):
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(1, ry / rx)
    g = cairo.RadialGradient(0, 0, 0, 0, 0, rx)
    g.add_color_stop_rgba(0, 0.2, 0.08, 0.05, alpha)
    g.add_color_stop_rgba(1, 0.2, 0.08, 0.05, 0)
    ctx.set_source(g)
    ctx.arc(0, 0, rx, 0, 2 * math.pi)
    ctx.fill()
    ctx.restore()


def vgrad(y0, y1, stops):
    g = cairo.LinearGradient(0, y0, 0, y1)
    for o, c in stops:
        g.add_color_stop_rgb(o, *c) if len(c) == 3 else g.add_color_stop_rgba(o, *c)
    return g


# ---------------------------------------------------------------- text
def text(ctx, s, x, y, size, color=(1, 1, 1), font="Cinzel", outline=0.0,
         outline_color=INK, align="center", wobble=0.0, seed=0, rot=0.0,
         letter_spacing=0.0):
    """Hand-lettered text: every glyph gets a slight boil wobble."""
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(rot)
    ctx.select_font_face(font, cairo.FONT_SLANT_NORMAL, cairo.FONT_WEIGHT_BOLD)
    ctx.set_font_size(size)
    widths = [ctx.text_extents(ch).x_advance + letter_spacing for ch in s]
    total = sum(widths) - letter_spacing
    cx = {"center": -total / 2, "left": 0, "right": -total}[align]
    fe = ctx.font_extents()
    base = (fe[0] - fe[1]) / 2
    b = STATE["boil"]
    for i, ch in enumerate(s):
        ctx.save()
        jx = snoise(seed, i, b) * wobble
        jy = snoise(seed + 3, i, b) * wobble
        ctx.translate(cx + widths[i] / 2 + jx, base + jy)
        ctx.rotate(snoise(seed + 7, i, b) * wobble * 0.012)
        ctx.move_to(-ctx.text_extents(ch).x_advance / 2, 0)
        ctx.text_path(ch)
        if outline:
            ctx.set_source_rgb(*outline_color)
            ctx.set_line_width(outline)
            ctx.set_line_join(cairo.LINE_JOIN_ROUND)
            ctx.stroke_preserve()
        ctx.set_source_rgb(*color) if len(color) == 3 else ctx.set_source_rgba(*color)
        ctx.fill()
        ctx.restore()
        cx += widths[i]
    ctx.restore()
    return total


def text_width(ctx, s, size, font="Cinzel"):
    ctx.save()
    ctx.select_font_face(font, cairo.FONT_SLANT_NORMAL, cairo.FONT_WEIGHT_BOLD)
    ctx.set_font_size(size)
    w = ctx.text_extents(s).x_advance
    ctx.restore()
    return w


# ---------------------------------------------------------------- painterly helpers
import numpy as _np

_TEX = {}


def _surface_from_rgba(arr):
    """arr: HxWx4 uint8 premultiplied BGRA."""
    h, w = arr.shape[:2]
    arr = _np.ascontiguousarray(arr)
    s = cairo.ImageSurface.create_for_data(memoryview(arr), cairo.FORMAT_ARGB32, w, h)
    _TEX.setdefault("_keep", []).append(arr)
    return s


def _blur(a, r):
    k = _np.ones(r) / r
    a = _np.apply_along_axis(lambda m: _np.convolve(m, k, mode="same"), 0, a)
    return _np.apply_along_axis(lambda m: _np.convolve(m, k, mode="same"), 1, a)


def paper_texture(w=W // 2, h=H // 2, seed=3):
    """Tileable-ish paper fibre + brush grain, as a translucent overlay surface."""
    key = ("paper", w, h, seed)
    if key in _TEX:
        return _TEX[key]
    rng = _np.random.default_rng(seed)
    base = rng.standard_normal((h, w))
    fib = _blur(rng.standard_normal((h, w)), 9) * 2.5
    streak = _np.apply_along_axis(lambda m: _np.convolve(m, _np.ones(41) / 41, mode="same"), 1,
                                  rng.standard_normal((h, w))) * 3.0
    v = base * 0.35 + fib + streak
    v = (v - v.min()) / (v.max() - v.min())
    dark = (1 - v) ** 2
    alpha = (_np.clip(dark * 120, 0, 120)).astype(_np.uint8)
    arr = _np.zeros((h, w, 4), _np.uint8)
    # warm brown grain, premultiplied
    arr[..., 3] = alpha
    arr[..., 2] = (alpha * 0.32).astype(_np.uint8)
    arr[..., 1] = (alpha * 0.24).astype(_np.uint8)
    arr[..., 0] = (alpha * 0.16).astype(_np.uint8)
    s = _surface_from_rgba(arr)
    _TEX[key] = s
    return s


def brush_fill(ctx, path_fn, color, seed=0, strength=0.18, angle=0.3, scale=1.0):
    """Fill a shape with a flat colour, then hand-painted brush streaks clipped to it."""
    ctx.save()
    path_fn()
    ctx.set_source_rgba(*color) if len(color) == 4 else ctx.set_source_rgb(*color)
    ctx.fill_preserve()
    ctx.clip()
    x0, y0, x1, y1 = ctx.clip_extents()
    ctx.rotate(angle)
    b = 0
    import random as _r
    r = _r.Random(seed)
    span = max(x1 - x0, y1 - y0) * 1.6
    cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
    n = int(40 + span / (14 * scale))
    for i in range(min(n, 420)):
        px = cx + (r.random() - 0.5) * span
        py = cy + (r.random() - 0.5) * span
        ln = (25 + r.random() * 110) * scale
        wd = (4 + r.random() * 12) * scale
        light = r.random() < 0.5
        ctx.save()
        ctx.translate(px * math.cos(-angle) - py * math.sin(-angle), px * math.sin(-angle) + py * math.cos(-angle))
        ctx.rotate((r.random() - 0.5) * 0.5)
        ctx.scale(ln, wd)
        ctx.arc(0, 0, 1, 0, 2 * math.pi)
        ctx.restore()
        a = strength * (0.3 + 0.7 * r.random())
        ctx.set_source_rgba(0.95, 0.85, 0.65, a * 0.35) if light else ctx.set_source_rgba(0.02, 0.02, 0.05, a * 0.8)
        ctx.fill()
    ctx.restore()


def glow(ctx, x, y, r, color, alpha=1.0, inner=0.0):
    g = cairo.RadialGradient(x, y, r * inner, x, y, r)
    g.add_color_stop_rgba(0, *color, alpha)
    g.add_color_stop_rgba(0.35, *color, alpha * 0.45)
    g.add_color_stop_rgba(1, *color, 0)
    ctx.set_source(g)
    ctx.arc(x, y, r, 0, 2 * math.pi)
    ctx.fill()


def fog_band(ctx, y, h, alpha, t, speed=10.0, seed=0, color=(0.72, 0.76, 0.80), x0=-1500, x1=4000):
    """Drifting soft fog made of overlapping elliptical puffs."""
    import random as _r
    r = _r.Random(seed)
    span = x1 - x0
    for i in range(26):
        bx = x0 + (r.random() * span + t * speed * (0.6 + r.random() * 0.8)) % span
        by = y + (r.random() - 0.5) * h * 0.6
        rx = 250 + r.random() * 450
        ry = h * (0.35 + r.random() * 0.4)
        ctx.save()
        ctx.translate(bx, by)
        ctx.scale(rx, ry)
        g = cairo.RadialGradient(0, 0, 0, 0, 0, 1)
        a = alpha * (0.5 + 0.5 * r.random())
        g.add_color_stop_rgba(0, *color, a)
        g.add_color_stop_rgba(1, *color, 0)
        ctx.set_source(g)
        ctx.arc(0, 0, 1, 0, 2 * math.pi)
        ctx.fill()
        ctx.restore()


def flame(ctx, x, y, s, t, seed=0, color_out=(1.0, 0.62, 0.18), color_in=(1.0, 0.93, 0.62)):
    """Flickering hand-drawn flame, base at (x,y), height ~ 60*s."""
    fl = 1 + 0.12 * math.sin(t * 23 + seed) + 0.08 * math.sin(t * 37 + seed * 2)
    sway = 6 * math.sin(t * 9 + seed) * s
    for col, sc in ((color_out, 1.0), (color_in, 0.55)):
        hgt = 60 * s * fl * sc
        wid = 16 * s * sc
        pts = [(x - wid, y), (x - wid * 0.9, y - hgt * 0.35), (x + sway * 0.5, y - hgt * 0.75), (x + sway, y - hgt),
               (x + wid * 0.6 + sway * 0.4, y - hgt * 0.55), (x + wid, y - hgt * 0.15), (x, y + wid * 0.3)]
        spline(ctx, pts)
        ctx.set_source_rgb(*col)
        ctx.fill()


def darkness(ctx, lights, base_alpha=0.92, color=(0.01, 0.015, 0.03)):
    """Cover the frame in darkness, punching soft holes at light positions.
    lights: list of (x, y, radius, strength) in current user space."""
    ctx.save()
    ctx.push_group()
    ctx.set_source_rgba(*color, base_alpha)
    ctx.paint()
    ctx.set_operator(cairo.OPERATOR_DEST_OUT)
    for x, y, r, s in lights:
        g = cairo.RadialGradient(x, y, 0, x, y, r)
        g.add_color_stop_rgba(0, 0, 0, 0, s)
        g.add_color_stop_rgba(0.45, 0, 0, 0, s * 0.75)
        g.add_color_stop_rgba(1, 0, 0, 0, 0)
        ctx.set_source(g)
        ctx.arc(x, y, r, 0, 2 * math.pi)
        ctx.fill()
    ctx.pop_group_to_source()
    ctx.paint()
    ctx.restore()


def hatch(ctx, x0, y0, x1, y1, step=14, angle=0.8, lw=2.0, alpha=0.35, seed=0):
    """Cross-hatching ink inside the current clip region bounds."""
    ctx.save()
    ctx.set_source_rgba(*INK, alpha)
    ctx.set_line_width(lw)
    L = math.hypot(x1 - x0, y1 - y0)
    cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
    ca, sa = math.cos(angle), math.sin(angle)
    n = int(L / step)
    for i in range(-n, n):
        o = i * step + snoise(seed, i) * 3
        px, py = cx - sa * o, cy + ca * o
        ctx.move_to(px - ca * L, py - sa * L)
        ctx.line_to(px + ca * L, py + sa * L)
    ctx.stroke()
    ctx.restore()
