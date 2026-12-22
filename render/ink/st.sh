#!/bin/bash
# [EP=19] st.sh <name> <cols> t1 t2 ... : check, then stills at 1280x720 on one sheet, build/ep19/<name>.png
R="$(cd "$(dirname "$0")/../.." && pwd)"; cd "$R"; E=${EP:-19}; N=$1; C=$2; shift 2; rm -rf build/ep$E/$N
EP=$E render/ink/chk.sh || exit 1; for d in ep$E ink; do node render/ink/lint.mjs film/js/$d || exit 1; done
EP=$E W=${W:-1280} H=${H:-720} NOLOG=1 STILLS=$N timeout ${TO:-100} node render/render.mjs stills "$@" 2>&1 | grep -v "GL Driver\|\.png$"; python3 render/ink/sheet.py build/ep$E/$N build/ep$E/$N.png $C
