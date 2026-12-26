#!/bin/bash
# The Last Stop: 1920x1080, 24 fps, cut into pieces at shot starts, 3 at a time. Shots with fast movement get BLUR=4 SHUT=0.6, quiet ones BLUR=2 SHUT=0.36 (the moments inside a frame stay 6 to 8 ms apart either way).
#   laststop_parts.sh plan          -> build/eplaststop/plan.txt (name start end frames blur shutter)
#   laststop_parts.sh [pieces...]   renders the named pieces (all of the plan without a name); a finished piece is kept. STOP=<seconds> starts no new piece after that time
cd "$(dirname "$0")/.."; B=build/eplaststop
if [ "$1" = plan ]; then python3 - <<'P'
import re
L=[l.split() for l in open('build/eplaststop/shots.txt')]; FPS=24
fast=re.compile(r'^(back1|did2|fight1|tower\d|clocks1|morning1|first|smile1|piano1|police1|iran\d|dog\d|third\d|after\d|float|fourth\d|fell\d|hold\d|pulled1|caught\d|turn1|cap1|drove\d|fast\d|thr\d|street1|pull|irun\d|grab\d|seat2|school\d|hear\d|open|need2|stay2|three|r2b)$')
o=[]; 
for l in L:
    a,b=round(float(l[0])*FPS),round(float(l[1])*FPS); f=bool(fast.match(l[3]))
    if o and o[-1][2]==f and o[-1][1]-o[-1][0]+b-a<=(200 if f else 330): o[-1][1]=b
    else: o.append([a,b,f])
open('build/eplaststop/plan.txt','w').write(''.join(f'p{i:03d} {p/FPS:.6f} {q/FPS:.6f} {q-p} {"4 0.6" if f else "2 0.36"}\n' for i,(p,q,f) in enumerate(o)))
print(len(o),'pieces',sum(q-p for p,q,f in o),'frames',sum((q-p)*(4 if f else 2) for p,q,f in o),'pictures')
P
exit; fi
T0=$(date +%s); export T0
one(){ read n a b f bl sh < <(grep "^$1 " build/eplaststop/plan.txt); [ -f build/eplaststop/$n.ok ] && return; [ -n "$STOP" ] && [ $(( $(date +%s)-T0 )) -gt $STOP ] && return
 BLUR=$bl SHUT=$sh NOLOG=1 EP=laststop W=1920 H=1080 node render/render.mjs video 24 $a $b $n.mp4 > build/eplaststop/$n.log 2>&1; c=$(ffprobe -v error -count_packets -select_streams v -show_entries stream=nb_read_packets -of csv=p=0 build/eplaststop/$n.mp4); echo "$n want $f got $c"; [ "$c" = "$f" ] && touch build/eplaststop/$n.ok; }; export -f one
printf '%s\n' ${@:-$(awk '{print $1}' $B/plan.txt)} | xargs -P${J:-3} -I{} bash -c 'one {}'
