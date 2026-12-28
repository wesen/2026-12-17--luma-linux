#!/bin/sh
# The squint test: a blurred picture in three tones. usage: studio/squint.sh out.jpg picture ...    Upper row: the pictures. Lower row: what is left when one squints.
out=$1; shift; d=$(mktemp -d); i=0
for f in "$@"; do i=$((i+1)); n=$(printf %02d $i)
  convert "$f" -resize 480x300^ -gravity center -extent 480x300 "$d/a$n.png"
  convert "$f" -resize 480x300^ -gravity center -extent 480x300 -colorspace Gray -blur 0x7 -fx 'u<.36?.13:u<.62?.5:.93' "$d/b$n.png"
done
montage "$d"/a*.png "$d"/b*.png -tile ${i}x2 -geometry +4+4 -background '#222' "$out"; rm -r "$d"
