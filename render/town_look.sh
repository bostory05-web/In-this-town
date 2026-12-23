#!/bin/bash
# a town Short (EP=knock ...): checked stills on a sheet. render/shadow_look.sh <name> <cols> t1 t2 ...   (W/H env for the size)
cd "$(dirname "$0")/.."; n=$1; c=$2; shift 2; for f in film/js/ep$EP/*.js film/js/town/*.js film/js/epshadow/*.js; do node --input-type=module --check < $f || exit 1; done; rm -rf build/ep$EP/look_$n; r=$(( ($# + c - 1) / c ))
STILLS=look_$n W=${W:-324} H=${H:-576} timeout ${TL:-90} node render/render.mjs stills "$@" 2>&1 | grep -v -e Driver -e "\.png"
ffmpeg -v error -y -pattern_type glob -i "build/ep$EP/look_$n/t*.png" -vf "tile=${c}x${r}" build/ep$EP/look_$n.jpg
