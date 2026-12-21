#!/usr/bin/env python3
"""Times the shots of edit.json to the voice (build/knife/vo/vo.json), cuts each shot's
frames to 1080x1920 JPEGs and its game sound to WAV, and writes the timeline the three.js
editor reads (build/knife/data/timeline.json, served as film/knife_data/).

  SRC=<dir with the uploaded clips> [CLIP=knife_rivals2] python3 clips/knife_rivals/prep.py
CLIP picks another video: config in clips/<CLIP>/, build in build/<CLIP>/, served as film/<CLIP>_data/.
"""
import glob, json, os, re, subprocess

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", ".."))
CLIP = os.environ.get("CLIP", "knife_rivals")
HERE = os.path.join(ROOT, "clips", CLIP)
B = os.path.join(ROOT, "build", "knife" if CLIP == "knife_rivals" else CLIP)
LINK = os.path.join(ROOT, "film", "knife_data" if CLIP == "knife_rivals" else f"{CLIP}_data")
DATA = os.path.join(B, "data")
SRC = os.environ["SRC"]
W, H = 1080, 1920
E = json.load(open(os.path.join(HERE, "edit.json")))
VO = json.load(open(os.path.join(B, "vo", "vo.json")))
FPS = E["fps"]


def key(w):
    return re.sub(r"[^a-z0-9']", "", w.lower())


def probe(f):
    o = subprocess.check_output(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries",
                                 "stream=width,height:format=duration", "-of", "json", f])
    j = json.loads(o)
    return j["streams"][0]["width"], j["streams"][0]["height"], float(j["format"]["duration"])


def main():
    lines, words, dur = VO["lines"], VO["words"], VO["dur"]
    end = dur + E["tail"]
    # each caption word belongs to the line it starts in
    for w in words:
        w["k"] = key(w["w"])
        w["line"] = max([l["i"] for l in lines if l["start"] - 0.05 <= w["s"]] or [0])
    shots = []
    for li, plan in enumerate(E["lines"]):
        l0 = 0.0 if li == 0 else lines[li]["start"] - 0.03
        l1 = end if li == len(lines) - 1 else lines[li + 1]["start"] - 0.03
        lw = [w for w in words if w["line"] == li]
        starts, free = [], []
        for s in plan:
            if "at" in s:
                m = next((w for w in lw if w["k"].startswith(s["at"])), None)
                if m is None:
                    raise SystemExit(f"line {li}: word '{s['at']}' not heard in {[w['k'] for w in lw]}")
                starts.append(m["s"] - 0.05)
            else:
                starts.append(None)
        # shots without a word share the time up to the next fixed start
        i = 0
        while i < len(plan):
            if starts[i] is not None:
                i += 1
                continue
            j = i
            while j < len(plan) and starts[j] is None:
                j += 1
            a = l0 if i == 0 else starts[i - 1]
            b = l1 if j == len(plan) else starts[j]
            n = j - i + (1 if i > 0 else 0)
            step = (b - a) / max(1, n)
            for k in range(i, j):
                starts[k] = a + step * (k - i + (1 if i > 0 else 0))
            i = j
        starts[0] = l0
        for k, s in enumerate(plan):
            t0 = starts[k]
            t1 = starts[k + 1] if k + 1 < len(plan) else l1
            shots.append(dict(s, t0=round(t0, 4), t1=round(t1, 4), line=li))

    os.makedirs(DATA, exist_ok=True)
    for n, s in enumerate(shots):
        f = glob.glob(os.path.join(SRC, s["src"] + "*"))[0]
        sw, sh, sd = probe(f)
        d = min(s["t1"] - s["t0"] + 0.1, s.get("len", 99))
        out = os.path.join(DATA, f"s{n:02d}")
        os.makedirs(out, exist_ok=True)
        for old in glob.glob(out + "/*.jpg"):
            os.remove(old)
        if "fit" in s:
            fw = int(W * s["fit"]) // 2 * 2
            vf = (f"fps={FPS},split[a][b];[a]scale=-2:{H},crop={W}:{H},boxblur=28:2,eq=brightness=-0.18:saturation=1.3[bg];"
                  f"[b]scale={fw}:-2[fg];[bg][fg]overlay=(W-w)/2:(H-h)/2")
        else:
            z = s.get("z", 1.0)
            hh = int(H * z) // 2 * 2
            ww = int(sw * hh / sh) // 2 * 2
            x = int(min(max(0, s.get("cx", 0.5) * ww - W / 2), ww - W))
            y = int(min(max(0, s.get("cy", 0.5) * hh - H / 2), hh - H))
            vf = f"fps={FPS},scale={ww}:{hh}:flags=lanczos,crop={W}:{H}:{x}:{y}"
        if E.get("style") == "v2":  # quality: denoise the 720p clips before upscaling, then sharpen
            pre = "hqdn3d=1.2:1.2:3:3," if sh < 1000 else ""
            post = ",unsharp=5:5:0.85:3:3:0" if sh < 1000 else ",unsharp=5:5:0.4:3:3:0"
            vf = vf.replace(f"fps={FPS},", f"fps={FPS},{pre}", 1) + post
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", str(s["t"]), "-i", f, "-t", f"{d:.3f}",
                        "-filter_complex", vf, "-q:v", "3", f"{out}/%04d.jpg"], check=True)
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", str(s["t"]), "-i", f, "-t", f"{d:.3f}",
                        "-vn", "-ac", "2", "-ar", "48000", f"{out}/game.wav"], check=True)
        s["n"] = len(glob.glob(out + "/*.jpg"))
        s["dir"] = f"s{n:02d}"
        print(f"s{n:02d} {s['t0']:6.2f}-{s['t1']:6.2f}  {s['src']}@{s['t']}  {s['n']} frames  {s.get('fx', [])}")

    # title phrases and pop-ins start on their word (the first in their line whose text starts with an anchor)
    def when(item, line):
        al = [a.lower() for a in item["at"]] if isinstance(item.get("at"), list) else [item.get("at", "")]
        for w in words:
            if (line is None or w["line"] == line) and any(w["k"].startswith(a) for a in al):
                return round(w["s"], 3)
        raise SystemExit(f"anchor {al} not heard in line {line}: {[w['k'] for w in words if line is None or w['line'] == line]}")
    title = [dict(t, t=when(t, 0)) for t in E.get("title", [])]
    stickers = [dict(t, t=when(t, t.get("line"))) for t in E.get("stickers", [])]
    if E.get("style") == "v2":  # a still of the logo for the end card's thumbnail
        f = glob.glob(os.path.join(SRC, "42a1f2eb*"))[0]
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", "10.2", "-i", f, "-frames:v", "1", "-vf",
                        "crop=iw*0.5:iw*0.5*9/16:iw*0.25:(ih-iw*0.5*9/16)/2,scale=640:-2", "-q:v", "2",
                        os.path.join(DATA, "logo.jpg")], check=True)

    caps = [{"w": w["w"].strip(",.!?").upper(), "s": w["s"], "e": w["e"], "line": w["line"],
             "c": E["hot"].get(key(w["w"]).strip("'"), "#FFFFFF")} for w in words]
    json.dump({"fps": FPS, "dur": round(end, 3), "w": W, "h": H, "shots": shots, "words": caps,
               "lines": lines, "style": E.get("style", "v1"), "title": title,
               "stickers": stickers},
              open(os.path.join(DATA, "timeline.json"), "w"), indent=1)
    if not os.path.islink(LINK):
        os.symlink(DATA, LINK)
    print("timeline:", len(shots), "shots,", len(caps), "words,", round(end, 2), "s")


if __name__ == "__main__":
    main()
