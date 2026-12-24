#!/bin/bash
# Don't Look Up: 1080x1920, 30 fps, every frame the average of 4 moments inside a 216 degree shutter (BLUR=4 SHUT=0.6), 3 parallel parts cut on whole frames, then joined.
cd "$(dirname "$0")/.."; B=build/epup; A=${A:-31.733333}; C=${C:-62.333333}; D=93.933333
r(){ BLUR=4 SHUT=0.6 EP=up W=1080 H=1920 node render/render.mjs video 30 $1 $2 $3.mp4 > $B/$3.log 2>&1; }
r 0 $A p0 & r $A $C p1 & r $C $D p2 & wait
for i in 0 1 2; do echo "file 'p$i.mp4'"; done > $B/parts.txt; ffmpeg -y -loglevel error -f concat -safe 0 -i $B/parts.txt -c copy $B/film.mp4
ffprobe -v error -count_packets -select_streams v -show_entries stream=nb_read_packets,duration $B/film.mp4
