# picture in 4 parts cut at shot starts; music and mix beside it
cd /tmp/claude-0/s/237941614368/scratchpad/wake; export P=film.html
node ev.js || exit 1
python3 - > parts.txt <<'X'
import json,math
E=json.load(open('ev.json'));N=round(E['W']['end']*24);c=[math.ceil(x*24-1e-4) for x in E['cuts']]
b=[0]+[min(c,key=lambda q:abs(q-N*k/4)) for k in(1,2,3)]+[N]
for k in range(4):print(b[k],b[k+1])
X
cat parts.txt; k=0; while read a b; do node r.js vid $a $b s/F$k.mp4 > s/F$k.log 2>&1 & k=$((k+1)); done < parts.txt
../blend/v/bin/python mus3.py && ../voice/cb/bin/python mix3.py; wait
for k in 0 1 2 3; do tail -n 1 s/F$k.log; echo "file F$k.mp4"; done | tee /dev/stderr | grep ^file > s/F.txt
ffmpeg -v error -y -f concat -i s/F.txt -c copy s/F.mp4; ffprobe -v error -count_packets -show_entries stream=nb_read_packets,duration -of csv=p=0 s/F.mp4
