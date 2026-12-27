#!/bin/bash
# One render script for every film of the town: cuts the film into pieces at shot starts, renders 3 at a time, keeps finished pieces, joins them, adds the sound.
#   EP=ten QUIET='door2|last' render/pieces.sh plan     -> build/ep<EP>/plan.txt (name start end frames blur shutter); QUIET = shots that hardly move (BLUR=2 SHUT=0.36), all others BLUR=4 SHUT=0.6
#   EP=ten [STOP=seconds] [J=3] render/pieces.sh render [pieces]   renders the missing pieces; starts no new piece after STOP seconds (a background command lives 2 hours)
#   EP=ten render/pieces.sh redo shot shot ...          throws away the pieces that hold these shots, so the next "render" makes them again
#   EP=ten OUT=Town_Count_To_Ten render/pieces.sh join  -> output/<OUT>.mp4 and output/<OUT>_no_music.mp4
cd "$(dirname "$0")/.."; export EP B=build/ep$EP W=${W:-1080} H=${H:-1920} FPS=${FPS:-30}; c=$1; shift
case $c in
plan) python3 - <<'P'
import os, re
B, FPS = os.environ['B'], int(os.environ['FPS']); L = [l.split() for l in open(B + '/shots.txt')]; q = re.compile('^(' + os.environ.get('QUIET', '-') + ')$'); o = []
for l in L:
    a, b = round(float(l[0]) * FPS), round(float(l[1]) * FPS); f = not q.match(l[3])
    if o and o[-1][2] == f and o[-1][1] - o[-1][0] + b - a <= (150 if f else 260): o[-1][1] = b
    else: o.append([a, b, f])
open(B + '/plan.txt', 'w').write(''.join(f'p{i:03d} {p / FPS + 0.0002:.6f} {e / FPS + 0.0002:.6f} {e - p} {"4 0.6" if f else "2 0.36"}\n' for i, (p, e, f) in enumerate(o)))
print(len(o), 'pieces', sum(e - p for p, e, f in o), 'frames', sum((e - p) * (4 if f else 2) for p, e, f in o), 'pictures')
P
;;
render) T0=$(date +%s); export T0
 one(){ read n a b f bl sh < <(grep "^$1 " $B/plan.txt); [ -f $B/$n.ok ] && return; [ -n "$STOP" ] && [ $(( $(date +%s) - T0 )) -gt $STOP ] && return
  BLUR=$bl SHUT=$sh NOLOG=1 node render/render.mjs video $FPS $a $b $n.mp4 > $B/$n.log 2>&1; g=$(ffprobe -v error -count_packets -select_streams v -show_entries stream=nb_read_packets -of csv=p=0 $B/$n.mp4); echo "$n want $f got $g $(( $(date +%s) - T0 ))s"; [ "$g" = "$f" ] && touch $B/$n.ok; }; export -f one
 printf '%s\n' ${@:-$(awk '{print $1}' $B/plan.txt)} | xargs -P${J:-3} -I{} bash -c 'one {}' ;;
redo) for s in "$@"; do read a b < <(awk -v s=$s '$4==s{print $1,$2}' $B/shots.txt); awk -v a=$a -v b=$b '$2 < b-0.02 && $3 > a+0.02 {print $1}' $B/plan.txt; done | sort -u | while read n; do rm -f $B/$n.ok; echo "$n again"; done ;;
join) set -e; I=(); F=; k=0
 for n in $(awk '{print $1}' $B/plan.txt); do [ -f $B/$n.ok ] || { echo "missing $n"; exit 1; }; I+=(-i $B/$n.mp4); F="$F[$k:v]"; k=$((k+1)); done
 ffmpeg -v error -y "${I[@]}" -filter_complex "${F}concat=n=$k:v=1[v]" -map '[v]' -r $FPS -c:v libx264 -preset medium -crf 15 -maxrate ${RATE:-18000k} -bufsize 36000k -pix_fmt yuv420p $B/film.mp4
 for v in ":mix" "_no_music:mix_nomusic"; do ffmpeg -v error -y -i $B/film.mp4 -i $B/aud/${v#*:}.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 256k -shortest -movflags +faststart output/$OUT${v%%:*}.mp4; done; ls -la output/$OUT*.mp4 ;;
esac
