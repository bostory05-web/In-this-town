#!/bin/bash
# strict syntax check of every ink module (a page with a syntax or import error hangs instead of failing). EP=19 by default
cd "$(dirname "$0")/../../film/js"; r=0; o=$(mktemp); for f in ep${EP:-19}/*.js ink/*.js; do node --input-type=module --check < $f > $o 2>&1 || { echo "$f"; head -c 600 $o; r=1; }; done; rm -f $o; exit $r
