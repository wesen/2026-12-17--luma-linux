#!/bin/sh
# tours.sh "NAME|FROM|TO|STEP|options" …: side by side
S=/tmp/claude-1000/s/742251361650/scratchpad; for a in "$@"; do IFS='|' read n f t s o <<X
$a
X
$S/tour.sh $n $f $t $s "$o" & done; wait
