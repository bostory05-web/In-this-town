#!/bin/bash
# One Shadow in motion: render/shadow_move.sh <name> <cols> <from> <to>  (FPS=5, H=300) -> build/epshadow/move_<name>.jpg, read left to right
cd "$(dirname "$0")/.."; n=$1; c=$2; f=${FPS:-5}; r=$(python3 -c "import math;print(math.ceil(($4-$3)*$f/$c))")
EP=shadow W=${W:-168} H=${H:-300} timeout ${TL:-110} node render/render.mjs video $f $3 $4 mv_$n.mp4 2>&1 | grep -v -e Driver -e "^frame" -e wrote
ffmpeg -v error -y -i build/epshadow/mv_$n.mp4 -frames:v 1 -vf "tile=${c}x${r}:padding=2" -q:v 3 build/epshadow/move_$n.jpg
