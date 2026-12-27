#!/bin/bash
# The Last Stop: join all pieces in plan order in one pass, then the two films (with and without music) from the same picture.
set -e; cd "$(dirname "$0")/.."; B=build/eplaststop; I=(); F=; k=0
for n in $(awk '{print $1}' $B/plan.txt); do [ -f $B/$n.ok ] || { echo "missing $n"; exit 1; }; I+=(-i $B/$n.mp4); F="$F[$k:v]"; k=$((k+1)); done
ffmpeg -v error -y "${I[@]}" -filter_complex "${F}concat=n=$k:v=1[v]" -map '[v]' -r 24 -c:v libx264 -preset medium -crf 16 -maxrate 7000k -bufsize 14000k -pix_fmt yuv420p $B/film.mp4
for v in ":mix" "_no_music:mix_nomusic"; do ffmpeg -v error -y -i $B/film.mp4 -i $B/${v#*:}.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 256k -movflags +faststart output/Town_Last_Stop${v%%:*}.mp4; done
ls -la output/Town_Last_Stop*.mp4
