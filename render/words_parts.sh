#!/bin/bash
# The Last Words: render 1080x1920 30 fps in 3 parallel parts cut on shot starts, then join.
cd "$(dirname "$0")/.."; B=build/epwords
r(){ EP=words W=1080 H=1920 node render/render.mjs video 30 $1 $2 $3.mp4 > $B/$3.log 2>&1; }
r 0 32.8 p0 & r 32.8 64.4 p1 & r 64.4 95.433333 p2 & wait
for i in 0 1 2; do echo "file 'p$i.mp4'"; done > $B/parts.txt; ffmpeg -y -loglevel error -f concat -safe 0 -i $B/parts.txt -c copy $B/film.mp4
ffprobe -v error -count_packets -select_streams v -show_entries stream=nb_read_packets,duration $B/film.mp4
