#!/bin/sh
# One sheet of all pictures in a folder, with their names below. usage: studio/sheet.sh folder [columns] [width of one picture]    It writes folder/sheet.png.
cd "$1" || exit 1; rm -f sheet.png
montage -label '%t' *.jpg -tile "${2:-3}x" -geometry "${3:-640}x+4+4" -background '#222' -fill white -pointsize 16 sheet.png && identify sheet.png
