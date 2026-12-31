#!/bin/sh
# look.sh NAME "options" SECONDS "moments": keeps pictures at these seconds, in live/NAME/out
cd /home/manuel/code/wesen/2026-12-17--luma-linux/pathtraced; S=/tmp/claude-1000/s/742251361650/scratchpad/live/$1; mkdir -p $S/out; for f in .deps gen glasses warp.spv living.mjs; do ln -sfn $PWD/$f $S/$f; done
rm -f $S/out/*.ppm; LIVING_SAY=1 $S/glasses $PWD/scenes/walk sim=1 window=1 still=1 seconds=$3 $2 > $S/log.txt 2>&1 & P=$!; t=0; for m in $4; do sleep $((m-t)); t=$m; kill -USR1 $P; done; wait $P; c=$?; [ $c = 0 ] || echo "$1: exit $c"
