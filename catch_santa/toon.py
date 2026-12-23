"""Hand-drawn style primitives for the Awkward Cartoon Universe.

Everything is vector-drawn with pycairo. Outlines are Catmull-Rom splines
whose control points jitter a little every few frames ("line boil"), which
gives the imperfect, hand-inked look.
"""
import math
import cairo

W, H = 1080, 1920
FPS = 30

INK = (0.09, 0.07, 0.07)
STATE = {"boil": 0, "t": 0.0}


def set_frame(frame):
    STATE["boil"] = frame // 4          # outlines re-ink ~7.5x per second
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
            ctx.set_source_rgba(0.25, 0.08, 0.15, al)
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
def text(ctx, s, x, y, size, color=(1, 1, 1), font="Luckiest Guy", outline=0.0,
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


def text_width(ctx, s, size, font="Luckiest Guy"):
    ctx.save()
    ctx.select_font_face(font, cairo.FONT_SLANT_NORMAL, cairo.FONT_WEIGHT_BOLD)
    ctx.set_font_size(size)
    w = ctx.text_extents(s).x_advance
    ctx.restore()
    return w
