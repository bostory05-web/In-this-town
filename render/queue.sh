#!/bin/bash
# EP=20b render/queue.sh: renders the parts listed in build/ep$EP/queue.txt one at a time ("name first last", last not included), counts the frames of
# each part and tries a broken one again (up to 3 times). Add lines while it runs; the line END stops it. Start it twice for two renders at once.
export Q=${Q:-queue.txt}; cd "$(dirname "$0")/.."; ROOT=$PWD; B=$ROOT/build/ep${EP:?}; cd "$B" || exit 1
while true; do
  L=$(flock queue.lock bash -c 'head -1 $Q; [ "$(head -1 $Q)" = END ] || sed -i 1d $Q'); [ "$L" = END ] && break; [ -z "$L" ] && { sleep 5; continue; }
  set -- $L; for try in 1 2 3; do
    (cd "$ROOT"; EP=$EP W=1920 H=1080 MB=1 NOLOG=1 choom -n 900 -- nice -n 15 node render/render.mjs video 24 $(python3 -c "print($2/24, $3/24)") $1.mp4 > "$B/$1.log" 2>&1) & P=$!
    # a dead encoder leaves the render hanging: no news in the log for 8 minutes = stop it (two renders next to two voice jobs can need 3 minutes for 48 frames)
    while kill -0 $P 2>/dev/null; do sleep 6; [ -n "$(find $1.log -mmin +8 2>/dev/null)" ] && { pkill -9 -f "video 24 .* $1.mp4"; sleep 3; }; done
    N=$(ffprobe -v error -count_packets -select_streams v -show_entries stream=nb_read_packets -of csv=p=0 $1.mp4 2>/dev/null)
    [ "$N" = "$(($3 - $2))" ] && { echo "$1 OK $N frames $(date +%T)"; break; }; echo "$1 try $try failed (${N:-0} of $(($3 - $2)))"
  done
done; echo QUEUE_DONE
