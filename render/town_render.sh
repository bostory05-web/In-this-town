#!/bin/bash
# The whole Short, cut into 12 pieces, 4 at a time (JOBS=, 3 when anything else runs: one piece takes up to 3.3 GB and waits until 4.6 GB are free), joined without a new encode: render/town_render.sh <ep> [fps]   -> build/ep<ep>/silent.mp4
# A piece that dies (memory) is made again, up to 3 times; a second run makes only the pieces that are missing (FRESH=1 starts over). ONLY="3 4 5" makes just those.
cd "$(dirname "$0")/.."; export EP=$1 F=${2:-30} B=build/ep$1 N=${N:-12}; export D=$(node -e "import('./film/js/ep$EP/timing.js').then(m=>console.log(m.DURATION))" 2>/dev/null)
[ -n "$FRESH" ] && rm -f $B/c??.mp4 $B/c??.ok
piece() { i=$(printf %02d $1); [ -f $B/c$i.ok ] && [ "$(cat $B/c$i.ok)" = "$D $N" ] && return; read a b < <(python3 -c "import math;n=math.ceil($D*$F-1e-6);print(*[round(n*k/$N)/$F for k in ($1,$1+1)])")
  for try in 1 2 3; do while [ $(free -m | awk '/Mem/{print $7}') -lt ${NEED:-4600} ]; do sleep $((5 + RANDOM % 6)); done; W=1080 H=1920 node render/render.mjs video $F $a $b c$i.mp4 > $B/c$i.log 2>&1; w=$(python3 -c "print(round(($b-$a)*$F))"); g=$(ffprobe -v error -count_packets -select_streams v -show_entries stream=nb_read_packets -of csv=p=0 $B/c$i.mp4 2>/dev/null)
    [ "$g" = "$w" ] && { echo "$D $N" > $B/c$i.ok; echo "piece $i: $g frames $(date +%T)"; return; }; echo "piece $i died (${g:-0} of $w frames), again"; done; }
export -f piece; echo ${ONLY:-$(seq 0 $((N - 1)))} | tr ' ' '\n' | xargs -P ${JOBS:-3} -I{} bash -c 'piece {}'
for i in $(seq -f %02g 0 $((N - 1))); do [ -f $B/c$i.ok ] || { echo "piece $i is missing"; exit 1; }; echo "file 'c$i.mp4'"; done > $B/parts.txt || exit 1
[ $(for i in $(seq -f %02g 0 $((N - 1))); do ffprobe -v error -show_data_hash md5 -show_streams $B/c$i.mp4 | grep extradata_hash; done | sort -u | wc -l) = 1 ] || echo "WARNING: the pieces were not encoded the same way"
ffmpeg -y -loglevel error -f concat -safe 0 -i $B/parts.txt -c copy $B/silent.mp4 && echo "silent: $(ffprobe -v error -show_entries format=duration -of csv=p=0 $B/silent.mp4) of $D s"
