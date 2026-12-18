#!/usr/bin/env python3
"""Ep17 thumbnail, in the Ep6 STILL LIT style: a real frame from the film (Biscuit frozen in his ice cube, big at the
lower left; Granny behind him, sipping her tea, very happy) with his 9 hearts (8 gone), two big yellow words in the
clear sky on the right and one short white hook line under them, the hearts under that.
  EP=17 W=1920 H=1080 NOLOG=1 EXTRA="thumb=a&cx=-0.75&cy=0.35&cz=1.45&tx=0.05&ty=0.9&fov=48&cf=scared&hx=0.58&hy=0.585" STILLS=thumbA \
      node render/render.mjs stills 1
  python3 render/ep17_thumb.py build/ep17/thumbA/t001.00.png output/Lost_Legends_Episode_017_thumbnail"""
import os, sys
from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FONTS = os.path.join(ROOT, 'build', 'fonts')
if not os.path.exists(os.path.join(FONTS, 'anton.ttf')):
    from fontTools.ttLib import TTFont
    os.makedirs(FONTS, exist_ok=True); f = TTFont(os.path.join(ROOT, 'film', 'fonts', 'anton.woff2')); f.flavor = None; f.save(os.path.join(FONTS, 'anton.ttf'))
src, out = sys.argv[1], sys.argv[2]
img = Image.open(src).convert('RGBA'); W, H = img.size


def words(img, text, right, base, size, fill, track=6, stroke=0.075):
    f = ImageFont.truetype(os.path.join(FONTS, 'anton.ttf'), size); sw = max(4, int(size * stroke))
    left = right - (sum(f.getlength(ch) for ch in text) + track * (len(text) - 1))
    def draw(dr, colour, dy=0):
        x = left
        for ch in text: dr.text((x, base + dy), ch, font=f, fill=colour, anchor='ls', stroke_width=sw, stroke_fill=colour if colour[3] < 255 else (0, 0, 0)); x += f.getlength(ch) + track
    sh = Image.new('RGBA', img.size, (0, 0, 0, 0)); draw(ImageDraw.Draw(sh), (0, 0, 0, 190), 10)
    img = Image.alpha_composite(img, sh.filter(ImageFilter.GaussianBlur(16)))
    t = Image.new('RGBA', img.size, (0, 0, 0, 0)); draw(ImageDraw.Draw(t), fill + (255,))
    return Image.alpha_composite(img, t)


# a soft darker corner behind the words, so yellow and white read on the bright sky
g = Image.new('L', (W, H), 0); ImageDraw.Draw(g).ellipse((W * 0.45, -H * 0.5, W * 1.35, H * 0.75), fill=110)
img = Image.alpha_composite(img, Image.merge('RGBA', [Image.new('L', (W, H), 0)] * 3 + [g.filter(ImageFilter.GaussianBlur(120))]))
img = words(img, '9 LIVES', W - 70, int(H * 0.33), 270, (255, 230, 0))
img = words(img, 'GRANNY USED 8', W - 74, int(H * 0.46), 112, (255, 255, 255), track=4)
img = img.convert('RGB')
img.save(out + '.png'); img.resize((1280, 720), Image.LANCZOS).save(out + '_1280.jpg', quality=92)
print(out + '.png', out + '_1280.jpg')
