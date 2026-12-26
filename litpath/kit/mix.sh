#!/bin/bash
# bash kit/mix.sh <film folder> <work dir> : events, the film's own mix, then the cold open in front of it -> <work dir>/mix.wav
set -e; cd "$(dirname "$0")/.."; F=$1 D=$2; mkdir -p "$D"; R="node kit/render.mjs"; [ -f $F/render.mjs ] && R="node $F/render.mjs"; export NUMBA_CACHE_DIR=$D/nb; mkdir -p $D/nb
W=360 H=640 FILM=$F $R events "$D/ev.json"; STEM=$D/stem.npy /root/cb/bin/python $F/sound.py "$D/ev.json" "$D/film.wav"; MIX=$D/film.wav STEM=$D/stem.npy OPEN=$F/open.json /root/cb/bin/python kit/openmix.py "$D/ev.json" "$D/mix.wav"
rm -f "$D"/*.raw.wav "$D/stem.npy"; echo mixed
