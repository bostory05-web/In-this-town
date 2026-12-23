#!/bin/bash
# The viewer's voice recipe for "In this town...": Adam with emotion tags, then 1.25x faster WITH the pitch rising
# (a plain resample, like CapCut's speed 1.25 + "change audio pitch").   town_voice.sh <adam.mp3> <out.wav> [speed]
set -e; S=${3:-1.25}; R=$(ffprobe -v error -select_streams a:0 -show_entries stream=sample_rate -of csv=p=0 "$1" | tr -d ',')
ffmpeg -v error -y -i "$1" -af "asetrate=$(python3 -c "print(round($R*$S))"),aresample=48000" -ac 1 "$2"
