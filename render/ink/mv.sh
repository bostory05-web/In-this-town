#!/bin/bash
# [EP=19] mv.sh <name> <cols> from-to from-to ... : moving clips (540p), 6 frames a second on one sheet (two renders at a time)
R="$(cd "$(dirname "$0")/../.." && pwd)"; cd "$R"; E=${EP:-19}; S=build/ep$E; n=$1; c=$2; shift 2
EP=$E render/ink/chk.sh || exit 1; node render/ink/lint.mjs film/js/ep$E || exit 1; i=0; rm -f $S/mv_$n*.png
for r in "$@"; do ( EP=$E W=960 H=540 NOLOG=1 timeout ${TO:-110} node render/render.mjs video 24 ${r%-*} ${r#*-} mv_${n}_$i.mp4 > /dev/null 2>&1; ffmpeg -y -loglevel error -i build/ep$E/mv_${n}_$i.mp4 -vf "fps=6,scale=360:-1,tile=${c}x$(python3 -c "import math;print(math.ceil((${r#*-}-${r%-*})*6/$c))")" -frames:v 1 $S/mv_${n}_$i.png ) & i=$((i+1)); [ $((i%2)) = 0 ] && wait; done; wait
python3 - $S/mv_$n <<'P'
import sys,glob; from PIL import Image
a=[Image.open(f) for f in sorted(glob.glob(sys.argv[1]+'_*.png'))]; o=Image.new('RGB',(max(i.width for i in a),sum(i.height+8 for i in a))); y=0
for i in a: o.paste(i,(0,y)); y+=i.height+8
o.save(sys.argv[1]+'.png')
P
