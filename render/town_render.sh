#!/bin/bash
# The whole Short in 4 parts at the same time, joined, with its sound: render/town_render.sh <ep> [fps]   -> build/ep<ep>/film.mp4
cd "$(dirname "$0")/.."; EP=$1; F=${2:-30}; B=build/ep$EP; D=$(node -e "import('./film/js/ep$EP/timing.js').then(m=>console.log(m.DURATION))"); rm -f $B/part?.mp4
for i in 0 1 2 3; do read a b < <(python3 -c "import math;n=math.ceil($D*$F);print(*[round(n*k/4)/$F for k in ($i,$i+1)])"); EP=$EP W=1080 H=1920 node render/render.mjs video $F $a $b part$i.mp4 > $B/part$i.log 2>&1 & done; wait
for i in 0 1 2 3; do echo "file 'part$i.mp4'"; done > $B/parts.txt
ffmpeg -y -loglevel error -f concat -safe 0 -i $B/parts.txt -c copy $B/silent.mp4 && echo "silent: $(ffprobe -v error -show_entries format=duration -of csv=p=0 $B/silent.mp4) of $D s"
