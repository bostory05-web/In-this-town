#!/usr/bin/env python3
"""Ep17 thumbnail.
MAIN (style v, after the reference channel the viewer likes: the calm hero big in the middle, total chaos around,
two short lines in a fat rounded font, white on top, yellow at the bottom, e.g. "SHIP SINKS. / HE'S FINE."):
Granny in her rocking chair inside the volcano, smug, tea in hand, looking at us; burning rocks rain down, lava
bursts, Biscuit leaps in a panic beside her. Words: 8 LIVES GONE. / SHE'S FINE.
  EP=17 W=1920 H=1080 NOLOG=1 EXTRA="thumb=v&cx=0.15&cy=0.9&cz=2.1&tx=0.12&ty=1.17&tz=0&fov=48&cf=scared&ky=0.8" \
      STILLS=thumbV node render/render.mjs stills 1
  python3 render/ep17_thumb.py v build/ep17/thumbV/t001.00.png output/Lost_Legends_Episode_017_thumbnail
Old (style ice, not liked): Biscuit frozen in his ice cube on Everest, 9 LIVES / GRANNY USED 8 and the hearts.
  EXTRA="thumb=a&cx=-0.75&cy=0.35&cz=1.45&tx=0.05&ty=0.9&fov=48&cf=scared&hx=0.58&hy=0.585" STILLS=thumbA"""
import os, sys
from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FONTS = os.path.join(ROOT, 'build', 'fonts')
for n in ('anton', 'luckiest'):
    if not os.path.exists(os.path.join(FONTS, n + '.ttf')):
        from fontTools.ttLib import TTFont
        os.makedirs(FONTS, exist_ok=True); f = TTFont(os.path.join(ROOT, 'film', 'fonts', n + '.woff2')); f.flavor = None; f.save(os.path.join(FONTS, n + '.ttf'))
style, src, out = sys.argv[1], sys.argv[2], sys.argv[3]
img = Image.open(src).convert('RGBA'); W, H = img.size


def words(img, text, base, size, fill, font='anton', right=None, left=None, cx=None, track=6, stroke=0.075, shadow=10):
    f = ImageFont.truetype(os.path.join(FONTS, font + '.ttf'), size); sw = max(4, int(size * stroke))
    w = sum(f.getlength(ch) for ch in text) + track * (len(text) - 1)
    x0 = right - w if right is not None else (cx - w / 2 if cx is not None else left)
    def draw(dr, colour, dy=0):
        x = x0
        for ch in text: dr.text((x, base + dy), ch, font=f, fill=colour, anchor='ls', stroke_width=sw, stroke_fill=colour if colour[3] < 255 else (0, 0, 0)); x += f.getlength(ch) + track
    sh = Image.new('RGBA', img.size, (0, 0, 0, 0)); draw(ImageDraw.Draw(sh), (0, 0, 0, 200), shadow)
    img = Image.alpha_composite(img, sh.filter(ImageFilter.GaussianBlur(12)))
    t = Image.new('RGBA', img.size, (0, 0, 0, 0)); draw(ImageDraw.Draw(t), fill + (255,))
    return Image.alpha_composite(img, t)


def shade(img, box, a):  # a soft dark patch behind words
    g = Image.new('L', (W, H), 0); ImageDraw.Draw(g).ellipse(box, fill=a)
    return Image.alpha_composite(img, Image.merge('RGBA', [Image.new('L', (W, H), 0)] * 3 + [g.filter(ImageFilter.GaussianBlur(110))]))


if style == 'v':
    from PIL import ImageEnhance
    img = ImageEnhance.Contrast(ImageEnhance.Color(img.convert('RGB')).enhance(1.18)).enhance(1.1).convert('RGBA')
    img = shade(img, (-W * 0.1, -H * 0.45, W * 1.1, H * 0.32), 120)
    img = shade(img, (-W * 0.1, H * 0.72, W * 1.1, H * 1.4), 120)
    img = words(img, '8 LIVES GONE.', int(H * 0.215), 205, (255, 255, 255), font='luckiest', cx=W / 2, track=4, stroke=0.09, shadow=12)
    img = words(img, "SHE'S FINE.", int(H * 0.955), 225, (255, 230, 0), font='luckiest', cx=W / 2, track=4, stroke=0.09, shadow=12)
else:
    img = shade(img, (W * 0.45, -H * 0.5, W * 1.35, H * 0.75), 110)
    img = words(img, '9 LIVES', int(H * 0.33), 270, (255, 230, 0), right=W - 70)
    img = words(img, 'GRANNY USED 8', int(H * 0.46), 112, (255, 255, 255), right=W - 74, track=4)
img = img.convert('RGB')
img.save(out + '.png'); img.resize((1280, 720), Image.LANCZOS).save(out + '_1280.jpg', quality=92)
print(out + '.png', out + '_1280.jpg')
