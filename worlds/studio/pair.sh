#!/bin/sh
# Two or more pictures side by side, with a word under each. usage: studio/pair.sh out.jpg "word" picture "word" picture ...
out=$1; shift; d=$(mktemp -d); i=0; n=$(( $# / 2 )); w=$(( n > 2 ? 640 : 960 ))
while [ $# -gt 1 ]; do i=$((i+1)); convert "$2" -resize ${w}x -gravity south -background '#222' -splice 0x34 -fill white -pointsize 20 -annotate +0+6 "$1" "$d/$(printf %02d $i).png"; shift 2; done
montage "$d"/*.png -tile $( [ $n -gt 3 ] && echo 2 || echo $n )x -geometry +4+4 -background '#222' "$out"; rm -r "$d"; convert "$out" -quality 82 "$out"
