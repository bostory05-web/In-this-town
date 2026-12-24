#!/bin/bash
# Tomorrow's Newspaper: 1080x1920, 30 fps, every frame the average of 3 moments (BLUR=3), 3 parallel parts cut on shot starts, then joined.
cd "$(dirname "$0")/.."; B=build/eppaper; A=${A:-38.100000}; C=${C:-80.900000}; D=118.78
r(){ BLUR=3 EP=paper W=1080 H=1920 node render/render.mjs video 30 $1 $2 $3.mp4 > $B/$3.log 2>&1; }
r 0 $A p0 & r $A $C p1 & r $C $D p2 & wait
for i in 0 1 2; do echo "file 'p$i.mp4'"; done > $B/parts.txt; ffmpeg -y -loglevel error -f concat -safe 0 -i $B/parts.txt -c copy $B/film.mp4
ffprobe -v error -count_packets -select_streams v -show_entries stream=nb_read_packets,duration $B/film.mp4
