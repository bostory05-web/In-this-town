#!/usr/bin/env python3
"""Clean two-word thumbnails, composited from 3D layers rendered by the thumb page (render.mjs thumb L_*):
one big subject with a coloured glow, a softened background, 2 words in heavy block letters (white + one accent).
Ep5: EP=5 THUMBPAGE=thumb5.html W=1920 H=1080 node render/render.mjs thumb L_plate L_helm L_you
     python3 render/thumb_compose.py build/thumb build/thumb/c stare
Usage: python3 render/thumb_compose.py <layers dir> <out dir> [variant ...]"""
import os, sys
from PIL import Image, ImageDraw, ImageFilter, ImageFont, ImageChops, ImageEnhance

W, H = 1920, 1080
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FONTS = os.environ.get('FONTS', os.path.join(ROOT, 'build', 'fonts'))
LD, OD = sys.argv[1], sys.argv[2]
os.makedirs(FONTS, exist_ok=True)
for n in ('anton', 'luckiest'):  # PIL needs TTF: unpack the film's woff2 fonts once
    if not os.path.exists(os.path.join(FONTS, n + '.ttf')):
        from fontTools.ttLib import TTFont
        f = TTFont(os.path.join(ROOT, 'film', 'fonts', n + '.woff2')); f.flavor = None; f.save(os.path.join(FONTS, n + '.ttf'))

def layer(n): return Image.open(os.path.join(LD, n + '.png')).convert('RGBA')

def plate(blur=3.0, dark=0.0, sat=1.0):
    p = layer('L_plate').convert('RGB')
    if blur: p = p.filter(ImageFilter.GaussianBlur(blur))
    if sat != 1: p = ImageEnhance.Color(p).enhance(sat)
    if dark: p = ImageEnhance.Brightness(p).enhance(1 - dark)
    return p.convert('RGBA')

def gradient(img, x0, x1, alpha, col=(0, 4, 12)):
    """darken from x0 (full) to x1 (none)"""
    g = Image.new('L', (W, 1))
    for x in range(W):
        k = (x - x0) / (x1 - x0); g.putpixel((x, 0), int(255 * alpha * max(0, min(1, 1 - k))))
    m = g.resize((W, H)); over = Image.new('RGBA', (W, H), col + (255,)); over.putalpha(m)
    return Image.alpha_composite(img, over)

def vignette(img, a=0.45):
    m = Image.new('L', (W, H), 0); d = ImageDraw.Draw(m)
    d.ellipse([-W * 0.15, -H * 0.25, W * 1.15, H * 1.25], fill=255); m = m.filter(ImageFilter.GaussianBlur(160))
    dark = Image.new('RGBA', (W, H), (0, 0, 0, int(255 * a))); dark.putalpha(ImageChops.invert(m).point(lambda v: int(v * a)))
    return Image.alpha_composite(img, dark)

def subject(img, cut, *, height, cx, bottom=H, glow=(120, 220, 255), glow_a=0.9, glow_r=60, shadow=0.6, fade=None):
    """place the cut-out so its visible part is `height` px tall, centred at cx, its bottom at `bottom`"""
    bb = cut.getbbox(); c = cut.crop(bb)
    s = height / c.height; c = c.resize((max(1, int(c.width * s)), int(c.height * s)), Image.LANCZOS)
    x, y = int(cx - c.width / 2), int(bottom - c.height)
    a = Image.new('L', (W, H), 0); a.paste(c.getchannel('A'), (x, y))
    # soft dark shadow, then the coloured glow, then the subject
    sh = Image.new('RGBA', (W, H), (0, 0, 0, 0)); sh.putalpha(a.filter(ImageFilter.GaussianBlur(25)).point(lambda v: int(v * shadow)))
    img = Image.alpha_composite(img, sh)
    for r, k in ((glow_r * 1.8, 0.6), (glow_r * 0.7, 1.0)):
        g = Image.new('RGBA', (W, H), glow + (0,)); g.putalpha(a.filter(ImageFilter.GaussianBlur(r)).point(lambda v: min(255, int(v * glow_a * k * 1.6))))
        img = Image.alpha_composite(img, g)
    s_l = Image.new('RGBA', (W, H), (0, 0, 0, 0)); s_l.paste(c, (x, y), c)
    if fade:  # (y0, y1, k): darken the subject towards the bottom, so the face carries the frame
        y0, y1, k = fade; g = Image.new('L', (1, H))
        for yy in range(H): g.putpixel((0, yy), int(255 * (1 - k * max(0, min(1, (yy - y0) / (y1 - y0))))))
        g = g.resize((W, H)).convert('RGB'); rgb = ImageChops.multiply(s_l.convert('RGB'), g); rgb.putalpha(s_l.getchannel('A')); s_l = rgb
    return Image.alpha_composite(img, s_l), (x, y, x + c.width, y + c.height)

