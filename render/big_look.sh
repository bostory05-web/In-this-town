#!/bin/bash
# The large look at a FINISHED film: render/big_look.sh <ep> <mp4> -> one big still of every shot (at 65% of it), twelve on a sheet: build/ep<ep>/film_01.jpg ... ; build/ep<ep>/shots.txt: line N = picture N
cd "$(dirname "$0")/.."; ep=$1; f=$2; D=build/ep$ep; rm -rf $D/film $D/film_*.jpg; mkdir -p $D/film
EP=$ep node render/render.mjs shots 2>/dev/null | grep -P "^\d" > $D/shots.txt; i=0
while read -r a b set name; do i=$((i+1)); t=$(python3 -c "print(round($a+${K:-0.65}*($b-$a),2))"); ffmpeg -nostdin -y -v error -ss $t -i "$f" -frames:v 1 -vf scale=${PX:-340}:-1 $D/film/$(printf %03d $i).png; done < $D/shots.txt
ffmpeg -nostdin -y -v error -i $D/film/%03d.png -vf tile=6x2 $D/film_%02d.jpg; rm -r $D/film; echo "$i shots: $(ls $D/film_*.jpg | wc -l) sheets"
