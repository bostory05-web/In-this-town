# bash strip.sh <out.jpg> <cols> <from> <to> <per second> : motion check
bash "$(dirname "$0")/sheet.sh" "$1" "$2" $(python3 -c "import sys;a,b,r=map(float,sys.argv[1:]);print(*[round(a+i/r,3) for i in range(int((b-a)*r+.001))])" $3 $4 $5)
