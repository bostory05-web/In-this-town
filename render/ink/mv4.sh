#!/bin/bash
# [EP=20] mv4.sh <name> <cols> from-to ... : quick moving check: only the 4 frames a second that go on the sheet are rendered (640x360)
R="$(cd "$(dirname "$0")/../.." && pwd)"; cd "$R"; E=${EP:-20}; B=build/ep$E; n=$1; c=$2; shift 2; i=0; rm -f $B/mq_$n*.png
for r in "$@"; do ( EP=$E W=640 H=360 NOLOG=1 nice -n 5 timeout ${TO:-110} node render/render.mjs video ${FPS:-4} ${r%-*} ${r#*-} mq_${n}_$i.mp4 > /dev/null 2>&1; ffmpeg -y -loglevel error -i $B/mq_${n}_$i.mp4 -vf "scale=${SW:-320}:-1,tile=${c}x$(python3 -c "import math;print(math.ceil((${r#*-}-${r%-*})*${FPS:-4}/$c))")" -frames:v 1 $B/mq_${n}_$i.png ) & i=$((i+1)); [ $((i%2)) = 0 ] && wait; done; wait; ls $B/mq_${n}_*.png
