#!/bin/bash
# The Last Stop: 1920x1080, 30 fps, BLUR=4 SHUT=0.6 (4 moments inside a 216 degree shutter), cut into pieces of about 300 frames at shot starts, 3 at a time.
#   laststop_parts.sh plan          -> build/eplaststop/plan.txt (name start end)
#   laststop_parts.sh [pieces...]   renders the named pieces (all of the plan without a name); a finished piece is kept
cd "$(dirname "$0")/.."; B=build/eplaststop
if [ "$1" = plan ]; then python3 - <<'P'
L=[l.split() for l in open('build/eplaststop/shots.txt')]; F=[round(float(l[0])*30) for l in L]+[round(float(L[-1][1])*30)]; a=0; n=0; o=[]
for f in F[1:]:
    if f-a>=280 or f==F[-1]: o.append((a,f)); a=f
if o[-1][1]-o[-1][0]<140: x=o.pop(); o[-1]=(o[-1][0],x[1])
open('build/eplaststop/plan.txt','w').write(''.join(f'p{i:02d} {p/30:.6f} {q/30:.6f} {q-p}\n' for i,(p,q) in enumerate(o)))
P
cat $B/plan.txt; exit; fi
one(){ read n a b f < <(grep "^$1 " build/eplaststop/plan.txt); [ -f build/eplaststop/$n.ok ] && return; BLUR=4 SHUT=0.6 NOLOG=1 EP=laststop W=1920 H=1080 node render/render.mjs video 30 $a $b $n.mp4 > build/eplaststop/$n.log 2>&1; c=$(ffprobe -v error -count_packets -select_streams v -show_entries stream=nb_read_packets -of csv=p=0 build/eplaststop/$n.mp4); echo "$n want $f got $c"; [ "$c" = "$f" ] && touch build/eplaststop/$n.ok; }; export -f one
printf '%s\n' ${@:-$(awk '{print $1}' $B/plan.txt)} | xargs -P${J:-3} -I{} bash -c 'one {}'
