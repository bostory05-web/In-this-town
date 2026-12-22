import sys, glob, os
from PIL import Image, ImageDraw
d, out = sys.argv[1], sys.argv[2]; cols = int(sys.argv[3]) if len(sys.argv) > 3 else 4
fs = sorted(glob.glob(d + '/*.png'), key=lambda p: float(os.path.basename(p)[1:-4]))
if len(sys.argv) > 5: a, b = int(sys.argv[4]), int(sys.argv[5]); fs = fs[a:b]
w, h = Image.open(fs[0]).size; s = 400 / w; tw, th = int(w * s), int(h * s)
rows = (len(fs) + cols - 1) // cols; sheet = Image.new('RGB', (cols * tw, rows * th), 'black'); dr = ImageDraw.Draw(sheet)
for i, f in enumerate(fs):
    im = Image.open(f).convert('RGB').resize((tw, th)); x, y = (i % cols) * tw, (i // cols) * th; sheet.paste(im, (x, y)); dr.text((x + 4, y + 4), os.path.basename(f)[:-4], fill='yellow')
sheet.save(out)
