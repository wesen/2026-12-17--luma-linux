#!/bin/sh
# tour.sh NAME FROM TO STEP "options": pictures all along the trail
S=/tmp/claude-1000/s/742251361650/scratchpad/live/$1; cd /home/manuel/code/wesen/2026-12-17--luma-linux/pathtraced; mkdir -p $S/out; for f in .deps gen glasses warp.spv living.mjs; do ln -sfn $PWD/$f $S/$f; done; rm -f $S/out/*.ppm
$S/glasses $PWD/scenes/walk sim=1 window=1 still=1 living=0 at=$2 to=$3 tour=$4 $5 > $S/log.txt 2>&1; c=$?; [ $c = 0 ] || echo "$1: exit $c"
