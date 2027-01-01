# chk.sh <mp4> <name>: all end checks of a finished film
SP=/tmp/claude-0/s/184770007140/scratchpad
python3 $SP/flash.py $1 > $SP/chk_$2.f 2>&1 & (ffmpeg -v error -i $1 -f null - 2>&1 | head -5 > $SP/chk_$2.d) & (ffmpeg -nostats -i $1 -vn -af ebur128=peak=true -f null - 2>&1 | grep -E "^ +I:|Peak:" > $SP/chk_$2.l) &
ffmpeg -v error -y -i $1 -vf "fps=2,scale=160:-1,tile=14x5" -frames:v 1 -q:v 3 $SP/o_$2.jpg & wait
ffprobe -v error -count_packets -show_entries stream=codec_name,width,height,r_frame_rate,nb_read_packets,duration -of csv=p=0 $1; ls -la $1 | awk '{print $5}'; echo "flash:"; tail -5 $SP/chk_$2.f; echo "decode errors:"; cat $SP/chk_$2.d; cat $SP/chk_$2.l
