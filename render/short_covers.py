#!/usr/bin/env python3
"""Vertical covers (1080x1920) for the Shorts, in the channel's clean two-word style: one frame from the Short,
darkened behind the words, 2 lines of heavy block letters (white + red). The words sit in the upper-middle
of the frame, clear of the Shorts player's buttons and title at the bottom.
Usage: python3 render/short_covers.py   (reads the list below; frames are pulled from the rendered Shorts)"""
import os, subprocess, sys
from PIL import Image, ImageDraw, ImageFilter, ImageFont, ImageEnhance

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
W, H = 1080, 1920
FONTS = os.path.join(ROOT, 'build', 'fonts')
OUT = os.path.join(ROOT, 'output')
WHITE, RED, ICE = (255, 255, 255), (255, 36, 36), (150, 225, 255)
# (output name, video, time in the Short, line 1 (white), line 2 (red), y of line 2 baseline)
COVERS = [
    # frames come from the clean vertical renders (no captions)
    ('Lost_Legends_Episode_005_short1_cover.jpg', 'build/ep5/short/v3_g2.mp4', 36.3, 'THE INK WAS', 'STILL WET', 700),   # the page: "Welcome aboard."
    ('Lost_Legends_Episode_005_short2_cover.jpg', 'build/ep5/short/v3_g3.mp4', 19.1, "DON'T", 'LOOK BACK', 470),        # the jump, aurora behind
    ('Lost_Legends_Episode_005_short3_cover.jpg', 'build/ep5/short/v3_g1.mp4', 3.9, 'FROZEN', '200 YEARS', 1390),       # the ship under the aurora
    # Ep9 (bright cartoon look: yellow second line, as on the episode thumbnails): a still of "It's holding!" (film 129.6 s)
    # framed with room above Finn's hair (script/ep9/shorts/short1_cover_segs.json, first entry, rendered with
    # `VERT=1 EP=9 W=1080 H=1920 node render/render.mjs cut <that json> build/ep9/short/cover_stills stills`);
    # a short dark band, so it stops above his face
    ('Lost_Legends_Episode_009_short1_cover.jpg', 'build/ep9/short/cover_stills/s0_129.62.png', None, 'WALKING', 'ON THE SEA', 540,
     {'col': (255, 230, 0), 'reach': 380}),
]
ONLY = os.environ.get('ONLY', '')  # e.g. ONLY=009 to make just those covers
TIMES = {k: float(v) for k, v in (a.split('=') for a in sys.argv[1:])}  # e.g. short1=12.3 to pick the frame

def frame(video, t):
    if video.endswith('.png'): return Image.open(os.path.join(ROOT, video)).convert('RGB')  # a rendered still
    p = os.path.join(ROOT, 'build', 'ep5', 'short', 'cover_src.png')
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', f'{t:.3f}', '-i', os.path.join(ROOT, video), '-frames:v', '1', p], check=True)
    return Image.open(p).convert('RGB')

def words(img, text, base, size, fill, glow, max_w=980, track=5):
    f = ImageFont.truetype(os.path.join(FONTS, 'anton.ttf'), size)
    width = lambda f: sum(f.getlength(c) for c in text) + track * (len(text) - 1)
    while width(f) > max_w: size -= 4; f = ImageFont.truetype(os.path.join(FONTS, 'anton.ttf'), size)
    x0 = (W - width(f)) / 2; sw = max(4, int(size * 0.075))
    def draw(layer, colour, stroke, dy=0):
        d = ImageDraw.Draw(layer); x = x0
        for c in text: d.text((x, base + dy), c, font=f, fill=colour, anchor='ls', stroke_width=stroke, stroke_fill=colour); x += f.getlength(c) + track
    sh = Image.new('RGBA', (W, H), (0, 0, 0, 0)); draw(sh, (0, 0, 0, 200), sw, 10); img = Image.alpha_composite(img, sh.filter(ImageFilter.GaussianBlur(18)))
    g = Image.new('RGBA', (W, H), (0, 0, 0, 0)); draw(g, glow, sw * 2); img = Image.alpha_composite(img, g.filter(ImageFilter.GaussianBlur(40)))
    t = Image.new('RGBA', (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(t); x = x0
    for c in text: d.text((x, base), c, font=f, fill=fill, anchor='ls', stroke_width=sw, stroke_fill=(0, 0, 0)); x += f.getlength(c) + track
    return Image.alpha_composite(img, t)

for i, (name, video, t, l1, l2, y2, *opt) in enumerate(COVERS):
    opt = opt[0] if opt else {}  # col: line 2 colour (default red), reach: how far the dark band reaches (px)
    if ONLY not in name: continue
    t = TIMES.get(f'short{i + 1}', t if t is not None else 1.0)
    im = ImageEnhance.Contrast(frame(video, t)).enhance(1.08).convert('RGBA')
    shade = Image.new('L', (1, H))  # darken the band behind the words
    for y in range(H): shade.putpixel((0, y), int(150 * max(0.0, 1 - abs(y - (y2 - 170)) / opt.get('reach', 520))))
    dark = Image.new('RGBA', (W, H), (0, 4, 12, 255)); dark.putalpha(shade.resize((W, H))); im = Image.alpha_composite(im, dark)
    im = words(im, l1, y2 - 240, 230, WHITE, ICE + (140,))
    c2 = opt.get('col', RED)
    im = words(im, l2, y2, 250, c2, c2 + (120,))
    im.convert('RGB').save(os.path.join(OUT, name), quality=92); print(os.path.join(OUT, name))