def words(img, text, *, right=None, left=None, base, size, fill, glow=None, font='anton', track=6, max_w=None, stroke=0.075):
    f = ImageFont.truetype(os.path.join(FONTS, font + '.ttf'), size)
    def width(f): return sum(f.getlength(ch) for ch in text) + track * (len(text) - 1)
    while max_w and width(f) > max_w: size -= 4; f = ImageFont.truetype(os.path.join(FONTS, font + '.ttf'), size)
    w = width(f); x0 = (right - w) if right is not None else left
    sw = max(4, int(size * stroke))
    def draw(dr, colour, sw_, dx=0, dy=0):
        x = x0
        for ch in text:
            dr.text((x + dx, base + dy), ch, font=f, fill=colour, anchor='ls', stroke_width=sw_, stroke_fill=colour); x += f.getlength(ch) + track
    # drop shadow
    sh = Image.new('RGBA', (W, H), (0, 0, 0, 0)); draw(ImageDraw.Draw(sh), (0, 0, 0, 200), sw, 0, 10)
    img = Image.alpha_composite(img, sh.filter(ImageFilter.GaussianBlur(18)))
    if glow:
        g = Image.new('RGBA', (W, H), (0, 0, 0, 0)); draw(ImageDraw.Draw(g), glow, sw * 2)
        img = Image.alpha_composite(img, g.filter(ImageFilter.GaussianBlur(40)))
    t = Image.new('RGBA', (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(t)
    x = x0
    for ch in text:
        d.text((x, base), ch, font=f, fill=fill, anchor='ls', stroke_width=sw, stroke_fill=(0, 0, 0)); x += f.getlength(ch) + track
    return Image.alpha_composite(img, t), (x0, base - size * 0.75, x0 + w, base)

WHITE, RED, ICE = (255, 255, 255), (255, 36, 36), (150, 225, 255)

def stare():
    img = plate(blur=2.5, dark=0.1, sat=1.1); img = gradient(img, 0, 1150, 0.8)
    img, bb = subject(img, layer('L_helm'), height=1085, cx=545, bottom=H + 60, glow=ICE, glow_a=0.7, fade=(700, 1080, 0.65))
    img = vignette(img, 0.4)
    img, _ = words(img, 'FROZEN', right=1880, base=290, size=270, fill=WHITE, glow=ICE + (150,), max_w=930)
    img, _ = words(img, '200 YEARS', right=1880, base=545, size=255, fill=RED, glow=(255, 0, 0, 120), max_w=1000)
    return img

def scream():
    img = plate(blur=2.5, dark=0.1, sat=1.1); img = gradient(img, 0, 1100, 0.75)
    img, bb = subject(img, layer('L_you'), height=1080, cx=480, bottom=H + 60, glow=(255, 40, 40), glow_a=0.55, fade=(760, 1080, 0.55))
    img = vignette(img, 0.4)
    img, _ = words(img, '200 YEARS', right=1880, base=285, size=255, fill=RED, glow=(255, 0, 0, 120), max_w=1000)
    img, _ = words(img, 'FROZEN', right=1880, base=545, size=270, fill=WHITE, glow=ICE + (150,), max_w=930)
    return img

V = {'stare': stare, 'scream': scream}
os.makedirs(OD, exist_ok=True)
for n in (sys.argv[3:] or V):
    im = V[n]().convert('RGB'); p = os.path.join(OD, n + '.jpg'); im.save(p, quality=92)
    im.resize((320, 180), Image.LANCZOS).save(os.path.join(OD, n + '_small.png'))
    print(p, os.path.getsize(p) // 1024, 'KB')
