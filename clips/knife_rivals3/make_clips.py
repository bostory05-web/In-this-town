"""Best-quality vertical clip library for the next Knife Rivals video.
SRC=<uploads dir> python3 make_clips.py [name-prefix ...]
- 1440p/60 sources: 9:16 crop, Lanczos to 1080x1920, light sharpen.
- 720p/30 sources: 9:16 crop, Real-ESRGAN (esrgan.py) to 1080x1920, then motion-interpolated to 60 fps.
- 'fit' clips: the whole 16:9 frame over a blurred copy of itself.
All: a light grade (saturation/contrast), x264 CRF 14, game sound kept. Out: output/knife_rivals3_clips/."""
import json, os, sys, glob, subprocess, shutil
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(os.path.join(HERE, "../.."))
SRC = os.environ["SRC"]; OUT = os.path.join(ROOT, "output/knife_rivals3_clips"); TMP = os.path.join(ROOT, "build/knife_rivals3")
PY = os.environ.get("PY", sys.executable); MODEL = os.environ["MODEL"]
os.makedirs(OUT, exist_ok=True); os.makedirs(TMP, exist_ok=True)
GRADE = "eq=saturation=1.15:contrast=1.04"
ENC = ["-c:v", "libx264", "-preset", "slow", "-crf", "14", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart"]

def sh(*a): subprocess.run(a, check=True)
def probe(f):
    r = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries", "stream=height", "-of", "csv=p=0", f], capture_output=True, text=True)
    return int(r.stdout.split()[0])

want = sys.argv[1:]
for name, sid, t, d, cx, *opt in json.load(open(os.path.join(HERE, "clips.json")))["clips"]:
    fw, fx = (opt + [1600, 0.5])[:2] if opt else (1600, 0.5)
    if want and not any(name.startswith(w) for w in want): continue
    out = os.path.join(OUT, name + ".mp4")
    if os.path.exists(out): continue
    src = glob.glob(os.path.join(SRC, sid + "-*"))[0]; hi = probe(src) >= 1000
    cut = ["-ss", str(t), "-t", str(d), "-i", src]
    if cx == "fit":
        fc = (f"[0:v]split[a][b];[a]scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,boxblur=30:2,eq=brightness=-0.12[bg];"
              f"[b]scale={fw}:-2:flags=lanczos,crop=1080:ih:(iw-1080)*{fx}:0,unsharp=5:5:0.4[fg];[bg][fg]overlay=0:(H-h)/2,{GRADE},fps=60[v]")
        sh("ffmpeg", "-y", "-loglevel", "error", *cut, "-filter_complex", fc, "-map", "[v]", "-map", "0:a?", *ENC, out)
    else:
        crop = f"crop=ih*9/16:ih:(iw-ih*9/16)*{cx}:0"
        if hi:
            sh("ffmpeg", "-y", "-loglevel", "error", *cut, "-vf", f"{crop},scale=1080:1920:flags=lanczos,unsharp=5:5:0.4,{GRADE}", *ENC, out)
        else:
            fi, fo = os.path.join(TMP, name, "in"), os.path.join(TMP, name, "up")
            os.makedirs(fi, exist_ok=True)
            if not glob.glob(fi + "/*.png"):
                sh("ffmpeg", "-y", "-loglevel", "error", *cut, "-vf", crop, os.path.join(fi, "%05d.png"))
            sh(PY, os.path.join(HERE, "esrgan.py"), MODEL, fi, fo, "1080", "1920")
            sh("ffmpeg", "-y", "-loglevel", "error", "-framerate", "30", "-i", os.path.join(fo, "%05d.png"), *cut,
               "-map", "0:v", "-map", "1:a?", "-vf",
               f"minterpolate=fps=60:mi_mode=mci:mc_mode=aobmc:me_mode=bidir:vsbmc=1,{GRADE}", *ENC, "-shortest", out)
            shutil.rmtree(os.path.join(TMP, name))
    print("wrote", name, flush=True)
