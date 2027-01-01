# strip.sh <film> <name> <cols> <from> <to> <persec> : motion sheet, 4 processes
f=$1; n=$2; c=$3; python3 - $4 $5 $6 > /tmp/claude-0/s/184770007140/scratchpad/ts_$n <<'P'
import sys; a,b,r=map(float,sys.argv[1:]); L=[round(a+i/r,3) for i in range(int((b-a)*r+.001))]; k=-(-len(L)//4)
for i in range(0,len(L),k): print(*L[i:i+k])
P
mapfile -t G < /tmp/claude-0/s/184770007140/scratchpad/ts_$n; W=360 H=640 S=${S:-170} bash /tmp/claude-0/s/184770007140/scratchpad/sh.sh $f $n $c "${G[@]}" | tail -c 100
