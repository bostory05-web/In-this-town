#!/bin/bash
# bash kit/make.sh <film folder> <out.mp4> : sound, three parts at once, join, checks. Work files in $TMPV (outside the repository)
set -e; cd "$(dirname "$0")/.."; export FILM=$1 W=1080 H=1920 SUB=3; D=${TMPV:?set TMPV}/$1; mkdir -p "$D"
node kit/render.mjs events "$D/ev.json"; /root/cb/bin/python "$FILM/sound.py" "$D/ev.json" "$D/mix.wav" > "$D/mix.log" 2>&1 &
s=$!; for i in 0 1 2; do node kit/render.mjs video "$D/p$i.mp4" $((i*720)) $((i*720+720)) > "$D/p$i.log" 2>&1 & done; wait $s; tail -2 "$D/mix.log"; wait
for i in 0 1 2; do echo "file 'p$i.mp4'"; ffprobe -v error -show_data_hash md5 -show_streams "$D/p$i.mp4" | grep extradata_hash >&2; done > "$D/l.txt"
ffmpeg -nostdin -y -v error -f concat -safe 0 -i "$D/l.txt" -i "$D/mix.wav" -map 0:v -map 1:a -c:v copy -c:a aac -b:a 320k -movflags +faststart -t 36 "$2"
ffprobe -v error -count_packets -select_streams v -show_entries stream=nb_read_packets,r_frame_rate,width,height -of csv=p=0 "$2"; ffmpeg -nostdin -v error -i "$2" -f null - && echo decodes; ls -la "$2" | cut -c20-60
ffmpeg -nostdin -i "$2" -af ebur128=peak=true -f null - 2>&1 | grep -E "^ +(I|Peak):"
