"""Cut the Anime Genesis shots to 1080x1200 / 60 fps JPEG sequences (the window of the edit).
SRC=<uploads> python3 clips/anime_genesis/prep.py  ->  build/anime_genesis/data (linked as film/anime_genesis_data)"""
import json, os, glob, shutil, subprocess
from concurrent.futures import ThreadPoolExecutor
H = os.path.dirname(os.path.abspath(__file__)); R = os.path.abspath(os.path.join(H, "../.."))
E = json.load(open(os.path.join(H, "edit.json"))); SRC = os.environ["SRC"]
D = os.path.join(R, "build/anime_genesis/data"); shutil.rmtree(D, ignore_errors=True); os.makedirs(D)
def cut(a):
    i, s = a; o = os.path.join(D, f"s{i:02d}"); os.makedirs(o); sp = s.get("speed", 1); n = round(s["d"] * E["fps"])
    h = s["h"]; w = round(h * 0.9 / 2) * 2; x = max(0, min(1920 - w, round(s["cx"] - w / 2)))
    vf = (f"crop={w}:{h}:{x}:{s['y']},setpts=(PTS-STARTPTS)/{sp},fps={E['fps']},tpad=stop_mode=clone:stop_duration=4,"
          f"scale=1080:1200:flags=lanczos,unsharp=5:5:0.7")
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-ss", str(s["t"]), "-t", str(s["d"] * sp + 0.05), "-i", glob.glob(f"{SRC}/{s['src']}-*")[0],
                    "-vf", vf, "-frames:v", str(n), "-q:v", "2", f"{o}/%04d.jpg"], check=True)
    assert len(os.listdir(o)) == n, (i, len(os.listdir(o)), n)
with ThreadPoolExecutor(4) as p: list(p.map(cut, enumerate(E["shots"])))
t = 0
for i, s in enumerate(E["shots"]):
    s.update(dir=f"s{i:02d}", n=round(s["d"] * E["fps"]), t0=round(t, 4)); t += s["d"]; s["t1"] = round(t, 4)
assert abs(t - E["dur"]) < 1e-6, t
json.dump(E, open(os.path.join(D, "timeline.json"), "w"))
L = os.path.join(R, "film/anime_genesis_data")
if not os.path.islink(L): os.symlink("../build/anime_genesis/data", L)
print("ok", t)
