#!/usr/bin/env python3
"""Channel banner (2560x1440) and profile picture (800x800) for the Granny & Biscuit era, in the style of the
reference channel the viewer likes (the calm hero with his drink, the channel name big, one short tagline).
Frames: Granny in her rocking chair in the blue sky, smug, tea in hand; Biscuit beside her (banner) or on the chair
back (profile picture). Everything that matters sits in YouTube's banner safe area (1546x423, centred).
  EP=17 W=2560 H=1440 NOLOG=1 EXTRA="thumb=s&cx=1.15&cy=1.18&cz=7.2&tx=1.15&ty=1.18&tz=0&fov=30&cb=0.45" STILLS=banner \
      node render/render.mjs stills 1
  EP=17 W=800 H=800 NOLOG=1 EXTRA="thumb=s&cx=0.15&cy=1.3&cz=2.5&tx=0.12&ty=1.22&tz=0&fov=34" STILLS=pfp \
      node render/render.mjs stills 1
  NAME='EVENT HORIZON' python3 render/channel_art.py build/ep17/banner/t001.00.png build/ep17/pfp/t001.00.png output/Event_Horizon_Channel
Lost Legends (the Kestrel crew on deck, the group photo of film/js/epcrew with a camera from the URL):
  EP=crew W=2560 H=1440 NOLOG=1 EXTRA="cx=0.6&cy=4.5&cz=16&tx=0.6&ty=0.9&tz=-0.45&fov=22" STILLS=banner node render/render.mjs stills 49.71
  EP=crew W=800 H=800 NOLOG=1 EXTRA="solo=finn&cx=2.97&cy=1.0&cz=1.45&tx=2.97&ty=0.93&tz=-0.54&fov=33" STILLS=pfp node render/render.mjs stills 49.71
  TAG='EVERY LEGEND HAS|A TRUE STORY.' X0=0.205 XR=0.515 NY=0.49 DIM=110 python3 render/channel_art.py \
      build/epcrew/banner/t049.71.png build/epcrew/pfp/t049.71.png output/Lost_Legends_Channel"""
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
# text block: left edge X0 and right edge XR (fractions of the width), name baseline NY; TAG lines split by '|'
TAG = os.environ.get('TAG', 'GRANNY IS ALWAYS FINE.').split('|')
x0, xr, ny = int(W * float(os.environ.get('X0', 0.418))), W * float(os.environ.get('XR', 2010 / 2560)), float(os.environ.get('NY', 0.545))
if os.environ.get('DIM'):  # a soft dark patch behind the words, so they read over a busy deck
    m = Image.new('L', b.size, 0); ImageDraw.Draw(m).ellipse((x0 - W * 0.08, H * (ny - 0.17), xr + W * 0.05, H * (ny + 0.05 + 0.055 * len(TAG))), fill=int(os.environ['DIM']))
    b = Image.composite(Image.new('RGBA', b.size, (0, 0, 0, 255)), b, m.filter(ImageFilter.GaussianBlur(70)))
fn = ImageFont.truetype(os.path.join(FONTS, 'luckiest.ttf'), 148); wn = sum(fn.getlength(ch) for ch in NAME) + 4 * (len(NAME) - 1)
size = int(min(148, 148 * (xr - x0) / wn))  # fit inside the safe area (right edge 2053 of 2560)
b, x1 = words(b, NAME, int(H * ny), size, (255, 255, 255), x0, stroke=0.1, shadow=12)
ft = ImageFont.truetype(os.path.join(FONTS, 'luckiest.ttf'), 70)
ts = int(min(70, min(70 * (xr - x0 - 6) / (sum(ft.getlength(ch) for ch in t) + 3 * (len(t) - 1)) for t in TAG)))
for i, t in enumerate(TAG): b, _ = words(b, t, int(H * ny + (i + 1) * ts * 1.12 + 0.012 * H), ts, (255, 230, 0), x0 + 6, track=3)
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
