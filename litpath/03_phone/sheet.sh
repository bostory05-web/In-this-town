# bash sheet.sh <out.jpg> <cols> t1 t2 ...  : a contact sheet of moments
o=$1; c=$2; shift 2; d=$(mktemp -d); W=${W:-540} H=${H:-960} timeout 170 node "$(dirname "$0")/render.mjs" stills $d "$@"; ffmpeg -y -v error -pattern_type glob -i "$d/*.jpg" -vf "scale=${S:-400}:-2,tile=${c}x$(( ($#+c-1)/c ))" -frames:v 1 "$o"; rm -r "$d"
