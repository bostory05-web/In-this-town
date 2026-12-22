"""Anime Genesis: cut every shot WIDE (1340x1080 of the 1080p source -> 1080x870, 60 fps JPEGs) and time shots and
captions to the viewer's voice (build/anime_genesis/vo/vo.json from knife_rivals2/import_voice.py).
SRC=<uploads> python3 clips/anime_genesis/prep.py  ->  build/anime_genesis/data (linked as film/anime_genesis_data)"""
import json, os, glob, shutil, subprocess
from concurrent.futures import ThreadPoolExecutor
H = os.path.dirname(os.path.abspath(__file__)); R = os.path.abspath(os.path.join(H, "../.."))
E = json.load(open(os.path.join(H, "edit.json"))); SRC = os.environ["SRC"]; B = os.path.join(R, "build/anime_genesis"); FPS = E["fps"]
V = json.load(open(B + "/vo/vo.json")); D = B + "/data"; shutil.rmtree(D, ignore_errors=True); os.makedirs(D)
L = V["lines"]; W = [[w for w in V["words"] if l["start"] - .01 <= w["s"] <= l["end"]] for l in L]
snap = lambda t: round(max(0, t) * FPS) / FPS
E["dur"] = snap(V["dur"] + E["tail"]); SH = E["shots"]
for s in SH: s["t0"] = snap(W[s["line"]][s["w"]]["s"] - .05) if s["line"] or s["w"] else 0
for i, s in enumerate(SH):
    s["t1"] = SH[i + 1]["t0"] if i + 1 < len(SH) else E["dur"]; s.update(dir=f"s{i:02d}", n=round((s["t1"] - s["t0"]) * FPS), fx=s.get("fx", []))
def cut(s):
    o = os.path.join(D, s["dir"]); os.makedirs(o); sp = s.get("speed", 1); h = s.get("h", 1080); w = round(h * 1080 / 870 / 2) * 2
    x = max(0, min(1920 - w, round(s["cx"] - w / 2))); f = glob.glob(f"{SRC}/{s['src']}-*")[0]
    vf = (f"crop={w}:{h}:{x}:{s.get('y', 0)},setpts=(PTS-STARTPTS)/{sp},fps={FPS},tpad=stop_mode=clone:stop_duration=6,"
          "scale=1080:870:flags=lanczos,unsharp=5:5:0.5")
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-ss", str(s["t"]), "-t", str(s["n"] / FPS * sp + .05), "-i", f, "-vf", vf, "-frames:v", str(s["n"]), "-q:v", "2", o + "/%04d.jpg"], check=True)
    assert len(os.listdir(o)) == s["n"], s
with ThreadPoolExecutor(4) as p: list(p.map(cut, SH))
caps = []
for li, chunks in enumerate(E["caps"]):
    k = 0
    for c in chunks:
        top = c[0] == "@"; ws = []
        for x in c.lstrip("@").split(): ws.append({"s": x.lstrip("*"), "hot": x[0] == "*", "t": round(W[li][k]["s"] - .03, 3), "e": W[li][k]["e"]}); k += 1
        caps.append({"line": li, "top": top, "t0": ws[0]["t"], "words": ws})
    assert not chunks or k == len(W[li]), (li, k, [w["w"] for w in W[li]])
low = [c for c in caps if not c["top"]]
for a, b in zip(low, low[1:] + [{"t0": SH[-1]["t0"]}]): a["t1"] = min(b["t0"], a["words"][-1]["e"] + .5) if b["t0"] - a["words"][-1]["e"] > .5 else b["t0"]
for c in caps:
    if c["top"]: c["t1"] = L[1]["start"] - .05
E.update(caps=caps, lines=L, words=W, drop=SH[1]["t0"], end=SH[-1]["t0"]); json.dump(E, open(D + "/timeline.json", "w"))
K = os.path.join(R, "film/anime_genesis_data")
if not os.path.islink(K): os.symlink("../build/anime_genesis/data", K)
print("dur", E["dur"], "drop", E["drop"], "end", E["end"])
for s in SH: print(s["dir"], s["src"], s["t0"], round(s["t1"] - s["t0"], 2))
