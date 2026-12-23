#!/bin/bash
# picture + sound -> output/<name>.mp4, then the checks side by side: render/town_finish.sh <ep> <name>   (after town_render.sh and audio/ep<ep>_audio.py)
cd "$(dirname "$0")/.."; EP=$1; B=build/ep$EP; O=output/$2
ffmpeg -y -loglevel error -i $B/silent.mp4 -i $B/soundtrack.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 256k -ar 48000 -shortest -movflags +faststart $O.mp4 || exit 1
cp $O.mp4 ${O}_send.mp4; ls -la $O.mp4 | awk '{print "size MB:", $5/1e6}'; ffprobe -v error -show_entries stream=codec_name,width,height,r_frame_rate,duration,nb_frames -of csv=p=0 $O.mp4
(ffmpeg -hide_banner -i $O.mp4 -vf "scale=270:-2,blackdetect=d=0.05:pix_th=0.06,freezedetect=n=0.0004:d=0.4" -an -f null - 2>&1 | grep -E "black_start|freeze_" | sed 's/.*\] //') &
(ffmpeg -hide_banner -i $O.mp4 -vn -af ebur128=peak=true -f null - 2>&1 | grep -E "^ +(I|Peak|LRA):") &
(EP=$EP nice -n 2 /tmp/claude-0/cbenv/bin/python audio/town_words.py $O.mp4) & wait
