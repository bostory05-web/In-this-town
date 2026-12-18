#!/bin/bash
# Ep16 BERMUDA TRIANGLE: render the picture in restart-safe chunks, then caption it, put the soundtrack on and make the
# copy to send (under 400 MB).
#   render/ep16_build.sh chunks [i ...]   # render chunks (all by default); a chunk already finished is skipped
#   render/ep16_build.sh finish           # captions + name cards, master, send copy
#   render/ep16_build.sh send             # only the send copy (under 400 MB) from the master
# Needs: build/ep16/timeline.json and film/js/ep16/timing.js from the takes (audio/ep16_timing.py), and
# build/ep16/soundtrack.wav (audio/ep16_audio.py).
set -e
cd "$(dirname "$0")/.."
D=build/ep16; P=$D/parts; mkdir -p $P
DUR=$(node -e "import('./film/js/ep16/timing.js').then(m => console.log(m.DURATION))")
STEP=40; NCH=$(python3 -c "import math; print(math.ceil($DUR / $STEP))")
done_ok() { ffprobe -v error -show_entries format=duration -of csv=p=0 "$1" >/dev/null 2>&1; }

case "$1" in
chunks)
  shift; ids="${*:-$(seq 0 $((NCH - 1)))}"
  for i in $ids; do
    f=$P/c$i.mp4
    if done_ok $f; then echo "chunk $i already done"; continue; fi
    a=$((i * STEP)); b=$(python3 -c "print(min($DUR, $(((i + 1) * STEP))))")
    if EP=16 W=1920 H=1080 node render/render.mjs video 24 $a $b parts/c$i.tmp.mp4 > $P/c$i.log 2>&1; then
      mv $P/c$i.tmp.mp4 $f; echo "chunk $i done ($a-$b s)"
    else echo "chunk $i FAILED (see $P/c$i.log)"; fi
  done ;;
finish)
  for i in $(seq 0 $((NCH - 1))); do done_ok $P/c$i.mp4 || { echo "chunk $i missing"; exit 1; }; done
  : > $P/list.txt; for i in $(seq 0 $((NCH - 1))); do echo "file 'c$i.mp4'" >> $P/list.txt; done
  ffmpeg -y -loglevel error -f concat -safe 0 -i $P/list.txt -c copy $D/video.mp4
  # name cards (top left) from the picture's own list, then the word-by-word captions
  node -e "import('./film/js/ep16/events.js').then(m => console.log(JSON.stringify(m.LABELS)))" > $D/labels_raw.json
  python3 - "$D" <<'EOF'
import json, sys
D = sys.argv[1]
def ts(t): t = max(0, t); return f'{int(t // 3600)}:{int(t % 3600 // 60):02d}:{t % 60:05.2f}'
ev = [f"Dialogue: 1,{ts(a)},{ts(b)},Lab,,0,0,0,,{{\\fad(120,160)}}{name}" for a, b, name in json.load(open(f'{D}/labels_raw.json'))]
json.dump(ev, open(f'{D}/labels.json', 'w'))
EOF
  # several pictures have their own words where the captions go: those captions move (events.js PLACES)
  PL=$(node -e "import('./film/js/ep16/events.js').then(m => console.log(m.PLACES.map(([a, b, an, ml, mv]) => '--place ' + a.toFixed(2) + ':' + b.toFixed(2) + ':' + an + ':' + ml + ':' + mv).join(' ')))")
  python3 render/captions.py $D/timeline.json $D/captions.ass 1920 1080 --extra $D/labels.json $PL > $D/captions.log
  OUT=output/Lost_Legends_Episode_016
  ffmpeg -y -loglevel error -i $D/video.mp4 -i $D/soundtrack.wav -map 0:v -map 1:a -vf "ass=$D/captions.ass" \
    -c:v libx264 -preset slow -crf 17 -pix_fmt yuv420p -profile:v high -r 24 -c:a aac -b:a 320k -ar 48000 \
    -movflags +faststart -shortest $OUT.mp4
  ls -la $OUT.mp4; ffprobe -v error -show_entries format=duration -of csv=p=0 $OUT.mp4
  "$0" send ;;
send)
  # the send copy: the master itself when it is under 400 MB (flat toon frames compress well: Ep8's master is 190 MB),
  # else two passes sized to the running time (~380 MB: a fixed 8.5 Mbit/s gives 750 MB for 12 minutes)
  OUT=output/Lost_Legends_Episode_016
  if [ $(stat -c %s $OUT.mp4) -lt 400000000 ]; then cp $OUT.mp4 ${OUT}_send.mp4; else
  DUR=$(ffprobe -v error -show_entries format=duration -of csv=p=0 $OUT.mp4)
  VK=$(python3 -c "print(int(380e6 * 8 / $DUR / 1000) - 192)")
  echo "send copy: video ${VK}k + audio 192k for ${DUR} s"
  ffmpeg -y -loglevel error -i $OUT.mp4 -c:v libx264 -preset medium -b:v ${VK}k -pass 1 -passlogfile $D/send16 -an -f null /dev/null
  ffmpeg -y -loglevel error -i $OUT.mp4 -c:v libx264 -preset medium -b:v ${VK}k -maxrate $((VK * 3 / 2))k -bufsize $((VK * 3))k \
    -pass 2 -passlogfile $D/send16 -pix_fmt yuv420p -c:a aac -b:a 192k -movflags +faststart ${OUT}_send.mp4; fi
  ls -la ${OUT}_send.mp4
  ffmpeg -v error -i ${OUT}_send.mp4 -af volumedetect -f null - 2>&1 | grep -E "mean_volume|max_volume" || true ;;
*) echo "usage: $0 chunks [i ...] | finish | send"; exit 1 ;;
esac
