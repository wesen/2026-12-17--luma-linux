#!/bin/bash
# Are two folders of pictures the same, point by point? For a new word that nobody uses yet: all other places must look as before. From worlds/:
#   studio/same.sh <folder> <other folder>
for p in "$1"/*.jpg; do n=$(basename "$p"); [ -f "$2/$n" ] || { echo "$n is only in $1"; continue; }; d=$(compare -metric AE -fuzz 2% "$p" "$2/$n" null: 2>&1 | cut -d' ' -f1); echo "$n: $d points differ"; done
