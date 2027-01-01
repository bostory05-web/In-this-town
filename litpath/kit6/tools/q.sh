# q.sh <film> <dur> <outname> : freeze the code now, render when the renders before it are done
SP=/tmp/claude-0/s/184770007140/scratchpad; Z=$SP/snap_$1; mkdir -p $Z; cd /home/user/In-this-town/litpath; cp -r kit kit3 kit4 kit6 $1 $Z/; mkdir -p $Z/01_next_step; cp -r 01_next_step/lib $Z/01_next_step/; ls lib >/dev/null 2>&1 && cp -r lib $Z/
exec 9>$SP/render.lock; flock 9; sed "s#cd /home/user/In-this-town/litpath#cd $Z#" $SP/ren.sh > $Z/ren.sh; bash $Z/ren.sh $1 $2 $3
