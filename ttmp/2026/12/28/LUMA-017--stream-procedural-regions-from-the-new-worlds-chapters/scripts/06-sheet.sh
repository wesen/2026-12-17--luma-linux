#!/bin/sh
# One sheet of the twelve places of a round. usage: 06-sheet.sh folder
cd "$1" && montage 96.jpg 120.jpg 144.jpg 164.jpg 186.jpg 204.jpg 226.jpg 250.jpg 280.jpg 310.jpg 340.jpg 186_180.jpg -tile 3x4 -geometry 640x400+4+4 -background '#222' -fill white -label '%t' sheet.jpg
