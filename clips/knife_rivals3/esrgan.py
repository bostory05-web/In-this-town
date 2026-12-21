"""Real-ESRGAN compact (realesr-general-x4v3) upscaler on CPU: frames dir in -> frames dir out.
python esrgan.py <model.pth> <in_dir> <out_dir> <W> <H>   (output resized to WxH with Lanczos)"""
import sys, os, glob, torch, torch.nn as nn, numpy as np
from PIL import Image

class SRVGGNetCompact(nn.Module):
    def __init__(s, nin=3, nout=3, nf=64, nconv=32, up=4):
        super().__init__()
        s.up = up
        b = [nn.Conv2d(nin, nf, 3, 1, 1), nn.PReLU(nf)]
        for _ in range(nconv):
            b += [nn.Conv2d(nf, nf, 3, 1, 1), nn.PReLU(nf)]
        b += [nn.Conv2d(nf, nout * up * up, 3, 1, 1)]
        s.body = nn.ModuleList(b)
        s.ups = nn.PixelShuffle(up)
    def forward(s, x):
        o = x
        for m in s.body: o = m(o)
        o = s.ups(o)
        return o + nn.functional.interpolate(x, scale_factor=s.up, mode="nearest")

if __name__ == "__main__":
    mp, ind, outd, W, H = sys.argv[1], sys.argv[2], sys.argv[3], int(sys.argv[4]), int(sys.argv[5])
    torch.set_num_threads(int(os.environ.get("THREADS", "4")))
    net = SRVGGNetCompact()
    sd = torch.load(mp, map_location="cpu")
    net.load_state_dict(sd.get("params", sd)); net.eval()
    os.makedirs(outd, exist_ok=True)
    for f in sorted(glob.glob(os.path.join(ind, "*.png"))):
        o = os.path.join(outd, os.path.basename(f))
        if os.path.exists(o): continue
        a = np.asarray(Image.open(f).convert("RGB"), np.float32) / 255
        with torch.inference_mode():
            y = net(torch.from_numpy(a).permute(2, 0, 1)[None])[0]
        y = (y.clamp(0, 1).permute(1, 2, 0).numpy() * 255 + 0.5).astype(np.uint8)
        Image.fromarray(y).resize((W, H), Image.LANCZOS).save(o, compress_level=1)
