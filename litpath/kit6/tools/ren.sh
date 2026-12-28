# ren.sh <film> <dur> <outname> : full build, 3 parts at a time
cd /home/user/In-this-town/litpath; f=$1; d=$2; o=/home/user/In-this-town/output/$3.mp4; O=/tmp/claude-0/s/184770007140/scratchpad/$f; mkdir -p $O; rm -f $O/p*.mp4; N=$(python3 -c "print(round($d*60))"); P=9
python3 -c "
N=$N;P=$P
for i in range(P): print(i, N*i//P, N*(i+1)//P)" | xargs -P 3 -L 1 bash -c 'FILM='$f' W=1080 H=1920 FPS=60 node kit/render.mjs video '$O'/p$0.mp4 $1 $2 > '$O'/log$0.txt 2>&1'
for i in $(seq 0 $((P-1))); do echo "file 'p$i.mp4'"; done > $O/l.txt; grep -hE "\[page\]|\[error\]" $O/log*.txt | sort | uniq -c | head
ffmpeg -nostdin -y -v error -f concat -safe 0 -i $O/l.txt -i $O/mix.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 256k -movflags +faststart -t $d $o
echo frames $(ffprobe -v error -count_packets -select_streams v -show_entries stream=nb_read_packets,width,height,r_frame_rate,duration -of csv=p=0 $o) want $N; ffmpeg -nostdin -v error -i $o -f null - 2>&1 | head -3; ls -la $o | awk '{print $5/1e6 " MB"}'; ffmpeg -nostdin -y -v error -i $o -vf "fps=1,scale=150:-2,tile=13x3" -frames:v 1 $O/sheet.jpg; date -u
