#!/usr/bin/env python3
"""Ep18 thumbnail, a new SPLIT-SCREEN style: cause on the left, effect on the right.
Left: the chair's two buttons, MOON and TIME, the red TIME button circled in red.
Right: the T-rex's open jaws right above Biscuit. A jagged white lightning split between them.
Words: WRONG (white, top) / BUTTON. (yellow, bottom), Luckiest Guy, on the left half only (the T-rex stays clean).
  EP=18 W=1000 H=1080 NOLOG=1 EXTRA="thumb=b&g=hide&yaw=0.35&pitch=0.45&d=0.42&fov=40" STILLS=thumbL node render/render.mjs stills 1
  EP=18 W=1000 H=1080 NOLOG=1 EXTRA="thumb=r&cx=0.5&cy=-0.12&cz=2.2&m=0.5&fov=62" STILLS=thumbR node render/render.mjs stills 1
  python3 render/ep18_thumb.py build/ep18/thumbL/t001.00.png build/ep18/thumbR/t001.00.png output/Lost_Legends_Episode_018_thumbnail"""
import math, os, sys
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FONTS = os.path.join(ROOT, 'build', 'fonts')
for n in ('anton', 'luckiest'):
    if not os.path.exists(os.path.join(FONTS, n + '.ttf')):
        from fontTools.ttLib import TTFont
        os.makedirs(FONTS, exist_ok=True); f = TTFont(os.path.join(ROOT, 'film', 'fonts', n + '.woff2')); f.flavor = None; f.save(os.path.join(FONTS, n + '.ttf'))
srcL, srcR, out = sys.argv[1:4]
W, H = 1920, 1080


def pop(im):
    return ImageEnhance.Contrast(ImageEnhance.Color(im.convert('RGB')).enhance(1.15)).enhance(1.08).convert('RGBA')


L, R = pop(Image.open(srcL)), pop(Image.open(srcR))
# the split: a lightning zigzag from (TOPX, 0) to (BOTX, H)
TOPX, BOTX = 1010, 890
pts = [(TOPX, -10)]
for i, (fy, dx) in enumerate([(0.17, 55), (0.33, -40), (0.5, 60), (0.66, -45), (0.83, 50)]):
    pts.append((TOPX + (BOTX - TOPX) * fy + dx, H * fy))
pts.append((BOTX, H + 10))
img = Image.new('RGBA', (W, H), (0, 0, 0, 255))
img.paste(R, (W - R.width, 0))
mask = Image.new('L', (W, H), 0); ImageDraw.Draw(mask).polygon([(0, -10)] + pts + [(0, H + 10)], fill=255)
left = Image.new('RGBA', (W, H)); left.paste(L, (0, 0))
img = Image.composite(left, img, mask)


def stroke_line(img, pts, width, colour, blur=0):
    lay = Image.new('RGBA', img.size, (0, 0, 0, 0)); d = ImageDraw.Draw(lay)
    d.line(pts, fill=colour, width=width, joint='curve')
    for p in pts: d.ellipse((p[0] - width / 2, p[1] - width / 2, p[0] + width / 2, p[1] + width / 2), fill=colour)
    if blur: lay = lay.filter(ImageFilter.GaussianBlur(blur))
    return Image.alpha_composite(img, lay)


img = stroke_line(img, pts, 46, (0, 0, 0, 150), 14)        # soft shadow
img = stroke_line(img, pts, 40, (255, 240, 150, 210), 10)  # warm glow
img = stroke_line(img, pts, 16, (255, 255, 255, 255))      # the white bolt

# find the red TIME button in the left render: strong red pixels in the upper middle
px = L.convert('RGB').load(); xs, ys = [], []
for y in range(int(L.height * 0.15), int(L.height * 0.6), 2):
    for x in range(int(L.width * 0.1), int(L.width * 0.75), 2):
        r, g, b = px[x, y]
        if r > 190 and g < 70 and b < 80: xs.append(x); ys.append(y)
