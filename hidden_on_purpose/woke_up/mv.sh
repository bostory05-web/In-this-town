# motion sheet: mv.sh from to fps out
node r.js sheet $(python3 -c "
a,b,f=$1,$2,$3
print(','.join(str(round(a+i/f,3)) for i in range(int((b-a)*f))))") 8 300 $4
