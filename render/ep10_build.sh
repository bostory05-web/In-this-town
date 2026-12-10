#!/bin/bash
# Ep10 GIANT SQUID: render the picture in restart-safe chunks, then caption it, put the soundtrack on and make the
# copy to send (under 400 MB).
#   render/ep10_build.sh chunks [i ...]   # render chunks (all by default); a chunk already finished is skipped
#   render/ep10_build.sh reopen           # new cold open only, joined to the old picture (see below)
#   render/ep10_build.sh finish           # captions + name cards, master, send copy
# Needs: build/ep10/timeline.json and film/js/ep10/timing.js from the takes (audio/ep10_timing.py), and
# build/ep10/soundtrack.wav (audio/ep10_audio.py).
set -e
cd "$(dirname "$0")/.."
D=build/ep10; P=$D/parts; mkdir -p $P
DUR=$(node -e "import('./film/js/ep10/timing.js').then(m => console.log(m.DURATION))")
STEP=40; NCH=$(python3 -c "import math; print(math.ceil($DUR / $STEP))")
done_ok() { ffprobe -v error -show_entries format=duration -of csv=p=0 "$1" >/dev/null 2>&1; }

case "$1" in
chunks)
  shift; ids="${*:-$(seq 0 $((NCH - 1)))}"; rm -f $D/video.reopen
  for i in $ids; do
    f=$P/c$i.mp4
    if done_ok $f; then echo "chunk $i already done"; continue; fi
    a=$((i * STEP)); b=$(python3 -c "print(min($DUR, $(((i + 1) * STEP))))")
    if EP=10 W=1920 H=1080 node render/render.mjs video 24 $a $b parts/c$i.tmp.mp4 > $P/c$i.log 2>&1; then
      mv $P/c$i.tmp.mp4 $f; echo "chunk $i done ($a-$b s)"
    else echo "chunk $i FAILED (see $P/c$i.log)"; fi
  done ;;
finish)
  if [ -f $D/video.reopen ]; then echo "picture: $D/video.mp4 as reopen joined it"; else
  for i in $(seq 0 $((NCH - 1))); do done_ok $P/c$i.mp4 || { echo "chunk $i missing"; exit 1; }; done
  : > $P/list.txt; for i in $(seq 0 $((NCH - 1))); do echo "file 'c$i.mp4'" >> $P/list.txt; done
  ffmpeg -y -loglevel error -f concat -safe 0 -i $P/list.txt -c copy $D/video.mp4; fi
  # name cards (top left) from the picture's own list, then the word-by-word captions
  node -e "import('./film/js/ep10/events.js').then(m => console.log(JSON.stringify(m.LABELS)))" > $D/labels_raw.json
  python3 - "$D" <<'EOF'
import json, sys
D = sys.argv[1]
def ts(t): t = max(0, t); return f'{int(t // 3600)}:{int(t % 3600 // 60):02d}:{t % 60:05.2f}'
ev = [f"Dialogue: 1,{ts(a)},{ts(b)},Lab,,0,0,0,,{{\\fad(120,160)}}{name}" for a, b, name in json.load(open(f'{D}/labels_raw.json'))]
json.dump(ev, open(f'{D}/labels.json', 'w'))
EOF
  python3 render/captions.py $D/timeline.json $D/captions.ass 1920 1080 --extra $D/labels.json > $D/captions.log
  OUT=output/Lost_Legends_Episode_010
  ffmpeg -y -loglevel error -i $D/video.mp4 -i $D/soundtrack.wav -map 0:v -map 1:a -vf "ass=$D/captions.ass" \
    -c:v libx264 -preset slow -crf 17 -pix_fmt yuv420p -profile:v high -r 24 -c:a aac -b:a 320k -ar 48000 \
    -movflags +faststart -shortest $OUT.mp4
  ls -la $OUT.mp4; ffprobe -v error -show_entries format=duration -of csv=p=0 $OUT.mp4
  # the send copy: the master itself when it is under 400 MB (flat toon frames compress well: Ep8's master is 190 MB,
  # smaller than an 8.5 Mbit/s re-encode), else two passes at 8.5 Mbit/s
  if [ $(stat -c %s $OUT.mp4) -lt 400000000 ]; then cp $OUT.mp4 ${OUT}_send.mp4; else
  ffmpeg -y -loglevel error -i $OUT.mp4 -c:v libx264 -preset medium -b:v 8.5M -pass 1 -passlogfile $D/send10 -an -f null /dev/null
  ffmpeg -y -loglevel error -i $OUT.mp4 -c:v libx264 -preset medium -b:v 8.5M -maxrate 12M -bufsize 16M -pass 2 -passlogfile $D/send10 \
    -pix_fmt yuv420p -c:a aac -b:a 192k -movflags +faststart ${OUT}_send.mp4; fi
  ls -la ${OUT}_send.mp4
  ffmpeg -v error -i ${OUT}_send.mp4 -af volumedetect -f null - 2>&1 | grep -E "mean_volume|max_volume" || true ;;
reopen)
  # a new cold open only (Dec 2026: the living-thumbnail opener with its big words replaced by Haldor's tall tale).
  # Everything from the a1 cut on is the same film, only later by a whole number of frames: render the new opening up to
  # the a1 cut and join the old picture from its a1 cut on. Needs $D/video_before_open.mp4 + $D/timing_before_open.js
  # (the old picture and its timing); then run finish.
  read NC OC <<< "$(node -e "Promise.all([import('./film/js/ep10/timing.js'), import('./$D/timing_before_open.js')]).then(([a, b]) => console.log(a.T.a1[0] - 0.4, b.T.a1[0] - 0.4))" 2>/dev/null)"
  read NN NO <<< "$(python3 -c "
import math; n, o = $NC, $OC; NN, NO = math.ceil(n * 24 - 1e-6), math.ceil(o * 24 - 1e-6); d = (n - o) * 24
assert abs(d - round(d)) < 0.02 and NN - NO == round(d), f'the shift is not whole frames: {d:.3f}'
print(NN, NO)")"
  echo "a1 cut: new $NC s (frame $NN), old $OC s (frame $NO): later by $((NN - NO)) frames"
  done_ok $P/open.mp4 || { EP=10 W=1920 H=1080 node render/render.mjs video 24 0 $(python3 -c "print($NN / 24)") parts/open.tmp.mp4 > $P/open.log 2>&1 && mv $P/open.tmp.mp4 $P/open.mp4; }
  ffmpeg -y -loglevel error -i $P/open.mp4 -i $D/video_before_open.mp4 -filter_complex \
    "[0:v]setpts=PTS-STARTPTS[a];[1:v]select='gte(n\,$NO)',setpts=PTS-STARTPTS[b];[a][b]concat=n=2:v=1[v]" -map "[v]" \
    -c:v libx264 -preset fast -crf 14 -pix_fmt yuv420p -r 24 $D/video.mp4 && touch $D/video.reopen   # finish uses it as is
  echo "video: $(ffprobe -v error -count_packets -select_streams v -show_entries stream=nb_read_packets -of csv=p=0 $D/video.mp4) frames, the film is $(python3 -c "print(round($DUR * 24))")" ;;
*) echo "usage: $0 chunks [i ...] | reopen | finish"; exit 1 ;;
esac