xs.sort(); ys.sort()
bx0, bx1, by0, by1 = xs[len(xs) // 50], xs[-len(xs) // 50 - 1], ys[len(ys) // 50], ys[-len(ys) // 50 - 1]
cx, cy = (bx0 + bx1) / 2, (by0 + by1) / 2 + (by1 - by0) * 0.85   # circle the button AND its TIME label below it
rx, ry = (bx1 - bx0) * 0.95 + 40, (by1 - by0) * 1.45 + 40


def ring(img, cx, cy, rx, ry, w, colour, blur=0, rot=-8):
    lay = Image.new('RGBA', img.size, (0, 0, 0, 0)); d = ImageDraw.Draw(lay)
    a0, a1, n = -100, 275, 90   # a hand-drawn loop: a little over one turn, the end overshoots
    p = []
    for i in range(n + 1):
        a = math.radians(a0 + (a1 - a0) * i / n); s = 1 + 0.06 * i / n
        x, y = rx * s * math.cos(a), ry * s * math.sin(a); c, si = math.cos(math.radians(rot)), math.sin(math.radians(rot))
        p.append((cx + x * c - y * si, cy + x * si + y * c))
    d.line(p, fill=colour, width=w, joint='curve')
    for q in (p[0], p[-1]): d.ellipse((q[0] - w / 2, q[1] - w / 2, q[0] + w / 2, q[1] + w / 2), fill=colour)
    if blur: lay = lay.filter(ImageFilter.GaussianBlur(blur))
    return Image.alpha_composite(img, lay)


img = ring(img, cx, cy + 6, rx, ry, 34, (0, 0, 0, 140), 8)
img = ring(img, cx, cy, rx, ry, 30, (255, 255, 255, 255))
img = ring(img, cx, cy, rx, ry, 18, (235, 20, 30, 255))


def arrow(img, tip, ang, length, colour, w):  # a fat arrow, its tip at `tip`, coming from direction `ang` (degrees)
    a = math.radians(ang); ux, uy = math.cos(a), math.sin(a); nx, ny = -uy, ux
    tx, ty = tip; hl, hw = w * 1.9, w * 1.55
    bx, by = tx + ux * hl, ty + uy * hl; ex, ey = tx + ux * length, ty + uy * length
    poly = [(tx, ty), (bx + nx * hw, by + ny * hw), (bx + nx * w / 2, by + ny * w / 2), (ex + nx * w / 2, ey + ny * w / 2),
            (ex - nx * w / 2, ey - ny * w / 2), (bx - nx * w / 2, by - ny * w / 2), (bx - nx * hw, by - ny * hw)]
    sh = Image.new('RGBA', img.size, (0, 0, 0, 0)); ImageDraw.Draw(sh).polygon([(x, y + 10) for x, y in poly], fill=(0, 0, 0, 150))
    img = Image.alpha_composite(img, sh.filter(ImageFilter.GaussianBlur(9)))
    lay = Image.new('RGBA', img.size, (0, 0, 0, 0)); d = ImageDraw.Draw(lay)
    d.polygon(poly, fill=colour, outline=(255, 255, 255, 255), width=9)
    return Image.alpha_composite(img, lay)


img = arrow(img, (cx + rx * 0.8, cy + ry * 0.55), 32, 250, (235, 20, 30, 255), 62)


def words(img, text, base, size, fill, cx, track=4, stroke=0.09, shadow=12):
    f = ImageFont.truetype(os.path.join(FONTS, 'luckiest.ttf'), size); sw = max(4, int(size * stroke))
    w = sum(f.getlength(ch) for ch in text) + track * (len(text) - 1); x0 = cx - w / 2
    def draw(dr, colour, dy=0):
        x = x0
        for ch in text: dr.text((x, base + dy), ch, font=f, fill=colour, anchor='ls', stroke_width=sw, stroke_fill=colour if colour[3] < 255 else (0, 0, 0)); x += f.getlength(ch) + track
    sh = Image.new('RGBA', img.size, (0, 0, 0, 0)); draw(ImageDraw.Draw(sh), (0, 0, 0, 200), shadow)
    img = Image.alpha_composite(img, sh.filter(ImageFilter.GaussianBlur(12)))
    t = Image.new('RGBA', img.size, (0, 0, 0, 0)); draw(ImageDraw.Draw(t), fill + (255,))
    return Image.alpha_composite(img, t)


def shade(img, box, a):
    g = Image.new('L', (W, H), 0); ImageDraw.Draw(g).ellipse(box, fill=a)
    g = Image.composite(g, Image.new('L', (W, H), 0), mask)
    return Image.alpha_composite(img, Image.merge('RGBA', [Image.new('L', (W, H), 0)] * 3 + [g.filter(ImageFilter.GaussianBlur(90))]))


img = shade(img, (-200, -300, 1150, 300), 120)
img = shade(img, (-200, 820, 1150, 1400), 120)
img = words(img, 'WRONG', 225, 230, (255, 255, 255), cx=470)
img = words(img, 'BUTTON.', 1035, 205, (255, 230, 0), cx=460)
img = img.convert('RGB')
img.save(out + '.png'); img.resize((1280, 720), Image.LANCZOS).save(out + '_1280.jpg', quality=92)
print(out + '.png', out + '_1280.jpg', 'button box', bx0, bx1, by0, by1)
