"""Render LOST LEGENDS 002 to a 1080x1920 / 30 fps H.264 MP4.

usage: python3 render.py OUT.mp4 NARR_DIR [--workers 4]
NARR_DIR holds seg_N.wav + durations.json from narration.py.
"""
import argparse
import os
import subprocess
import sys
import tempfile
from multiprocessing import Process


def encode_segment(start, end, path):
    from ink import W, H, FPS
    from film import render_frame
    cmd = ["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "bgra", "-s", f"{W}x{H}",
           "-r", str(FPS), "-i", "-", "-c:v", "libx264", "-preset", "medium", "-crf", "17",
           "-pix_fmt", "yuv420p", "-profile:v", "high", path]
    p = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    for f in range(start, end):
        surf = render_frame(f)
        p.stdin.write(bytes(surf.get_data()))
        if (f - start) % 60 == 0:
            print(f"  [{os.getpid()}] frame {f}/{end}", flush=True)
    p.stdin.close()
    assert p.wait() == 0


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("out")
    ap.add_argument("narr_dir")
    ap.add_argument("--workers", type=int, default=os.cpu_count() or 4)
    a = ap.parse_args()
    os.environ["LL_DURATIONS"] = os.path.join(os.path.abspath(a.narr_dir), "durations.json")  # caption timing
    from ink import FPS
    from film import DURATION
    total = int(round(DURATION * FPS))
    tmp = tempfile.mkdtemp(prefix="lostlegends_")
    here = os.path.dirname(os.path.abspath(__file__))

    wav = os.path.join(tmp, "mix.wav")
    audio = subprocess.Popen([sys.executable, os.path.join(here, "audio.py"), wav, a.narr_dir])

    n = a.workers
    bounds = [total * i // n for i in range(n + 1)]
    segs, procs = [], []
    for i in range(n):
        seg = os.path.join(tmp, f"seg{i}.mp4")
        segs.append(seg)
        pr = Process(target=encode_segment, args=(bounds[i], bounds[i + 1], seg))
        pr.start()
        procs.append(pr)
    for pr in procs:
        pr.join()
        assert pr.exitcode == 0
    assert audio.wait() == 0

    lst = os.path.join(tmp, "list.txt")
    with open(lst, "w") as fh:
        fh.writelines(f"file '{s}'\n" for s in segs)
    os.makedirs(os.path.dirname(os.path.abspath(a.out)), exist_ok=True)
    subprocess.check_call(["ffmpeg", "-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", lst,
                           "-i", wav, "-map", "0:v", "-map", "1:a", "-c:v", "copy",
                           "-af", "loudnorm=I=-14:TP=-1.5:LRA=11", "-c:a", "aac", "-b:a", "192k",
                           "-ar", "48000", "-movflags", "+faststart", "-t", f"{DURATION:.3f}", a.out])
    print("done ->", a.out)


if __name__ == "__main__":
    main()
