#!/bin/bash
# [EP=22] lk.sh <name> <cols> t1 t2 ... : test pictures of the sets (look mode), on one sheet
R="$(cd "$(dirname "$0")/../.." && pwd)"; cd "$R"; E=${EP:-22}; N=$1; C=$2; shift 2; rm -rf build/ep$E/$N; EP=$E render/ink/chk.sh || exit 1
EXTRA=${X-look=1} EP=$E W=${W:-640} H=${H:-360} NOLOG=1 STILLS=$N timeout ${TO:-100} node render/render.mjs stills "$@" 2>&1 | grep -v "GL Driver\|\.png$" | cut -c1-600; python3 render/ink/sheet.py build/ep$E/$N build/ep$E/$N.png $C
