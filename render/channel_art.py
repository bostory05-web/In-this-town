#!/usr/bin/env python3
"""Channel banner (2560x1440) and profile picture (800x800) for the Granny & Biscuit era, in the style of the
reference channel the viewer likes (the calm hero with his drink, the channel name big, one short tagline).
Frames: Granny in her rocking chair in the blue sky, smug, tea in hand; Biscuit beside her (banner) or on the chair
back (profile picture). Everything that matters sits in YouTube's banner safe area (1546x423, centred).
  EP=17 W=2560 H=1440 NOLOG=1 EXTRA="thumb=s&cx=1.15&cy=1.18&cz=7.2&tx=1.15&ty=1.18&tz=0&fov=30&cb=0.45" STILLS=banner \
      node render/render.mjs stills 1
  EP=17 W=800 H=800 NOLOG=1 EXTRA="thumb=s&cx=0.15&cy=1.3&cz=2.5&tx=0.12&ty=1.22&tz=0&fov=34" STILLS=pfp \
      node render/render.mjs stills 1
  python3 render/channel_art.py build/ep17/banner/t001.00.png build/ep17/pfp/t001.00.png output/Lost_Legends_Channel"""
import os, sys
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FONTS = os.path.join(ROOT, 'build', 'fonts')
if not os.path.exists(os.path.join(FONTS, 'luckiest.ttf')):
    from fontTools.ttLib import TTFont
    os.makedirs(FONTS, exist_ok=True); f = TTFont(os.path.join(ROOT, 'film', 'fonts', 'luckiest.woff2')); f.flavor = None; f.save(os.path.join(FONTS, 'luckiest.ttf'))
banner_src, pfp_src, out = sys.argv[1:4]
NAME = os.environ.get('NAME', 'LOST LEGENDS')  # the Granny series runs on the viewer's other channel: NAME='EVENT HORIZON'


def words(img, text, base, size, fill, left, track=4, stroke=0.09, shadow=10):
    f = ImageFont.truetype(os.path.join(FONTS, 'luckiest.ttf'), size); sw = max(4, int(size * stroke))
    def draw(dr, colour, dy=0):
        x = left
        for ch in text: dr.text((x, base + dy), ch, font=f, fill=colour, anchor='ls', stroke_width=sw, stroke_fill=colour if colour[3] < 255 else (0, 0, 0)); x += f.getlength(ch) + track
    sh = Image.new('RGBA', img.size, (0, 0, 0, 0)); draw(ImageDraw.Draw(sh), (0, 0, 0, 170), shadow)
    img = Image.alpha_composite(img, sh.filter(ImageFilter.GaussianBlur(10)))
    t = Image.new('RGBA', img.size, (0, 0, 0, 0)); draw(ImageDraw.Draw(t), fill + (255,))
    return Image.alpha_composite(img, t), left + sum(f.getlength(ch) for ch in text) + track * (len(text) - 1)


def pop(img): return ImageEnhance.Contrast(ImageEnhance.Color(img.convert('RGB')).enhance(1.15)).enhance(1.05).convert('RGBA')


# ---- banner: the name big beside Granny, the tagline under it, all inside the safe area (x 507-2053, y 508-931)
b = pop(Image.open(banner_src)); W, H = b.size
x0 = int(W * 0.418)
fn = ImageFont.truetype(os.path.join(FONTS, 'luckiest.ttf'), 148); wn = sum(fn.getlength(ch) for ch in NAME) + 4 * (len(NAME) - 1)
size = int(min(148, 148 * (W * 2010 / 2560 - x0) / wn))  # fit inside the safe area (right edge 2053 of 2560)
b, x1 = words(b, NAME, int(H * 0.545), size, (255, 255, 255), x0, stroke=0.1, shadow=12)
b, _ = words(b, "GRANNY IS ALWAYS FINE.", int(H * 0.615), 70, (255, 230, 0), x0 + 6, track=3)
b.convert('RGB').save(out + '_Banner.png')
# a preview of what each screen shows (red: safe area on every device)
pv = b.convert('RGB').copy(); d = ImageDraw.Draw(pv); sw, sh = 1546 * W / 2560, 423 * H / 1440
d.rectangle(((W - sw) / 2, (H - sh) / 2, (W + sw) / 2, (H + sh) / 2), outline=(255, 0, 0), width=4)
pv.resize((1280, 720), Image.LANCZOS).save(out + '_Banner_preview.jpg', quality=88)

# ---- profile picture: Granny's smug face with her tea, Biscuit peeking over the chair; shown as a circle
p = pop(Image.open(pfp_src)).convert('RGB'); p.save(out + '_ProfilePicture.png')
m = Image.new('L', p.size, 0); ImageDraw.Draw(m).ellipse((0, 0) + p.size, fill=255)
c = Image.new('RGBA', p.size, (0, 0, 0, 0)); c.paste(p, (0, 0), m); c.save(out + '_ProfilePicture_circle_preview.png')
print(out + '_Banner.png', out + '_ProfilePicture.png')
