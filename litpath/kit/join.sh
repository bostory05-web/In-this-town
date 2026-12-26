#!/bin/bash
# bash kit/join.sh <work dir with p0..p2.mp4 and mix.wav> <out.mp4> : joins the parts without a new encode and checks the file
set -e; D=$1; for i in 0 1 2; do echo "file 'p$i.mp4'"; done > $D/l.txt; for i in 0 1 2; do ffprobe -v error -show_data_hash md5 -show_streams $D/p$i.mp4 | grep extradata_hash; done | sort | uniq -c
ffmpeg -nostdin -y -v error -f concat -safe 0 -i $D/l.txt -i $D/mix.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 320k -movflags +faststart -t 36 "$2"
ffprobe -v error -count_packets -show_entries stream=codec_type,nb_read_packets -of csv=p=0 "$2" | tr '\n' ' '; ffmpeg -nostdin -i "$2" -af ebur128=peak=true -f null - 2>&1 | grep -E "^ +(I|Peak):|rror" | tr '\n' ' '; echo; ls -la "$2" | awk '{print $5}'
