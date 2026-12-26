#!/usr/bin/env python3
"""The Last Stop, widescreen thumbnail: EXTRA=cover=1 EP=laststop W=1920 H=1080 STILLS=cov node render/render.mjs stills 3, then this: a little more light and colour, two lines of letters."""
from PIL import Image, ImageDraw, ImageFont, ImageEnhance, ImageFilter
import glob
im = Image.open('build/eplaststop/cov/t003.00.png').convert('RGB'); im = ImageEnhance.Color(ImageEnhance.Brightness(im).enhance(1.10)).enhance(1.14)
import os; F = os.path.join(os.environ.get('FONTS', '/tmp/claude-0/s/608296234739/scratchpad/tts'), 'anton.ttf')  # film/fonts/anton.woff2 as a ttf
def text(t, x, y, size, col, rot=-3):
    f = ImageFont.truetype(F, size); L = Image.new('RGBA', im.size, (0, 0, 0, 0)); d = ImageDraw.Draw(L); d.text((x, y), t, font=f, fill=col, stroke_width=size // 13, stroke_fill=(16, 12, 40)); L = L.rotate(-rot, center=(x, y), resample=Image.BICUBIC)
    sh = Image.new('RGBA', im.size, (0, 0, 0, 0)); sh.paste((8, 4, 30, 170), (10, 16), L.split()[3]); sh = sh.filter(ImageFilter.GaussianBlur(10)); im.paste(sh, (0, 0), sh); im.paste(L, (0, 0), L)
text('NOBODY', 56, 44, 236, (255, 255, 255)); text('COMES BACK', 62, 300, 150, (255, 226, 40))
im.save('output/Town_Last_Stop_thumbnail.png'); im.resize((336, 189), Image.LANCZOS).save('build/eplaststop/cov/small.png')
