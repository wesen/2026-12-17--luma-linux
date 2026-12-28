#!/bin/sh
# usage: 06-timing.sh PROBE/worlds "chapters" order...   from the repository root. Run nothing else on the graphics chip.
probe=$1; chapters=$2; shift 2; tmp=$(mktemp -d)
for run in "$@"; do [ "$run" = book ] && dir=$probe || dir=worlds
  (cd "$dir" && TIME=1 timeout 60 node test/vast.mjs "$tmp" $chapters 2>&1 | grep '"eye"' | sed "s/^/$run /"); done
