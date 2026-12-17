#!/usr/bin/env bash
# Build one cartoon episode end to end:  bash cartoon/make.sh [ep01] [Output_Name]
#   frames -> silent video -> cue list -> score + SFX mix -> final MP4 at the episode size (-14 LUFS) + _send copy.
set -euo pipefail
cd "$(dirname "$0")/.."
EP=${1:-ep01}
NAME=${2:-Mr_Doddle_${EP^}}
B=build/cartoon/$EP
EP=$EP node cartoon/render.mjs video 4
EP=$EP node cartoon/render.mjs cues
python3 cartoon/audio/mix.py "$EP" --assets "$B/sound"
mkdir -p output
ffmpeg -y -loglevel error -i "$B/video.mp4" -i "$B/mix.wav" -map 0:v -map 1:a \
  -c:v libx264 -preset slow -crf 17 -profile:v high -pix_fmt yuv420p -r 30 \
  -c:a aac -b:a 192k -ar 48000 -af "loudnorm=I=-14:TP=-1.5:LRA=11" -shortest -movflags +faststart "output/$NAME.mp4"
cp "output/$NAME.mp4" "output/${NAME}_send.mp4"
ffprobe -v error -show_entries stream=codec_name,width,height,r_frame_rate:format=duration,size -of compact "output/$NAME.mp4"
